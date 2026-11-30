// **De dertien als echte kaartjes.** Ze staan in het archieftabblad Voorwerpen
// waar alle andere voorwerpen ook staan — één deur, dezelfde keuze als bij de
// oproepbare wezens in het bestiarium. Wat hier bewaakt wordt zijn de drie
// gevolgen van die keuze:
//
//   1. een opgeroepen voorwerp is **niet te verkopen** en ligt **nooit in een
//      schatkist** — een Flame Blade in een kist is precies de onzin waarom de
//      knop *willekeurig, van deze zeldzaamheid* al door tafels vervangen is;
//   2. **ruilen is iets anders**: Goodberry zegt "A creature can take a Bonus
//      Action to eat one berry" en Magic Stone zelfs "if someone else attacks
//      with the pebble", dus die twee mag je uitdelen;
//   3. de **saffier** van Instant Summons is geen opgeroepen ding maar een
//      gekochte component, en blijft dus een gewoon kaartje met een prijs.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const os   = require('os');

const W = path.join(__dirname, '..');
const BRON = require('../bronnen/spreukvoorwerpen.json');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');

describe('De bron kent twee manieren van ontstaan', () => {
  it('zet alles op opgeroepen, behalve de component die je koopt', () => {
    const per = {};
    for (const v of BRON.voorwerpen) per[v.ontstaat] = (per[v.ontstaat] || 0) + 1;
    assert.deepEqual(per, { opgeroepen: 12, component: 1 });
    const comp = BRON.voorwerpen.filter(v => v.ontstaat === 'component');
    assert.deepEqual(comp.map(v => v.id), ['instant-summons-saffier'],
      'de saffier is het enige dat je koopt; de rest maakt de spreuk');
  });

  it('legt in het bestand zelf uit wat het verschil betekent', () => {
    assert.match(String(BRON.ontstaat_uitleg || ''), /verkopen/,
      'zonder die uitleg raadt de volgende DM waarom het veld er staat');
  });
});

describe('Het script dat de kaartjes maakt', () => {
  // Een echte campagne-map in de temp, zodat het script op echte data draait.
  function draai(extraArgs = [], voorwerpen = []) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grisburgh-vwk-'));
    const camp = path.join(dir, 'campaigns', 'proef');
    fs.mkdirSync(camp, { recursive: true });
    fs.writeFileSync(path.join(camp, 'entities.json'),
      JSON.stringify({ personages: [], locaties: [], organisaties: [], voorwerpen, documenten: [] }));
    const uit = execFileSync('node', ['scripts/spreukvoorwerpen-naar-kaartjes.js', 'proef', ...extraArgs],
      { cwd: W, encoding: 'utf8', env: { ...process.env, GRISBURGH_DATA_DIR: dir } });
    const na = JSON.parse(fs.readFileSync(path.join(camp, 'entities.json'), 'utf8'));
    return { uit, kaartjes: na.voorwerpen, dir, camp };
  }

  it('schrijft niets in een proefronde', () => {
    const { uit, kaartjes } = draai();
    assert.equal(kaartjes.length, 0, 'de proefronde heeft toch geschreven');
    assert.match(uit, /Proefronde/);
  });

  it('maakt dertien kaartjes en zet een kopie ernaast', () => {
    const { kaartjes, camp } = draai(['--schrijf']);
    assert.equal(kaartjes.length, 13);
    const kopie = fs.readdirSync(camp).filter(f => f.includes('voor-spreukvoorwerpen'));
    assert.equal(kopie.length, 1, 'er staat geen kopie naast — dan is er geen weg terug');
  });

  it('draait twee keer zonder iets te verdubbelen', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grisburgh-vwk2-'));
    const camp = path.join(dir, 'campaigns', 'proef');
    fs.mkdirSync(camp, { recursive: true });
    fs.writeFileSync(path.join(camp, 'entities.json'), JSON.stringify({ voorwerpen: [] }));
    const env = { ...process.env, GRISBURGH_DATA_DIR: dir };
    execFileSync('node', ['scripts/spreukvoorwerpen-naar-kaartjes.js', 'proef', '--schrijf'], { cwd: W, env });
    const tweede = execFileSync('node', ['scripts/spreukvoorwerpen-naar-kaartjes.js', 'proef', '--schrijf'],
      { cwd: W, encoding: 'utf8', env });
    const na = JSON.parse(fs.readFileSync(path.join(camp, 'entities.json'), 'utf8'));
    assert.equal(na.voorwerpen.length, 13, 'de tweede ronde maakte kopieën');
    assert.match(tweede, /staat er al \(13\)/);
  });

  it('herkent een kaartje dat de DM zelf al maakte, op naam', () => {
    const { kaartjes, uit } = draai(['--schrijf'], [{ id: 'eigen1', name: 'Shadow Blade', data: {} }]);
    assert.equal(kaartjes.length, 13, '12 nieuwe plus die ene van de DM');
    assert.equal(kaartjes.filter(v => v.name === 'Shadow Blade').length, 1);
    assert.match(uit, /staat er al \(1\)/);
  });

  // ── De drie gevolgen ─────────────────────────────────────────────────────
  it('maakt een opgeroepen voorwerp onverkoopbaar', () => {
    const { kaartjes } = draai(['--schrijf']);
    const opgeroepen = kaartjes.filter(v => v.data.uitSpreuk);
    assert.equal(opgeroepen.length, 12);
    for (const v of opgeroepen) {
      assert.equal(v.data.nietVerkoopbaar, 'true', `${v.name} is te verkopen`);
    }
  });

  it('laat Goodberry en Magic Stone wél uitdelen', () => {
    const { kaartjes } = draai(['--schrijf']);
    const mogen = kaartjes.filter(v => v.data.uitSpreuk && !v.data.nietRuilbaar).map(v => v.name).sort();
    assert.deepEqual(mogen, ['Goodberry', 'Magic Stone'],
      'de spreuktekst zegt bij deze twee dat een ánder ze mag gebruiken');
    const niet = kaartjes.find(v => v.name === 'Shadow Blade');
    assert.equal(niet.data.nietRuilbaar, 'true', 'een blad in je eigen hand schuif je niet over de tafel');
  });

  it('laat de saffier een gewoon kaartje met een prijs', () => {
    const { kaartjes } = draai(['--schrijf']);
    const saf = kaartjes.find(v => v.name === 'Beschreven saffier');
    assert.ok(!saf.data.uitSpreuk, 'de saffier wordt als opgeroepen behandeld — je koopt hem juist');
    assert.ok(!saf.data.nietVerkoopbaar, 'een gekochte gem hoort verkoopbaar te blijven');
    assert.match(saf.data.spellIndexes, /instant-summons/, 'de koppeling naar de spreuk mist');
    // parsePrijs leest punt én komma als decimaalteken, dus "1.000 fl" komt
    // binnen als één florinde. Daarom: alleen cijfers.
    assert.match(saf.data.prijs, /^\d+ fl$/, `een prijs met scheidingsteken wordt verkeerd gelezen: ${saf.data.prijs}`);
    assert.equal(saf.data.prijs, '1000 fl');
  });

  it('zet de mechanische velden om in de velden die het kaartje kent', () => {
    const { kaartjes } = draai(['--schrijf']);
    const blade = kaartjes.find(v => v.name === 'Shadow Blade');
    assert.equal(blade.data.damage, '2d8 psychic');
    assert.equal(blade.data.werking, '["attack"]');
    assert.deepEqual(JSON.parse(blade.data.weaponProperties), ['Finesse', 'Light', 'Thrown']);
    const bigby = kaartjes.find(v => v.name === "Bigby's Hand");
    assert.equal(bigby.data.eigenAC, '20', 'de AC van het ding zelf mist');
    assert.match(bigby.data.eigenHP, /HP-maximum/);
    assert.ok(!bigby.data.armorBaseAC, 'de eigen AC is in het harnasveld beland — dat is wat jíj krijgt');
    const bes = kaartjes.find(v => v.name === 'Goodberry');
    assert.equal(bes.data.healing, '1');
    assert.equal(bes.data.gebruik, 'stapelbaar');
    assert.equal(bes.data.verbruikt, 'true');
    const cage = kaartjes.find(v => v.name === 'Soul Cage');
    assert.equal(cage.data.maxCharges, '6');
    assert.ok(!cage.data.rechargeOn, 'zes keer en dan op: die komen niet terug bij een rust');
  });
});

describe('Wat de server ermee doet', () => {
  const api = lees('routes/api.js');

  it('weigert een opgeroepen voorwerp te verkopen', () => {
    const i = api.indexOf('function _voorwerpVerkoopbaar');
    const blok = api.slice(i, i + 1400);
    assert.match(blok, /uitSpreuk/, 'de verkoopcontrole kijkt niet naar uitSpreuk');
    assert.match(blok, /reden: 'Opgeroepen'/);
  });

  it('houdt het ruilverbod los van het verkoopverbod', () => {
    const i = api.indexOf('function _voorwerpGebonden');
    const blok = api.slice(i, api.indexOf('function _voorwerpVerkoopbaar'));
    assert.ok(!/uitSpreuk/.test(blok),
      'ruilen hangt nu aan uitSpreuk — dan kan niemand een Goodberry meer uitdelen');
  });

  it('laat een opgeroepen voorwerp nooit in een schatkist vallen', () => {
    const i = api.indexOf('function _kiesWillekeurigVoorwerp');
    const blok = api.slice(i, i + 900);
    assert.match(blok, /uitSpreuk/, 'de willekeurige buit trekt nog uit opgeroepen voorwerpen');
  });
});
