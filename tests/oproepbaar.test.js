// **Eén plek voor wezens met een statblok.**
//
// Wat je kon oproepen stond in het Heldenboek, wat je kon bewerken in het
// bestiarium. Om het statblok van een familiar bij te stellen moest je dus
// tussen twee secties heen en weer — *"uiteindelijk gaat het om wezens met een
// stat block"*. Elk oproepbaar wezen staat nu in `monsters.json` met een veld
// `oproep`: waardoor hij op te roepen is.
//
// Deze toets staat op de **echte** bron en het **echte** script, want een
// migratie die alleen op bedachte invoer klopt zegt niets.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const os   = require('os');
const { execFileSync } = require('child_process');

const W   = path.join(__dirname, '..');
const MG  = JSON.parse(fs.readFileSync(path.join(W, 'bronnen/metgezellen.json'), 'utf8')).metgezellen;
const SRD = (() => { const d = JSON.parse(fs.readFileSync(path.join(W, 'bronnen/srd-monsters.json'), 'utf8')); return d.monsters || d; })();
const norm = (s) => String(s || '').trim().toLowerCase();

// Een wegwerpcampagne, zodat de echte data met rust blijft.
function proef(monsters) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oproep-'));
  const camp = path.join(dir, 'campaigns', 'proef');
  fs.mkdirSync(camp, { recursive: true });
  fs.writeFileSync(path.join(camp, 'monsters.json'), JSON.stringify({ monsters }, null, 2));
  return { dir, pad: path.join(camp, 'monsters.json') };
}
function draai(dir, extra = []) {
  return execFileSync('node', [path.join(W, 'scripts/oproepbaren-naar-bestiarium.js'), 'proef', ...extra],
    { env: { ...process.env, GRISBURGH_DATA_DIR: dir }, encoding: 'utf8' });
}
const lees = (pad) => JSON.parse(fs.readFileSync(pad, 'utf8')).monsters;

describe('Oproepbare wezens in het bestiarium', () => {
  it('zet elk oproepbaar wezen erin, met wat hem oproept', () => {
    const { dir, pad } = proef([]);
    draai(dir, ['--schrijf']);
    const na = lees(pad);
    // 25 metgezellen: die met gedaantes leveren hun gedaantes, die zonder
    // zijn zelf het wezen. **Een variant-gedaante telt niet mee**: Air, Land en
    // Water zijn geen wezens maar standen van hetzelfde statblok, en een kaart
    // met die naam zou een wezen beloven dat niet bestaat. Dan is de spirit
    // zélf het wezen — precies de kaart die de DM wil invullen.
    const verwacht = new Set();
    for (const m of MG) {
      const v = m.vormSoort === 'variant' ? [] : (m.vormen || []);
      if (v.length) v.forEach(x => verwacht.add(norm(typeof x === 'string' ? x : (x.naam || x.name))));
      else verwacht.add(norm(m.naam));
    }
    assert.equal(na.length, verwacht.size, `${na.length} wezens, ${verwacht.size} verwacht`);
    const mist = [...verwacht].filter(n => !na.some(m => norm(m.name) === n));
    assert.deepEqual(mist, [], 'deze zijn niet meegekomen: ' + mist.join(', '));
    assert.ok(na.every(m => (m.oproep || []).length), 'een wezen zonder herkomst');
  });

  it('geeft het SRD-statblok mee waar we dat hebben', () => {
    const { dir, pad } = proef([]);
    draai(dir, ['--schrijf']);
    const na = lees(pad);
    const uil = na.find(m => norm(m.name) === 'owl');
    assert.ok(uil, 'Owl ontbreekt');
    assert.equal(norm(uil.statblock?.type).includes('beast'), true, `Owl is ${uil.statblock?.type}`);
    assert.ok(uil.statblock?.ac, 'Owl heeft geen AC');
    // Een Owl wordt door méér dan één ding opgeroepen; dan staan ze er allebei.
    assert.ok(uil.oproep.length >= 1);
    assert.ok(uil.oproep.every(o => o.soort && o.geeft));
  });

  // **De spirits krijgen hun cijfers wél mee** (17 dec 2026). Ze stonden hier
  // als lege kaart met de reden erop, want hun statblok staat in Tasha's. Maar
  // de *getallen* mogen wel: `bronnen/oproep-wezens.json` draagt maat, type,
  // snelheid en de AC- en HP-regel van de negentien die in geen SRD-dataset
  // staan. Juist bij hen zijn dat formules ("11 + the spell's level"), en dat
  // is precies wat de speler in het oproepvenster moet overnemen — dus een lege
  // kaart liet hem daar zoeken in plaats van kiezen.
  it('geeft een spirit zijn cijfers, maar niet zijn tekst', () => {
    const { dir, pad } = proef([]);
    draai(dir, ['--schrijf']);
    const na = lees(pad);
    const geest = na.find(m => norm(m.name) === 'bestial spirit');
    assert.ok(geest, 'Bestial Spirit ontbreekt');
    assert.match(String(geest.statblock?.ac || ''), /spell/i,
      `de AC-formule ontbreekt (${geest.statblock?.ac})`);
    assert.ok(String(geest.statblock?.hp || '').trim(), 'de HP-regel ontbreekt');
    // En de tekst niet: die staat in het boek.
    for (const veld of ['traits', 'actions', 'reactions']) {
      assert.ok(!String(geest.statblock?.[veld] || '').trim(), `${veld} is meegeleverd`);
    }
    assert.match(geest.description, /traits en actions/i,
      'er staat niet waarom de kaart verder leeg is');
  });

  // Wat nergens staat krijgt nog steeds een kaart met de reden erop — hem
  // weglaten laat de DM juist zoeken.
  it('geeft een wezen dat we niet kennen een kaart met de reden erop', () => {
    const { dir, pad } = proef([]);
    draai(dir, ['--schrijf']);
    const na = lees(pad);
    const leeg = na.find(m => norm(m.name) === 'dragon companion');
    assert.ok(leeg, 'Dragon Companion ontbreekt');
    assert.deepEqual(leeg.statblock, {}, 'hier hoort geen verzonnen statblok te staan');
    assert.match(leeg.description, /slotniveau|mag hier niet/i, 'er staat niet waaróm hij leeg is');
    assert.ok(!leeg.maxHp, 'een verzonnen HP');
  });

  it('laat staan wat er al stond en vult alleen de herkomst aan', () => {
    const eigen = { id: 'mijn_uil', name: 'Owl', statblock: { type: 'Beast', ac: 99, hp: '1' },
                    description: 'De uil van de DM', inBestiarium: false };
    const { dir, pad } = proef([eigen]);
    draai(dir, ['--schrijf']);
    const na = lees(pad);
    const uil = na.filter(m => norm(m.name) === 'owl');
    assert.equal(uil.length, 1, 'er staat een tweede Owl naast');
    assert.equal(uil[0].id, 'mijn_uil', 'het id is veranderd');
    assert.equal(uil[0].statblock.ac, 99, 'het statblok van de DM is overschreven');
    assert.equal(uil[0].description, 'De uil van de DM', 'de beschrijving is overschreven');
    assert.equal(uil[0].inBestiarium, false, 'een eigen vlag is weggegooid');
    assert.ok((uil[0].oproep || []).length, 'de herkomst is niet aangevuld');
  });

  it('doet niets in een proefronde, en is twee keer draaien veilig', () => {
    const { dir, pad } = proef([]);
    const voor = fs.readFileSync(pad, 'utf8');
    draai(dir);                       // zonder --schrijf
    assert.equal(fs.readFileSync(pad, 'utf8'), voor, 'de proefronde heeft geschreven');
    draai(dir, ['--schrijf']);
    const eerste = lees(pad).length;
    draai(dir, ['--schrijf']);
    assert.equal(lees(pad).length, eerste, 'de tweede ronde voegde er nog eens bij');
  });

  it('zet een kopie naast de data', () => {
    const { dir, pad } = proef([]);
    draai(dir, ['--schrijf']);
    const kopies = fs.readdirSync(path.dirname(pad)).filter(f => /voor-oproepbaren/.test(f));
    assert.equal(kopies.length, 1, 'geen kopie ernaast');
  });

  // Het bestiarium groepeert op `oproep.soort`; een soort die de weergave niet
  // kent valt stil weg uit de chiprij.
  it('gebruikt alleen soorten die het bestiarium kent', () => {
    const rb = fs.readFileSync(path.join(W, 'public/js/render-bestiarium.js'), 'utf8');
    const blok = rb.slice(rb.indexOf('const OPROEP = ['), rb.indexOf('];', rb.indexOf('const OPROEP = [')));
    const bekend = [...blok.matchAll(/v: '([a-z]+)'/g)].map(m => m[1]);
    assert.ok(bekend.length >= 5, `${bekend.length} soorten in de weergave`);
    const gebruikt = [...new Set(MG.map(m => m.soort || 'spreuk'))];
    const vreemd = gebruikt.filter(s => !bekend.includes(s));
    assert.deepEqual(vreemd, [], 'deze soorten kent de weergave niet: ' + vreemd.join(', '));
  });
});
