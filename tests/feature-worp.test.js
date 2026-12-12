// **De worp van een feature, als knop — dezelfde mechaniek als bij een wapen.**
//
// Een dolk toont zijn 1d4 op zijn tegel en gooit hem met één tik
// (`_tegelWorpPillen` in render-campagne.js). 229 features in deze campagne
// noemen een dobbelsteen in hun tekst en hadden dat niet: je moest de worp uit
// de lopende tekst vissen en met de hand in het dobbelpaneel tikken.
//
// Drie keuzes die deze toets vastlegt:
//
//  1. **Een worp is een benefit**, geen nieuw veld op de feature. Dan erft hij
//     alles wat een benefit al heeft — het niveauveld (dus de trap per level),
//     de `mits`, de editorrij, de route.
//  2. **De trap is dat niveauveld.** "increasing to 2d6 at 10th level, 3d6 at
//     15th level" zijn drie regels met een eigen level, niet één veld met een
//     tabel erin. Op de tijdlijn geldt de hoogste die je gehaald hebt.
//  3. **Afleiden uit de tekst is een voorstel en weigert bij twijfel.** Van de
//     346 worpen in de featureteksten is maar een deel schade: "until you
//     finish 2d4 Long Rests" is tijd, "instead of restoring 2d6" een voorbeeld,
//     "roll 1d6 and subtract" geen schade. Zonder die zeef krijgt de helft van
//     de campagne een knop die liegt.
const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*(\/\/|\*|\/\*|<!--)/.test(r)).join('\n');

describe('Een worp als benefit', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });

  it('staat in de soortenlijst en landt nergens op het blad', () => {
    const o = G.GEEFT_SOORTEN.find(x => x.v === 'worp');
    assert.ok(o, 'de soort bestaat niet');
    assert.equal(o.icon, 'dice', 'een ander teken dan de dobbelsteen van een wapen');
    // Een worp is geen stand maar iets wat je gooit: er is geen vakje voor.
    assert.equal(G.BLADVELD.worp(), null);
  });

  it('schrijft hem op zoals de PHB dat doet', () => {
    assert.equal(G.geeftTekst([{ soort: 'worp', worp: '1d6', schade: 'Fire' }]), '1d6 Fire damage');
    assert.equal(G.geeftTekst([{ soort: 'worp', worp: '2d4', heelt: true }]), '2d4 genezing');
    // Zonder soort gewoon de worp: 26 van de 229 zijn genezing en niet elke
    // worp heeft een schadesoort.
    assert.equal(G.geeftTekst([{ soort: 'worp', worp: '1d10' }]), '1d10');
    // En de voorwaarde blijft eraan hangen, net als bij elke andere benefit.
    assert.match(G.geeftTekst([{ soort: 'worp', worp: '1d6', mits: 'terwijl je raast' }]), /terwijl je raast/);
  });

  it('geeft per level de trap die je gehaald hebt', () => {
    const l = [{ soort: 'worp', worp: '1d6' }, { soort: 'worp', worp: '2d6', level: 10 },
               { soort: 'worp', worp: '3d6', level: 15 }];
    assert.equal(G.worpVoorLevel(l, 1).worp, '1d6');
    assert.equal(G.worpVoorLevel(l, 9).worp, '1d6');
    assert.equal(G.worpVoorLevel(l, 10).worp, '2d6');
    assert.equal(G.worpVoorLevel(l, 14).worp, '2d6');
    assert.equal(G.worpVoorLevel(l, 20).worp, '3d6');
    assert.equal(G.worpTrappen(l).map(d => d.worp).join(','), '1d6,2d6,3d6', 'de trappen staan niet op volgorde');
    // Een lege lijst en een lijst zonder worp geven niets terug, niet een
    // halve regel waar de pil dan op stuk zou lopen.
    assert.equal(G.worpVoorLevel([], 5), null);
    assert.equal(G.worpVoorLevel([{ soort: 'worp', worp: '' }], 5), null);
  });
});

describe('De worp uit de tekst lezen', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });

  it('vindt de twee vormen waarin de PHB schade opschrijft', () => {
    // Schade ná de worp…
    assert.deepEqual(G.worpenUitTekst('the armor deals 1d4 Piercing damage'),
      [{ soort: 'worp', worp: '1d4', schade: 'Piercing' }]);
    // …en ervóór, wat de helft van de gevallen is ("damage equal to 1d6").
    assert.deepEqual(G.worpenUitTekst('takes extra damage equal to 1d6 plus half your Barbarian level'),
      [{ soort: 'worp', worp: '1d6' }]);
    assert.deepEqual(G.worpenUitTekst('taking Radiant damage equal to 2d10 plus your Cleric level'),
      [{ soort: 'worp', worp: '2d10', schade: 'Radiant' }]);
  });

  it('leest een trap uit, met de schadesoort van de eerste', () => {
    const uit = G.worpenUitTekst(
      'deals 1d6 Lightning damage, increasing to 2d6 at 10th level, 3d6 at 15th level, and 4d6 at 20th level');
    assert.deepEqual(uit.map(d => `${d.worp}@${d.level || 0}`), ['1d6@0', '2d6@10', '3d6@15', '4d6@20']);
    assert.ok(uit.every(d => d.schade === 'Lightning'),
      'de trappen erven de schadesoort niet — die staat maar één keer in de tekst');
  });

  it('herkent genezing en tijdelijke HP', () => {
    assert.deepEqual(G.worpenUitTekst('you restore 2d6 hit points to that creature'),
      [{ soort: 'worp', worp: '2d6', heelt: true }]);
    assert.deepEqual(G.worpenUitTekst('the creature gains 1d8 temporary hit points'),
      [{ soort: 'worp', worp: '1d8', heelt: true }]);
    // **"equal to" staat er net zo vaak bij als niet**, en met een paar
    // woorden ertussen. Deze drie stonden in de campagne en werden gemist tot
    // de ruimte in het patroon zat: 11 features erbij in de sweep.
    for (const t of [
      'You grant it temporary hit points equal to 1d6 plus your cleric level',
      'a number of Temporary Hit Points equal to 2d6 plus your Wisdom modifier',
      'you can restore a number of hit points to that creature equal to 2d6 + your Wisdom modifier',
    ]) {
      const uit = G.worpenUitTekst(t);
      assert.equal(uit.length, 1, `gemist: "${t.slice(0, 40)}…"`);
      assert.equal(uit[0].heelt, true, 'als schade gelezen in plaats van als genezing');
    }
  });

  it('weigert bij twijfel, en dat is het punt', () => {
    // Elk van deze vier stond écht in de campagne en zou een knop hebben
    // gekregen die niet klopt.
    for (const [waarom, tekst] of [
      ['tijd',       "you can't use it again until you finish 2d4 Long Rests"],
      ['voorbeeld',  'For example, instead of restoring 2d6 Hit Points to a creature'],
      ['geen schade','succeeds on that saving throw, roll 1d6 and subtract the number rolled'],
      ['een tabel',  'destroys the previous map. Star Map | 1d6 | Map Form | | 1 | A scroll'],
      ['een d20',    'roll 2d20 and use the higher result'],
    ]) {
      assert.deepEqual(G.worpenUitTekst(tekst), [], `een worp die ${waarom} is kreeg een pil`);
    }
  });

  it('noemt dezelfde worp op hetzelfde level één keer', () => {
    const uit = G.worpenUitTekst('deals 1d6 Fire damage. The 1d6 Fire damage ignores Resistance.');
    assert.equal(uit.length, 1, 'een herhaling in de tekst levert een tweede regel op');
  });
});

describe('De pil op de kaart', () => {
  const rv = kaal(lees('public/js/render-vaardigheden.js'));
  const rp = kaal(lees('public/js/render-progressie.js'));
  const css = lees('public/css/theme.css');

  it('gebruikt dezelfde roller en dezelfde pil als een wapen', () => {
    for (const [naam, src] of [['Heldenboek', rv], ['tijdlijn', rp]]) {
      assert.match(src, /window\.dice\?\.rollFlash\(/, `de ${naam}-pil rolt niet`);
      assert.match(src, /class="card-damage-pill/, `de ${naam}-pil gebruikt een eigen klasse`);
    }
    // Genezing krijgt dezelfde hart-variant als een drankje in de Boedel.
    assert.match(rv, /card-damage-pill--heal/);
    assert.match(rp, /card-damage-pill--heal/);
  });

  it('toont in de bibliotheek alle trappen en op de tijdlijn die van je level', () => {
    assert.match(rv, /const trappen = worpTrappen\(it\?\.geeft\)/,
      'het Heldenboek kiest één worp — maar daar hangt geen personage onder');
    assert.match(rp, /worpVoorLevel\(geeft, level\)/, 'de tijdlijn toont niet de worp van dit level');
    assert.match(rp, /_worpPilHtml\(f, window\._lastPlayerProfile\?\.level \?\? 20\)/,
      'de tijdlijn leest het level niet van het blad');
  });

  it('staat niet op dezelfde plek als de actiepillen', () => {
    // Die liggen linksboven; twee absolute blokken op één coördinaat is
    // precies hoe de actiepil eerder onder de plaat verdween.
    const acties = css.match(/\.vaardig-card\.tegel \.vaardig-card-acties \{[^}]*\}/);
    const worpen = css.match(/\.vaardig-card\.tegel \.vaardig-card-worpen \{[^}]*\}/);
    assert.ok(acties && worpen, 'een van de twee blokken is niet opgemaakt');
    assert.match(acties[0], /top: 7px/);
    assert.match(worpen[0], /bottom: 34px/, 'de worp ligt over de actiepillen');
    // En boven de plaat, anders schildert die eroverheen.
    assert.match(worpen[0], /z-index: 5/);
  });

  it('heeft opmaak voor elke klasse die hij uitstuurt', () => {
    const schoon = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const k of ['vaardig-card-worpen', 'prog-tegel-worp', 'prog-geeft-worpen', 'card-damage-pill--straks']) {
      assert.ok(schoon.includes(`.${k}`), `.${k} heeft geen enkele regel — dan gebeurt er niets en klaagt niemand`);
    }
  });
});

describe('De route bewaart alleen een rolbare worp', () => {
  const api = kaal(lees('routes/api.js'));

  it('kent de soort', () => {
    const m = api.match(/const _GEEFT_SOORTEN = \[([\s\S]*?)\];/);
    assert.ok(m && /'worp'/.test(m[1]), 'de server filtert de worp weg');
  });

  it('weigert wat de dobbelsteen niet kan gooien', () => {
    // "1d12 + your Strength modifier" hoort in de tekst van de feature, niet
    // in dit veld: `rollFlash` leest alleen cijfers, d en +/-.
    assert.match(api, /\^\\d\{0,2\}d\\d\{1,3\}\(\[\+-\]\\d\{1,3\}\)\?\$/,
      'de vorm van de worp wordt niet getoetst');
    assert.match(api, /if \(d\.heelt === true \|\| d\.heelt === 'true'\) \{ uit\.heelt = true; delete uit\.schade; \}/,
      'genezing en een schadesoort kunnen samen in de data staan');
  });
});
