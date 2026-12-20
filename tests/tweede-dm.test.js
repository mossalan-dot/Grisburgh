const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => JSON.parse(fs.readFileSync(path.join(W, p), 'utf8'));
const lijst = (x) => (Array.isArray(x) ? x : []);

// **Wat een tweede DM meekrijgt** (20 dec 2026).
//
// Tot vandaag kreeg hij namen en getallen: de seed droeg 62 subclasses met 83
// features, en van de beschrijvingen alleen wat onder de SRD 5.2 valt. Dat
// hoorde bij de afspraak dat shipped bronnen geen proza dragen.
//
// Die afspraak is bewust omgezet — het gaat om één tweede DM en niet om brede
// verspreiding — en Grisburghs classes, subclasses, species en feats staan nu
// compleet in de seed, mét tekst. Wat níét meegaat zijn de **beelden**: dat
// zijn 559 bestanden van samen 81 MB, en die horen niet in git. Ze komen langs
// `POST /bron/heldenboekbeelden`, die ze uit de beheercampagne kopieert.
describe('Wat een tweede DM meekrijgt', () => {
  const seed  = lees('bronnen/class-progression.json');
  const feats = lees('bronnen/feats-2024.json');

  const features = function* () {
    for (const [groep, bak] of [['classes', seed.classes], ['species', seed.species], ['backgrounds', seed.backgrounds]]) {
      for (const [houder, def] of Object.entries(bak || {})) {
        for (const l of Object.values(def.levels || {})) for (const f of lijst(l)) yield [`${groep}|${houder}`, f];
        for (const [sub, sd] of Object.entries(def.subclasses || {})) {
          for (const l of Object.values(sd.levels || {})) for (const f of lijst(l)) yield [`${groep}|${houder}|${sub}`, f];
        }
      }
    }
  };

  it('draagt de hele classes-sectie, niet alleen de namen', () => {
    const subs = Object.values(seed.classes || {}).flatMap(c => Object.keys(c.subclasses || {}));
    assert.ok(subs.length >= 130, `maar ${subs.length} subclasses — de classes-seed is niet gedraaid`);
    const subFeatures = Object.values(seed.classes || {})
      .flatMap(c => Object.values(c.subclasses || {}))
      .flatMap(sc => Object.values(sc.levels || {}).flat());
    assert.ok(subFeatures.length >= 650,
      `maar ${subFeatures.length} subclass-features — vroeger waren het er 83`);
  });

  it('geeft bijna alles een beschrijving', () => {
    const alle = [...features()];
    const zonder = alle.filter(([, f]) => !String(f.desc || '').trim());
    assert.ok(alle.length > 1000, `maar ${alle.length} features in de seed`);
    assert.ok(zonder.length < 40,
      `${zonder.length} features zonder tekst — de teksten-seed is niet gedraaid`);
    const metFeat = lijst(feats.general).concat(lijst(feats.epic)).filter(f => String(f.desc || '').trim());
    assert.ok(metFeat.length > 150, `maar ${metFeat.length} feats met tekst`);
  });

  // **De beelden niet.** 559 bestanden, 81 MB; die horen niet in git en niet
  // in elke uitrol-momentopname. Een beeld-id in de seed zou bovendien in een
  // verse campagne nergens heen wijzen — gebroken plaatjes in plaats van geen.
  it('draagt geen beeld-ids, want die wijzen nergens heen', () => {
    const beeld = [...features()]
      .filter(([, f]) => f.img || f.imgFocus)
      .map(([waar, f]) => `${waar}|${f.name}`);
    assert.deepStrictEqual(beeld.slice(0, 5), [], 'een beeld-id wijst in een verse campagne nergens heen');
    const featBeeld = lijst(feats.general).concat(lijst(feats.epic)).filter(f => f.img || f.imgFocus);
    assert.deepStrictEqual(featBeeld.map(f => f.name).slice(0, 5), []);
  });

  it('heeft een knop die de beelden alsnog kopieert', () => {
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    assert.match(api, /router\.post\('\/bron\/heldenboekbeelden'/, 'de kopieerknop bestaat niet');
    assert.match(api, /router\.get\('\/bron\/heldenboekbeelden'/, 'er is geen stand om te tonen');
  });

  // **Ook de gezichten van de wezens.** Een verse campagne krijgt de 52
  // oproepbare wezens mee maar zonder plaat, en juist die kaartjes komen in
  // beeld zodra een speler iets oproept. Op naam gekoppeld, want het id van
  // een wezen verschilt per campagne.
  it('kopieert ook de platen uit het bestiarium', () => {
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    const verzamel = api.slice(api.indexOf('function _heldenboekBeeldenVan'),
                               api.indexOf('function _bestandsIndex'));
    assert.match(verzamel, /monsters\.json/, 'de verzamelaar kijkt niet in het bestiarium');
    assert.match(verzamel, /wezens\.set\(String\(m\.name\)\.toLowerCase\(\)/,
      'de koppeling gaat niet op naam');
    const post = api.slice(api.indexOf("router.post('/bron/heldenboekbeelden'"),
                           api.indexOf("router.post('/bron/heldenboekbeelden'") + 3000);
    assert.match(post, /m\.imageId = beeld/, 'de plaat wordt nergens op het wezen gezet');
    assert.match(post, /if \(m\.imageId \|\| m\.beeldId \|\| !m\.name\) continue;/,
      'een wezen dat al een plaat heeft wordt overschreven');
  });

  // **En de wegwijzers kloppen weer.** `features-elders.json` noemt wat de app
  // *niet* meebrengt; sinds de seed 73 subclasses erbij kreeg waren 119 van
  // die namen een onwaarheid. Twee toetsen vingen dat, en dit legt vast dat
  // het opgeruimd blijft.
  it('noemt niets als "bestaat elders" dat de app zelf meebrengt', () => {
    const elders = lees('bronnen/features-elders.json');
    const eigen = new Set(Object.values(seed.classes || {})
      .flatMap(c => Object.keys(c.subclasses || {}))
      .map(n => n.toLowerCase()));
    const dubbel = Object.keys(elders.subclasses || {}).filter(n => eigen.has(n.toLowerCase()));
    assert.deepStrictEqual(dubbel, [], 'deze brengt de app zelf al mee');

    const sub = lees('bronnen/subclasses-elders.json');
    const dubbel2 = Object.entries(sub.klassen || {})
      .flatMap(([k, l]) => lijst(l).map(x => `${k} › ${x.naam}`))
      .filter(s => eigen.has(s.split(' › ')[1].toLowerCase()));
    assert.deepStrictEqual(dubbel2, [], 'de wegwijzerlijst noemt wat er al is');
  });
});
