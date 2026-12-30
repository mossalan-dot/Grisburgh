// **Wat er beweegt op de gewone schermen (`public/js/leven.js`).**
//
// De kern is `verloop()`: het spelersblad wordt bij elke wijziging opnieuw
// opgebouwd, bij je eigen klik zelfs twee keer, dus een beweging moet buiten de
// DOM onthouden worden. Wat hier stil fout kan gaan:
//  1. openen telt als een verandering — dan zweeft er "+38" als je je blad opent;
//  2. de tweede hertekening kapt de beweging af — zo had de HP-balk een
//     overgang die nooit speelde;
//  3. de mist opent kamers die allang open waren, of juist nooit;
//  4. een haakje verdwijnt bij een verbouwing: alles heet `window._leven?.`, dus
//     dan gebeurt er niets, zonder foutmelding.
const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
let L;
before(async () => {
  L = await import('data:text/javascript;base64,' + Buffer.from(lees('js', 'leven.js')).toString('base64'));
});

describe('Een beweging overleeft een hertekening', () => {
  it('doet niets bij de eerste keer en bij een ongewijzigde waarde', () => {
    assert.strictEqual(L.verloop('a', 30, 900, 0), null);
    assert.strictEqual(L.verloop('a', 30, 900, 50), null);
  });
  it('pakt de tweede hertekening op waar hij was', () => {
    L.verloop('b', 30, 900, 0);
    assert.deepStrictEqual(L.verloop('b', 23, 900, 1000), { van: 30, t: 0 });
    assert.deepStrictEqual(L.verloop('b', 23, 900, 1200), { van: 30, t: 200 });
    assert.strictEqual(L.verloop('b', 23, 900, 1900), null, 'na afloop is het klaar');
  });
  it('laat een zelf ingetikt bedrag met rust', () => {
    L.verloop('c', 1, 900, 0);
    L.stilZetten('c', 120);
    assert.strictEqual(L.verloop('c', 120, 900, 10), null);
  });
  it('houdt de gedeelde en de eigen beurs uit elkaar', () => {
    assert.notStrictEqual(L.muntSleutel('x', true, 'fl'), L.muntSleutel('x', false, 'fl'));
    assert.notStrictEqual(L.muntSleutel('x', false, 'fl'), L.muntSleutel('y', false, 'fl'));
  });
});

describe('De mist trekt alleen op waar net iets openging', () => {
  it('laat bij het openen van de kaart alles staan', () => {
    assert.strictEqual(L.mistNieuw('k1', 'g', new Set(['a', 'b']), 0).size, 0);
  });
  it('opent de nieuwe kamer, en gaat door bij een hertekening', () => {
    L.mistNieuw('k2', 'g', new Set(['a']), 0);
    assert.deepStrictEqual([...L.mistNieuw('k2', 'g', new Set(['a', 'b']), 100)], [['b', 0]]);
    assert.deepStrictEqual([...L.mistNieuw('k2', 'g', new Set(['a', 'b']), 600)], [['b', 500]]);
    assert.strictEqual(L.mistNieuw('k2', 'g', new Set(['a', 'b']), 9000).size, 0);
  });
  it('doet het opnieuw na verbergen, en per party', () => {
    L.mistNieuw('k3', 'g', new Set(['a']), 0);
    L.mistNieuw('k3', 'g', new Set(), 100);
    assert.ok(L.mistNieuw('k3', 'g', new Set(['a']), 200).has('a'));
    assert.strictEqual(L.mistNieuw('k3', 'h', new Set(['a']), 300).size, 0, 'een andere party ziet geen onthulling');
  });
});

describe('De haakjes zitten er nog', () => {
  const app = lees('js', 'app.js'), dng = lees('js', 'render-dungeon.js'),
        soc = lees('js', 'socket-client.js'), css = lees('css', 'theme.css');
  const functie = (src, kop) => { const i = src.indexOf(kop); assert.ok(i >= 0, kop); return src.slice(i, src.indexOf('\n}', i)); };

  it('elk scherm roept zijn eigen beweging aan', () => {
    assert.match(functie(app, 'function switchSection('), /_leven\?\.lucht\(section\)/);
    assert.match(functie(app, 'async function renderMijnKarakter('), /_leven\?\.blad\(el,/);
    assert.match(functie(app, 'function _sbRenderSlots('), /_leven\?\.slots\(zone,/);
    assert.match(functie(app, 'window._beursPil ='), /_leven\?\.beurzen\(\)/);
    assert.match(functie(dng, 'function _renderSvg('), /mistNieuw[\s\S]*mistMasker[\s\S]*mistLoop/);
    const i = soc.indexOf("socket.on('dungeon:revealed'");
    assert.match(soc.slice(i, i + 200), /mistMelding\(data\)/);
  });
  it('elke dienst heeft lucht, behalve het lichte perkament van Facties', () => {
    const g = app.slice(app.indexOf('window.DIENST_GROEPEN = ['), app.indexOf('window.DIENST_VOLGORDE ='));
    const diensten = [...g.matchAll(/keys:\s*\[([^\]]*)\]/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]));
    assert.ok(diensten.length >= 8, diensten.join());
    assert.deepStrictEqual(diensten.filter(d => !L.DIENST_LUCHT[d]), ['facties']);
  });
  it('de lucht van een dienst is een bestaande sfeer', () => {
    for (const [dienst, sfeer] of Object.entries(L.DIENST_LUCHT)) {
      assert.ok(app.includes(`{ id: '${sfeer}',`), `${dienst}: sfeer ${sfeer} staat niet in _SFEREN`);
      assert.ok(css.includes(`.sfeer--${sfeer} `), `${dienst}: sfeer ${sfeer} heeft geen kleuren`);
    }
  });
  it('een beurs die de DM bijstelt, meldt zich bij de speler', () => {
    const api = fs.readFileSync(path.join(__dirname, '..', 'routes', 'api.js'), 'utf8');
    const i = api.indexOf("router.patch('/player-currency/:characterId'");
    assert.match(api.slice(i, api.indexOf('\n});', i)), /emit\('player:currency-updated'/);
  });
  it('elke HP-ring zegt van wie hij is, anders beweegt hij niet mee', () => {
    // De kop staat in app.js; iedereen op Groep komt uit één functie in bladtabs.js.
    const bron = { app, tabs: fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'bladtabs.js'), 'utf8') };
    for (const [naam, s] of Object.entries(bron)) {
      const ringen = s.match(/class="party-hp-ring-fill[^>]*/g) || [];
      assert.ok(ringen.length >= 1, naam);
      for (const r of ringen) assert.match(r, /data-ring=.*data-pct=/, naam);
    }
  });
  it('de herberg laat zijn eigen plaat zien', () => {
    const vlak = css.indexOf('\n.herberg-scene:not([style]) {');
    const vrij = css.indexOf('body.herberg-actief .herberg-scene:not([style]) { background: none; }');
    assert.ok(vlak > 0 && vrij > vlak, 'de uitzondering hoort na de effen ondergrond te staan');
  });
  it('de kaartentree is begrensd, ook in de stand voor minder beweging', () => {
    const regels = [...css.matchAll(/\.section-cards-enter \.entity-card(\S*) \{ animation:/g)].map(m => m[1]);
    assert.deepStrictEqual(regels, [':nth-child(-n+60)', ':nth-child(-n+60)']);
  });
});

// **Snel klikken verliest geen schade.** Zes klikken van 40 af gaven 36 tot 38:
// elke klik las het veld uit, en een hertekening zette daar tussendoor een oud
// getal in. Hier draait de echte functie, met een veld dat na elke klik door
// zo'n hertekening wordt teruggezet.
describe('Snel op min en plus klikken', () => {
  it('telt elke klik, ook als het veld tussendoor terugspringt', async () => {
    const app = lees('js', 'app.js');
    const i = app.indexOf('const _hpKlik = new Map()');
    const code = app.slice(i, app.indexOf('async function renderMijnKarakter(', i));
    const veld = { value: '40' }, verstuurd = [];
    let hertekend = 0;
    const { _hpVerzet } = new Function('document', `let _hpStempel = 0; ${code}; return { _hpVerzet };`)(
      { getElementById: () => veld, querySelectorAll: () => [] });
    const klik = () => _hpVerzet({ sleutel: 'pc:current', veldId: 'x', delta: -1, max: 44,
      stuur: async (n) => { await new Promise(r => setTimeout(r, 5)); verstuurd.push(n); },
      klaar: async () => { hertekend++; } });
    const alles = [];
    for (let n = 0; n < 6; n++) { alles.push(klik()); veld.value = '40'; }
    await Promise.all(alles);
    assert.deepStrictEqual(verstuurd, [39, 38, 37, 36, 35, 34], 'op volgorde, en niets kwijt');
    assert.strictEqual(hertekend, 1, 'alleen na de laatste klik');
  });
  it('laat de server los vóór de hertekening, en laat een oudere hertekening opnieuw kijken', () => {
    // Bleef de stand staan tot de hertekening klaar was, dan telde een klik
    // daarna verder op je oude getal en was de genezing van de DM weg.
    const app = lees('js', 'app.js');
    const f = app.slice(app.indexOf('async function _hpVerzet('));
    assert.ok(f.indexOf('_hpKlik.delete(sleutel)') < f.indexOf('await klaar()'));
    assert.ok(f.indexOf('_hpStempel++') < f.indexOf('await klaar()'));
    const r = app.slice(app.indexOf('async function renderMijnKarakter('));
    assert.ok(r.indexOf('let stempel = _hpStempel') < r.indexOf('[hpData, entity, combat'));
    assert.ok(r.indexOf('while (stempel !== _hpStempel)') > r.indexOf('[hpData, entity, combat'));
  });
});

describe('Tweede ronde: kaart, kaartjes, brieven, gewond', () => {
  const app = lees('js', 'app.js'), kaart = lees('js', 'render-kaart.js'), soc = lees('js', 'socket-client.js'), css = lees('css', 'theme.css');
  const blok = (src, kop, eind = '\n}') => { const i = src.indexOf(kop); assert.ok(i >= 0, kop); return src.slice(i, src.indexOf(eind, i)); };
  const kast = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

  it('een speld valt alleen als hij er sinds je vorige blik bij kwam', () => {
    const k = kast();
    assert.strictEqual(L.speldenNieuw('a', ['x', 'y'], 0, k).size, 0, 'de eerste keer is alles nieuw, dus niets');
    assert.deepStrictEqual([...L.speldenNieuw('a', ['x', 'y', 'z'], 5000, k)], [['z', 0]]);
    assert.deepStrictEqual([...L.speldenNieuw('a', ['x', 'y', 'z'], 5300, k)], [['z', 300]], 'een hertekening gaat verder');
    assert.strictEqual(L.speldenNieuw('a', ['x', 'y', 'z'], 9000, k).size, 0);
    assert.strictEqual(L.speldenNieuw('b', ['x', 'q'], 9000, k).size, 0, 'een andere kaart of speler telt apart');
  });
  it('een kaart zonder spelden telt als gezien', () => {
    const k = kast();
    L.speldenNieuw('leeg', [], 0, k);
    assert.ok(L.speldenNieuw('leeg', ['x'], 100, k).has('x'));
  });
  it('werkt ook als de browser niets mag onthouden', () => {
    const dicht = { getItem() { throw new Error('nee'); }, setItem() { throw new Error('nee'); } };
    assert.strictEqual(L.speldenNieuw('p', ['x'], 0, dicht).size, 0);
  });

  it('een kaartje kantelt naar je muis toe, en nooit verder dan de grens', () => {
    const m = L.kantel(0.5, 0.5);
    assert.ok(Math.abs(m.rx) < 1e-9 && Math.abs(m.ry) < 1e-9);
    assert.ok(L.kantel(1, 0.5).ry > 0 && L.kantel(0, 0.5).ry < 0);
    assert.ok(L.kantel(0.5, 0).rx > 0 && L.kantel(0.5, 1).rx < 0);
    assert.deepStrictEqual(L.kantel(9, -9), { ry: 11, rx: 11, lx: 100, ly: 0 });
  });

  it('op een telefoon verschuift de folie met de plek op het scherm', () => {
    const [boven, midden, onder] = [0, 400, 800].map(y => L.foliePlek(y, 800));
    assert.ok(boven.ly < midden.ly && midden.ly < onder.ly && boven.lx > onder.lx);
    assert.deepStrictEqual(L.foliePlek(-500, 800), boven);
    const src = lees('js', 'leven.js');
    assert.match(src, /addEventListener\('scroll'[\s\S]{0,200}capture: true/, 'zonder capture hoor je een schuivende sectie niet');
    assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /view-timeline|folie-scroll/);
  });

  // `renderKaart()` zonder container tekent een tweede kaart in #section-kaart,
  // met dezelfde id's: de onthulde speld verscheen op de onzichtbare.
  it('geen socketmelding tekent de kaart buiten de ene ingang om', () => {
    assert.doesNotMatch(soc, /renderKaart\(/);
    for (const e of ['map:updated', 'map:pinRevealed', 'pin:pending', 'pin:approved', 'pin:rejected']) {
      assert.match(blok(soc, `socket.on('${e}'`, '\n  });'), /_kaartVerversen\?\.\(\)/, e);
    }
  });
  it('spelden verversen haalt ook de locaties op', () => {
    assert.match(blok(kaart, 'export async function verversPins('), /_haalPlekken\(\).*_renderPins\(\)/); assert.match(blok(kaart, 'async function _haalPlekken('), /listEntities\('locaties'\)/);
  });
  it('de haakjes van de tweede ronde zitten er', () => {
    assert.match(blok(kaart, 'function _renderPins('), /_leven\?\.spelden\(laag,/);
    assert.match(blok(kaart, 'function _opbouw('), /kaart-wolken/);
    assert.match(blok(app, 'window._briefToggle = ', '\n  };'), /_leven\?\.brief\(card\)/);
    assert.match(app, /class="player-dashboard\$\{hpNum !== null && maxNum \? ` gewond--/, 'zonder HP ben je niet gewond');
    for (const k of ['gewond--hp-critical', 'gewond--hp-down', 'map-pin--valt', 'tegel--kantelt', 'brief-was', 'dienst-lucht--in']) assert.ok(css.includes('.' + k), k);
  });
});
