// Het pact van de Warlock: de bron, de patrons en de opmaak. Wat er getekend mag
// worden beslist de server; dat staat in klassekracht.test.js.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const contract = lees('public', 'js', 'contract.js'), patron = lees('public', 'js', 'patron.js');
const css = lees('public', 'css', 'theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
const opties = JSON.parse(lees('bronnen', 'srd-invocaties.json')).opties;
const c = { document: { getElementById: () => null }, window: {} };
vm.runInNewContext(`${kaal('sigil.js')}\n{ ${kaal('patron.js')}\n{ ${kaal('contract.js')}\nthis.S = { patronVan, patronSvg, zegel, PATRONEN, PUPIL, TEKEN, romeins, mist }; } }`, c);
const { patronVan, patronSvg, zegel, PATRONEN, PUPIL, TEKEN, romeins, mist } = c.S;

describe('De invocations uit de SRD', () => {
  it('zijn er alle 28, met tekst en zonder resten van de omzetting', () => {
    assert.strictEqual(opties.length, 28);
    for (const o of opties) {
      assert.ok(o.desc.length > 40, o.naam);
      assert.ok(!/^#|Prerequisite|nonmagical—within 120 feet of yourself\.[\s\S]*#/m.test(o.desc), o.naam);
    }
  });
  it('vragen alleen om een andere invocation die bestaat', () => {
    const met = opties.filter(o => o.vraagt);
    assert.strictEqual(met.length, 6);
    for (const o of met) assert.ok(opties.some(x => x.naam === o.vraagt), o.naam);
  });
  it('staan met hetzelfde level in de klassekeuzes', () => {
    const lijst = JSON.parse(lees('bronnen', 'klassekeuzes.json')).lijsten.find(l => l.klasse === 'Warlock' && !l.boek);
    const plat = (l) => l.map(o => `${o.naam} ${o.level || 0}`).sort();
    assert.deepStrictEqual(plat(lijst.opties), plat(opties));
  });
});

describe('Het contract', () => {
  it('zegt wat een invocation nog vraagt', () => {
    const m = (...a) => [...mist(...a)];
    const o = { naam: 'X', level: 9, vraagt: 'Pact of the Tome' };
    assert.deepStrictEqual(m(o, 5, []), ['Warlock level 9', 'Pact of the Tome']);
    assert.deepStrictEqual(m(o, 9, [{ naam: 'Pact of the Tome' }]), []);
    assert.deepStrictEqual(m({ naam: 'Y' }, 1, []), []);
  });
  it('nummert zoals een contract', () => {
    assert.deepStrictEqual([1, 4, 5, 9, 14, 20].map(romeins), ['I', 'IV', 'V', 'IX', 'XIV', 'XX']);
  });
  it('noemt de bron van de SRD-tekst op beide plekken', () => {
    assert.match(contract, /const SRD = .*SRD 5\.2.*CC BY 4\.0/);
    assert.strictEqual((contract.match(/\$\{SRD\}|\+ SRD;/g) || []).length, 2);
  });
  it('gebruikt alleen klassen en ids die bestaan', () => {
    for (const k of new Set([...`${contract}${patron}`.matchAll(/\b(p[ct]-[a-z]+(?:-[a-z]+)*(?:--[a-z]+)?)\b/g)].map(m => m[1]))) {
      if (new RegExp(`id="${k}"`).test(contract) || k === 'pc-oog' || k === 'pt-oog' || k === 'pt-iris' || k === 'pt-lid') continue;   // haken voor de code
      assert.ok(css.includes(`.${k}`), `.${k} heeft geen opmaak`);
    }
    for (const [, id] of contract.matchAll(/(?:\$|op)\('(pc-[a-z-]+)'/g)) assert.match(contract, new RegExp(`id(?:="| = ')${id}["']`), id);
  });
});

describe('De patron', () => {
  const kent = { 'Archfey Patron': 'Archfey', 'Celestial Patron': 'Celestial', 'The Fiend': 'Fiend', 'Great Old One Patron': 'Great Old One', 'The Fathomless': 'Fathomless', 'The Hexblade': 'Hexblade', 'The Undead': 'Undead', 'The Undying': 'Undead', 'The Genie': 'Genie' };
  it('volgt uit de subclass', () => {
    for (const [s, n] of Object.entries(kent)) assert.strictEqual(patronVan(s).naam, n, s);
  });
  it('krijgt ook zonder tekening een gezicht en houdt zijn eigen naam', () => {
    assert.strictEqual(patronVan('The Raven Queen Patron').naam, 'Raven Queen');
    assert.strictEqual(patronVan('').naam, '');
    assert.match(patronSvg(patronVan(''), 'x'), /pt-iris/);
  });
  it('is te tekenen, zonder kapotte getallen en met unieke ids', () => {
    for (const p of PATRONEN) {
      assert.ok(TEKEN[p.teken] && PUPIL[p.pupil], p.naam);
      const s = patronSvg(p, 'x') + zegel(p), ids = [...s.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
      assert.ok(!/NaN|undefined|Infinity/.test(s), p.naam);
      assert.strictEqual(new Set(ids).size, ids.length, p.naam);
      assert.strictEqual(s, patronSvg(p, 'x') + zegel(p), `${p.naam} ziet er elke keer hetzelfde uit`);
    }
  });
  it('heeft een kleur die op het papier te lezen is', () => {
    const L = (h) => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const vel = css.match(/--papier: (#[0-9a-f]{6})/)[1];
    for (const p of [...PATRONEN, patronVan('')]) assert.ok((L(vel) + .05) / (L(p.lak) + .05) >= 4.5, `${p.naam} ${p.lak}`);
  });
});
