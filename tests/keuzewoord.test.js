// **Hoe een openstaande keuze heet, stond drie keer — en liep uiteen.**
//
// `_SLOT_WOORD` in app.js (de herinnering na een level-up), `_SOORT_WOORD` in
// render-progressie.js (de kop boven een keuzeslot) en een naamloos lijstje in
// personage-maken.js zeiden alle drie hetzelfde, maar niet precies: de een
// kende `vrij`, de ander `feat` en `ability`. En ze stonden in het Nederlands
// ("gereedschap", "spreuk", "taal"), terwijl een PHB-term Engels blijft —
// zo gemeld, nadat hetzelfde in de feat-editor was rechtgezet.
//
// Eén lijst in geeft.js dus, met het meervoud erbij in plaats van een `+ 's'`
// achter het woord: dat gaf "variants" waar "vormen" hoort.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');
const GEBRUIKERS = ['public/js/app.js', 'public/js/render-progressie.js',
                    'public/js/personage-maken.js'];

describe('Eén lijst voor hoe een keuze heet', () => {
  it('geeft PHB-termen in het Engels en de rest in het Nederlands', async () => {
    const G = await import('../public/js/geeft.js');
    assert.equal(G.keuzeWoord('tool'), 'Tool');
    assert.equal(G.keuzeWoord('spell'), 'Spell');
    assert.equal(G.keuzeWoord('language'), 'Language');
    assert.equal(G.keuzeWoord('ability'), 'Ability Score');
    // Een vorm en een vrije keuze zijn van ons, geen PHB-term.
    assert.equal(G.keuzeWoord('variant'), 'vorm');
    assert.equal(G.keuzeWoord('vrij'), 'keuze');
  });

  it('kent een echt meervoud, geen s erachter', async () => {
    const G = await import('../public/js/geeft.js');
    assert.equal(G.keuzeWoord('variant', 2), 'vormen', '"variants" is geen Nederlands');
    assert.equal(G.keuzeWoord('ability', 2), 'Ability Scores');
    assert.equal(G.keuzeWoord('tool', 3), 'Tools');
    assert.equal(G.keuzeWoord('vrij', 2), 'keuzes');
  });

  it('noemt een onbekende soort nooit bij zijn sleutel', async () => {
    const G = await import('../public/js/geeft.js');
    // Anders leest een speler `castability` op zijn blad.
    assert.equal(G.keuzeWoord('castability'), 'keuze');
    assert.equal(G.keuzeWoord(undefined), 'keuze');
    assert.equal(G.keuzeWoord('', 2), 'keuzes');
  });

  it('staat nergens nog een tweede keer', () => {
    for (const f of GEBRUIKERS) {
      const s = lees(f);
      assert.ok(!/_SLOT_WOORD|_SOORT_WOORD/.test(s), `${f} heeft nog een eigen lijst`);
      assert.ok(!/tool: 'gereedschap'/.test(s), `${f} noemt een Tool nog gereedschap`);
      assert.match(s, /import \{[^}]*keuzeWoord[^}]*\} from '\.\/geeft\.js\?v=\d+'/,
        `${f} haalt het woord niet uit de gedeelde lijst`);
    }
  });

  it('bouwt het meervoud niet meer zelf op', () => {
    // `${woord}s` was de oude vorm; die hoort nergens meer te staan, anders
    // komt er "Toolss" uit zodra iemand de lijst goed gebruikt.
    for (const f of GEBRUIKERS) {
      assert.ok(!/\$\{(?:wat|woord)\}s/.test(lees(f)), `${f} plakt er nog een s achter`);
      assert.ok(!/over === 1 \? '' : 's'/.test(lees(f)), `${f} plakt er nog een s achter`);
    }
  });

  it('is één bestand met één versie', () => {
    // Twee `?v=` van hetzelfde bestand zijn twee module-instanties met eigen
    // state, en ze omzeilen de cache-busting.
    const versies = new Set();
    for (const f of fs.readdirSync(path.join(W, 'public/js'))) {
      if (!f.endsWith('.js')) continue;
      for (const m of lees(`public/js/${f}`).matchAll(/\.\/geeft\.js\?v=(\d+)/g)) versies.add(m[1]);
    }
    assert.equal(versies.size, 1, `geeft.js wordt met ${versies.size} versies opgehaald: ${[...versies]}`);
  });
});
