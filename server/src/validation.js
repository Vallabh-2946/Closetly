export const CLOTHING_UPDATE_FIELDS = Object.freeze([
  'name', 'category', 'type', 'colour', 'brand', 'size', 'season', 'image', 'description', 'isFavourite'
]);

export function pickClothingUpdates(input = {}) {
  return Object.fromEntries(
    Object.entries(input && typeof input === 'object' ? input : {}).filter(([key]) => CLOTHING_UPDATE_FIELDS.includes(key))
  );
}

export function normalizeEmail(value = '') {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function isValidDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
