import { Router } from 'express';
import { prisma } from '../prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired } from '../middleware/auth.js';

export const reportsRouter = Router();

function parseRange(req) {
  const { from, to } = req.query;
  const range = {};
  if (from) range.gte = new Date(String(from));
  if (to) range.lte = new Date(String(to));
  return Object.keys(range).length ? range : undefined;
}

// 1. Vessel trips: for each vessel, dates of trips and total catch
reportsRouter.get('/vessel-trips', authRequired, asyncHandler(async (req, res) => {
  const { vesselId } = req.query;
  const dateRange = parseRange(req);
  const where = {};
  if (vesselId) where.vesselId = Number(vesselId);
  if (dateRange) where.departureDate = dateRange;
  const trips = await prisma.trip.findMany({
    where,
    include: {
      vessel: true,
      catches: { include: { species: true } },
    },
    orderBy: [{ vesselId: 'asc' }, { departureDate: 'asc' }],
  });
  const grouped = new Map();
  for (const t of trips) {
    const v = t.vessel;
    if (!grouped.has(v.id)) grouped.set(v.id, { vessel: { id: v.id, name: v.name, type: v.type }, trips: [] });
    grouped.get(v.id).trips.push({
      id: t.id,
      code: t.code,
      departureDate: t.departureDate,
      returnDate: t.returnDate,
      status: t.status,
      totalCatchKg: t.catches.reduce((s, c) => s + Number(c.weightKg), 0),
    });
  }
  res.json({ data: Array.from(grouped.values()) });
}));

// 2. Top vessels by species over period
reportsRouter.get('/top-by-species', authRequired, asyncHandler(async (req, res) => {
  const dateRange = parseRange(req);
  const trips = await prisma.trip.findMany({
    where: dateRange ? { departureDate: dateRange } : {},
    include: {
      vessel: true,
      catches: { include: { species: true } },
    },
  });
  const map = new Map();
  for (const t of trips) {
    for (const c of t.catches) {
      const key = c.species.id;
      if (!map.has(key)) map.set(key, { species: c.species, byVessel: new Map() });
      const v = t.vessel;
      const sub = map.get(key).byVessel;
      sub.set(v.id, (sub.get(v.id) || 0) + Number(c.weightKg));
    }
  }
  const data = Array.from(map.values()).map(s => ({
    species: s.species,
    vessels: Array.from(s.byVessel.entries())
      .map(([vesselId, weightKg]) => ({ vesselId, weightKg }))
      .sort((a, b) => b.weightKg - a.weightKg),
  }));
  // attach vessel names
  const vesselIds = [...new Set(data.flatMap(s => s.vessels.map(v => v.vesselId)))];
  const vessels = await prisma.vessel.findMany({ where: { id: { in: vesselIds } } });
  const vMap = new Map(vessels.map(v => [v.id, v]));
  for (const d of data) {
    d.vessels = d.vessels.map(v => ({
      ...v,
      vesselName: vMap.get(v.vesselId)?.name,
      vesselType: vMap.get(v.vesselId)?.type,
    }));
  }
  res.json({ data });
}));

// 3. Average catch per bank over period
reportsRouter.get('/banks-average', authRequired, asyncHandler(async (req, res) => {
  const dateRange = parseRange(req);
  const visits = await prisma.bankVisit.findMany({
    where: dateRange ? { arrivalDate: dateRange } : {},
    include: { bank: true, trip: { include: { catches: true } } },
  });
  const map = new Map();
  for (const v of visits) {
    const tripBankCatchKg = v.trip.catches
      .filter(c => c.bankId === v.bankId)
      .reduce((s, c) => s + Number(c.weightKg), 0);
    if (!map.has(v.bankId)) map.set(v.bankId, { bank: v.bank, totalKg: 0, visitsCount: 0 });
    const obj = map.get(v.bankId);
    obj.totalKg += tripBankCatchKg;
    obj.visitsCount += 1;
  }
  const data = Array.from(map.values()).map(o => ({
    bank: o.bank,
    visitsCount: o.visitsCount,
    totalKg: o.totalKg,
    avgKg: o.visitsCount ? o.totalKg / o.visitsCount : 0,
  })).sort((a, b) => b.avgKg - a.avgKg);
  res.json({ data });
}));

// 4. Vessels with catch above average for a bank
reportsRouter.get('/above-average', authRequired, asyncHandler(async (req, res) => {
  const bankId = req.query.bankId ? Number(req.query.bankId) : undefined;
  const where = bankId ? { bankId } : {};
  const catches = await prisma.catch.findMany({
    where,
    include: { trip: { include: { vessel: true } }, bank: true },
  });
  if (catches.length === 0) return res.json({ data: [], average: 0 });
  // Group by vessel
  const map = new Map();
  for (const c of catches) {
    const v = c.trip.vessel;
    if (!map.has(v.id)) map.set(v.id, { vessel: { id: v.id, name: v.name, type: v.type }, totalKg: 0, tripsCount: new Set() });
    const o = map.get(v.id);
    o.totalKg += Number(c.weightKg);
    o.tripsCount.add(c.tripId);
  }
  const totals = Array.from(map.values()).map(o => ({ ...o, tripsCount: o.tripsCount.size }));
  const avg = totals.reduce((s, x) => s + x.totalKg, 0) / totals.length;
  const data = totals
    .filter(x => x.totalKg > avg)
    .sort((a, b) => b.totalKg - a.totalKg);
  res.json({ data, average: avg });
}));

// 5. Species with trips
reportsRouter.get('/species-trips', authRequired, asyncHandler(async (req, res) => {
  const speciesId = req.query.speciesId ? Number(req.query.speciesId) : undefined;
  const where = speciesId ? { speciesId } : {};
  const catches = await prisma.catch.findMany({
    where,
    include: {
      species: true,
      trip: { include: { vessel: true } },
    },
  });
  const map = new Map();
  for (const c of catches) {
    if (!map.has(c.speciesId)) map.set(c.speciesId, { species: c.species, trips: new Map() });
    const sub = map.get(c.speciesId).trips;
    if (!sub.has(c.tripId)) {
      sub.set(c.tripId, { trip: { id: c.trip.id, code: c.trip.code, departureDate: c.trip.departureDate, vessel: c.trip.vessel.name }, weightKg: 0 });
    }
    sub.get(c.tripId).weightKg += Number(c.weightKg);
  }
  const data = Array.from(map.values()).map(s => ({
    species: s.species,
    trips: Array.from(s.trips.values()).sort((a, b) => b.weightKg - a.weightKg),
  }));
  res.json({ data });
}));

// 6. Total fleet catch by month
reportsRouter.get('/monthly', authRequired, asyncHandler(async (req, res) => {
  const dateRange = parseRange(req);
  const trips = await prisma.trip.findMany({
    where: dateRange ? { departureDate: dateRange } : {},
    include: { catches: true },
  });
  const map = new Map();
  for (const t of trips) {
    const dt = t.returnDate || t.departureDate;
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const kg = t.catches.reduce((s, c) => s + Number(c.weightKg), 0);
    map.set(key, (map.get(key) || 0) + kg);
  }
  const data = Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, kg]) => ({ month, kg }));
  res.json({ data });
}));

// 7. Crew member contribution
reportsRouter.get('/crew-stats', authRequired, asyncHandler(async (_req, res) => {
  const assignments = await prisma.tripCrew.findMany({
    include: {
      crewMember: true,
      trip: { include: { catches: true } },
    },
  });
  const map = new Map();
  for (const a of assignments) {
    if (!map.has(a.crewMemberId)) {
      map.set(a.crewMemberId, {
        crewMember: { id: a.crewMember.id, fullName: a.crewMember.fullName },
        tripsCount: 0,
        totalKg: 0,
      });
    }
    const obj = map.get(a.crewMemberId);
    obj.tripsCount += 1;
    obj.totalKg += a.trip.catches.reduce((s, c) => s + Number(c.weightKg), 0);
  }
  const data = Array.from(map.values()).sort((a, b) => b.totalKg - a.totalKg);
  res.json({ data });
}));

// 8. Quality distribution
reportsRouter.get('/quality-distribution', authRequired, asyncHandler(async (req, res) => {
  const dateRange = parseRange(req);
  const visits = await prisma.bankVisit.findMany({
    where: dateRange ? { arrivalDate: dateRange } : {},
  });
  const counts = { excellent: 0, good: 0, poor: 0 };
  for (const v of visits) counts[v.fishQuality]++;
  res.json({ data: counts, total: visits.length });
}));

// 9. Vessel utilization (days at sea)
reportsRouter.get('/vessel-utilization', authRequired, asyncHandler(async (req, res) => {
  const dateRange = parseRange(req);
  const trips = await prisma.trip.findMany({
    where: dateRange ? { departureDate: dateRange } : {},
    include: { vessel: true },
  });
  const map = new Map();
  for (const t of trips) {
    if (!map.has(t.vesselId)) {
      map.set(t.vesselId, { vessel: { id: t.vessel.id, name: t.vessel.name, type: t.vessel.type }, days: 0, trips: 0 });
    }
    const end = t.returnDate || new Date();
    const start = t.departureDate;
    const days = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
    const o = map.get(t.vesselId);
    o.days += days;
    o.trips += 1;
  }
  const data = Array.from(map.values()).sort((a, b) => b.days - a.days);
  res.json({ data });
}));

// 10. Catch by quality
reportsRouter.get('/catch-by-quality', authRequired, asyncHandler(async (req, res) => {
  const dateRange = parseRange(req);
  const visits = await prisma.bankVisit.findMany({
    where: dateRange ? { arrivalDate: dateRange } : {},
    include: { trip: { include: { catches: true } } },
  });
  const map = { excellent: 0, good: 0, poor: 0 };
  for (const v of visits) {
    const kg = v.trip.catches.filter(c => c.bankId === v.bankId).reduce((s, c) => s + Number(c.weightKg), 0);
    map[v.fishQuality] += kg;
  }
  res.json({ data: map });
}));

// 11. Active vessels summary (dashboard)
reportsRouter.get('/fleet-summary', authRequired, asyncHandler(async (_req, res) => {
  const [total, atSea, inPort, maintenance] = await Promise.all([
    prisma.vessel.count(),
    prisma.vessel.count({ where: { status: 'at_sea' } }),
    prisma.vessel.count({ where: { status: 'in_port' } }),
    prisma.vessel.count({ where: { status: 'maintenance' } }),
  ]);

  const monthAgo = new Date();
  monthAgo.setMonth(monthAgo.getMonth() - 1);
  const recentCatches = await prisma.catch.findMany({
    where: { createdAt: { gte: monthAgo } },
    select: { weightKg: true },
  });
  const monthCatchKg = recentCatches.reduce((s, c) => s + Number(c.weightKg), 0);

  res.json({
    total,
    atSea,
    inPort,
    maintenance,
    monthCatchKg,
  });
}));
