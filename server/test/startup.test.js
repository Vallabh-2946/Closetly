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
    app: 'ok',
    database: 'disconnected',
    imageStorage: 'mongodb',
    message: 'MongoDB is not connected. Start MongoDB or check MONGODB_URI in server/.env.'
  });
});

test('production health reports missing Cloudinary configuration by variable name', async () => {
  const previous = Object.fromEntries(['VERCEL', 'JWT_SECRET', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].map(name => [name, process.env[name]]));
  process.env.VERCEL = '1';
  process.env.JWT_SECRET = 'test-secret-for-health-check';
  delete process.env.CLOUDINARY_CLOUD_NAME;
  delete process.env.CLOUDINARY_API_KEY;
  delete process.env.CLOUDINARY_API_SECRET;
  try {
    const response = await request(app).get('/api/health');
    assert.equal(response.status, 503);
    assert.equal(response.body.app, 'ok');
    assert.equal(response.body.database, 'disconnected');
    assert.equal(response.body.imageStorage, 'misconfigured');
    assert.deepEqual(response.body.missingConfiguration, ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']);
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('database-backed requests return a helpful 503 while MongoDB is offline', async () => {
  const response = await request(app).post('/api/auth/login').send({ email: 'demo@example.test', password: 'password123' });
  assert.equal(response.status, 503);
  assert.match(response.body.message, /MongoDB is not connected/);
});

test.after(async () => {
  if (mongoose.connection.readyState) await mongoose.disconnect();
});
