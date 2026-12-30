// Het gevechtsscherm en de kist. Beide bestanden tekenen alleen, dus ze draaien hier echt.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const kaal = (naam) => lees('public', 'js', naam).replace(/^import .*$/gm, '').replace(/import\('[^']*'\)/g, 'Promise.reject()').replace(/^export /gm, '');
const G = {}, B = {}, window = { icon: (n) => `<svg data-i="${n}"></svg>`, _muntNamen: () => ({ fl: 'Gold', kn: 'Silver', cl: 'Copper' }) };
vm.runInNewContext(`${kaal('beurt-regels.js')}; { ${kaal('gevecht-scherm.js')}; Object.assign(uit, { beurtgroep, naarBeurt, beurtStand, isUit, rij, voet, tafel }); }`, { window, uit: G });
vm.runInNewContext(`${kaal('buit.js')}; Object.assign(uit, { wie, kaart, plaat, tekenAls, paneelHtml, dmHtml, zeldzaam });`, { window: { ...window }, api: {}, document: {}, uit: B });
const plat = (x) => JSON.parse(JSON.stringify(x));
const p = (id, initiative, meer) => ({ id, name: `${id} Achternaam`, type: 'player', initiative, hp: 9, maxHp: 9, ...meer }), m = (id, initiative, hp = 5) => ({ id, name: id, type: 'monster', initiative, hp, maxHp: 5 });

describe('De beurtvolgorde', () => {
  const cs = [p('An', 20), m('g1', 15), m('g2', 15), m('w', 12, 0), p('Bo', 8)];
  it('laat gelijke monsters samen handelen', () => assert.deepStrictEqual(plat(G.beurtgroep(cs, 2)), [1, 2]));
  it('gaat verder naar de volgende groep en slaat over wie op nul staat', () => {
    assert.deepStrictEqual(plat(G.naarBeurt(cs, 0)), { i: 1, om: false });
    assert.deepStrictEqual(plat(G.naarBeurt(cs, 1)), { i: 4, om: false }, 'w is verslagen en kreeg toch een beurt');
  });
  it('wisselt van ronde na de laatste, en telt terug als je teruggaat', () => {
    assert.deepStrictEqual(plat(G.naarBeurt(cs, 4)), { i: 0, om: true });
    assert.deepStrictEqual(plat(G.naarBeurt(cs, 0, -1)), { i: 4, om: true });
    assert.deepStrictEqual(plat(G.naarBeurt(cs, 4, -1)), { i: 1, om: false });
  });
  it('houdt een speler op nul in de volgorde: die gooit death saves', () => assert.strictEqual(G.naarBeurt([p('An', 9), p('Bo', 5, { hp: 0 })], 0).i, 1));
  it('telt een verslagen groep niet mee in hoelang je nog wacht', () => {
    const g = { active: true, round: 1, currentTurn: 1, combatants: cs.map(c => ({ ...c, entityId: c.id })) };
    assert.strictEqual(G.beurtStand(g, 'Bo').nog, 1);
  });
  it('loopt niet vast als iedereen op nul staat', () => assert.strictEqual(G.naarBeurt([m('a', 3, 0), m('b', 2, 0)], 0).i, 0));
});

describe('Het gevechtsscherm', () => {
  const o = { src: (id) => `/t/${id}`, staat: () => 'gewond', titel: (l) => l.join(' & ') };
  const combat = { round: 3, currentTurn: 0, combatants: [p('An', 20), m('Goblin <b>', 15), { id: 'v', name: 'Vaag', type: 'monster', initiative: 5, hpPct: 90 }] };
  it('noemt een vage deelnemer niet verslagen', () => {
    assert.strictEqual(G.isUit({ hpPct: 90 }), false); assert.strictEqual(G.isUit({ hpPct: 0 }), true); assert.strictEqual(G.isUit({ hp: 0, hpPct: 50 }), true);
    assert.doesNotMatch(G.rij(combat, o), /is-uit/);
  });
  it('zegt wie nu aan zet is en wie daarna', () => {
    assert.match(G.voet(combat, o.titel), /<i>Nu<\/i> <b>An<\/b>[\s\S]*<i>Daarna<\/i> Goblin &lt;b&gt;/);
    assert.match(G.tafel(combat, o), /Ronde <b>3<\/b>[\s\S]*id="combat-canvas"/);
  });
  it('geeft alleen de DM knoppen', () => {
    assert.match(G.rij(combat, { ...o, kies: true }), /<button[^>]*combatSelectCombatant\('An'\)/); assert.doesNotMatch(G.tafel(combat, o), /<button|onclick/);
  });
  it('toont na de beslissing wat erna komt', () => {
    assert.match(G.voet({ ...combat, winner: 'players' }, o.titel), /Buit verdelen/); assert.doesNotMatch(G.voet({ ...combat, winner: 'monsters' }, o.titel), /Buit verdelen|Volgende beurt/);
  });
});

describe('De kaarten uit de kist', () => {
  const An = { id: 'a', naam: 'An Ton', thumb: 'a' }, Bo = { id: 'b', naam: 'Bo Dem', thumb: 'b' };
  const it0 = (x) => ({ id: 'i1', naam: 'Zwaard', rariteit: 'Very Rare', status: 'open', claimers: [], ...x });
  it('zegt wie iets wil', () => {
    assert.match(B.wie(it0()), /Nog niemand/); assert.match(B.wie(it0({ claimers: [An] })), /An wil dit/);
    assert.match(B.wie(it0({ claimers: [An] }), 'a'), /Jij wilt dit/); assert.match(B.wie(it0({ claimers: [An, Bo] })), /2 willen dit/);
  });
  it('laat de worpen zien, en noemt het lot alleen bij een gelijke hoogste worp', () => {
    const x = it0({ status: 'toegewezen', claimers: [An, Bo], winnaar: An, worpen: { a: 17, b: 4 } });
    assert.match(B.wie(x), /data-worp="17"[\s\S]*data-worp="4"[\s\S]*Voor An/); assert.doesNotMatch(B.wie(x), /lot/);
    assert.match(B.wie({ ...x, worpen: { a: 17, b: 17 } }), /Gelijk! Het lot kiest An/); assert.match(B.wie(x, 'a'), /Voor jou!/);
  });
  it('geeft alleen een speler een knop om te kiezen', () => {
    assert.match(B.kaart(it0(), 0, { kiezen: true }), /Dit wil ik/); assert.doesNotMatch(B.kaart(it0(), 0), /<button/);
    assert.match(B.kaart(it0({ ikClaim: true }), 0, { kiezen: true }), /aria-pressed="true"[^>]*>Toch niet/);
  });
  it('kent de rarities in twee talen', () => assert.deepStrictEqual(['Very Rare', 'Zeer zeldzaam', 'Uncommon', 'Legendary', ''].map(B.zeldzaam), ['very-rare', 'very-rare', 'uncommon', 'legendary', '']));
  it('tekent ook een vondst met een Nederlandse naam', () => {
    const vorm = (n) => (/sword|flask|cloak/i.test(n) ? 'iets' : 'raderwerk');
    assert.match(B.tekenAls('Vlammend zwaard', vorm), /^longsword/); assert.match(B.tekenAls('Potion of Healing', vorm), /^flask/); assert.strictEqual(B.tekenAls('Vreemd ding', vorm), '');
    assert.strictEqual(B.tekenAls('Flame Sword', vorm), 'Flame Sword');
  });
  it('verklapt in de Boedel niet wat er in een dichte kist zit', () => {
    const d = { actief: true, deelnemers: ['a'], items: [], goud: { fl: 5 } };
    assert.match(B.paneelHtml({ ...d, open: true }, 'a'), /5 Gold/); assert.doesNotMatch(B.paneelHtml({ ...d, open: false }, 'a'), /Gold/); assert.strictEqual(B.paneelHtml(d, 'z'), '');
  });
  it('laat de DM pas verdelen als de kist er staat', () => {
    const d = { items: [it0()], wie: [An, Bo], goud: { fl: 1 } }, o = { deel: 'Ieder 1', bedrag: '1', uitleg: '' };
    assert.match(B.dmHtml(d, o), /lootReveal/); assert.doesNotMatch(B.dmHtml(d, o), /lootVerdeeld/);
    assert.match(B.dmHtml({ ...d, actief: true }, o), /lootVerdeeld/);
    assert.match(B.dmHtml({ ...d, verdeeld: true, items: [it0({ status: 'overgeslagen' })] }, o), /Toch geven aan[\s\S]*Geef aan An Ton/);
  });
});

describe('De getekende kist', () => {
  const K = {}; vm.runInNewContext(`${kaal('kist.js')}; Object.assign(uit, { stand, besteVan, KLEUR, FILM, teken, draai, naarOns });`, { uit: K, performance: { now: () => 0 }, window: {} });
  it('blijft dicht tot de sleutel om is, en staat open als de kaarten komen', () => {
    assert.strictEqual(K.stand(-1, false).hoek, 0); assert.strictEqual(K.stand(.9, false).hoek, 0); assert.ok(K.stand(K.FILM.kist.klaar, false).hoek > 1.8);
    assert.strictEqual(K.stand(K.FILM.kist.klaar, false).slot, 1);
  });
  it('laat een mimic happen, en houdt hem daarna wakker', () => {
    const open = (t) => K.stand(t, true).hoek; assert.ok(open(2.2) > .6); assert.ok(open(2.5) < .1, 'hij hapt niet'); assert.ok(open(5.2) < .1); assert.ok(open(20) > .6);
    assert.deepStrictEqual(plat(K.stand(-1, true)), plat(K.stand(-1, false)), 'aan een dichte kist zie je al dat het een mimic is');
  });
  it('geeft een volle kist op een telefoon zijn twee brede kolommen', () => {
    // Deze maten zijn een deel van een groot scherm; op een telefoon bleef er een reepje van over.
    const css = lees('public', 'css', 'theme.css'), regels = css.split('\n').filter(r => /is-(heel)?veel \.bu-kaart \{ width/.test(r));
    assert.ok(regels.length); for (const r of regels) assert.match(r, /^@media \(min-width: 761px\)/);
  });
  it('kleurt het licht naar het zeldzaamste voorwerp', () => {
    assert.strictEqual(K.besteVan(['rare', '', 'legendary', 'common']), 'legendary'); assert.strictEqual(K.besteVan([]), '');
    for (const r of ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary']) assert.strictEqual(K.KLEUR[B.zeldzaam(r)].length, 3, r);
  });
  it('tekent elk moment zonder een getal dat niet klopt', () => {
    const fout = []; let n = 0; const grens = { addColorStop: (p, k) => { if (/NaN/.test(k)) fout.push(k); } };
    const c = new Proxy({}, { get: (o, k) => (k in o ? o[k] : /Gradient/.test(k) ? () => grens : (...a) => { n++; if (a.some(x => typeof x === 'number' && !Number.isFinite(x))) fout.push(k); }), set: (o, k, v) => { if (/NaN/.test(String(v))) fout.push(k); o[k] = v; return true; } });
    for (const mimic of [false, true]) for (let t = -1; t < 7; t += .13) K.teken(c, 300, 300, { ...K.stand(t, mimic), t: Math.max(0, t), mimic, munten: t > 2 });
    assert.ok(n > 5000); assert.deepStrictEqual([...new Set(fout)], []);
  });
});

describe('Klein maar leesbaar', () => {
  it('zegt "zijn" als er meer tegelijk aan de beurt komen', () => {
    const s = lees('public', 'js', 'combat-canvas.js'), f = vm.runInNewContext(s.match(/const _isAanDeBeurt = .*/)[0] + ';_isAanDeBeurt');
    assert.strictEqual(f(['Orla']), 'is aan de beurt'); assert.strictEqual(f(['Rat 1', 'Rat 2']), 'zijn aan de beurt');
    assert.strictEqual((s.match(/_isAanDeBeurt\(names\)/g) || []).length, 2); assert.doesNotMatch(s, /'[^'\n]*is aan de beurt'/);
  });
  it('laat het gif van de tong op de grond vallen, en alleen als de bek openstaat', () => {
    const X = {}; vm.runInNewContext(`${kaal('kist.js')}; Object.assign(uit, { gifdruppels, stand });`, { uit: X, performance: { now: () => 0 }, window: {} });
    const teller = () => { let n = 0; return { c: new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'bezierCurveTo' ? () => { n++; } : () => {}), set: (o, k, v) => { o[k] = v; return true; } }), n: () => n }; };
    const tel = (g) => { const x = teller(); X.gifdruppels(x.c, g, g); return x.n(); };
    assert.strictEqual(tel(1.4), 0, 'er drupt al iets voordat de tong er is'); let vol = 0; for (let g = 3; g < 5; g += .05) vol += tel(g) ? 1 : 0; assert.ok(vol > 15, 'er drupt bijna niets');
    assert.strictEqual(X.stand(1.6, false).gif, undefined, 'uit een gewone kist komt geen gif');
  });
  it('geeft het woord "tegen" een vrije plek in de streep', () => {
    const css = lees('public', 'css', 'theme.css'), streep = css.slice(css.indexOf('.gr-op-vs-slash {'), css.indexOf('@keyframes gr-slash'));
    assert.doesNotMatch(streep.slice(0, streep.indexOf('}')), /background/); assert.match(streep, /::before[^}]*height: 33%/);
  });
  it('tekent een conditie op een donkere penning, in een lichtere kleur dan het icoon', () => {
    const s = lees('public', 'js', 'combat-canvas.js'), f = s.slice(s.indexOf('function _drawCondIcon('), s.indexOf('_drawCondLabel(ctx, condId, dx, dy, dSize);', s.indexOf('function _drawCondIcon(')));
    assert.match(f, /arc\(/); assert.match(f, /_spriteIcon\(m\[0\], kleur\)/);
    const licht = vm.runInNewContext(s.match(/const _licht = .*/)[0] + ';_licht'); assert.strictEqual(licht('#000000'), '#6b6b6b');
  });
  it('laat een spatie in een titel zonder waas', () => {
    const s = lees('public', 'js', 'gevecht-regie.js'), f = s.slice(s.indexOf('function _letters('), s.indexOf('\n}', s.indexOf('function _letters(')));
    const uit = vm.runInNewContext(`const esc = x => x; ${f}\n}; _letters('A b')`); assert.strictEqual((uit.match(/gr-letter/g) || []).length, 2);
  });
});

describe('De bedrading', () => {
  const css = lees('public', 'css', 'theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
  it('heeft voor elke klasse opmaak', () => {
    for (const f of ['gevecht-scherm.js', 'buit.js']) {
      const klassen = new Set([...lees('public', 'js', f).matchAll(/class(?:Name)?="([^"]*)"/g)].flatMap(x => x[1].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)).filter(k => /^(vt|bu|bv)-[a-z-]*[a-z]$/.test(k)));
      assert.ok(klassen.size > 15); assert.deepStrictEqual([...klassen].filter(k => !new RegExp(`\\.${k}(?![\\w-])`).test(css)), [], f);
    }
  });
  it('legt niets over de kist heen: een tik komt altijd aan', () => {
    const s = lees('public', 'js', 'buit.js'), vak = /<div class="bu-kistvak">(.*?)<\/div>/.exec(s)[1];
    assert.match(vak, /^<canvas[^>]*><\/canvas><button[^>]*class="bu-kist"[^>]*>.*<\/button>$/);
  });
  it('zet na een mimic gewoon een nieuwe kist neer', () => {
    const s = lees('public', 'js', 'buit.js'), i = s.indexOf('export function tafel('); assert.match(s.slice(i, s.indexOf('\n}', i)), /S\.d\.mimic \|\| \(S\.d\.afgerond && !d\.afgerond\)/);
  });
  it('ruimt de kist op als de DM het tafelscherm leegmaakt', () => {
    const s = lees('public', 'js', 'socket-client.js'), i = s.indexOf("'display:idle'"); assert.match(s.slice(i, s.indexOf('});', i)), /_lootCinematicSluit/);
  });
  it('houdt op wat gewoon van naam wisselde: elke knop van het paneel bestaat in dm-panel', () => {
    const dm = lees('public', 'js', 'dm-panel.js');
    const namen = new Set([...(lees('public', 'js', 'gevecht-scherm.js') + lees('public', 'js', 'buit.js')).matchAll(/(?:window\.dmPanel|\$\{P\})\.(\w+)\(/g)].map(x => x[1]));
    assert.ok(namen.size > 12); const uit = dm.slice(dm.indexOf('window.dmPanel = '));
    assert.deepStrictEqual([...namen].filter(n => !new RegExp(`\\b${n}\\b`).test(uit)), []);
  });
});
