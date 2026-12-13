const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Eén blok, twee flexrichtingen.** De extra's bij een spreuk (waarmee je
// hem cast, en de acht voorwaardevinkjes) hangen op twee plekken: onder een
// **benefit**rij, die in rij-richting loopt, en sinds 7 dec ook onder een
// **Option**rij, die `flex-direction: column` is. Daar stond `flex: 1 0 100%`
// op: in een rij is dat "de volle breedte, dus een eigen regel", in een kolom
// is het "de volle hóógte". Gemeten op productie: de Option-rij werd 230px
// terwijl er 352px in zat, en de twee velden eronder tekenden dwars door de
// knoppenbalk en het kopje AFBEELDING heen.
describe('De spreukextra past in allebei zijn rijen', () => {
  // **Eerst het commentaar eruit.** Een toelichting noemt de declaratie waar
  // hij over gaat — hier staat letterlijk "geen flex: 1 0 100%" in — en dan
  // slaat een scan op de tekst aan op zijn eigen uitleg. Zelfde val als bij de
  // bewaker op knopklassen.
  const css = lees('public/css/theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const rv  = lees('public/js/render-vaardigheden.js');

  const regel = (selector) => {
    const i = css.indexOf(`\n${selector} {`);
    assert.ok(i > 0, `${selector} staat niet meer in theme.css`);
    return css.slice(i, css.indexOf('}', i));
  };

  it('hangt echt onder allebei de soorten rij', () => {
    // Zou hij nog maar op één plek staan, dan mag de regel hieronder weer
    // simpeler — en dan hoort deze toets weg in plaats van groen te blijven.
    const inBenefit = /vd-spreukextra/.test(rv.slice(rv.indexOf("if (f === 'spreukextra')"),
                                                    rv.indexOf("if (f === 'spreukextra')") + 900));
    assert.ok(inBenefit, 'de benefitrij tekent hem niet meer');
    const i = rv.indexOf("k.soort === 'spell' && _keuzeVwOpen(k, i)");
    assert.ok(i > 0, 'de Option-rij tekent hem niet meer');
    assert.match(rv.slice(i, i + 200), /vd-spreukextra/);
  });

  it('en die twee lopen niet in dezelfde richting', () => {
    assert.match(regel('.vd-keuze-rij'), /flex-direction:\s*column/,
      'de Option-rij is geen kolom meer — dan mag de regel hieronder weer anders');
  });

  it('dus geen procentuele flex-basis op het blok', () => {
    const r = regel('.vd-spreukextra');
    assert.ok(!/flex:[^;]*\b\d+%/.test(r),
      'een flex-basis in procenten betekent in een kolom de hóógte: de rij wordt te kort en de velden eronder lopen door de knoppen heen');
    assert.match(r, /width:\s*100%/, 'zonder volle breedte staat hij in de benefitrij niet meer op een eigen regel');
  });
});
