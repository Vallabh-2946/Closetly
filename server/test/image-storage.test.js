import test from 'node:test';
import assert from 'node:assert/strict';
import { detectImageMime } from '../src/middleware.js';
import { validateImageFile } from '../src/image-storage.js';

test('identifies supported image signatures from file contents', () => {
  assert.equal(detectImageMime(Buffer.from('ffd8ff', 'hex')), 'image/jpeg');
  assert.equal(detectImageMime(Buffer.from('89504e470d0a1a0a', 'hex')), 'image/png');
  assert.equal(detectImageMime(Buffer.from('GIF89a', 'ascii')), 'image/gif');
  assert.equal(detectImageMime(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP') ])), 'image/webp');
  assert.equal(detectImageMime(Buffer.from('not an image')), '');
});

test('rejects a file when its content does not match its claimed image MIME type', () => {
  assert.throws(
    () => validateImageFile({ mimetype: 'image/jpeg', buffer: Buffer.from('not an image') }),
    error => error.statusCode === 400 && /valid image/.test(error.message)
  );
});

test('accepts a matching JPEG signature', () => {
  assert.equal(validateImageFile({ mimetype: 'image/jpeg', buffer: Buffer.from('ffd8ff', 'hex') }), 'image/jpeg');
});
