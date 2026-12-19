import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.js';
import fileRoutes from './routes/files.js';
import dashboardRoutes from './routes/dashboards.js';
import insightRoutes from './routes/insights.js';
import { generalRateLimiter } from './middleware/rateLimit.js';

const app = express();
const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(helmet());
app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(generalRateLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'datapilot-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/dashboards', dashboardRoutes);
app.use('/api/insights', insightRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`DataPilot API running on http://localhost:${PORT}`);
});
