import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired, requireRole } from '../middleware/auth.js';

export const crewRouter = Router();

crewRouter.get('/', authRequired, asyncHandler(async (req, res) => {
  const { search } = req.query;
  const where = {};
  if (search) {
    where.fullName = { contains: String(search), mode: 'insensitive' };
  }
  const members = await prisma.crewMember.findMany({
    where,
    orderBy: { fullName: 'asc' },
    include: {
      user: { select: { id: true, email: true, role: true, isBlocked: true, avatarUrl: true } },
      _count: { select: { tripAssignments: true } },
    },
  });
  const data = members.map(m => ({
    ...m,
    tripsCount: m._count.tripAssignments,
    _count: undefined,
  }));
  res.json({ data });
}));

const crewSchema = z.object({
  fullName: z.string().min(1),
  address: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
});

crewRouter.post('/', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const data = crewSchema.parse(req.body);
  const created = await prisma.crewMember.create({ data });
  res.status(201).json(created);
}));

crewRouter.patch('/:id', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = crewSchema.partial().parse(req.body);
  const updated = await prisma.crewMember.update({ where: { id }, data });
  res.json(updated);
}));

crewRouter.delete('/:id', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await prisma.crewMember.delete({ where: { id } });
  res.status(204).send();
}));
