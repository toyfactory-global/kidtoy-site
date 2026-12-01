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

// Only the explicit "Certification" spec row counts. Scanning the body copy for
// tokens like "CE" would match inside ordinary words and end up advertising a
// certificate the item does not carry - the same rule the product page follows.
const certLabel = (rows) => {
  const explicit = row(rows, 'certification', 'certifications');
  if (explicit && !/^(0|-|n\/a|none|no)$/i.test(explicit)) return explicit;
  return 'testing on request';
};

const lines = [];
lines.push(START);
lines.push('');
lines.push(`## Product index (${products.products.length} items)`);
lines.push('');
lines.push(
  'One line per sellable item: FOB unit price in USD, MOQ, units per export carton, carton CBM and the testing position recorded for that item. Every line links to the product page that carries the full spec table.'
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
    bits.push(certLabel(rows));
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

fs.writeFileSync('public/llms.txt', llms);
console.log(`[llms] product index: ${listed} items, file ${llms.length} bytes`);
