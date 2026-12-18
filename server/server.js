import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, getDbError, getMongoUri, isMongoConnected } from './config/db.js';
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
import { downloadFile, sendFilesAsLinks } from './utils/fileLinks.js';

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

const RETRY_AFTER_MS = 10000;
let initPromise = null;
let seeded = false;
let lastFailureAt = 0;

// Connects once and reuses the connection. A failed or dropped connection is retried
// instead of leaving the server on the temporary JSON file for its whole lifetime.
function ensureReady() {
  if (seeded && isMongoConnected()) return Promise.resolve();
  if (initPromise) return initPromise;
  if (lastFailureAt && Date.now() - lastFailureAt < RETRY_AFTER_MS) return Promise.resolve();
  // Local development without MONGO_URI: try once, then stay on db.json
  if (lastFailureAt && !getMongoUri()) return Promise.resolve();

  initPromise = (async () => {
    const connected = await connectDB();
    if (connected) {
      await ensureSeededMongo();
      seeded = true;
      lastFailureAt = 0;
    } else {
      lastFailureAt = Date.now();
    }
  })()
    .catch((err) => {
      lastFailureAt = Date.now();
      console.error('Initialization warning:', err.message);
    })
    .finally(() => {
      initPromise = null;
    });
  return initPromise;
}

const PUBLIC_WEBSITE_READS = ['/api/services', '/api/portfolio', '/api/auth/public-team'];

app.use(async (req, res, next) => {
  await ensureReady();
  res.set('Cache-Control', 'no-store');

  // Vercel has no permanent disk. Without MongoDB a "saved" change only lives in one server
  // copy and then disappears, so report the real problem instead of a false success.
  if (process.env.VERCEL && !isMongoConnected() && req.path !== '/api/health') {
    const isRead = req.method === 'GET';
    const publicRead = isRead && PUBLIC_WEBSITE_READS.includes(req.path.replace(/\/$/, ''));
    const isLogin = req.path === '/api/auth/login';
    const allowed = publicRead || (!getMongoUri() && (isRead || isLogin));
    if (!allowed) {
      return res.status(503).json({
        message: `Database not connected, nothing was saved. ${getDbError()}`.trim(),
      });
    }
  }
  next();
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    agency: 'CodePulse',
    database: isMongoConnected() ? 'mongodb' : 'local-json-fallback',
    // false means: changes made in the panels cannot be saved
    canSave: isMongoConnected() || !process.env.VERCEL,
    problem: getDbError() || undefined,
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
app.use('/api/invoices', sendFilesAsLinks('invoices'), invoiceRoutes);
app.use('/api/deliverables', sendFilesAsLinks('deliverables'), deliverableRoutes);
app.get('/api/files/:collection/:id', downloadFile);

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