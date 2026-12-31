// **Wat een featuretekst aanwijst** — vier meldingen van 30/31 dec 2026.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

describe('Een spreuknaam in lopende tekst', () => {
  it('telt alleen met hoofdletters', () => {
    // "your attacks count as magic weapons" werd een knop naar de spreuk
    // *Magic Weapon*, terwijl daar een omschrijving stond.
    const sp = lees('public/js/render-spreuken.js');
    const blok = sp.slice(sp.indexOf('async linkInProza('), sp.indexOf('const OVERSLAAN'));
    assert.match(blok, /new RegExp\(`\\\\b\(\$\{los\.join\('\|'\)\}\)\\\\b`, 'g'\);/,
      'de regex in linkInProza is nog hoofdletterongevoelig');
    assert.ok(!/'gi'\)/.test(blok), "er staat nog een 'gi' in linkInProza");
    // En hij blijft gelden voor namen van twee woorden of meer.
    assert.match(blok, /\.filter\(n => n\.split\(\/\\s\+\/\)\.length >= 2\)/,
      'een eenwoordsnaam mag weer meedoen');
  });
});

describe('Wat een feature oproept', () => {
  const vd = lees('public/js/render-vaardigheden.js');

  it('wijst naar het wezen en niet naar het kaartje zelf', () => {
    // In de tekst van *Reanimated Companion* stond `[[Reanimated Companion]]`
    // en dat wees naar het kaartje waar je al op stond.
    assert.match(vd, /function _verwijzingen\(html, it = null\)/, '_verwijzingen kent zijn kaartje niet');
    assert.match(vd, /const roept = new Set\(_oproepNamen\(it \|\| \{\}\)\.map\(\(n\) => n\.toLowerCase\(\)\)\);/,
      'hij weet niet wat deze feature oproept');
    // **De naam van het wezen wint van het gelijknamige kaartje**, en dat is
    // twee dingen: de tak moet er staan én hij moet vóór het opzoeken van het
    // kaartje komen. Alleen op de volgorde toetsen is te weinig — een tak die
    // met `false &&` is uitgezet staat nog op dezelfde plek. (Die kanarie
    // zweeg, en daarom staat deze assertie er zo.)
    const f = vd.slice(vd.indexOf('function _verwijzingen(html, it = null)'), vd.indexOf('// ── De koppeling andersom'));
    assert.match(f, /\n {4}if \(roept\.has\(kaal\.toLowerCase\(\)\)\) \{\n {6}return `<a class="spreuk-verwijzing" onclick="window\.vaardigheden\.wezen\(/,
      'de tak naar het wezen staat er niet, of is uitgezet');
    assert.ok(f.indexOf('roept.has(kaal.toLowerCase())') < f.indexOf('_all || []).find'),
      'het kaartje wordt eerst gezocht, dus een zelfverwijzing blijft bestaan');
    // En de tekstbladen geven hun kaartje mee, anders doet het niets.
    // Elke tekst die bij één kaartje hoort geeft dat kaartje mee. (Tellen op
    // regels, niet met één regex: de argumenten bevatten zelf haakjes.)
    const metIt = vd.split('\n').filter(r => r.includes('_verwijzingen(') && r.includes(', it)')).length;
    assert.strictEqual(metIt, 4, `maar ${metIt} teksten geven hun kaartje mee`);
  });

  it('krijgt een eigen blad als het er één is, en links als het er meer zijn', () => {
    assert.match(vd, /const roept = _oproepNamen\(it\);\s*\n\s*if \(roept\.length === 1\) \{/,
      'het blad komt er ook bij meer dan één wezen, of helemaal niet');
    assert.match(vd, /soort: 'statblok', label: roept\[0\]/, 'het blad heeft geen naam');
    assert.match(vd, /statblok: 'paw-print'/, 'het blad heeft geen icoon');
    // Eén renderer voor elk statblok in de app.
    assert.match(vd, /renderStatblock\(\{ name: w\.name, statblock: w\.statblock \}, \{ niveau: 'volledig', kop: false \}\)/,
      'het blad tekent zijn eigen statblok');
    assert.match(vd, /setTimeout\(_wezenBladenVullen, 0\);/, 'het blad wordt nooit gevuld');
  });

  it('haalt zijn statblok op bij een route die alleen oproepbare wezens geeft', () => {
    // `monsters.json` is de bibliotheek van de DM: daar staat in wat de party
    // nog moet tegenkomen. Alleen wat ergens opgeroepen wordt mag eruit.
    const api = lees('routes/api.js');
    const blok = api.slice(api.indexOf("router.get('/bron/wezen/:naam'"), api.indexOf("router.get('/bron/beesten'"));
    assert.match(blok, /if \(req\.role !== 'dm' && !_oproepbareNamen\(\)\.has\(naam\.toLowerCase\(\)\)\)/,
      'een speler kan elk monster op naam opvragen');
    assert.match(blok, /res\.status\(404\)/, 'een onbekend wezen krijgt geen 404');
    // De lijst komt uit drie plekken die het al weten — geen vierde lijst.
    const lijst = api.slice(api.indexOf('function _oproepbareNamen()'), api.indexOf("router.get('/bron/wezen/:naam'"));
    for (const bron of ["bronnen.lees('metgezellen')", "bronnen.lees('oproep-wezens')", "storage.readJSON('progression.json')"]) {
      assert.ok(lijst.includes(bron), `${bron} telt niet mee`);
    }
    assert.match(lijst, /_oproepbaarCache\.set\(dir, \{ mt, set \}\)/, 'de lijst wordt bij elk verzoek opnieuw gebouwd');
  });
});

describe('Gereedschap in een featuretekst', () => {
  const vd = lees('public/js/render-vaardigheden.js');

  it('wordt een knop naar zijn kaartje', () => {
    assert.match(vd, /function _gereedschapLinken\(wortel\)/, 'er is geen koppeling naar gereedschap');
    // **De zeef is de naam.** Zonder die grens worden Rope, Net en Oil ook
    // knoppen, en die woorden staan in tientallen zinnen.
    assert.match(vd, /const _TOOL_RE = \/\(\?:Tools\|Supplies\|Kit\|Instruments\|Set\)\$\//,
      'de zeef is te breed of te smal');
    assert.match(vd, /idx\[n\]\?\.type === 'voorwerpen'/, 'hij pakt ook kaartjes die geen voorwerp zijn');
    // Hoofdlettergevoelig, net als bij de spreuken.
    const f = vd.slice(vd.indexOf('function _toolLijst()'), vd.indexOf('function _gereedschapLinken'));
    assert.match(f, /`\\\\b\(\$\{los\.join\('\|'\)\}\)\\\\b`, 'g'\)/, 'de regex is hoofdletterongevoelig');
    // Een kaartje dat de party niet kent wordt geen knop.
    assert.match(vd, /if \(dicht && !isDM\(\)\) return heel;/, 'een verborgen kaartje wordt toch een knop');
  });

  it('draait overal waar ook spreuken gelinkt worden', () => {
    // Anders werkt het op het ene scherm wel en op het andere niet.
    const samen = (vd.match(/linkInProza\?\.\([^)]*\);?\s*_gereedschapLinken|linkInProza\?\.\([^)]*\); _gereedschapLinken/g) || []).length;
    assert.ok(samen >= 2, `maar ${samen} plekken doen allebei`);
    assert.strictEqual((vd.match(/_gereedschapLinken\(/g) || []).length, 6,
      'het aantal plekken dat gereedschap linkt klopt niet meer');
  });
});
