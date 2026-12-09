// **Wat er van de twee halve bakken is blijven liggen.**
//
// Uses stonden tot 9 december 2026 in `playerTraits` (bolletjes die je ziet,
// maar geen rust die ze bijvult) én in `playerTrackers` (wél bijgevuld, maar
// nergens in de app getoond). `scripts/uses-nalopen.js` loopt na wat daarvan
// nog ergens staat, en de kunst zit in wat hij **niet** aanraakt: een
// klassekracht als Focus Points of Rage wordt al door de app bijgehouden, dus
// een `terug` erbij zetten zou een tweede bijvulpad maken.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const W = path.join(__dirname, '..');
const SCRIPT = path.join(W, 'scripts/uses-nalopen.js');

function proef() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grisburgh-usesnalopen-'));
  fs.writeFileSync(path.join(dir, 'entities.json'), JSON.stringify({ personages: [
    { id: 'pc1', name: 'Proefmonnik' }, { id: 'pc2', name: 'Proefridder' },
  ] }));
  fs.writeFileSync(path.join(dir, 'progression.json'), JSON.stringify({
    classes: { Fighter: { levels: { 1: [
      // Een feature die zélf zegt wanneer zijn uses terugkomen: daaruit valt
      // het moment af te leiden.
      { name: 'Tweede Adem', geeft: [{ soort: 'bron', naam: 'Tweede Adem', bedrag: 2, terug: 'kort' }] },
      // En een die twee momenten noemt bij dezelfde naam: dan raden we niet.
      { name: 'Dubbelop', geeft: [{ soort: 'bron', naam: 'Dubbelop', terug: 'lang' }] },
    ] } } },
    species: { Orc: { levels: { 1: [
      { name: 'Doorzetter', desc: 'Once you use this trait, you can\'t do so again until you finish a Long Rest.' },
    ] } } },
    feats: { general: [{ name: 'Dubbelop', geeft: [{ soort: 'bron', naam: 'Dubbelop', terug: 'kort' }] }], epic: [] },
  }));
  fs.writeFileSync(path.join(dir, 'dm-state.json'), JSON.stringify({
    playerTrackers: { pc1: [{ id: 'tr1', name: 'Losse teller', max: 3, current: 1, terug: 'lang' }] },
    playerTraits: {
      pc1: [
        { id: 'tA', name: 'Tweede Adem', maxUses: 2, currentUses: 1 },
        { id: 'tB', name: "Monk's Focus", maxUses: 5, currentUses: 1 },
        { id: 'tC', name: 'Bardic Inspiration (d8)', maxUses: 4, currentUses: 4 },
      ],
      pc2: [
        { id: 'tD', name: 'Doorzetter', maxUses: 1, currentUses: 0 },
        { id: 'tE', name: 'Dubbelop', maxUses: 1, currentUses: 0 },
        // Deze heeft zijn moment al: hij hoort nergens in de lijst te staan.
        { id: 'tF', name: 'Al goed', maxUses: 2, currentUses: 0, terug: 'lang' },
      ],
    },
  }));
  return dir;
}
const draai = (dir, extra = []) => execFileSync('node', [SCRIPT, dir, ...extra], { encoding: 'utf8' });
const lees = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'dm-state.json'), 'utf8'));

describe('De tellers nalopen', () => {
  it('verandert niets zonder --schrijf', () => {
    const dir = proef();
    const voor = fs.readFileSync(path.join(dir, 'dm-state.json'), 'utf8');
    const uit = draai(dir);
    assert.match(uit, /droog — niets geschreven/);
    assert.equal(fs.readFileSync(path.join(dir, 'dm-state.json'), 'utf8'), voor);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('deelt ze in vier bakken, elk met zijn reden', () => {
    const dir = proef();
    const uit = draai(dir);
    assert.match(uit, /1\. Tellers in de bak die nergens getoond wordt: 1/);
    assert.match(uit, /Losse teller 1\/3 \(lang\) → verhuist naar de featurekaart/);
    assert.match(uit, /2\. Bolletjes zonder moment, af te leiden uit de Uses-benefit: 1/);
    assert.match(uit, /Tweede Adem \(1\/2\) → kort/);
    // Een klassekracht blijft met rust — óók met iets achter zijn naam.
    assert.match(uit, /3\. Bolletjes die de app al elders bijhoudt — niet aanraken: 2/);
    assert.match(uit, /Monk's Focus/);
    assert.match(uit, /Bardic Inspiration \(d8\)/);
    // En wat overblijft: een trait wiens eigen tekst het moment noemt, en een
    // naam die bij twee houders een ánder moment heeft.
    assert.match(uit, /4\. Bolletjes waar een Uses-benefit op de feature zou helpen: 2/);
    assert.match(uit, /Doorzetter .*zijn eigen tekst zegt: Long Rest/);
    assert.match(uit, /Dubbelop .*meer dan één moment: lang \/ kort/);
    // Wie zijn moment al heeft komt nergens voor.
    assert.ok(!/Al goed/.test(uit), 'een trait die zijn moment al heeft staat in de lijst');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('verhuist de teller en vult het moment aan, en raakt de rest niet', () => {
    const dir = proef();
    draai(dir, ['--schrijf']);
    const d = lees(dir);
    assert.deepEqual(d.playerTrackers, {}, 'de onzichtbare bak is niet leeg');
    const pc1 = d.playerTraits.pc1;
    const nieuw = pc1.find(t => t.name === 'Losse teller');
    assert.ok(nieuw, 'de teller is niet op de featurekaart beland');
    assert.equal(nieuw.maxUses, 3);
    assert.equal(nieuw.currentUses, 1, 'wat al verbruikt was is kwijt');
    assert.equal(nieuw.terug, 'lang');
    assert.equal(pc1.find(t => t.id === 'tA').terug, 'kort', 'het afgeleide moment is niet gezet');
    // En de drie die hij moest laten staan, staan er nog precies zo.
    assert.ok(!pc1.find(t => t.id === 'tB').terug, 'een klassekracht kreeg een tweede bijvulpad');
    assert.ok(!pc1.find(t => t.id === 'tC').terug, 'een klassekracht kreeg een tweede bijvulpad');
    assert.ok(!d.playerTraits.pc2.find(t => t.id === 'tE').terug, 'een naam met twee momenten is geraden');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('zet een kopie ernaast en kan twee keer draaien', () => {
    const dir = proef();
    draai(dir, ['--schrijf']);
    assert.ok(fs.readdirSync(dir).some(f => /^dm-state\.voor-uses\./.test(f)), 'er staat geen kopie naast');
    const na1 = fs.readFileSync(path.join(dir, 'dm-state.json'), 'utf8');
    const uit = draai(dir, ['--schrijf']);
    assert.match(uit, /0 verhuisd, 0 moment aangevuld/, 'een tweede ronde doet alsnog iets');
    assert.equal(fs.readFileSync(path.join(dir, 'dm-state.json'), 'utf8'), na1);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
