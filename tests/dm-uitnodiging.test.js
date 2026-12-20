const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **De DM-uitnodiging was een zwarte pagina, en heeft nooit gewerkt.**
//
// Een beheerder maakt in Instellingen een link die één keer werkt; wie hem
// opent kiest zijn eigen wachtwoord en heeft daarna zijn eigen campagne. Dat
// werkte server-side prima — de overlay stond er zelfs, mét "Welkom" en het
// wachtwoordveld erin.
//
// Alleen: de code zet twee regels eerder `landing-open` op de body, en die
// klasse zet **alles** op `visibility: hidden` behalve een handvol elementen.
// Die uitzondering gaat op **id**, en de overlay had er geen. Hij verborg dus
// zichzelf. Gemeten op 20 dec 2026: `visibility: hidden`, inhoud aanwezig,
// scherm leeg.
describe('De DM-uitnodiging is zichtbaar', () => {
  const app = lees('public/js/app.js');
  const css = lees('public/css/theme.css');

  it('geeft de overlay een id, want de uitzondering gaat op id', () => {
    const i = app.indexOf("vak.className = 'uitnodiging-overlay'");
    assert.ok(i > 0, 'de overlay wordt niet meer zo gemaakt');
    assert.match(app.slice(Math.max(0, i - 400), i), /vak\.id = 'uitnodiging-overlay';/,
      'de overlay heeft geen id en valt dus onder de verbergregel');
  });

  it('spaart hem in de regel die de rest verbergt', () => {
    const regel = css.match(/body\.landing-open > \*:not\([^\n]*\{ visibility: hidden; \}/);
    assert.ok(regel, 'de verbergregel staat er niet meer zoals verwacht');
    assert.match(regel[0], /:not\(#uitnodiging-overlay\)/,
      'de uitnodiging wordt nog steeds verborgen door de klasse die hij zelf zet');
    // De andere drie horen er ook nog in te staan: die dragen dezelfde val.
    for (const id of ['#landing-overlay', '#landing-zoom', '#pm-overlay']) {
      assert.ok(regel[0].includes(`:not(${id})`), `${id} is uit de uitzondering gevallen`);
    }
  });

  it('zet de token niet in de adresbalk laten staan', () => {
    // Een link die één keer werkt hoort niet in een schermafbeelding of in de
    // geschiedenis te blijven staan.
    const i = app.indexOf("vak.id = 'uitnodiging-overlay'");
    assert.match(app.slice(Math.max(0, i - 600), i), /history\.replaceState\(null, '', schoon\)/,
      'de uitnodigingstoken blijft in de url staan');
  });
});
