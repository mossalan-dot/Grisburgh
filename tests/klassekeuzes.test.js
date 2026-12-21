// **Waaruit een class laat kiezen.** Blood Curses stonden nergens in de app
// terwijl *Blood Maledict* er wel staat — je las dus dat je een curse kiest
// zonder te zien welke er zijn. Zo werd het gemeld.
//
// De grens is dezelfde als bij `features-elders.json` en
// `subclasses-elders.json`: **een naam is geen beschermd werk, een
// beschrijving wél.** Blood Hunter is materiaal van Matt Mercer en geen SRD,
// dus er mogen hier namen en getallen staan en verder niets.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const lees = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const json = (p) => JSON.parse(lees(p));

describe('De klassekeuzes van een class', () => {
  const bron = json('bronnen/klassekeuzes.json');
  const rv = lees('public/js/render-vaardigheden.js');

  it('draagt alleen namen en levels, geen tekst', () => {
    assert.ok(Array.isArray(bron.lijsten) && bron.lijsten.length, 'geen lijsten');
    for (const l of bron.lijsten) {
      for (const o of l.opties) {
        // Precies twee sleutels zijn toegestaan. Komt er ooit een `desc` bij,
        // dan staat er tekst uit een boek in een bestand dat elke campagne
        // meekrijgt — en dát is de regel die hier bewaakt wordt.
        const extra = Object.keys(o).filter(k => !['naam', 'level'].includes(k));
        assert.deepStrictEqual(extra, [], `${o.naam} draagt meer dan een naam en een level`);
        assert.ok(o.naam && o.naam.length < 60, `${o.naam}: dat leest als een zin, niet als een naam`);
        if ('level' in o) assert.ok(Number.isInteger(o.level) && o.level >= 1 && o.level <= 20,
          `${o.naam}: ${o.level} is geen speelbaar level`);
      }
      assert.ok(l.klasse && l.bij && l.label, 'een lijst mist zijn class, feature of label');
    }
  });

  it('hangt aan een feature die echt bestaat', () => {
    // Een lijst die naar een feature wijst die de app niet kent, verschijnt
    // nooit — of erger: hij belooft iets bij een naam die niemand terugvindt.
    const seed = json('bronnen/class-progression.json');
    for (const l of bron.lijsten) {
      const klasse = seed.classes?.[l.klasse];
      assert.ok(klasse, `${l.klasse} staat niet in de seed`);
      const namen = Object.values(klasse.levels || {}).flat().map(f => f.name);
      assert.ok(namen.includes(l.bij), `${l.klasse} heeft geen feature ${l.bij}`);
    }
  });

  it('staat op de whitelist en wordt geladen', () => {
    // Een bron die niet op de whitelist staat geeft een 403 en de knop blijft
    // stil weg — zonder foutmelding, want de fetch vangt hem af.
    assert.match(lees('lib/bronnen.js'), /'klassekeuzes'/, 'niet op de whitelist');
    assert.match(rv, /api\.get\('\/bron\/klassekeuzes'\)/, 'de frontend haalt hem nergens op');
    assert.match(rv, /function _klassekeuzesVan\(klasse\)/, 'geen lezer');
    assert.match(rv, /function _klassekeuzeHtml\(klasse\)/, 'geen renderer');
    assert.match(rv, /klassekeuze\(klasse\) \{/, 'geen handler');
    // De knop staat naast de class table, niet ergens los.
    const kaart = rv.slice(rv.indexOf("bijschrift: 'Class'"), rv.indexOf('function _subklasseKaartHtml'));
    assert.match(kaart, /vaardigheden\.klassekeuze\(/, 'de knop staat niet op het klassekaartje');
    assert.ok(kaart.indexOf('vaardigheden.klassekeuze') > kaart.indexOf('vaardigheden.klasseTabel'),
      'de knop staat niet naast de class table');
  });

  it('toont de namen met een wegwijzer naar buiten', () => {
    // Zelfde rij als bij een feature die we alleen bij naam kennen: het is
    // dezelfde mededeling ("dit bestaat, de tekst staat elders").
    const r = rv.slice(rv.indexOf('function _klassekeuzeHtml'), rv.indexOf('function _klasseTabelHtml'));
    assert.match(r, /window\.app\?\.bronLink\?\./, 'geen wegwijzer naar buiten');
    assert.match(r, /vd-subfeature--elders/, 'niet dezelfde rij als een feature-van-elders');
    assert.ok(!/\$\{esc\(o\.desc\)\}/.test(r), 'de renderer toont een beschrijving');
  });
});

describe('De klassetabel', () => {
  const tabel = json('bronnen/klassetabel.json');

  it('heeft er een voor Blood Hunter, met alleen getallen', () => {
    // Hij ontbrak: de tabel komt van 5etools en dat kent alleen de officiële
    // classes. Zo werd het gemeld — "die hier overigens ook ontbreekt".
    const bh = tabel.klassen['Blood Hunter'];
    assert.ok(bh, 'Blood Hunter heeft geen klassetabel');
    assert.deepStrictEqual(bh.groepen[0].kolommen,
      ['Hemocraft Die', 'Blood Curses Known', 'Blood Maledict']);
    const rijen = bh.groepen[0].rijen;
    assert.strictEqual(Object.keys(rijen).length, 20, 'niet alle twintig levels');
    for (const [lv, cel] of Object.entries(rijen)) {
      assert.strictEqual(cel.length, 3, `level ${lv} heeft niet drie cellen`);
      for (const c of cel) assert.match(c, /^\d+(d\d+)?$/, `${c} is geen getal of dobbelsteen`);
    }
    // De trappen die de tabel beschrijft, als bewering: zo valt een typefout op.
    assert.strictEqual(rijen['1'][0], '1d4');
    assert.strictEqual(rijen['5'][0], '1d6');
    assert.strictEqual(rijen['11'][0], '1d8');
    assert.strictEqual(rijen['17'][0], '1d10');
    assert.strictEqual(rijen['20'][1], '5', 'vijf curses op 20');
  });
});
