const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');
const kaal = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// **De editor was een lijst keuzelijsten geworden.** Een feature met vier
// benefits is zestien velden naast elkaar, en dan lees je niet meer wát er
// staat — zo werd het ook gemeld. Een rij die al iets zegt staat daarom dicht,
// met de zin die `deelTekst()` er zelf van maakt; aanraken klapt hem open.
describe('Een benefitrij staat dicht als hij iets zegt', () => {
  const rv = lees('public/js/render-vaardigheden.js');
  const css = kaal(lees('public/css/theme.css'));

  it('beslist op de zin, niet op het aantal velden', async () => {
    const G = await import('../public/js/geeft.js');
    const a = rv.indexOf('const _rijZegtIets = (d) =>');
    assert.ok(a > 0, '_rijZegtIets staat niet meer waar het stond');
    const eind = rv.indexOf('const _rijDicht', a);
    const blok = rv.slice(a, rv.indexOf(';', rv.indexOf('_LEGE_ZIN = new Set')) + 1);
    const zand = { geeftDeelTekst: G.deelTekst };
    vm.runInNewContext(`${blok}\nthis.f = _rijZegtIets;`, zand);
    assert.ok(eind > a, '_rijDicht staat niet meer onder _rijZegtIets');

    // Een ingevulde rij zegt iets en mag dus dicht.
    assert.strictEqual(zand.f({ soort: 'resistance', schade: 'Fire' }), true);
    assert.strictEqual(zand.f({ soort: 'worp', worp: '1d6', schade: 'Fire' }), true);
    // **Een lege rij niet.** Die valt bij `deelTekst` terug op een algemeen
    // woord ("een worp"), en dat is een plaatshouder en geen samenvatting —
    // dichtklappen zou hem onvindbaar maken.
    assert.strictEqual(zand.f({ soort: 'worp' }), false, 'een lege worp klapt dicht');
    assert.strictEqual(zand.f({ soort: 'zintuig' }), false, 'een leeg zintuig klapt dicht');
    assert.strictEqual(zand.f({ soort: 'lichaam' }), false, 'een lege lichaamsregel klapt dicht');
  });

  it('toont dezelfde zin als het kaartje, en kan nog weg', () => {
    const i = rv.indexOf('if (_rijDicht(d, sleutel)) {');
    assert.ok(i > 0, 'de dichte rij wordt niet getekend');
    const blok = rv.slice(i, i + 1400);
    assert.match(blok, /geeftDeelTekst\(d\)/,
      'de dichte rij verzint zijn eigen zin in plaats van die van het kaartje te gebruiken');
    assert.match(blok, /vd-rij-dicht/);
    // Weghalen moet kunnen zonder eerst open te klappen — maar die klik mag
    // de rij niet óók openen.
    assert.match(blok, /event\.stopPropagation\(\);window\.vaardigheden\.\$\{sub \? 'variantGeeftWeg' : 'geeftWeg'\}/,
      'de prullenbak klapt de rij ook open');
    // En op welk level het komt blijft zichtbaar: dat staat niet in de zin.
    assert.match(blok, /vd-rij-vanaf/);
  });

  // **Open en dicht is één knop.** De eerste versie kon alleen openen: je
  // klapte een rij uit, vulde hem in, en hij bleef de rest van je bewerkbeurt
  // open staan. Elke ándere rij vatte zichzelf samen in een zin, deze ene
  // niet — en dat las als "hij is niet opgeslagen". Zo werd het gemeld. Het
  // dichtgaan ís de bevestiging: in die zin staat wat er bewaard is.
  it('kan ook weer dicht', () => {
    const a = rv.indexOf('function _geeftRijToggle(');
    assert.ok(a > 0, 'er is geen toggle, alleen een opener');
    const blok = rv.slice(a, rv.indexOf('\n}', a) + 2);
    assert.match(blok, /if \(_geeftOpen\.has\(sleutel\)\) _geeftOpen\.delete\(sleutel\); else _geeftOpen\.add\(sleutel\);/,
      'hij kan de rij niet meer dichtdoen');
    assert.match(blok, /_editorLees\(\);/, 'wat je net in een ander veld tikte gaat verloren');
    // En er is een knop voor, want een open rij heeft geen klikbaar vlak meer.
    assert.match(rv, /title="Deze regel dichtklappen/, 'de open rij heeft geen dichtknop');
    // Alleen waar het iets oplevert: een rij die nog niets zegt klapt toch
    // niet dicht, en dan is die knop een belofte die hij niet waarmaakt.
    const i = rv.indexOf('title="Deze regel dichtklappen');
    assert.match(rv.slice(Math.max(0, i - 200), i), /_rijZegtIets\(d\) \?/,
      'de dichtknop staat er ook bij een rij die nog niets zegt');
  });

  it('opent een verse rij, en vergeet de stand bij het volgende kaartje', () => {
    assert.match(rv, /_geeftOpen\.add\(String\(l\.length\)\);/,
      'een nieuwe benefit klapt meteen dicht als "Strength +1"');
    assert.match(rv, /_geeftOpen\.clear\(\); _mitsOpen\.clear\(\); _spreukExtraOpen\.clear\(\);/,
      'de beeldstand blijft hangen tussen twee kaartjes door');
    // Allebei de ingangen lopen via dezelfde toggle, die eerst leest — anders
    // is wat je net in een ander veld tikte weg zodra je een rij openklapt.
    assert.match(rv, /geeftRijOpen\(i\) \{ _geeftRijToggle\(String\(i\)\); \}/);
    assert.match(rv, /variantGeeftOpen\(i, j, gi\) \{ _geeftRijToggle\(`\$\{i\}\.\$\{j\}\.\$\{gi\}`\); \}/);
  });

  // **Wat de dichte rij laat zien, moet kloppen** — dat is het hele punt: de
  // zin die je hier leest is dezelfde die de speler straks ziet. De eerste
  // keer dat dit op productie stond, las Autognome · Mechanical Nature
  // "immunity voor Disease damage": ziekte is geen schadesoort. Zo'n fout zat
  // er al, alleen zag je hem niet tussen de keuzelijsten.
  it('plakt "damage" alleen achter een echte schadesoort', async () => {
    const G = await import('../public/js/geeft.js');
    assert.strictEqual(G.deelTekst({ soort: 'immunity', schade: 'Poison' }), 'immunity voor Poison damage');
    assert.strictEqual(G.deelTekst({ soort: 'immunity', schade: 'Disease' }), 'immunity voor Disease');
    assert.strictEqual(G.deelTekst({ soort: 'immunity' }), 'immunity');
    // De dertien van de PHB zijn de maat; een eigen soort van de campagne
    // krijgt het woord niet, en dat is de veilige kant.
    assert.ok(G.SCHADESOORTEN.includes('Poison') && !G.SCHADESOORTEN.includes('Disease'));
  });

  // **Een lange zin mag de rij niet uit zijn paneel duwen.** De rij is een
  // item in een grid, en een grid-item staat standaard op `min-width: auto`:
  // het weigert smaller te worden dan zijn inhoud. Met een zin op `nowrap`
  // erin liep de hele rij buiten beeld — tekst, achtergrond én prullenbak. Zo
  // werd het gemeld bij Order's Resilience, waarvan de zin zijn hele bijzin
  // meedraagt.
  it('knipt een lange zin af in plaats van het paneel uit te rekken', () => {
    const regel = css.slice(css.indexOf('.vd-geeft-rij.vd-rij-dicht {'),
                            css.indexOf('}', css.indexOf('.vd-geeft-rij.vd-rij-dicht {')));
    assert.match(regel, /min-width:\s*0/, 'de rij mag niet krimpen en duwt dus het paneel open');
    const zin = css.slice(css.indexOf('.vd-rij-zin {'), css.indexOf('}', css.indexOf('.vd-rij-zin {')));
    assert.match(zin, /text-overflow:\s*ellipsis/, 'een lange zin wordt niet afgekapt');
    assert.match(zin, /min-width:\s*0/);
    // En wat wegvalt staat in de tooltip — juist het eind van zo'n zin is de
    // voorwaarde, en dat is het deel dat ertoe doet.
    assert.match(rv, /<span class="vd-rij-zin" title="\$\{esc\(geeftDeelTekst\(d\)\)\}">/,
      'de volledige zin staat nergens');
  });

  it('heeft opmaak, en die staat onderaan', () => {
    assert.ok(css.includes('.vd-geeft-rij.vd-rij-dicht {'), 'de dichte rij heeft geen opmaak');
    assert.ok(css.includes('.vd-rij-zin {'), 'de zin heeft geen opmaak');
    // `.vd-eis-rij` staat hoger in het bestand; een even specifieke regel zou
    // op volgorde verliezen. Vandaar twee klassen én onderaan.
    const posBasis = css.indexOf('.vd-eis-rij {');
    const posDicht = css.indexOf('.vd-geeft-rij.vd-rij-dicht {');
    assert.ok(posBasis === -1 || posDicht > posBasis,
      'de regel staat vóór .vd-eis-rij en verliest dus op volgorde');
  });
});
