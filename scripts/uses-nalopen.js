#!/usr/bin/env node
// **Waar staat een teller die niemand ziet, of die nooit bijgevuld wordt?**
//
// Uses stonden tot 9 december 2026 in twee halve bakken, en dit script loopt
// na wat daarvan is blijven liggen:
//
//  1. `playerTrackers` — die bak wordt **nergens in de app getoond**, alleen
//     op het geprinte blad; de handlers die hem ooit tekenden wijzen naar
//     id's die geen renderer meer maakt. Elke rij hier hoort als trait op de
//     kaart van zijn feature.
//  2. `playerTraits` mét bolletjes maar **zonder `terug`** — die stonden wel
//     in beeld, maar geen enkele rust vulde ze bij, dus moest je ze met de
//     hand uitvinken. Wanneer ze terugkomen staat in de feature zelf: zijn
//     Uses-benefit zegt het (`geeft[].terug`). Dat is dus geen gok maar een
//     afleiding uit data die er al staat.
//  3. Wat er dan nog over is. Dat is bijna altijd een **klassekracht**: Focus
//     Points, Sorcery Points, Bardic Inspiration, Rage. Die houdt de app al
//     bij in `playerKracht` (of, bij Rage, in `playerRage`) en vult ze bij
//     een rust zelf aan. Die bolletjes op de featurekaart zijn dan een
//     handgemaakte tweede telling van hetzelfde, en een `terug` erbij zetten
//     zou een tweede bijvulpad maken. Vandaar: melden, niet aanraken.
//
// Zonder `--schrijf` verandert er niets; dan is dit alleen de lijst.
//
//   node scripts/uses-nalopen.js <campagnemap> [--schrijf]
//
// Op de server (dit script wordt niet meegedeployd, dus eerst scp'en):
//   node /tmp/uses-nalopen.js /var/www/grisburgh/data/campaigns/grisburgh
const fs = require('fs');
const path = require('path');

const DIR = process.argv[2];
const SCHRIJF = process.argv.includes('--schrijf');
if (!DIR) { console.error('gebruik: node uses-nalopen.js <campagnemap> [--schrijf]'); process.exit(1); }

const lees = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const dm = lees('dm-state.json');
const ents = lees('entities.json').personages || [];
const prog = lees('progression.json');
const naam = (id) => (ents.find(e => e.id === id) || {}).name || id;
const norm = (s) => String(s || '').trim().toLowerCase();
// **Een speler typt er soms iets achter.** *Bardic Inspiration (d8)* is
// dezelfde kracht als *Bardic Inspiration*; zonder deze afkapping meldde dit
// script hem als "zou een Uses-benefit kunnen gebruiken" terwijl de app hem
// allang bijhoudt — een rapport dat je naar iets verwijst dat niet stuk is.
const kaal = (s) => norm(s).replace(/\s*\([^)]*\)\s*$/, '');

// **Wat de app zelf al bijhoudt.** Met de hand, want deze lijst leeft in
// `lib/klassekrachten.js` en dat bestand hoort niet in een los script
// ingeladen te worden: het exporteert functies die een profiel verwachten.
// Komt er een bron bij, dan hoort hij hier ook bij — anders meldt dit script
// hem als "zou een Uses-benefit kunnen gebruiken" terwijl hij allang loopt.
const KRACHTEN = new Set([
  'focus points', "monk's focus", 'sorcery points', 'font of magic',
  'bardic inspiration', 'channel divinity', 'wild shape', 'second wind',
  'action surge', 'indomitable', 'lay on hands', "paladin's smite",
  'favored enemy', 'magical cunning', 'arcane recovery', 'flash of genius',
  'innate sorcery', 'uncanny metabolism', 'tides of chaos', 'rage',
  'restore balance',
].map(norm));

// ── Welke feature zegt wanneer zijn uses terugkomen? ───────────────────────
// Op naam, want zo heet een trait ook. Komt dezelfde naam bij twee houders
// voor met een ánder moment, dan laten we hem staan: raden is erger.
const perNaam = new Map();
const zet = (f, waar) => {
  for (const g of (f.geeft || [])) {
    if (g.soort !== 'bron') continue;
    const rij = perNaam.get(norm(f.name)) || { terug: new Set(), waar: new Set() };
    rij.terug.add(String(g.terug || ''));
    rij.waar.add(waar);
    perNaam.set(norm(f.name), rij);
  }
};
for (const [cn, cd] of Object.entries(prog.classes || {})) {
  for (const l of Object.values(cd.levels || {})) for (const f of l || []) zet(f, `class ${cn}`);
  for (const [sn, sd] of Object.entries(cd.subclasses || {}))
    for (const l of Object.values(sd.levels || {})) for (const f of l || []) zet(f, `sub ${sn}`);
}
for (const [sn, sd] of Object.entries(prog.species || {})) {
  for (const l of Object.values(sd.levels || {})) for (const f of l || []) zet(f, `species ${sn}`);
  for (const [vn, vd] of Object.entries(sd.varianten || {}))
    for (const l of Object.values(vd.levels || {})) for (const f of l || []) zet(f, `variant ${vn}`);
}
for (const f of [...(prog.feats?.general || []), ...(prog.feats?.epic || [])]) zet(f, 'feat');

// En de tekst van een feature, om te kunnen zeggen of een moment eruit volgt.
const tekstVan = new Map();
const zetTekst = (f) => { if (f?.name && f.desc) tekstVan.set(norm(f.name), String(f.desc)); };
for (const cd of Object.values(prog.classes || {})) {
  for (const l of Object.values(cd.levels || {})) for (const f of l || []) zetTekst(f);
  for (const sd of Object.values(cd.subclasses || {}))
    for (const l of Object.values(sd.levels || {})) for (const f of l || []) zetTekst(f);
}
for (const sd of Object.values(prog.species || {})) {
  for (const l of Object.values(sd.levels || {})) for (const f of l || []) zetTekst(f);
  for (const vd of Object.values(sd.varianten || {}))
    for (const l of Object.values(vd.levels || {})) for (const f of l || []) zetTekst(f);
}
for (const f of [...(prog.feats?.general || []), ...(prog.feats?.epic || [])]) zetTekst(f);
// Alleen deze twee vormen, en alleen als de tekst ze lééttelijk noemt.
const momentUitTekst = (naamF) => {
  const t = tekstVan.get(norm(naamF)) || '';
  if (/until you finish a (short|long) rest/i.test(t) || /again until you finish a (short|long) rest/i.test(t)) {
    return /short rest/i.test(t.match(/until you finish a (short|long) rest/i)?.[0] || '') ? 'kort' : 'lang';
  }
  return '';
};

console.log(`features met een Uses-benefit: ${perNaam.size}`);

// ── 1. De onzichtbare tellers ──────────────────────────────────────────────
const tellers = [];
for (const [cid, lijst] of Object.entries(dm.playerTrackers || {})) {
  for (const t of (lijst || [])) tellers.push({ cid, t });
}
console.log(`\n── 1. Tellers in de bak die nergens getoond wordt: ${tellers.length}`);
for (const { cid, t } of tellers) {
  const al = ((dm.playerTraits || {})[cid] || []).find(x => norm(x.name) === norm(t.name));
  console.log(`   ${naam(cid)} · ${t.name} ${t.current || 0}/${t.max || 0}` +
    `${t.terug ? ` (${t.terug})` : ''} → ${al ? 'de featurekaart heeft hem al; de teller mag weg' : 'verhuist naar de featurekaart'}`);
}

// ── 2. Bolletjes zonder moment ─────────────────────────────────────────────
const stil = [], kracht = [], open = [];
for (const [cid, lijst] of Object.entries(dm.playerTraits || {})) {
  for (const t of (lijst || [])) {
    const max = parseInt(t.maxUses, 10) || 0;
    if (!max || t.terug) continue;
    const rij = perNaam.get(norm(t.name));
    const momenten = rij ? [...rij.terug].filter(Boolean) : [];
    if (momenten.length === 1) { stil.push({ cid, t, terug: momenten[0], waar: [...rij.waar].join(', ') }); continue; }
    if (KRACHTEN.has(norm(t.name)) || KRACHTEN.has(kaal(t.name))) { kracht.push({ cid, t }); continue; }
    open.push({ cid, t, momenten, uitTekst: momentUitTekst(t.name) });
  }
}
console.log(`\n── 2. Bolletjes zonder moment, af te leiden uit de Uses-benefit: ${stil.length}`);
for (const r of stil) console.log(`   ${naam(r.cid)} · ${r.t.name} (${r.t.currentUses || 0}/${r.t.maxUses}) → ${r.terug}   [${r.waar}]`);

console.log(`\n── 3. Bolletjes die de app al elders bijhoudt — niet aanraken: ${kracht.length}`);
for (const r of kracht) console.log(`   ${naam(r.cid)} · ${r.t.name} (${r.t.currentUses || 0}/${r.t.maxUses}) — klassekracht, loopt via playerKracht/playerRage`);

console.log(`\n── 4. Bolletjes waar een Uses-benefit op de feature zou helpen: ${open.length}`);
for (const r of open) {
  console.log(`   ${naam(r.cid)} · ${r.t.name} (${r.t.currentUses || 0}/${r.t.maxUses}) → ` +
    (r.momenten.length ? `de feature noemt meer dan één moment: ${r.momenten.join(' / ')}`
     : r.uitTekst ? `zijn eigen tekst zegt: ${r.uitTekst === 'lang' ? 'Long Rest' : 'Short Rest'} — zet dat als Uses-benefit op de feature`
     : 'de feature heeft geen Uses-benefit en zijn tekst noemt geen moment'));
}

if (!SCHRIJF) { console.log('\n(droog — niets geschreven; met --schrijf voer ik 1 en 2 door)'); process.exit(0); }

// ── Doorvoeren: alleen 1 en 2 ──────────────────────────────────────────────
const stempel = new Date().toISOString().replace(/[:.]/g, '-');
fs.copyFileSync(path.join(DIR, 'dm-state.json'), path.join(DIR, `dm-state.voor-uses.${stempel}.json`));
let verhuisd = 0, gevuld = 0;
for (const { cid, t } of tellers) {
  if (!dm.playerTraits) dm.playerTraits = {};
  if (!dm.playerTraits[cid]) dm.playerTraits[cid] = [];
  const al = dm.playerTraits[cid].find(x => norm(x.name) === norm(t.name));
  if (al) {
    // De featurekaart wint: daar kijkt de speler. Alleen het moment vullen we
    // aan als het daar nog niet staat; de stand blijft die van de kaart.
    if (!al.terug && t.terug) { al.terug = t.terug; gevuld++; }
  } else {
    dm.playerTraits[cid].push({
      id: `trait_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      index: null, name: t.name, source: 'teller', meta: '', desc: '',
      maxUses: parseInt(t.max, 10) || 0, currentUses: parseInt(t.current, 10) || 0,
      ...(t.terug ? { terug: t.terug } : {}), ...(t.bron ? { bron: t.bron } : {}),
    });
    verhuisd++;
  }
  dm.playerTrackers[cid] = (dm.playerTrackers[cid] || []).filter(x => x.id !== t.id);
  if (!dm.playerTrackers[cid].length) delete dm.playerTrackers[cid];
}
for (const r of stil) {
  const t = ((dm.playerTraits || {})[r.cid] || []).find(x => x.id === r.t.id);
  if (t && !t.terug) { t.terug = r.terug; gevuld++; }
}
fs.writeFileSync(path.join(DIR, 'dm-state.json'), JSON.stringify(dm, null, 2));
console.log(`\ngeschreven: ${verhuisd} verhuisd, ${gevuld} moment aangevuld. Kopie: dm-state.voor-uses.${stempel}.json`);
