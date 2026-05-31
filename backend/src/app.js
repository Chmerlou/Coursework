import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.routes.js';
import { vesselsRouter } from './routes/vessels.routes.js';
import { tripsRouter } from './routes/trips.routes.js';
import { banksRouter } from './routes/banks.routes.js';
import { speciesRouter } from './routes/species.routes.js';
import { positionsRouter } from './routes/positions.routes.js';
import { crewRouter } from './routes/crew.routes.js';
import { profileRouter } from './routes/profile.routes.js';
import { reportsRouter } from './routes/reports.routes.js';
import { adminRouter } from './routes/admin.routes.js';

export const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') ?? '*',
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'fishfleet-api', timestamp: new Date().toISOString() });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/profile', profileRouter);
app.use('/api/v1/vessels', vesselsRouter);
app.use('/api/v1/trips', tripsRouter);
app.use('/api/v1/banks', banksRouter);
app.use('/api/v1/species', speciesRouter);
app.use('/api/v1/positions', positionsRouter);
app.use('/api/v1/crew-members', crewRouter);
app.use('/api/v1/reports', reportsRouter);
app.use('/api/v1/admin', adminRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', path: req.path });
});

app.use(errorHandler);
