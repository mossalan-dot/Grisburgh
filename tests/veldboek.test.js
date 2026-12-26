// Het veldboek van de Druid: welk spoor bij welk dier hoort, hoe de inkt loopt,
// en of alles wat het boek tekent ook opmaak heeft. Wat er mág (hoeveel
// gedaantes, welke CR) staat bij de server, in klassekracht.test.js.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/export /g, '');
const boek = lees('public', 'js', 'veldboek.js'), kracht = lees('public', 'js', 'klassekracht.js');
const css = lees('public', 'css', 'theme.css').replace(/\/\*[\s\S]*?\*\//g, '');

const c = {};
vm.runInNewContext(`${kaal('sigil.js')}\n{ ${kaal('sporen.js')}; this.S = { AFDRUK, soortVan, spoor, afdruk, reeks }; }`, c);
const { AFDRUK, soortVan, spoor, afdruk, reeks } = c.S;
const beesten = JSON.parse(lees('bronnen', 'srd-monsters.json')).filter(m => /beast/i.test(m.statblock?.type || ''));

describe('Sporen', () => {
  it('kent van elk beest uit de SRD het spoor aan zijn naam, zonder te raden', () => {
    assert.ok(beesten.length > 80);
    // Met een Speed die nergens op slaat valt een geraden soort meteen op.
    for (const m of beesten) assert.strictEqual(soortVan(m.name, 'swim 90 ft.'), soortVan(m.name, 'fly 90 ft.'), m.name);
  });
  it('trapt niet in namen die op een ander dier lijken', () => {
    const p = { 'Giant Wolf Spider': 'spin', 'Giant Seahorse': 'vin', 'Riding Horse': 'hoef', Rat: 'klein', 'Dire Wolf': 'hond', Cat: 'kat', 'Swarm of Bats': 'klein', Crocodile: 'hagedis', Wolf: 'hond', Boar: 'gespleten', Bear: 'beer', Beer: 'beer', Paard: 'hoef', Zeepaard: 'vin', Hert: 'gespleten' };
    for (const [n, s] of Object.entries(p)) assert.strictEqual(soortVan(n), s, n);
  });
  it('laat een onbekend beest over aan zijn Speed', () => {
    assert.strictEqual(soortVan('Moerasgluiper', '5 ft., swim 40 ft.'), 'vin');
    assert.strictEqual(soortVan('Moerasgluiper', '10 ft., fly 60 ft.'), 'vogel');
    assert.strictEqual(soortVan('Moerasgluiper', '40 ft., swim 40 ft.'), 'hond');
  });
  it('tekent elke afdruk zonder kapotte getallen, en elke soort komt voor', () => {
    const gebruikt = new Set(beesten.map(m => soortVan(m.name)));
    for (const [k, f] of Object.entries(AFDRUK)) { assert.doesNotMatch(f(), /NaN|undefined/, k); assert.ok(gebruikt.has(k), k); }
  });
  it('blijft met elke stap helemaal binnen zijn strook, hoe smal die ook is', () => {
    // De afdrukken passen in 40 bij 40, dus vanuit het midden hooguit 20 (schuin iets meer).
    for (const b of [150, 400, 900]) for (const m of beesten) {
      for (const [, x, y, s] of spoor(m.name, m.statblock.speed, { b, h: 60 }).matchAll(/translate\(([\d.-]+) ([\d.-]+)\) rotate\([^)]*\) scale\(-?([\d.]+)/g)) {
        const r = 19 * Number(s); assert.ok(x - r >= 0 && +x + r <= b && y - r >= 0 && +y + r <= 60, `${m.name} op ${b}: ${x},${y}`);
      }
    }
    assert.match(spoor('Wolf', ''), /preserveAspectRatio="xMidYMid meet"/, 'afsnijden mag niet');
  });
  it('loopt links en rechts om en om, telkens hetzelfde voor hetzelfde dier', () => {
    assert.strictEqual(spoor('Wolf', ''), spoor('Wolf', '')); assert.notStrictEqual(spoor('Wolf', ''), spoor('Dire Wolf', ''));
    const kant = [...spoor('Wolf', '').matchAll(/scale\((-?)/g)].map(m => m[1]);
    assert.ok(kant.length > 6 && kant.every((k, i) => (k === '-') === (i % 2 === 1)));
    assert.match(spoor('Venomous Snake', ''), /sp-lijn/); assert.doesNotMatch(spoor('Venomous Snake', ''), /sp-stap/);
    assert.ok(spoor('Swarm of Rats', '').split('sp-stap').length > spoor('Rat', '').split('sp-stap').length * 2, 'een zwerm loopt met velen');
    assert.doesNotMatch(beesten.map(m => spoor(m.name, m.statblock.speed) + afdruk(m.name)).join(''), /NaN|undefined/);
  });
});

describe('De inkt', () => {
  const v = {}; const i = boek.indexOf('const VELD ='), j = boek.indexOf('// Teken een beeld zoals');
  vm.runInNewContext(boek.slice(i, j).replace('export ', '') + ';this.f = inktVeld; this.V = VELD;', v);
  it('is overal op tijd, ook op een brede plaat', () => {
    for (const ratio of [1, 2.4]) {
      const veld = v.f(reeks('proef'), ratio); assert.strictEqual(veld.length, v.V ** 2);
      let laag = 9, hoog = -9; for (const t of veld) { if (!(t >= 0 && t <= 1)) assert.fail(`buiten bereik: ${t}`); laag = Math.min(laag, t); hoog = Math.max(hoog, t); }
      assert.deepStrictEqual([laag, hoog], [0, 1]);
    }
  });
  it('begint in het midden, gemeten over twintig vlekken', () => {
    let som = 0; for (let k = 0; k < 20; k++) som += v.f(reeks(`vlek${k}`))[(v.V * .52 | 0) * v.V + (v.V >> 1)];
    assert.ok(som / 20 < .2, `gemiddeld ${som / 20}`);
  });
  it('hangt het eind aan een timer, want een achtergrondtab tekent niet', () => {
    const f = boek.slice(boek.indexOf('export function inkt('), boek.indexOf('const laad ='));
    assert.match(f, /setTimeout\(af, duur/); assert.match(f, /if \(rustig\(\)\) \{ eind\(\); return/);
  });
});

describe('Van het dier of van jou', () => {
  const v = {}; const i = boek.indexOf('export function waarden('), j = boek.indexOf('export const watVanWieHtml');
  vm.runInNewContext("const mod = (n) => { const m = Math.floor((n - 10) / 2); return (m >= 0 ? '+' : '') + m; };" + boek.slice(i, j).replace('export ', '') + ';this.f = waarden;', v);
  const wolf = { ac: '12', speed: '40 ft.' }, sb = { str: 14, dex: 15, con: 12, int: 3 }, ik = { hp: 59, int: '12', wis: '18', cha: '' };
  const bij = (l, w, e = ik, b = wolf) => v.f(b, sb, e, w).find(c => c.l === l);
  it('neemt AC, Speed, STR, DEX en CON van het dier, en houdt HP, INT, WIS en CHA', () => {
    const r = v.f(wolf, sb, ik, { tempHp: 8 });
    assert.strictEqual(r.filter(c => c.van === 'dier').map(c => c.l).join(), 'AC,Speed,STR,DEX,CON');
    assert.strictEqual(r.filter(c => c.van === 'jij').map(c => c.l).join(), 'HP,INT,WIS,CHA');
    assert.strictEqual(bij('INT').v, '12', 'niet de 3 van de Wolf'); assert.strictEqual(bij('HP', { tempHp: 8 }).bij, '+8 temp');
  });
  it('laat een leeg veld leeg, en rekent de AC van Circle of the Moon alleen als die hoger is', () => {
    assert.strictEqual(bij('CHA').v, '–'); assert.strictEqual(bij('HP', {}, {}).v, '–');
    assert.deepStrictEqual([bij('AC', { moon: true }).v, bij('AC', { moon: true }).van], ['17', 'jij']);
    assert.deepStrictEqual([bij('AC', { moon: true }, ik, { ac: '18' }).v, bij('AC', { moon: false }).v], ['18', '12']);
  });
  it('zegt in de strook op het blad hetzelfde als in het boek', () => {
    const f = kracht.slice(kracht.indexOf('function _gedaanteHtml('), kracht.indexOf('function _eigenWaarden('));
    assert.match(f, /veldboek\.watVanWieHtml\(veldboek\.waarden\(g, g, eigen, w\)/); assert.doesNotMatch(f, />jij/);
  });
});

describe('Het veldboek', () => {
  it('geeft elke klasse die het tekent opmaak', () => {
    const klassen = new Set([...boek.matchAll(/(?<![\w-])(?:sb|vb)-[a-z][a-z-]*\b/g)].map(m => m[0]));
    // Wat een id is of een deel van een samengestelde naam heeft geen klasse-opmaak.
    const ids = new Set([...boek.matchAll(/id="([\w-]+)"|\$\('([\w-]+)'\)|op\('([\w-]+)'|\.id = '([\w-]+)'/g)].flatMap(m => m.slice(1)).filter(Boolean));
    const mis = [...klassen].filter(k => !ids.has(k) && !new RegExp(`\\.${k}(?![\\w-])`).test(css));
    assert.ok(klassen.size > 50); assert.deepStrictEqual(mis, []);
  });
  it('laat het mos op het papier meedraaien en dat op de kaft liggen', () => {
    // Twee helften van één pol: knip en verschuiving komen uit dezelfde maten.
    const regel = (k) => css.slice(css.indexOf(`\n${k} {`)).split('}')[0];
    assert.match(regel('.vb-overlay .sb-hoek--prev::after'), /--n-mos-hoek[\s\S]*clip-path: inset\(0 0 var\(--mh-onder\) var\(--mh-uit\)\)/);
    assert.match(regel('.vb-mos--hoek'), /clip-path: polygon\(0 0, var\(--mh-uit\) 0/);
    assert.match(regel('.vb-overlay .sb-page-right'), /--mos: var\(--n-mos-rand/);
    assert.ok(+regel('.vb-mos').match(/z-index: (\d)/)[1] < +regel('.sb-omslag').match(/z-index: (\d)/)[1], 'het draaiende blad gaat over het mos op de kaft heen');
  });
  it('is de enige plek om te kiezen en te veranderen', () => {
    assert.doesNotMatch(kracht, /_vormKiezer|data-kk-beest|name="kk-vorm"/);
    assert.match(kracht, /k\.acties\.filter\(a => !a\.sub && !a\.vormen\)/, 'geen tweede knop naast Veldboek');
  });
  it('koppelt Terug in de strook, die buiten het krachtblok staat', () => {
    const f = kracht.slice(kracht.indexOf('function _gedaanteBlok()'), kracht.indexOf('function _klasseHtml('));
    assert.match(f, /gedaante-einde'\)\?\.addEventListener\('click'[\s\S]*_mensWorden/);
  });
  it('elke opdracht op een knop heeft een antwoord', () => {
    const tabel = boek.slice(boek.indexOf('({ ga: () =>'), boek.indexOf(')[k.dataset.vb]'));
    for (const [, naam] of boek.matchAll(/data-vb="(\w+)"/g)) assert.match(tabel, new RegExp(`\\b${naam}: \\(\\) =>`), naam);
  });
});
