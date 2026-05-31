import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { authRequired, requireRole } from '../middleware/auth.js';

export const tripsRouter = Router();

function tripCodeFromId(id, date) {
  const year = (date || new Date()).getFullYear();
  return `РЕЙ-${year}-${String(id).padStart(3, '0')}`;
}

async function serializeTrip(trip) {
  const totalKg = trip.catches.reduce((sum, c) => sum + Number(c.weightKg), 0);
  const byBank = {};
  for (const c of trip.catches) {
    const key = c.bankId ?? 'no_bank';
    byBank[key] = (byBank[key] || 0) + Number(c.weightKg);
  }
  const bySpecies = {};
  for (const c of trip.catches) {
    const key = c.species.name;
    bySpecies[key] = (bySpecies[key] || 0) + Number(c.weightKg);
  }
  return {
    ...trip,
    totalCatchKg: totalKg,
    catchesByBank: byBank,
    catchesBySpecies: bySpecies,
  };
}

// List trips
tripsRouter.get('/', authRequired, asyncHandler(async (req, res) => {
  const { vesselId, from, to, status, mine } = req.query;
  const where = {};
  if (vesselId) where.vesselId = Number(vesselId);
  if (status) where.status = String(status);
  if (from || to) {
    where.departureDate = {};
    if (from) where.departureDate.gte = new Date(String(from));
    if (to) where.departureDate.lte = new Date(String(to));
  }
  // Filter trips where current user participates
  if (mine === 'true') {
    const cm = await prisma.crewMember.findUnique({ where: { userId: req.user.id } });
    if (cm) {
      where.crew = { some: { crewMemberId: cm.id } };
    } else {
      return res.json({ data: [] });
    }
  }
  const trips = await prisma.trip.findMany({
    where,
    orderBy: { departureDate: 'desc' },
    include: {
      vessel: true,
      _count: { select: { bankVisits: true, catches: true } },
      catches: { select: { weightKg: true } },
    },
  });
  const data = trips.map(t => ({
    id: t.id,
    code: t.code,
    status: t.status,
    departureDate: t.departureDate,
    returnDate: t.returnDate,
    plannedReturn: t.plannedReturn,
    vessel: { id: t.vessel.id, name: t.vessel.name, type: t.vessel.type },
    banksCount: t._count.bankVisits,
    totalCatchKg: t.catches.reduce((s, c) => s + Number(c.weightKg), 0),
  }));
  res.json({ data });
}));

tripsRouter.get('/:id', authRequired, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const trip = await prisma.trip.findUnique({
    where: { id },
    include: {
      vessel: true,
      crew: {
        include: {
          crewMember: { include: { user: true } },
          position: true,
        },
      },
      bankVisits: {
        include: { bank: true },
        orderBy: { arrivalDate: 'asc' },
      },
      catches: {
        include: { species: true, bank: true },
      },
    },
  });
  if (!trip) throw new HttpError(404, 'Рейс не найден');
  res.json(await serializeTrip(trip));
}));

const createTripSchema = z.object({
  vesselId: z.coerce.number().int().positive(),
  departureDate: z.string(),
  plannedReturn: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  crew: z.array(
    z.object({
      crewMemberId: z.coerce.number().int().positive(),
      positionId: z.coerce.number().int().positive(),
    })
  ).min(1, 'Команда должна содержать хотя бы одного члена экипажа'),
});

tripsRouter.post('/', authRequired, requireRole('captain', 'admin'), asyncHandler(async (req, res) => {
  const data = createTripSchema.parse(req.body);

  const vessel = await prisma.vessel.findUnique({ where: { id: data.vesselId } });
  if (!vessel) throw new HttpError(404, 'Катер не найден');
  if (vessel.status !== 'in_port') {
    throw new HttpError(409, 'Катер недоступен для нового рейса (не в порту)');
  }
  // Validate crew member ids unique
  const ids = data.crew.map(c => c.crewMemberId);
  if (new Set(ids).size !== ids.length) {
    throw new HttpError(400, 'Один и тот же член экипажа указан дважды');
  }

  const captainsCount = await prisma.position.findUnique({ where: { name: 'Капитан' } });
  const captainAssignment = data.crew.find(c => c.positionId === captainsCount?.id);

  const trip = await prisma.$transaction(async tx => {
    // Reserve next id by creating placeholder
    const created = await tx.trip.create({
      data: {
        code: 'TEMP',
        vesselId: data.vesselId,
        captainId: req.user.id,
        departureDate: new Date(data.departureDate),
        plannedReturn: data.plannedReturn ? new Date(data.plannedReturn) : null,
        notes: data.notes ?? null,
        status: 'active',
        crew: {
          create: data.crew.map(c => ({
            crewMemberId: c.crewMemberId,
            positionId: c.positionId,
          })),
        },
      },
    });
    const code = tripCodeFromId(created.id, created.departureDate);
    const updated = await tx.trip.update({
      where: { id: created.id },
      data: { code },
    });
    // Trigger: tg_trip_open_set_status — vessel goes to at_sea
    await tx.vessel.update({
      where: { id: data.vesselId },
      data: { status: 'at_sea' },
    });
    return updated;
  });

  res.status(201).json(trip);
}));

const bankVisitSchema = z.object({
  bankId: z.coerce.number().int().positive(),
  arrivalDate: z.string(),
  departureDate: z.string().optional().nullable(),
  fishQuality: z.enum(['excellent', 'good', 'poor']),
  notes: z.string().optional().nullable(),
});

tripsRouter.post('/:id/visits', authRequired, requireRole('captain', 'admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = bankVisitSchema.parse(req.body);
  const trip = await prisma.trip.findUnique({ where: { id } });
  if (!trip) throw new HttpError(404, 'Рейс не найден');
  if (trip.status !== 'active') throw new HttpError(409, 'Рейс закрыт');

  // tg_bank_visit_dates_check: arrival <= departure
  if (data.departureDate) {
    if (new Date(data.arrivalDate) > new Date(data.departureDate)) {
      throw new HttpError(400, 'Дата прихода не может быть позже даты отплытия');
    }
  }

  const visit = await prisma.bankVisit.create({
    data: {
      tripId: id,
      bankId: data.bankId,
      arrivalDate: new Date(data.arrivalDate),
      departureDate: data.departureDate ? new Date(data.departureDate) : null,
      fishQuality: data.fishQuality,
      notes: data.notes ?? null,
    },
    include: { bank: true },
  });
  res.status(201).json(visit);
}));

const bankVisitUpdateSchema = z.object({
  bankId: z.coerce.number().int().positive().optional(),
  arrivalDate: z.string().optional(),
  departureDate: z.string().optional().nullable(),
  fishQuality: z.enum(['excellent', 'good', 'poor']).optional(),
  notes: z.string().optional().nullable(),
});

tripsRouter.patch('/:id/visits/:visitId', authRequired, requireRole('captain', 'admin'), asyncHandler(async (req, res) => {
  const tripId = Number(req.params.id);
  const visitId = Number(req.params.visitId);
  const data = bankVisitUpdateSchema.parse(req.body);

  const visit = await prisma.bankVisit.findUnique({ where: { id: visitId } });
  if (!visit || visit.tripId !== tripId) throw new HttpError(404, 'Посещение банки не найдено');

  const newArrival = data.arrivalDate ? new Date(data.arrivalDate) : visit.arrivalDate;
  const newDeparture = data.departureDate === null ? null
    : data.departureDate ? new Date(data.departureDate) : visit.departureDate;

  if (newDeparture && newArrival > newDeparture) {
    throw new HttpError(400, 'Дата прихода не может быть позже даты отплытия');
  }

  const updated = await prisma.bankVisit.update({
    where: { id: visitId },
    data: {
      bankId: data.bankId ?? undefined,
      arrivalDate: data.arrivalDate ? new Date(data.arrivalDate) : undefined,
      departureDate: data.departureDate === null ? null : data.departureDate ? new Date(data.departureDate) : undefined,
      fishQuality: data.fishQuality ?? undefined,
      notes: data.notes === null ? null : data.notes ?? undefined,
    },
    include: { bank: true },
  });
  res.json(updated);
}));

tripsRouter.delete('/:id/visits/:visitId', authRequired, requireRole('captain', 'admin'), asyncHandler(async (req, res) => {
  const tripId = Number(req.params.id);
  const visitId = Number(req.params.visitId);
  const visit = await prisma.bankVisit.findUnique({ where: { id: visitId } });
  if (!visit || visit.tripId !== tripId) throw new HttpError(404, 'Посещение банки не найдено');

  // Если по этой банке в рейсе есть уловы — нужно открепить их или запретить удаление
  const linkedCatches = await prisma.catch.count({ where: { tripId, bankId: visit.bankId } });
  if (linkedCatches > 0) {
    throw new HttpError(409, `Невозможно удалить посещение: с банкой связано ${linkedCatches} запис${linkedCatches === 1 ? 'ь' : 'и'} улова. Сначала удалите уловы по этой банке`);
  }

  await prisma.bankVisit.delete({ where: { id: visitId } });
  res.status(204).send();
}));

const catchSchema = z.object({
  bankId: z.coerce.number().int().positive().optional().nullable(),
  speciesId: z.coerce.number().int().positive(),
  weightKg: z.coerce.number().positive(),
});

tripsRouter.post('/:id/catches', authRequired, requireRole('captain', 'admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const items = Array.isArray(req.body) ? req.body : [req.body];
  const parsed = items.map(item => catchSchema.parse(item));

  const trip = await prisma.trip.findUnique({ where: { id } });
  if (!trip) throw new HttpError(404, 'Рейс не найден');

  const created = await prisma.$transaction(parsed.map(p =>
    prisma.catch.create({
      data: {
        tripId: id,
        bankId: p.bankId ?? null,
        speciesId: p.speciesId,
        weightKg: p.weightKg,
      },
      include: { species: true, bank: true },
    })
  ));

  res.status(201).json({ data: created });
}));

tripsRouter.patch('/:id/close', authRequired, requireRole('captain', 'admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { returnDate } = req.body || {};
  const trip = await prisma.trip.findUnique({
    where: { id },
    include: { catches: true },
  });
  if (!trip) throw new HttpError(404, 'Рейс не найден');
  if (trip.status !== 'active') throw new HttpError(409, 'Рейс уже закрыт');
  if (trip.catches.length === 0) {
    throw new HttpError(400, 'Невозможно закрыть рейс: не зарегистрирован ни один улов');
  }

  const closedTrip = await prisma.$transaction(async tx => {
    const updated = await tx.trip.update({
      where: { id },
      data: {
        status: 'completed',
        returnDate: returnDate ? new Date(returnDate) : new Date(),
      },
    });
    // tg_trip_close_set_status: return vessel to port
    await tx.vessel.update({
      where: { id: trip.vesselId },
      data: { status: 'in_port' },
    });
    return updated;
  });
  res.json(closedTrip);
}));

tripsRouter.patch('/:id', authRequired, requireRole('captain', 'admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { notes, plannedReturn } = req.body || {};
  const updated = await prisma.trip.update({
    where: { id },
    data: {
      notes: notes ?? undefined,
      plannedReturn: plannedReturn ? new Date(plannedReturn) : undefined,
    },
  });
  res.json(updated);
}));
