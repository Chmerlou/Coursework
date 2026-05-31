import { Router } from 'express';
import { z } from 'zod';
import * as authService from '../services/auth.service.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired } from '../middleware/auth.js';
import { prisma } from '../prisma.js';

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(6, 'Пароль должен быть не короче 6 символов'),
  fullName: z.string().min(2, 'Введите полное имя'),
  phone: z.string().optional().nullable(),
  role: z.enum(['crew', 'captain']).optional(),
});

authRouter.post('/register', asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const result = await authService.register(data);
  res.status(201).json(result);
}));

const loginSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
});

authRouter.post('/login', asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);
  const result = await authService.login(data);
  res.json(result);
}));

authRouter.post('/refresh', asyncHandler(async (req, res) => {
  const { refreshToken } = req.body || {};
  const result = await authService.refresh(refreshToken);
  res.json(result);
}));

authRouter.post('/logout', asyncHandler(async (req, res) => {
  const { refreshToken } = req.body || {};
  await authService.logout(refreshToken);
  res.json({ success: true });
}));

authRouter.get('/me', authRequired, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { crewMember: true },
  });
  res.json({ user: authService.sanitizeUser(user) });
}));
