#!/usr/bin/env node
// De tien Metamagic Options uit de System Reference Document 5.2 (CC BY 4.0).
//
//   node scripts/srd-2024/srd-metamagic.js <sorcerer.md> [--schrijf]
//
// De markdown komt van https://github.com/springbov/dndsrd5.2_markdown
// (src/03_Classes/10_Sorcerer.md).
const fs = require('fs'), path = require('path');
const [, , pad, schrijf] = process.argv;
if (!pad) { console.error('Geef het pad naar 10_Sorcerer.md'); process.exit(1); }
const md = fs.readFileSync(pad, 'utf8');
const deel = md.slice(md.indexOf('### Metamagic Options'), md.indexOf('### Sorcerer Spell List'));
const opties = deel.split(/^#### /m).slice(1).map(blok => {
  const [naam, ...rest] = blok.split('\n'), tekst = rest.join('\n');
  const kost = Number(tekst.match(/\*Cost: (\d+) Sorcery Points?\*/)[1]);
  // Een alinea die midden in een zin ophoudt is een bladzijde-einde uit de pdf.
  const alineas = tekst.replace(/\*Cost: [^*]+\*/, '').trim().split(/\n\s*\n/).reduce((uit, a) => {
    const t = a.replace(/\s+/g, ' ').replace(/\*/g, '').trim();
    if (uit.length && !/[.:!?]$/.test(uit[uit.length - 1])) uit[uit.length - 1] += ` ${t}`; else if (t) uit.push(t);
    return uit;
  }, []);
  return { naam: naam.trim(), kost, tekst: alineas };
});
if (opties.length !== 10) { console.error(`Tien verwacht, ${opties.length} gevonden`); process.exit(1); }
console.log(opties.map(o => `${o.kost}  ${o.naam} (${o.tekst.length})`).join('\n'));
if (schrijf) fs.writeFileSync(path.join(__dirname, '..', '..', 'bronnen', 'srd-metamagic.json'), `${JSON.stringify(opties, null, 1)}\n`);
