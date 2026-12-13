const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Proficiency in armor en weapons kon je niet laten kiezen.** Als *benefit*
// bestond het allang (Proficiency → Armor / Weapon, met een lijst erbij), maar
// de Option-rij kende alleen skill, tool, language, spell, ability, feat,
// schadesoort, vrij en vorm. Een feature die je er een laat aanwijzen had dus
// geen vorm om in te passen: Astral Knowledge en Astral Trance geven "one
// weapon or tool of your choice", en Elf Weapon Training stond daardoor in de
// data als een **vrije keuze zonder lijst** — een vakje dat niets doet. Zo
// werd het gemeld.
describe('Een Option laat ook armor en weapons kiezen', () => {
  const rv  = lees('public/js/render-vaardigheden.js');
  const api = lees('routes/api.js');

  it('staat in de drie lijsten die een keuzesoort moet halen', async () => {
    const { KEUZE_WOORD, keuzeWoord } = await import('../public/js/geeft.js');

    // 1. Het formulier, anders is er geen rij om te kiezen.
    const soorten = rv.match(/const _KEUZE_SOORTEN = \[([\s\S]*?)\n\];/);
    assert.ok(soorten, '_KEUZE_SOORTEN staat niet meer waar het stond');
    const kent = [...soorten[1].matchAll(/\{ v: '([a-z]+)'/g)].map(m => m[1]);
    for (const s of ['armor', 'weapon']) assert.ok(kent.includes(s), `${s} staat niet in het formulier`);

    // 2. De opslagroute, anders gooit de eerste opslagbeurt hem stilzwijgend weg.
    const whitelist = api.match(/const _KEUZE_SOORTEN = \[([\s\S]*?)\];/);
    assert.ok(whitelist, '_KEUZE_SOORTEN staat niet meer in routes/api.js');
    const bewaart = [...whitelist[1].matchAll(/'([a-z]+)'/g)].map(m => m[1]);
    for (const s of ['armor', 'weapon']) assert.ok(bewaart.includes(s), `de route bewaart ${s} niet`);

    // 3. Het woord, anders leest een speler de kale sleutel op zijn blad.
    for (const s of ['armor', 'weapon']) assert.ok(KEUZE_WOORD[s], `${s} heeft geen woord`);
    assert.strictEqual(keuzeWoord('weapon', 2), 'Weapons');
  });

  // Draaien, niet lezen: een toets die de bron afzoekt blijft groen als je er
  // `return null` bovenin zet. Zelfde les als bij `_geeftSuggesties`.
  it('biedt in het formulier de echte lijsten aan', async () => {
    const G = await import('../public/js/geeft.js');
    const vm = require('vm');
    const a = rv.indexOf('function _keuzeKandidaten');
    assert.ok(a > 0, '_keuzeKandidaten staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n}', a) + 2);
    const zand = { AB_NAAM: G.AB_NAAM, SKILLS: G.SKILLS, SCHADESOORTEN: G.SCHADESOORTEN,
                   HARNASSEN: G.HARNASSEN, WAPEN_PROFS: G.WAPEN_PROFS,
                   _toolNamen: () => ["Thieves' Tools"], _talen: ['Common'],
                   _spreukNamen: ['Fireball'], _eisSuggesties: () => ['Alert'] };
    vm.runInNewContext(`${blok}\nthis.f = _keuzeKandidaten;`, zand);
    assert.deepStrictEqual(zand.f({ soort: 'armor' }), G.HARNASSEN);
    assert.deepStrictEqual(zand.f({ soort: 'weapon' }), G.WAPEN_PROFS);
    // En een wapen is te kiezen én een categorie — allebei komen voor.
    assert.ok(zand.f({ soort: 'weapon' }).includes('Martial Weapons'));
    assert.ok(zand.f({ soort: 'weapon' }).includes('Scimitar'));
  });

  // Er valt niets bovenop te kiezen: een wapen of harnas dat je aanwijst *ís*
  // de proficiency. Een keuzelijst die alleen "Proficiency" kan zeggen is een
  // vakje waarvan je je afvraagt wat je mist — zie de uitleg bij
  // _KEUZE_PASSEND.
  it('vraagt niet wat het oplevert, en biedt wél een eigen lijst', () => {
    const m = rv.match(/const _KEUZE_PASSEND = \{([\s\S]*?)\n\};/);
    assert.ok(m, '_KEUZE_PASSEND staat niet meer waar het stond');
    for (const s of ['armor', 'weapon']) {
      const rij = m[1].match(new RegExp(`${s}:\\s*\\{([^}]*)\\}`));
      assert.ok(rij, `${s} staat niet in _KEUZE_PASSEND — dan krijgt hij de terugval`);
      assert.match(rij[1], /geeft:\s*\[\]/, `${s} vraagt wat het oplevert`);
      assert.match(rij[1], /'lijst'/, `${s} kan geen eigen lijst krijgen ("a simple or martial melee weapon")`);
    }
  });
});

// **Eén lijst, twee modulesoorten.** `geeft.js` is een browser-module;
// `lib/personage-concept.js` is CommonJS en moet dezelfde namen kennen om een
// keuze te kunnen aanbieden. Dat is een kopie, en een kopie loopt stil uit de
// pas — precies hoe de condities ooit in drievoud stonden, met *Restrained*
// naast *Vastgehouden*. SCHADESOORTEN stond daar al zo, zonder bewaker.
describe('De lijsten in de maker zijn dezelfde als in geeft.js', () => {
  const pc = lees('lib/personage-concept.js');
  const uitPc = (naam) => {
    const m = pc.match(new RegExp(`const ${naam} = \\[([\\s\\S]*?)\\];`));
    assert.ok(m, `${naam} staat niet in lib/personage-concept.js`);
    return [...m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(x => x[1].replace(/\\'/g, "'"));
  };

  it('houdt SCHADESOORTEN, HARNASSEN, WAPEN_GROEPEN en WAPENS gelijk', async () => {
    const G = await import('../public/js/geeft.js');
    for (const naam of ['SCHADESOORTEN', 'HARNASSEN', 'WAPEN_GROEPEN', 'WAPENS']) {
      assert.deepStrictEqual(uitPc(naam), G[naam],
        `${naam} is in lib/personage-concept.js uit de pas gelopen met geeft.js`);
    }
  });

  it('wijst elke keuzesoort naar het vakje op het blad dat erbij hoort', async () => {
    const { BLADVELD } = await import('../public/js/geeft.js');
    const m = pc.match(/const UITRUSTING_VELD = \{([^}]*)\}/);
    assert.ok(m, 'UITRUSTING_VELD staat niet in lib/personage-concept.js');
    const paren = Object.fromEntries([...m[1].matchAll(/(\w+):\s*'(\w+)'/g)].map(x => [x[1], x[2]]));
    assert.deepStrictEqual(paren, { tool: 'toolProfs', armor: 'armorProfs', weapon: 'weaponProfs' });
    // Dezelfde afbeelding die BLADVELD voor een *benefit* maakt. Twee kanten
    // van hetzelfde: een proficiency uit een benefit en een uit een keuze
    // horen in hetzelfde vakje te landen.
    for (const [soort, veld] of Object.entries(paren)) {
      assert.strictEqual(BLADVELD.proficiency({ wat: soort }), veld,
        `een benefit met wat="${soort}" landt elders dan de keuze`);
    }
  });
});

// En de bedrading: wat het formulier laat kiezen moet de maker aanbieden, en
// wat de speler koos moet op zijn blad belanden. Dat laatste deed hij voor
// skills en talen, en voor niets anders — ook een gekozen **tool** landde
// nergens, al bestond dat vakje al.
describe('Een gekozen wapen, harnas of tool landt op het blad', () => {
  const pc = require('../lib/personage-concept');
  // Eén species met één feature die je een wapen laat kiezen; verder niets, dus
  // er valt niets anders in de weg te zitten.
  // Bewust een class die níét in bronnen/klasse-basis.json staat: Fighter
  // brengt daar al "Simple, Martial" en alle armor mee, en dan toetst dit
  // alleen nog de ontdubbeling. Die staat hieronder apart.
  const prog = {
    classes: { Zwaardzanger: { levels: { 1: [] }, subclasses: {} } },
    species: { Githyanki: { levels: { 1: [
      { name: 'Astral Knowledge', keuze: { soort: 'weapon', aantal: 1 } },
      { name: 'Astral Armory',    keuze: { soort: 'armor',  aantal: 1 } },
      { name: 'Astral Craft',     keuze: { soort: 'tool',   aantal: 1 } },
    ] } } },
    backgrounds: {},
  };
  const concept = { naam: 'Vash', klasse: 'Zwaardzanger', species: 'Githyanki', level: 1 };

  it('biedt de categorieën en de wapennamen aan', async () => {
    const G = await import('../public/js/geeft.js');
    const slots = pc.keuzeSlots(concept, prog);
    const wapen = slots.find(s => s.keuze.soort === 'weapon');
    assert.ok(wapen, 'de keuze komt niet als slot door');
    assert.deepStrictEqual(pc.keuzeOpties(wapen, concept, prog, {}), G.WAPEN_PROFS);
    const harnas = slots.find(s => s.keuze.soort === 'armor');
    assert.deepStrictEqual(pc.keuzeOpties(harnas, concept, prog, {}), G.HARNASSEN);
  });

  it('zet wat er gekozen is in het juiste vakje', () => {
    const slots = pc.keuzeSlots(concept, prog);
    const sl = (soort) => slots.find(s => s.keuze.soort === soort).sleutel;
    const met = {
      ...concept,
      keuzes: {
        [sl('weapon')]: ['Scimitar'],
        [sl('armor')]:  ['Medium'],
        [sl('tool')]:   ["Thieves' Tools"],
      },
    };
    const leeg = pc.profielVan(concept, { prog });
    const blad = pc.profielVan(met, { prog });
    for (const [veld, keus] of [['weaponProfs', 'Scimitar'], ['armorProfs', 'Medium'],
                                ['toolProfs', "Thieves' Tools"]]) {
      const extra = blad[veld].split(',').map(x => x.trim()).filter(Boolean)
        .filter(x => !leeg[veld].split(',').map(y => y.trim()).includes(x));
      assert.deepStrictEqual(extra, [keus], `${veld} kreeg de keuze niet (of te veel)`);
      assert.ok(!blad[veld].startsWith(',') && !blad[veld].endsWith(','),
        `${veld} draagt een losse komma`);
    }
  });

  it('dubbelt niet met wat de class al geeft', () => {
    const metBasis = {
      classes: { Zwaardzanger: { basis: { weapons: 'Simple Weapons, Martial Weapons' },
                                 levels: { 1: [] }, subclasses: {} } },
      species: prog.species, backgrounds: {},
    };
    const slots = pc.keuzeSlots(concept, metBasis);
    const wapen = slots.find(s => s.keuze.soort === 'weapon').sleutel;
    const blad = pc.profielVan({ ...concept, keuzes: { [wapen]: ['martial weapons'] } }, { prog: metBasis });
    assert.strictEqual(blad.weaponProfs, 'Simple Weapons, Martial Weapons',
      'dezelfde proficiency staat er twee keer, in twee schrijfwijzen');
  });
});

// **De prerequisite *training* ging maar over de helft.** Hij bood alleen de
// vier harnascategorieën aan en keek alleen in `armorProfs` — terwijl drie
// feats een **wapen**training vragen (Fighting Initiate, Purple Dragon
// Commandant, Strike of the Giants). Gevolg, gemeten: een Fighter met "Simple,
// Martial" kreeg bij Fighting Initiate `false` — een rood kruis bij precies de
// class die er wél aan voldoet. En omdat er geen lijst was stond de waarde in
// drie schrijfwijzen in de data.
describe('Training als prerequisite kent ook wapens', () => {
  const klassen = require('../bronnen/klasse-basis.json').klassen;

  it('laat een Fighter aan een wapentraining voldoen, in elke schrijfwijze', async () => {
    const E = await import('../public/js/eisen.js');
    const kennis = E.kennisVan(klassen, {});
    const fighter = { klasse: 'Fighter', level: 4 };
    for (const wat of ['Martial weapons', 'Martial Weapons', 'Martial Weapon']) {
      assert.strictEqual(E.standVan({ soort: 'training', wat }, fighter, kennis), true,
        `een Fighter voldoet niet aan "${wat}"`);
    }
    // En een harnastraining blijft werken zoals hij werkte.
    for (const wat of ['Light', 'Medium', 'Heavy', 'Shields']) {
      assert.strictEqual(E.standVan({ soort: 'training', wat }, fighter, kennis), true, wat);
    }
  });

  it('en laat een Wizard er niet aan voldoen', async () => {
    const E = await import('../public/js/eisen.js');
    const kennis = E.kennisVan(klassen, {});
    const wizard = { klasse: 'Wizard', level: 4 };
    for (const wat of ['Martial Weapons', 'Heavy', 'Shields']) {
      assert.strictEqual(E.standVan({ soort: 'training', wat }, wizard, kennis), false, wat);
    }
    // Firearms geeft geen enkele class, dus ook een Fighter niet. Zou dit true
    // worden, dan matcht het kernwoord te ruim.
    assert.strictEqual(E.standVan({ soort: 'training', wat: 'Firearms' },
      { klasse: 'Fighter', level: 4 }, kennis), false);
  });

  // Twee zeven, en ze vangen elk iets anders.
  it('leest "Heavy Crossbow" niet als heavy armor', async () => {
    const E = await import('../public/js/eisen.js');
    const kennis = E.kennisVan({}, {});
    // Dit is de vergelijking per onderdeel: "heavy crossbow" is niet "heavy".
    const kruisboog = { klasse: 'Rogue', level: 4,
                        armorProfs: 'Light', weaponProfs: 'Heavy Crossbow, Shortsword' };
    assert.notStrictEqual(E.standVan({ soort: 'training', wat: 'Heavy' }, kruisboog, kennis), true,
      'een Heavy Crossbow telt als heavy armor');
  });

  it('kijkt bij een harnas-eis niet in de wapenlijst', async () => {
    const E = await import('../public/js/eisen.js');
    const kennis = E.kennisVan({}, {});
    // En dit is de kant: wie "Heavy" in zijn wapenlijst heeft staan bedoelt
    // een zwaar wapen, niet een harnas. Zonder die scheiding slaat een
    // harnas-eis daarop aan.
    const raar = { klasse: 'Rogue', level: 4, armorProfs: 'Light', weaponProfs: 'Heavy' };
    assert.strictEqual(E.standVan({ soort: 'training', wat: 'Heavy' }, raar, kennis), false,
      'een harnas-eis vindt zijn antwoord in de wapenlijst');
    // Andersom net zo.
    const andersom = { klasse: 'Rogue', level: 4, armorProfs: 'Martial', weaponProfs: 'Simple' };
    assert.strictEqual(E.standVan({ soort: 'training', wat: 'Martial Weapons' }, andersom, kennis), false,
      'een wapen-eis vindt zijn antwoord in de harnaslijst');
  });

  it('biedt beide helften aan in de editor', async () => {
    const E = await import('../public/js/eisen.js');
    const G = await import('../public/js/geeft.js');
    assert.deepStrictEqual(E.TRAINING_ARMOR, G.HARNASSEN,
      'TRAINING_ARMOR is uit de pas gelopen met HARNASSEN in geeft.js');
    // Dezelfde categorieën als bij een benefit, op één na: *Improvised
    // Weapons* staat er niet, want geen enkel boek vraagt dat als voorwaarde.
    assert.deepStrictEqual(E.TRAINING_WAPEN,
      G.WAPEN_GROEPEN.filter(n => n !== 'Improvised Weapons'),
      'TRAINING_WAPEN is uit de pas gelopen met WAPEN_GROEPEN in geeft.js');
    assert.deepStrictEqual(E.TRAINING, [...E.TRAINING_ARMOR, ...E.TRAINING_WAPEN]);
    const rv = lees('public/js/render-vaardigheden.js');
    assert.match(rv, /if \(soort === 'training'\)\s+return \[\.\.\.TRAINING\]/,
      'de editor biedt bij een training nog alleen de harnassen aan');
  });
});
