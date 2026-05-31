import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired, requireRole } from '../middleware/auth.js';

export const positionsRouter = Router();

positionsRouter.get('/', authRequired, asyncHandler(async (_req, res) => {
  const positions = await prisma.position.findMany({ orderBy: { id: 'asc' } });
  res.json({ data: positions });
}));

positionsRouter.post('/', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const { name } = z.object({ name: z.string().min(1) }).parse(req.body);
  const created = await prisma.position.create({ data: { name } });
  res.status(201).json(created);
}));

positionsRouter.delete('/:id', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await prisma.position.delete({ where: { id } });
  res.status(204).send();
}));
