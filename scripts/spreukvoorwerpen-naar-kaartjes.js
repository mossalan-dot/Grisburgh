#!/usr/bin/env node
// **Dertien kaartjes voor wat een spreuk je geeft.**
//
// `bronnen/spreukvoorwerpen.json` is de lijst; dit script zet hem om in echte
// voorwerp-kaartjes in `entities.json`, zodat ze in het archieftabblad staan
// waar alle andere voorwerpen ook staan. Eén deur dus — dezelfde keuze als bij
// de oproepbare wezens, die ook in het bestiarium zelf terechtkwamen in plaats
// van in een tweede sectie.
//
// **Twee soorten, en het verschil heeft gevolgen.**
//   - `ontstaat: 'opgeroepen'` (12×) — de spreuk maakt het ding en het verdwijnt
//     weer. Die krijgen `data.uitSpreuk`, en daarmee weigert de server ze te
//     verkopen en laat `_kiesWillekeurigVoorwerp` ze uit elke schatkist.
//   - `ontstaat: 'component'` (1×) — de saffier van Instant Summons koop je
//     juist, voor 1.000 gp; de spreuk schrijft er alleen een naam in. Die wordt
//     een gewoon kaartje met een prijs en een gekoppelde spreuk
//     (`data.spellIndexes`, het veld dat daar al voor is).
//
// **Ruilen is per kaartje.** Niet alles wat je oproept is aan jou gebonden:
// Goodberry zegt "A creature can take a Bonus Action to eat one berry" en Magic
// Stone zelfs "if someone else attacks with the pebble" — die zijn bedoeld om
// uit te delen. Alleen wat je zelf in de hand houdt krijgt `nietRuilbaar`.
//
//   node scripts/spreukvoorwerpen-naar-kaartjes.js <campagne>
//   node scripts/spreukvoorwerpen-naar-kaartjes.js <campagne> --schrijf
const fs   = require('fs');
const path = require('path');

const args     = process.argv.slice(2);
const campagne = args.find(a => !a.startsWith('--'));
const schrijf  = args.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'entities.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

const BRON    = require('../bronnen/spreukvoorwerpen.json');
const SPELLS  = (() => {
  const d = require('../bronnen/spells-2024.json');
  return d.results || d.spells || d;
})();
const duur = require('../lib/spreukduur.js');

const nrm = (s) => String(s || '').replace(/[’']/g, "'").toLowerCase().trim();
const spreukVan = (naam) => SPELLS.find(s => nrm(s.name) === nrm(naam));

// Wie deelt uit, en wie niet? Uit de spreuktekst zelf, niet uit een gevoel: de
// spreuk moet zeggen dat een ánder hem mag gebruiken.
const DEELBAAR = new Set(['goodberry', 'magic-stone']);

const entities = JSON.parse(fs.readFileSync(PAD, 'utf8'));
if (!Array.isArray(entities.voorwerpen)) entities.voorwerpen = [];

const bestaat = (v) => entities.voorwerpen.find(x =>
  nrm(x.name) === nrm(v.naam)
  || (v.ontstaat === 'opgeroepen' && nrm(x.data?.uitSpreuk) === nrm(spreukVan(v.geeft)?.index)));

function kaartjeVan(v) {
  const sp = spreukVan(v.geeft);
  const d = { itemType: v.itemType || 'Wondrous Item' };

  // Wat het doet. `werking` is de as waarop de mechanische velden hangen; AC en
  // HP van het ding zelf horen daar níét bij (dat is `defense`, en dat gaat over
  // wat een harnas jóu geeft).
  const werking = [];
  if (v.damage)  { werking.push('attack');  d.damage  = v.damage; }
  if (v.healing) { werking.push('healing'); d.healing = v.healing; }
  if (werking.length) d.werking = JSON.stringify(werking);

  if (v.props?.length) d.weaponProperties = JSON.stringify(v.props);
  if (v.ac !== undefined) d.eigenAC = String(v.ac);
  if (v.hp !== undefined) d.eigenHP = String(v.hp);
  if (v.gebruik)   d.gebruik   = v.gebruik;
  if (v.verbruikt) d.verbruikt = 'true';
  // Een vast aantal keren te gebruiken en daarna op: dat zijn charges, en ze
  // komen nooit terug (geen `rechargeOn`).
  if (v.uses) d.maxCharges = String(v.uses);
  if (v.kort) d.desc = v.kort;

  if (v.ontstaat === 'component') {
    // Een gekochte component: gewoon kaartje, met prijs en een koppeling naar
    // de spreuk die hem gebruikt.
    // **Geen duizendscheiding in een prijsveld.** `parsePrijs` leest de punt en
    // de komma als decimaalteken (12,34 = 12 florinde 3 knakers 4 centelingen),
    // dus "1.000 fl" komt binnen als één florinde. Nagerekend voor het
    // schrijven; daarom alleen cijfers.
    if (v.waarde) {
      const cijfers = String(v.waarde).replace(/[^\d]/g, '');
      if (cijfers) d.prijs = `${parseInt(cijfers, 10)} fl`;
    }
    if (sp) d.spellIndexes = JSON.stringify([String(sp.index)]);
  } else {
    if (sp) d.uitSpreuk = String(sp.index);
    d.nietVerkoopbaar = 'true';
    if (!DEELBAAR.has(v.id)) d.nietRuilbaar = 'true';
  }

  return {
    id: `vw_spreuk_${v.id}`,
    name: v.naam,
    subtype: '',
    data: d,
    links: {},
    stats: {},
  };
}

const nieuw = [], over = [];
for (const v of BRON.voorwerpen) {
  const al = bestaat(v);
  if (al) { over.push([v.naam, al.id]); continue; }
  nieuw.push([v, kaartjeVan(v)]);
}

console.log(`\n${campagne}: ${entities.voorwerpen.length} voorwerp-kaartjes\n`);
if (over.length) {
  console.log(`── staat er al (${over.length}) ──`);
  for (const [naam, id] of over) console.log(`  ${naam.padEnd(24)} ${id}`);
}
if (nieuw.length) {
  console.log(`\n── zou erbij komen (${nieuw.length}) ──`);
  for (const [v, k] of nieuw) {
    const sp = spreukVan(v.geeft);
    const dd = sp ? duur.duurUit(sp.duration) : null;
    const merk = [
      v.ontstaat === 'component' ? 'component' : 'opgeroepen',
      k.data.nietRuilbaar ? 'niet te ruilen' : 'mag je uitdelen',
      dd ? duur.duurTekst(dd) : '',
    ].filter(Boolean).join(' · ');
    console.log(`  ${v.naam.padEnd(24)} ${v.itemType.padEnd(15)} ${merk}`);
    const velden = Object.entries(k.data)
      .filter(([x]) => !['desc', 'itemType'].includes(x))
      .map(([x, w]) => `${x}=${w}`).join('  ');
    if (velden) console.log(`  ${' '.repeat(24)} ${velden}`);
  }
}

if (!schrijf) {
  console.log(`\n${nieuw.length} kaartjes. Proefronde — draai opnieuw met --schrijf.`);
  process.exit(0);
}
if (!nieuw.length) { console.log('\nNiets te doen.'); process.exit(0); }

const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-spreukvoorwerpen.${stempel}.json`));
for (const [, k] of nieuw) entities.voorwerpen.push(k);
fs.writeFileSync(PAD, JSON.stringify(entities, null, 2));
console.log(`\nGeschreven: ${nieuw.length} kaartjes erbij. Kopie ernaast gezet.`);
