import jwt from 'jsonwebtoken';
import multer from 'multer';

export const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

export function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}

export const uploadClothingImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, done) => ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)
    ? done(null, true)
    : done(new Error('Images must use JPEG, PNG, WebP, or GIF format.'))
});

export const imageDataUrl = file => file ? `data:${file.mimetype};base64,${file.buffer.toString('base64')}` : undefined;
