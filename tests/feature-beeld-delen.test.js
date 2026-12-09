// **Eén plaat voor een feature die bij vijftig volken staat.**
//
// *Languages* staat bij 51 species, *Darkvision* bij 30. Zo'n plaat vijftig
// keer los uploaden is vijftig keer hetzelfde werk, dus zet
// `scripts/feature-beeld-delen.js` hem bij alle naamgenoten die er nog geen
// hebben — en bij geen enkele die er al een heeft, want dat zou de keuze van
// de DM overschrijven.
//
// Twee weigeringen zijn het punt van dit script, niet de uitzondering: zonder
// bronplaat valt er niets te delen, en mét twee verschillende platen weet
// alleen de DM welke de bedoeling is. Raden is daar erger dan niets doen.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts/feature-beeld-delen.js');

function proef(extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grisburgh-beelddelen-'));
  fs.writeFileSync(path.join(dir, 'progression.json'), JSON.stringify({
    species: {
      Aarakocra: { levels: { 1: [
        { name: 'Languages', img: 'feat-img-bron', imgFocus: '40% 20%' },
        { name: 'Flight' },
      ] } },
      Tabaxi: { levels: { 1: [{ name: 'Languages' }, { name: 'Claws' }] } },
      Tiefling: {
        levels: { 1: [{ name: 'Languages' }] },
        varianten: { Zariel: { levels: { 1: [{ name: 'Languages' }] } } },
      },
      // Deze heeft al een eigen plaat: die blijft.
      Elf: { levels: { 1: [{ name: 'Languages', img: 'feat-img-eigen', imgFocus: '10% 10%' }] } },
      ...extra,
    },
    classes: { Fighter: { levels: { 1: [{ name: 'Languages' }] } } },
  }, null, 2));
  return dir;
}
const draai = (dir, extra = []) => execFileSync('node', [SCRIPT, dir, ...extra], { encoding: 'utf8' });
const faal = (dir, extra = []) => {
  try { draai(dir, extra); return null; }
  catch (e) { return String(e.stderr || '') + String(e.stdout || ''); }
};
const lees = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'progression.json'), 'utf8'));

describe('Een plaat delen met de naamgenoten', () => {
  it('zonder naam is het een overzicht van wat vaker voorkomt', () => {
    const dir = proef();
    const uit = draai(dir);
    assert.match(uit, /5×\s+Languages\s+plaat bij 2/, 'de telling klopt niet');
    // Claws en Flight staan één keer; die horen niet in de lijst.
    assert.ok(!/Claws/.test(uit), 'een naam die één keer voorkomt staat erin');
    assert.match(uit, /geef --naam/);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('weigert te raden welke plaat de bedoeling is', () => {
    const dir = proef();
    const uit = faal(dir, ['--naam', 'Languages']);
    assert.ok(uit, 'hij koos er zelf een terwijl er twee verschillende staan');
    assert.match(uit, /2 verschillende platen/);
    // En hij zegt wélke twee, met de plekken erbij — anders moet je zelf gaan
    // zoeken welke van de vijftig afwijkt.
    assert.match(uit, /feat-img-bron — Aarakocra L1/);
    assert.match(uit, /feat-img-eigen — Elf L1/);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('weigert als er nog nergens een plaat staat', () => {
    const dir = proef();
    const uit = faal(dir, ['--naam', 'Flight']);
    assert.match(uit || '', /nog nergens een plaat/);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('zet hem bij wie er geen heeft en laat de rest staan', () => {
    const dir = proef();
    // Eén bron: haal de tweede plaat weg.
    const p = lees(dir);
    delete p.species.Elf.levels['1'][0].img;
    delete p.species.Elf.levels['1'][0].imgFocus;
    fs.writeFileSync(path.join(dir, 'progression.json'), JSON.stringify(p, null, 2));

    const droog = draai(dir, ['--naam', 'Languages']);
    assert.match(droog, /zonder plaat: 4/);
    assert.match(droog, /droog — niets geschreven/);
    assert.ok(!lees(dir).species.Tabaxi.levels['1'][0].img, 'droog draaien schreef toch');

    draai(dir, ['--naam', 'Languages', '--schrijf']);
    const na = lees(dir);
    for (const [volk, rij] of [['Tabaxi', na.species.Tabaxi.levels['1'][0]],
                               ['Tiefling', na.species.Tiefling.levels['1'][0]],
                               ['Zariel', na.species.Tiefling.varianten.Zariel.levels['1'][0]],
                               ['Elf', na.species.Elf.levels['1'][0]]]) {
      assert.equal(rij.img, 'feat-img-bron', `${volk} kreeg de plaat niet`);
      assert.equal(rij.imgFocus, '40% 20%', `${volk} kreeg het focuspunt niet`);
    }
    // Een class-feature met dezelfde naam blijft met rust: je vroeg om species.
    assert.ok(!na.classes.Fighter.levels['1'][0].img, 'een class-feature is meegegaan');
    // En wat geen naamgenoot is ook niet.
    assert.ok(!na.species.Tabaxi.levels['1'][1].img, 'Claws kreeg een plaat');
    assert.ok(fs.readdirSync(dir).some(f => /^progression\.voor-beeld\./.test(f)), 'er staat geen kopie naast');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('kan twee keer draaien', () => {
    const dir = proef();
    const p = lees(dir);
    delete p.species.Elf.levels['1'][0].img;
    fs.writeFileSync(path.join(dir, 'progression.json'), JSON.stringify(p, null, 2));
    draai(dir, ['--naam', 'Languages', '--schrijf']);
    const na1 = fs.readFileSync(path.join(dir, 'progression.json'), 'utf8');
    const uit = draai(dir, ['--naam', 'Languages', '--schrijf']);
    assert.match(uit, /Niets te doen/);
    assert.equal(fs.readFileSync(path.join(dir, 'progression.json'), 'utf8'), na1);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
