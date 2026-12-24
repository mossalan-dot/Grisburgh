#!/usr/bin/env node
// Zet De Lantaarnmarkt speelklaar in een campagne, en haalt hem er weer uit.
//
//   node scripts/oneshot-vullen.js Test                       # zeg wat er zou gebeuren
//   node scripts/oneshot-vullen.js Test --schrijf             # vullen
//   node scripts/oneshot-vullen.js Test --weg --schrijf       # opruimen
//   node scripts/oneshot-vullen.js Test --opnieuw --schrijf   # opruimen en schoon vullen
//   … --basis <pad>                                           # een andere campagnemap
//
// Vier afspraken:
//  • Alles krijgt een id met `lm_`, en een eigen party. Andere party's en
//    kaartjes blijven ongemoeid.
//  • Twee keer vullen kan geen kwaad: wat er al staat blijft staan, ook als je
//    het intussen hebt bijgesteld.
//  • Wat de one-shot in meta.json moet vervangen (de naam van de herberg, welke
//    modules aanstaan) gaat eerst in een geheugenbestand naast de data. `--weg`
//    zet het daaruit terug.
//  • Van elk bestand dat verandert komt eerst een kopie ernaast te staan.
const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');
const config = require('../config');
const D      = require('./oneshot/lantaarnmarkt');

const args = process.argv.slice(2);
const basisArg = args.includes('--basis') ? args[args.indexOf('--basis') + 1] : null;
const campagne = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--basis');
const SCHRIJF = args.includes('--schrijf');
const WEG     = args.includes('--weg');
const OPNIEUW = args.includes('--opnieuw');
const stop = (t) => { console.error(t); process.exit(1); };

if (!campagne) stop('Gebruik: node scripts/oneshot-vullen.js <campagne> [--weg|--opnieuw] [--basis <pad>] [--schrijf]');
if (campagne === config.beheerCampagne && !args.includes('--toch')) {
  stop(`"${campagne}" is de campagne waar echt gespeeld wordt; dit hoort in een testcampagne.\nWeet je het zeker, zet er dan --toch bij.`);
}
const base = basisArg || path.join(process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data'), 'campaigns', campagne);
if (!fs.existsSync(path.join(base, 'dm-state.json'))) stop('Geen campagne gevonden in ' + base);

// ── Lezen en schrijven ──────────────────────────────────────────────────────
// Alles gebeurt eerst in het geheugen; pas onderaan gaat er iets naar schijf.
// Een kapot bestand stopt het script: doorgaan zou de echte inhoud overschrijven.
const GEHEUGEN = 'oneshot-lantaarnmarkt.json';
const open = new Map();
const lees = (f, leeg = {}) => {
  if (!open.has(f)) {
    const fp = path.join(base, f);
    let ruw = '';
    if (fs.existsSync(fp)) ruw = fs.readFileSync(fp, 'utf8').trim();
    let inhoud;
    try { inhoud = ruw ? JSON.parse(ruw) : leeg; } catch { stop(`${f} is geen geldige JSON; er is niets geschreven.`); }
    open.set(f, { inhoud, bestond: !!ruw, oud: JSON.stringify(inhoud) });
  }
  return open.get(f).inhoud;
};
const zetInhoud = (f, x) => { lees(f); open.get(f).inhoud = x; };
const bronLees = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'bronnen', f), 'utf8'));
const kopie = (x) => JSON.parse(JSON.stringify(x));

// ── Opruimen ────────────────────────────────────────────────────────────────
// Eén regel voor alle bestanden: weg gaat wat van ons **is** (een sleutel of id
// met ons voorvoegsel) en elke regel die aan iets van ons hangt. Tijdens het
// spelen ontstaat er van alles bij — stemmen, renown, een lening, een
// gevechtsverslag — en dat staat nergens opgesomd. Een lijst met velden zou
// dus altijd achterlopen; een voorvoegsel niet.
const ONS = /^(m_ent_)?lm_[a-z0-9_]+$/;
const vanOns = (x) => typeof x === 'string' && ONS.test(x);
const HANGT_AAN = ['id', 'key', 'groep', 'groepId', 'groupId', 'characterId', 'doorId', 'entityId', 'monsterId',
  'locId', 'questId', 'petId', 'npcId', 'hoofdstuk', 'eventId', 'boutId'];
const hoortBijOns = (x) => x && typeof x === 'object' && !Array.isArray(x) && HANGT_AAN.some(k => vanOns(x[k]));
let _weg = 0;
function snoei(x) {
  if (Array.isArray(x)) {
    for (let i = x.length - 1; i >= 0; i--) {
      if (vanOns(x[i]) || hoortBijOns(x[i])) { x.splice(i, 1); _weg++; } else snoei(x[i]);
    }
  } else if (x && typeof x === 'object') {
    for (const k of Object.keys(x)) {
      if (vanOns(k) || hoortBijOns(x[k])) { delete x[k]; _weg++; }
      else if (vanOns(x[k])) x[k] = null;      // andermans kaartje dat naar ons wees
      else snoei(x[k]);
    }
  }
}
const KOPIE = /\.(bak|backup|corrupt|voor-[^.]*)\b/i;
const teVerwijderen = [];

function ruimOp() {
  const geheugen = lees(GEHEUGEN, null);
  const meta = lees('meta.json');
  const dm   = lees('dm-state.json');
  const bewerkt = [];
  if (geheugen) {
    for (const [k, was] of Object.entries(geheugen.meta || {})) {
      if (geheugen.gezet && JSON.stringify(meta[k]) !== JSON.stringify(geheugen.gezet[k])) bewerkt.push(k);
      if (was === null) delete meta[k]; else meta[k] = kopie(was);
    }
    if (dm.activeGroup === D.PARTY && dm.groups?.[geheugen.activeGroup]) dm.activeGroup = geheugen.activeGroup;
    if (geheugen.activeAkte && vanOns(dm.activeAkte?.key)) dm.activeAkte = geheugen.activeAkte;
  }
  // Loopt er een gevecht met iets van ons erin, dan is de rest ook niets meer.
  const gevecht = lees('combat.json');
  if ((gevecht.combatants || []).some(c => hoortBijOns(c)) || hoortBijOns({ id: gevecht.encounterId })) {
    zetInhoud('combat.json', { active: false, round: 1, currentTurn: 0, combatants: [] });
  }
  // Hetzelfde voor de buit die nog op tafel ligt en een effect dat nog loopt:
  // zonder onze spelers bleef er een verdeling over van 150 goud voor niemand.
  for (const k of ['lootPhase', 'omgevingEffect']) if (/"(m_ent_)?lm_/.test(JSON.stringify(dm[k] || null))) delete dm[k];
  const media = lees('media.json');
  if (media.files) delete media.files.lm_kaart;
  _weg = 0;
  for (const f of fs.readdirSync(base).filter(n => n.endsWith('.json') && !KOPIE.test(n) && n !== GEHEUGEN && n !== 'media.json')) snoei(lees(f));
  const missies = path.join(base, 'quest-states', D.PARTY + '.json');
  if (fs.existsSync(missies)) teVerwijderen.push(missies);
  if (dm.activeGroup === D.PARTY || !dm.groups?.[dm.activeGroup]) dm.activeGroup = Object.keys(dm.groups || {})[0] || null;

  // De kaart hebben wij getekend, dus die gaat mee. Een portret dat jij aan een
  // kaartje hing niet: dat is jouw werk, en bij een volgende keer hangt het er weer.
  const files = path.join(base, 'files');
  const eigen = fs.existsSync(files) ? fs.readdirSync(files).filter(n => n.startsWith(D.PRE)) : [];
  eigen.filter(n => n.startsWith('lm_kaart.')).forEach(n => teVerwijderen.push(path.join(files, n)));
  const blijft = eigen.filter(n => !n.startsWith('lm_kaart.')).length;

  if (geheugen) { zetInhoud(GEHEUGEN, null); teVerwijderen.push(path.join(base, GEHEUGEN)); }
  console.log(`Opruimen: ${_weg} onderdelen weg${geheugen ? ', instellingen teruggezet' : ''}.`);
  if (bewerkt.length) console.log(`  Let op: ${bewerkt.join(', ')} is na het vullen nog gewijzigd. Die wijziging vervalt; ze staat in de kopie van meta.json.`);
  if (blijft) console.log(`  ${blijft} zelf toegevoegde bestanden (portretten, geluid) blijven staan in files/.`);
}

// ── Vullen ──────────────────────────────────────────────────────────────────
const nieuw = {};
const tel = (wat, n = 1) => { nieuw[wat] = (nieuw[wat] || 0) + n; };
function erbij(lijst, ding, wat) {
  if (lijst.some(x => x.id === ding.id)) return false;
  lijst.push(ding); tel(wat); return true;
}
const lijstIn = (f, sleutel) => {
  let d = lees(f);
  if (Array.isArray(d)) { d = { [sleutel]: d }; zetInhoud(f, d); }   // oude platte vorm
  if (!Array.isArray(d[sleutel])) d[sleutel] = [];
  return d[sleutel];
};
const mod   = (v) => Math.floor((v - 10) / 2);
const teken = (n) => (n >= 0 ? '+' : '') + n;

function vul() {
  const wezens = new Map(bronLees('srd-monsters.json').map(m => [m.name, m]));
  const spul   = new Map([...bronLees('srd-items.json').items, ...bronLees('srd-magic-items.json').items].map(i => [i.name, i]));
  const spreuken = new Map(bronLees('spells-2024.json').results.map(s => [s.index, s]));
  const wezen = (n) => wezens.get(n) || stop(`"${n}" staat niet in bronnen/srd-monsters.json`);
  const ding  = (n) => spul.get(n)   || stop(`"${n}" staat niet in de meegeleverde voorwerpen`);

  const meta = lees('meta.json');
  const dm   = lees('dm-state.json');
  const ent  = lees('entities.json');
  const eerste = !lees(GEHEUGEN, null);

  // ── Kaartjes ──
  const zet = (soort, kaart) => {
    if (!Array.isArray(ent[soort])) ent[soort] = [];
    erbij(ent[soort], { icon: '', subtype: '', links: {}, stats: {}, ...kaart }, soort);
  };
  // De app bewaart de eerste roddel en het eerste geheim ook onder hun oude,
  // enkelvoudige naam; de herberg leest nog die.
  const eersteRegel = (d) => ({ ...d,
    ...(d.flavours ? { flavour: JSON.parse(d.flavours)[0].tekst } : {}),
    ...(d.geheimen ? { geheim: JSON.parse(d.geheimen)[0].tekst } : {}) });
  for (const { srdStats, tiers, ...k } of D.PERSONAGES) {
    zet('personages', { ...k, data: eersteRegel(k.data),
      stats: srdStats ? { ...wezen(srdStats).statblock } : {},
      ...(tiers ? { statblockTiers: tiers } : {}) });
  }
  D.LOCATIES.forEach(k => zet('locaties', k));
  D.ORGANISATIES.forEach(k => zet('organisaties', k));
  D.DOCUMENTEN.forEach(k => zet('documenten', k));
  for (const { srd, ...k } of D.VOORWERPEN) {
    const b = srd ? ding(srd) : null;
    zet('voorwerpen', { ...k, name: k.name || b.name, data: {
      ...(b ? { itemType: b.itemType, desc: b.desc, ...(b.rariteit ? { rariteit: b.rariteit } : {}),
        ...(b.attunement ? { attunement: 'true' } : {}), ...(b.metgezel ? { metgezel: b.metgezel } : {}) } : {}),
      ...k.data } });
  }

  // ── Bestiarium en gevechten ──
  const monsters = lijstIn('monsters.json', 'monsters');
  const naarMonster = (extra) => ({ imageId: null, backdropId: null, description: '', ...extra });
  for (const m of D.MONSTERS) {
    const b = wezen(m.srd);
    erbij(monsters, naarMonster({ id: m.id, name: b.name, maxHp: b.maxHp, initiative: b.initiative,
      statblock: { ...b.statblock }, roddel: m.roddel || b.roddel || '', inBestiarium: !m.verborgen }), 'monsters');
  }
  // Een kaartje met een statblok hoort ook in de monsterlijst te staan; in de app
  // regelt `_syncMonsterVanKaartje` dat bij het opslaan.
  for (const e of D.PERSONAGES.filter(x => x.srdStats)) {
    const b = wezen(e.srdStats);
    erbij(monsters, naarMonster({ id: 'm_ent_' + e.id, entityId: e.id, name: e.name, maxHp: b.maxHp, initiative: b.initiative,
      statblock: { ...b.statblock }, inBestiarium: false, description: e.data.desc }), 'monsters');
  }
  const gevechten = lijstIn('encounters.json', 'encounters');
  for (const { monsters: rijen, lair, ...g } of D.GEVECHTEN) {
    erbij(gevechten, { akteId: D.AKTE, backdropId: null, ...g,
      monsters: rijen.map(([mid, count, hpRoll]) => {
        const m = monsters.find(x => x.id === mid);
        return { monsterId: mid, name: m.name, count, hp: m.maxHp, initiative: m.initiative, ...(hpRoll ? { hpRoll: true } : {}) };
      }),
      ...(lair ? { lair: { regels: lair } } : {}) }, 'gevechten');
  }

  // ── Tafels ──
  const tafels = lijstIn('tables.json', 'tables');
  D.TAFELS.forEach(t => erbij(tafels, { ...t }, 'tafels'));
  // De effecten van de Wand of Wonder staan als tabel ín zijn tekst; hier worden
  // het regels waar de app op kan rollen. "98–00" is 98 tot en met 100.
  const wandRegels = ding('Wand of Wonder').desc.split('\n').map(r => r.match(/^\|\s*(\d+)[–-](\d+)\s*\|\s*(.+?)\s*\|$/)).filter(Boolean)
    .map(([, van, tot, tekst]) => `${+van}-${+tot || 100}: ${tekst.replace(/\*+/g, '')}`);
  erbij(tafels, { id: 'lm_taf_wand', name: 'Wand of Wonder', type: 'weighted', dobbel: 'd100', entries: wandRegels }, 'tafels');

  // ── Dungeon ──
  const dungeons = lijstIn('dungeon-maps.json', 'maps');
  for (const { kamers, kolommen, rijen, ...k } of D.DUNGEONS) {
    const pct = (x, y) => [x / kolommen * 100, y / rijen * 100];
    erbij(dungeons, { hoofdstukId: D.AKTE, fileId: '', thumbId: '', gebouwId: 'lm_pandhuis_gebouw', ...k,
      grid: { kolommen, rijen, voetPerVak: 5 },
      rooms: kamers.map(r => ({ id: r.id, name: r.name, shape: r.ovaal ? 'ovaal' : 'rect',
        points: [pct(r.vak[0], r.vak[1]), pct(r.vak[2], r.vak[3])],
        conditions: r.vijand ? [{ type: 'enemies', visible: false }] : [],
        dmNotes: r.dmNotes || '', ...(r.trap ? { trapNaar: { mapId: D.PRE + r.trap[0], roomId: D.PRE + r.trap[1] } } : {}) })),
      connections: [], partyAccess: [], reveals: {} }, 'dungeonkaarten');
  }

  // ── Vondsten ──
  const vondsten = lijstIn('loot.json', 'events');
  for (const v of D.VONDSTEN) {
    erbij(vondsten, { dc: null, vaardigheid: '', goud: { fl: 0, kn: 0, cl: 0 }, sjabloon: false, onthuld: false, ...v,
      items: v.items.map(({ entityId }) => {
        const e = ent.voorwerpen.find(x => x.id === entityId);
        return { naam: e?.name || '', beschrijving: '', rariteit: e?.data?.rariteit || '', entityId };
      }) }, 'vondsten');
  }

  // ── Missies ──
  const missies = lijstIn('quests.json', 'quests');
  D.MISSIES.forEach(q => erbij(missies, { chapter: D.AKTE, notes: '', vereistRenown: 0, valuta: null, createdAt: new Date().toISOString(), ...q }, 'missies'));

  // ── Aktes ──
  // Achteraan, met opeenvolgende nummers: de waarzegger zoekt de eerstvolgende.
  if (!meta.hoofdstukken) meta.hoofdstukken = {};
  const hoogste = Math.max(0, ...Object.values(meta.hoofdstukken).map(h => parseInt(h?.num) || 0));
  const akteTekst = fs.readFileSync(path.join(__dirname, '..', 'docs', 'oneshot', 'lantaarnmarkt-akte.md'), 'utf8');
  D.AKTES.forEach((a, i) => {
    if (meta.hoofdstukken[a.key]) return;
    meta.hoofdstukken[a.key] = { num: hoogste + 1 + i, title: a.title, short: a.short, dag: '',
      tekst: a.hoofd ? akteTekst : (a.tekst || ''), script: [],
      ...(a.hoofd ? { documenten: D.DOCUMENTEN.map(x => x.id), monsters: D.MONSTERS.filter(x => !x.verborgen).map(x => x.id) } : {}) };
    tel('aktes');
  });
  const archief = lees('archief.json', { logEntries: [], sessieLog: [] });
  if (!Array.isArray(archief.sessieLog)) archief.sessieLog = [];
  erbij(archief.sessieLog, { ...D.VERSLAG }, 'verslagen');

  // ── Instellingen: eerst onthouden, dan vervangen ──
  if (eerste) {
    const was = {}, gezet = {};
    const zetMeta = (k, v) => { was[k] = meta[k] === undefined ? null : kopie(meta[k]); meta[k] = v; gezet[k] = kopie(v); };
    for (const [k, v] of Object.entries(kopie(D.DIENSTEN))) {
      if (k === 'ursula') for (const vs of Object.values(v.voorspellingen)) Object.assign(vs, D.ZINTUIGEN);
      zetMeta(k, v);
    }
    for (const [k, v] of Object.entries(D.AANVULLEN)) zetMeta(k, { ...(meta[k] || {}), ...v });
    zetMeta('modules', { ...(meta.modules || {}), ...Object.fromEntries(D.MODULES.map(m => [m, true])) });
    zetMeta('modulesUit', (meta.modulesUit || []).filter(m => !D.MODULES.includes(m)));
    // Staat "de party is de stad uit" aan, dan zijn alle kramen dicht.
    if (meta.buitenGrisburgh) zetMeta('buitenGrisburgh', false);
    zetInhoud(GEHEUGEN, { gevuldOp: new Date().toISOString(), meta: was, gezet, activeGroup: dm.activeGroup || null, activeAkte: dm.activeAkte || null });
    tel('instellingen', Object.keys(was).length);
  }
  if (!Array.isArray(meta.facties)) meta.facties = [];
  D.FACTIES.forEach(f => erbij(meta.facties, kopie(f), 'facties'));

  // ── De party ──
  const bak = (k) => (dm[k] = dm[k] || {});
  const groepen = bak('groups');
  if (!groepen[D.PARTY]) {
    const zicht = {};
    for (const soort of Object.keys(ent)) for (const e of (Array.isArray(ent[soort]) ? ent[soort] : [])) zicht[e.id] = 'hidden';
    D.BEKEND.forEach(x => { zicht[x] = 'visible'; });
    D.SPELERS.forEach(x => { zicht[x.id] = 'visible'; });
    const eigenaren = {};
    for (const [vid, wie, qty] of D.BEZIT) {
      const naam = D.SPELERS.find(s => s.id === wie).naam;
      const stapel = D.VOORWERPEN.find(v => v.id === vid).data.gebruik === 'stapelbaar';
      eigenaren[vid] = stapel ? [{ characterId: wie, playerName: naam, qty }] : { characterId: wie, playerName: naam };
      zicht[vid] = 'visible';
    }
    const a = meta.hoofdstukken[D.AKTE];
    groepen[D.PARTY] = {
      name: 'De Lantaarnmarkt',
      // Loten en niet vast in de code: dit bestand staat in de repository, en een
      // bekend wachtwoord is op een bereikbare server geen wachtwoord.
      password: 'lantaarn-' + crypto.randomBytes(4).toString('hex'),
      visibility: zicht, secretReveals: {}, deceased: {}, itemOwners: eigenaren, itemRequests: [], tradeAllowed: true,
      sharedPurse: { enabled: true, fl: 60, kn: 0, cl: 0 },
      factieZichtbaar: { lm_gilde: true }, factieRenown: {},
      // De magizoöloog onderzoekt alleen wat je al tegenkwam.
      bestiarium: { lm_mon_schaduw: 'naam' },
      activeAkte: { key: D.AKTE, num: a.num, title: a.title },
    };
    dm.activeGroup = D.PARTY;
    tel('party');
  }
  for (const s of D.SPELERS) {
    if (ent.personages.some(e => e.id === s.id)) continue;
    zet('personages', { id: s.id, name: s.naam, subtype: 'speler', data: { groep: D.PARTY, ras: s.ras, klasse: s.klasse, rol: s.rol,
      kant: 'neutraal', tags: '[]', alignment: 'Neutral Good', desc: `${s.ras} ${s.klasse}, level ${D.LEVEL}.` } });
    bak('playerProfiles')[s.id] = {
      klasse: s.klasse, subclass: s.sub, level: String(D.LEVEL), origin: s.ras, background: s.bg,
      ac: String(s.ac), speed: s.speed, initiative: teken(mod(s.scores.dex)), profBonus: '+3', ...s.scores,
      saveProfs: s.saves, ...(s.dc ? { spellSaveDC: String(s.dc), spellAttackBonus: String(s.atk) } : {}),
      skillProfs: JSON.stringify(Object.fromEntries(s.skills.map(k => [k, 'prof']))), skillAdj: '{}', bookmarks: [],
      languages: 'Common', senses: '', weapons: JSON.stringify(s.wapens), featChoices: '{}',
    };
    const con = mod(s.scores.con);
    const hp = s.hd + con + (D.LEVEL - 1) * (s.hd / 2 + 1 + con);
    bak('playerHp')[s.id] = { current: hp, max: hp };
    if (s.spreuken.length) {
      bak('playerSpellSlots')[s.id] = { 1: { max: 4, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } };
      bak('playerSpells')[s.id] = s.spreuken.map(ix => {
        const b = spreuken.get(ix) || stop(`Spreuk "${ix}" staat niet in de bibliotheek`);
        return { index: ix, name: b.name, level: b.level, school: b.school?.name || b.school || '',
          concentration: !!b.concentration, ritual: !!b.ritual, prepared: true };
      });
    }
  }
  const ts = bak('tweespalt');
  if (!Array.isArray(ts.events)) ts.events = [];
  erbij(ts.events, { ...kopie(D.WEDDENSCHAP), aangemaakt: new Date().toISOString() }, 'weddenschappen');

  const totaal = Object.values(nieuw).reduce((a, b) => a + b, 0);
  console.log(totaal ? 'Vullen: ' + Object.entries(nieuw).map(([k, n]) => `${n} ${k}`).join(', ') + '.' : 'Vullen: alles stond er al.');
  if (meta.levelup?.systeem === 'xp') console.log('  Let op: deze campagne speelt op XP. Het blok "level omhoog" in de akte verwacht milestone.');
}

// ── De kaart ────────────────────────────────────────────────────────────────
// Een speld heeft een kaart nodig en die is er in een lege campagne niet. Dit
// tekent er een: water, veen, een weg die ophoudt. Zonder letters, want of een
// lettertype er is verschilt per machine — de namen staan bij de spelden.
async function tekenKaart() {
  const map = lees('map.json', { pins: [] });
  if ((map.maps || []).some(m => m.id === 'lm_kaart')) return null;
  let sharp; try { sharp = require('sharp'); } catch { console.log('  sharp ontbreekt: geen streekkaart en geen speld.'); return null; }
  const riet = Array.from({ length: 90 }, (_, i) => {
    const x = (i * 397) % 1150 + 25, y = (i * 211) % 330 + 440;
    return `<path d="M${x} ${y}v-16M${x + 5} ${y}l5-12M${x - 5} ${y}l-5-12"/>`;
  }).join('');
  const golf = Array.from({ length: 34 }, (_, i) => {
    const x = (i * 283) % 1100 + 20, y = (i * 97) % 250 + 60;
    return `<path d="M${x} ${y}q12-9 24 0t24 0"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
    <rect width="1200" height="800" fill="#eadbb6"/>
    <path d="M0 0H1200V330C1040 400 930 330 790 390S520 340 380 400 130 350 0 410Z" fill="#b9c3ae" stroke="#6b5230" stroke-width="4"/>
    <g fill="none" stroke="#6f7f6c" stroke-width="2.5" stroke-linecap="round">${golf}</g>
    <g fill="none" stroke="#7a6a3a" stroke-width="2.5" stroke-linecap="round">${riet}</g>
    <path d="M90 800C180 690 330 700 420 610S520 480 560 405" fill="none" stroke="#6b4a22" stroke-width="7" stroke-dasharray="20 13" stroke-linecap="round"/>
    <g fill="#d9c79b" stroke="#4a3216" stroke-width="4" opacity=".75">
      <path d="M590 250v-45l32-28 32 28v45zM668 272v-38l26-24 26 24v38zM545 292v-32l22-20 22 20v32z"/></g>
    <rect x="16" y="16" width="1168" height="768" fill="none" stroke="#4a3216" stroke-width="5"/>
    <rect x="28" y="28" width="1144" height="744" fill="none" stroke="#4a3216" stroke-width="1.5"/></svg>`;
  const beeld = await sharp(Buffer.from(svg)).webp({ quality: 85 }).toBuffer();
  if (!Array.isArray(map.maps)) map.maps = [];
  if (!Array.isArray(map.pins)) map.pins = [];
  map.maps.push({ id: 'lm_kaart', label: 'Het Veen', imageId: 'lm_kaart', soort: 'Streek', description: 'Water, riet en een weg die ophoudt.' });
  map.pins.push({ id: 'lm_pin_veenwijk', mapId: 'lm_kaart', locId: 'lm_veenwijk', x: 53, y: 28 },
                { id: 'lm_pin_veerstoep', mapId: 'lm_kaart', locId: 'lm_veerstoep', x: 46.7, y: 50.6 });
  return beeld;
}

(async () => {
  if (WEG || OPNIEUW) ruimOp();
  let beeld = null;
  if (!WEG) { vul(); beeld = await tekenKaart(); }

  const veranderd = [...open].filter(([, v]) => v.inhoud !== null && JSON.stringify(v.inhoud) !== v.oud);
  if (!SCHRIJF) {
    console.log(`\nProefronde: er is niets geschreven. Dit zou ${veranderd.length} bestanden raken in ${base}.\nDraai opnieuw met --schrijf.`);
    return;
  }
  // Tijdstip erin: twee rondes op één dag mogen elkaars kopie niet overschrijven.
  const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  teVerwijderen.forEach(fp => { if (fs.existsSync(fp)) fs.unlinkSync(fp); });
  for (const [f, { inhoud, bestond }] of veranderd) {
    const fp = path.join(base, f);
    if (bestond && f !== GEHEUGEN) fs.copyFileSync(fp, fp.replace(/\.json$/, `.voor-oneshot.${stempel}.json`));
    // Eerst ernaast en dan hernoemen, zodat een draaiende server nooit een half
    // bestand leest.
    fs.writeFileSync(fp + '.tmp', JSON.stringify(inhoud, null, 2));
    fs.renameSync(fp + '.tmp', fp);
  }
  if (beeld) {
    fs.mkdirSync(path.join(base, 'files'), { recursive: true });
    fs.writeFileSync(path.join(base, 'files', 'lm_kaart.webp'), beeld);
  }
  if (!WEG) {
    const map = path.join(base, 'quest-states');
    const fp = path.join(map, D.PARTY + '.json');
    if (!fs.existsSync(fp)) {
      fs.mkdirSync(map, { recursive: true });
      fs.writeFileSync(fp, JSON.stringify(Object.fromEntries(D.MISSIES.map(q => [q.id, 'verborgen'])), null, 2));
    }
    const wachtwoord = lees('dm-state.json').groups[D.PARTY].password;
    console.log(`\nKlaar. Party "De Lantaarnmarkt" staat actief; wachtwoord voor de spelers: ${wachtwoord}`);
    console.log('Ververs openstaande schermen. Zelf nog doen: portretten, de geluiden Marktgeroezemoes en Klokslag, en Spotify.');
  } else console.log('\nOpgeruimd. Kopieën staan ernaast als *.voor-oneshot.<tijd>.json.');
})();
