// De werkbank van de Artificer: Replicate Magic Item in regels.
//
// Hier staat alleen het rekenwerk: hoeveel plannen je kent, hoeveel voorwerpen
// je tegelijk mag hebben, welke plannen er zijn en hoe het kaartje eruitziet dat
// eruit rolt. Wie wat bezit regelt routes/api.js, want dat is spelersdata.
const bronnen = require('./bronnen');

// Eberron: Forge of the Artificer, kolommen Plans Known en Magic Items.
const trap = (rij, l) => rij.reduce((n, [van, x]) => (l >= van ? x : n), 0);
const plannenOp = (l) => trap([[2, 4], [6, 5], [10, 6], [14, 7], [18, 8]], l);
const itemsOp   = (l) => trap([[2, 2], [6, 3], [10, 4], [14, 5], [18, 6]], l);
const TINKER = 6;                      // Magic Item Tinker

const kaal = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim();
const slug = (s) => kaal(s).replace(/\+/g, 'plus').replace(/ /g, '-').slice(0, 60);

// Waaruit je kiest als een plan nog een gewoon wapen of harnas vraagt.
// Een paar plannen passen niet op elk wapen.
const PAST = {
  'Repeating Shot':     (i) => /Ammunition/.test(i.weaponProperties), 'Returning Weapon': (i) => /Thrown/.test(i.weaponProperties),
  'Flame Tongue':       (i) => !/Ammunition/.test(i.weaponProperties),
  'Moon-Touched Sword': (i) => /sword|Rapier|Scimitar|Glaive/i.test(i.name), 'Sylvan Talon': (i) => /^(Dagger|Rapier|Scimitar|Shortsword|Sickle|Spear)$/.test(i.name),
  'Armor of Gleaming':  (i) => /medium|heavy/i.test(i.armorType),
};
function keuzes(plan) {
  const items = bronnen.lees('srd-items')?.items || [], past = PAST[plan.naam] || (() => true);
  if (plan.kies === 'weapon') return items.filter(i => i.itemType === 'Weapon' && i.wapenSoort && !/,/.test(i.name) && past(i)).map(i => i.name);
  if (plan.kies === 'armor')  return items.filter(i => i.itemType === 'Armor' && i.armorBaseAC && i.name !== 'Half plate' && past(i)).map(i => i.name);
  return [];
}

// De SRD schrijft tussenkopjes als `**_Naam._**`; onze opmaak kent alleen `***Naam.***`.
const schoon = (t) => String(t || '').replace(/\*\*_([^_\n]+)_\*\*/g, '***$1***');
let _index = { van: null, op: null };
function _srd(naam) {
  const items = bronnen.lees('srd-magic-items')?.items || [];
  if (_index.van !== items) _index = { van: items, op: new Map(items.map(i => [kaal(i.name), i]).reverse()) };
  return _index.op.get(kaal(naam)) || null;
}
/** Het voorwerp in de SRD dat bij dit plan hoort, of null als die tekst niet mee mag. */
function srdVan(plan, keuze = '') {
  if (!plan.patroon) return _srd(plan.naam);
  if (!plan.patroon.includes('{}')) return _srd(plan.patroon);
  const vul = (k) => _srd(plan.patroon.replace('{}', k));
  // "Half Plate Armor" heet binnen haakjes gewoon "Half Plate".
  return vul(keuze) || vul(String(keuze).replace(/ Armor$/, ''));
}
const VOORBEELD = { weapon: 'Longsword', armor: 'Chain Mail' };

/** Alle plannen: het boek, plus wat deze campagne er zelf bij verzon. */
function lijst(eigen = []) {
  const uit = (bronnen.lees('artificer-plannen')?.plannen || []).map(p => {
    const { patroon, ...rest } = p, s = srdVan(p, VOORBEELD[p.kies]);
    return { ...rest, ...(p.kies ? { uit: keuzes(p) } : {}), ...(s ? { desc: schoon(s.desc), type: s.itemType, ...(s.attunementEis ? { attunementEis: s.attunementEis } : {}) } : {}) };
  });
  const had = new Map(uit.map((p, i) => [kaal(p.naam), i]));
  for (const o of eigen) {
    if (!/^artificer$/i.test(o.klasse || '') || o.subklasse || !/plan|replicate/i.test(`${o.label} ${o.bij}`)) continue;
    const p = { naam: o.naam, level: o.level || 2, desc: o.desc || '', eigen: true }, i = had.get(kaal(o.naam));
    // Wat de campagne schrijft wint, maar de getallen uit het boek blijven staan.
    if (i === undefined) uit.push(p); else uit[i] = { ...uit[i], desc: p.desc || uit[i].desc, eigen: true };
  }
  return uit;
}

/** De naam die het voorwerp in je Boedel krijgt. */
function naamVan(plan, keuze) {
  if (!plan.kies || !keuze) return plan.naam;
  const p = (bronnen.lees('artificer-plannen')?.plannen || []).find(x => x.naam === plan.naam)?.patroon;
  return p?.includes('{}') ? p.replace('{}', keuze) : `${plan.naam} (${keuze})`;
}

/** Waaruit de client het voorwerp tekent; dezelfde regel als in public/js/blauwdruk.js. */
const tekenNaam = (plan, keuze) => (plan.kies && keuze ? `${keuze} ${plan.kies}` : plan.naam);
/** Het kaartje. Velden zoals de voorwerp-editor ze bewaart: alles als tekst. */
// De hoeveelste keer dat je dit plan bouwt. Na Omega begint de rij opnieuw, met een cijfer erachter.
const GRIEKS = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa', 'Lambda', 'Mu', 'Nu', 'Xi', 'Omicron', 'Pi', 'Rho', 'Sigma', 'Tau', 'Upsilon', 'Phi', 'Chi', 'Psi', 'Omega'];
const modelNaam = (n) => { const i = Math.max(1, parseInt(n, 10) || 1) - 1, r = Math.floor(i / GRIEKS.length); return GRIEKS[i % GRIEKS.length] + (r ? ` ${r + 1}` : ''); };
function kaartje(plan, keuze, id) {
  const ruw = (bronnen.lees('artificer-plannen')?.plannen || []).find(x => x.naam === plan.naam) || plan;
  const s = srdVan(ruw, keuze), basis = keuze ? (bronnen.lees('srd-items')?.items || []).find(i => i.name === keuze) : null, b = basis || s || {};
  const d = { itemType: s?.itemType || basis?.itemType || typeVan(plan.naam), rariteit: plan.rariteit || '', desc: plan.eigen ? (plan.desc || '') : schoon(s?.desc || plan.desc) };
  for (const k of ['damage', 'wapenSoort', 'mastery', 'armorType', 'armorBaseAC', 'armorDexCap', 'strengthRequirement']) if (b[k] !== undefined) d[k] = String(b[k]);
  if (b.weaponProperties) d.weaponProperties = JSON.stringify(String(b.weaponProperties).split(/,\s*/));
  if (b.stealthDisadvantage) d.stealthDisadvantage = 'true';
  if (b.werking) d.werking = JSON.stringify(b.werking);
  if (plan.attunement) d.attunement = 'true';
  if (s?.attunementEis) d.attunementEis = s.attunementEis;
  if (plan.charges) {
    d.maxCharges = String(plan.charges);
    d.rechargeOn = plan.terug ? 'longRestRoll' : 'longRest';
    if (plan.terug) d.rechargeRoll = plan.terug;
  }
  d.werkbank = tekenNaam(plan, keuze); // daaruit tekent de Boedel het voorwerp
  d.nietVerkoopbaar = 'true';          // de magie houdt op zodra jij iets anders bouwt
  return { id, name: naamVan(plan, keuze), icon: '', subtype: '', data: d, links: { personages: [], locaties: [], organisaties: [], voorwerpen: [], archief: [] }, stats: null };
}
// Zonder SRD-regel verraadt de naam nog steeds wat het is.
function typeVan(naam) {
  const n = String(naam);
  return /\bring\b/i.test(n) ? 'Ring' : /\bwand\b/i.test(n) ? 'Wand' : /\bstaff\b/i.test(n) ? 'Staff' : /\bshield\b/i.test(n) ? 'Shield' : /\barmor\b/i.test(n) ? 'Armor'
    : /\b(weapon|sword|talon|shot)\b/i.test(n) ? 'Weapon' : 'Wondrous item';
}
const itemId = (charId, plan) => `wb_${charId}_${slug(plan)}`;
/** Drain Magic Item: een Common voorwerp wordt een slot van level 1, de rest level 2. */
const slotUit = (rariteit) => (/^common$/i.test(rariteit || '') ? 1 : 2);

// ── Wat je van je subclass bouwt ─────────────────────────────────────────────
// Een kanon, een harnas, een metgezel of een drankje is geen Magic Item Plan: het telt
// niet mee, ligt niet in je Boedel en verdwijnt vanzelf. Alleen namen en getallen; de
// regeltekst staat op je features. Per soort:
//   plek   hoeveel er tegelijk mogen staan       vrij  hoeveel je er per Long Rest gratis maakt (anders `plek`)
//   rust   de rust die het opruimt ('kort' of 'lang'); zonder blijft het, en is het na een Long Rest weer heel
//   vormen waaruit je kiest op dit level         alle  wat er kan staan, ook van een ander level
// En per actie: `worp` een formule, `vuur` de film, `max` hoe vaak per Long Rest, `heelt` wie er
// geneest ('zelf' of 'doel'), `weg` als het daarna op is, `bijNul` als het vanzelf gebeurt.
const plus = (x) => (x > 0 ? `+${x}` : x < 0 ? String(x) : '');
const raakt = (raak, meer = '') => `Melee, ${plus(raak) || '+0'} om te raken${meer}`;
// Strange Modifications en Macabre Modifications: op level 5 kies je er een, op level 9 twee.
const MODS = [
  { id: 'conduit', naam: 'Arcane Conduit', van: 5, regel: 'Cast spells vanaf zijn plek. Eens per beurt je Intelligence erbij op damage van Evocation of Necromancy' },
  { id: 'ferocity', naam: 'Ferocity', van: 5, regel: 'Dreadful Swipe doet 1d6' },
  { id: 'bloated', naam: 'Bloated', van: 9, regel: 'Large. Raak duwt 10 feet weg, en Death Burst krijgt je Intelligence erbij' },
  { id: 'gaunt', naam: 'Gaunt', van: 9, regel: 'Speed en Climb Speed 45 feet. Wie binnen 10 feet begint: Wisdom save of Frightened' },
  { id: 'moist', naam: 'Moist', van: 9, regel: 'Swim Speed, en door een kier van 1 inch. Wie hem van dichtbij raakt krijgt je Intelligence aan Acid damage' },
];
const modVorm = (m) => ({ id: m.map(x => x.id).join('+'), naam: m.map(x => x.naam).join(' en ') });
const PAREN = MODS.flatMap((x, i) => MODS.slice(i + 1).map(y => modVorm([x, y]))), LOS = MODS.map(m => modVorm([m]));
const GEWOON = { id: 'gewoon', naam: 'Zonder aanpassing' };
// De tabel van Experimental Elixir, in de volgorde van de d6. Een 6 is zelf kiezen.
const ELIXERS = [
  { id: 'healing', naam: 'Healing' }, { id: 'swiftness', naam: 'Swiftness' }, { id: 'resilience', naam: 'Resilience' }, { id: 'boldness', naam: 'Boldness' }, { id: 'flight', naam: 'Flight' }];
const EIGEN = [
  { id: 'kanon', re: /artillerist/i, naam: 'Eldritch Cannon', vraag: 'Hoe staat hij', plek: (l) => (l >= 15 ? 2 : 1), hp: (l) => 5 * l, rust: 'kort',
    feiten: (l) => ['Small of Tiny', 'AC 18', `${5 * l} HP`, 'een uur'],
    vormen: [{ id: 'wielen', naam: 'Op wielen' }, { id: 'poten', naam: 'Op poten' }, { id: 'hand', naam: 'In de hand' }],
    acties: (vorm, { level: l, int, dc, raak }) => { const d = l >= 9 ? 1 : 0; return [
      { id: 'flamethrower', naam: 'Flamethrower', icoon: 'flame', vuur: 'vlammen', worp: `${2 + d}d8`, wat: 'Fire damage', regel: `15-foot Cone, Dexterity save DC ${dc}: gehaald is de helft` },
      { id: 'ballista', naam: 'Force Ballista', icoon: 'target', vuur: 'ballista', worp: `${2 + d}d8`, wat: 'Force damage', regel: `Ranged spell attack ${plus(raak) || '+0'}, 120 feet: raak duwt 5 feet weg` },
      { id: 'protector', naam: 'Protector', icoon: 'shield-plus', vuur: 'schild', worp: `${1 + d}d8${plus(Math.max(1, int))}`, wat: 'Temporary Hit Points', regel: 'Voor het kanon en wie jij kiest binnen 10 feet' },
      ...(l >= 9 ? [{ id: 'detonate', naam: 'Detonate', icoon: 'zap', vuur: 'ontplof', worp: '3d10', wat: 'Force damage', regel: `Binnen 20 feet, Dexterity save DC ${dc}: gehaald is de helft. Het kanon is weg`, weg: true }] : []),
    ]; } },
  { id: 'pantser', re: /armou?rer/i, naam: 'Arcane Armor', vraag: 'Welk model', plek: () => 1, vast: true,
    feiten: () => ['geen Strength-eis', 'Spellcasting Focus'],
    vormen: [{ id: 'dreadnaught', naam: 'Dreadnaught' }, { id: 'guardian', naam: 'Guardian' }, { id: 'infiltrator', naam: 'Infiltrator' }],
    acties: (vorm, { level: l, int, raak }) => { const hoog = l >= 15, w = { dreadnaught: ['Force Demolisher', 'hammer', 'hamer', hoog ? '2d6' : '1d10', 'Force', 'Reach. Een kleiner wezen duw of trek je 10 feet'],
      guardian: ['Thunder Pulse', 'waves', 'donder', hoog ? '1d10' : '1d8', 'Thunder', 'Disadvantage op aanvallen tegen een ander dan jij'],
      infiltrator: ['Lightning Launcher', 'zap', 'bliksem', hoog ? '2d6' : '1d6', 'Lightning', 'Range 90/300. Een keer per beurt 1d6 extra'] }[vorm];
      return w ? [{ id: 'wapen', naam: w[0], icoon: w[1], vuur: w[2], worp: `${w[3]}${plus(int)}`, wat: `${w[4]} damage`, regel: `${plus(raak) || '+0'} om te raken. ${w[5]}` }] : []; } },
  { id: 'defender', re: /battle ?smith/i, naam: 'Steel Defender', vraag: 'Hoe loopt hij', plek: () => 1, hp: (l) => 5 + 5 * l,
    feiten: (l, { int }) => ['Medium Construct', `AC ${12 + int}`, `${5 + 5 * l} HP`, 'Speed 40 feet'],
    vormen: () => [{ id: 'vier', naam: 'Op vier poten' }, { id: 'twee', naam: 'Op twee benen' }],
    acties: (vorm, { level: l, int, raak }) => [
      { id: 'rend', naam: 'Force-Empowered Rend', icoon: 'swords', vuur: vorm === 'twee' ? 'uithaal' : 'beet', worp: `1d8${plus(2 + int)}`, wat: 'Force damage', regel: raakt(raak) },
      { id: 'repair', naam: 'Repair', icoon: 'hammer', vuur: 'repareer', worp: `2d8${plus(int)}`, wat: 'Hit Points', regel: 'Voor hemzelf, of voor een Construct of voorwerp binnen 5 feet', max: 3, heelt: 'zelf' },
      { id: 'deflect', naam: 'Deflect Attack', icoon: 'shield', vuur: 'afweer', ...(l >= 15 ? { worp: `1d4${plus(int)}`, wat: 'Force damage terug' } : { wat: 'Disadvantage' }), regel: 'Reaction: op een aanval binnen 5 feet tegen een ander' },
      ...(l >= 9 ? [{ id: 'jolt', naam: 'Arcane Jolt', icoon: 'zap', vuur: 'jolt', worp: l >= 15 ? '4d6' : '2d6', wat: 'Force damage of Hit Points', regel: 'Bij een treffer, hooguit eens per beurt: erbovenop, of voor iemand binnen 30 feet van je doelwit', max: Math.max(1, int) }] : []),
    ] },
  { id: 'elixer', re: /alchemist/i, naam: 'Experimental Elixir', vraag: 'Welk elixer', plek: () => 12, vrij: (l) => (l >= 15 ? 5 : l >= 9 ? 4 : l >= 5 ? 3 : 2), rust: 'lang', worp: true, drank: true,
    feiten: () => ['Bonus Action', 'tot je Long Rest'],
    vormen: () => ELIXERS, alle: [...ELIXERS, { id: 'open', naam: 'Zelf kiezen' }],
    acties: (vorm, { level: l, int }) => { const t = l >= 15 ? 2 : l >= 9 ? 1 : 0, w = { healing: ['Hit Points', 'Meteen', `${2 + t}d8${plus(int)}`], swiftness: [`Speed +${[10, 15, 20][t]} feet`, 'Een uur'],
      resilience: ['AC +1', ['10 minuten', 'Een uur', '8 uur'][t]], boldness: ['+1d4 op attack rolls en saving throws', ['Een minuut', '10 minuten', 'Een uur'][t]], flight: [`Fly Speed ${[10, 20, 30][t]} feet`, '10 minuten'] }[vorm];
      return w ? [{ id: 'drink', naam: ELIXERS.find(e => e.id === vorm).naam, icoon: 'potion', vuur: 'slok', wat: w[0], regel: w[1], ...(w[2] ? { worp: w[2] } : {}), heelt: 'doel', weg: true }] : []; } },
  { id: 'companion', re: /reanimator/i, naam: 'Reanimated Companion', vraag: 'Welke aanpassing', plek: () => 1, hp: (l) => 5 + 5 * l, rust: 'lang',
    kies: (l) => (l >= 9 ? 2 : l >= 5 ? 1 : 0), mods: (l) => MODS.filter(m => l >= m.van),
    feiten: (l, { int }) => ['Medium Undead', `AC ${10 + int}`, `${5 + 5 * l} HP`, 'Lightning heelt hem'],
    vormen: (l) => (l >= 9 ? PAREN : l >= 5 ? LOS.slice(0, 2) : [GEWOON]), alle: [GEWOON, ...LOS, ...PAREN],
    acties: (vorm, { level: l, int, dc, raak }) => { const m = String(vorm).split('+'), dik = m.includes('bloated'); return [
      { id: 'swipe', naam: 'Dreadful Swipe', icoon: 'bone', vuur: 'klauw', worp: `${m.includes('ferocity') ? '1d6' : '1d4'}${plus(int)}`, wat: 'Necrotic damage', regel: `${raakt(raak)}. Raak: geen Opportunity Attacks tot zijn beurt${dik ? ', en 10 feet weg' : ''}` },
      { id: 'burst', naam: 'Death Burst', icoon: 'skull', vuur: 'uiteen', worp: `${l >= 9 ? 4 : 2}d4${dik ? plus(int) : ''}`, wat: 'Necrotic damage', regel: `Als hij sterft, 10 feet: Dexterity save DC ${dc}, gehaald is de helft`, weg: true, bijNul: true },
    ]; } },
];
const eigenVan = (sub, level) => (level >= 3 && EIGEN.find(e => e.re.test(String(sub || '')))) || null;
const _alle = (e, l) => e.alle || (typeof e.vormen === 'function' ? e.vormen(l) : e.vormen);
/** Wat er staat en wat je ermee kunt. `gebruikt` zijn de tellers sinds je Long Rest (`eenmalig` in de opslag). */
function eigenStand(sub, cijfers, w = {}, gebruikt = {}) {
  const e = eigenVan(sub, cijfers.level); if (!e) return null;
  const l = cijfers.level, max = e.hp?.(l) || 0, alle = _alle(e, l), vormen = typeof e.vormen === 'function' ? e.vormen(l) : e.vormen;
  const op = (wat) => Number(gebruikt?.[eigenTeller(e.id, wat)]) || 0, vrij = (e.vrij || e.plek)(l);
  const acties = (v) => e.acties(v, cijfers).map(a => (a.max ? { ...a, over: Math.max(0, a.max - op(a.id)) } : a));
  const staand = (w.eigen?.[e.id] || []).map((x, i) => ({ x, i, v: alle.find(v => v.id === x.vorm) })).filter(o => o.v).map(({ x, i, v }) => ({ rij: i, vorm: x.vorm, vormNaam: v.naam, tekening: `${e.naam} (${x.vorm})`, hp: max ? Math.min(max, x.hp ?? max) : null, max: max || null, acties: acties(x.vorm) }));
  return { id: e.id, naam: e.naam, vraag: e.vraag, vast: !!e.vast, drank: !!e.drank, plek: e.plek(l), feiten: e.feiten(l, cijfers), staand, gratis: e.vast ? null : Math.max(0, vrij - op('')),
    worp: !!e.worp, ...(e.mods ? { kies: e.kies(l), mods: e.mods(l).map(({ id, naam, regel }) => ({ id, naam, regel })) } : {}),
    vormen: vormen.map(v => ({ ...v, tekening: `${e.naam} (${v.id})`, acties: acties(v.id) })) };
}
/** Onder welke naam een teller bewaard wordt: zonder actie is het hoe vaak je er een gratis bouwde. */
const eigenTeller = (id, actie = '') => `artificer.${id}${actie ? `.${actie}` : ''}`;
/** Wat een rust doet met wat er staat. */
function eigenRust(w, soort) {
  if (!w?.eigen) return;
  for (const e of EIGEN) {
    if (e.rust === 'kort' || (e.rust === 'lang' && soort === 'long')) delete w.eigen[e.id];
    else if (soort === 'long') for (const x of w.eigen[e.id] || []) delete x.hp;
  }
}

/** De kale regel uit het boek, zonder tekst erbij te zoeken. */
const plan = (naam) => (bronnen.lees('artificer-plannen')?.plannen || []).find(p => p.naam === naam) || null;

module.exports = { plan, tekenNaam, plannenOp, itemsOp, TINKER, keuzes, lijst, modelNaam, kaartje, naamVan, itemId, slotUit, srdVan, EIGEN, ELIXERS, eigenVan, eigenStand, eigenTeller, eigenRust };
