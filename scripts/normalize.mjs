// Offline conversion only; the browser consumes the reviewed JSON snapshot.
export function normalize(raw) {
  if (typeof raw.retrievedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(raw.retrievedAt) || Number.isNaN(Date.parse(raw.retrievedAt))) {
    throw new TypeError('Snapshot requires an ISO retrievedAt timestamp.');
  }

  const entries = [];
  const brands = raw.sheets.map(sheet => {
    const rows = sheet.rows.filter(row => row.row > 1 && typeof row.cells.find(cell => cell.column === 1)?.value === 'number');
    for (const row of rows) {
      entries.push({
        id: `${sheet.id}-${row.row}`,
        brandId: sheet.id,
        brand: sheet.name,
        name: row.cells.find(cell => cell.column === 0).value,
        score: row.cells.find(cell => cell.column === 1).value,
        sourceRow: row.row,
      });
    }
    return { id: sheet.id, name: sheet.name, count: rows.length };
  });

  return { source: raw.source, snapshot: raw.retrievedAt.slice(0, 10), brands, entries };
}
