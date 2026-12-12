const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.length > 0;

function requireShape(valid, resource) {
  if (!valid) throw new TypeError(`Invalid ${resource} data`);
}

export function validateRatings(data) {
  requireShape(object(data) && text(data.source) && text(data.snapshot) &&
    Array.isArray(data.brands) && Array.isArray(data.entries), 'ratings');
  requireShape(data.brands.every(brand => object(brand) && text(brand.id) && text(brand.name) &&
    Number.isInteger(brand.count) && brand.count >= 0), 'ratings');
  const brandIds = new Set(data.brands.map(brand => brand.id));
  requireShape(brandIds.size === data.brands.length && data.entries.every(entry =>
    object(entry) && text(entry.id) && brandIds.has(entry.brandId) && text(entry.brand) &&
    text(entry.name) && Number.isFinite(entry.score) && entry.score >= 0 && entry.score <= 5 &&
    Number.isInteger(entry.sourceRow) && entry.sourceRow > 0
  ) && new Set(data.entries.map(entry => entry.id)).size === data.entries.length, 'ratings');
  return data;
}

export function validateManifest(manifest) {
  requireShape(object(manifest) && Array.isArray(manifest.entries), 'image manifest');
  const kinds = new Set(['official', 'official-partner', 'media', 'user']);
  requireShape(manifest.entries.every(entry => object(entry) && text(entry.entryId) &&
    Array.isArray(entry.images) &&
    (entry.missingReason === undefined || typeof entry.missingReason === 'string') &&
    entry.images.every(photo => object(photo) && typeof photo.verified === 'boolean' &&
      (!photo.verified || (text(photo.localPath) && text(photo.alt) && text(photo.sourcePage) &&
        text(photo.sourceTitle) && kinds.has(photo.sourceKind) &&
        Number.isInteger(photo.width) && photo.width > 0 &&
        Number.isInteger(photo.height) && photo.height > 0)))
  ) && new Set(manifest.entries.map(entry => entry.entryId)).size === manifest.entries.length, 'image manifest');
  return manifest;
}

export async function readJSON(url, validate, fetcher = fetch) {
  const response = await fetcher(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return validate(await response.json());
}
