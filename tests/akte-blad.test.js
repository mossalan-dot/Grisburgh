const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const pub = (f) => path.join(__dirname, '../public', f);

// Het blad met instellingen van een akte, naast de tekst. Alles bewaart zichzelf, dus wat hier telt is
// dat er nooit iets meegaat dat je niet aanraakte.
let A;
// api.js leest bij het laden uit welke campagne je komt.
globalThis.location ??= { pathname: '/proef', search: '' };
before(async () => { A = await import(pub('js/akte-blad.js')); });

describe('Instellingen van een akte', () => {
  it('stuurt alleen het veld dat veranderde', () => {
    const oud = { num: 3, title: 'De brug', dag: '' };
    assert.deepEqual(A.anders({ ...oud, dag: 'Dauwdag' }, oud), { dag: 'Dauwdag' });
    assert.deepEqual(A.anders(oud, { ...oud }), {});
  });
  it('laat staan wat een ander scherm intussen koppelde', () => {
    assert.deepEqual(A.lijstSamen(['a', 'c'], ['a', 'b'], ['a', 'b', 'x']), ['a', 'x', 'c']);
    assert.deepEqual(A.lijstSamen([], ['a'], ['a', 'x']), ['x']);
    assert.deepEqual(A.lijstSamen(['a'], ['a'], undefined), []);
  });
  it('vindt kaartjes die de tekst noemt, maar geen beeld met dezelfde naam', () => {
    const l = [{ id: 1, name: 'De Zoon' }, { id: 2, name: 'Goblin' }, { id: 3, name: 'Brief' }];
    assert.deepEqual(A.genoemd('Daar is [[de zoon|hij]]. ![[Brief]]', l).map(x => x.id), [1]);
  });
  it('biedt als banner aan wat bij de akte ligt en wat in de tekst staat', () => {
    const r = A.bannerKeuzes({ verslagen: [{ images: ['a', { id: 'b' }] }], tekst: '![[c]] ![[lied]] ![[a]]', gekozen: 'z', isBeeld: (id) => id !== 'lied' });
    assert.deepEqual(r, { eerste: 'a', alle: ['z', 'a', 'b', 'c'] });
  });
  it('is het enige formulier voor een akte', () => {
    const archief = fs.readFileSync(pub('js/render-archief.js'), 'utf8');
    assert.ok(!archief.includes('akte-edit-form'), 'het oude venster hoort weg te zijn');
    assert.match(archief, /window\._editAkte = \(ch\) => window\._akteSchrijf\(ch, 'blad'\)/);
  });
  it('bewaart het blad vóór het schrijfscherm dichtgaat', () => {
    const s = fs.readFileSync(pub('js/akte-schrijven.js'), 'utf8');
    const sluit = s.slice(s.indexOf('  async sluit() {'), s.indexOf('// Een vers kaartje'));
    assert.ok(sluit.indexOf('await bladBewaar()') > 0 && sluit.indexOf('await bladBewaar()') < sluit.indexOf('.remove()'));
  });
});
