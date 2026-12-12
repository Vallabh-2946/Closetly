import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRouter from './routes.js';

dotenv.config();
mongoose.set('bufferCommands', false);

const app = express();
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,https://closetly-brown.vercel.app')
  .split(',').map(origin => origin.trim()).filter(Boolean);

app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)) }));
app.use(express.json({ limit: '1mb' }));

let databaseConnection;
async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!process.env.MONGODB_URI && process.env.VERCEL) throw new Error('MONGODB_URI is not configured.');
  if (!databaseConnection) {
    databaseConnection = mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/closetly', {
      serverSelectionTimeoutMS: 8000
    }).catch(error => {
      databaseConnection = undefined;
      throw error;
    });
  }
  return databaseConnection;
}

// Vercel reuses warm function instances, so cache the Mongo connection promise.
app.use(async (_req, _res, next) => {
  if (!process.env.VERCEL || process.env.NODE_ENV === 'test') return next();
  if (mongoose.connection.readyState === 1) return next();
  try {
    await connectDatabase();
    next();
  } catch {
    // The health route reports service and database states separately below.
    next();
  }
});

app.use('/api', apiRouter);

app.use((err, _req, res, _next) => {
  const duplicate = err.code === 11000;
  const badJson = err instanceof SyntaxError && Object.hasOwn(err, 'body');
  const uploadError = err.name === 'MulterError';
  const validationError = err.name === 'ValidationError';
  const castError = err.name === 'CastError';
  const expected = Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 500;
  if (!expected && mongoose.connection.readyState === 1) console.error(err);
  const status = duplicate ? 409
    : badJson || uploadError || validationError || castError ? 400
      : expected ? err.statusCode
        : mongoose.connection.readyState !== 1 ? 503 : 500;
  const message = duplicate ? 'An account with this email already exists.'
    : badJson ? 'Request body must contain valid JSON.'
      : uploadError ? 'Images must be under 5 MB and contain a valid JPEG, PNG, WebP, or GIF image.'
        : validationError ? Object.values(err.errors).map(error => error.message).join(' ')
          : expected ? err.message
            : mongoose.connection.readyState !== 1 ? 'MongoDB is not connected. Check MONGODB_URI and Atlas network access.'
              : 'Something went wrong. Please try again.';
  res.status(status).json({ message });
});

export { app, connectDatabase };
export default app;

if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required. Copy .env.example to server/.env.');
  const port = Number(process.env.PORT || 5000);
  const server = app.listen(port, () => console.log(`Closetly API listening on ${port}`));
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE'
      ? `Port ${port} is already in use. Stop the existing server or set a different PORT.`
      : error.message);
    process.exit(1);
  });
  connectDatabase()
    .then(() => console.log('Closetly connected to MongoDB.'))
    .catch(error => console.error('MongoDB is unavailable; API is running and will retry when requested:', error.message));
  const reconnectTimer = setInterval(() => {
    if (mongoose.connection.readyState === 0) {
      connectDatabase().catch(error => console.error('MongoDB reconnect attempt failed:', error.message));
    }
  }, 10_000);
  reconnectTimer.unref();
}
