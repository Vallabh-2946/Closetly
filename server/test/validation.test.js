import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidDateKey, normalizeEmail, pickClothingUpdates } from '../src/validation.js';

test('normalizes account email for login and duplicate checks', () => {
  assert.equal(normalizeEmail('  VALLABH@Example.COM '), 'vallabh@example.com');
  assert.equal(normalizeEmail(null), '');
});

test('accepts real ISO calendar dates and rejects malformed dates', () => {
  assert.equal(isValidDateKey('2026-12-08'), true);
  assert.equal(isValidDateKey('2024-02-29'), true);
  assert.equal(isValidDateKey('2025-02-29'), false);
  assert.equal(isValidDateKey('2026-13-01'), false);
  assert.equal(isValidDateKey('2026/12/08'), false);
  assert.equal(isValidDateKey(''), false);
});

test('clothing edits only accept editable fields and never ownership fields', () => {
  assert.deepEqual(pickClothingUpdates({ name: 'Blue shirt', category: 'Shirts', userId: 'attacker', _id: 'other' }), {
    name: 'Blue shirt', category: 'Shirts'
  });
  assert.deepEqual(pickClothingUpdates(null), {});
});
