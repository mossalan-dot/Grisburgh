#!/usr/bin/env node
// **De tabel die in elk klassehoofdstuk vooraan staat.**
//
// Een class verandert per level op meer manieren dan features alleen: een
// Barbarian krijgt Rages, Rage Damage en Weapon Mastery, een Artificer Plans
// Known en Magic Items, een Monk Martial Arts, Focus Points en Unarmored
// Movement. Die kolommen stonden nergens — de app kende alleen de spell slots
// (`SLOT_VOL` in routes/api.js) en wat `lib/klassekrachten.js` als bron van
// een kracht bijhoudt.
//
// Dit haalt ze uit de 5etools-spiegel, net als `subclasses-nieuwste.js` en
// `species-basis.js`. **Alleen kolomnamen en getallen** — dezelfde grens als
// overal: een naam en een getal zijn geen beschermd werk, de tekst eromheen
// wel. Vandaar ook dat er geen enkele beschrijving in dit bestand belandt.
//
// **De nieuwste druk wint**, zoals bij de subclasses: XPHB boven PHB, en voor
// de Artificer EFA (Eberron: Forge of the Artificer) boven TCE. Een druk
// zonder tabel (de Warhammer-of-War-herdrukken hebben er geen) telt niet mee.
//
//   node scripts/srd-2024/klassetabel.js
//   node scripts/srd-2024/klassetabel.js --schrijf
const fs    = require('fs');
const path  = require('path');
const https = require('https');

const UIT = path.join(__dirname, '..', '..', 'bronnen', 'klassetabel.json');
const schrijf = process.argv.includes('--schrijf');
const BASIS = 'https://raw.githubusercontent.com/5etools-mirror-3/5etools-src/main/data/class';

// De veertien die deze app meelevert. Blood Hunter is geen 5etools-core en
// mag ontbreken; dat is geen fout maar een feit.
const KLASSEN = ['artificer', 'barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk',
                 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard', 'bloodhunter'];

// Hoe nieuw een druk is. Hoger wint; wat hier niet in staat is ouder dan
// alles wat er wel in staat.
const DRUK = { EFA: 40, XPHB: 30, TCE: 20, PHB: 10 };
const rang = (bron) => DRUK[String(bron || '').toUpperCase()] ?? 0;

const haal = (u) => new Promise((res, rej) => {
  https.get(u, (r) => {
    if (r.statusCode !== 200) { r.resume(); return rej(new Error(`HTTP ${r.statusCode}`)); }
    let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => res(b));
  }).on('error', rej);
});

// `{@filter Cantrips Known|spells|level=0|class=bard}` → `Cantrips Known`.
// De kop is wat je leest; de filterlink erachter is van hun eigen site.
const kaleKop = (s) => String(s ?? '')
  .replace(/\{@\w+\s+([^|}]+)[^}]*\}/g, '$1')
  .replace(/\s+/g, ' ')
  .trim();

// Drie celvormen komen voor, en het zijn alle drie getallen: een kaal getal,
// een bonus (+2) en een dobbelsteen (1d6). Meer niet — nagekeken over alle
// dertien classes.
function kaleCel(c) {
  if (c === null || c === undefined) return '—';
  // Een 0 in de slottabel betekent "dat niveau heb je nog niet"; op het
  // kaartje leest een leeg vakje dat beter dan een nul.
  if (c === 0) return '';
  if (typeof c === 'string' || typeof c === 'number') return kaleKop(c) || '—';
  if (c.type === 'bonus')      return `+${c.value}`;
  if (c.type === 'bonusSpeed') return `+${c.value} ft.`;
  if (c.type === 'dice') {
    const d = (c.toRoll || [])[0] || {};
    return `${d.number || 1}d${d.faces || '?'}`;
  }
  return '—';
}

async function klasse(sleutel) {
  let data;
  try { data = JSON.parse(await haal(`${BASIS}/class-${sleutel}.json`)); }
  catch (e) { return { fout: e.message }; }

  // **De spell slots staan in een eigen veld.** Een gewone kolomgroep heeft
  // `rows`; de slottabel heeft `rowsSpellProgression` met kale getallen per
  // spreukniveau. Zonder deze tweede vorm miste elke volle caster precies de
  // tabel waar het hem om gaat.
  const heeftTabel = (c) => (c.classTableGroups || [])
    .some(g => (g.rows || []).length || (g.rowsSpellProgression || []).length);

  let beste = null;
  for (const c of (data.class || [])) {
    if (!heeftTabel(c)) continue;
    if (!beste || rang(c.source) > rang(beste.source)) beste = c;
  }
  if (!beste) return { fout: 'geen tabel' };

  const groepen = [];
  for (const g of (beste.classTableGroups || [])) {
    const bron = (g.rows || []).length ? g.rows : (g.rowsSpellProgression || []);
    if (!bron.length) continue;
    const kolommen = (g.colLabels || []).map(kaleKop);
    const rijen = {};
    bron.forEach((r, i) => { rijen[i + 1] = r.map(kaleCel); });
    groepen.push({ ...(g.title ? { titel: kaleKop(g.title) } : {}), kolommen, rijen });
  }
  return { naam: beste.name, druk: beste.source, groepen };
}

(async () => {
  const uit = {
    bron: '5etools-mirror-3/5etools-src — de klassetabel, nieuwste druk per class',
    let_op: 'Alleen kolomnamen en getallen. De tekst van een class hoort hier niet.',
    opgehaald: new Date().toISOString().slice(0, 10),
    klassen: {},
  };
  for (const k of KLASSEN) {
    const r = await klasse(k);
    if (r.fout) { console.log(`${k.padEnd(12)} overgeslagen (${r.fout})`); continue; }
    uit.klassen[r.naam] = { druk: r.druk, groepen: r.groepen };
    const kol = r.groepen.map(g => (g.kolommen.join(', ') || g.titel)).join(' | ');
    console.log(`${r.naam.padEnd(12)} ${r.druk.padEnd(5)} ${r.groepen.length} groep(en)  ${kol.slice(0, 80)}`);
  }
  const n = Object.keys(uit.klassen).length;
  if (!schrijf) { console.log(`\n${n} classes. Proefronde — draai opnieuw met --schrijf.`); return; }
  fs.writeFileSync(UIT, JSON.stringify(uit, null, 2) + '\n');
  console.log(`\nGeschreven: ${UIT} (${n} classes)`);
})();
