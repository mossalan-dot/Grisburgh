// **"Ik zie ook een keuze voor Damage Resistances. Is dat nog een optie in de
// Optionsgroep?"**
//
// Hij was er niet. *Resistance* bestond alleen als **benefit**, en dan ligt de
// schadesoort vast — terwijl zeven features je er juist een laten kíézen:
// Strange Endurance ("Resistance to one of the following damage types of your
// choice"), Fiendish Resilience, Aura of Elemental Shielding, Breath of the
// Dragon, Aspect of the Wyrm, Drake Companion en Elemental Adept.
//
// Let op dat die zeven niet allemaal over weerstand gaan: Elemental Adept
// kiest het type van de schade die je zélf uitdeelt. Vandaar een soort
// *Damage type* met Resistance en Immunity als mogelijke opbrengst — en "—"
// als geldig antwoord.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

describe('Een schadesoort is een Option', () => {
  it('staat in de lijst, met Resistance en Immunity als opbrengst', () => {
    const rv = lees('public/js/render-vaardigheden.js');
    assert.match(rv, /\{ v: 'schade',\s+label: 'Damage type'/, 'de soort bestaat niet');
    assert.match(rv, /\{ v: 'resistance', label: 'Resistance' \}/);
    assert.match(rv, /\{ v: 'immunity',\s+label: 'Immunity' \}/);
    assert.match(rv, /schade:\s+\{ geeft: \['', 'resistance', 'immunity'\], uit: \['', 'lijst'\] \}/,
      'de opbrengst past niet bij de soort');
  });

  it('laat Resistance niet opduiken bij een skill of een taal', () => {
    // `_KEUZE_PASSEND` is er juist om te voorkomen dat elke soort alles
    // aanbiedt — "proficiency in een spell" was precies die klacht.
    const rv = lees('public/js/render-vaardigheden.js');
    const m = rv.match(/const _KEUZE_PASSEND = \{([\s\S]*?)\n\};/);
    assert.ok(m, '_KEUZE_PASSEND staat er niet');
    for (const regel of m[1].split('\n')) {
      if (/^\s*(skill|tool|language|spell|feat|ability):/.test(regel)) {
        assert.ok(!/resistance|immunity/.test(regel), `${regel.trim()} biedt weerstand aan`);
      }
    }
  });

  it('biedt de dertien schadesoorten aan als eigen lijst', () => {
    assert.match(lees('public/js/render-vaardigheden.js'),
      /case 'schade':\s+return SCHADESOORTEN;/,
      'een eigen lijst bij Damage type is vrij tekst in plaats van de dertien soorten');
  });

  it('komt door de server heen', () => {
    const api = lees('routes/api.js');
    assert.match(api, /'feat', 'spell', 'schade', 'vrij', 'variant'\]/,
      'de server gooit de soort stil weg — dan is hij na één keer opslaan verdwenen');
    assert.match(api, /const _KEUZE_GEEFT   = \['', 'proficiency', 'expertise', '\+1', '\+2', 'resistance', 'immunity'\];/,
      'de opbrengst komt er niet door');
  });

  it('heet in het Nederlands niet "schade"', async () => {
    // Damage type is een PHB-term; de sleutel is intern.
    const G = await import('../public/js/geeft.js');
    assert.equal(G.keuzeWoord('schade'), 'Damage type');
    assert.equal(G.keuzeWoord('schade', 2), 'Damage types');
  });
});

// De server stelt de keuzelijst samen die de speler te zien krijgt. Dat is een
// andere plek dan de editor, en juist dáár gingen twee dingen mis.
describe('Wat de speler te kiezen krijgt', () => {
  const pc = require(path.join(W, 'lib/personage-concept.js'));
  const tools = [{ naam: "Smith's Tools", soort: 'ambacht' }, { naam: 'Lute', soort: 'instrument' },
                 { naam: 'Dice Set', soort: 'spel' }];
  const opties = (keuze) => pc.keuzeOpties({ keuze }, {}, {},
    { alleSkills: ['Athletics'], alleTools: tools });

  it('biedt bij een schadesoort de dertien aan', () => {
    const l = opties({ soort: 'schade' });
    assert.equal(l.length, 13);
    assert.ok(l.includes('Fire') && l.includes('Thunder'));
    // Een eigen lijst wint: "Acid, Cold, Fire, Lightning, or Thunder".
    assert.deepEqual(opties({ soort: 'schade', uit: ['Acid', 'Cold'] }), ['Acid', 'Cold']);
  });

  it('zeeft gereedschap op de groep die de DM koos', () => {
    assert.deepEqual(opties({ soort: 'tool', toolGroep: "Artisan's Tools" }), ["Smith's Tools"]);
    // De oude schrijfwijze blijft werken, anders valt bestaande data om.
    assert.deepEqual(opties({ soort: 'tool', uit: 'instrument' }), ['Lute']);
    assert.equal(opties({ soort: 'tool' }).length, 3, 'zonder groep hoort alles erin');
  });

  it('geeft een vorm zonder naam een leesbare naam', () => {
    // Sinds een vorm een volwaardige Option draagt mag de naam leeg blijven —
    // en dan stond er een knopje zonder opschrift voor de speler.
    assert.deepEqual(opties({ soort: 'variant', varianten: [
      { keuze: [{ soort: 'ability', aantal: 1, geeft: '+2' }] },
      { keuze: [{ soort: 'ability', aantal: 2, geeft: '+1' }] },
    ] }), ['1 Ability Score +2', '2 Ability Scores +1']);
    // Een eigen naam wint altijd.
    assert.deepEqual(opties({ soort: 'variant', varianten: [{ naam: 'Drow Magic' }] }), ['Drow Magic']);
  });
});
