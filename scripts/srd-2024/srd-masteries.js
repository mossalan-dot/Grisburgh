#!/usr/bin/env node
// De acht mastery properties uit de SRD 5.2, woordelijk (CC BY 4.0), via Open5e.
//
//   node scripts/srd-2024/srd-masteries.js [--schrijf]
//
// Welk wapen welke property heeft staat al op het wapen zelf, in srd-items.json.
const fs = require('fs'), path = require('path');
const DOEL = path.join(__dirname, '..', '..', 'bronnen', 'srd-masteries.json');
(async () => {
  const r = await fetch('https://api.open5e.com/v2/weaponproperties/?limit=100&document__key=srd-2024');
  if (!r.ok) throw new Error(`Open5e gaf ${r.status}`);
  const masteries = (await r.json()).results.filter(p => p.type === 'Mastery').map(p => ({ naam: p.name, desc: p.desc })).sort((a, b) => a.naam.localeCompare(b.naam));
  if (masteries.length !== 8) throw new Error(`Acht verwacht, ${masteries.length} gekregen`);
  const uit = JSON.stringify({ bron: 'System Reference Document 5.2, Wizards of the Coast, CC BY 4.0', masteries }, null, 1) + '\n';
  console.log(masteries.map(m => m.naam).join(', '));
  if (process.argv.includes('--schrijf')) { fs.writeFileSync(DOEL, uit); console.log('geschreven'); }
})().catch(e => { console.error(e.message); process.exit(1); });
