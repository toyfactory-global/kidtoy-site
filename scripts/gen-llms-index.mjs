// Regenerates the machine-readable product index inside public/llms.txt.
//
// Why: llms.txt described the categories but linked to no product at all, so an
// answer engine reading it could learn that we make "DOLLHOUSE" but not what a
// unit costs or what the MOQ is. The index below is generated from
// data/products.json on every build, so it can never drift from the catalogue.
//
// Run by `npm run build` before Astro so the file the gate validates is the
// file that ships.

import fs from 'node:fs';

const START = '<!-- PRODUCT-INDEX:START -->';
const END = '<!-- PRODUCT-INDEX:END -->';
const ANCHOR = '## Free buyer tools';

const products = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
const strip = (s) =>
  String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function specRows(bodyHtml) {
  const out = {};
  for (const m of String(bodyHtml || '').matchAll(/<tr>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/g)) {
    const k = strip(m[1]).toLowerCase();
    const v = strip(m[2]);
    if (k && v && !(k in out)) out[k] = v;
  }
  return out;
}

const row = (rows, ...keys) => {
  for (const k of keys) if (rows[k]) return rows[k];
  return '';
};

const lines = [];
lines.push(START);
lines.push('');
lines.push(`## Product index (${products.products.length} items)`);
lines.push('');
lines.push(
  'One line per sellable item: FOB unit price in USD, MOQ, units per export carton, carton CBM recorded for that item. Every line links to the product page that carries the full spec table.'
);
lines.push('');

let listed = 0;
for (const collection of products.collections) {
  const items = products.products.filter((p) => (p.collections || []).includes(collection.handle));
  if (!items.length) continue;
  lines.push(`### ${collection.title} (${items.length} items)`);
  lines.push('');
  for (const p of items) {
    const rows = specRows(p.body_html);
    const qty = (row(rows, 'export carton qty', 'quantity per full export carton') || '').match(/^(\d+)/)?.[1] || '';
    const cbm =
      (row(rows, 'carton volume', 'export carton volume', 'cbm') || '').match(/([0-9]+(?:\.[0-9]+)?)/)?.[1] || '';
    const unit = p.unit || 'pcs';
    const cartonSize = row(rows, 'carton dimension', 'carton size', 'outer export carton size');
    const bits = [`USD ${Number(p.price).toFixed(2)}/${unit.replace(/s$/, '')}`, `MOQ ${p.moq}`];
    if (qty) bits.push(`${qty}/carton`);
    if (cbm) bits.push(`${cbm} CBM per carton`);
    if (!qty && !cbm && cartonSize) bits.push(`carton ${cartonSize}`);
    lines.push(`- [${p.title}](https://kidtoycn.com/products/${p.handle}/) - ${bits.join(', ')}`);
    listed += 1;
  }
  lines.push('');
}

const uncategorised = products.products.filter((p) => !(p.collections || []).length);
if (uncategorised.length) {
  lines.push(`### Other (${uncategorised.length} items)`);
  lines.push('');
  for (const p of uncategorised) {
    lines.push(`- [${p.title}](https://kidtoycn.com/products/${p.handle}/) - USD ${Number(p.price).toFixed(2)}/${(p.unit || 'pcs').replace(/s$/, '')}, MOQ ${p.moq}`);
    listed += 1;
  }
  lines.push('');
}
lines.push(END);

const block = lines.join('\n');
let llms = fs.readFileSync('public/llms.txt', 'utf8');

if (llms.includes(START) && llms.includes(END)) {
  const before = llms.slice(0, llms.indexOf(START));
  const after = llms.slice(llms.indexOf(END) + END.length).replace(/^\n+/, '');
  llms = `${before}${block}\n\n${after}`;
} else if (llms.includes(ANCHOR)) {
  llms = llms.replace(ANCHOR, `${block}\n\n${ANCHOR}`);
} else {
  llms = `${llms.trimEnd()}\n\n${block}\n`;
}


/* The declared totals and per-category counts are what check-site.cjs compares
   against data/products.json. Keeping them in the generator means adding a
   product or a whole category can never leave llms.txt stale. */
const catCounts = {};
const moqValues = products.products.map((p) => Number(p.moq)).filter((n) => n > 0);
const priceValues = products.products.map((p) => Number(p.price)).filter((n) => n > 0);
const moqMin = Math.min(...moqValues);
const moqMax = Math.max(...moqValues);
const priceMin = Math.min(...priceValues);
const priceMax = Math.max(...priceValues);
products.products.forEach((p) => (p.collections || []).forEach((k) => (catCounts[k] = (catCounts[k] || 0) + 1)));
const outLines = llms.split(/\r?\n/);
for (let i = 0; i < outLines.length; i++) {
  const line = outLines[i];
  if (/Catalogue size:/.test(line)) {
    outLines[i] = line
      .replace(/Catalogue size:\s*\d+ product lines/, `Catalogue size: ${products.products.length} product lines`)
      .replace(/across\s+\d+\s+categor/, `across ${products.collections.length} categor`);
  }
  if (/Minimum order quantity/.test(line)) {
    outLines[i] = line
      .replace(/from \d+ pcs/, `from ${moqMin} pcs`)
      .replace(/is [\d.]+[–-][\d.]+ pcs/, `is ${moqMin}–${moqMax} pcs`);
  }
  if (/FOB price range/.test(line)) {
    outLines[i] = outLines[i].replace(/USD [\d.]+[–-][\d.]+/, `USD ${priceMin.toFixed(2)}–${priceMax.toFixed(2)}`);
  }
  const m = line.match(/collections\/([a-z0-9-]+)\//);
  if (m && catCounts[m[1]]) {
    const n = catCounts[m[1]];
    const word = `${n} line${n === 1 ? "" : "s"}`;
    if (/—\s*\d+\s+lines?/.test(line)) outLines[i] = line.replace(/—\s*\d+\s+lines?/, `— ${word}`);
    else outLines[i] = line.replace(/\s*$/, ` — ${word}`);
  }
}
llms = outLines.join("\n");
fs.writeFileSync('public/llms.txt', llms);
console.log(`[llms] product index: ${listed} items, file ${llms.length} bytes`);
