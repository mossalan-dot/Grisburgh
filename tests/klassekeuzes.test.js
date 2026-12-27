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
      const houder = l.subklasse ? klasse.subclasses?.[l.subklasse] : klasse;
      assert.ok(houder, `${l.klasse} kent geen subclass ${l.subklasse}`);
      const namen = Object.values(houder.levels || {}).flat().map(f => f.name);
      assert.ok(namen.includes(l.bij), `${l.subklasse || l.klasse} heeft geen feature ${l.bij}`);
    }
  });

  it('staat op de whitelist en wordt geladen', () => {
    // Een bron die niet op de whitelist staat geeft een 403 en de knop blijft
    // stil weg — zonder foutmelding, want de fetch vangt hem af.
    assert.match(lees('lib/bronnen.js'), /'klassekeuzes'/, 'niet op de whitelist');
    // **Mee in de Promise.all, niet lui.** `_load()` bouwt `_all` meteen
    // daarna, en wat er dan nog niet is komt er nooit meer in. Een eerste
    // versie laadde hem met een losse `.then` en gaf op productie **nul**
    // curses in het raster — zonder foutmelding, want de lijst was gewoon
    // leeg. Zelfde reden als bij de klassetabel ernaast.
    // **In `_load()` zelf, vóór de lus die hem gebruikt.** Twee eerdere
    // versies gingen hierop mis: eerst een losse `.then` (te laat), daarna in
    // `_klasseExtra()` — een ándere functie, die los draait. Allebei leverden
    // ze een bron die netjes binnenkwam (12 opties) en **nul** curses op het
    // scherm, zonder foutmelding: een lege lijst is een geldige lijst.
    const load = rv.slice(rv.indexOf('async function _load()'), rv.indexOf("soort: 'keuzeoptie'"));
    assert.match(load, /await api\.get\('\/bron\/klassekeuzes'\)/,
      'de bron wordt niet in _load opgehaald vóór de lus die hem leest');
    assert.match(rv, /function _klassekeuzesVan\(klasse, sub = ''\)/, 'geen lezer');
    assert.match(rv, /function _klassekeuzeHtml\(klasse, label = '', sub = ''\)/, 'geen renderer');
    assert.match(rv, /klassekeuze\(klasse, label = '', sub = ''\) \{/, 'geen handler');
    // De knop staat naast de class table, niet ergens los.
    const kaart = rv.slice(rv.indexOf("bijschrift: 'Class'"), rv.indexOf('function _subklasseKaartHtml'));
    assert.match(kaart, /_klassekeuzeKnoppen\(klasse\)/, 'de knop staat niet op het klassekaartje');
    assert.ok(kaart.indexOf('_klassekeuzeKnoppen(klasse)') > kaart.indexOf('vaardigheden.klasseTabel'),
      'de knop staat niet naast de class table');
  });

  it('wordt een kaartje in een eigen rij, met een plaat die de DM mag hangen', () => {
    // **Gevraagd**: kaartjes bij de class features, met een visueel
    // onderscheid — en dat onderscheid is de **kop** boven hun eigen rij, niet
    // een andere vorm: er moet een plaat aan kunnen hangen, dus het zijn
    // gewone kaartjes.
    assert.match(rv, /soort: 'keuzeoptie'/, 'er worden geen kaartjes van gemaakt');
    assert.match(rv, /keuzeoptie: \{ label: 'Option'/, 'de soort staat niet in de catalogus');
    // Ze staan altijd ónder de features, ongeacht hun prerequisite-level —
    // anders belandt een curse met level 15 tussen de features van level 15.
    assert.match(rv, /const optie = \(x\) => \(x\.soort === 'keuzeoptie' \? 1 : 0\)/,
      'een keuzeoptie zakt niet naar onderen');
    // De kop is de naam van de lijst ("Blood Curses").
    assert.match(rv, /it\.soort === 'keuzeoptie' && it\.sectie/, 'de kop is niet de naam van de lijst');
    // **Op de `secties`-regel zelf**, en niet ergens anders in het bestand:
    // dezelfde uitdrukking staat ook in de kop-bepaling, en een assertie die
    // alleen op die tekst zoekt blijft groen als je hem hier weghaalt. Zo ging
    // het bij het schrijven van deze toets ook echt mis — de kanarie zweeg.
    const sectieRegel = rv.slice(rv.indexOf('const secties = '), rv.indexOf('grid.classList.toggle'));
    assert.match(sectieRegel, /lijst\.some\(x => x\.soort === 'keuzeoptie'\)/,
      'de koppen verschijnen alleen in de sectie-stand');
    // **De plaat en de eigen tekst van de DM**: dat is een naslagkaart, en die
    // soort moet aan beide kanten bestaan — anders geeft de route een 400 en
    // verdwijnt het beeld stil.
    assert.match(rv, /_EIGEN_BAK = new Set\(\[[^\]]*'keuzeoptie'/, 'geen eigen plaat of tekst mogelijk');
    assert.match(lees('routes/api.js'), /_NASLAGSOORTEN = \[[^\]]*'keuzeoptie'\]/,
      'de route weigert een naslagkaart voor een keuzeoptie');
  });

  it('bewerkt met dezelfde balk en dezelfde tekens als een class feature', () => {
    // **Gevraagd**: het naslagvenster miste de opmaakbalk (vet, cursief,
    // Ctrl+B) die elk ander tekstveld in de app wél heeft, en de tekenrij.
    // Allebei hergebruikt, niet nagebouwd — een tweede versie van dat blok
    // gaat uit de pas lopen.
    assert.match(rv, /window\._fmtToolbarHtml\?\.\('cond-desc'\)/, 'geen opmaakbalk in het naslagvenster');
    assert.match(rv, /onkeydown="window\._fmtKey\?\.\(event,'cond-desc'\)"/, 'Ctrl+B doet daar niets');
    assert.match(rv, /\$\{_actieVelden\(_edit \|\| \{\}\)\}/, 'geen tekenrij in het naslagvenster');
    // Het venster moet zichzelf kunnen hertekenen, anders doet een klik op een
    // teken niets zichtbaars — of erger: hij tekent de féature-editor eroverheen.
    assert.match(rv, /function _naslagBodyHtml\(\)/, 'het venster kan niet hertekenen');
    assert.match(rv, /_edit\?\.naslag \? _naslagBodyHtml\(\) : _editorHtml\(\)/,
      'een hertekening kiest het verkeerde venster');
    // En wat je aantikt wordt bewaard — op het kaartje én door de route.
    // **Twee takken, dus tellen.** Het venster slaat langs twee wegen op: een
    // naslagkaartje (een Blood Curse) en een conditie. Een assertie die alleen
    // zoekt óf die regel ergens staat blijft groen als je er één weghaalt —
    // dat gebeurde bij het schrijven van deze toets ook echt, de kanarie zweeg.
    assert.strictEqual((rv.match(/tags: tagsVan\(_edit \|\| \{\}\)/g) || []).length, 2,
      'niet beide opslagwegen nemen de tekens mee');
    assert.match(rv, /if \(Array\.isArray\(e\.tags\) && e\.tags\.length\) it\.tags/,
      'de bewaarde tekens komen niet op het kaartje terug');
    const api = lees('routes/api.js');
    assert.match(api, /if \(req\.body\.tags !== undefined\) \{/, 'de route bewaart de tekens niet');
    // Eén snoeier voor de actiekost, gedeeld met de feature-route.
    assert.match(api, /function _actiesSchoon\(rauw\)/, 'geen gedeelde snoeier');
    assert.strictEqual((api.match(/_actiesSchoon\(/g) || []).length, 3,
      'de snoeier wordt niet door beide routes gebruikt');
  });

  it('laat de DM er zelf een toevoegen, in de campagne en niet in de code', () => {
    // Gevraagd als nieuwe optie bij *Iets toevoegen aan de naslag*, met een
    // eigen tekstveld erbij: wat jij schrijft is van jou.
    assert.match(rv, /id: 'keuzeoptie',\s+label: 'Verwijzing naar elders'/,
      'de editor biedt het niet aan');
    // **In `meta.klassekeuzes`, niet in de progressie.** Hij hoort bij geen
    // enkel level van een class — je kiest hem. Zelfde afspraak als bij een
    // eigen conditie: de app levert een lijst mee, de campagne vult aan.
    assert.match(rv, /api\.put\('\/meta\/klassekeuzes'/, 'hij wordt nergens bewaard');
    assert.ok(!/soort: 'keuzeoptie'[\s\S]{0,400}progression\/feature/.test(rv),
      'hij belandt in de progressie, waar hij niet hoort');
    const api = lees('routes/api.js');
    assert.match(api, /router\.put\('\/meta\/klassekeuzes'/, 'de route bestaat niet');
    assert.match(api, /function _keuzeOptieUit\(rauw\)/, 'de route snoeit niet');
    // Alleen namen, levels en een eigen tekst — en één regel per naam binnen
    // een class, want de naslagkaart (plaat, tekens) hangt aan die naam.
    const snoei = api.slice(api.indexOf('function _keuzeOptieUit'), api.indexOf("router.put('/meta/klassekeuzes'"));
    assert.match(snoei, /level >= 1 && level <= 20/, 'een onmogelijk level komt erdoor');
    assert.match(api, /gezien\.has\(sleutel\)/, 'twee kaartjes met dezelfde naam binnen één class');
    // En de velden die gevraagd werden.
    assert.match(rv, /id="vd-keuze-bij"/, 'geen veld voor waar het bij hoort');
    assert.match(rv, /id="vd-keuze-label"/, 'geen veld voor de naam van de lijst');
    assert.match(rv, /'Vanaf level' : 'Level'/, 'het level heet nog "Level" — het is een prerequisite');
    // De eigen opties komen ook echt in de lijst terecht.
    // **In de lus die de kaartjes maakt**, niet ergens in het bestand: dezelfde
    // uitdrukking staat ook in de bewaar-tak, en een assertie die alleen zoekt
    // óf hij voorkomt blijft groen als je de lus weghaalt. Dat gebeurde hier
    // echt — de kanarie zweeg. Derde keer in deze reeks dat die vorm toeslaat.
    const laad = rv.slice(rv.indexOf('async function _load()'), rv.indexOf('const gezien = new Set();'));
    assert.match(laad, /eigen: window\.app\?\.state\?\.meta\?\.klassekeuzes \|\| \[\]/,
      'wat de DM toevoegt komt niet in het raster');
  });

  it('houdt de tekenkiezer binnen het scherm', () => {
    // De kiezer stond in de subclass-kolom op `left: 0` en klapte dus naar
    // **rechts** open — terwijl die kolom zelf al tegen de rechterrand staat.
    // Bij een smaller venster liep het paneel het scherm uit en duwde het de
    // pagina opzij. Zo werd het gemeld.
    const css = lees('public/css/theme.css');
    assert.match(css, /\.vd-subkolom \.vaardig-tekens-lijst \{ left: auto; right: 0; \}/,
      'het paneel klapt in de rechterkolom weer naar rechts open');
    // En een harde grens, want `min-width` alleen is een belofte die een smal
    // venster niet kan waarmaken.
    const blok = css.slice(css.indexOf('.vaardig-tekens-lijst {'), css.indexOf('.vaardig-tekens-regel {'));
    assert.match(blok, /max-width: calc\(100vw - 28px\)/, 'het paneel kan breder worden dan het scherm');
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
