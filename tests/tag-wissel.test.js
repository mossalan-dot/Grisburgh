const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'); const path = require('path');
const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Vier tekens naast elkaar maken een tegel van 150 px druk.** Opengeklapt is
// er ruimte; dicht wisselen ze elkaar af, één per twee seconden. Alleen de
// horizontale rij: de actiepillen staan eronder in een kolom en die blijven
// staan — wat het kost wil je altijd zien, en een kolom kost geen breedte.
describe('De tekens wisselen op een kleine tegel', () => {
  const css = lees('public/css/theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const rv  = lees('public/js/render-vaardigheden.js');

  it('geeft de rij haar aantal en elk teken zijn plek mee', () => {
    // Een keyframe kan niet rekenen met een variabele, dus het aantal moet als
    // attribuut mee; de plek wordt de vertraging.
    assert.match(rv, /data-n="\$\{tags\.length\}"/, 'het aantal gaat niet mee');
    assert.match(rv, /style="--tag-i:\$\{i\}"/, 'een teken kent zijn plek in de rij niet');
  });

  it('wisselt alleen dicht, en alleen wat horizontaal staat', () => {
    assert.match(css, /\.vaardig-card\.tegel:not\(\.tegel--open\) \.vaardig-card-tags\[data-n="3"\] > \.vaardig-tag,/,
      'de wissel hangt niet aan de dichte tegel');
    // **Ook de rij bínnen één actiegroep.** Een Ability Check met History én
    // Medicine (Arcane Undertaker) zet twee pillen naast elkaar; twintig
    // acties in de campagne hebben er meer dan één. Zo werd het gemeld.
    assert.match(css, /\.vaardig-actie-groep\[data-n="3"\] > \.vaardig-actie-pil \{\s*animation: vd-tagwissel-3/,
      'de pillen binnen een actiegroep wisselen niet — die staan horizontaal');
    assert.match(rv, /class="vaardig-actie-groep" data-n="\$\{lijst\.length\}"/,
      'de actiegroep geeft zijn aantal niet mee');
    // De kolom eromheen blijft staan: wat het kost wil je altijd zien.
    assert.ok(!/vaardig-card-acties\[data-n/.test(css),
      'de kolom met actiegroepen wisselt mee — die staat verticaal');
  });

  it('houdt de maat van één teken, zodat de tegel niet springt', () => {
    // **Het eerste blijft in de flow, de rest ligt erop.** Zo houdt de rij de
    // maat van één teken zonder dat die maat hardgecodeerd staat — een
    // actiepil is breder dan een tag.
    assert.match(css, /\.vaardig-actie-groep\[data-n\]:not\(\[data-n="1"\]\) \{\s*position: relative;/,
      'de rij is geen anker — dan springen de pillen naar de hoek van de tegel');
    assert.match(css, /> \.vaardig-tag:not\(:first-child\),[\s\S]{0,160}position: absolute; inset: 0;/,
      'de tekens liggen niet op elkaar, of het eerste ligt er ook op');
  });

  it('laat één teken tegelijk zien', () => {
    // Bij n tekens is elk 1/n van de ronde zichtbaar; samen precies één.
    // Een keyframe-blok heeft geneste accolades, dus knippen op index in
    // plaats van een regex met `[^}]*` — die stopt bij de eerste binnenste.
    for (const [n, zicht] of [[2, '50.0%'], [3, '33.333%'], [4, '25.0%']]) {
      const i = css.indexOf(`@keyframes vd-tagwissel-${n} {`);
      assert.ok(i > 0, `keyframes voor ${n} tekens ontbreken`);
      const blok = css.slice(i, css.indexOf('\n}', i));
      assert.ok(blok.includes(`0%, ${zicht} { opacity: 1; }`),
        `${n} tekens tonen niet 1/${n} van de tijd: ${blok.replace(/\s+/g, ' ')}`);
      assert.ok(blok.includes('opacity: 0;'), `${n} tekens verdwijnen nooit`);
    }
  });

  it('staat stil als iemand minder beweging wil', () => {
    // Versiering bij iets wat je ook in één oogopslag mag lezen: dan staan ze
    // naast elkaar in plaats van verstopt achter een animatie die niet speelt.
    const rm = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    assert.match(rm, /> \.vaardig-tag,[\s\S]{0,160}position: static; animation: none; opacity: 1;/,
      'met minder beweging blijft er één teken zichtbaar en zijn de rest weg');
    assert.match(rm, /\.vaardig-actie-groep\[data-n\] > \.vaardig-actie-pil/,
      'de actiepillen blijven bewegen met minder beweging aan');
  });
});
