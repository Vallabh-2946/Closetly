import { createHash } from 'node:crypto';
import { detectImageMime, imageDataUrl } from './middleware.js';

const cloudinaryConfig = () => ({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET
});

const cloudinaryReady = config => Boolean(config.cloudName && config.apiKey && config.apiSecret);
const sign = (params, secret) => createHash('sha1')
  .update(`${Object.entries(params).filter(([, value]) => value !== undefined && value !== '').sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join('&')}${secret}`)
  .digest('hex');

export function validateImageFile(file) {
  const actualMime = detectImageMime(file?.buffer);
  if (!file || !actualMime || actualMime !== file.mimetype) {
    const error = new Error('The uploaded file is not a valid image matching its file type.');
    error.statusCode = 400;
    throw error;
  }
  return actualMime;
}

export async function storeImage(file, userId) {
  if (!file) return { image: '', imagePublicId: '' };
  const actualMime = validateImageFile(file);

  const config = cloudinaryConfig();
  const configuredCount = Object.values(config).filter(Boolean).length;
  if (configuredCount > 0 && configuredCount < 3) {
    const error = new Error('Cloudinary configuration is incomplete. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET together.');
    error.statusCode = 503;
    throw error;
  }
  if (!cloudinaryReady(config)) {
    if (process.env.VERCEL) {
      const error = new Error('Cloudinary image storage is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to the backend environment.');
      error.statusCode = 503;
      throw error;
    }
    return { image: imageDataUrl(file), imagePublicId: '' };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `closetly/${String(userId)}`;
  const signature = sign({ folder, timestamp }, config.apiSecret);
  const form = new FormData();
  form.append('file', new Blob([file.buffer], { type: actualMime }), file.originalname || 'wardrobe-image');
  form.append('api_key', config.apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`, { method: 'POST', body: form });
  } catch {
    const error = new Error('Cloudinary could not be reached. Check the backend network and try again.');
    error.statusCode = 502;
    throw error;
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.secure_url || !result.public_id) {
    const error = new Error('Cloudinary rejected the image upload. Check the Cloudinary environment settings and upload limits.');
    error.statusCode = 502;
    throw error;
  }
  return { image: result.secure_url, imagePublicId: result.public_id };
}

export async function deleteStoredImage(publicId) {
  if (!publicId) return;
  const config = cloudinaryConfig();
  if (!cloudinaryReady(config)) return;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = sign({ public_id: publicId, timestamp }, config.apiSecret);
  const form = new FormData();
  form.append('api_key', config.apiKey);
  form.append('timestamp', String(timestamp));
  form.append('public_id', publicId);
  form.append('signature', signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/destroy`, { method: 'POST', body: form });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !['ok', 'not found'].includes(result.result)) throw new Error('Cloudinary image cleanup failed.');
}
