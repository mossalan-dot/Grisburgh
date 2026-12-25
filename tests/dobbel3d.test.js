// De rollende dobbelstenen. Wat hier telt: het getal dat boven ligt is het getal
// dat de app gerold heeft. Klopt dat niet, dan liegt het beeld tegen de tafel.
const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const PAD = path.join(__dirname, '..', 'public', 'js', 'dobbel3d.js');
const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');

// Een vaste reeks, zodat een mislukking twee keer hetzelfde mislukt.
const reeks = (z) => () => { z = (z * 1664525 + 1013904223) % 4294967296; return z / 4294967296; };

describe('Rollende dobbelstenen', () => {
  let m;
  before(async () => { m = await import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(PAD, 'utf8'))}`); });

  it('elke vorm heeft zijn eigen kanten, elk getal één keer', () => {
    for (const z of [4, 6, 8, 10, 12, 20]) {
      const w = m.vorm(z).kanten.map(k => k.waarde).sort((a, b) => a - b);
      assert.deepStrictEqual(w, Array.from({ length: z }, (_, i) => i + 1), `d${z}`);
    }
  });

  it('overstaande kanten tellen samen op, zoals op een echte steen', () => {
    for (const z of [6, 8, 10, 12, 20]) for (const k of m.vorm(z).kanten) {
      const over = m.vorm(z).kanten.find(q => q.n.every((x, i) => Math.abs(x + k.n[i]) < 1e-6));
      assert.strictEqual(k.waarde + over.waarde, z + 1, `d${z}`);
    }
  });

  it('de cijfers verhuizen, de vorm blijft op zijn plek', () => {
    for (const z of [4, 6, 8, 10, 12, 20]) {
      const v = m.vorm(z);
      for (const van of v.kanten) for (const S of m.draaiingen(v, van, v.kanten[0])) for (const p of v.p) {
        const q = S.map(r => r[0] * p[0] + r[1] * p[1] + r[2] * p[2]);
        assert.ok(v.p.some(o => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) < 1e-6), `d${z}`);
      }
    }
  });

  it('het gerolde getal ligt boven, plat op tafel en binnen drie seconden', () => {
    const rnd = reeks(7);
    for (const z of [4, 6, 8, 10, 12, 20]) for (let w = 1; w <= z; w++) for (let n = 0; n < 4; n++) {
      const [s] = m.simuleer([{ vorm: z, waarde: w }], { x: 3, y: 4 }, rnd);
      assert.strictEqual(m.bovenop(s), w, `d${z} hoort ${w} te tonen`);
      const { pos, rot } = s.baan[s.baan.length - 1];
      const laagste = Math.min(...s.v.p.map(p => rot[2][0] * p[0] + rot[2][1] * p[1] + rot[2][2] * p[2] + pos[2]));
      assert.ok(Math.abs(laagste) < 0.02, `d${z} zweeft of zakt: ${laagste}`);
      assert.ok(s.baan.length / 60 < 3.8, `duurde ${s.baan.length / 60} s`);
    }
  });

  it('een handvol klopt ook, en ligt binnen de bak', () => {
    const rnd = reeks(11), half = { x: 5, y: 5 };
    const worp = Array.from({ length: 12 }, (_, i) => ({ vorm: 6, waarde: 1 + i % 6 }));
    for (let n = 0; n < 8; n++) m.simuleer(worp, half, rnd).forEach((s, i) => {
      assert.strictEqual(m.bovenop(s), worp[i].waarde);
      const { pos } = s.baan[s.baan.length - 1];
      assert.ok(Math.abs(pos[0]) < half.x + 1 && Math.abs(pos[1]) < half.y + 1, `buiten de bak: ${pos}`);
    });
  });

  it('een d100 is twee stenen; wat niet kan, gaat helemaal niet', () => {
    const paar = (w) => m.stenenUit([{ zijden: 100, waarde: w }]).map(s => s.waarde % 10);
    assert.deepStrictEqual(paar(47), [4, 7]);
    assert.deepStrictEqual(paar(100), [0, 0]);
    assert.deepStrictEqual(paar(5), [0, 5]);
    assert.strictEqual(m.stenenUit([{ zijden: 6, waarde: 2 }, { zijden: 3, waarde: 1 }]), null, 'een halve worp klopt niet met het getal');
    assert.strictEqual(m.stenenUit(Array(21).fill({ zijden: 6, waarde: 1 })), null);
    assert.strictEqual(m.stenenUit(null), null);
  });

  it('het schadetype kleurt de steen', () => {
    assert.notDeepStrictEqual(m.kleurVoor('8d6 fire'), m.kleurVoor('8d6'));
    assert.notDeepStrictEqual(m.kleurVoor('Healing'), m.kleurVoor('8d6'));
    assert.deepStrictEqual(m.kleurVoor('Firearms check'), m.kleurVoor('8d6'), 'alleen hele woorden');
  });
});

describe('De roller geeft zijn stenen door', () => {
  const i = app.indexOf('  function _rollFormula(str, rng) {');
  const _rollFormula = new Function(`${app.slice(i, app.indexOf('\n  window.dice = {', i))}; return _rollFormula;`)();

  it('wat meetelt is samen het totaal', () => {
    const rnd = reeks(3);
    for (const [f, plus] of [['8d6', 0], ['1d20+5', 5], ['4d6kh3', 0], ['2d20kl1', 0], ['1d20+5 adv', 5], ['1d8+1d6+3', 3]]) {
      for (let n = 0; n < 20; n++) {
        const r = _rollFormula(f, rnd);
        const som = r.worp.filter(w => !w.weg).reduce((t, w) => t + w.waarde, plus);
        assert.strictEqual(som, r.total, f);
      }
    }
    assert.strictEqual(_rollFormula('1d20 adv', rnd).worp.filter(w => w.weg).length, 1);
  });

  it('het paneel, de worpkaart en het spreukenboek gooien alle drie met stenen', () => {
    assert.match(app, /import '\.\/dobbel3d\.js\?v=\d+'/);
    const stuk = (van, tot) => { const a = app.indexOf(van); assert.ok(a > 0, van); return app.slice(a, app.indexOf(tot, a)); };
    assert.match(stuk('  function _animate(', '\n  }\n'), /_dobbel3d\?\.gooi\(\{ worp/);
    assert.match(stuk('window._sbFlashKaart = function', '\n};'), /_dobbel3d\?\.gooi\(\{ worp/);
    assert.match(stuk('window._sbFlashRoll = function', '\n};'), /\{ worp, kleur/);
    assert.match(stuk('    rollFlash(', '\n    },'), /worp: r\.worp/);
    assert.match(stuk('    rollFormula(', '\n    },'), /r\.worp\)/);
    assert.match(stuk('  function _doRoll(', '\n  }\n'), /rolls\.map\(/);
  });
});
