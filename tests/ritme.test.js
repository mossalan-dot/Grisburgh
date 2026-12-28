// **Eén ritme.** De duur en de vaart van gewone bewegingen staan bovenin theme.css.
// JavaScript kan die niet lezen voordat de opmaak er is, dus daar staan dezelfde
// getallen nog eens. Deze toets houdt ze gelijk.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const css = lees('css', 'theme.css'), bez = (s) => s.match(/cubic-bezier\(([^)]*)\)/)[1].split(',').map(Number);
const maat = (n) => css.match(new RegExp(`--${n}:\\s*([^;]+);`))[1];

describe('Het ritme van de app', () => {
  it('is in JavaScript hetzelfde als in de opmaak', () => {
    for (const f of ['schuif.js', 'overgang.js']) assert.deepEqual(bez(lees('js', f).match(/const EIND = [^;]+/)[0]), bez(maat('vaart')), f);
    const rc = lees('js', 'render-campagne.js').match(/const GROEI_MS = (\d+), GROEI_VAART = [^;]+/);
    assert.equal(rc[1] + 'ms', maat('duur-groot')); assert.deepEqual(bez(rc[0]), bez(maat('vaart-groei')));
  });
  it('verwijst nergens naar een maat die er niet is', () => {
    const er = new Set([...css.matchAll(/(--(?:duur|vaart)[\w-]*):/g)].map(m => m[1]));
    for (const [, v] of css.matchAll(/var\((--(?:duur|vaart)[\w-]*)\)/g)) assert.ok(er.has(v), v);
  });
  it('wordt overal gebruikt: gewone knoppen verzinnen geen eigen tijd meer', () => {
    const l = [...css.matchAll(/transition:\s*([^;}]+)/g)].map(m => m[1]), eigen = l.filter(v => !/var\(--duur|none/.test(v)).length;
    assert.ok(l.length - eigen > 300, String(l.length - eigen)); assert.ok(eigen < 185, `${eigen} met een eigen tijd`);
  });
});
