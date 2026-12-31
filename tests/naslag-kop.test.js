// **Zes meldingen over hoe druk het Heldenboek werd** (31 dec 2026), plus de
// werkbank die wel openging maar waar je niets kon.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');
const css = () => lees('public/css/theme.css');

describe('De subclass-rij', () => {
  it('is één regel die schuift, met pijlen ernaast', () => {
    // Bij de Ranger liepen tien subclasses over vier regels en was het halve
    // scherm op voordat je één kaart zag.
    const n = lees('public/js/naslag.js');
    assert.match(n, /<div class="nb-subrij">/, 'de rij heeft geen bak om in te schuiven');
    assert.strictEqual((n.match(/class="nb-subrij-pijl"/g) || []).length, 2, 'er horen twee pijlen te staan');
    assert.match(n, /onscroll="window\._nb\.subPijlen\(this\)"/, 'de pijlen weten niet wanneer ze weg moeten');
    const c = css();
    const blok = c.slice(c.indexOf('De subclass-rij: één regel'));
    assert.match(blok, /\.nb-subrij \.nb-subs \{[^}]*flex-wrap: nowrap;/, 'de rij breekt nog af');
    assert.match(blok, /\.nb-subrij \.nb-subs \{[^}]*display: flex;/,
      'zonder display wint de oudere regel die er op een smal scherm drie rijen van maakt');
    assert.match(blok, /\.nb-subrij-pijl\.is-weg \{ opacity: 0; pointer-events: none; \}/,
      'een pijl die nergens heen gaat blijft klikbaar');
  });

  it('bladert bijna een breedte per tik, zodat je je plek houdt', () => {
    const vd = lees('public/js/render-vaardigheden.js');
    assert.match(vd, /rij\.scrollBy\(\{ left: kant \* Math\.max\(160, rij\.clientWidth \* \.8\)/,
      'hij springt niet mee met de breedte van de rij');
  });
});

describe('Het kompas', () => {
  it('staat in de zoekbalk en niet op een eigen regel', () => {
    const vd = lees('public/js/render-vaardigheden.js');
    assert.match(vd, /function _kompasHtml\(\)/, 'er is geen losse kompasrenderer');
    // In de strook hoort hij niet meer te staan — anders staat hij er twee keer.
    const strook = vd.slice(vd.indexOf('function _strookHtml()'), vd.indexOf('// Alles wat om het raster heen staat'));
    assert.ok(!/nb\.kompas\(/.test(strook), 'het kompas staat nog in de strook');
    assert.match(strook, /\['class', 'species', 'background'\]\.includes\(d\.id\)\) return '';/,
      'de strook geeft binnen een class nog iets terug');
    // En hij moet bij een hertekening meeveranderen; hij hangt nu in de balk.
    assert.match(vd, /const bak = balk\.querySelector\('\.nb-kompas-bak'\)/,
      'een andere class laat het kompas op de oude staan');
  });
});

describe('De knoppen onder een klassekaart', () => {
  it('liggen in een strook die zich vult, niet onder elkaar', () => {
    const vd = lees('public/js/render-vaardigheden.js');
    assert.match(vd, /\$\{extra\.trim\(\) \? `<div class="vk-knoppen">\$\{extra\}<\/div>` : ''\}/,
      'de knoppen zitten in geen enkele bak');
    const c = css();
    const blok = c.slice(c.indexOf('De knoppen onder een klassekaart staan naast elkaar'));
    assert.match(blok, /\.vk-knoppen \{[^}]*display: flex; flex-wrap: wrap;/,
      'een raster laat lege cellen over op de laatste regel');
    assert.match(blok, /flex: 1 1 118px;/, 'de knoppen rekken niet uit tot de rand');
    assert.match(blok, /margin: auto -17px 0;/, 'de strook zit niet meer aan de onderrand vast');
  });

  it('zegt een gedeelde aanhef maar één keer', () => {
    // De Warlock heeft vier lijsten die met "Eldritch Invocations: " beginnen.
    const vd = lees('public/js/render-vaardigheden.js');
    const bron = vd.slice(vd.indexOf('function _keuzeKort('), vd.indexOf('const _klassekeuzeKnoppen'));
    const ctx = { };
    vm.runInNewContext(`${bron}; out = _keuzeKort;`, ctx);
    const uit = ctx.out(['Eldritch Invocations',
      "Eldritch Invocations: Player's Handbook (2014)",
      "Eldritch Invocations: Xanathar's Guide to Everything",
      "Eldritch Invocations: Tasha's Cauldron of Everything"]);
    assert.deepStrictEqual(uit, ['Eldritch Invocations', "Player's Handbook (2014)",
      "Xanathar's Guide to Everything", "Tasha's Cauldron of Everything"]);
    // Eén lijst deelt niets en houdt dus zijn hele naam.
    assert.deepStrictEqual(ctx.out(['Blood Curses']), ['Blood Curses']);
    // Twee die toevallig allebei een dubbele punt hebben maar een andere kop ook.
    assert.deepStrictEqual(ctx.out(['Maneuvers: Battle Master', 'Runes: Rune Knight']),
      ['Maneuvers: Battle Master', 'Runes: Rune Knight']);
  });
});

describe('De werkbank in kijkstand', () => {
  const wb = lees('public/js/werkbank.js');

  it('laat je een plan leren, want anders kom je er nooit in', () => {
    // Gemeld: de werkbank gaat open maar je kunt niets aanklikken. Een plan
    // leren is een schrijfactie, en die wordt in een kijkstand tegengehouden —
    // dus bleef de bank leeg en viel er niets te bouwen.
    assert.match(wb, /function _kijkDoe\(weg, wat\)/, 'er is geen plek waar een kijkstand zijn keuze houdt');
    assert.match(wb, /if \(_h\?\.kijk\) return _kijkDoe\(weg, wat\);/, '_stuur gaat nog langs de server');
    assert.match(wb, /if \(_h\?\.kijk\) return wat;/, '_vraag laat de server nog keuren');
    const doe = wb.slice(wb.indexOf('function _kijkDoe('), wb.indexOf('/** Stuur iets op'));
    for (const re of [/wat\.plannen\) q\.plannen = wat\.plannen/, /weg === '\/bouw'/]) {
      assert.match(doe, re, 'een kijkstand kan dit niet onthouden');
    }
  });

  it('zet de bouwknop niet op slot omdat er geen party is', () => {
    // Een verzonnen personage heeft geen party, en daar hing de knop op.
    assert.match(wb, /\$\{kies \|\| \(!q\.party && !_h\.kijk\) \? ' disabled' : ''\}/,
      'zonder party blijft de knop uit, ook in een kijkstand');
    assert.match(wb, /Kijkstand — wat je hier bouwt wordt niet bewaard/,
      'er staat niet bij dat het een kijkstand is');
  });
});

describe('De lijst met Magic Item Plans', () => {
  it('noemt een plan bij zijn Engelse naam', () => {
    const wb = lees('public/js/werkbank.js');
    assert.match(wb, /placeholder="Zoek plans…"/, 'het zoekveld zegt nog iets anders');
    assert.match(wb, /teller\('plannen', 'Plans',/, 'de teller heet nog Plannen');
    assert.match(wb, /\['Jouw plans', mijn\]/, 'de kop boven je eigen plans klopt niet');
    // De sleutels in de data blijven Nederlands: hernoemen zou een migratie zijn.
    assert.match(wb, /q\.plannen/, 'het veld in de data is hernoemd; dat hoeft niet');
  });

  it('legt de rijen recht en zet de kop apart', () => {
    const c = css();
    const blok = c.slice(c.indexOf('De lijst met Magic Item Plans'));
    assert.match(blok, /\.pc-rijen \{ align-items: stretch; \}/,
      'een naam van twee regels laat zijn buurman nog zweven');
    assert.match(blok, /\.pc-beheer \.vb-max \{[^}]*border-bottom: 1px solid/,
      'er staat geen lijn tussen de kop en de keuzes');
    assert.match(blok, /\.pc-beheer \.pc-beheer-kop \{ border-bottom: 0;/,
      'twee strepen vlak onder elkaar leest als een vergissing');
  });
});
