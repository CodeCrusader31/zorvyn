require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const connectDB = require('./src/config/db');
const errorHandler = require('./src/middleware/errorHandler');
const { globalLimiter } = require('./src/middleware/rateLimiter');

// Route files
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/users');
const recordRoutes = require('./src/routes/records');
const dashboardRoutes = require('./src/routes/dashboard');

const app = express();

// ── Database ────────────────────────────────────────────────────────────────
connectDB();

// ── Security ────────────────────────────────────────────────────────────────
app.use(helmet());         // Sets secure HTTP headers
app.use(globalLimiter);    // 200 req/15min per IP

// ── Parsing ─────────────────────────────────────────────────────────────────
app.use(express.json());

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/dashboard', dashboardRoutes);

// ── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) =>
  res.status(200).json({ success: true, message: 'Zorvyn Finance API is running.' })
);

// ── 404 Handler ───────────────────────────────────────────────────────────────
app.use((req, res) =>
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.path}`,
  })
);

// ── Global Error Handler ──────────────────────────────────────────────────────
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
});

module.exports = app;
