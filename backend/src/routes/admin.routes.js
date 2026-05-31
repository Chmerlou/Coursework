import { Router } from 'express';
import { prisma } from '../prisma.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { sanitizeUser } from '../services/auth.service.js';

export const adminRouter = Router();

adminRouter.use(authRequired, requireRole('admin'));

adminRouter.get('/users', asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    include: { crewMember: true },
  });
  res.json({ data: users.map(u => sanitizeUser(u)) });
}));

adminRouter.post('/users/:id/block', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) throw new HttpError(400, 'Нельзя заблокировать самого себя');
  const user = await prisma.user.update({ where: { id }, data: { isBlocked: true } });
  res.json(sanitizeUser(user));
}));

adminRouter.post('/users/:id/unblock', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const user = await prisma.user.update({ where: { id }, data: { isBlocked: false } });
  res.json(sanitizeUser(user));
}));

adminRouter.post('/users/:id/role', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { role } = req.body || {};
  if (!['crew', 'captain', 'admin'].includes(role)) throw new HttpError(400, 'Некорректная роль');
  const user = await prisma.user.update({ where: { id }, data: { role } });
  res.json(sanitizeUser(user));
}));

adminRouter.get('/overview', asyncHandler(async (_req, res) => {
  const [vesselCount, tripCount, activeTrips, totalCatches, bankCount, speciesCount] = await Promise.all([
    prisma.vessel.count(),
    prisma.trip.count(),
    prisma.trip.count({ where: { status: 'active' } }),
    prisma.catch.aggregate({ _sum: { weightKg: true } }),
    prisma.fishingBank.count(),
    prisma.fishSpecies.count(),
  ]);
  res.json({
    vesselCount,
    tripCount,
    activeTrips,
    totalCatchKg: Number(totalCatches._sum.weightKg || 0),
    bankCount,
    speciesCount,
  });
}));
