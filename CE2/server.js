const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { apiError, handleError } = require('./utils/api');
const verifyToken = require('./middleware/auth');

function createApp(origins) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({
    origin(origin, callback) {
      if (!origin || origins.includes(origin)) return callback(null, true);
      callback(apiError(403, 'Origin is not allowed.'));
    }
  }));
  app.use(express.json());

  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/projects', require('./routes/projects'));
  app.use('/api/columns', require('./routes/columns'));
  app.use('/api/tasks', require('./routes/tasks'));
  app.get('/api/protected-test', verifyToken, (req, res) => {
    res.json({ message: 'You have successfully accessed a protected route!', userId: req.userId });
  });
  app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));
  app.use(handleError);
  return app;
}

async function start() {
  const required = ['MONGODB_URI', 'JWT_SECRET'].filter((name) => !process.env[name]?.trim());
  if (required.length) throw new Error(`Missing environment variables: ${required.join(', ')}.`);
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT.');
  const origins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',').map((origin) => origin.trim()).filter(Boolean);
  const validOrigins = origins.every((origin) => {
    try {
      const url = new URL(origin);
      return url.origin === origin && ['http:', 'https:'].includes(url.protocol);
    } catch {
      return false;
    }
  });
  if (!origins.length || !validOrigins) throw new Error('CORS_ORIGINS must contain valid HTTP origins.');
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  } catch {
    throw new Error('MongoDB connection failed. Check configuration and network access.');
  }
  createApp(origins).listen(port, () => console.log(`Server running on port ${port}`));
}

function run() {
  start().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

if (require.main === module) run();
module.exports = { createApp, run };
