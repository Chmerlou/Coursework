import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { authRequired, requireRole } from '../middleware/auth.js';

export const vesselsRouter = Router();

vesselsRouter.get('/', authRequired, asyncHandler(async (req, res) => {
  const { type, status, search } = req.query;
  const where = {};
  if (type) where.type = String(type);
  if (status) where.status = String(status);
  if (search) {
    where.OR = [
      { name: { contains: String(search), mode: 'insensitive' } },
      { type: { contains: String(search), mode: 'insensitive' } },
      { homePort: { contains: String(search), mode: 'insensitive' } },
    ];
  }
  const vessels = await prisma.vessel.findMany({
    where,
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { trips: true } },
      trips: {
        where: { status: 'active' },
        take: 1,
        include: {
          crew: { include: { crewMember: { include: { user: true } }, position: true } },
        },
      },
    },
  });
  const data = vessels.map(v => {
    const captainAssignment = v.trips[0]?.crew.find(c => c.position.name === 'Капитан');
    return {
      ...v,
      tripsCount: v._count.trips,
      currentCaptain: captainAssignment
        ? captainAssignment.crewMember.fullName
        : null,
      trips: undefined,
      _count: undefined,
    };
  });
  res.json({ data });
}));

vesselsRouter.get('/:id', authRequired, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const vessel = await prisma.vessel.findUnique({
    where: { id },
    include: {
      trips: {
        orderBy: { departureDate: 'desc' },
        include: {
          _count: { select: { bankVisits: true, catches: true } },
          catches: { select: { weightKg: true } },
        },
      },
    },
  });
  if (!vessel) throw new HttpError(404, 'Катер не найден');

  const trips = vessel.trips.map(t => {
    const totalKg = t.catches.reduce((sum, c) => sum + Number(c.weightKg), 0);
    return {
      id: t.id,
      code: t.code,
      status: t.status,
      departureDate: t.departureDate,
      returnDate: t.returnDate,
      banksCount: t._count.bankVisits,
      totalCatchKg: totalKg,
    };
  });
  const totalCatch = trips.reduce((s, t) => s + t.totalCatchKg, 0);
  res.json({
    ...vessel,
    trips,
    stats: {
      tripsCount: trips.length,
      totalCatchKg: totalCatch,
    },
  });
}));

const vesselSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  registrationNo: z.string().optional().nullable(),
  displacementTons: z.coerce.number().int().positive(),
  builtYear: z.coerce.number().int().min(1900).max(new Date().getFullYear()),
  lengthMeters: z.coerce.number().int().positive().optional().nullable(),
  homePort: z.string().optional().nullable(),
  engineModel: z.string().optional().nullable(),
  enginePower: z.coerce.number().int().positive().optional().nullable(),
  crewCapacity: z.coerce.number().int().positive().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  status: z.enum(['in_port', 'at_sea', 'maintenance']).optional(),
});

vesselsRouter.post('/', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const data = vesselSchema.parse(req.body);
  const vessel = await prisma.vessel.create({ data });
  res.status(201).json(vessel);
}));

vesselsRouter.patch('/:id', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = vesselSchema.partial().parse(req.body);
  const vessel = await prisma.vessel.update({ where: { id }, data });
  res.json(vessel);
}));

vesselsRouter.delete('/:id', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  // Trigger tg_vessel_delete_check checks open trips
  const openTrips = await prisma.trip.count({ where: { vesselId: id, status: 'active' } });
  if (openTrips > 0) {
    throw new HttpError(409, 'Невозможно удалить катер: имеются открытые рейсы. Сначала закройте все активные рейсы');
  }
  await prisma.vessel.delete({ where: { id } });
  res.status(204).send();
}));
