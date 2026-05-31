import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma.js';
import { HttpError } from '../middleware/errorHandler.js';

function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' }
  );
}

function generateRefreshToken() {
  return crypto.randomBytes(48).toString('hex');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function issueTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = generateRefreshToken();
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await prisma.refreshToken.create({
    data: { tokenHash, userId: user.id, expiresAt },
  });

  return { accessToken, refreshToken };
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
}

export async function register({ email, password, fullName, phone, role }) {
  const finalRole = role === 'captain' ? 'captain' : 'crew';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new HttpError(409, 'Пользователь с таким email уже существует');

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.$transaction(async tx => {
    const created = await tx.user.create({
      data: {
        email,
        phone: phone || null,
        passwordHash,
        fullName,
        role: finalRole,
      },
    });
    await tx.crewMember.create({
      data: {
        userId: created.id,
        fullName: created.fullName,
        phone: created.phone,
      },
    });
    return created;
  });

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new HttpError(401, 'Неверный email или пароль');
  if (user.isBlocked) throw new HttpError(403, 'Учётная запись заблокирована');
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new HttpError(401, 'Неверный email или пароль');
  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function refresh(refreshToken) {
  if (!refreshToken) throw new HttpError(401, 'Refresh token is required');
  const tokenHash = hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!stored || stored.revoked || stored.expiresAt < new Date()) {
    throw new HttpError(401, 'Invalid or expired refresh token');
  }
  // Rotate
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revoked: true },
  });
  const tokens = await issueTokens(stored.user);
  return { user: sanitizeUser(stored.user), ...tokens };
}

export async function logout(refreshToken) {
  if (!refreshToken) return;
  const tokenHash = hashToken(refreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash },
    data: { revoked: true },
  });
}
