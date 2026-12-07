// **Op welk level staat een keuze?**
//
// Een optie zonder eigen level hoort op het level van zijn feature. Dat ging
// mis op een manier die je niet ziet: `Math.max(1, …) || null` kan nooit null
// worden, dus kreeg zo'n blok level **1**. De tijdlijn zoekt een slot op naam
// én level, en dus landde die keuze nergens — gemeten 7 dec 2026 vijf stuks in
// Grisburgh, terwijl hun feature op 2, 3 en 9 staat. Een Barbarian kon zijn
// Primal Knowledge-skills niet kiezen.
//
// En de andere kant: een feat-optie op een ASI-kaartje mag geen tweede slot
// opleveren, want `groeiSlots` deelt die keuze al uit (+2 op één score, +1 op
// twee, of een feat).
const { describe, it } = require('node:test');
const assert = require('node:assert');
const pc = require('../lib/personage-concept.js');

// Eén kleine progressie: twee classes, met precies de gevallen die het betreft.
const PROG = {
  classes: {
    Barbarian: { levels: {
      1: [{ name: 'Rage', desc: '' }],
      3: [{ name: 'Primal Knowledge', desc: '', keuze: { soort: 'skill', aantal: 1, geeft: 'proficiency' } }],
      4: [{ name: 'Ability Score Improvement', desc: '',
            keuze: [{ soort: 'feat', aantal: 1 }, { soort: 'feat', aantal: 1, level: 8 }] }],
      8: [{ name: 'Ability Score Improvement', desc: '' }],
    } },
    Wizard: { levels: {
      2: [{ name: 'Scholar', desc: '', keuze: { soort: 'skill', aantal: 1, geeft: 'expertise' } }],
      // Een feat-optie die níét op een ASI staat, hoort gewoon een slot te
      // zijn — en die zet ik met opzet op **level 4**, want dat is óók een
      // ASI-level. Op een ander level zou de poort hem toch al niet raken, en
      // dan toetst dit niets: het verschil zit in de náám, niet in het level.
      4: [{ name: 'Eigen Gave', desc: '', keuze: { soort: 'feat', aantal: 1 } }],
    } },
  },
};

describe('Een keuze staat op het level van zijn feature', () => {
  it('neemt het level van de feature als het blok er zelf geen heeft', () => {
    const s = pc.keuzeSlots({ klasse: 'Barbarian', level: 20 }, PROG)
      .find(x => x.naam === 'Primal Knowledge');
    assert.ok(s, 'de keuze van Primal Knowledge levert geen slot op');
    assert.strictEqual(s.level, 3,
      `het slot staat op level ${s.level} — de tijdlijn zoekt op naam én level en vindt hem daar niet`);
  });

  it('houdt een eigen level van het blok wél aan', () => {
    const s = pc.keuzeSlots({ klasse: 'Wizard', level: 20 }, PROG)
      .find(x => x.naam === 'Scholar');
    assert.strictEqual(s.level, 2);
  });

  it('laat een keuze die later komt dan de feature nog niet open staan', () => {
    // Het tweede ASI-blok staat op 8; op level 5 bestaat dat slot niet.
    const vroeg = pc.keuzeSlots({ klasse: 'Barbarian', level: 5 }, PROG)
      .filter(x => x.naam === 'Ability Score Improvement');
    assert.strictEqual(vroeg.length, 0, 'er staat een keuze open die nog niet aan de beurt is');
  });
});

describe('De feat op een ASI-kaartje wordt één keer gevraagd', () => {
  it('geeft geen tweede slot naast het ASI-slot', () => {
    const c = { klasse: 'Barbarian', level: 20 };
    const groei = pc.groeiSlots(c, PROG).filter(s => s.soort === 'asi').map(s => s.level);
    // `groeiSlots` deelt ook de standaardlevels uit (4, 8, 12, 16) als de class
    // er zelf geen rij voor heeft — dat is zijn eigen afspraak, en hier gaat het
    // erom dat de levels die de class wél heeft erbij zitten.
    assert.ok(groei.includes(4) && groei.includes(8), 'de ASI-slots zelf staan er niet');
    const keuze = pc.keuzeSlots(c, PROG).filter(s => s.naam === 'Ability Score Improvement');
    assert.strictEqual(keuze.length, 0,
      `${keuze.length} extra slot(s) voor een keuze die het ASI-slot al aanbiedt`);
  });

  it('maar een feat-optie op een gewone feature blijft een slot', () => {
    // Anders zou de uitzondering elke feat-keuze opeten — die van een
    // background, of een species dat er een geeft.
    const s = pc.keuzeSlots({ klasse: 'Wizard', level: 20 }, PROG)
      .find(x => x.naam === 'Eigen Gave');
    assert.ok(s, 'een feat-optie buiten een ASI levert geen slot meer op');
    assert.strictEqual(s.keuze.soort, 'feat');
    assert.strictEqual(s.level, 4);
  });
});
