// Pulls ABS figures for every ACT suburb (SAL) from the ABS Data API (no key needed)
// and writes data/act-suburbs.json. Run: node fetch.mjs
import { writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const API = 'https://data.api.abs.gov.au/rest/data';
// [short name, dataflow, key filter, column holding the SAL code, columns naming the figure]
const TABLES = [
  ['G01', 'C21_G01_SAL', '3...SAL.8', 'REGION', ['PCHAR']],          // persons, ACT only
  ['G02', 'C21_G02_SAL', '..SAL.8', 'REGION', ['MEDAVG']],            // medians and averages, ACT only
  ['SEIFA', 'ABS_SEIFA2021_SAL', 'all', 'SAL', ['SEIFAINDEXTYPE', 'SEIFA_MEASURE']], // no state filter, so ACT codes kept below
];

// Splits one CSV line, keeping commas inside quotes.
function splitCsv(line) {
  const out = []; let cur = ''; let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === ',' && !q) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

const suburbs = {};
for (const [name, flow, key, regionCol, labelCols] of TABLES) {
  const res = await fetch(`${API}/${flow}/${key}?format=csvfilewithlabels`, { signal: AbortSignal.timeout(300_000) });
  if (!res.ok) throw new Error(`${flow}: HTTP ${res.status}`);
  const [head, ...rows] = (await res.text()).trim().split(/\r?\n/).map(splitCsv);
  const col = (id) => head.indexOf(id);
  for (const r of rows) {
    const code = r[col(regionCol)];
    if (!code.startsWith('8')) continue; // ACT SAL codes start with 8
    // With labels on, the label sits in the column right after each code.
    const label = labelCols.map((c) => (c === 'SEIFAINDEXTYPE' ? r[col(c)] : r[col(c) + 1])).join(' ');
    const s = (suburbs[code] ??= { name: r[col(regionCol) + 1] });
    (s[name] ??= {})[label] = Number(r[col('OBS_VALUE')]);
  }
}

// Self-check so a broken pull never replaces good data.
const codes = Object.keys(suburbs);
assert.ok(codes.length > 100, `only ${codes.length} ACT suburbs`);
assert.equal(suburbs['80041']?.name, 'Coombs');
assert.equal(suburbs['80041'].G02['Median age of persons'], 30);
for (const c of codes) assert.ok(!Number.isNaN(suburbs[c].G01?.['Total persons'] ?? 0), c);

const out = {
  source: 'Australian Bureau of Statistics, Census 2021 (G01, G02) and SEIFA 2021, by Suburbs and Localities (SAL)',
  licence: 'CC BY 4.0, https://creativecommons.org/licenses/by/4.0/',
  attribution: 'Source: Australian Bureau of Statistics',
  // Sorted so a monthly run only shows a diff when the ABS figures change.
  suburbs: Object.fromEntries(codes.sort().map((c) => [c, Object.fromEntries(Object.entries(suburbs[c]).map(
    ([k, v]) => [k, typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort()) : v]))])),
};
await mkdir('data', { recursive: true });
await writeFile('data/act-suburbs.json', JSON.stringify(out, null, 1) + '\n');
console.log(`Wrote ${codes.length} ACT suburbs`);
