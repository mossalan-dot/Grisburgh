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
    // Sinds 13 dec leest hij ook de optelling mee: "plus your Cleric level".
    assert.deepEqual(G.worpenUitTekst('taking Radiant damage equal to 2d10 plus your Cleric level'),
      [{ soort: 'worp', worp: '2d10', plus: 'level', schade: 'Radiant' }]);
  });

  it('leest een trap uit, met de schadesoort van de eerste', () => {
    const uit = G.worpenUitTekst(
      'deals 1d6 Lightning damage, increasing to 2d6 at 10th level, 3d6 at 15th level, and 4d6 at 20th level');
    assert.deepEqual(uit.map(d => `${d.worp}@${d.level || 0}`), ['1d6@0', '2d6@10', '3d6@15', '4d6@20']);
    assert.ok(uit.every(d => d.schade === 'Lightning'),
      'de trappen erven de schadesoort niet — die staat maar één keer in de tekst');
  });

  // **Tijdelijke HP zijn geen genezing** — ze stapelen niet en vullen niet aan
  // tot je maximum — en sinds 14 dec 2026 staan ze als eigen stand (`wat`) op
  // de worp in plaats van samen met genezing onder één vinkje.
  it('herkent genezing en tijdelijke HP, en houdt ze uit elkaar', () => {
    assert.deepEqual(G.worpenUitTekst('you restore 2d6 hit points to that creature'),
      [{ soort: 'worp', worp: '2d6', wat: 'heelt' }]);
    assert.deepEqual(G.worpenUitTekst('the creature gains 1d8 temporary hit points'),
      [{ soort: 'worp', worp: '1d8', wat: 'thp' }]);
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
      assert.ok(['heelt', 'thp'].includes(uit[0].wat), 'als schade gelezen in plaats van als HP');
    }
    // En de twee worden niet door elkaar gehaald: wie "temporary" zegt krijgt
    // geen genezing op zijn kaartje.
    assert.equal(G.worpenUitTekst('temporary hit points equal to 1d6 plus your cleric level')[0].wat, 'thp');
    assert.equal(G.worpenUitTekst('you can restore a number of hit points to that creature equal to 2d6 + your Wisdom modifier')[0].wat, 'heelt');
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
    // **Vier standen sinds 14 dec 2026**, dus de klasse wordt gebouwd in plaats
    // van uitgeschreven: `heelt` houdt de hart-variant van een drankje in de
    // Boedel, `thp` en `minder` kregen er een. Dat ze alle vier een opmaak
    // hébben is wat telt — een klasse die theme.css niet kent doet niets, en
    // dan staat een Temporary HP-pil er als gewone schade bij.
    for (const [naam, src] of [['Heldenboek', rv], ['tijdlijn', rp]]) {
      assert.match(src, /card-damage-pill--\$\{|card-damage-pill--heal/,
        `de ${naam}-pil kent geen varianten meer`);
    }
    const zonderCommentaar = css.replace(/\/\*[\s\S]*?\*\//g, '');
    // **En vier verschillende kleuren.** Rood is schade, groen genezing, blauw
    // Temporary HP, geel schade verlagen. Twee standen die dezelfde kleur
    // krijgen zijn op een kaartje niet uit elkaar te houden — dan kun je de
    // stand net zo goed weglaten.
    const kleur = (variant) => {
      const m = zonderCommentaar.match(new RegExp(`\\.card-damage-pill--${variant} \\{[^}]*background:\\s*([^;]+);`));
      return m ? m[1].trim() : '';
    };
    const kleuren = ['heal', 'thp', 'minder'].map(kleur);
    assert.ok(kleuren.every(Boolean), 'een variant heeft geen eigen achtergrond');
    assert.strictEqual(new Set(kleuren).size, 3, 'twee standen delen hun kleur');
    for (const variant of ['heal', 'thp', 'minder']) {
      assert.ok(zonderCommentaar.includes(`.card-damage-pill--${variant} `)
        || zonderCommentaar.includes(`.card-damage-pill--${variant}{`)
        || zonderCommentaar.includes(`.card-damage-pill--${variant}:`),
        `card-damage-pill--${variant} heeft geen opmaak`);
    }
  });

  // **En de editor moet die stand ook kunnen zetten.** Dat ging bij het
  // bouwen één keer mis: geeft.js, de route, de pil en de CSS waren om, maar
  // het formulier stond nog op het oude vinkje — en de toetsen bleven groen,
  // want geen van alle keek naar het formulier. Gemerkt door in de browser te
  // kijken, en dat is precies het gat dat deze toets dicht.
  it('laat de stand in het formulier kiezen', () => {
    assert.match(rv, /worp:\s*\{ velden: \[[^\]]*'wat'[^\]]*\]/,
      'de worprij vraagt niet om een stand');
    assert.ok(!/velden: \[[^\]]*'heelt'/.test(rv), 'het oude vinkje staat er nog in de veldenlijst');
    assert.match(rv, /f === 'wat' && d\.soort === 'worp'/, 'er is geen keuzelijst voor de stand');
    assert.match(rv, /kies\('wat', WORP_WAT\.map\(o => \[o\.v, o\.label\]\), worpWatVan\(d\)\)/,
      'de keuzelijst leest de stand niet via worpWatVan — dan staat een oude `heelt: true` op Schade');
    // En een schadesoort hoort alleen bij schade.
    assert.match(rv, /f === 'schade' && d\.soort === 'worp' && worpWatVan\(d\) !== 'schade'/,
      'bij genezing of Temporary HP staat er nog een veld voor een schadesoort');
    // Van stand wisselen moet de rij hertekenen, anders blijft dat veld staan.
    assert.match(rv, /const _HERTEKEN_BIJ = \[[^\]]*'wat'/, 'de rij wordt niet hertekend bij een andere stand');
  });

  // **Veertien van de zestien Temporary HP-regels noemen geen dobbelsteen.**
  // "equal to your Proficiency Bonus", "2 times your Proficiency Bonus", "your
  // character level" — dat is een optelling zonder steen. Zonder dat die mag,
  // is de helft van de groep waar deze stand voor bedoeld is niet in te
  // voeren, en dan is de stand een knop die niets kan.
  it('neemt een worp zonder dobbelsteen aan, maar niet bij schade', async () => {
    const G = await import('../public/js/geeft.js');
    const api = require('../routes/api.js');
    // Een optelling zonder steen mag: "Temporary HP equal to your Proficiency
    // Bonus".
    assert.deepStrictEqual(api.geeftUitBody([{ soort: 'worp', worp: '', wat: 'thp', plus: 'pb' }]),
      [{ soort: 'worp', plus: 'pb', wat: 'thp' }]);
    // **En een kaal getal ook.** "You gain 5 temporary hit points" (Call the
    // Hunt), "2 temporary hit points" (Storm Aura). Dat werd geweigerd — en
    // een geweigerde deelregel liet de **hele benefit** verdwijnen: de DM
    // tikte "1 + PB", drukte op opslaan, en de rij was weg zonder een woord.
    assert.deepStrictEqual(api.geeftUitBody([{ soort: 'worp', worp: '5', wat: 'thp', plus: 'pb' }]),
      [{ soort: 'worp', worp: '5', plus: 'pb', wat: 'thp' }]);
    // `0` leest als "niets": dan is de optelling het hele getal.
    assert.deepStrictEqual(api.geeftUitBody([{ soort: 'worp', worp: '0', wat: 'thp', plus: 'pb' }]),
      [{ soort: 'worp', plus: 'pb', wat: 'thp' }]);
    // **Wat de app niet kan lezen laat hij liggen — de rij niet.** Eén
    // typefout in dit ene veld nam eerst de stand, de optelling én de
    // schadesoort mee. Nu blijft de rij staan zonder worp, valt hij op het
    // kaartje terug op "een worp" en staat hij in de editor open: je ziet wat
    // er mist.
    assert.deepStrictEqual(api.geeftUitBody([{ soort: 'worp', worp: 'de helft van je level', wat: 'thp', plus: 'pb' }]),
      [{ soort: 'worp', plus: 'pb', wat: 'thp' }]);
    // Alleen een regel waar hélemaal niets in staat valt weg.
    assert.deepStrictEqual(api.geeftUitBody([{ soort: 'worp', worp: '' }]), [],
      'een lege worp hoort niet bewaard te worden');
    // En hij komt door tot op de pil: zonder steen is de optelling het getal.
    const d = { soort: 'worp', wat: 'thp', plus: 'pb' };
    assert.deepStrictEqual(G.worpVoorLevel([d], 5), d, 'hij krijgt geen pil');
    assert.deepStrictEqual(G.worpTrappen([d]), [d]);
    assert.strictEqual(G.worpFormule(d, { level: 5 }), '3', 'de pil toont "+3" of niets');
    assert.match(G.worpTekst(d), /Temporary HP gelijk aan je Proficiency Bonus/);
    // Een lege regel zonder allebei zegt nog steeds niets.
    assert.strictEqual(G.worpTekst({ soort: 'worp' }), 'een worp');
  });

  // De pil moet zeggen wát hij is. Een worp die Temporary HP geeft is geen
  // genezing: hij stapelt niet en vult niet aan tot je maximum.
  it('geeft elke stand zijn eigen woord en icoon', async () => {
    const { worpWatVan, worpWatIcoon, worpTekst, WORP_WAT } = await import('../public/js/geeft.js');
    assert.deepStrictEqual(WORP_WAT.map(o => o.v), ['schade', 'heelt', 'thp', 'minder']);
    // Het oude vinkje blijft gelezen; anders verliest elke genezing in de
    // campagne stil zijn hartje.
    assert.strictEqual(worpWatVan({ heelt: true }), 'heelt');
    assert.strictEqual(worpWatVan({}), 'schade');
    assert.strictEqual(worpWatVan({ wat: 'thp' }), 'thp');
    assert.strictEqual(worpWatVan({ wat: 'onzin' }), 'schade', 'een verzonnen stand wordt schade');
    const iconen = new Set(WORP_WAT.map(o => worpWatIcoon({ wat: o.v })));
    assert.strictEqual(iconen.size, 4, 'twee standen delen hun icoon');
    const sprite = fs.readFileSync(path.join(__dirname, '..', 'public', 'img', 'icons.svg'), 'utf8');
    for (const o of WORP_WAT) assert.ok(sprite.includes(`id="icon-${o.icoon}"`), `${o.icoon} staat niet in de sprite`);
    // En de zin: alleen schade draagt een schadesoort.
    assert.match(worpTekst({ worp: '1d6', wat: 'thp' }), /Temporary HP/);
    assert.match(worpTekst({ worp: '1d10', wat: 'minder' }), /minder schade/);
    assert.ok(!/Fire/.test(worpTekst({ worp: '1d6', wat: 'thp', schade: 'Fire' })),
      'een schadesoort lekt in een stand waar hij niet bestaat');
  });

  // **De worp-pil staat niet meer op het Heldenboek-kaartje** (20 dec 2026).
  // Hij las zijn getallen uit `geeft`, en die module is de ijskast in: wat een
  // feature doet zegt nu het teken *Roll*, en met welk getal schrijft de
  // speler op zijn eigen kaart. Twee kaartjes naast elkaar waarvan er één nog
  // een rood 2d8 droeg las als een fout; zo werd het gemeld.
  //
  // Wat bleef: de **tijdlijn** heeft zijn eigen pil, en die rekent wél met je
  // level en je modifier — dat is jouw blad, niet de bibliotheek.
  it('laat de worp aan de tijdlijn, niet aan de bibliotheek', () => {
    const kaart = rv.slice(rv.indexOf('function _merkenStrookHtml'), rv.indexOf('function _nivPenningenHtml'));
    assert.ok(!/_worpPillenHtml\(it/.test(kaart), 'het kaartje tekent de worp weer');
    assert.ok(!/\$\{it\.pill \? '' : _worpPillenHtml/.test(rv), 'de dichte tegel tekent hem weer');
    assert.ok(!/\$\{_worpPillenHtml\(it, \{ alles: true \}\)\}/.test(rv), 'de open tegel tekent hem weer');
    // En de tijdlijn houdt de zijne, mét het level erin.
    assert.match(rp, /worpVoorLevel\(geeft, level\)/, 'de tijdlijn toont niet de worp van dit level');
    assert.match(rp, /_worpPilHtml\(f, window\._lastPlayerProfile\?\.level \?\? 20\)/,
      'de tijdlijn leest het level niet van het blad');
  });

  // **Niet elke tweede worp is een trap van de eerste.** Battlerager Armor
  // doet 1d4 Piercing met je Strength modifier én 3 Piercing als je iemand
  // grijpt. Dat stond op het kaartje als één reeks — "1d4 … groeit naar 3" —
  // en zo werd het gemeld: "die twee lijken verbonden, maar ze staan los".
  it('zet twee losse worpen niet in één reeks', async () => {
    const { worpGroepen } = await import('../public/js/geeft.js');
    const battlerager = [
      { soort: 'worp', worp: '1d4', schade: 'Piercing', plus: 'mod', ab: 'str' },
      { soort: 'worp', worp: '3', schade: 'Piercing', mits: 'when you use the Attack action to grapple a creature' },
    ];
    assert.deepStrictEqual(worpGroepen(battlerager).map(g => g.map(d => d.worp)), [['1d4'], ['3']],
      'een worp met een eigen voorwaarde is geen volgende trap');
    // En een échte trap blijft wél één reeks: hetzelfde ding op een hoger level.
    const blades = [
      { soort: 'worp', worp: '2d6', schade: 'Psychic' },
      { soort: 'worp', worp: '3d6', schade: 'Psychic', level: 7 },
    ];
    assert.deepStrictEqual(worpGroepen(blades).map(g => g.map(d => d.worp)), [['2d6', '3d6']]);
    // Ook een andere stand is een andere worp: schade en Temporary HP horen
    // niet in dezelfde reeks.
    const gemengd = [
      { soort: 'worp', worp: '1d6', schade: 'Fire' },
      { soort: 'worp', worp: '1d6', wat: 'thp' },
    ];
    assert.strictEqual(worpGroepen(gemengd).length, 2);
    // En allebei de renderers delen die groepering.
    assert.match(rv, /worpGroepen\(it\?\.geeft\)/, 'het Heldenboek groepeert niet');
    assert.match(rp, /worpGroepen\(geeft\)/, 'de tijdlijn groepeert niet');
  });

  it('leest op het kaartje de stand van de worp, niet het oude vinkje', () => {
    // Hier stond nog `d.heelt`: een worp die Temporary HP geeft kwam daardoor
    // als gewone schade in beeld — rood, met een dobbelsteen. Gemeld bij
    // Reckless Abandon, dat zijn stand al wél droeg.
    assert.ok(!/card-damage-pill\$\{d\.heelt/.test(rv), 'het Heldenboek kent alleen genezing');
    assert.match(rv, /icon\(worpWatIcoon\(d\)/, 'het icoon volgt de stand niet');
    assert.match(rp, /icon\(worpWatIcoon\(/, 'de tijdlijn volgt de stand niet');
    assert.match(rp, /_worpPilHtml\(f, window\._lastPlayerProfile\?\.level \?\? 20\)/,
      'de tijdlijn leest het level niet van het blad');
  });

  it('staat niet op dezelfde plek als de actiepillen', () => {
    // Die liggen linksboven; twee absolute blokken op één coördinaat is
    // precies hoe de actiepil eerder onder de plaat verdween.
    const acties = css.match(/\.vaardig-card\.tegel \.vaardig-merken \{[^}]*\}/);
    const worpen = css.match(/\.vaardig-card\.tegel \.vaardig-card-worpen \{[^}]*\}/);
    assert.ok(acties && worpen, 'een van de twee blokken is niet opgemaakt');
    // Het anker zit op de strook en niet op één van de twee pillen: de tags
    // bleven anders static en verdwenen achter de plaat.
    assert.match(acties[0], /top: 7px/);
    assert.match(worpen[0], /bottom: 46px/, 'de worp ligt over de actiepillen');
    // En boven de plaat, anders schildert die eroverheen. Dezelfde laag als
    // bij een voorwerp (12), want het is dezelfde pil in dezelfde rol.
    assert.match(worpen[0], /z-index: 12/);
    // **De pil is zélf absoluut gepositioneerd** — dat zie je niet aan de
    // naam, en zonder deze regel krijgt het omhullende blok de maat 0×0 en
    // zie je niets. Precies wat er misging: "ik zie de damage pill nog niet
    // in de verkleinde weergave". De voorwerptegel heeft dezelfde regel.
    const css2 = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const sel of ['.vaardig-card.tegel .vaardig-card-worpen .card-damage-pill',
                       '.prog-tegel-worp .card-damage-pill']) {
      const m = css2.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{[^}]*\\}'));
      assert.ok(m && /position:\s*static/.test(m[0]),
        `${sel} haalt de pil niet uit zijn absolute stand — dan is het blok 0×0`);
    }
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
    // De vorm: een kaal getal ("5 temporary hit points") of een worp, met
    // hooguit een vast getal erachter. `rollFlash` leest alleen cijfers, d
    // en +/-.
    assert.match(api, /\^\(\\d\{1,3\}\|\\d\{0,2\}d\\d\{1,3\}\(\[\+-\]\\d\{1,3\}\)\?\)\$/,
      'de vorm van de worp wordt niet getoetst');
    assert.match(api, /if \(wat !== 'schade'\) \{ uit\.wat = wat; delete uit\.schade; \}/,
      'genezing en een schadesoort kunnen samen in de data staan');
    // Het oude vinkje blijft gelezen worden, anders verliest elke genezing in
    // de campagne stil zijn hartje.
    assert.match(api, /d\.heelt === true \|\| d\.heelt === 'true'\) \? 'heelt'/,
      'een bestaande `heelt: true` wordt niet meer als genezing gelezen');
  });
});

// **Een naam uit de lijst "bestaat elders" is geen kaartje van deze campagne.**
//
// `bronnen/features-elders.json` noemt per houder de námen van features die de
// app niet mét tekst mag meeleveren — een wegwijzer, zodat je ziet dát ze
// bestaan. Die namen worden tegels, en die tegels kregen een verwijderknop die
// op een 404 strandde ("Verwijderen mislukt: Niet gevonden"). Zo werd het
// gemeld, bij Ardor en Vigor van een Duskling.
describe('Een wegwijzer valt niet te verwijderen, en zegt dat', () => {
  const rv = kaal(lees('public/js/render-vaardigheden.js'));

  it('merkt zo’n kaartje als zodanig', () => {
    const i = rv.indexOf('const uitVoorraad = (soort, bron, sub, naam, houder) =>');
    assert.ok(i > 0, 'de bouwer van de wegwijzers staat er niet');
    assert.match(rv.slice(i, i + 900), /elders: true/,
      'een wegwijzerkaartje is niet te onderscheiden van een eigen feature');
    // En de editor moet het weten, anders kan hij het niet zeggen.
    const z = rv.indexOf('  _edit = it');
    assert.match(rv.slice(z, z + 2400), /it\.elders \? \{ elders: true \}/,
      'de vlag wordt niet gezaaid in het bewerkvenster');
  });

  it('legt uit wat er aan de hand is in plaats van te stranden', () => {
    const i = rv.indexOf('  async verwijder() {');
    const blok = rv.slice(i, rv.indexOf('\n  },', i));
    assert.match(blok, /if \(_edit\.elders\)/, 'hij probeert het alsnog en krijgt een 404');
    // Vóór de bevestiging én vóór het verzoek: anders staat er eerst "weet je
    // het zeker" en dan alsnog een foutmelding.
    assert.ok(blok.indexOf('_edit.elders') < blok.indexOf('confirm('),
      'de vraag komt vóór de uitleg');
    assert.match(blok, /staat niet in deze campagne/);
  });
});

// **Ardor, Mobility en Vigor zijn geen features van een Duskling** maar de drie
// standen van zijn *Inner Magic* — zo staan ze ook in zijn eigen tekst. Ze
// stonden als losse namen in de wegwijzerlijst, en dus als drie kaartjes naast
// de feature die ze al opsomt.
describe('De opties van Inner Magic zijn geen eigen features', () => {
  it('staan niet meer in de lijst bestaat-elders', () => {
    const e = require('../bronnen/features-elders.json');
    const duskling = (e.species?.Duskling || []).map(x => x.naam);
    assert.deepEqual(duskling, ['Enhanced Jump', 'Inner Magic'],
      'Ardor, Mobility of Vigor staat er nog als eigen feature');
  });

  it('en de lijst is verder heel gebleven', () => {
    // **De lijst is op 20 dec 2026 flink geslonken, en dat hoort zo.** Hij
    // noemt wat de app *niet* meebrengt; sinds de classes-seed 73 subclasses
    // erbij zette zijn 119 van die wegwijzers een onwaarheid geworden en eruit
    // gehaald. Wat overblijft is species en varianten, plus een handvol
    // subclasses die Grisburgh ook niet heeft.
    const e = require('../bronnen/features-elders.json');
    const per = Object.fromEntries(['classes', 'subclasses', 'species', 'varianten']
      .map(g => [g, Object.values(e[g] || {}).reduce((s, l) => s + l.length, 0)]));
    const n = Object.values(per).reduce((a, b) => a + b, 0);
    assert.ok(n > 300, `nog maar ${n} namen — er is meer weggevallen dan bedoeld`);
    // Species en varianten horen er nog volledig in te staan: die brengt de
    // app niet mee, dus daar is de wegwijzer nog waar.
    assert.ok(per.species > 200, `species gekrompen naar ${per.species}`);
    assert.ok(per.varianten > 80, `varianten gekrompen naar ${per.varianten}`);
  });
});

// **Wat over de plaat ligt, hoort niet over een tekstblad te liggen.**
//
// Een opengeklapt kaartje bladert: portret, beschrijving, gegevens. De
// levelpenningen, de actiepil en de worp zijn absoluut gepositioneerd over het
// beeld — en bleven staan als je doorbladerde, dus hingen ze dwars door een
// alinea. Bij *Large Form* lag de penning over het woord in de kop.
describe('De pillen horen bij de plaat', () => {
  const rv = kaal(lees('public/js/render-vaardigheden.js'));
  const css = lees('public/css/theme.css');

  it('toont ze alleen op het portretblad, en ook na het bladeren', () => {
    // **Niet met een voorwaarde in de template.** `naar()` hertekent de tegel
    // niet — hij vervangt alleen de inhoud van `.tegel-blad` — dus zo'n
    // voorwaarde greep alleen bij het openen en bleven de pillen bij het
    // doorbladeren gewoon staan. Dat was de eerste poging, en je zag het niet
    // in de code maar wel op het scherm. Nu een attribuut op de tegel dat
    // meeschuift, met de CSS eraan.
    assert.match(rv, /data-blad="\$\{esc\(bladen\[j\]\.soort\)\}"/,
      'de tegel zegt niet welk blad er openstaat');
    assert.match(rv, /el\.dataset\.blad = bladen\[_kaartBlad\[key\]\]\.soort;/,
      'bij het bladeren schuift het attribuut niet mee');
    const css2 = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const regel = css2.match(/\.vaardig-card\.tegel--open\[data-blad\][^{]*\{[^}]*\}/);
    assert.ok(regel, 'er is geen regel die ze op een tekstblad verbergt');
    assert.match(regel[0], /display: none/);
    for (const k of ['vaardig-card-nivs', 'vaardig-card-acties', 'vaardig-card-worpen']) {
      assert.ok(regel[0].includes(k), `${k} blijft op een tekstblad staan`);
    }
  });

  it('hangt nooit twee penningen met hetzelfde getal op', () => {
    // Twee regels met dezelfde naam op hetzelfde level werden samengevoegd tot
    // `levels: [5, 5]`, en dan stond er twee keer een "5". De dubbele regel is
    // opgeruimd, maar het getal mag sowieso maar één keer verschijnen.
    const i = rv.indexOf('function _nivPenningenHtml(it)');
    const blok = rv.slice(i, rv.indexOf('\n}', i));
    assert.match(blok, /new Set/, 'de levels worden niet ontdubbeld');
    assert.match(blok, /\.filter\(l => l !== eis\)/,
      'een vast level dat ook de eis is, komt twee keer op het kaartje');
    assert.match(blok, /groei = uniek\(it\.groei\)\.filter\(l => l !== eis && !vast\.includes\(l\)\)/,
      'een groei op een level dat er al staat krijgt een eigen penning');
  });
});

// **Wat een keuzelijst tóónt, moet ook in de data staan.**
//
// Een `<select>` zonder lege eerste optie laat zijn eerste waarde zien, maar
// `_edit` draagt niets tot je hem aanraakt. Bij *Advantage* weigert de route
// een regel zonder `waarop` — dus koos je de soort, zag je "Saving throws"
// staan, sloeg je op, en was de benefit weg. Stil, want een geweigerde regel
// geeft geen melding. Zo werd het gemeld bij Brave van een Halfling.
describe('Een keuzelijst liegt niet over wat er opgeslagen wordt', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });
  const rv = kaal(lees('public/js/render-vaardigheden.js'));
  const api2 = kaal(lees('routes/api.js'));

  it('zaait elke keuzelijst die geen lege eerste optie heeft', () => {
    // **Niet per veld maar de regel erachter**, en die haal ik uit de code
    // zelf: elke `kies('veld', …)` in de benefitrij is een `<select>`, en een
    // select zonder lege eerste optie toont een waarde die nog nergens staat.
    // Zo'n veld moet dus gezaaid worden — in `geeftSoort` (bij het wisselen
    // van soort) of in `geeftVeld` (als de lijst er pas bij komt doordat je
    // iets anders koos). Deze toets telt ze op uit de bron, zodat een volgende
    // soort er vanzelf doorvalt in plaats van dat ik hem hier moet bijzetten.
    //
    // Twee zijn er al zo doorheen geglipt: `waarop` (Advantage verdween bij
    // het opslaan) en `ab` (Hooves kwam als "+ABI" op zijn kaartje).
    const i = rv.indexOf('function _geeftRijHtml(d, i, sub');
    const rij = rv.slice(i, rv.indexOf('const teken = GEEFT_SOORTEN', i));
    const velden = [...new Set([...rij.matchAll(/kies\('(\w+)'/g)].map(m => m[1]))];
    assert.ok(velden.length >= 5, `maar ${velden.length} keuzelijsten gevonden — leest deze toets nog wel de rij?`);
    // `wat` hangt aan de soort: bij een proficiency is het een eigen lijstje,
    // bij `lichaam` is het LICHAAM_WAT en bij een worp WORP_WAT. De strengste
    // telt — anders valt een lijst zonder lege optie hier stil doorheen, en dat
    // is precies hoe *Slaapt niet* erdoor glipte.
    const lijsten = { waarop: G.ADVANTAGE_WAAROP, terug: G.TERUG_OPTIES, formule: G.USES_FORMULES,
                      plus: G.WORP_PLUS, ab: Object.keys(G.AB_NAAM).map(v => ({ v })),
                      wie: G.ADVANTAGE_WIE, wat: [{ v: 'skill' }] };
    // **De zaai staat op één plek, en dat is zelf een reparatie.** Hij stond
    // overgetikt in `geeftSoort` én in `variantGeeftSoort`, en juist daardoor
    // liep er een achter: `lichaam` kreeg hem alleen in de eerste, zodat
    // *Slaapt niet* — de éérste stand van die lijst, dus degene waarbij er
    // nooit een change afgaat — nergens werd opgeslagen. Zo werd het gemeld.
    // `_GEEFT_STAND` is nu de lijst; `geeftVeld` zaait daarnaast wat pas
    // verschijnt doordat je iets ánders koos (plus → een ability modifier).
    // De drie plekken waar gezaaid wordt, elk bij naam opgezocht — niet "de
    // eerste 4000 tekens na geeftSoort", want dat venster viel net vóór
    // `geeftVeld` en meldde toen een zaai als ontbrekend die er wél stond.
    const brok = (van, tot) => {
      const i = rv.indexOf(van);
      assert.notStrictEqual(i, -1, `${van} is hernoemd — deze toets leest de verkeerde code`);
      return rv.slice(i, rv.indexOf(tot, i));
    };
    const zaai = brok('const _GEEFT_STAND = {', '\n  return d;\n};')
      + brok('  geeftSoort(i, soort) {', '\n  },')
      + brok('  geeftVeld(i, sleutel, waarde) {', '\n  },');
    for (const veld of velden) {
      const lijst = lijsten[veld];
      if (!lijst) continue;                      // geen lijst bekend: niets te toetsen
      if (lijst[0]?.v === '') continue;          // lege eerste optie = veilig
      // Twee schrijfwijzen: een regel in `_GEEFT_STAND` (`wat: …`) of een
      // toekenning (`l[i].ab = …`) waar de lijst pas bij een andere keuze
      // verschijnt.
      assert.match(zaai, new RegExp(`(\\.${veld} = |\\b${veld}:\\s)`),
        `de lijst voor "${veld}" begint met "${lijst[0]?.v}" en wordt nergens gezaaid — `
        + 'dan toont het formulier iets anders dan het opslaat');
    }

    // **Eén zaai is niet genoeg als een lijst in meer standen verschijnt.**
    // De ability-lijst komt in drie: bij *Ability Score* (altijd), bij een
    // teller met *een ability modifier* en bij een worp met *een ability
    // modifier*. Er stond één zaai — die van de eerste — en dus kwam Hooves als
    // "+ABI" op zijn kaartje.
    //
    // Dit stónd hier als een **telling**: aantal `kies('ab')` in de rij tegen
    // aantal zaaiingen. Die werd vacuüm zodra de rij die drie standen in één
    // `if (f === 'ab')` samenvatte — één rendersite, één zaai, altijd groen,
    // ook met de zaaiingen eruit. Gemeten met een kanarie (17 dec 2026). Nu de
    // drie **standen** bij naam, want dat is wat er echt moet kloppen.
    // **Vier momenten, niet drie.** Een stand kan op twee manieren ontstaan:
    // je zet `plus` op *een ability modifier* (een veldwissel, `geeftVeld`), of
    // je wisselt van soort terwijl hij dat al stond (`_geeftStand`). Een
    // patroon dat allebei dekt is er één te weinig — gemeten met een kanarie:
    // met de zaai in `geeftVeld` eruit bleef de toets groen omdat de regel in
    // `_geeftStand` hem alsnog matchte.
    for (const [moment, pat] of [
      ['de soort *Ability Score*',                /ability:\s*\{[^}]*\bab: 'str'/],
      ['een worp die op een ability modifier gezet wordt',   /sleutel === 'plus'[^\n]*\bab = 'str'/],
      ['een teller die op een ability modifier gezet wordt', /sleutel === 'formule'[^\n]*\bab = 'str'/],
      ['een soortwissel terwijl hij al op een modifier staat', /d\.plus === 'mod'[^\n]*\bab = 'str'/],
    ]) {
      assert.match(zaai, pat,
        `bij ${moment} verschijnt de ability-lijst en wordt er niets gezaaid — `
        + 'dan staat er straks "+ABI" op het kaartje');
    }
  });

  it('slaat Slaapt niet op — de eerste stand van zijn eigen lijst', () => {
    // De melding die de vijfde ronde opleverde. *Slaapt niet* staat vooraan in
    // LICHAAM_WAT, dus wie hem kiest raakt het veld nooit aan.
    assert.match(rv, /lichaam:\s*\{\s*wat:\s*LICHAAM_WAT\[0\]\.v\s*\}/,
      'de stand is overgetikt in plaats van uit de lijst gelezen');
    assert.strictEqual(G.LICHAAM_WAT[0].v, 'slaap', 'de lijst begint niet meer met Slaapt niet');
    // En de route moet hem aannemen, anders valt de benefit daar alsnog weg.
    const i = api2.indexOf("case 'lichaam': {");
    assert.ok(api2.slice(i, i + 400).includes("'slaap'"), 'de route weigert slaap');
  });

  it('laat staan wat de DM zelf koos', () => {
    const i = rv.indexOf('const _geeftStand = (soort, d) =>');
    assert.match(rv.slice(i, rv.indexOf('\n};', i)), /d\[k\] === undefined \|\| d\[k\] === ''/,
      'de helper overschrijft een gekozen waarde');
  });

  it('en de route weigert hem nog steeds als hij echt ontbreekt', () => {
    // De zaai is de reparatie, niet een reden om de zeef te laten vieren: een
    // advantage zónder waarop betekent niets.
    assert.match(api2, /if \(!_ADV_WAAROP\.includes\(w\)\) return null;/);
  });
});

// **Een vorm binnen een Option kan iets geven in plaats van iets te laten
// kiezen.** Half-Elf laat kiezen tussen *Skill Versatility* (twee skills: een
// vervolgkeuze) en *Drow Magic* (Dancing Lights, Faerie Fire, Darkness: drie
// vaste spreuken). Dat tweede kon nergens heen — een vorm droeg alleen een
// naam en een keuze — dus stond Drow Magic er als kale naam en wist de app
// niet wat je ervan krijgt.
describe('Een vorm met benefits', () => {
  const rv = kaal(lees('public/js/render-vaardigheden.js'));
  const api2 = kaal(lees('routes/api.js'));
  const css = lees('public/css/theme.css');

  it('bewaart ze op de server, langs dezelfde zeef als een feature', () => {
    assert.match(api2, /const geeftV = _geeftUitBody\(v\?\.geeft\);/,
      'de server keurt de benefits van een vorm zelf, of helemaal niet');
    assert.match(api2, /\.\.\.\(geeftV\.length \? \{ geeft: geeftV \} : \{\}\)/,
      'ze worden niet bewaard');
  });

  it('leest ze terug uit _edit en niet uit de DOM', () => {
    // Ze staan niet in een invoerveld maar in de lijst die de knoppen
    // bijhouden; hem bij het uitlezen vergeten betekent dat elke bewerking
    // aan de naam van een vorm zijn benefits wist. Precies de fout die eerder
    // bij de Options zat.
    assert.match(rv, /const geeftV = Array\.isArray\(oud\.geeft\) \? oud\.geeft : \[\];/,
      'de benefits van een vorm overleven het uitlezen niet');
  });

  it('heeft zijn handlers, en die worden ook echt bereikt', () => {
    // **De rij van een vorm is dezelfde renderer als die van een feature**,
    // met een `sub` die het adres draagt — dus de handlernamen staan in de
    // template achter een ternary (`${sub ? 'variantGeeftSoort' : …}`) in
    // plaats van letterlijk. Dat is het punt: één renderer. Een tweede, kleinere
    // was mijn eerste poging, en daar miste prompt wat een spreuk nodig heeft
    // (waarmee je hem cast, de voorwaarden) én het niveauveld — terwijl Drow
    // Magic zijn Faerie Fire juist pas op level 3 geeft.
    for (const h of ['variantGeeftErbij', 'variantGeeftVeld', 'variantGeeftWeg',
                     'variantGeeftSoort', 'variantVoorwaarde', 'variantKeuzeErbij']) {
      assert.match(rv, new RegExp(`  ${h}\\(`), `${h} bestaat niet`);
      assert.match(rv, new RegExp(`'${h}'|window\\.vaardigheden\\.${h}\\(`), `${h} wordt nergens aangeroepen`);
    }
    // En de rij krijgt écht een adres mee, anders schrijft een vorm in de
    // benefits van de feature zelf.
    assert.match(rv, /_geeftRijHtml\(d, i, \{ j, gi \}\)/, 'een vorm gebruikt de rij zonder adres');
    assert.match(rv, /const adres = sub \? `\$\{i\},\$\{sub\.j\},\$\{sub\.gi\}` : `\$\{i\}`;/,
      'er is geen plek die het adres bepaalt');
    // En de rij heeft opmaak: een klasse zonder regel is een rij die je niet ziet.
    const schoon = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const k of ['vd-variant-geeft', 'vd-variant-knoppen']) {
      assert.ok(schoon.includes(`.${k}`), `.${k} heeft geen opmaak`);
    }
  });

  it('zaait ook hier de advantage-keuzelijst', () => {
    // Dezelfde val als op een feature: de lijst toont "Saving throws" en de
    // data draagt niets, dus weigert de route de regel.
    // **Dezelfde helper, niet een tweede kopie.** Die kopie was er, en liep
    // achter: `lichaam` zat alleen in de featurerij.
    const i = rv.indexOf('  variantGeeftSoort(');
    assert.match(rv.slice(i, rv.indexOf('\n  },', i)), /_geeftStand\(soort, nieuw\)/,
      'een vorm zaait zijn keuzelijsten niet — of doet het met een eigen kopie');
    assert.ok(!/soort === 'advantage' && !nieuw\.waarop/.test(rv),
      'de overgetikte lijst staat er nog, en dan loopt er weer een achter');
  });

  it('beschrijft een vorm die alleen geeft met zijn benefits', () => {
    const i = rv.indexOf('function _variantNaamHint(v)');
    assert.match(rv.slice(i, rv.indexOf('\n}', i)), /if \(g\.length\) return geeftTekst\(g\)/,
      'een vorm zonder keuze maar met benefits heeft geen beschrijving');
  });
});

// **Advantage waarbij de worpsoort er niet toe doet.** "Advantage om in slaap
// te vallen" gaat over een situatie, niet over saving throws of checks — en
// "D20 Tests" is daar het verkeerde woord voor: dat is de PHB-term voor álle
// d20-worpen, die je juist in de zin zet.
describe('Advantage waarbij de soort niet uitmaakt', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });

  it('staat achteraan in de lijst, zodat Saving throws de standaard blijft', () => {
    const l = G.ADVANTAGE_WAAROP;
    assert.equal(l[0].v, 'save', 'de standaard is niet meer Saving throws');
    assert.equal(l[l.length - 1].v, 'alles');
  });

  it('laat de worpsoort weg uit de zin', () => {
    assert.equal(G.geeftTekst([{ soort: 'advantage', waarop: 'alles', naam: 'om in slaap te vallen' }]),
      'advantage om in slaap te vallen');
    assert.equal(G.geeftTekst([{ soort: 'advantage', waarop: 'save', naam: 'om in slaap te vallen' }]),
      'advantage op saving throws om in slaap te vallen');
    // Zonder bijzonderheid blijft er niets over om op te schrijven, en dan is
    // D20 Tests de enige lezing die klopt.
    assert.equal(G.geeftTekst([{ soort: 'advantage', waarop: 'alles' }]), 'advantage op D20 Tests');
  });

  it('wordt door de server aangenomen', () => {
    const api3 = lees('routes/api.js');
    assert.match(api3, /const _ADV_WAAROP = \['save', 'check', 'attack', 'initiative', 'd20', 'alles'\];/);
  });
});

// **Een worp komt vaak niet alleen.** "1d12 + your Strength modifier"
// (Totemic Attunement), "1d10 + your Fighter level" (Second Wind): 61 worpen
// in deze campagne dragen een optelling, waarvan 37 een ability modifier, 8
// een class level en 5 de Proficiency Bonus. Dat zijn exact de vormen die een
// teller al kent, dus dezelfde lijst en dezelfde rekenregel.
describe('Wat er bij de worp opgeteld wordt', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });
  const rv = kaal(lees('public/js/render-vaardigheden.js'));
  const rp = kaal(lees('public/js/render-progressie.js'));

  it('kent dezelfde vormen als een teller', () => {
    const uses = G.USES_FORMULES.map(o => o.v).filter(v => v && v !== 'keuze');
    const plus = G.WORP_PLUS.map(o => o.v).filter(Boolean);
    assert.deepEqual(plus.sort(), uses.sort(),
      'de twee lijsten lopen uiteen — dan rekent een worp anders dan een teller');
    assert.equal(G.WORP_PLUS[0].v, '', 'er is geen "niets erbij", dus de lijst liegt bij een nieuwe rij');
  });

  it('schrijft de optelling achteraan, niet tussen de worp en zijn soort', () => {
    // "1d10 + je Strength modifier Bludgeoning damage" leest als onzin.
    assert.equal(G.geeftTekst([{ soort: 'worp', worp: '1d12', schade: 'Bludgeoning', plus: 'mod', ab: 'str' }]),
      '1d12 Bludgeoning damage + je Strength modifier');
    assert.equal(G.geeftTekst([{ soort: 'worp', worp: '1d6', heelt: true, plus: 'pb' }]),
      '1d6 genezing + je Proficiency Bonus');
  });

  it('rekent hem uit zodra er een blad is', () => {
    const prof = { level: 9, Strength: 18 };
    const d = { soort: 'worp', worp: '1d12', plus: 'mod', ab: 'str' };
    assert.equal(G.worpPlusVan(d, prof), 4);
    assert.equal(G.worpFormule(d, prof), '1d12+4', 'de dobbelsteen kan dit niet gooien');
    // Zonder blad blijft het de kale worp: `rollFlash` leest geen woorden.
    assert.equal(G.worpFormule(d, null), '1d12');
    assert.equal(G.worpFormule({ soort: 'worp', worp: '2d6' }, prof), '2d6');
  });

  it('toont hem als woord in de bibliotheek en als getal op de tijdlijn', () => {
    assert.match(rv, /vaardig-worp-plus/, 'het Heldenboek noemt de optelling niet');
    assert.match(rv, /worpFormule\(d\)/, 'de bibliotheek gooit een formule met een blad erin');
    assert.match(rp, /const prof = window\._lastPlayerProfile \|\| null;/,
      'de tijdlijn leest het blad niet');
    assert.match(rp, /worpFormule\(d, prof\)/, 'de tijdlijn rekent de optelling niet uit');
  });

  it('leest hem uit de tekst, en laat samenstellingen liggen', () => {
    assert.deepEqual(G.worpenUitTekst('bludgeoning damage equal to 1d12 + your Strength modifier'),
      [{ soort: 'worp', worp: '1d12', plus: 'mod', ab: 'str', schade: 'Bludgeoning' }]);
    assert.deepEqual(G.worpenUitTekst('you regain 1d10 + your Fighter level hit points'),
      [{ soort: 'worp', worp: '1d10', plus: 'level', wat: 'heelt' }]);
    // "plus half your Barbarian level (round down)" en "+ your Dexterity
    // modifier and Monk level" zijn samenstellingen die de app niet kan
    // narekenen; dan liever de worp zonder optelling dan een verkeerde.
    const d = G.worpenUitTekst('takes extra damage equal to 1d6 + half your Barbarian level (round down)');
    assert.equal(d.length, 1);
    assert.ok(!d[0].plus, 'een samenstelling wordt alsnog als optelling gelezen');
  });

  it('wordt door de server aangenomen, en een los getal niet', () => {
    const api3 = require('../routes/api.js');
    assert.deepEqual(api3.geeftUitBody([{ soort: 'worp', worp: '1d12', plus: 'mod', ab: 'str' }]),
      [{ soort: 'worp', worp: '1d12', plus: 'mod', ab: 'str' }]);
    // Een vast getal hoort in de worp zelf ("2d6+3"), niet hier.
    const los = api3.geeftUitBody([{ soort: 'worp', worp: '1d12', plus: '3' }]);
    assert.deepEqual(los, [{ soort: 'worp', worp: '1d12' }]);
    assert.deepEqual(api3.geeftUitBody([{ soort: 'worp', worp: '2d6+3' }]), [{ soort: 'worp', worp: '2d6+3' }]);
  });
});

// **Een negatieve modifier telt mee.** `usesUit` rekent voor een *teller* en
// legt daar een ondergrens onder — min één use bestaat niet. Bij een worp wél:
// een Centaur met Strength 8 slaat voor 1d6−1. Klakkeloos hergebruiken maakte
// daar 1d6 van, en dat zag je nergens aan; gevonden door als speler te meten.
describe('De modifier op een echt blad', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });
  const d = { soort: 'worp', worp: '1d6', schade: 'Bludgeoning', plus: 'mod', ab: 'str' };

  it('rekent omhoog én omlaag', () => {
    assert.equal(G.worpFormule(d, { str: 18 }), '1d6+4');
    assert.equal(G.worpFormule(d, { str: 8 }), '1d6-1', 'een strafpunt wordt weggeslikt');
    // Nul hoort niet als "+0" in de formule.
    assert.equal(G.worpFormule(d, { str: 10 }), '1d6');
    assert.equal(G.worpPlusVan(d, { str: 8 }), -1);
  });

  it('leest het profiel zoals het echt is opgeslagen', () => {
    // Het blad draagt `str`, niet `Strength` — gemeten op productie.
    assert.equal(G.worpPlusVan(d, { str: 16 }), 3);
    // En zonder score: niets, in plaats van een verzonnen nul.
    assert.equal(G.worpPlusVan(d, { level: 5 }), null);
  });

  it('schrijft een strafpunt als een min en niet als "+ -1"', () => {
    assert.equal(G.worpTekst(d, { str: 8 }), '1d6 Bludgeoning damage − 1');
  });

  it('laat een teller zijn ondergrens houden', () => {
    // De reparatie mag niet doorslaan naar waar de vloer juist klopt: nul
    // uses van iets is geen bron.
    assert.equal(G.usesUit({ formule: 'mod', ab: 'str' }, { str: 8 }), 1);
  });
});

// **Een kale tak vóór een specifieke maakt die tweede onbereikbaar.**
//
// `_geeftRijHtml` bouwt de velden van een benefitrij met een reeks
// `if (f === '…')`, en die returnen allemaal. Een tak zonder soortvoorwaarde
// vangt dus álles af wat erna komt. Zo stond er bij een worp met *Niets erbij*
// alsnog een keuzelijst Strength: de voorwaarde `d.soort === 'worp' && d.plus
// === 'mod'` stond dertig regels lager en werd nooit bereikt. Zo werd het
// gemeld, en de suite bleef er groen bij.
describe('Geen onbereikbare tak in de veldbouwer', () => {
  const rv = kaal(lees('public/js/render-vaardigheden.js'));

  it('zet een kale tak nooit vóór een specifieke voor hetzelfde veld', () => {
    const i = rv.indexOf('function _geeftRijHtml(d, i, sub');
    const rij = rv.slice(i, rv.indexOf('const teken = GEEFT_SOORTEN', i));
    const takken = [...rij.matchAll(/^\s*if \(f === '(\w+)'(.*)$/gm)]
      .map(m => ({ veld: m[1], kaal: /^\s*\)/.test(m[2]), pos: m.index }));
    const eerstKaal = new Map();
    for (const t of takken) {
      if (t.kaal && !eerstKaal.has(t.veld)) eerstKaal.set(t.veld, t.pos);
      if (!t.kaal && eerstKaal.has(t.veld)) {
        assert.fail(`de tak voor "${t.veld}" met een voorwaarde staat ná een kale tak voor hetzelfde veld `
          + '— die wordt nooit bereikt, en je ziet het alleen op het scherm');
      }
    }
    // En de toets moet iets te toetsen hebben gehad.
    assert.ok(takken.length >= 15, `maar ${takken.length} takken gevonden — leest deze toets nog wel de rij?`);
  });

  it('toont de ability-lijst alleen waar die vraag bestaat', () => {
    const i = rv.indexOf("    if (f === 'ab') {");
    assert.ok(i > 0, 'de ab-tak is van vorm veranderd');
    assert.match(rv.slice(i, i + 220), /d\.soort === 'worp' && d\.plus !== 'mod'\) return '';/,
      'bij een worp zonder optelling staat er alsnog een keuzelijst');
  });
});

// **`Array.map` geeft drie argumenten mee.** `_geeftRijHtml` kreeg op 13 dec
// een derde parameter (`sub`, het adres van een benefit op een vorm), en een
// kale `map(_geeftRijHtml)` schoof daar de hele array in. Elke rij dacht toen
// dat hij een vorm was: de handlers werden `variantGeeftSoort(1,undefined,
// undefined,…)` en geen enkele keuzelijst deed nog iets. De broncode-toetsen
// bleven er groen bij — ze lezen wát er staat, niet hoe het wordt aangeroepen.
describe('Een rijbouwer wordt nooit kaal aan map gegeven', () => {
  const rv = kaal(lees('public/js/render-vaardigheden.js'));

  it('roept elke bouwer met een eigen pijlfunctie aan', () => {
    for (const f of ['_geeftRijHtml', '_keuzeRijHtml', '_eisRijHtml', '_spreukRijHtml']) {
      assert.ok(!new RegExp(`\\.map\\(${f}\\)`).test(rv),
        `${f} wordt kaal aan map gegeven — dan krijgt zijn derde parameter de hele array`);
    }
  });

  it('tekent helemaal geen benefitrijen meer in de editor', () => {
    // Deze toets ging erover dat een benefitrij twee argumenten kreeg en niet
    // drie (een kale map gaf de hele array door als vorm-adres). Sinds de
    // module de ijskast in is, tekent de editor die rijen niet meer — dus is
    // de vraag niet "met hoeveel argumenten" maar "helemaal niet".
    assert.ok(!/gaven\.map\(/.test(rv), 'de benefitrijen staan er weer');
  });
});
