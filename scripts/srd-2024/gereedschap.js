#!/usr/bin/env node
// **Gereedschap komt in soorten, en de app kende alleen de soortnamen.**
//
// Een feat zegt zelden "je krijgt Smith's Tools". Hij zegt *"one type of
// Artisan's Tools of your choice"* — gemeten over de 1970 vaardigheidsteksten
// van Grisburgh: 43 noemen Artisan's Tools, 37 een Gaming Set, 23 een Musical
// Instrument. Dat is een **groep met leden**, en in de editor stond alleen de
// groepsnaam: je kon niet zeggen waaruit er dan gekozen wordt, en bij het
// invullen van een los stuk gereedschap had je geen lijst om uit te vissen.
//
// Dit script leidt die indeling af uit `bronnen/srd-items.json` (SRD 5.2,
// CC BY 4.0) — niets overgetikt. Drie dingen zitten daar door elkaar en worden
// hier uit elkaar gehaald:
//
//   1. **Prijsdubbels.** Elk stuk staat er twee keer in, één keer met het
//      bedrag erachter: "Smith's tools" én "Smith's Tools (20 GP)". De versie
//      mét bedrag heeft de nette hoofdletters, de versie zonder is de naam —
//      dus we nemen de naam van de eerste en de schrijfwijze van de tweede.
//   2. **Twee schrijfwijzen voor een lid van een groep.** Een luit staat er als
//      "Musical Instrument, Lute" én als kale "Lute". Hetzelfde bij de spellen
//      ("Dice set" naast "Gaming Set, Dice").
//   3. **Artisan's Tools staat nergens als groep.** Wat eronder valt is wat
//      overblijft: gereedschap dat niet in een genoemde groep zit en niet op de
//      korte lijst losse stukken staat. Die lijst staat hieronder met de reden
//      erbij — het zijn de kits die in de PHB hun eigen regel hebben.
//
//   node scripts/srd-2024/gereedschap.js
//   node scripts/srd-2024/gereedschap.js --schrijf
const fs   = require('fs');
const path = require('path');

const BRON = path.join(__dirname, '..', '..', 'bronnen', 'srd-items.json');
const UIT  = path.join(__dirname, '..', '..', 'bronnen', 'gereedschap.json');
const schrijf = process.argv.includes('--schrijf');

// Gereedschap dat **niet** van een ambacht is: elk hiervan heeft in de PHB zijn
// eigen regel of tabel, en geen van alle valt onder "one type of Artisan's
// Tools". Zonder deze lijst zou een Healer's Kit een ambacht worden.
const LOS = ["Disguise Kit", "Forgery Kit", "Healer's Kit", "Herbalism Kit",
             "Climber's Kit", "Mess Kit", "Navigator's Tools", "Poisoner's Kit",
             "Thieves' Tools"];

const items = JSON.parse(fs.readFileSync(BRON, 'utf8')).items
  .filter(x => x.itemType === 'Tools')
  .map(x => String(x.name || '').trim());

// ── 1. prijsdubbels samenvouwen ────────────────────────────────────────────
// De naam zonder bedrag is de sleutel; de schrijfwijze mét bedrag wint, want
// die heeft de hoofdletters van de tabel ("Potter's tools" → "Potter's Tools").
const sleutel = (n) => n.replace(/\s*\(\d+\s*GP\)\s*$/i, '').trim().toLowerCase();
const namen = new Map();
for (const n of items) {
  const s = sleutel(n);
  const kaal = n.replace(/\s*\(\d+\s*GP\)\s*$/i, '').trim();
  const metPrijs = /\(\d+\s*GP\)/i.test(n);
  if (!namen.has(s) || metPrijs) namen.set(s, kaal);
}

// ── 2. groepen met hun leden ───────────────────────────────────────────────
const groepen = new Map();
const over = [];
for (const naam of namen.values()) {
  const m = naam.match(/^(Gaming Set|Musical Instrument),\s*(.+)$/i);
  if (m) {
    const g = m[1].replace(/gaming set/i, 'Gaming Set').replace(/musical instrument/i, 'Musical Instrument');
    if (!groepen.has(g)) groepen.set(g, []);
    groepen.get(g).push(m[2].trim());
  } else over.push(naam);
}

// Een kaal "Lute" of "Dice set" is datzelfde lid nog een keer. Vergelijken op
// het eerste woord: "Pan flute" staat er als lid "Pan Flute", en "Playing card
// set" als "Playing Cards".
const ledenWoorden = new Set();
for (const leden of groepen.values()) for (const l of leden) ledenWoorden.add(l.split(/\s+/)[0].toLowerCase());
const losSet = new Set(LOS.map(x => x.toLowerCase()));
const ambacht = [], los = [];
for (const naam of over) {
  if (losSet.has(naam.toLowerCase())) { los.push(naam); continue; }
  if (ledenWoorden.has(naam.split(/\s+/)[0].toLowerCase())) continue;  // dubbel van een groepslid
  ambacht.push(naam);
}

const uit = {
  bron: 'SRD 5.2 (CC BY 4.0), afgeleid uit bronnen/srd-items.json',
  opgehaald: new Date().toISOString().slice(0, 10),
  groepen: [
    { naam: "Artisan's Tools", leden: ambacht.sort() },
    ...[...groepen].sort().map(([naam, leden]) => ({ naam, leden: leden.sort() })),
  ],
  los: los.sort(),
};

for (const g of uit.groepen) console.log(`${String(g.leden.length).padStart(3)}  ${g.naam}\n     ${g.leden.join(', ')}`);
console.log(`${String(uit.los.length).padStart(3)}  (los)\n     ${uit.los.join(', ')}`);

if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
fs.writeFileSync(UIT, JSON.stringify(uit, null, 2) + '\n');
console.log(`\nGeschreven: ${UIT}`);
