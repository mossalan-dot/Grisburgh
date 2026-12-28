// **Drie dingen aan een opengeklapt kaartje**, alle drie gemeld vanaf een
// telefoon (28 dec 2026).
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

describe('Een opengeklapt kaartje', () => {
  const css = lees('public/css/theme.css');
  const rv = lees('public/js/render-vaardigheden.js');

  it('laat de merkenstrook niet op elk blad staan', () => {
    // De levelpenningen, de actiepil en de worp werden al verborgen zodra je
    // van het portret af bladert — ze liggen absoluut over de plaat en hingen
    // anders dwars door een alinea. De **merkenstrook** hoorde in dat rijtje
    // en stond er niet: op elk blad hetzelfde teken linksboven.
    for (const k of ['vaardig-card-nivs', 'vaardig-card-acties', 'vaardig-card-worpen', 'vaardig-merken']) {
      assert.ok(css.includes(`:not([data-blad="portret"]) .${k}`),
        `${k} blijft op een vervolgblad staan`);
    }
  });

  it('zet de afspeelknop van een schets onder de tekening', () => {
    // Hij lag rechtsboven over de lucht van het tafereel; onder de schets was
    // ruimte zat. Alleen op de tegel — in de medaillekast hoort hij te blijven
    // waar hij hangt.
    // Vanaf het blok zelf, niet vanaf de laatste vermelding — die is de
    // `.icon`-regel eronder, en dan mist de slice juist wat hij moet toetsen.
    const regel = css.slice(css.indexOf('.sf-tegel .mk-pop-knop > i {'));
    assert.match(regel, /bottom: 4px/, 'de knop hangt niet onderaan');
    assert.match(regel, /top: auto/, 'de oude bovenpositie staat er nog');
    assert.match(css, /\.sf-tegel \.mk-pop-knop \{ padding-bottom: 42px; \}/,
      'zonder ruimte eronder valt de knop over de tekening');
    // Ná de basisregel, anders wint die op volgorde — de val die in dit
    // bestand al vaker is opgeschreven.
    assert.ok(css.lastIndexOf('.sf-tegel .mk-pop-knop > i') > css.indexOf('.mk-pop-knop > i'),
      'de regel staat boven zijn basisregel en doet dus niets');
  });

  it('laat je tussen de bladen vegen', () => {
    // Op een telefoon zijn de bolletjes onderaan klein; vegen is daar het
    // gebaar dat je verwacht.
    assert.match(rv, /function _veegBinden\(el, key, aantal\)/, 'geen veegbinding');
    assert.match(rv, /window\._veegNavigatie\?\.\(el, \{/, 'het gedeelde veeghulpje wordt niet gebruikt');
    // **Zonder pijltjestoetsen**: die zijn in het Heldenboek al van het
    // bladeren door kaartjes, en twee betekenissen voor één toets is er één
    // te veel.
    const bind = rv.slice(rv.indexOf('function _veegBinden'), rv.indexOf('// ── Publieke API'));
    assert.match(bind, /toetsen: false/, 'de pijltjes krijgen een tweede betekenis');
    // De binding moet er eerst áf: de tegel wordt bij elk blad opnieuw
    // opgebouwd, dus anders stapelen de luisteraars zich op.
    assert.match(bind, /_veegAf\?\.\(\);/, 'de oude binding wordt niet losgemaakt');
    // En hij wordt na elk blad opnieuw gelegd, niet alleen bij het openen.
    assert.strictEqual((rv.match(/_veegBinden\(el, key, bladen\.length\)/g) || []).length, 2,
      'de binding wordt niet op allebei de momenten gelegd (openen én bladeren)');
    // Minder dan twee bladen: niets te vegen.
    assert.match(bind, /if \(!el \|\| aantal < 2\) return;/, 'hij bindt ook als er niets te bladeren valt');
  });
});
