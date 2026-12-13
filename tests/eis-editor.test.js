// **Het bewerkformulier voor een prerequisite.**
//
// Eén regel per eis; binnen een regel staan de alternatieven naast elkaar.
// Regels naast elkaar zijn *en*, opties binnen een regel zijn *of* — dat is de
// vorm die de data vraagt (zie `docs/voorstel-prerequisites.md`).
//
// Twee dingen die hier stil fout kunnen gaan, en daarom bewaakt worden:
//
//  1. **Een waardeveld dat nergens op slaat.** Dat ging bij het keuzeveld mis
//     en de DM meldde het: *"hoe kun je proficiency in een spell hebben?"*
//     Hier zou het "kan spreuken casten, drempel 13" worden. Het veld volgt
//     dus de soort (`_EIS_WAARDE`), en bij een soortwissel gaat weg wat niet
//     meer past — anders blijft een `min` op een species plakken waar je hem
//     niet meer weg kunt halen.
//  2. **De server moet het aannemen.** Een formulier dat opslaat in een veld
//     dat de route wegfiltert, ziet er precies zo uit als een formulier dat
//     werkt.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const W  = path.join(__dirname, '..');
const RV = fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');
const API = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*\/\//.test(r)).join('\n');

describe('Het bewerkformulier voor een prerequisite', () => {
  const rv = kaal(RV), api = kaal(API);

  it('kent voor elke soort uit de inventaris een waardeveld', async () => {
    const E = await import('../public/js/eisen.js');
    const a = rv.indexOf('const _EIS_WAARDE = {');
    assert.ok(a > 0, '_EIS_WAARDE staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n};', a));
    for (const s of E.EIS_SOORTEN) {
      assert.match(blok, new RegExp(`\\b${s.v}:`), `${s.v} heeft geen waardeveld in de editor`);
    }
  });

  // Twee soorten hebben per definitie niets in te vullen; een leeg veld
  // ernaast is precies de verwarring die we bij het keuzeveld weghaalden.
  it('geeft "kan casten" geen invulveld', () => {
    const a = rv.indexOf('const _EIS_WAARDE = {');
    const blok = rv.slice(a, rv.indexOf('\n};', a));
    assert.match(blok, /caster:\s*\{\s*veld:\s*''\s*\}/, 'caster heeft toch een invulveld');
  });

  it('ruimt bij een soortwissel op wat niet meer past', () => {
    const a = rv.indexOf('eisSoort(g, i, soort) {');
    assert.ok(a > 0, 'eisSoort staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n  },', a));
    assert.match(blok, /_EIS_WAARDE\[soort\]/, 'eisSoort kijkt niet wat er bij de nieuwe soort past');
    assert.match(blok, /const nieuw = \{ soort \}/, 'het oude deel wordt niet opnieuw opgebouwd');
  });

  it('stuurt de regels mee bij het opslaan', () => {
    assert.match(rv, /eisen: _eisLijst\(\),/, 'de regels gaan niet mee de deur uit');
  });

  it('laat de server ze aannemen, gesnoeid en niet geweigerd', () => {
    assert.match(api, /if \(b\.eisen !== undefined\) \{/, 'de route kijkt niet naar `eisen`');
    assert.match(api, /function _eisenUitBody\(body\)/, 'er is geen opschoner op de server');
    // Snoeien, niet weigeren: een onbekende soort valt weg, er komt geen 400.
    const a = api.indexOf('function _eisDeelUitBody(d)');
    const blok = api.slice(a, api.indexOf('\n}', api.indexOf('function _eisenUitBody')));
    assert.ok(!/res\.status\(400\)/.test(blok), 'een eis die niet klopt geeft een 400');
    assert.match(blok, /_EIS_SOORTEN\.includes\(soort\)/, 'de soort wordt niet getoetst');
  });

  it('kent op de server dezelfde soorten als in beeld', async () => {
    const E = await import('../public/js/eisen.js');
    const m = api.match(/const _EIS_SOORTEN = \[([\s\S]*?)\];/);
    assert.ok(m, '_EIS_SOORTEN staat niet meer op de server');
    const opServer = [...m[1].matchAll(/'([a-z]+)'/g)].map(x => x[1]);
    for (const s of E.EIS_SOORTEN) {
      assert.ok(opServer.includes(s.v), `${s.v} wordt door de server weggefilterd`);
    }
    // `tekst` is de ontsnapping en staat alleen op de server in de lijst —
    // in de editor kun je hem kiezen, dus hij moet er allebei in.
    assert.ok(opServer.includes('tekst'), 'de tekst-ontsnapping ontbreekt op de server');
  });

  // **Eén plek om een level te zeggen.** Er stond een apart veld
  // *Prerequisite Level* ónder de regels, terwijl Level ook een soort in de
  // regels is. Twee plekken voor hetzelfde lopen uit elkaar; het getalveld in
  // de data blijft, maar wordt nu uit de levelregel afgeleid.
  it('heeft geen tweede plek voor het level', () => {
    assert.ok(!/id="vd-vereistlvl"/.test(rv), 'het losse levelveld staat er weer');
    assert.match(rv, /_edit\.vereistLevel = eisenUit\(\{ eisen: _eisLijst\(\) \}\)\.level/,
      'vereistLevel wordt niet meer uit de regels afgeleid');
  });

  // Een eis matcht op naam; één typefout en de regel wijst nergens heen —
  // zonder dat je dat ziet, want hij blijft gewoon "onbekend".
  it('biedt namen aan in plaats van ze te laten intikken', async () => {
    const E = await import('../public/js/eisen.js');
    assert.match(rv, /<datalist id="\$\{dl\}">/, 'het waardeveld krijgt geen datalist');
    // **Draaien, niet lezen.** Een toets die alleen kijkt óf de functie er
    // staat, blijft groen als je er `return []` bovenin zet — dat liet de
    // kanarie zien. Dus knippen we hem eruit en voeren hem uit, met een
    // nagebouwde `_all`.
    const a = rv.indexOf('const _EIS_BRON = {');
    assert.ok(a > 0, '_EIS_BRON staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n}', rv.indexOf('function _eisSuggesties', a)) + 2);
    const zand = {
      // **De vorm van `_all` zoals hij écht is**, en dat is het hele punt: dit
      // is een lijst *features*, geen lijst classes. Een regel met
      // `soort: 'class'` heet "Reckless Attack" en draagt de class in `bron`;
      // bij een subclass staat de naam in `sub` en bij een species in `bron`.
      // De stub hier bootste eerder de verkeerde vorm na (alles in `naam`) en
      // hield daarmee precies de bug verborgen die op 2 dec 2026 gemeld werd:
      // de eis *Class* bood featurenamen aan.
      _all: [
        { soort: 'feat', bron: 'Feats', naam: 'Alert' },
        { soort: 'boon', bron: 'Epic Boons', naam: 'Boon of Speed' },
        { soort: 'species', bron: 'Elf', naam: 'Darkvision' },
        { soort: 'class', bron: 'Wizard', naam: 'Arcane Recovery' },
        { soort: 'subclass', bron: 'Wizard', sub: 'Evoker', naam: 'Sculpt Spells' },
        { soort: 'background', bron: 'Backgrounds', naam: 'Sage' },
        { soort: 'conditie', bron: 'Conditions', naam: 'Prone' },
      ],
      HARNASSEN: ['Light', 'Medium', 'Heavy', 'Shields'],
      // De progressie waar de featurenamen uit komen, en de koppeling waar de
      // al gebruikte settings uit komen.
      _bron: { prog: { classes: {
        Fighter: { levels: { 1: [{ name: 'Fighting Style' }, { name: 'Second Wind' }] },
                   subclasses: { Champion: { levels: { 3: [{ name: 'Improved Critical' }] } } } },
      } } },
      _koppelingVan: (it) => it,
      TRAINING: E.TRAINING,
    };
    vm.runInNewContext(blok + '\nthis.f = _eisSuggesties;', zand);
    assert.deepEqual(zand.f('feat'), ['Alert', 'Boon of Speed'], 'feats en boons horen erbij');
    assert.deepEqual(zand.f('species'), ['Elf']);
    assert.deepEqual(zand.f('background'), ['Sage']);
    assert.deepEqual(zand.f('ability'), [], 'een ability tik je niet in, die heeft een eigen keuzelijst');

    // **Vrij typen is de laatste uitweg.** Deze drie werden ingetikt terwijl de
    // lijst er al was — en een naam met één letter verschil wordt stil niet
    // nagerekend.
    assert.deepEqual(zand.f('classfeature'), ['Fighting Style', 'Improved Critical', 'Second Wind'],
      'de featurenamen komen niet uit de progressie, inclusief die van subclasses');
    // Harnas **én** wapen sinds 13 dec 2026: drie feats vragen een
    // wapentraining, en die stond zonder lijst in drie schrijfwijzen in de data.
    assert.deepEqual(zand.f('training'), E.TRAINING);
    assert.deepEqual(zand.f('training').slice(0, 4), ['Light', 'Medium', 'Heavy', 'Shields'],
      'de harnassen horen vooraan te staan');
    assert.ok(zand.f('training').includes('Martial Weapons'));
    assert.deepEqual(zand.f('niet'), ['Alert', 'Boon of Speed'],
      '"mag juist níét" wijst bijna altijd naar een feat, dus die lijst hoort hij te lenen');

    // Settings komen uit wat de campagne zelf al gebruikt: een vaste lijst zou
    // hier liegen, want welke werelden meespelen verschilt per campagne.
    zand._all.push({ soort: 'feat', naam: 'X', eisen: [[{ soort: 'wereld', naam: 'Eberron' }]] },
                   { soort: 'feat', naam: 'Y', eisen: [[{ soort: 'wereld', naam: 'Ravenloft' }]] });
    assert.deepEqual(zand.f('wereld'), ['Eberron', 'Ravenloft']);
  });

  // Training zet zijn waarde in `wat` en *Mag juist níét* in `tekst`; er werd
  // alleen op `naam` gekeken, dus die twee kregen hun lijst niet terwijl hij
  // er wél was.
  it('hangt de lijst aan het waardeveld, hoe het ook heet', () => {
    assert.match(rv, /\['naam', 'wat', 'tekst'\]\.includes\(sleutel\) \? _eisSuggesties\(d\.soort\)/,
      'alleen het veld "naam" krijgt een lijst — training en "mag juist níét" dus niet');
    assert.ok(!/const lijst = sleutel === 'naam'/.test(rv), 'de oude beperking staat er nog');
    // En een getalveld krijgt er geen: een level kies je niet uit een lijst.
    assert.ok(!/\['naam', 'wat', 'tekst', 'min'\]/.test(rv), 'een getalveld krijgt een keuzelijst');
  });

  it('geeft elk veld in een rij zijn eigen lijst', () => {
    assert.match(rv, /vd-eisdl-\$\{g\}-\$\{i\}-\$\{sleutel\}/,
      'twee velden in dezelfde rij delen één datalist — dan biedt het ene het lijstje van het andere aan');
  });

  it('zet "en" tussen de regels, net als "of" binnen een regel', () => {
    assert.match(rv, /vd-eis-en/, 'de en tussen twee regels ontbreekt');
    assert.match(rv, /class="vd-eis-of"/, 'de of binnen een regel ontbreekt');
  });

  // **Alles wat een feat oplevert onder één kop.** Er stonden drie blokken
  // onder elkaar die hetzelfde beantwoordden — *Wat levert het op?*, *Geeft
  // spreuk* en *Wat laat deze feature kiezen?* — en dat maakte er drie
  // onderwerpen van. Een spreuk is een gave; een keuze is een gave waarvan je
  // de smaak kiest.
  it('zet gaven, spreuken en keuzes onder één kop', () => {
    // De kop is een tabje geworden: wat een feat vraagt en wat hij oplevert
    // zitten in één uitklap met twee tabjes.
    assert.match(rv, /'Wat geeft het\?'/, 'het tabje ontbreekt');
    assert.match(rv, /'Wat is vereist\?'/, 'het andere tabje ontbreekt');
    assert.match(rv, /class="vd-uitklap vd-feattabs"/, 'het is geen uitklap');
    // De drie kopjes zijn drie knoppen geworden: een benefit, een keuze en
    // een spell zijn alle drie een regel die zegt wat deze feat oplevert, en
    // ze staan nu in dezelfde lijst.
    assert.match(rv, /vd-gavenlijst/, 'er is geen gezamenlijke lijst');
    assert.match(rv, /_spreukRijHtml/, 'een spell is geen regel in die lijst');
    assert.ok(!/vd-geeft-sub">Je mag kiezen/.test(rv), 'de losse kopjes staan er weer');
    // De oude losse koppen horen weg te zijn.
    assert.ok(!/<label class="dm-form-label" for="vd-geeft">Geeft spreuk<\/label>/.test(rv),
      'het losse spreukveld staat er weer');
    assert.ok(!/Wat laat deze feature kiezen\?/.test(rv), 'het losse keuzeblok staat er weer');
    assert.ok(!/_keuzeBlokkenHtml/.test(rv), 'de oude keuzeblok-functie staat er nog');
  });

  // Een skill tik je niet in: zo ontstaat "Percepton", en een gave die naar
  // een skill wijst die niet bestaat doet niets zonder dat je het ziet.
  it('laat een skill, schadesoort en zintuig kiezen in plaats van intikken', async () => {
    const G = await import('../public/js/geeft.js');
    assert.ok(G.SKILLS.includes('Perception'), 'de skill-lijst mist Perception');
    assert.ok(G.SCHADESOORTEN.includes('Fire'));
    assert.ok(G.ZINTUIGEN.includes('Darkvision'));
    // **Draaien, niet lezen.** Een toets die alleen de bron afzoekt blijft
    // groen als je er `return []` bovenin zet — dat liet de kanarie zien.
    const a = rv.indexOf('function _geeftSuggesties');
    assert.ok(a > 0, '_geeftSuggesties staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n}', a) + 2);
    const zand = { SKILLS: G.SKILLS, SCHADESOORTEN: G.SCHADESOORTEN, ZINTUIGEN: G.ZINTUIGEN,
                   HARNASSEN: G.HARNASSEN, _spreukNamen: ['Fireball'],
                   _talen: ['Common', 'Druidic', 'Elvish'],
                   WAPEN_PROFS: ['Simple Weapons', 'Martial Weapons'],
                   // Het gereedschap komt sinds 2 dec 2026 uit een bron en niet
                   // meer uit een handlijst; hieronder staat de echte.
                   _gereedschapKeuze: () => ["Thieves' Tools"] };
    vm.runInNewContext(blok + '\nthis.f = _geeftSuggesties;', zand);
    assert.ok(zand.f({ soort: 'proficiency', wat: 'skill' }, 'naam').includes('Perception'),
      'een skill is niet te kiezen');
    assert.ok(zand.f({ soort: 'expertise' }, 'naam').includes('Stealth'));
    assert.ok(zand.f({ soort: 'resistance' }, 'schade').includes('Fire'));
    assert.ok(zand.f({ soort: 'zintuig' }, 'naam').includes('Darkvision'));
    assert.deepEqual(zand.f({ soort: 'spreuk' }, 'naam'), ['Fireball']);
    // **Ook deze drie werden vrij getypt.** Een taal spel je mis ("Druidic"),
    // en wat een feat aan wapens geeft is bijna altijd een categorie.
    assert.deepEqual(zand.f({ soort: 'taal' }, 'naam'), ['Common', 'Druidic', 'Elvish']);
    assert.deepEqual(zand.f({ soort: 'proficiency', wat: 'weapon' }, 'naam'),
                     ['Simple Weapons', 'Martial Weapons'],
                     'het wapenveld krijgt geen lijst');
    // En de échte lijst, niet de stub hierboven: de categorieën horen vóóraan,
    // want dat is wat een feat bijna altijd geeft. Met de stub bleef die
    // volgorde ongetoetst — dat liet de kanarie zien.
    // **Hetzelfde geldt voor het gereedschap, en daar ging het mis**: die
    // lijst was met de hand getikt, negen namen lang, en Cook's Utensils
    // ontbrak. Hij komt nu uit `bronnen/gereedschap.json` — groepen eerst,
    // want dat is wat een feat meestal geeft.
    const g = JSON.parse(fs.readFileSync(path.join(W, 'bronnen/gereedschap.json'), 'utf8'));
    const alle = [...g.groepen.map(x => x.naam), ...g.groepen.flatMap(x => x.leden), ...g.los];
    assert.deepEqual(alle.slice(0, 3), ["Artisan's Tools", 'Gaming Set', 'Musical Instrument'],
      'de groepen staan niet vooraan');
    assert.ok(alle.includes("Cook's Utensils"), "Cook's Utensils ontbreekt nog steeds");
    assert.ok(alle.length > 40, `maar ${alle.length} namen — de bron laadt niet`);

    // De wapenlijst woont sinds 13 dec 2026 in geeft.js, want de Option-rij
    // *Weapon* en `keuzeOpties` op de server hebben hem ook nodig.
    assert.deepEqual(G.WAPEN_PROFS.slice(0, 2), ['Simple Weapons', 'Martial Weapons'],
      'een los wapen staat vóór de categorieën — dan scrol je langs het antwoord');
    assert.deepEqual(zand.f({ soort: 'proficiency', wat: 'tool' }, 'naam'), ["Thieves' Tools"]);
    // **Hier stond: een teller is een naam die je zelf verzint, dus geen
    // lijst.** Die redenering klopt voor een *nieuwe* teller, maar niet als
    // conclusie — want de naam is tegelijk een **koppeling**: een latere
    // feature die een bestaande teller bijstelt (Advanced Artifice verschuift
    // de rust van Flash of Genius) moet exact dezelfde naam dragen, en één
    // typefout levert een tweede rij bolletjes op. Sinds 7 dec 2026 biedt het
    // veld de tellers aan die er al staan.
    //
    // Wat de oude regel beschermde blijft overeind, en dát is wat hier nu
    // staat: het is een `<input list=…>` en geen `<select>`, dus je kunt nog
    // altijd een naam intikken die nergens voorkomt. Een datalist beperkt niet.
    assert.deepEqual(zand.f({ soort: 'ability' }, 'bedrag'), []);
  });

  it('biedt bij een tellernaam de bestaande tellers aan, zonder het veld dicht te zetten', () => {
    const a = rv.indexOf('function _geeftSuggesties(');
    const blok = rv.slice(a, rv.indexOf('function _tellerNamen('));
    assert.match(blok, /d\.soort === 'bron' && sleutel === 'naam'/,
      'de tellernaam biedt niets aan — dan moet je hem foutloos overtypen');
    // Het veld zelf: een input met een datalist, nooit een select.
    const b = rv.indexOf('const inp = (sleutel, plaats, extra');
    const inp = rv.slice(b, b + 600);
    assert.match(inp, /<input class="dm-input dm-input-sm vd-eis-waarde"/, 'het waardeveld is geen input meer');
    assert.match(inp, /list="\$\{dl\}"/, 'de suggesties hangen niet als datalist aan het veld');
  });

  // **Elke knop onder zijn eigen rijen.** Ze stonden samen onderaan, ná "Je
  // mag kiezen", en lazen daardoor als twee knoppen van dát kopje — terwijl
  // "Gave erbij" bij de rij bovenaan hoort.
  it('zet elke plusknop onder de rijen waar hij bij hoort', () => {
    const a = rv.indexOf('function _geeftEditorHtml');
    assert.ok(a > 0, 'het gaveblok staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n}', a));
    // Volgorde van de rijen: benefit, keuze, spell — de twee hoofdvormen
    // eerst, en een spell is een bijzonder geval daarvan. En de knoppen staan
    // in diezelfde volgorde onder de lijst.
    const rijen = [...blok.matchAll(/gaven\.map|keuzes\.map|geeftSpreuk \|\| \[\]\)\.map/g)].map(m => m[0]);
    assert.deepEqual(rijen, ['gaven.map', 'keuzes.map', 'geeftSpreuk || []).map'],
      'de rijen staan niet in de volgorde benefit, keuze, spell');
    // De drie woorden horen bij elkaar te passen: Benefit · Option · Spell.
    for (const woord of ['Benefit', 'Option', 'Spell']) {
      assert.match(blok, new RegExp(`\\} ${woord}</button>`), `de knop ${woord} ontbreekt`);
    }
    const knoppen = [...blok.matchAll(/(geeftErbij|keuzeErbij|spreukRijErbij)\(\)/g)].map(m => m[1]);
    assert.deepEqual(knoppen, ['geeftErbij', 'keuzeErbij', 'spreukRijErbij'],
      'de drie knoppen staan niet in dezelfde volgorde als de rijen');
  });

  // Twee keer "Soort" in één formulier laat je raden welke je bedoelt: het
  // eerste is wát je maakt, het tweede wát voor feat het is.
  it('noemt de twee soort-velden verschillend', () => {
    assert.match(rv, /for="vd-categorie">Soort feat</, 'het tweede soort-veld heet nog gewoon Soort');
    assert.ok(!/dm-form-label">Prerequisite</.test(rv), 'de oude kop staat er weer');
  });

  // **De namen zijn PHB-termen.** Dit zijn D&D-begrippen en die blijven
  // Engels, zoals overal in deze app; alleen wat géén PHB-term is blijft
  // Nederlands.
  it('gebruikt de Engelse termen in beide keuzelijsten', async () => {
    const G = await import('../public/js/geeft.js');
    const E = await import('../public/js/eisen.js');
    for (const [lijst, naam] of [[G.GEEFT_SOORTEN, 'geeft'], [E.EIS_SOORTEN, 'eisen']]) {
      for (const s of lijst) {
        assert.ok(!/^Een |^Kan /.test(s.label), `${naam}: "${s.label}" leest als een omschrijving`);
      }
    }
    const geeft = Object.fromEntries(G.GEEFT_SOORTEN.map(s => [s.v, s.label]));
    assert.equal(geeft.zintuig, 'Sense');
    assert.equal(geeft.taal, 'Language');
    assert.equal(geeft.spreuk, 'Spell');
    assert.equal(Object.fromEntries(E.EIS_SOORTEN.map(s => [s.v, s.label])).caster, 'Spellcasting');
    // En elk soort draagt een icoon, zodat twaalf regels niet als lijst lezen.
    for (const s of G.GEEFT_SOORTEN) assert.ok(s.icon, `${s.v} heeft geen icoon`);
  });

  // **Van tabje wisselen mag niets kwijtmaken.** Het venster tekent zich
  // opnieuw en leest dan `_edit`, niet de velden — dus wat je net intikte was
  // weg zodra je op het andere tabje drukte. Elke andere handler begint met
  // `_editorLees()`; deze was de uitzondering.
  it('leest het formulier voor het van tabje wisselt', () => {
    const a = rv.indexOf('featTab(id) {');
    assert.ok(a > 0, 'featTab staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n  },', a));
    assert.match(blok, /_editorLees\(\)/, 'featTab leest het formulier niet voor het hertekent');
    assert.ok(blok.indexOf('_editorLees()') < blok.indexOf('_editorHerteken()'),
      'er wordt hertekend voordat er gelezen is');
  });

  // Een spreukkeuze is zelden "een willekeurige spreuk": het boek zegt "a
  // cantrip of your choice from the Sorcerer spell list".
  it('laat een spreukkeuze filteren op niveau, lijst en school', () => {
    for (const f of ['spellNiveau']) {
      assert.match(rv, new RegExp(`sel\\('${f}'`), `${f} staat niet in de keuzerij`);
    }
    // **De school ging op 3 dec 2026 dezelfde kant op als de lijst**: Fey-
    // Touched zegt "one level 1 spell from the Divination or Enchantment
    // school of magic", en één `sel()` houdt één waarde. Dus chips, en die
    // bewering is vervangen in plaats van aangepast.
    assert.match(rv, /window\.vaardigheden\.spellSchoolErbij\(/,
      'er valt geen tweede school bij te zetten');
    // **De lijst is op 2 dec 2026 van een keuzelijst naar chips gegaan**, en
    // daarom staat hij niet meer in de lus hierboven. Arcane Undertaker laat je
    // "one Cleric or Wizard cantrip" kiezen, en één `sel()` houdt één waarde —
    // dus die bewering is niet aangepast maar vervangen door wat we nu willen.
    assert.match(rv, /window\.vaardigheden\.spellLijstErbij\(/,
      'er valt geen tweede spell list bij te zetten');
    // En ze moeten ook teruggelezen worden, anders zijn ze na opslaan weg.
    const a = rv.indexOf("if (soort === 'spell') {");
    assert.ok(a > 0, 'de filters worden niet teruggelezen uit de DOM');
    const api = kaal(fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8'));
    // De hele regel inclusief zijn controle: een uitgeschakelde `if` laat de
    // toekenning staan, en dan blijft een toets op alleen die toekenning groen.
    assert.match(api, /if \(\/\^\(0\|\[1-9\]\)\$\/\.test\(niv\)\) spell\.spellNiveau = niv;/,
      'de server bewaart het niveau niet, of niet meer gecontroleerd');
    assert.match(api, /\.\.\.spell,/, 'de server geeft de filters niet terug');
  });

  it('geeft elke keuzesoort een PHB-term en een icoon', () => {
    const a = rv.indexOf('const _KEUZE_SOORTEN = [');
    const blok = rv.slice(a, rv.indexOf('];', a));
    for (const [v, label] of [['tool', 'Tool'], ['language', 'Language'],
                              ['spell', 'Spell or Cantrip'], ['ability', 'Ability Score']]) {
      assert.match(blok, new RegExp(`v: '${v}',\\s+label: '${label}'`), `${v} heet nog anders`);
    }
    const zonder = [...blok.matchAll(/v: '(\w+)',(?![^\n]*icon:)/g)].map(m => m[1]);
    assert.deepEqual(zonder, [], 'deze keuzesoorten hebben geen icoon: ' + zonder.join(', '));
  });

  it('heeft een knop die de zin uitleest', () => {
    assert.match(rv, /eisUitTekst\(\) \{/, 'de knop bestaat niet');
    const a = rv.indexOf('eisUitTekst() {');
    const blok = rv.slice(a, rv.indexOf('\n  },', a));
    assert.match(blok, /eisenUit\(/, 'hij gebruikt de parser niet');
    // Een voorstel, geen migratie: de zin zelf blijft staan.
    assert.ok(!/_edit\.vereist = ''/.test(blok), 'de oorspronkelijke zin wordt gewist');
  });
});
