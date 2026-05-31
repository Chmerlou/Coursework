import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired, requireRole } from '../middleware/auth.js';

export const speciesRouter = Router();

speciesRouter.get('/', authRequired, asyncHandler(async (_req, res) => {
  const species = await prisma.fishSpecies.findMany({ orderBy: { name: 'asc' } });
  res.json({ data: species });
}));

const speciesSchema = z.object({
  name: z.string().min(1),
  latinName: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
});

speciesRouter.post('/', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const data = speciesSchema.parse(req.body);
  const created = await prisma.fishSpecies.create({ data });
  res.status(201).json(created);
}));

speciesRouter.patch('/:id', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = speciesSchema.partial().parse(req.body);
  const updated = await prisma.fishSpecies.update({ where: { id }, data });
  res.json(updated);
}));

speciesRouter.delete('/:id', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await prisma.fishSpecies.delete({ where: { id } });
  res.status(204).send();
}));
