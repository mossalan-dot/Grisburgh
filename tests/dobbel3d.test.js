// De rollende dobbelstenen. Wat hier telt: het getal dat boven ligt is het getal
// dat de app gerold heeft. Klopt dat niet, dan liegt het beeld tegen de tafel.
const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const js = (f) => path.join(__dirname, '..', 'public', 'js', f);
const laad = (f) => import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(js(f), 'utf8'))}`);
const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');

// Een vaste reeks, zodat een mislukking twee keer hetzelfde mislukt.
const reeks = (z) => () => { z = (z * 1664525 + 1013904223) % 4294967296; return z / 4294967296; };

describe('Rollende dobbelstenen', () => {
  let m;
  before(async () => { await laad('dobbel-subklassen.js'); m = await laad('dobbel3d.js'); });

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

  it('elke class heeft een eigen steen, met cijfers die je kunt lezen', () => {
    const vdg = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'render-vaardigheden.js'), 'utf8');
    const blok = vdg.slice(vdg.indexOf('const KLASSE_ICOON = {'), vdg.indexOf('};', vdg.indexOf('const KLASSE_ICOON = {')));
    const klassen = [...blok.matchAll(/'?([A-Z][A-Za-z ]+?)'?:/g)].map(x => x[1].toLowerCase());
    assert.ok(klassen.length >= 14);
    const lum = (rgb) => rgb.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; })
      .reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0);
    const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    for (const k of klassen) assert.ok(m.STIJLEN[k], `${k} heeft geen steen`);
    for (const id of Object.keys(m.STIJLEN)) for (const schade of ['', 'fire', 'necrotic', 'poison', 'healing']) {
      const s = m.verf(id, schade);
      for (const rgb of [s.rgb, s.rgb2].filter(Boolean)) assert.ok(contrast(rgb, s.inkt) >= 3, `${id} ${schade}: ${contrast(rgb, s.inkt).toFixed(1)}`);
    }
  });

  it('je gooit met je class tot je zelf kiest, en per personage', () => {
    const bak = new Map();
    globalThis.localStorage = { getItem: k => bak.get(k) ?? null, setItem: (k, v) => bak.set(k, v), removeItem: k => bak.delete(k) };
    try {
      m.wie('pc1', 'Warlock'); assert.strictEqual(m.keuze(), 'warlock');
      m.kies('been');          assert.strictEqual(m.keuze(), 'been');
      m.wie('pc2', 'Druid');   assert.strictEqual(m.keuze(), 'druid', 'andermans keuze telt niet');
      m.wie('pc1', 'Bard');    assert.strictEqual(m.keuze(), 'been');
      m.kies('bard');          assert.strictEqual(m.keuze(), 'bard');
      m.wie('pc1', 'Monk');    assert.strictEqual(m.keuze(), 'monk', 'je eigen class kiezen is hem weer volgen');
      m.wie('pc3', 'Kaartlezer'); assert.strictEqual(m.keuze(), 'gewoon', 'een eigen class van de campagne');
    } finally { delete globalThis.localStorage; }
  });

  it('het schadetype kleurt de steen', () => {
    assert.notDeepStrictEqual(m.kleurVoor('8d6 fire'), m.kleurVoor('8d6'));
    assert.notDeepStrictEqual(m.kleurVoor('Healing'), m.kleurVoor('8d6'));
    assert.deepStrictEqual(m.kleurVoor('Firearms check'), m.kleurVoor('8d6'), 'alleen hele woorden');
  });
});

describe('De roller geeft zijn stenen door', () => {
  const i = app.indexOf('  function _rollFormula(');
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

  it('gooide de server al, dan vallen de stenen op zijn worp', () => {
    const r = _rollFormula('2d4+2', reeks(5), [4, 1]);
    assert.deepStrictEqual([r.total, r.worp.map(w => w.waarde)], [7, [4, 1]]);
    assert.match(app, /rollFlash\?\.\(r\.formule, r\.naam, 'heal', r\.worpen\)/);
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

describe('Een steen per subclass', () => {
  let m, sub;
  before(async () => { sub = await laad('dobbel-subklassen.js'); m = await laad('dobbel3d.js'); });
  const seed = require('../bronnen/class-progression.json').classes;
  const elders = require('../bronnen/subclasses-elders.json');

  it('elke subclass die de app kent heeft er een', () => {
    let n = 0;
    const kijk = (klasse, naam) => { n++; assert.match(m.stijlVoor(klasse, naam), /\//, `${klasse}: ${naam}`); };
    for (const [k, v] of Object.entries(seed)) for (const naam of Object.keys(v.subclasses || {})) kijk(k, naam);
    const loop = (o) => { for (const [k, v] of Object.entries(o)) {
      if (Array.isArray(v) && v[0]?.naam) v.forEach(x => kijk(k, x.naam));
      else if (v && typeof v === 'object' && !Array.isArray(v)) loop(v);
    } };
    loop(elders);
    assert.ok(n > 120, `maar ${n} nagekeken`);
  });

  it('binnen een class is geen steen gelijk, en elk patroon bestaat', () => {
    for (const k of Object.keys(sub.SUB)) {
      const rij = Object.entries(m.STIJLEN).filter(([id, s]) => id === k || s.klasse === k).map(([, s]) => s);
      assert.strictEqual(new Set(rij.map(s => `${s.rgb}|${s.patroon}`)).size, rij.length, k);
      assert.strictEqual(new Set(rij.map(s => String(s.rgb))).size, rij.length, `${k}: twee keer dezelfde kleur`);
    }
    const eigen = fs.readFileSync(js('dobbel3d.js'), 'utf8');
    for (const [id, s] of Object.entries(m.STIJLEN)) if (s.patroon) {
      assert.ok(sub.PATROON[s.patroon] || new RegExp(`\\n  ${s.patroon}: \\{`).test(eigen), `${id}: ${s.patroon}`);
    }
  });

  it('herkent de naam zoals een DM hem schrijft', () => {
    // Namen die in elkaar zitten: de langste, meest precieze moet winnen.
    assert.strictEqual(m.stijlVoor('Sorcerer', 'Lunar Sorcery'), 'sorcerer/lunar');
    assert.strictEqual(m.stijlVoor('Cleric', 'Moon Domain'), 'cleric/moon');
    assert.strictEqual(m.stijlVoor('Wizard', 'School of Blood Magic'), 'wizard/blood magic');
    assert.strictEqual(m.stijlVoor('Monk', 'Way of the Cobalt Soul'), 'monk/cobalt soul');
    assert.strictEqual(m.stijlVoor('Paladin', 'Oath of the Open Sea'), 'paladin/open sea');
    assert.strictEqual(m.stijlVoor('Fighter', 'Sorrow Knight'), 'fighter/sorrow knight');
    assert.strictEqual(m.stijlVoor('Sorcerer', 'Wild Magic (Chaos)'), 'sorcerer/wild magic');
    assert.strictEqual(m.stijlVoor('Wizard', 'School of Necromancy'), 'wizard/necromancer');
    assert.strictEqual(m.stijlVoor('Warlock', 'The Undead'), 'warlock/undead');
    assert.strictEqual(m.stijlVoor('Artificer', 'Battle Smith'), 'artificer/battle smith');
    assert.strictEqual(m.stijlVoor('Warlock', 'Pact van de Kelder'), 'warlock', 'zelfverzonnen: de steen van de class');
    assert.strictEqual(m.stijlVoor('Wizard', 'The Hexblade'), 'wizard', 'andermans subclass telt niet');
  });
});

describe('Wat de worp met de ondergrond doet', () => {
  let m, fx;
  const bron = fs.readFileSync(js('dobbel-effect.js'), 'utf8');
  before(async () => { m = await laad('dobbel3d.js'); fx = await laad('dobbel-effect.js'); });

  it('elk schadetype heeft een effect, en elk effect zijn tekening', () => {
    for (const t of ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder', 'healing']) {
      const w = fx.EFFECT[m.schadeVoor(`3d6 ${t} damage`)];
      assert.ok(w, t);
      const blok = (naam) => bron.slice(bron.indexOf(`const ${naam} = {`), bron.indexOf('\n};', bron.indexOf(`const ${naam} = {`)));
      for (const [veld, waar] of [['vlek', 'VLEK'], ['onder', 'DOE'], ['boven', 'DOE'], ['spoor', 'SPOOR']]) {
        if (w[veld]) assert.match(blok(waar), new RegExp(`\\n  ${w[veld]}\\(`), `${t}: ${w[veld]}`);
      }
    }
    assert.strictEqual(m.schadeVoor('1d20 Dexterity save'), '');
  });

  it('het type van de schade wint van de naam van de spreuk', () => {
    assert.strictEqual(m.schadeVoor('cold Fire Shield'), 'cold');
    const a = app.indexOf('    rollFlash(');
    assert.match(app.slice(a, app.indexOf('\n    },', a)), /`\$\{r\.label\} \$\{label\}`/);
  });

  it('het effect begint waar en wanneer een steen de tafel raakt', () => {
    const [s] = m.simuleer([{ vorm: 6, waarde: 4 }], { x: 3, y: 4 }, reeks(5));
    assert.ok(s.hits.length > 0);
    for (const h of s.hits) {
      const { pos } = s.baan[Math.min(s.baan.length - 1, Math.round(h.t * 60))];
      assert.ok(pos[2] < 2.1, 'op tafel, niet in de lucht');
      assert.ok(Math.hypot(pos[0] - h.pos[0], pos[1] - h.pos[1]) < 0.5, 'op die plek');
      assert.ok(h.kracht > 0 && h.kracht <= 1);
    }
  });

  it('subclass, steen en effect staan in de app, in die volgorde', () => {
    const op = ['dobbel-subklassen', 'dobbel3d', 'dobbel-effect'].map(f => app.indexOf(`import './${f}.js?v=`));
    assert.ok(op.every(i => i > 0) && op[0] < op[1], 'dobbel3d leest de subclasses als hij laadt');
    assert.match(app, /_dobbel3d\?\.wie\(charId, .*playerProfile\.subclass/);
  });
});
