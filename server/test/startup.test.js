import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'closetly-startup-test-secret';
mongoose.set('bufferCommands', false);
const { app } = await import('../src/index.js');

test('health endpoint explains that MongoDB is disconnected', async () => {
  const response = await request(app).get('/api/health');
  assert.equal(response.status, 503);
  assert.deepEqual(response.body, {
    ok: false,
    database: 'disconnected',
    message: 'MongoDB is not connected. Start MongoDB or check MONGODB_URI in server/.env.'
  });
});

test('database-backed requests return a helpful 503 while MongoDB is offline', async () => {
  const response = await request(app).post('/api/auth/login').send({ email: 'demo@example.test', password: 'password123' });
  assert.equal(response.status, 503);
  assert.match(response.body.message, /MongoDB is not connected/);
});

test.after(async () => {
  if (mongoose.connection.readyState) await mongoose.disconnect();
});
