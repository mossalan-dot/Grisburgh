#!/usr/bin/env node
// De Eldritch Invocations uit de System Reference Document 5.2.
//
//   node scripts/srd-2024/srd-invocaties.js <warlock.md> [--schrijf]
//
// Alle 28 invocations uit de 2024-regels staan in de SRD en dus onder CC BY 4.0:
// die gaan met hun volledige tekst mee, bij elke campagne. Wat alleen in oudere
// boeken staat hoort hier niet in; daarvan kent `klassekeuzes.json` de naam.
//
// De markdown komt van https://github.com/springbov/dndsrd5.2_markdown
// (src/03_Classes/11_Warlock.md).
const fs = require('fs'), path = require('path');
const [, , pad, schrijf] = process.argv;
if (!pad) { console.error('Geef het pad naar 11_Warlock.md'); process.exit(1); }
const md = fs.readFileSync(pad, 'utf8');
const deel = md.slice(md.indexOf('### Eldritch Invocation Options'), md.indexOf('### Warlock Spell List'));

// Wat je bij een invocation nog zelf moet invullen. Een cantrip of een feat kun je
// niet raden; bij de drie pacten is het je wapen, je familiar of je boek.
const KEUZE = {
  'Agonizing Blast': 'Cantrip', 'Eldritch Spear': 'Cantrip', 'Repelling Blast': 'Cantrip',
  'Lessons of the First Ones': 'Origin feat', 'Pact of the Blade': 'Wapen', 'Pact of the Chain': 'Familiar', 'Pact of the Tome': 'Cantrips en Rituals',
};
const opties = deel.split(/^#### /m).slice(1).map(blok => {
  const [kop, ...rest] = blok.split('\n');
  const naam = kop.replace(/\*/g, '').trim();
  let tekst = rest.join('\n').trim();
  const eis = tekst.match(/^\*Prerequisite: ([^*]+)\*\s*/);
  if (eis) tekst = tekst.slice(eis[0].length).trim();
  // Eén foutje in deze omzetting: het gedachtestreepje viel weg.
  tekst = tekst.replace('Darkness both magical and nonmagical—within', 'Darkness—both magical and nonmagical—within');
  const level = Number(eis?.[1].match(/Level (\d+)\+/)?.[1]) || 0, vraagt = eis?.[1].match(/, ([\w ]+) Invocation/)?.[1];
  return {
    naam, ...(level ? { level } : {}), ...(vraagt ? { vraagt } : {}),
    ...(/\*\*Repeatable\.\*\*/.test(tekst) ? { meermaals: true } : {}),
    ...(KEUZE[naam] ? { keuze: KEUZE[naam] } : {}), desc: tekst.replace(/\n{2,}/g, '\n\n'),
  };
});
const uit = {
  _bron: 'System Reference Document 5.2, Wizards of the Coast LLC, CC BY 4.0. Gegenereerd met scripts/srd-2024/srd-invocaties.js.',
  opties,
};
console.log(`${opties.length} invocations, ${opties.filter(o => o.vraagt).length} vragen een andere, ${opties.filter(o => o.meermaals).length} mogen vaker`);
if (schrijf === '--schrijf') { fs.writeFileSync(path.join(__dirname, '../../bronnen/srd-invocaties.json'), JSON.stringify(uit, null, 1) + '\n'); console.log('geschreven'); }
