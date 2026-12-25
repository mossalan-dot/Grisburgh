const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const app = lees('js', 'app.js'), css = lees('css', 'theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
const stuk = (a, b) => { const i = app.indexOf(a), j = app.indexOf(b, i + 1); assert.ok(i > 0 && j > i, a); return app.slice(i, j); };

const c = {}; vm.runInNewContext(lees('js', 'sigil.js').replace(/export /g, '') + '\nthis.S = { sigil, ster, componenten, reeks };', c);
const { sigil, ster, componenten } = c.S;
const tel = (s, re) => (s.match(re) || []).length;

describe('De zegelcirkel van een spreuk', () => {
  const bal = { index: 'fireball', name: 'Fireball', level: 3, components: 'V, S, M (a ball of bat guano)' };
  it('dezelfde spreuk geeft altijd dezelfde cirkel, een andere niet', () => {
    assert.strictEqual(sigil(bal), sigil({ ...bal }));
    assert.notStrictEqual(sigil(bal), sigil({ ...bal, index: 'andere' }));
  });
  it('level + 3 punten, met een cantrip als driehoek', () => {
    for (const level of [0, 1, 5, 9]) {
      const knoop = sigil({ ...bal, level }).match(/<g class="sg-knoop">(.*?)<\/g>/)[1];
      assert.strictEqual(tel(knoop, /<circle/g), level + 3);
    }
  });
  it('elke ster raakt elk punt precies één keer', () => {
    for (let n = 3; n <= 12; n++) for (let s = 1; s <= Math.max(1, Math.floor((n - 1) / 2)); s++) {
      const p = [...ster(n, s, 50)].flatMap(l => [...l].map(String));
      assert.deepStrictEqual([p.length, new Set(p).size], [n, n], `${n}/${s}`);
    }
    assert.strictEqual(ster(6, 2, 50).length, 2, 'een hexagram is twee driehoeken');
  });
  it('alleen de componenten die de spreuk vraagt, en niet de letters uit het materiaal', () => {
    assert.deepStrictEqual([...componenten('V (a scroll marked S)')], ['V']);
    assert.deepStrictEqual([...componenten(['V', 'M'])], ['V', 'M']);
    assert.deepStrictEqual([...componenten(null)], []);
    assert.strictEqual(tel(sigil(bal), /sg-penning/g), 3);
  });
  it('Concentration en Ritual zijn te zien, en anders niet', () => {
    assert.doesNotMatch(sigil(bal), /sg-draait|sg-stip/);
    assert.match(sigil({ ...bal, concentration: true }), /sg-draait/);
    assert.match(sigil({ ...bal, ritual: true }), /sg-stip/);
  });
  it('verwijst niet naar een id, en laat geen html uit een naam door', () => {
    const s = sigil({ index: 'x', name: '<img>', level: 1 });
    assert.doesNotMatch(s, /\bid=|href=|><<\/text>/); assert.match(s, /&lt;<\/text>/);
  });
});

describe('Het spreukenboek: opbouw en opmaak passen op elkaar', () => {
  const overlay = stuk('function _ensureSpellbookOverlay()', 'document.body.appendChild(el);');
  it('elk id waar de render naar schrijft staat in het boek', () => {
    const render = stuk('function _sbRender() {', '// BOEDELINVENTARIS');
    const ids = [...render.matchAll(/(?:\bel|getElementById)\('(sb-[\w-]+)'\)/g)].map(m => m[1]).filter(x => x !== 'sb-toc-search');
    assert.ok(ids.length > 10);
    for (const id of new Set(ids)) assert.ok(overlay.includes(`id="${id}"`), `#${id} bestaat niet`);
  });
  it('elke klasse in de overlay heeft een regel in de stylesheet', () => {
    const k = [...overlay.matchAll(/class="([^"$]+)"/g)].flatMap(m => m[1].split(' ')).filter(x => x.startsWith('sb-'));
    assert.ok(k.length > 20);
    for (const x of new Set(k)) assert.match(css, new RegExp(`\\.${x}(?![\\w-])`), `.${x} heeft geen opmaak`);
  });
  it('de inkt van elke school is leesbaar, ook op het geelste papier', () => {
    const lum = (h) => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const inkt = [...stuk('const _SB_SCHOOLS = {', 'const _sbSchoolCfg').matchAll(/inkt: '(#\w{6})'/g)].map(m => m[1]);
    assert.strictEqual(inkt.length, 9);
    for (const i of inkt) assert.ok((lum('#dbc59d') + .05) / (lum(i) + .05) >= 4.5, i);
  });
  it('de verf staat op de bladzijden en niet op het boek: een kopie houdt zijn kleur', () => {
    const r = stuk('function _sbRender() {', '// ── De incantatie');
    assert.match(r, /for \(const blad of \[el\('sb-page-left'\), el\('sb-page-right'\)\]\)[\s\S]*setProperty\('--inkt'/);
  });
  it('casten laat de cirkel gloeien, loslaten niet, en pas als het materiaal er is', () => {
    const t = stuk('window._sbToggleSlot = async', 'function _sbSigilCast');
    assert.ok(t.indexOf('_sbMateriaalBijCast') < t.indexOf('if (cast) _sbSigilCast()'));
  });
  it('een slot is een bolletje: vol is vrij, leeg is verbruikt, en de overgang heeft opmaak', () => {
    assert.match(css, /\.sb-slot-dot\.used::after \{ transform: scale\(0\)/);
    const slots = lees('js', 'leven.js').match(/function slots\([\s\S]*?\n\}/)[0];
    const k = [...slots.matchAll(/'(sb-slot-dot--\w+)'/g)].map(m => m[1]);
    assert.strictEqual(k.length, 2);
    for (const x of k) assert.match(css, new RegExp(`\\.${x}::after \\{ animation: (slot-\\w+)`), x);
    for (const m of css.matchAll(/animation: (slot-\w+)/g)) assert.ok(css.includes(`@keyframes ${m[1]} `), m[1]);
  });
  it('het lint: elk verloop bestaat, en het eind onder het boek hangt buiten het boek', () => {
    const lint = stuk('const _sbLintSvg = `', 'function _ensureSpellbookOverlay'), boek = stuk('function _ensureSpellbookOverlay', '_sbVanTab = null');
    for (const [, id] of (lint + boek).matchAll(/url\(#([\w-]+)\)/g)) assert.ok(lint.includes(`id="${id}"`), id);
    assert.ok(boek.indexOf('class="sb-lint-staart"') > boek.indexOf('id="sb-toc-list"'));
    assert.match(boek.slice(boek.indexOf('id="sb-toc-list"'), boek.indexOf('class="sb-lint-staart"')), /<\/div>\s*<\/div>\s*<\/div>/);
    assert.match(stuk('function _sbRenderRibbon', 'function _sbRenderSnede'), /toggle\('sb-bak--lint', pinned\)/);
  });
  it('een spreuk zonder plaat toont zijn cirkel en niet het merkteken voor een ontbrekend beeld', () => {
    assert.match(app.match(/<img class="sb-left-img"[^>]*>/)[0], /data-geen-beeld=/);
    assert.match(stuk("document.addEventListener('error'", '}, true);'), /dataset\.geenBeeld\) return/);
  });
  it('sluiten geeft de pagina eronder weer vrij', () => {
    assert.match(stuk('window._closeSpellbook = function', 'window._sbGoTo = '), /classList\.remove\('sb-boek-open'\)/);
  });
  it('een sprong vergeet het hogere slot van de vorige spreuk', () => {
    assert.match(stuk('window._sbGoTo = ', 'const ververs'), /=== _sbState\.idx\) return;\s*_sbState\.castSlotLevel = null/);
  });
  it('de lijst wordt niet onder een half getypte incantatie vandaan hertekend', () => {
    assert.match(stuk('window._sbZijTab = function', 'window._sbZijDicht'), /tocBewerk == null\) _sbRenderTocList/);
  });
});
