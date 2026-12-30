// ════════════════════════════════════════════════════════════════════════════
//  SPELLCASTING — wie cast er, met welke slots, en wanneer krijgt hij ze terug
// ════════════════════════════════════════════════════════════════════════════
// Dit stond verspreid: welke class een caster is stond als lijstje van negen
// namen in routes/api.js, de cantrips nog eens in app.js, en het aantal
// voorbereide spells op een derde plek met de formule van 2014. Een class die
// er niet bij stond kreeg niets, en een subclass kwam nergens voor.
//
// Nu is er één begrip, een **casting**, en die kan aan een class én aan een
// subclass hangen. Wat de app kent staat hieronder; wat de DM zelf invult staat
// in `progression.json` bij die class of subclass, onder `spellcasting`:
//
//   { soort, ability, lijst[], vanaf, rust, slots?, cantrips{}, voorbereid{},
//     wisselCantrip, wisselSpell, multi, focus }     of   { geen: true }
//
// Dit bestand kent geen scherm en geen opslag: een toets rekent er direct mee.
// Bron van de getallen: SRD 5.2 (CC BY 4.0) voor de acht classes daaruit; de
// overige zijn alleen getallen uit hun eigen boek.

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

// Caster-level → slots per spell level. Elke andere tabel volgt hieruit.
const VOL = {
  1: [2], 2: [3], 3: [4, 2], 4: [4, 3], 5: [4, 3, 2], 6: [4, 3, 3], 7: [4, 3, 3, 1], 8: [4, 3, 3, 2],
  9: [4, 3, 3, 3, 1], 10: [4, 3, 3, 3, 2], 11: [4, 3, 3, 3, 2, 1], 12: [4, 3, 3, 3, 2, 1],
  13: [4, 3, 3, 3, 2, 1, 1], 14: [4, 3, 3, 3, 2, 1, 1], 15: [4, 3, 3, 3, 2, 1, 1, 1], 16: [4, 3, 3, 3, 2, 1, 1, 1],
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1], 18: [4, 3, 3, 3, 3, 1, 1, 1, 1], 19: [4, 3, 3, 3, 3, 2, 1, 1, 1], 20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};
const _tabel = (f) => Object.fromEntries(LEVELS.map(l => [l, f(l) || []]));
// Pact Magic is gewoon een tabel waarin per level maar één spell level gevuld is.
const _op = (niveau, aantal) => [...Array(niveau - 1).fill(0), aantal];

const PATRONEN = {
  vol:      { label: 'Full Caster',   multi: 'vol',   rust: 'lang', slots: _tabel(l => VOL[l]) },
  half:     { label: 'Half-Caster',   multi: 'half',  rust: 'lang', slots: _tabel(l => VOL[Math.ceil(l / 2)]) },
  derde:    { label: 'Third-Caster',  multi: 'derde', rust: 'lang', slots: _tabel(l => l >= 3 && VOL[Math.ceil(l / 3)]) },
  pact:     { label: 'Pact Magic',    multi: 'los',   rust: 'kort',
              slots: _tabel(l => _op(Math.min(5, Math.ceil(l / 2)), l < 2 ? 1 : l < 11 ? 2 : l < 17 ? 3 : 4)) },
  cantrips: { label: 'Alleen cantrips', multi: 'los', rust: 'lang', slots: _tabel(() => []) },
  eigen:    { label: 'Eigen tabel',   multi: 'los',   rust: 'lang', slots: _tabel(() => []) },
};
const MULTI   = ['vol', 'half', 'derde', 'los'];
const RUST    = ['lang', 'kort'];
const CANTRIP = ['level', 'lang', 'nooit'];
const SPELL   = ['level', 'lang-een', 'lang', 'nooit'];

// Een rij getallen vanaf een level: `{ 1: 2, 4: 3 }` betekent 2 tot level 4, dan 3.
const trap = (t) => { let n = 0; return Object.fromEntries(LEVELS.map(l => [l, (n = t[l] ?? n)])); };
const reeks = (r) => Object.fromEntries(LEVELS.map((l, i) => [l, r[i] || 0]));

const V_VOL  = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const V_HALF = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15];
const V_DERDE = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
const V_PACT = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];

// Waar je mee begint als je een soort kiest. De DM past het daarna aan.
const BEGIN = {
  vol:      { cantrips: trap({ 1: 3, 4: 4, 10: 5 }), voorbereid: reeks(V_VOL) },
  half:     { cantrips: trap({}),                    voorbereid: reeks(V_HALF) },
  derde:    { cantrips: trap({ 3: 2, 10: 3 }),       voorbereid: reeks(V_DERDE) },
  pact:     { cantrips: trap({ 1: 2, 4: 3, 10: 4 }), voorbereid: reeks(V_PACT) },
  cantrips: { cantrips: trap({ 1: 1 }),              voorbereid: trap({}) },
  eigen:    { cantrips: trap({}),                    voorbereid: trap({}) },
};

const _maak = (soort, meer) => ({
  soort, ability: 'int', lijst: [], vanaf: 1, rust: PATRONEN[soort].rust, multi: PATRONEN[soort].multi,
  slots: PATRONEN[soort].slots, ...BEGIN[soort], wisselCantrip: 'level', wisselSpell: 'level', focus: '', ...meer,
});

// ── Wat de app zelf kent ────────────────────────────────────────────────────
const KLASSEN = {
  Bard:      _maak('vol',  { ability: 'cha', lijst: ['Bard'], cantrips: trap({ 1: 2, 4: 3, 10: 4 }), focus: 'Musical Instrument' }),
  Cleric:    _maak('vol',  { ability: 'wis', lijst: ['Cleric'], wisselSpell: 'lang', focus: 'Holy Symbol' }),
  Druid:     _maak('vol',  { ability: 'wis', lijst: ['Druid'], cantrips: trap({ 1: 2, 4: 3, 10: 4 }), wisselSpell: 'lang', focus: 'Druidic Focus' }),
  Paladin:   _maak('half', { ability: 'cha', lijst: ['Paladin'], wisselSpell: 'lang-een', focus: 'Holy Symbol' }),
  Ranger:    _maak('half', { ability: 'wis', lijst: ['Ranger'], wisselSpell: 'lang-een', focus: 'Druidic Focus' }),
  Sorcerer:  _maak('vol',  { ability: 'cha', lijst: ['Sorcerer'], cantrips: trap({ 1: 4, 4: 5, 10: 6 }), voorbereid: reeks([2, 4, ...V_VOL.slice(2)]), focus: 'Arcane Focus' }),
  Warlock:   _maak('pact', { ability: 'cha', lijst: ['Warlock'], focus: 'Arcane Focus' }),
  Wizard:    _maak('vol',  { ability: 'int', lijst: ['Wizard'], voorbereid: reeks([4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25]), wisselCantrip: 'lang', wisselSpell: 'lang', focus: 'Arcane Focus of spellbook' }),
  Artificer: _maak('half', { ability: 'int', lijst: ['Artificer'], cantrips: trap({ 1: 2, 10: 3, 14: 4 }), wisselCantrip: 'lang', wisselSpell: 'lang', focus: "Thieves' Tools, Tinker's Tools of Artisan's Tools" }),
};
const _derdeSub = (meer) => _maak('derde', { ability: 'int', lijst: ['Wizard'], vanaf: 3, focus: 'Arcane Focus', ...meer });
const SUBKLASSEN = [
  ['Fighter', /eldritch knight/i, _derdeSub()],
  // Mage Hand komt er bij hem als derde cantrip bij.
  ['Rogue', /arcane trickster/i, _derdeSub({ cantrips: trap({ 3: 3, 10: 4 }) })],
  // Eén cantrip en geen slots: zijn Arcane Shots tellen als uses bij die feature.
  ['Fighter', /arcane archer/i, _maak('cantrips', { ability: 'int', lijst: ['Druid', 'Wizard'], vanaf: 3, cantrips: trap({ 3: 1 }), wisselCantrip: 'nooit', wisselSpell: 'nooit' })],
  ['Blood Hunter', /profane soul/i, _maak('pact', { ability: 'int', lijst: ['Warlock'], vanaf: 3, focus: 'Arcane Focus',
    slots: _tabel(l => l >= 3 && _op(l < 7 ? 1 : l < 13 ? 2 : l < 19 ? 3 : 4, l < 6 ? 1 : 2)),
    cantrips: trap({ 3: 2, 10: 3 }), voorbereid: reeks([0, 0, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 11]) })],
];

const _norm = (s) => String(s || '').trim().toLowerCase();
const _zoek = (bak, naam) => { const n = _norm(naam); return n ? Object.keys(bak || {}).find(k => _norm(k) === n) : undefined; };

/** Een kopie zonder gedeelde tabellen, zodat niemand de standaard verandert. */
const _kopie = (c) => (c ? JSON.parse(JSON.stringify(c)) : null);

function standaard(klasse, sub = '') {
  if (sub) {
    const r = SUBKLASSEN.find(([k, re]) => _norm(k) === _norm(klasse) && re.test(sub));
    return r ? _kopie(r[2]) : null;
  }
  const k = _zoek(KLASSEN, klasse);
  return k ? _kopie(KLASSEN[k]) : null;
}

// Wat er opgeslagen staat, weer compleet gemaakt.
function _heel(s) {
  if (!s || s.geen) return null;
  const soort = PATRONEN[s.soort] ? s.soort : 'eigen';
  const uit = _maak(soort, s);
  return _kopie({ ...uit, soort });
}

// Een eigen class van vóór dit bestand zei alleen "Spellcasting: Charisma" en
// "Half-Caster". Dat is genoeg om er slots uit te halen.
function _uitBasis(naam, basis) {
  if (!ABILITIES.includes(basis?.castAbility)) return null;
  const soort = { caster: 'vol', half: 'half' }[basis.aard] || 'vol';
  return _kopie(_maak(soort, { ability: basis.castAbility, lijst: [naam] }));
}

/** De casting van een class zelf, zonder naar subclasses te kijken. */
function vanKlasse(prog, klasse) {
  const k = _zoek(prog?.classes, klasse), data = k ? prog.classes[k] : null;
  if (data?.spellcasting) return _heel(data.spellcasting);
  return standaard(klasse) || (k ? _uitBasis(k, data.basis) : null);
}

/** De naam van een subclass zoals hij in de progressie staat. Ruim gezocht: op een blad staat vaak een halve naam. */
function subNaam(prog, klasse, sub) {
  const k = _zoek(prog?.classes, klasse), bak = (k && prog.classes[k].subclasses) || {}, n = _norm(sub);
  if (!n) return '';
  return _zoek(bak, sub) || Object.keys(bak).find(x => _norm(x).includes(n) || n.includes(_norm(x))) || String(sub).trim();
}

/** Alleen wat er bij de subclass zelf hoort: `undefined` is "volgt de class", `null` is "cast niet". */
function vanSub(prog, klasse, sub) {
  const naam = subNaam(prog, klasse, sub); if (!naam) return undefined;
  const k = _zoek(prog?.classes, klasse), data = k ? prog.classes[k].subclasses?.[naam] : null;
  if (data?.spellcasting) return _heel(data.spellcasting);
  return standaard(klasse, naam) || undefined;
}

/** Wat geldt er voor iemand met deze class en subclass? De subclass wint als hij iets zegt. */
function voor(prog, klasse, sub = '') {
  const s = sub ? vanSub(prog, klasse, sub) : undefined;
  if (s !== undefined) return s ? { ...s, van: 'subclass' } : null;
  const c = vanKlasse(prog, klasse);
  return c ? { ...c, van: 'class' } : null;
}

/** Wat heb je op dit class level? */
function op(c, level) {
  const l = Math.min(20, parseInt(level) || 0);
  if (!c || l < Math.max(1, c.vanaf || 1)) return { cantrips: 0, voorbereid: 0, slots: [] };
  return { cantrips: c.cantrips?.[l] || 0, voorbereid: c.voorbereid?.[l] || 0, slots: c.slots?.[l] || [] };
}

// Hoeveel een class meetelt in de tabel voor multiclass. De helft rondt naar
// boven af, een derde naar beneden.
const TEL = { vol: l => l, half: l => Math.ceil(l / 2), derde: l => Math.floor(l / 3) };

/**
 * De slots van één of meer castings samen: `{ 1: { max, kort } }`. `kort` is wat
 * daarvan na een Short Rest terugkomt. Cast er maar één mee, dan geldt zijn eigen
 * tabel; pas bij twee telt het caster level samen. `los` staat er altijd naast.
 */
function slots(bronnen) {
  const uit = {}, erbij = (rij, rust) => rij.forEach((n, i) => {
    if (!n) return;
    const s = uit[i + 1] = uit[i + 1] || { max: 0, kort: 0 };
    s.max += n; if (rust === 'kort') s.kort += n;
  });
  const cast = (bronnen || []).filter(b => op(b.cast, b.level).slots.some(Boolean));
  const mee = cast.filter(b => TEL[b.cast.multi]);
  if (mee.length > 1) {
    const cl = mee.reduce((n, b) => n + TEL[b.cast.multi](b.level), 0);
    erbij(VOL[Math.min(20, cl)] || [], mee.every(b => b.cast.rust === 'kort') ? 'kort' : 'lang');
  } else for (const b of mee) erbij(op(b.cast, b.level).slots, b.cast.rust);
  for (const b of cast) if (!mee.includes(b)) erbij(op(b.cast, b.level).slots, b.cast.rust);
  return uit;
}

// ── Wat de DM invult ────────────────────────────────────────────────────────
const _getal = (v, max) => Math.max(0, Math.min(max, parseInt(v) || 0));
const _uitLijst = (v, lijst, anders) => (lijst.includes(v) ? v : anders);
const _staart = (rij) => { const r = [...rij]; while (r.length && !r[r.length - 1]) r.pop(); return r; };

/** Snoeit wat er binnenkomt tot een geldige casting; onbekende velden vallen weg. */
function schoon(inv) {
  if (!inv || typeof inv !== 'object') return null;
  if (inv.geen === true) return { geen: true };
  const soort = _uitLijst(inv.soort, Object.keys(PATRONEN), 'eigen'), p = PATRONEN[soort];
  const kolom = (t, max) => Object.fromEntries(LEVELS.map(l => [l, _getal(t?.[l], max)]));
  const tabel = inv.slots && typeof inv.slots === 'object' ? inv.slots : p.slots;
  return {
    soort, ability: _uitLijst(inv.ability, ABILITIES, 'int'),
    lijst: [...new Set((Array.isArray(inv.lijst) ? inv.lijst : []).map(x => String(x || '').trim().slice(0, 60)).filter(Boolean))].slice(0, 12),
    vanaf: Math.max(1, _getal(inv.vanaf, 20)),
    rust: _uitLijst(inv.rust, RUST, p.rust), multi: _uitLijst(inv.multi, MULTI, p.multi),
    slots: Object.fromEntries(LEVELS.map(l => [l, _staart((Array.isArray(tabel[l]) ? tabel[l] : []).slice(0, 9).map(n => _getal(n, 9)))])),
    cantrips: kolom(inv.cantrips, 20), voorbereid: kolom(inv.voorbereid, 40),
    wisselCantrip: _uitLijst(inv.wisselCantrip, CANTRIP, 'level'), wisselSpell: _uitLijst(inv.wisselSpell, SPELL, 'level'),
    focus: String(inv.focus || '').trim().slice(0, 120),
  };
}

/** Zeggen deze twee hetzelfde? Dan hoeft er niets bewaard te worden. */
function gelijk(a, b) {
  if (!a || !b) return !a && !b;
  if (a.geen || b.geen) return !!a.geen === !!b.geen;
  const orde = (c) => { const s = schoon(c); return JSON.stringify([...Object.keys(s)].sort().map(k => [k, s[k]])); };
  return orde(a) === orde(b);
}

module.exports = {
  LEVELS, VOL, PATRONEN, BEGIN, KLASSEN, SUBKLASSEN, MULTI, RUST, CANTRIP, SPELL, ABILITIES,
  standaard, vanKlasse, vanSub, subNaam, voor, op, slots, schoon, gelijk,
};
