export function defaultFilters() {
  return { query: '', brand: 'all', perfect: false, sort: 'desc' };
}
export function selectEntries(entries, { query = '', brand = 'all', perfect = false, sort = 'desc' } = {}) {
  const term = query.trim().toLocaleLowerCase();
  const result = entries.filter(entry =>
    (brand === 'all' || entry.brandId === brand) &&
    (!perfect || entry.score === 5) &&
    `${entry.name} ${entry.brand}`.toLocaleLowerCase().includes(term)
  );
  if (sort !== 'source') {
    result.sort((a, b) => sort === 'asc' ? a.score - b.score : b.score - a.score);
  }
  return result;
}
export function randomEntry(entries, random = Math.random) {
  return entries.length ? entries[Math.floor(random() * entries.length)] : null;
}

export function indexImages(manifest) {
  return new Map(manifest.entries.map(entry => [entry.entryId, {
    images: entry.images.filter(photo => photo.verified === true),
    missingReason: entry.missingReason || ''
  }]));
}

export function selectPhotos(resource, entryId) {
  if (resource.status !== 'ready') {
    return {
      images: [],
      message: resource.status === 'error' ? '商品图片资料加载失败' : '商品图片资料加载中',
      missingReason: ''
    };
  }
  const entry = resource.entries.get(entryId);
  const images = entry?.images || [];
  return {
    images,
    message: images.length ? '' : '商品图片待补充',
    missingReason: images.length ? '' : (entry?.missingReason || '尚未收录经核实的对应商品图片，评分记录照常保留。')
  };
}
