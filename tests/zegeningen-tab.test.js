// **Twee dingen die bij de verbouwing van het archief zijn blijven liggen**,
// allebei gemeld (30 dec 2026).
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

describe('Zegeningen & Gunsten', () => {
  const kb = lees('public/js/kaartenbak.js');
  const rc = lees('public/js/render-campagne.js');

  it('staat in de tabbalk die het uitklapmenu verving', () => {
    // Hij stond in het oude `app-nav`-menu. Dat menu opent niet meer (gemeten:
    // het item is 0×0 en `elementFromPoint` vindt het niet), en in de nieuwe
    // `kb-tabs` was hij niet meegekomen — dus nergens meer te bereiken.
    assert.match(kb, /id: 'zegeningen',\s+label: 'Zegeningen & Gunsten'/,
      'de tab staat niet in de balk');
    // Hij is géén eigen sectie maar Voorwerpen met het filter gezet, dus de
    // schakelaar moet hem afvangen vóór `switchSection`.
    const naar = rc.slice(rc.indexOf('  naar(id) {'), rc.indexOf('  wis(type) {'));
    assert.match(naar, /if \(id === 'zegeningen'\) return window\._naarZegeningen\(\);/,
      'een klik op de tab probeert naar een sectie te schakelen die niet bestaat');
  });

  it('telt zijn eigen kaartjes en licht op als je erin staat', () => {
    assert.match(rc, /telling\.zegeningen = zegen\.length;/, 'de tab toont geen aantal');
    // **Oplichten als het filter precies dit is.** Anders sta je in de
    // zegeningen terwijl de balk "Voorwerpen" aanwijst.
    assert.match(rc, /nu: inZegen \? 'zegeningen' : nu/, 'de tab licht niet op');
    // Eén lijst voor wat eronder valt: de ingang zet dit filter en de balk
    // leest het terug. Twee lijstjes lopen uiteen.
    assert.match(rc, /const _GODDELIJK = new Set\(\['Blessing', 'Boon'\]\)/, 'geen gedeelde lijst');
    // Het páár staat maar op één plek: de ingang en de balk lezen allebei de set.
    // (Blessing los komt elders ook voor — als itemType, in de filterchips.)
    assert.strictEqual((rc.match(/'Blessing', 'Boon'/g) || []).length, 1,
      'de lijst met wat goddelijk is staat op meer dan één plek');
    // Vijf lezers: de ingang, de twee filters die ze juist wéghouden uit
    // Voorwerpen, de telling en het oplichten. Tel ze niet — een zesde lezer
    // erbij is geen fout; een tweede lijst wel, en dat vangt de regel hierboven.
    for (const re of [/set\.clear\(\); for \(const x of _GODDELIJK\)/,
                      /filtered\.filter\(e => !_GODDELIJK\.has/,
                      /_GODDELIJK\.has\(e\?\.data\?\.itemType\)\) : \(entities\[type\]/]) {
      assert.match(rc, re, 'een lezer gaat buiten de gedeelde lijst om');
    }
  });
});

describe('Een harde return', () => {
  it('wordt een witregel in lopende tekst', () => {
    // `mdToHtml()` maakt van elke \n een <br>, en dan staat de volgende regel
    // er strak onder: je typt een enter en ziet geen alinea.
    const css = lees('public/css/theme.css');
    const blok = css.slice(css.indexOf('Een harde return is een witregel'));
    assert.match(blok, /display: block;/, 'een gewone <br> kan geen marge dragen');
    assert.match(blok, /margin-bottom: \.5em;/, 'er komt geen ruimte onder de regel');
    for (const k of ['.tegel-tekst br', '.prog-detail-desc br', '.fmt-voorbeeld br']) {
      assert.ok(blok.includes(k), `${k} krijgt de ruimte niet`);
    }
    // En niet overal: in een kop of een tabelcel is een afbreking geen alinea.
    assert.ok(!/^br \{/m.test(css), 'de regel geldt voor elke <br> in de app');
  });
});
