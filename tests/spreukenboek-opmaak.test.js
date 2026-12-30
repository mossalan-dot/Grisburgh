const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const app = lees('js', 'app.js'), css = lees('css', 'theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
const stuk = (a, b) => { const i = app.indexOf(a), j = app.indexOf(b, i + 1); assert.ok(i > 0 && j > i, a); return app.slice(i, j); };

const c = {}; vm.runInNewContext(lees('js', 'sigil.js').replace(/export /g, '') + '\nthis.S = { sigil, ster, componenten, reeks, VORMEN, TEKENWIJZE };', c);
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
  const VORMEN = [...c.S.VORMEN], scholen = [...stuk('const _SB_SCHOOLS = {', 'const _SB_DEFAULT').matchAll(/^  (\w+): /gm)].map(m => m[1]);
  it('elke school heeft een eigen figuur, met eigen opkomst en eigen ontlading', () => {
    assert.strictEqual(scholen.length, 8);
    assert.deepStrictEqual([...VORMEN].sort(), [...scholen, 'ster'].sort());
    const fig = scholen.map(vorm => sigil({ ...bal, vorm }).match(/<g class="sg-figuur">([\s\S]*?)\n/)[1]);
    assert.strictEqual(new Set(fig).size, 8);
    for (const s of scholen) {
      const op = css.match(new RegExp(`\\.sigil--${s} \\.sg-figuur \\{ animation-name: ([\\w-]+)`));
      assert.ok(op && css.includes(`@keyframes ${op[1]} `), s);
    }
    for (const m of css.matchAll(/\.sb-sigil--cast \.sigil--(\w+) \{ animation-name: ([\w-]+)/g)) assert.ok(scholen.includes(m[1]) && css.includes(`@keyframes ${m[2]} `), m[0]);
    assert.match(app, /sigil\(\{ \.\.\.spell, vorm: _sbSchoolKey\(spell\.school\) \}\)/);
  });
  it('elke school heeft een gemeten én een getekende figuur, en de inkt heeft opmaak', () => {
    for (const vorm of scholen) {
      const alle = Array.from({ length: 60 }, (_, i) => sigil({ ...bal, vorm, index: `s${i}` })), inkt = alle.filter(s => /sigil--inkt/.test(s));
      assert.ok(inkt.length > 25 && inkt.length < 55, `${vorm} ${inkt.length}`);
      const fig = (s) => s.split('class="sg-figuur">')[1].split('class="sg-knoop"')[0];
      assert.ok(inkt.every(s => /class="sg-inkt/.test(fig(s))) && alle.filter(s => !inkt.includes(s)).every(s => !/sg-inkt/.test(fig(s))));
      const klassen = new Set(alle.flatMap(s => [...s.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].trim().split(' '))));
      for (const x of klassen) if (x.startsWith('sg-')) assert.match(css, new RegExp(`\\.${x}(?![\\w-])`), x);
    }
  });
  it('in het hart staat het getekende teken van de school, geen app-icoon, en het past in de ring', () => {
    const hart = VORMEN.map(vorm => sigil({ ...bal, vorm }).match(/<g class="sg-embleem">([\s\S]*?)<\/g>/)[1]);
    assert.strictEqual(new Set(hart).size, VORMEN.length);
    hart.forEach((h, i) => { for (const [, d] of h.matchAll(/ d="M([^"]*)Z"/g)) for (const q of d.split('L')) { const [x, y] = q.split(' ').map(Number); assert.ok(Math.hypot(x, y) * .92 < 26, `${VORMEN[i]}: ${x} ${y}`); } });
    assert.doesNotMatch(app + css, /sb-sigil-teken/);
  });
  it('de tekening blijft binnen de rand met de naam', () => {
    for (const vorm of scholen) for (let level = 0; level <= 9; level++) for (let i = 0; i < 12; i++) {
      const fig = sigil({ ...bal, vorm, level, index: `r${i}` }).split('class="sg-figuur">')[1].split('class="sg-knoop"')[0];
      for (const [, d] of fig.matchAll(/class="sg-inkt[^"]*" d="M([^"AQ]*)Z"/g)) for (const q of d.split('L')) { const [x, y] = q.split(' ').map(Number); assert.ok(Math.hypot(x, y) < 84, `${vorm} ${level} r${i}: ${x} ${y}`); }
    }
  });
  it('de cirkels worden op zes manieren getekend, en dezelfde spreuk altijd op dezelfde', () => {
    const wijze = (index) => sigil({ ...bal, index }).match(/data-wijze="(\w+)" style="--trek:([\w-]+)"/), tal = {};
    for (let i = 0; i < 300; i++) { const [, w, trek] = wijze(`w${i}`); tal[w] = (tal[w] || 0) + 1; assert.ok(css.includes(`@keyframes ${trek} `), trek); }
    assert.deepStrictEqual(Object.keys(tal).sort(), Object.keys(c.S.TEKENWIJZE).sort());
    assert.ok(Math.min(...Object.values(tal)) > 25, JSON.stringify(tal));
    assert.strictEqual(new Set(Object.values(c.S.TEKENWIJZE).map(w => w.trek)).size, 4);
    assert.match(css, /\.sg-lijn \{[^}]*var\(--trek/); assert.match(css, /\.sg-inkt \{[^}]*var\(--trek/);
    for (const [, l] of sigil(bal).matchAll(/--l:([\d.-]+)/g)) assert.ok(l >= 0 && l <= 1, l);
  });
  it('een onbekende school krijgt de ster', () => {
    assert.match(sigil({ ...bal, vorm: 'charms' }), /sigil--ster/); assert.match(sigil(bal), /sigil--ster/);
  });
  it('bij elke figuur en elk level: evenveel punten, hele getallen en geen kapotte lijn', () => {
    for (const vorm of VORMEN) for (let level = 0; level <= 9; level++) for (const index of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const s = sigil({ ...bal, vorm, level, index });
      assert.doesNotMatch(s, /NaN|undefined|Infinity/, `${vorm} ${level}`);
      assert.strictEqual(tel(s.match(/<g class="sg-knoop">(.*?)<\/g>/)[1], /<circle/g), level + 3);
      assert.strictEqual(tel(s, /<g/g), tel(s, /<\/g>/g));
      const rond = s.match(/class="sg-maat" d="([^"]*)"/)[1]; assert.ok(rond.length > 40);
    }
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
    const lint = require('vm').runInNewContext(lees('js', 'lint.js').replace(/export /g, '') + `;lint('sb-lint') + staart('sb-lint')`), boek = stuk('function _ensureSpellbookOverlay', '_sbVanTab = null');
    for (const [, id] of (lint + boek).matchAll(/url\(#([\w-]+)\)/g)) assert.ok(lint.includes(`id="${id}"`), id);
    assert.ok(boek.indexOf("staart('sb-lint')") > boek.indexOf('id="sb-toc-list"'));
    assert.match(boek.slice(boek.indexOf('id="sb-toc-list"'), boek.indexOf("staart('sb-lint')")), /<\/div>\s*<\/div>\s*<\/div>/);
    assert.match(stuk('function _sbRenderRibbon', 'function _sbRenderSnede'), /toggle\('sb-bak--lint', pinned\)/);
  });
  it('een spreuk zonder plaat toont zijn cirkel en niet het merkteken voor een ontbrekend beeld', () => {
    assert.match(app.match(/<img class="sb-left-img"[^>]*>/)[0], /data-geen-beeld=/);
    assert.match(stuk("document.addEventListener('error'", '}, true);'), /dataset\.geenBeeld\) return/);
  });
  it('niet voorbereid: de slots staan er gedimd, een tik cast niet maar wijst naar het zegel', () => {
    const teken = (spell) => {
      const zone = { innerHTML: '', dicht: null, classList: { toggle: (k, aan) => { assert.strictEqual(k, 'sb-slot-zone--dicht'); zone.dicht = aan; } } };
      const w = { window: {}, document: { getElementById: () => zone }, icon: (x) => x, _sbHasNoSlots: () => false, _sbState: { spells: [spell], idx: 0, slots: { 3: { max: 3, used: 1 } } } };
      vm.runInNewContext(stuk('function _sbRenderSlots() {', 'window._sbToggleSlot = async') + '_sbRenderSlots();', w); return zone;
    };
    const dicht = teken({ level: 3 }), open = teken({ level: 3, prepared: true });
    assert.strictEqual(dicht.dicht, true); assert.strictEqual(open.dicht, false); assert.strictEqual(teken({ level: 3, alwaysPrepared: true }).dicht, false);
    assert.strictEqual(tel(dicht.innerHTML, /_sbZegelWenk\(\)/g), 3); assert.doesNotMatch(dicht.innerHTML, /_sbToggleSlot|_sbCyclePrepared/);
    assert.strictEqual(tel(open.innerHTML, /_sbToggleSlot\(3,/g), 3); assert.match(css, /\.sb-slot-zone--dicht/);
  });
  it('de plaat klapt in wie doorleest, maar niet als er daarna niets meer te schuiven valt', () => {
    const lees = (scrollTop, scrollHeight, smal) => {
      let uit = smal;
      const el = { 'sb-right-content': { scrollTop, scrollHeight, clientHeight: 200 }, 'sb-plaat': { offsetHeight: smal ? 0 : 100 }, 'sb-page-left': { classList: { contains: () => smal, toggle: (k, aan) => { uit = aan; } } } };
      vm.runInNewContext(stuk('function _sbLezen() {', 'function _sbRenderMateriaal() {') + '_sbLezen();', { document: { getElementById: (x) => el[x] } }); return uit;
    };
    assert.strictEqual(lees(40, 600, false), true); assert.strictEqual(lees(5, 600, false), false); assert.strictEqual(lees(40, 330, false), false);
    assert.strictEqual(lees(3, 600, true), true); assert.strictEqual(lees(0, 600, true), false);
    assert.match(css, /\.sb-page-left--smal \{/); assert.match(app, /addEventListener\('scroll', _sbLezen/);
  });
  it('Duration herhaalt Concentration niet, en het materiaal is één knop', () => {
    const duur = (duration, concentration) => vm.runInNewContext(stuk('function _sbDuur(spell) {', '// Op een telefoon liggen') + `_sbDuur(${JSON.stringify({ duration, concentration })})`, {});
    assert.strictEqual(duur('Concentration, up to 1 minute', true), 'Up to 1 minute');
    assert.strictEqual(duur('1 hour', false), '1 hour'); assert.strictEqual(duur('Concentration', true), 'Concentration'); assert.strictEqual(duur(undefined, true), undefined);
    const mat = stuk('function _sbRenderMateriaal() {', 'async function _sbMatOpslaan');
    assert.strictEqual(tel(mat, /_sbMatModus\(/g), 1); assert.match(mat, /'voorraad' : 'altijd'\}'\)/);
  });
  it('rechtop eindigt het lint boven de hoek om terug te bladeren', () => {
    const i = css.indexOf('@media (max-width: 700px) and (orientation: portrait) {', css.indexOf('.sb-lint-staart {')), blok = css.slice(i, css.indexOf('\n}', i));
    const vrij = +blok.match(/\.sb-lint\[aria-pressed="true"\] \{ height: calc\(100% - (\d+)px\)/)[1], hoek = +css.match(/\.sb-hoek \{[^}]*?height: (\d+)px/)[1];
    assert.ok(vrij > hoek, `${vrij} tegen ${hoek}`); assert.match(blok, /\.sb-lint-staart \{ display: none/);
  });
  it('één knop wisselt tussen afbeelding, cirkel en schets, per personage', () => {
    const bak = {}, st = { charId: 'pc' }; let n = 0; const teken = { dataset: { van: 'x' } };
    const w = { window: {}, _sbState: st, document: { getElementById: () => teken }, _sbRender: () => n++,
      localStorage: { getItem: k => bak[k] ?? null, setItem: (k, v) => { bak[k] = v; }, removeItem: k => { delete bak[k]; } } };
    vm.runInNewContext(stuk('const _SB_BEELD', '// Casten: de cirkel') + 'this.wil = _sbBeeld;', w);
    assert.strictEqual(w.wil(), 'plaat'); w.window._sbBeeldWissel(); assert.strictEqual(w.wil(), 'cirkel'); assert.strictEqual(teken.dataset.van, undefined);
    st.charId = 'ander'; assert.strictEqual(w.wil(), 'plaat', 'per personage'); st.charId = 'pc';
    w.window._sbBeeldWissel(); assert.strictEqual(w.wil(), 'schets'); w.window._sbBeeldWissel(); assert.strictEqual(w.wil(), 'plaat'); assert.strictEqual(n, 3);
    bak['sbCirkels:pc'] = '1'; assert.strictEqual(w.wil(), 'cirkel', 'de oude instelling');
    const r = stuk("// ── Left: uploaded image", '// ── Left: spell slots');
    assert.match(r, /if \(beeld === 'plaat'\) imgEl\.src =[^\n]*\n\s*else imgEl\.removeAttribute\('src'\)/); assert.match(r, /if \(beeld !== 'schets'\) \{ vel\.innerHTML = ''/); assert.match(r, /spellHtml\(spell\)/);
  });
  it('zet Paraat, Concentration en Materiaal in één rij onder de naam', () => {
    const kop = stuk('<header class="sb-kop">', '</header>'), rij = kop.slice(kop.indexOf('sb-spell-meta-row'));
    assert.ok(rij.includes('id="sb-prepared-zone"') && rij.includes('id="sb-merken"'));
    const badges = stuk('const badges = [', '].filter(Boolean)'); assert.ok(badges.indexOf('sb-badge--conc') < badges.indexOf('id="sb-mat-bij"') && badges.indexOf('id="sb-mat-bij"') < badges.indexOf('sb-badge--ritual'));
    assert.match(stuk('function _sbRenderMateriaal()', 'async function _sbMatOpslaan'), /getElementById\('sb-mat-bij'\);[\s\S]*sb-badge--knop sb-mat-modus/);
  });
  it('schrijft V, S, M met komma en spatie, hoe het ook bewaard is', () => {
    const w = {}; vm.runInNewContext(stuk('function _sbComponenten(', 'function _sbMatChips') + 'this.c = _sbComponenten;', w); const c = (x) => [...w.c({ components: x })];
    assert.deepStrictEqual(c('V,S,M'), ['V, S, M', '']); assert.deepStrictEqual(c(['V', 'S']), ['V, S', '']);
    assert.deepStrictEqual(c('V, S,M (a pinch of salt, and (raw) iron)'), ['V, S, M', 'a pinch of salt, and (raw) iron']); assert.deepStrictEqual(c(undefined), ['', '']);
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
  it('het teken op een tabje staat midden in wat je ervan ziet', () => {
    // Een tabje ligt deels onder het boek: op de laptop links, op de telefoon onderaan.
    const n = (re, t = css) => { const m = t.match(re); assert.ok(m, re); return +m[1]; };
    const boek = css.slice(css.indexOf('\n.sb-snede {'), css.indexOf('\n.sb-page-left, .sb-page-right {'));
    const uit = n(/\.sb-snede \{[^}]*right: -(\d+)px/, boek), breed = n(/\.sb-tab \{\s*display: grid; place-items: center; width: (\d+)px/, boek);
    const snede = n(/5px 5px 0 #[\da-f]+, -3px 3px 0 #[\da-f]+, -(\d+)px/, boek), schuif = n(/is-aan \{[^}]*translateX\((\d+)px\)/, boek);
    assert.strictEqual(n(/height: 38px; padding: 0 0 0 (\d+)px/, boek), breed - uit + snede);
    assert.strictEqual(n(/is-aan \{[^}]*padding-left: (\d+)px/, boek), breed - uit + snede - schuif);
    const tel = css.slice(css.indexOf('.sb-snede { top: -'), css.indexOf('.sb-page-left { flex: 0 0 33%'));
    const onder = n(/\.sb-tab \{[^}]*height: (\d+)px/, tel) - n(/\.sb-snede \{ top: -(\d+)px/, tel);
    assert.strictEqual(n(/\.sb-tab \{[^}]*padding: 0 0 (\d+)px/, tel), onder);
    assert.strictEqual(n(/is-aan \{[^}]*padding: 0 0 (\d+)px/, tel), onder - n(/is-aan \{ transform: translateY\(-(\d+)px/, tel));
  });
});
