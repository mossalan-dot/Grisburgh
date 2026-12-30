// De regels achter het beurtscherm (beurt.js). Dit bestand weet niets van een scherm: het
// krijgt een gevecht, een spreukenlijst of een voorwerp en zegt wat dat voor je beurt
// betekent. Zo speelt een toets het echt na.

/** De drie dingen die je per ronde te besteden hebt, en wat daarbuiten valt. */
export const VAKKEN = [
  { id: 'actie',   naam: 'Action',       icoon: 'hand' },
  { id: 'bonus',   naam: 'Bonus Action', icoon: 'fast-forward' },
  { id: 'reactie', naam: 'Reaction',     icoon: 'zap' },
  { id: 'vrij',    naam: 'Vrij',         icoon: 'sparkles' },
];

/** Wat iedereen kan, in eigen woorden. `Attack` en `Magic` staan er niet bij: die zijn je wapens en je spells. */
export const ALTIJD = {
  actie: [
    ['Dash', 'footprints', 'Je loopt deze beurt nog een keer je Speed.'],
    ['Disengage', 'arrow-up-right', 'Weglopen lokt deze beurt geen Opportunity Attacks uit.'],
    ['Dodge', 'shield-half', 'Tot je volgende beurt: Disadvantage op aanvallen tegen jou, en jij hebt Advantage op Dexterity saves.'],
    ['Help', 'users', 'Een vriend krijgt Advantage op zijn volgende check, of op zijn aanval tegen een vijand vlak bij jou.'],
    ['Hide', 'eye-off', 'Dexterity (Stealth) check tegen DC 15, als je uit het zicht bent.'],
    ['Ready', 'hourglass', 'Spreek af wat je doet en wanneer. Gebeurt het, dan kost het je Reaction.'],
    ['Search', 'search', 'Wisdom check om iets of iemand te vinden.'],
    ['Study', 'book-open', 'Intelligence check om je iets te herinneren of iets te begrijpen.'],
    ['Influence', 'message-circle', 'Praat, dreig of paai: een Charisma of Wisdom check.'],
    ['Utilize', 'hammer', 'Gebruik een voorwerp dat een Action vraagt.'],
  ],
  bonus: [],
  reactie: [['Opportunity Attack', 'swords', 'Loopt een vijand weg die je kunt raken, dan mag je hem één keer melee aanvallen.']],
  vrij: [
    ['Lopen', 'footprints', 'Verdeel je Speed zoals je wilt, ook tussen je aanvallen door. Opstaan kost de helft.'],
    ['Iets pakken', 'grab', 'Eén voorwerp pakken, een deur openen of je wapen trekken hoort bij je beurt.'],
  ],
};

/** 'actie', 'bonus', 'reactie', of '' als casten langer duurt dan je beurt. */
export function tijdVanSpell(castingTime) {
  const t = String(castingTime || '').trim();
  if (/^(1\s+)?bonus action/i.test(t)) return 'bonus';
  if (/^(1\s+)?reaction/i.test(t)) return 'reactie';
  if (/^(1\s+)?action/i.test(t)) return 'actie';
  return '';
}

/** Spelers (met hun summons) en gelijke monsters handelen samen. Dit is de enige plek die dat zegt. */
const groepVan = (c) => (c.type === 'monster' ? `monster ${c.initiative}` : c.type === 'player' || c.type === 'summon' ? `speler ${c.initiative}` : `los ${c.id}`);

/** Een monster op nul doet niet meer mee. Een speler wel: die gooit death saves. */
export const ligt = (c) => c?.type === 'monster' && (c.hp !== undefined ? c.hp <= 0 : c.hpPct !== undefined && c.hpPct <= 0);
/** De plaatsen in de volgorde van iedereen die nu samen aan zet is. */
export function beurtgroep(cs, nu) {
  const wie = cs?.[nu]; if (!wie) return [];
  return cs.reduce((uit, c, i) => (groepVan(c) === groepVan(wie) ? [...uit, i] : uit), []);
}
/** Wie hierna komt (`stap` 1) of net was (`stap` -1). Een groep die helemaal op nul staat wordt overgeslagen. `om` = de ronde wisselt. */
export function naarBeurt(cs, nu, stap = 1) {
  const n = cs?.length || 0, groep = beurtgroep(cs, nu); if (!groep.length) return null;
  const van = stap > 0 ? Math.max(...groep) : Math.min(...groep);
  for (let k = 1; k <= n; k++) {
    const j = ((van + stap * k) % n + n) % n, zijn = beurtgroep(cs, j);
    if (zijn.includes(nu)) break;
    if (!zijn.every(i => ligt(cs[i]))) return { i: Math.min(...zijn), om: van + stap * k >= n || van + stap * k < 0 };
  }
  return { i: Math.min(...groep), om: true };
}

/**
 * Waar jij staat in de volgorde. `nog` is hoeveel beurten er vóór de jouwe komen (0 = nu), `nr`
 * de hoeveelste beurt van jou dit is of was: verandert dat, dan heb je alles weer.
 */
export function beurtStand(gevecht, id) {
  const cs = gevecht?.active ? gevecht.combatants || [] : [], ik = cs.findIndex(c => c.entityId === id);
  if (!id || ik < 0) return { doetMee: false, aanZet: false, nog: 0, nr: 0 };
  const nu = Math.min(Math.max(0, gevecht.currentTurn || 0), cs.length - 1), mijn = groepVan(cs[ik]);
  if (groepVan(cs[nu]) === mijn) return { doetMee: true, aanZet: true, nog: 0, nr: gevecht.round || 1 };
  const ertussen = new Set(); let i = nu;
  while (groepVan(cs[i]) !== mijn) { if (!beurtgroep(cs, i).every(j => ligt(cs[j]))) ertussen.add(groepVan(cs[i])); i = (i + 1) % cs.length; }
  const eerste = cs.findIndex(c => groepVan(c) === mijn);
  return { doetMee: true, aanZet: false, nog: ertussen.size, nr: (gevecht.round || 1) - (eerste > nu ? 1 : 0) };
}

/** De spells die nu kunnen, per vak. Wie niets heeft voorbereid ziet alles: dan houdt hij dat hier niet bij. */
export function spellsPerVak(spells, slots) {
  const vrij = (n) => Object.entries(slots || {}).some(([lvl, s]) => +lvl >= n && (s?.max || 0) > (s?.used || 0));
  const lijst = spells || [], bereidVoor = lijst.some(s => s.level > 0 && s.prepared);
  const uit = { actie: [], bonus: [], reactie: [] };
  lijst.forEach((s, i) => {
    const vak = tijdVanSpell(s.casting_time);
    if (!vak || (s.level > 0 && bereidVoor && !s.prepared && !s.concentrationActive)) return;
    uit[vak].push({ i, index: s.index || '', naam: s.name, level: s.level || 0, concentration: !!s.concentration, bezig: !!s.concentrationActive, kan: !s.level || vrij(s.level) });
  });
  return uit;
}

/** In welk vak een voorwerp hoort, of '' als het niets voor een gevecht is. Een Potion drink je met een Bonus Action. */
export function vakVanVoorwerp(item, uitTekst) {
  const d = item?.data || {}, heelt = !!(String(d.healing || '').trim() || String(d.tempHp || '').trim() || /heal|genez/i.test(d.damage || ''));
  if (/potion/i.test(d.itemType || '')) return 'bonus';
  if (item?._maxCharges > 0 && item._charges <= 0) return '';
  const lees = uitTekst(d.desc || '').find(k => ['actie', 'bonus', 'reactie'].includes(k));
  if (lees) return lees;
  return heelt || item?._maxCharges > 0 ? 'actie' : '';
}

/** Temporary HP vangt een klap als eerste op. */
export function klap(n, temp) { const af = Math.min(Math.max(0, temp || 0), n); return { temp: af, hp: n - af }; }

/**
 * Wat je deze beurt al deed, en welke vakken dus op zijn. `daden` komt van de server, `hand` is wat
 * je zelf omzette en dat wint altijd. Je Action is met Extra Attack pas op na je laatste aanval.
 */
export function dezeBeurt(daden, nr, hand = {}, aanvallen = 1) {
  const per = { actie: [], bonus: [], reactie: [], vrij: [] };
  for (const d of daden || []) if (d.nr === nr && per[d.vak]) per[d.vak].push(d);
  const slagen = per.actie.filter(d => d.soort === 'attack').length;
  const op = { actie: per.actie.length > slagen || slagen >= aanvallen, bonus: !!per.bonus.length, reactie: !!per.reactie.length };
  for (const v of Object.keys(op)) if (typeof hand[v] === 'boolean') op[v] = hand[v];
  return { per, op };
}

/** Losse daden als korte regel: drie keer hetzelfde wapen is "Longsword ×3". */
export function samen(daden) {
  const uit = [];
  for (const d of daden) { const v = uit.find(x => x.naam === d.naam && x.soort === d.soort); if (v) { v.n++; v.laatste = d; } else uit.push({ naam: d.naam, soort: d.soort, n: 1, laatste: d }); }
  return uit;
}

/** De twee worpen van een wapen, of `dc` als er geen attack roll is. */
export function wapenWorpen(w) {
  const a = String(w?.atk || '').trim(), b = a.match(/^([+-]?)\s*(\d+)$/);
  return { raak: b ? `${b[1] || '+'}${b[2]}` : '', dc: b ? '' : a, damage: /\d*d\d/i.test(w?.dmg || '') ? String(w.dmg).trim() : '' };
}
