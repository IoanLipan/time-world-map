// Regenerates src/d/istoric.json (territory -> {year: km²}) and checks that all data files agree.
// Run after changing anything in src/d/:  npm run check
import fs from 'node:fs';
import assert from 'node:assert/strict';

const dir = new URL('../src/d/', import.meta.url);
const read = f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'));
const file = y => (y < 0 ? 'bc' + -y : 'ad' + y) + '.json';

const momente = read('momente.json');
const culori = read('culori.json');
const fise = read('fise.json');
const en = read('en.json');
const istoric = {};

for (const m of momente) {
  assert.equal(m.lume.length, 4, `${m.an}: needs 4 regional facts`);
  assert.equal(en.momente[m.an]?.lume.length, 4, `${m.an}: English texts missing`);
  assert.ok(m.pop > 0 && m.text, `${m.an}: population or caption missing`);
  for (const { properties: p } of read(file(m.an)).objects.m.geometries) {
    const g = p.g || p.n;
    if (!g) continue;
    assert.ok(g in culori, `${m.an}: no colour for "${g}"`);
    const h = (istoric[g] ??= {});
    h[m.an] = (h[m.an] || 0) + p.a;
  }
}
const ani = momente.map(m => m.an);
assert.deepEqual(ani, [...ani].sort((a, b) => a - b), 'years out of order');
const maps = fs.readdirSync(dir).filter(f => /^(bc|ad)\d+\.json$/.test(f));
assert.equal(maps.length, ani.length, 'map files and years differ');
for (const n in fise) {
  assert.ok(n in istoric, `description for unknown territory "${n}"`);
  assert.ok(en.fise[n], `no English description for "${n}"`);
}

fs.writeFileSync(new URL('istoric.json', dir), JSON.stringify(istoric));
console.log(`OK: ${ani.length} years, ${Object.keys(istoric).length} territories, ${Object.keys(fise).length} descriptions`);
