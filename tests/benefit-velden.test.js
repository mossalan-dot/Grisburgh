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

describe('Immunity gaat over schade; een conditie heeft zijn eigen soort', () => {
  // **Hier stond: Immunity kent ook condities.** Dat klopte toen — 22 teksten
  // noemen een immuniteit en een deel daarvan is een conditie, en er was geen
  // andere plek voor. Sinds 8 dec 2026 is er wél een: *Condition Immunity*,
  // met een eigen vakje op het blad. De oude vorm liet "Charmed" in het vakje
  // *Resistances* belanden, tussen Fire en Poison, waar het leest als een
  // schadesoort die niet bestaat. Wat die toets beschermde — dát een
  // immuniteit uit te drukken valt — staat nu in
  // `tests/condition-immunity.test.js`, voor allebei de vormen.
  it('staat als eigen soort naast Resistance', async () => {
    const G = await import('../public/js/geeft.js');
    const soorten = G.GEEFT_SOORTEN.map(o => o.v);
    assert.ok(soorten.includes('immunity'), '22 teksten noemen er een, en hij kon niet');
    assert.ok(soorten.includes('conditie'), 'een conditie-immuniteit kan niet meer worden ingevoerd');
    // Hetzelfde vakje op het blad: daar staat wat je schade niet doet.
    assert.equal(G.BLADVELD.immunity({}), 'resistances');
    assert.equal(G.deelTekst({ soort: 'immunity', schade: 'Poison' }), 'immunity voor Poison damage');
  });

  it('biedt bij Immunity alleen schadesoorten aan', () => {
    assert.match(rv(), /if \(d\.soort === 'immunity' && sleutel === 'schade'\) return SCHADESOORTEN;/,
      'Immunity biedt nog condities aan; dan kun je dezelfde immuniteit op twee manieren invoeren');
  });

  it('houdt Resistance bij de schadesoorten', () => {
    // Weerstand tégen een conditie bestaat in de regels niet; wat daarop
    // lijkt is Immunity of Advantage op de save. Een veld dat niets kan doen
    // is erger dan geen veld.
    assert.match(rv(), /if \(d\.soort === 'resistance' && sleutel === 'schade'\) return SCHADESOORTEN;/);
  });

  it('komt door de server heen', () => {
    const api = lees('routes/api.js');
    // `advantage` erbij op 8 dec 2026 — 140 zinnen vroegen erom.
    assert.match(api, /'resistance', 'immunity', 'conditie', 'advantage', 'hp'/,
      'de server gooit de soort stil weg');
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

// **Teruggedraaid op 7 dec 2026.** Hij is er een dag eerder uit gehaald met
// als reden dat geen enkele regel in deze campagne hem gebruikte. Dat was een
// verkeerde conclusie uit een juiste meting: nul keer in de data betekende
// "nog niet vastgelegd", niet "bestaat niet". Een Ability Score Improvement
// laat je kiezen tussen twee scores omhoog en **een feat naar keuze** — en
// dat is precies waar deze soort voor is.
describe('Option → Feat bestaat, naast de eis Feat', () => {
  it('staat in de lijst', () => {
    const s = rv();
    const m = s.match(/const _KEUZE_SOORTEN = \[([\s\S]*?)\n\];/);
    assert.ok(m, '_KEUZE_SOORTEN staat er niet');
    assert.match(m[1], /v: 'feat',\s+label: 'Feat'/,
      'een ASI kan geen feat meer aanbieden');
    assert.match(s, /^\s*feat:\s+\{ geeft: \[\],\s+uit: \['', 'lijst'\] \},/m,
      'er valt geen eigen lijst bij te zetten — "an Origin feat" kan dan niet');
  });

  it('biedt de feats van de campagne aan en niet een tekstveld', () => {
    assert.match(rv(), /case 'feat': \{[\s\S]{0,400}?_eisSuggesties\('feat'\)/,
      'je moet de naam intikken');
  });

  // **En welke soort feat.** Zonder dat kreeg je alle 241 namen aangeboden,
  // inclusief Fighting Styles en Dark Gifts die je op dat moment helemaal niet
  // mag nemen. Een Human kiest een *Origin* feat; niets aangevinkt is
  // *General*, het gewone geval.
  it('laat kiezen uit welke soorten feat', () => {
    const s = rv();
    assert.match(s, /window\.vaardigheden\.keuzeFeatCat\(/, 'er zijn geen vinkjes per soort');
    assert.match(s, /keuzeFeatCat\(i, cat, aan\) \{/, 'de handler ontbreekt');
    assert.match(s, /const cats = _featCatsUit\(k\);/, 'de kandidatenlijst filtert niet op soort');
    // De zes namen komen uit één lijst, zodat de vinkjes en de kleuren op het
    // kaartje niet uit elkaar lopen.
    assert.match(s, /Object\.keys\(_FEAT_KLEUR\)\.map\(c =>/, 'de vinkjes hebben hun eigen lijst categorieën');
    // De server bewaart hem, met een whitelist.
    const api = lees('routes/api.js');
    assert.match(api, /const _FEAT_CATS = \['Origin', 'General', 'Fighting Style', 'Epic Boon', 'Dark Gift', 'Dragonmark'\]/);
    assert.match(api, /\.\.\.\(featCat\.length \? \{ featCat \} : \{\}\),/, 'featCat wordt niet bewaard');
    // En de personagemaker biedt dan ook echt alleen díé soorten aan.
    const pc = lees('lib/personage-concept.js');
    assert.match(pc, /if \(k\.soort === 'feat'\) \{/, 'keuzeOpties kent de feat-keuze niet');
    assert.match(pc, /k\.featCat\.length \? k\.featCat : \['General'\]/, 'leeg is niet General');
  });

  it('komt door de server heen', () => {
    assert.match(lees('routes/api.js'), /'feat', 'spell', 'schade', 'vrij', 'variant'\]/,
      'de server gooit de soort stil weg');
  });

  it('is iets anders dan de eis Feat', () => {
    // "Prerequisite: Magic Initiate" vraagt of je er al een hébt; deze geeft
    // er een. Allebei bestaan ze.
    assert.match(rv(), /feat:\s+\{ soorten: \['feat', 'boon'\], veld: 'naam' \}/,
      'de eis Feat is per ongeluk meegegaan');
  });
});
