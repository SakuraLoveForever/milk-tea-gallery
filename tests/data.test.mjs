import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalize } from '../scripts/normalize.mjs';
import { selectEntries, randomEntry } from '../dist/data.mjs';
const raw = JSON.parse(fs.readFileSync(new URL('../sources/tencent-ratings-2026-12-03.json', import.meta.url)));
const data = normalize(raw);
const shipped = JSON.parse(fs.readFileSync(new URL('../dist/data.json', import.meta.url)));
test('shipped JSON is exactly normalized source',()=>assert.deepEqual(shipped,data));
test('snapshot date follows source retrieval date without changing ratings', () => {
  const later = normalize({ ...raw, retrievedAt: '2026-12-12T01:02:03.000Z' });
  assert.equal(later.snapshot, '2026-12-12');
  assert.deepEqual(later.entries, data.entries);
  assert.deepEqual(later.brands, data.brands);
  assert.equal(raw.retrievedAt, '2026-12-03T06:28:35.492Z');
  for (const retrievedAt of [undefined, '', 'not-a-date']) {
    assert.throws(() => normalize({ ...raw, retrievedAt }), /retrievedAt/);
  }
});
test('snapshot has every genuine worksheet/row and exact score', () => {
  assert.equal(data.brands.length, 14);
  assert.equal(data.entries.length, 50);
  assert.equal(data.entries.filter(e => e.score === 5).length, 5);
  assert.ok(Math.abs(data.entries.reduce((s,e)=>s+e.score,0)/50 - 3.788) < 1e-12);
  assert.equal(new Set(data.entries.map(e=>e.id)).size,50);
  for (const sheet of raw.sheets) {
    const brand = data.brands.find(b=>b.id===sheet.id);
    assert.equal(brand.name,sheet.name);
    const expected = sheet.rows.filter(r=>r.row>1 && typeof r.cells.find(c=>c.column===1)?.value === 'number');
    assert.equal(brand.count, expected.length);
    for(const row of expected){
      const entry=data.entries.find(e=>e.id===`${sheet.id}-${row.row}`);
      assert.equal(entry.name,row.cells.find(c=>c.column===0).value);
      assert.equal(entry.score,row.cells.find(c=>c.column===1).value);
      assert.equal(entry.brand,sheet.name);
      assert.equal(entry.sourceRow,row.row);
    }
  }
  assert.equal(data.brands.find(b=>b.name==='古茗').count,0);
});
test('queries trim, search names and brands, each brand exact',()=>{
  for(const brand of data.brands){
    const entries=selectEntries(data.entries,{brand:brand.id});
    assert.equal(entries.length,brand.count);
    assert.ok(entries.every(e=>e.brandId===brand.id));
  }
  assert.equal(selectEntries(data.entries,{query:'  益禾堂  '}).length,data.brands.find(b=>b.name==='益禾堂').count);
  assert.ok(selectEntries(data.entries,{query:'葡萄'}).every(e=>e.name.includes('葡萄')));
  assert.equal(selectEntries(data.entries,{query:'不存在的饮品'}).length,0);
});
test('numeric ordering remains source-stable on ties without mutating input',()=>{
  const before=data.entries.map(e=>e.id);
  for(const sort of ['desc','asc']){
    const result=selectEntries(data.entries,{sort});
    assert.ok(result.every((e,i)=>i===0||(sort==='asc'?e.score>=result[i-1].score:e.score<=result[i-1].score)));
    for(const score of new Set(result.map(e=>e.score))) assert.deepEqual(result.filter(e=>e.score===score).map(e=>e.id),data.entries.filter(e=>e.score===score).map(e=>e.id));
  }
  assert.deepEqual(data.entries.map(e=>e.id),before);
  assert.deepEqual(selectEntries(data.entries,{sort:'source'}).map(e=>e.id),before);
});
test('perfect mode and random only return current source matches, empty gives null',()=>{
  const result=selectEntries(data.entries,{perfect:true});
  assert.equal(result.length,5);
  assert.ok(result.every(e=>e.score===5));
  assert.equal(randomEntry([],()=>0.5),null);
  assert.equal(randomEntry(result,()=>0),result[0]);
  assert.equal(randomEntry(result,()=>0.999),result.at(-1));
  assert.equal(selectEntries(data.entries,{brand:data.brands.find(b=>b.name==='古茗').id,perfect:true}).length,0);
});

