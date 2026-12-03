export function normalize(raw) {
  const entries = [];
  const brands = raw.sheets.map(sheet => {
    const rows = sheet.rows.filter(row => row.row > 1 && typeof row.cells.find(c => c.column === 1)?.value === 'number');
    for (const row of rows) entries.push({ id: `${sheet.id}-${row.row}`, brandId: sheet.id, brand: sheet.name, name: row.cells.find(c => c.column === 0).value, score: row.cells.find(c => c.column === 1).value, sourceRow: row.row });
    return { id: sheet.id, name: sheet.name, count: rows.length };
  });
  return { source: raw.source, snapshot: '2026-12-03', brands, entries };
}
export function selectEntries(entries, { query = '', brand = 'all', perfect = false, sort = 'desc' } = {}) {
  const term = query.trim().toLocaleLowerCase();
  const result = entries.filter(e => (brand === 'all' || e.brandId === brand) && (!perfect || e.score === 5) && `${e.name} ${e.brand}`.toLocaleLowerCase().includes(term));
  if (sort !== 'source') result.sort((a, b) => sort === 'asc' ? a.score - b.score : b.score - a.score);
  return result;
}
export function randomEntry(entries, random = Math.random) {
  return entries.length ? entries[Math.floor(random() * entries.length)] : null;
}
