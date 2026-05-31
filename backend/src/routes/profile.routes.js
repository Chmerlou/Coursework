import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired } from '../middleware/auth.js';
import { sanitizeUser } from '../services/auth.service.js';

export const profileRouter = Router();

profileRouter.get('/', authRequired, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { crewMember: true },
  });
  res.json(sanitizeUser(user));
}));

profileRouter.get('/stats', authRequired, asyncHandler(async (req, res) => {
  const cm = await prisma.crewMember.findUnique({ where: { userId: req.user.id } });
  if (!cm) {
    return res.json({
      tripsCount: 0,
      totalCatchKg: 0,
      avgCatchKg: 0,
      banksCount: 0,
      monthlyCatch: [],
      recentTrips: [],
    });
  }
  const tripAssignments = await prisma.tripCrew.findMany({
    where: { crewMemberId: cm.id },
    include: {
      trip: {
        include: {
          vessel: true,
          catches: true,
          bankVisits: true,
        },
      },
      position: true,
    },
    orderBy: { trip: { departureDate: 'desc' } },
  });
  let totalKg = 0;
  const monthly = new Map();
  const bankIds = new Set();
  for (const ta of tripAssignments) {
    const tripKg = ta.trip.catches.reduce((s, c) => s + Number(c.weightKg), 0);
    totalKg += tripKg;
    const dt = ta.trip.returnDate || ta.trip.departureDate;
    const monthKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    monthly.set(monthKey, (monthly.get(monthKey) || 0) + tripKg);
    for (const bv of ta.trip.bankVisits) bankIds.add(bv.bankId);
  }
  const trips = tripAssignments.length;
  const monthlyCatch = Array.from(monthly.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, kg]) => ({ month, kg }));
  const recentTrips = tripAssignments.slice(0, 5).map(ta => ({
    id: ta.trip.id,
    code: ta.trip.code,
    vessel: ta.trip.vessel.name,
    position: ta.position.name,
    status: ta.trip.status,
    departureDate: ta.trip.departureDate,
    returnDate: ta.trip.returnDate,
    totalCatchKg: ta.trip.catches.reduce((s, c) => s + Number(c.weightKg), 0),
    banksCount: ta.trip.bankVisits.length,
  }));
  res.json({
    tripsCount: trips,
    totalCatchKg: totalKg,
    avgCatchKg: trips ? totalKg / trips : 0,
    banksCount: bankIds.size,
    monthlyCatch,
    recentTrips,
  });
}));

const updateSchema = z.object({
  fullName: z.string().min(1).optional(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  avatarUrl: z.string().optional().nullable(),
});

profileRouter.patch('/', authRequired, asyncHandler(async (req, res) => {
  const data = updateSchema.parse(req.body);
  const user = await prisma.$transaction(async tx => {
    const u = await tx.user.update({
      where: { id: req.user.id },
      data: {
        fullName: data.fullName ?? undefined,
        phone: data.phone ?? undefined,
        address: data.address ?? undefined,
        avatarUrl: data.avatarUrl ?? undefined,
      },
    });
    await tx.crewMember.updateMany({
      where: { userId: req.user.id },
      data: {
        fullName: data.fullName ?? undefined,
        phone: data.phone ?? undefined,
        address: data.address ?? undefined,
      },
    });
    return u;
  });
  res.json(sanitizeUser(user));
}));
