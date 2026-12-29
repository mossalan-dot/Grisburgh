// Bewaakt de afspraak uit .herberg-content: 460px is de maat van een
// dienstpaneel, en wie afwijkt zet de reden erbij. Zonder die markering komt
// er ongemerkt een vierde breedte bij en lopen de schermen uiteen.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

describe('Dienstpanelen houden één maat', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'css', 'theme.css'), 'utf8');

  it('houdt 460px als standaard', () => {
    const m = css.match(/\.herberg-content \{[^}]*max-width:\s*(\d+)px/);
    assert.ok(m, '.herberg-content hoort een max-width te hebben');
    assert.strictEqual(m[1], '460');
  });

  it('laat de romp van een dienst zijn eigen breedte uitleggen', () => {
    // Sinds diensten.js is er nog één afwijking: `.dv-ruimte`, voor alle diensten samen.
    const regel = css.match(/\n\.dv\.herberg-scene \.dv-ruimte\.herberg-content \{[^}]*max-width:\s*\d+px[^}]*\}/);
    assert.ok(regel, '.dv-ruimte hoort een eigen breedte te hebben');
    assert.match(regel[0], /breder: zie \.herberg-content/);
  });

  it('bouwt nergens nog een dienst buiten de romp om', () => {
    // Een eigen `herberg-content` in app.js is een scherm dat uit de pas gaat lopen.
    // Alleen het wachten (skelet) staat daar nog, en dat hoort in diensten.js te landen.
    const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');
    const eigen = [...app.matchAll(/<div class="[^"]*herberg-content[^"]*"/g)].map(x => x[0]);
    assert.deepStrictEqual(eigen.filter(x => !/dv-ruimte/.test(x)), []);
  });
});

// Elke dienst opent met dezelfde vijf regels: naam, eigenaarskaartje,
// locatiekaartje, achtergrond, begroeting. Ze stonden ooit alle zes anders —
// eigen labels, eigen volgorde, de een met een locatie en de ander niet. Die
// kop komt nu uit één helper; deze toets bewaakt dat er geen dienst buiten om
// zijn eigen kop gaat bouwen.
describe('Dienstpanelen openen allemaal hetzelfde', () => {
  const dm = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'dm-panel.js'), 'utf8');
  // Eén plek, één NPC, één deur: deze vijf hebben een eigenaar, een adres en
  // een begroeting, en delen daarom dezelfde kop.
  const DIENSTEN = [
    ['_renderHerbergSettings', 'hb'],
    ['_renderTweespaltDM',     'ts'],
    ['_renderGockSettings',    'gock'],
    ['_renderUrsulaSettings',  'ursula'],
    ['_renderMagizooSettings', 'magizoo'],
  ];
  // Tempels en Markt zijn **overzichten**: er vallen meerdere plekken onder.
  // Een opperpriester of één achtergrond zou daar een leugen zijn — dat hoort
  // bij de god, respectievelijk bij de winkel.
  const OVERZICHTEN = [['_renderTempelSettings', 'tempel'], ['_renderMarktSettings', 'markt']];

  // De body van een functie, van zijn naam tot de volgende `async function`.
  const romp = (naam) => {
    const start = dm.indexOf(`async function ${naam}(`);
    assert.ok(start >= 0, `${naam} bestaat niet meer`);
    // Tot de volgende functie op het hoogste niveau, welke vorm die ook heeft.
    const kandidaten = ['\nasync function ', '\nfunction ', '\nwindow.']
      .map(k => dm.indexOf(k, start + 10)).filter(i => i > 0);
    const eind = kandidaten.length ? Math.min(...kandidaten) : -1;
    return dm.slice(start, eind < 0 ? dm.length : eind);
  };

  for (const [fn, sleutel] of DIENSTEN) {
    it(`${sleutel} bouwt zijn kop met _dienstKopHtml`, () => {
      const body = romp(fn);
      assert.match(body, new RegExp(`_dienstKopHtml\\(\\{\\s*\\n?\\s*sleutel: '${sleutel}'`),
        `${fn} hoort zijn kop uit de gedeelde helper te halen`);
    });

    it(`${sleutel} heeft geen eigen keuzelijst voor portret of achtergrond meer`, () => {
      const body = romp(fn);
      assert.ok(!/-portret-select/.test(body), `${fn} heeft nog een portret-keuzelijst`);
      assert.ok(!/-backdrop-select/.test(body), `${fn} heeft nog een backdrop-keuzelijst`);
    });
  }

  for (const [fn, sleutel] of OVERZICHTEN) {
    it(`${sleutel} is een overzicht en heeft geen eigenaar of adres`, () => {
      const body = romp(fn);
      assert.ok(!/_dienstKopHtml/.test(body), `${fn} hoort géén dienstkop te hebben: het is een overzicht`);
      assert.ok(!/-eigenaar/.test(body),  'een overzicht heeft geen eigenaarskaartje');
      assert.ok(!/-locatie'/.test(body),  'een overzicht heeft geen locatiekaartje');
      assert.ok(!/-groettafel/.test(body), 'een overzicht heeft geen begroeting');
    });
  }

  it('leest de kopvelden overal met _dienstKopLees', () => {
    for (const fn of ['_hbSave', '_tsSettingsSave', '_gockSettingsSave',
                      '_ursulaSettingsSave', '_magizooSettingsSave']) {
      const start = dm.indexOf(`window.${fn} = async`);
      assert.ok(start >= 0, `${fn} bestaat niet meer`);
      const body = dm.slice(start, dm.indexOf('\n};', start));
      assert.match(body, /_dienstKopLees\(/, `${fn} leest de kopvelden niet uit de helper`);
    }
  });
});
