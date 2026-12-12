
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import apiRouter from './routes.js';

dotenv.config();

// Don't let database-backed requests wait indefinitely for Mongoose buffering.
mongoose.set('bufferCommands', false);

const app = express();
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

// Use Vercel's writable temporary directory in production.
const uploadDirectory = process.env.VERCEL
  ? '/tmp/closetly-uploads'
  : path.resolve(process.env.UPLOAD_DIR || path.resolve(currentDirectory, '../uploads'));

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) =>
    callback(null, !origin || allowedOrigins.includes(origin))
}));

app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(uploadDirectory));
app.use('/api', apiRouter);

app.use((err, _req, res, _next) => {
  const duplicate = err.code === 11000;
  const badJson = err instanceof SyntaxError && Object.hasOwn(err, 'body');
  const uploadError = err.name === 'MulterError';
  const validationError = err.name === 'ValidationError';
  const castError = err.name === 'CastError';
  const invalidImageType = err.message?.startsWith('Images must');
  const databaseUnavailable = mongoose.connection.readyState !== 1;

  if (!databaseUnavailable) console.error(err);

  const status = duplicate ? 409
    : badJson || uploadError || validationError || castError || invalidImageType
      ? 400
      : databaseUnavailable ? 503 : 500;

  const message = duplicate ? 'An account with this email already exists.'
    : badJson ? 'Request body must contain valid JSON.'
      : uploadError ? 'Images must be under 5 MB and use JPEG, PNG, WebP, or GIF format.'
        : validationError ? Object.values(err.errors).map(error => error.message).join(' ')
          : invalidImageType ? err.message
            : databaseUnavailable ? 'MongoDB is not connected. Start MongoDB or check MONGODB_URI in server/.env, then try again.'
              : 'Something went wrong. Please try again.';

  res.status(status).json({ message });
});

const port = process.env.PORT || 5000;

export { app };

if (process.env.NODE_ENV !== 'test') {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required. Copy .env.example to server/.env.');
  }

  const server = app.listen(port, () =>
    console.log(`Closetly API listening on ${port}`)
  );

  server.on('error', error => {
    console.error(
      error.code === 'EADDRINUSE'
        ? `Port ${port} is already in use. Stop the existing server or set a different PORT.`
        : error.message
    );
    process.exit(1);
  });

  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/closetly';

  const connectMongo = () =>
    mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
      .then(() => console.log('Closetly connected to MongoDB.'))
      .catch(error =>
        console.error('MongoDB is unavailable; API is running and will retry in 10 seconds:', error.message)
      );

  connectMongo();

  const reconnectTimer = setInterval(() => {
    if (mongoose.connection.readyState === 0) connectMongo();
  }, 10_000);

  reconnectTimer.unref();
}
