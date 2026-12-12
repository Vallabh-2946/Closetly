import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
const testDbUri = process.env.TEST_MONGODB_URI;

if (!testDbUri) {
  test('API integration suite requires a dedicated TEST_MONGODB_URI ending in _test', { skip: true }, () => {});
} else {
  const databaseName = new URL(testDbUri).pathname.slice(1).split('?')[0];
  if (!/_test$/i.test(databaseName)) throw new Error('TEST_MONGODB_URI must point to a dedicated database whose name ends in _test.');
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'closetly-automated-test-secret';
  const { app } = await import('../src/index.js');

  before(async () => { await mongoose.connect(testDbUri); });
  after(async () => { if (mongoose.connection.readyState) { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); } });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.connection.collections).map(collection => collection.deleteMany({})));
  });

async function register(name, email) {
  const response = await request(app).post('/api/auth/register').send({ name, email, password: 'closetly-test-123' });
  assert.equal(response.status, 201, response.body.message);
  return response.body;
}

test('registration, login, protected access, and duplicate validation', async () => {
  assert.equal((await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad-email', password: 'short' })).status, 400);
  const account = await register('Wardrobe One', 'one@example.test');
  assert.equal((await request(app).post('/api/auth/register').send({ name: 'Wardrobe One', email: ' ONE@example.test ', password: 'closetly-test-123' })).status, 409);
  assert.equal((await request(app).post('/api/auth/login').send({ email: 'one@example.test', password: 'wrong-password' })).status, 401);
  assert.equal((await request(app).get('/api/clothing')).status, 401);
  assert.equal((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${account.token}`)).body.email, 'one@example.test');
});

test('clothing upload, update, filtering, deletion, and account isolation', async () => {
  const first = await register('First User', 'first@example.test');
  const second = await register('Second User', 'second@example.test');
  const photo = Buffer.from('ffd8ff', 'hex');
  const created = await request(app).post('/api/clothing').set('Authorization', `Bearer ${first.token}`)
    .field('name', 'Blue Oxford').field('category', 'Shirts').field('colour', 'Blue').field('season', 'Spring')
    .attach('image', photo, { filename: 'blue-oxford.jpg', contentType: 'image/jpeg' });
  assert.equal(created.status, 201, created.body.message);
  assert.match(created.body.image, /^data:image\/jpeg;base64,/);
  assert.ok(created.body.image.endsWith(photo.toString('base64')));

  assert.equal((await request(app).get('/api/clothing').set('Authorization', `Bearer ${second.token}`)).body.length, 0);
  const edited = await request(app).patch(`/api/clothing/${created.body._id}`).set('Authorization', `Bearer ${first.token}`)
    .send({ name: 'Blue Oxford Shirt', userId: second.user.id });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.userId, first.user.id);
  assert.equal(edited.body.name, 'Blue Oxford Shirt');
  assert.equal((await request(app).get('/api/clothing?category=Shirts&season=Spring&search=Oxford').set('Authorization', `Bearer ${first.token}`)).body.length, 1);
  assert.equal((await request(app).get('/api/clothing?search=does-not-match').set('Authorization', `Bearer ${first.token}`)).body.length, 0);
  const invalidPhoto = await request(app).post('/api/clothing').set('Authorization', `Bearer ${first.token}`)
    .field('name', 'Invalid photo').field('category', 'Other')
    .attach('image', Buffer.from('not an image'), { filename: 'fake.jpg', contentType: 'image/jpeg' });
  assert.equal(invalidPhoto.status, 400);
  assert.equal((await request(app).patch(`/api/clothing/${created.body._id}`).set('Authorization', `Bearer ${second.token}`).send({ name: 'Takeover' })).status, 404);
  assert.equal((await request(app).delete(`/api/clothing/${created.body._id}`).set('Authorization', `Bearer ${first.token}`)).status, 200);
  assert.equal((await request(app).get('/api/clothing').set('Authorization', `Bearer ${first.token}`)).body.length, 0);
});

test('outfit favourites, plans, date validation, and cascade cleanup', async () => {
  const first = await register('Planner One', 'planner@example.test');
  const second = await register('Planner Two', 'planner2@example.test');
  const item = await request(app).post('/api/clothing').set('Authorization', `Bearer ${first.token}`).send({ name: 'Tee', category: 'T-shirts', season: 'Summer' });
  const outfit = await request(app).post('/api/outfits').set('Authorization', `Bearer ${first.token}`).send({ name: 'Campus casual', occasion: 'College', clothingItems: [item.body._id] });
  assert.equal(outfit.status, 201, outfit.body.message);
  assert.equal((await request(app).patch(`/api/outfits/${outfit.body._id}/favourite`).set('Authorization', `Bearer ${first.token}`)).body.isFavourite, true);
  assert.equal((await request(app).put('/api/plans/2025-02-29').set('Authorization', `Bearer ${first.token}`).send({ outfitId: outfit.body._id })).status, 400);
  assert.equal((await request(app).put('/api/plans/2026-12-09').set('Authorization', `Bearer ${second.token}`).send({ outfitId: outfit.body._id })).status, 404);
  assert.equal((await request(app).put('/api/plans/2026-12-09').set('Authorization', `Bearer ${first.token}`).send({ outfitId: outfit.body._id })).status, 200);
  const worn = await request(app).post(`/api/outfits/${outfit.body._id}/wear`).set('Authorization', `Bearer ${first.token}`);
  assert.equal(worn.status, 200);
  assert.equal(worn.body.itemsUpdated, 1);
  assert.equal((await request(app).get('/api/clothing').set('Authorization', `Bearer ${first.token}`)).body[0].wearCount, 1);
  assert.equal((await request(app).get('/api/plans?from=2026-12-08&to=2026-12-14').set('Authorization', `Bearer ${first.token}`)).body.length, 1);
  assert.equal((await request(app).get('/api/plans?from=bad-date&to=2026-12-14').set('Authorization', `Bearer ${first.token}`)).status, 400);
  assert.equal((await request(app).delete(`/api/outfits/${outfit.body._id}`).set('Authorization', `Bearer ${first.token}`)).status, 200);
  assert.equal((await request(app).get('/api/plans').set('Authorization', `Bearer ${first.token}`)).body.length, 0);
});

test('sample data seeds one empty account once and dashboard counts persist', async () => {
  const account = await register('Demo User', 'demo@example.test');
  const seeded = await request(app).post('/api/demo/seed').set('Authorization', `Bearer ${account.token}`).send({});
  assert.equal(seeded.status, 201);
  assert.deepEqual({ clothing: seeded.body.clothingCount, outfits: seeded.body.outfitCount }, { clothing: 8, outfits: 3 });
  assert.equal((await request(app).post('/api/demo/seed').set('Authorization', `Bearer ${account.token}`).send({})).status, 409);
  const dashboard = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${account.token}`);
  assert.equal(dashboard.body.clothingCount, 8);
  assert.equal(dashboard.body.outfitCount, 3);
  assert.ok(Object.keys(dashboard.body.categories).length > 1);
});
}
