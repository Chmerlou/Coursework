import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation error',
      details: err.errors.map(e => ({ path: e.path.join('.'), message: e.message })),
    });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Unique constraint violation', details: err.meta });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Record not found', details: err.meta });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({ error: 'Foreign key constraint violation', details: err.meta });
    }
    // Custom errors from triggers
    if (err.code === 'P2010' || err.message?.includes('TRIGGER_ERROR')) {
      return res.status(409).json({ error: err.message });
    }
  }
  if (err?.message?.startsWith('TRIGGER:')) {
    return res.status(409).json({ error: err.message.replace('TRIGGER:', '').trim() });
  }
  console.error('[error]', err);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
