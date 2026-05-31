import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { authRequired, requireRole } from '../middleware/auth.js';

export const banksRouter = Router();

banksRouter.get('/', authRequired, asyncHandler(async (req, res) => {
  const { search } = req.query;
  const where = {};
  if (search) where.name = { contains: String(search), mode: 'insensitive' };
  const banks = await prisma.fishingBank.findMany({
    where,
    orderBy: { name: 'asc' },
    include: { _count: { select: { visits: true } } },
  });
  const data = banks.map(b => ({ ...b, visitsCount: b._count.visits, _count: undefined }));
  res.json({ data });
}));

banksRouter.get('/:id', authRequired, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const bank = await prisma.fishingBank.findUnique({
    where: { id },
    include: {
      visits: {
        include: {
          trip: { include: { vessel: true } },
        },
        orderBy: { arrivalDate: 'desc' },
        take: 30,
      },
    },
  });
  if (!bank) throw new HttpError(404, 'Банка не найдена');
  res.json(bank);
}));

const bankSchema = z.object({
  name: z.string().min(1),
  sea: z.string().optional().nullable(),
  latitude: z.coerce.number().optional().nullable(),
  longitude: z.coerce.number().optional().nullable(),
  depth: z.coerce.number().int().optional().nullable(),
  description: z.string().optional().nullable(),
});

banksRouter.post('/', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const data = bankSchema.parse(req.body);
  const bank = await prisma.fishingBank.create({ data });
  res.status(201).json(bank);
}));

banksRouter.patch('/:id', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = bankSchema.partial().parse(req.body);
  const bank = await prisma.fishingBank.update({ where: { id }, data });
  res.json(bank);
}));

banksRouter.delete('/:id', authRequired, requireRole('admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await prisma.fishingBank.delete({ where: { id } });
  res.status(204).send();
}));
