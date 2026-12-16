import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, isMongoConnected } from './config/db.js';
import { ensureSeededMongo } from './config/store.js';
import authRoutes from './routes/authRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import leadRoutes from './routes/leadRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import portfolioRoutes from './routes/portfolioRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import invoiceRoutes from './routes/invoiceRoutes.js';
import deliverableRoutes from './routes/deliverableRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || true,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

let initPromise = null;
function ensureReady() {
  if (!initPromise) {
    initPromise = (async () => {
      if (process.env.MONGO_URI) {
        await connectDB();
        await ensureSeededMongo();
      } else if (!process.env.VERCEL) {
        await connectDB();
        await ensureSeededMongo();
      }
    })().catch((err) => {
      console.error('Initialization warning:', err.message);
    });
  }
  return initPromise;
}

app.use(async (req, res, next) => {
  await ensureReady();
  next();
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    agency: 'CodePulse',
    database: isMongoConnected() ? 'mongodb' : 'local-json-fallback',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/deliverables', deliverableRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message || 'Internal Server Error' });
});

if (!process.env.VERCEL) {
  ensureReady().then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 CodePulse API server running on http://localhost:${PORT}`);
    });
  });
}

export default app;
