// Het tabblad Vaardigheden op het spelersblad: blokken, uitklapje, en de knop naar het spel van je class.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { uitklap } from '../public/js/bladtabs.js';
import * as bij from '../public/js/bijhouden.js';
import { ACTIE_SOORTEN, actiesVan } from '../public/js/geeft.js';

const lees = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8'), rp = lees('js/render-progressie.js'), kk = lees('js/klassekracht.js'), app = lees('js/app.js');
const stuk = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, a); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b); return s.slice(i, j); };

// De echte tijdlijn en het echte filter, met een klein beetje eromheen.
function speel({ levels = {}, sub = null, keuzes = {}, level = 5, favs = [], uses = {}, groei = [], beheer = false, traits = null } = {}) {
  const d = { ACTIE_SOORTEN, actiesVan, tabs: { uitklap }, window: { _traitBlokVoor: (n) => traits?.[n] || (uses[n] ? { maxUses: uses[n] } : null) }, esc: String, icon: (n) => `<i ${n}>`,
    _findSubclass: () => sub, _classArtKey: () => '', _groeiPerLevel: () => new Map(groei), _groeiHtml: (r) => r.map(x => x.naam).join(), _subLeegHtml: () => '', _laterOpen: new Set(), _srdDesc: () => '', _md: String, escArg: String, _geenTekstBlok: () => 'GEEN TEKST', _resolveCat: () => null, _slotsVan: () => [],
    _featuresForLevel: (p, c, s, l) => (levels[l] || []).filter(f => s || f._kind !== 'sub'), _featKey: (a, b, c) => `${a}|${b}|${c}`, _isChoiceFeat: (f) => !!f.choice, bij, beheert: () => beheer, _progTegel: (fi) => `<t data-sleutel="p${fi}">` };
  vm.runInNewContext(`let _lastRenderArgs={ctx:{charId:'x'}}, _bhOpen='', _filter='', _blokken=[], _featIndex=[];
    ${stuk(rp, '// Zet een feature in de lijst', '// Alleen het raster waar deze tegel')}
    ${stuk(rp, 'const _telling =', '// Een blok zonder tegels')}
    ${stuk(rp, 'const _PLAATSHOUDER', 'function _speciesBlock(')}
    this.R = { tijd: (...a) => _classTimeline(...a), balk: _filterBalk, telling: _telling, past: _past, zet: v => { _filter = v; }, get idx() { return _featIndex; }, get blokken() { return _blokken; }, rij: _rijHtml, open: (n) => { _bhOpen = n; } };`, d);
  const html = d.R.tijd({}, { key: 'Ranger', data: {} }, sub?.key, level, false, 'x', new Set(favs), keuzes);
  return { html, R: d.R, namen: (i) => [...d.R.blokken[i]].map(n => d.R.idx[n].name) };
}

describe('Vaardigheden op het spelersblad', () => {
  const levels = { 1: [{ name: 'Spellcasting' }, { name: 'Rush', acties: [{ kost: 'bonus' }] }], 3: [{ name: 'Subclass', _kind: 'subclass' }, { name: 'Ranger Subclass' }, { name: 'Hunter’s Lore', _kind: 'sub' }], 4: [{ name: 'Ability Score Improvement', _kind: 'shared', choice: true }], 9: [{ name: 'Dash!', acties: [{ kost: 'bonus' }] }] };
  const sub = { key: 'Hunter', data: {} };

  it('class, subclass en later staan elk in hun eigen blok, zonder de plaatshouders', () => {
    const { html, namen } = speel({ levels, sub });
    assert.deepEqual(namen(0), ['Spellcasting', 'Rush', 'Ability Score Improvement']); assert.deepEqual(namen(1), ['Hunter’s Lore']); assert.deepEqual(namen(2), ['Dash!']);
    for (const b of ['class', 'sub', 'later']) assert.match(html, new RegExp(`data-prog-blok="${b}"`));
  });
  it('zonder subclass blijft de keuze ervoor zichtbaar', () => assert.ok(speel({ levels }).namen(0).includes('Subclass')));
  it('een open keuze zegt dat, en een gemaakte keuze zegt wat', () => {
    const asi = (k) => { const { R } = speel({ levels, sub, keuzes: k }); return R.idx.find(f => /Ability/.test(f.name)); };
    assert.deepEqual([asi({}).sub, asi({}).open], ['Nog te kiezen', true]);
    const f = asi({ 'Ranger|4|Ability Score Improvement': 'Sentinel' }); assert.deepEqual([f.sub, f.open], ['Sentinel', false]);
  });
  it('het uitklapje toont alleen wat er is, en telt wat je nu kunt', () => {
    const { R } = speel({ levels, sub, favs: ['Ranger|9|Dash!'], uses: { Spellcasting: 2 } }), h = R.balk();
    assert.match(h, /<span>Alles<\/span> <small>4</); assert.match(h, /Bonus Action<\/span> <small>1</, 'Dash! op level 9 telt nog niet');
    assert.match(h, /Favorieten<\/span> <small>1</); assert.match(h, /Met uses<\/span> <small>1</); assert.doesNotMatch(h, /Reaction/);
    R.zet('bonus'); assert.equal(R.rij(R.blokken[0]).match(/data-sleutel/g).length, 1); assert.equal(R.rij(R.blokken[2]), '');
    R.zet('fav'); assert.notEqual(R.rij(R.blokken[2]), '', 'een favoriet waar je naar uitkijkt hoort er wel bij');
  });
  it('in Beheer is elk raster een afvinklijst, met filters die daarbij horen', () => {
    const { R, html } = speel({ levels, sub, beheer: true, traits: { Spellcasting: { verwerkt: true }, Rush: { note: 'let op', maxUses: 2 }, 'Hunter’s Lore': { herinner: 7 } } });
    assert.match(html, /class="bh-lijst"/); assert.equal((R.rij(R.blokken[0]).match(/type="checkbox"/g) || []).length, 3); assert.equal(R.telling(), '1 van 4 ingesteld');
    const h = R.balk(); for (const x of ['Nog instellen</span> <small>3<', 'Met uses</span> <small>1<', 'Met aantekening</span> <small>1<', 'Met herinnering</span> <small>1<']) assert.ok(h.includes(x), x); assert.doesNotMatch(h, /Bonus Action/);
    R.zet('niet'); assert.doesNotMatch(R.rij(R.blokken[0]), /Spellcasting/);
  });
  it('een open regel in Beheer toont ook de tekst, en een lange begint ingekort', () => {
    const { R } = speel({ levels: { 1: [{ name: 'Kort', desc: 'Je slaat harder.' }, { name: 'Lang', desc: 'woord '.repeat(100) }, { name: 'Leeg' }] }, beheer: true });
    const lees = (n) => { R.open(n); return R.rij(R.blokken[0]); };
    assert.doesNotMatch(lees(''), /bh-tekst/);
    assert.match(lees('Kort'), /bh-lees">Je slaat harder\./); assert.doesNotMatch(lees('Kort'), /Lees verder/);
    assert.match(lees('Lang'), /bh-lees is-kort">[\s\S]*Lees verder/); assert.match(lees('Leeg'), /GEEN TEKST/);
  });
  it('dezelfde feature op twee levels houd je apart bij', () => {
    const asi = { name: 'Ability Score Improvement', _kind: 'shared', choice: true };
    assert.deepEqual([...speel({ levels: { 4: [asi], 8: [asi] }, level: 9 }).R.idx].map(f => f.bij), ['Ability Score Improvement', 'Ability Score Improvement (level 8)']);
  });
  it('wat een feature geeft en kost komt op de tegel aan', () => {
    for (const [a, b] of [['function _classTimeline(', 'function _speciesBlock('], ['function _speciesBlock(', 'function _backgroundBlock('], ['function _backgroundBlock(', '// ── Publieke API']]) assert.match(stuk(rp, a, b), /geeft: f\.geeft, acties: f\.acties/);
    assert.match(stuk(rp, 'function _progTegel(fi)', '\n}\n'), /prog-kost--\$\{o\.v\}/);
  });
  it('wat meegroeide staat er met zijn level bij', () => assert.match(speel({ levels, sub, groei: [[5, [{ naam: 'Mark' }]]] }).html, /prog-groeilijst[\s\S]*Meegegroeid[\s\S]*Mark/));
  it('een eigen kenmerk staat er weer, en is weg te halen', () => {
    assert.match(stuk(app, 'window._eigenKenmerken =', '\n'), /source === 'custom'/); assert.match(stuk(rp, 'function _buildPanel(', '// ── Een subklasse zonder tekst'), /_eigenKenmerken\?\.\(\)/);
    assert.match(stuk(rp, '  openFeature(fi) {', '  async toggleFav('), /f\.traitId \?[\s\S]*_playerTraitDelete/);
  });
  it('bovenaan staan de knoppen naar het spel, dezelfde als op Personage', () => {
    const f = stuk(kk, 'function deurenOver()', '\n}\n'); assert.match(f, /#kracht-blok \.kk-boek/); assert.match(f, /'barbarian'[\s\S]*OPENT\.rots\(\)/);
    const blok = stuk(kk, 'async function krachtBlok()', '\nlet _klankenOpen'); assert.equal((blok.match(/deurenOver\(\)/g) || []).length, 2);
    assert.match(stuk(rp, 'export async function renderProgressie(', '\n}\n'), /_krachtDeurenOver\?\.\(\)/); assert.match(kk, /window\._krachtDeurenOver = deurenOver/);
  });
  it('een level-up vindt zijn tegel, ook als er een filter aanstond', () => {
    assert.match(stuk(rp, 'function _progTegel(fi)', '\n}\n'), /data-prog-level="\$\{f\.level\}"/); assert.match(stuk(app, 'window._luNaarProgressie =', '// Naar de bibliotheek'), /progressie\?\.kies\?\.\(''\)/);
  });
});
