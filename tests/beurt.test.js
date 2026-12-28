// Het beurtscherm: wat kan een speler nu? De regels staan los van het scherm, dus ze draaien hier echt.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const KK = require('../lib/klassekrachten');
const c = {};
vm.runInNewContext(`${lees('public', 'js', 'beurt-regels.js').replace(/^export /gm, '')}; Object.assign(this, { VAKKEN, ALTIJD, tijdVanSpell, beurtStand, spellsPerVak, vakVanVoorwerp, klap, dezeBeurt, samen, wapenWorpen });`, c);
const plat = (x) => JSON.parse(JSON.stringify(x));

describe('Wat een klassekracht van je beurt vraagt', () => {
  const alle = [...Object.entries(KK.KLASSEN).flatMap(([k, d]) => d.acties.map(a => [k, a])),
    ...KK.SUBKLASSEN.flatMap(d => (d.acties || []).map(a => [d.klasse, a]))];
  it('staat er bij elke kracht, ook die van een subclass', () => {
    assert.ok(alle.length > 100, `${alle.length}`);
    assert.deepStrictEqual(alle.filter(([k, a]) => !['actie', 'bonus', 'reactie', 'aanval', 'vrij', 'rust'].includes(KK.tijdVan(k, a.id))).map(([k, a]) => `${k}.${a.id}`), []);
  });
  it('klopt met de SRD', () => {
    for (const [k, a, t] of [['fighter', 'secondwind', 'bonus'], ['fighter', 'surge', 'vrij'], ['bard', 'cutting', 'reactie'], ['cleric', 'turn-undead', 'actie'], ['monk', 'deflect', 'reactie'], ['barbarian', 'vrees', 'bonus'], ['paladin', 'abjure', 'actie'], ['sorcerer', 'slot-maken', 'bonus'], ['sorcerer', 'slot-smelten', 'vrij'], ['rogue', 'sneak', 'aanval']]) assert.strictEqual(KK.tijdVan(k, a), t, `${k}.${a}`);
  });
  it('gaat mee naar het blad', () => assert.match(lees('routes', 'api.js'), /tijd: KK\.tijdVan\(id, a\.id\)/));
});

describe('Waar je staat in de volgorde', () => {
  const p = (id, initiative) => ({ id: `c${id}`, entityId: id, type: 'player', initiative }), m = (id, initiative) => ({ id, entityId: null, type: 'monster', initiative });
  const g = (currentTurn, round = 2, cs = [p('a', 20), m('g1', 15), m('g2', 15), p('b', 10)]) => ({ active: true, round, currentTurn, combatants: cs });
  it('telt een groep gelijke monsters als één beurt', () => {
    assert.deepStrictEqual(plat(c.beurtStand(g(0), 'b')), { doetMee: true, aanZet: false, nog: 2, nr: 1 });
    assert.strictEqual(c.beurtStand(g(2), 'b').nog, 1);
    assert.deepStrictEqual(plat(c.beurtStand(g(3), 'b')), { doetMee: true, aanZet: true, nog: 0, nr: 2 });
  });
  it('geeft pas bij je eigen beurt een nieuw nummer, niet bij een nieuwe ronde', () => {
    const nr = (t, r) => c.beurtStand(g(t, r), 'b').nr;
    assert.deepStrictEqual([nr(3, 2), nr(0, 3), nr(1, 3), nr(3, 3)], [2, 2, 2, 3]);
    assert.deepStrictEqual([0, 1, 3].map(t => c.beurtStand(g(t), 'a').nr), [2, 2, 2]);
  });
  it('laat twee spelers met dezelfde initiative samen aan zet zijn', () => assert.strictEqual(c.beurtStand(g(0, 1, [p('a', 12), p('b', 12), m('x', 3)]), 'b').aanZet, true));
  it('zegt nee tegen wie niet meedoet, en als er geen gevecht is', () => {
    for (const x of [c.beurtStand(g(0), 'z'), c.beurtStand({ ...g(0), active: false }, 'a'), c.beurtStand(null, 'a')]) assert.strictEqual(x.doetMee, false);
  });
});

describe('Spells en voorwerpen in het goede vak', () => {
  it('kent elke casting time uit de bron', () => {
    assert.strictEqual(c.tijdVanSpell('Bonus Action, which you take immediately after hitting'), 'bonus');
    assert.strictEqual(c.tijdVanSpell('Reaction, which you take when you are hit'), 'reactie');
    assert.strictEqual(c.tijdVanSpell('Action or Ritual'), 'actie');
    for (const t of ['1 minute', '10 minutes', '1 hour', '']) assert.strictEqual(c.tijdVanSpell(t), '', t);
  });
  const s = (name, level, extra) => ({ name, level, casting_time: 'Action', ...extra });
  it('toont wat is voorbereid, en alles als niemand iets voorbereidde', () => {
    const l = [s('Light', 0), s('Bless', 1, { prepared: true }), s('Fly', 3)], n = (x) => plat(x.actie.map(y => y.naam));
    assert.deepStrictEqual(n(c.spellsPerVak(l, {})), ['Light', 'Bless']);
    assert.deepStrictEqual(n(c.spellsPerVak(l.map(x => ({ ...x, prepared: false })), {})), ['Light', 'Bless', 'Fly']);
  });
  it('een hoger slot telt ook, een leeg niet', () => {
    const kan = (slots) => c.spellsPerVak([s('Bless', 1)], slots).actie[0].kan;
    assert.strictEqual(kan({ 1: { max: 2, used: 2 }, 3: { max: 1, used: 0 } }), true);
    assert.strictEqual(kan({ 1: { max: 2, used: 2 } }), false);
  });
  it('een Potion is een Bonus Action, een lege staf is niets', () => {
    const v = (d, x = {}) => c.vakVanVoorwerp({ data: d, ...x }, () => []);
    assert.strictEqual(v({ itemType: 'Potion', healing: '2d4+2' }), 'bonus');
    assert.strictEqual(v({ itemType: 'Staff' }, { _maxCharges: 5, _charges: 2 }), 'actie');
    assert.strictEqual(v({ itemType: 'Staff' }, { _maxCharges: 5, _charges: 0 }), '');
    assert.strictEqual(v({ itemType: 'Ring' }), '');
  });
  it('Temporary HP vangt een klap eerst op', () => {
    assert.deepStrictEqual(plat(c.klap(8, 5)), { temp: 5, hp: 3 }); assert.deepStrictEqual(plat(c.klap(3, 5)), { temp: 3, hp: 0 }); assert.deepStrictEqual(plat(c.klap(4, 0)), { temp: 0, hp: 4 });
  });
});

describe('Het scherm', () => {
  const b = lees('public', 'js', 'beurt.js'), app = lees('public', 'js', 'app.js'), sock = lees('public', 'js', 'socket-client.js');
  const knip = (t, a, z) => { const i = t.indexOf(a); assert.ok(i >= 0, a); return t.slice(i, t.indexOf(z, i + a.length)); };
  it('haalt zelf niets op, en meldt alleen wat je kiest', () => {
    assert.doesNotMatch(b, /api\.(get|put|patch|list)|fetch\(/);
    const paden = [...b.matchAll(/api\.post\(['`]([^'`]*)/g)].map(m => m[1]); assert.deepStrictEqual(paden, ['/combat/daad', '/combat/daad/${id}/weg']);
    assert.match(knip(app, 'window._beurtBron = {', '};'), /charId.*wapens.*spells/s); });
  it('krijgt alleen het blad van de speler zelf', () => assert.match(app, /if \(charId === state\.characterId\) window\._beurtBron = \{/));
  it('hoort elk gevecht, elke kracht en elk blad', () => {
    assert.match(knip(sock, "socket.on('combat:updated'", '\n  });'), /window\._beurt\?\.gevecht\(combat\)/);
    assert.match(knip(lees('public', 'js', 'klassekracht.js'), 'async function krachtBlok()', '\n}'), /window\._beurt\?\.ververs\(\)/);
  });
  it('kent voor elk spel op het blad een ingang', () => {
    const k = lees('public', 'js', 'klassekracht.js'), open = knip(k, 'const OPENT = {', '\n};');
    for (const m of new Set([...k.matchAll(/data-kk-(\w+)="?\$?\{?esc\(a\.id\)/g)].map(x => x[1]))) assert.match(open, new RegExp(`\\b${m}: `), m);
    for (const m of knip(k, 'const DEUR = [', '\n];').matchAll(/\['(\w+)', '/g)) assert.match(open, new RegExp(`\\b${m[1]}: `), m[1]);
  });
  it('elke klasse in de markup heeft opmaak', () => {
    const css = lees('public', 'css', 'theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const namen = new Set([...b.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)).filter(n => /^bt-[\w-]*\w$/.test(n)));
    assert.ok(namen.size > 25); for (const n of namen) assert.ok(new RegExp(`\\.${n}(?![\\w-])`).test(css), n);
  });
});

describe('Wat je deze beurt deed', () => {
  const d = (naam, vak = 'actie', soort = 'attack', nr = 2) => ({ id: naam + vak, naam, vak, soort, nr });
  const op = (...x) => plat(c.dezeBeurt(...x).op);
  it('je Action is met Extra Attack pas op na je laatste aanval', () => {
    assert.strictEqual(op([d('Axe')], 2, {}, 2).actie, false); assert.strictEqual(op([d('Axe'), d('Axe')], 2, {}, 2).actie, true);
    assert.strictEqual(op([d('Fireball', 'actie', 'spell')], 2, {}, 2).actie, true, 'een spell is de hele Action');
  });
  it('met de hand omzetten wint, en een vorige beurt telt niet meer', () => {
    assert.strictEqual(op([d('Axe')], 2, { actie: false }).actie, false); assert.strictEqual(op([], 2, { bonus: true }).bonus, true);
    assert.deepStrictEqual(op([d('Axe'), d('Shield', 'reactie', 'spell')], 3), { actie: false, bonus: false, reactie: false });
  });
  it('drie keer hetzelfde is één regel, en je haalt de laatste weg', () => {
    const l = c.samen([{ ...d('Axe'), id: '1' }, d('Dash', 'actie', 'standaard'), { ...d('Axe'), id: '3' }]);
    assert.deepStrictEqual(plat(l.map(x => [x.naam, x.n, x.laatste.id])), [['Axe', 2, '3'], ['Dash', 1, 'Dashactie']]);
  });
  it('leest de worpen van een wapen', () => {
    assert.deepStrictEqual(plat(c.wapenWorpen({ atk: ' 7', dmg: '1d8+4 Slashing' })), { raak: '+7', dc: '', damage: '1d8+4 Slashing' });
    assert.deepStrictEqual(plat(c.wapenWorpen({ atk: 'DC 15', dmg: '' })), { raak: '', dc: 'DC 15', damage: '' });
  });
  it('een spell met een slot telt pas als het slot er echt af gaat', () => {
    const app = lees('public', 'js', 'app.js'), i = app.indexOf('window._sbToggleSlot = async function'), f = app.slice(i, app.indexOf('\n};', i));
    assert.match(f, /if \(cast\) window\._beurt\?\.gecast\(/); assert.ok(f.indexOf('_sbSlotZet(lvl, i)') < f.indexOf('gecast('));
  });
});

describe('De losse token', () => {
  const cc = lees('public', 'js', 'combat-canvas.js'), i = cc.indexOf('export function portret('), p = cc.slice(i, cc.indexOf('\n}\n', i));
  it('is dezelfde tekenaar, en geeft de variabelen van het gevecht altijd terug', () => { assert.match(p, /_drawCombatant\(ctx, ik/); assert.match(p, /finally \{ \[_images, _hitEvents, _hitAreas, _positions\] = oud; \}/); });
  it('stopt als het scherm dichtgaat', () => { const b = lees('public', 'js', 'beurt.js'), s = b.slice(b.indexOf('export function sluit()')); assert.match(s.slice(0, s.indexOf('\n}')), /_pop\?\.stop\(\)/); });
});

describe('De knop om een vak af te strepen', () => {
  const b = lees('public', 'js', 'beurt.js'), s = b.slice(b.indexOf('function _teken()'), b.indexOf('// Een ander vak begint bovenaan'));
  it('zegt wat hij doet, en alleen een gebruikt vak heet gebruikt', () => {
    const kop = s.match(/<div class="bt-vak-kop">.*<\/div>`?/)[0], knop = kop.slice(kop.indexOf('<button'));
    assert.match(kop, /\$\{op\[v\.id\] \? '<em>gebruikt<\/em>' : ''\}/);
    assert.match(knop, /op\[v\.id\] \? 'Terugzetten' : 'Afstrepen'/); assert.doesNotMatch(knop, /gebruikt|ic\('check'\)/i);
  });
});
