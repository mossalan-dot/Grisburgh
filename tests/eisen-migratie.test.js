// **De zin wordt een regel — in één ronde.**
//
// 124 feats in Grisburgh hebben hun prerequisite als vrije tekst. Het
// bewerkformulier kan er per feat regels van maken, maar 124 vensters openen
// is geen werk; `scripts/eisen-uit-tekst.js` doet de hele ronde.
//
// Wat hier bewaakt wordt is vooral wat het script **niet** mag doen: regels
// overschrijven die er al staan, de brontekst weggooien, of proza omzetten in
// een regel die alleen maar doet alsof hij gelezen is.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const os   = require('os');
const { execFileSync } = require('child_process');

const W = path.join(__dirname, '..');

function proef(feats) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eisen-'));
  const camp = path.join(dir, 'campaigns', 'proef');
  fs.mkdirSync(camp, { recursive: true });
  fs.writeFileSync(path.join(camp, 'progression.json'),
    JSON.stringify({ classes: {}, feats: { general: feats, epic: [] } }, null, 2));
  return { dir, pad: path.join(camp, 'progression.json') };
}
const draai = (dir, extra = []) => execFileSync('node',
  [path.join(W, 'scripts/eisen-uit-tekst.js'), 'proef', ...extra],
  { env: { ...process.env, GRISBURGH_DATA_DIR: dir }, encoding: 'utf8' });
const lees = (pad) => JSON.parse(fs.readFileSync(pad, 'utf8')).feats.general;

describe('De eisen uit de tekst halen', () => {
  it('maakt van een zin regels en laat de zin staan', () => {
    const { dir, pad } = proef([{ name: 'Shield Master', vereist: 'Strength 13, Shield training' }]);
    draai(dir, ['--schrijf']);
    const f = lees(pad)[0];
    assert.deepEqual(f.eisen, [
      [{ soort: 'ability', ab: 'str', min: 13 }],
      [{ soort: 'training', wat: 'Shields' }],
    ]);
    assert.equal(f.vereist, 'Strength 13, Shield training', 'de brontekst is weg');
  });

  it('raakt niet aan wat er al staat', () => {
    const eigen = [[{ soort: 'species', naam: 'Elf' }]];
    const { dir, pad } = proef([{ name: 'X', vereist: 'Strength 13', eisen: eigen }]);
    const uit = draai(dir, ['--schrijf']);
    assert.deepEqual(lees(pad)[0].eisen, eigen, 'de regels van de DM zijn overschreven');
    assert.match(uit, /1\s+hebben al regels/);
  });

  // Twee eisen in Grisburgh zijn echt proza. Daar een `tekst`-regel van maken
  // voegt niets toe aan de zin die er al staat — het zou alleen de indruk
  // wekken dat hij gelezen is.
  it('slaat proza over en noemt het bij naam', () => {
    const { dir, pad } = proef([{ name: 'Squat Nimbleness', vereist: 'Dwarf of a Small race' }]);
    const uit = draai(dir, ['--schrijf']);
    assert.ok(!lees(pad)[0].eisen, 'proza is tóch omgezet');
    assert.match(uit, /1\s+zijn proza/);
    assert.match(uit, /Squat Nimbleness/, 'de naam wordt niet gemeld');
  });

  // **De ingebouwde eisen horen niet in het bestand.** Het keuzemoment en
  // "is hij repeatable" leidt de app elke keer vers af uit `categorie` en
  // `desc`; vastleggen betekent dat een feat die later Origin wordt zijn
  // oude regel houdt.
  it('legt de ingebouwde eisen niet vast', () => {
    const { dir, pad } = proef([{ name: 'Alert', categorie: 'Origin', desc: '', vereist: 'Strength 13' }]);
    draai(dir, ['--schrijf']);
    const soorten = lees(pad)[0].eisen.flat().map(d => d.soort);
    assert.deepEqual(soorten, ['ability'], 'er staat een moment- of herhaalregel in het bestand');
  });

  it('maakt van een los minimumlevel ook een regel', () => {
    const { dir, pad } = proef([{ name: 'Fey-Touched', vereistLevel: 4 }]);
    draai(dir, ['--schrijf']);
    assert.deepEqual(lees(pad)[0].eisen, [[{ soort: 'level', min: 4 }]]);
  });

  it('laat een feat zonder eis met rust', () => {
    const { dir, pad } = proef([{ name: 'Alert' }]);
    const uit = draai(dir, ['--schrijf']);
    assert.ok(!lees(pad)[0].eisen);
    assert.match(uit, /1\s+hebben geen eis/);
  });

  it('doet niets in een proefronde, en is twee keer draaien veilig', () => {
    const { dir, pad } = proef([{ name: 'X', vereist: 'Strength 13' }]);
    const voor = fs.readFileSync(pad, 'utf8');
    draai(dir);
    assert.equal(fs.readFileSync(pad, 'utf8'), voor, 'de proefronde heeft geschreven');
    draai(dir, ['--schrijf']);
    const eerste = JSON.stringify(lees(pad)[0].eisen);
    const uit = draai(dir, ['--schrijf']);
    assert.equal(JSON.stringify(lees(pad)[0].eisen), eerste);
    assert.match(uit, /1\s+hebben al regels/, 'de tweede ronde las ze niet als "al gedaan"');
  });

  it('zet een kopie naast de data', () => {
    const { dir, pad } = proef([{ name: 'X', vereist: 'Strength 13' }]);
    draai(dir, ['--schrijf']);
    const kopies = fs.readdirSync(path.dirname(pad)).filter(f => /voor-eisen/.test(f));
    assert.equal(kopies.length, 1, 'geen kopie ernaast');
  });

  // En de hele echte lijst erdoorheen, zodat een parser die verslechtert hier
  // opvalt en niet pas in de campagne.
  it('haalt de echte eisen van Grisburgh binnen de marge', () => {
    const echt = JSON.parse(fs.readFileSync(path.join(W, 'tests/fixtures-eisen-grisburgh.json'), 'utf8'));
    const { dir } = proef(echt.map(r => ({ name: r.n, vereist: r.v, vereistLevel: r.lvl, categorie: r.cat })));
    const uit = draai(dir);
    const n = (re) => Number((uit.match(re) || [])[1] || 0);
    assert.ok(n(/(\d+)\s+worden regels/) >= 120, `maar ${n(/(\d+)\s+worden regels/)} worden regels`);
    assert.ok(n(/(\d+)\s+zijn proza/) <= 5, `${n(/(\d+)\s+zijn proza/)} vallen terug op proza`);
  });
});
