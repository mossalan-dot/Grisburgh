const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Koppelen en kopiëren zijn twee dingen, en de app moet ze allebei kunnen.**
// Twee kaartjes die hetzelfde moeten blíjven zeggen koppel je met een naam:
// een Uses-teller op zijn naam, een Option op zijn label — dan groeit de een
// met de ander mee. Maar vaak wil je "zoiets als dat andere" en daarna je
// eigen gang gaan, en dan is een koppeling juist in de weg.
describe('Overnemen van een ander kaartje', () => {
  const rv = lees('public/js/render-vaardigheden.js');

  it('staat als knop bij de andere knoppen', () => {
    assert.match(rv, /window\.vaardigheden\.overnemenOpen\(\)/, 'er is geen knop');
    assert.match(rv, /overnemenOpen\(\) \{/, 'de handler ontbreekt');
    assert.match(rv, /overnemenDoen\(\) \{/);
  });

  it('neemt de drie dingen mee die bij een kaartje horen, en niets meer', () => {
    const i = rv.indexOf('overnemenDoen() {');
    const blok = rv.slice(i, rv.indexOf('\n  },', i));
    for (const veld of ['geeft', 'keuze', 'geeftSpreuk']) {
      assert.ok(blok.includes(`_edit.${veld} =`), `${veld} wordt niet overgenomen`);
    }
    // **Niet de naam, de tekst, het beeld of het level**: dat is wat dít
    // kaartje eigen maakt. Een kopie die ook de naam meeneemt is geen kopie
    // maar een tweede exemplaar.
    for (const veld of ['naam', 'desc', 'img', 'level']) {
      assert.ok(!new RegExp(`_edit\\.${veld}\\s*=`).test(blok), `${veld} hoort niet mee te komen`);
    }
    // **Een diepe kopie.** Zonder dat deelt het nieuwe kaartje zijn rijen met
    // het oude, en wijzigt één bewerking er stilletjes twee.
    assert.match(blok, /JSON\.parse\(JSON\.stringify\(/, 'de rijen worden gedeeld in plaats van gekopieerd');
  });

  it('leest een keuze in allebei zijn vormen', () => {
    // `keuze` is één blok óf een lijst blokken; wie alleen de lijstvorm leest
    // neemt bij de helft van de kaartjes niets over.
    assert.match(rv, /const _keuzeBlokkenVan = \(x\) =>/, 'er is geen normalisatie');
    assert.match(rv, /_keuzeBlokkenVan\(bron\)/);
  });
});

// **De oproepknop hoort op het kaartje dat hem geeft.** Hij stond alleen in
// het summonsblok onderaan het spelerstabblad — daar moet je hem gaan zoeken,
// en je leest juist de feature.
describe('De oproepknop op een feature', () => {
  const rp = lees('public/js/render-progressie.js');
  const sm = lees('public/js/summons.js');
  const css = lees('public/css/theme.css').replace(/\/\*[\s\S]*?\*\//g, '');

  it('staat op de tegel van de feature die hem geeft', () => {
    assert.match(rp, /d\?\.soort === 'oproep'/, 'de tijdlijn kent de benefit niet');
    assert.match(rp, /window\.summons\?\.roepOpVanKaart\(/, 'de knop doet niets');
    assert.match(rp, /\$\{worpHtml\}\$\{oproepHtml\}/, 'de knop wordt niet getekend');
    assert.ok(css.includes('.card-damage-pill--oproep'), 'de knop heeft geen eigen kleur');
  });

  it('zoekt zijn aanbod op in plaats van de sleutel na te bouwen', () => {
    const i = sm.indexOf('async function roepOpVanKaart(');
    assert.ok(i > 0, 'de ingang ontbreekt');
    const blok = sm.slice(i, sm.indexOf('\n}', i));
    // De sleutel van zo'n aanbod (`kaart:<class>|<feature>|<wezen>`) wordt op
    // de server gemaakt; hem hier nabouwen zou een tweede plek zijn die die
    // vorm kent, en die lopen uiteen.
    assert.ok(!/kaart:/.test(blok), 'de knop bouwt de sleutel zelf na');
    assert.match(blok, /_stand\.aanbod\.filter/, 'hij kijkt niet in het aanbod');
    // Twee kaartjes kunnen hetzelfde wezen oproepen; dan beslist de naam van
    // de feature welke het is.
    assert.match(blok, /String\(x\.geeft \|\| ''\)\.toLowerCase\(\) === via/);
    assert.match(sm, /roepOpVanKaart,/, 'hij staat niet op window.summons');
  });
});
