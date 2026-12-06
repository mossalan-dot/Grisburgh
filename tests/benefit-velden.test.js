// **Zeven punten uit het nalopen van de prerequisites & benefits-modal.**
//
// Ze lijken los maar hebben één noemer: een veld dat iets anders vraagt dan
// het suggereert, of een vorm die in de boeken bestaat en in het formulier
// niet. De aantallen hieronder komen uit de progressie van Grisburgh (1364
// teksten met een beschrijving), niet uit een inschatting.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');
const rv = () => lees('public/js/render-vaardigheden.js');

describe('De hint hangt aan wát je kiest', () => {
  it('vraagt bij een Tool niet om een skill', () => {
    // Het veld stond vast op "bv. Athletics", ook bij Tool, Weapon en Armor.
    assert.match(rv(), /const _PROF_PLAATS = \{/, 'de hints staan er niet');
    assert.match(rv(), /tool:\s+"bv\. Artisan's Tools"/);
    assert.match(rv(), /if \(f === 'naam' && d\.soort === 'proficiency'\) return inp\(f, _profPlaats\(d\.wat\)\);/,
      'de rij gebruikt die hint niet');
  });

  it('zegt bij Speed dat het feet zijn', () => {
    assert.match(rv(), /const eenheid = \(d\.soort === 'snelheid' \|\| f === 'bereik'\) \? ' ft' : '';/,
      'een kaal cijfervakje laat in het midden waarin je het invult');
  });
});

describe('Immunity bestaat, en kent ook condities', () => {
  it('staat als eigen soort naast Resistance', async () => {
    const G = await import('../public/js/geeft.js');
    const soorten = G.GEEFT_SOORTEN.map(o => o.v);
    assert.ok(soorten.includes('immunity'), '22 teksten noemen er een, en hij kon niet');
    // Hetzelfde vakje op het blad: daar staat wat je schade niet doet.
    assert.equal(G.BLADVELD.immunity({}), 'resistances');
    assert.equal(G.deelTekst({ soort: 'immunity', schade: 'Charmed' }), 'immunity voor Charmed');
  });

  it('biedt bij Immunity schade én condities aan', () => {
    assert.match(rv(), /if \(d\.soort === 'immunity' && sleutel === 'schade'\) \{[\s\S]{0,200}CONDITIONS/,
      'Mindless Rage geeft Immunity to the Charmed and Frightened conditions');
  });

  it('houdt Resistance bij de schadesoorten', () => {
    // Weerstand tégen een conditie bestaat in de regels niet; wat daarop
    // lijkt is Immunity of Advantage op de save. Een veld dat niets kan doen
    // is erger dan geen veld.
    assert.match(rv(), /if \(d\.soort === 'resistance' && sleutel === 'schade'\) return SCHADESOORTEN;/);
  });

  it('komt door de server heen', () => {
    const api = lees('routes/api.js');
    assert.match(api, /'resistance', 'immunity', 'hp'/, 'de server gooit de soort stil weg');
    assert.match(api, /case 'resistance':\s*\n(?:\s*\/\/[^\n]*\n)*\s*case 'immunity':/,
      'immunity deelt het veld niet met resistance');
  });
});

describe('Een HP-verhoging kan per level zijn', () => {
  it('rekent een vast bedrag en een bedrag per level apart', async () => {
    const G = await import('../public/js/geeft.js');
    // Boon of Fortitude +40; Tough +2 per level; Dwarven Toughness allebei.
    assert.equal(G.deelTekst({ soort: 'hp', bedrag: 40 }), '+40 HP');
    assert.equal(G.deelTekst({ soort: 'hp', perLevel: 2 }), '+2 HP per level');
    assert.equal(G.deelTekst({ soort: 'hp', bedrag: 1, perLevel: 1 }), '+1 HP en +1 HP per level');
  });

  it('bewaart allebei, en weigert een lege regel', () => {
    const api = lees('routes/api.js');
    assert.match(api, /if \(perL\) uit\.perLevel = perL;/, 'het bedrag per level gaat verloren');
    assert.match(api, /return \(vast \|\| perL\) \? uit : null;/,
      'een HP-regel zonder getallen blijft staan als "+0 HP"');
  });

  it('heeft er een eigen veld voor in de rij', () => {
    assert.match(rv(), /hp:\s+\{ velden: \['bedrag', 'perLevel'\]/);
    assert.match(rv(), /if \(f === 'perLevel'\) \{/, 'het veld wordt niet getekend');
  });
});

describe('Een spreuk-benefit draagt zijn extra’s compact', () => {
  it('maakt de knop + Spell een benefit in plaats van een kale naam', () => {
    // Alleen een benefit kan de casting ability en de voorwaarden dragen;
    // dat kon bij Option wél en hier niet.
    assert.match(rv(), /spreukRijErbij\(\) \{[\s\S]{0,400}_edit\.geeft = \[\.\.\._geeftLijst\(\), \{ soort: 'spreuk', naam: '' \}\];/,
      'de knop maakt nog een kale naam');
  });

  it('houdt de acht vinkjes dicht tot er iets in staat', () => {
    assert.match(rv(), /let _spreukExtraOpen = new Set\(\);/);
    assert.match(rv(), /spreukExtraToggle\(i\) \{/, 'er valt niets open te klappen');
  });
});

describe('Option → Feat is weg', () => {
  it('staat niet meer in de lijst', () => {
    const s = rv();
    const m = s.match(/const _KEUZE_SOORTEN = \[([\s\S]*?)\n\];/);
    assert.ok(m, '_KEUZE_SOORTEN staat er niet');
    assert.ok(!/v: 'feat'/.test(m[1]),
      'een feat die een feat laat kiezen kwam in deze campagne nul keer voor');
    assert.ok(!/^\s*feat:\s+\{ geeft:/m.test(s), 'de passend-regel staat er nog');
  });

  it('blijft wél bestaan als eis', () => {
    // "Prerequisite: Magic Initiate" is iets heel anders dan "kies een feat".
    const s = rv();
    assert.match(s, /feat:\s+\{ soorten: \['feat', 'boon'\], veld: 'naam' \}/,
      'de eis Feat is per ongeluk meegegaan');
  });
});
