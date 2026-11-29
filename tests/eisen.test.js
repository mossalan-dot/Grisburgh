// **De komma betekent twee tegengestelde dingen.**
//
//   "Intelligence, Wisdom of Charisma 13"  →  één van deze drie   (een keuze)
//   "Strength 13, Shield training"         →  deze twee allebei   (twee eisen)
//
// Dat is de hele reden dat `public/js/eisen.js` bestaat: een eis is een lijst
// OF-groepen in plaats van een zin, en wat niet te ontleden valt blijft tekst.
// Deze toets staat op de **echte** bron (`bronnen/feat-koppelingen.json`) en op
// de **echte** klassentabel (`bronnen/klasse-basis.json`), want een parser die
// alleen op bedachte invoer slaagt zegt niets.
const { describe, it, before } = require("node:test");
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const KOP   = JSON.parse(fs.readFileSync(path.join(W, 'bronnen/feat-koppelingen.json'), 'utf8'));
const BASIS = JSON.parse(fs.readFileSync(path.join(W, 'bronnen/klasse-basis.json'), 'utf8')).klassen;

const kennis = {
  armorVan: (k) => Object.entries(BASIS).find(([n]) => n.toLowerCase() === k)?.[1]?.armor,
  castVan:  (k) => !!Object.entries(BASIS).find(([n]) => n.toLowerCase() === k)?.[1]?.castAbility,
};

let E;
describe('Wat een feat van je vraagt', () => {
  before(async () => { E = await import('../public/js/eisen.js'); });

  // ── ontleden ────────────────────────────────────────────────────────────
  it('leest een lege eis als leeg, hoe die ook is opgeschreven', () => {
    for (const t of ['Geen eis', 'geen', 'Geen eisen', 'niets', 'n.v.t.', 'none', '—', '-', '', '  ']) {
      assert.deepEqual(E.eisenUit({ vereist: t }).eisen, [], `"${t}" wordt nog als eis gelezen`);
    }
  });

  it('maakt van een OF-rij één groep, met de drempel op elk deel', () => {
    const { eisen } = E.eisenUit({ vereist: 'Intelligence, Wisdom of Charisma 13' });
    assert.equal(eisen.length, 1, 'dit is één keuze, geen drie eisen');
    assert.deepEqual(eisen[0], [
      { soort: 'ability', ab: 'int', min: 13 },
      { soort: 'ability', ab: 'wis', min: 13 },
      { soort: 'ability', ab: 'cha', min: 13 },
    ]);
  });

  it('maakt van een EN-rij twee groepen', () => {
    const { eisen } = E.eisenUit({ vereist: 'Strength 13, Shield training' });
    assert.equal(eisen.length, 2, 'dit zijn twee eisen, geen keuze');
    assert.deepEqual(eisen[0], [{ soort: 'ability', ab: 'str', min: 13 }]);
    assert.deepEqual(eisen[1], [{ soort: 'training', wat: 'Shields' }]);
  });

  it('kent de drie soorten die in de bron staan', () => {
    assert.deepEqual(E.eisenUit({ vereist: 'Strength of Dexterity 13' }).eisen[0], [
      { soort: 'ability', ab: 'str', min: 13 }, { soort: 'ability', ab: 'dex', min: 13 }]);
    assert.deepEqual(E.eisenUit({ vereist: 'Medium armor training' }).eisen[0], [{ soort: 'training', wat: 'Medium' }]);
    assert.deepEqual(E.eisenUit({ vereist: 'Een spellcasting- of pact magic-feature' }).eisen[0], [{ soort: 'caster' }]);
  });

  it('haalt het level eruit en houdt over wat ernaast staat', () => {
    const a = E.eisenUit({ vereist: 'Level 19' });
    assert.equal(a.level, 19); assert.equal(a.rest, '');
    const b = E.eisenUit({ vereist: 'Level 4, Strength 13' });
    assert.equal(b.level, 4); assert.equal(b.rest, 'Strength 13');
    // Een ability score is geen level.
    assert.equal(E.eisenUit({ vereist: 'Strength 13' }).level, 0);
    // Zonder tekst valt hij terug op het getalveld.
    assert.equal(E.eisenUit({ vereist: '', vereistLevel: 19 }).level, 19);
  });

  it('laat staan wat het niet begrijpt, als tekst', () => {
    const { eisen } = E.eisenUit({ vereist: 'Je hebt de gunst van Vrouwe Kwartel' });
    assert.deepEqual(eisen, [[{ soort: 'tekst', tekst: 'Je hebt de gunst van Vrouwe Kwartel' }]]);
  });

  it('neemt een structuur die er al staat zoals hij is', () => {
    const eigen = [[{ soort: 'species', naam: 'Elf' }]];
    assert.deepEqual(E.eisenUit({ eisen: eigen, vereist: 'iets anders' }).eisen, eigen);
  });

  // ── de hele bron, zonder uitzondering ──────────────────────────────────
  it('ontleedt elke eis in het meegeleverde koppelbestand', () => {
    const feats = KOP.feats || {};
    const namen = Object.keys(feats);
    assert.ok(namen.length >= 51, `${namen.length} feats — dat waren er 51`);
    const rest = [], tekst = [];
    for (const n of namen) {
      const { eisen } = E.eisenUit(feats[n]);
      if (!eisen.length) rest.push(n);
      if (eisen.some(g => g.some(e => e.soort === 'tekst'))) tekst.push(n);
    }
    assert.equal(rest.length, 16, `${rest.length} feats zonder eis — dat waren er zestien`);
    // **Niets blijft onontleed.** Alle 35 eisen in de bron vallen in de drie
    // soorten; zodra er een vierde bij komt valt deze toets om en hoort hij
    // in `eisen.js` te worden opgenomen.
    assert.deepEqual(tekst, [], 'deze eisen vallen nog als tekst terug: ' + tekst.join(', '));
  });

  it('zegt in woorden hetzelfde als wat er stond', () => {
    for (const [, v] of Object.entries(KOP.feats || {})) {
      const eis = String(v.vereist || '').trim();
      if (!eis) continue;
      const { eisen } = E.eisenUit(v);
      const terug = E.eisenTekst(eisen);
      // Dezelfde ability-namen en getallen, in dezelfde volgorde.
      const woorden = (s) => (s.match(/[A-Za-z]{4,}|\d+/g) || []).map(x => x.toLowerCase());
      assert.deepEqual(woorden(terug).filter(w => w !== 'een' && w !== 'feature'),
                       woorden(eis).filter(w => w !== 'een' && w !== 'feature'),
                       `"${eis}" wordt "${terug}"`);
    }
  });

  // ── de echte eisen van de campagne ─────────────────────────────────────
  // **De bron is te mager om op te bouwen.** `feat-koppelingen.json` heeft 51
  // feats in drie soorten; de campagne zelf heeft er 124 met een eis, in 77
  // verschillende teksten en elf soorten — waaronder de twee grootste, die in
  // geen enkele samenvatting voorkwamen: *een andere feat* (42×) en *een
  // wereld* (25×). Die 124 staan als fixture in de toetsmap, want een parser
  // die alleen op bedachte invoer slaagt zegt niets.
  it('ontleedt de eisen die er in de campagne echt staan', () => {
    const echt = JSON.parse(fs.readFileSync(path.join(W, 'tests/fixtures-eisen-grisburgh.json'), 'utf8'));
    assert.ok(echt.length >= 124, `${echt.length} eisen in de fixture`);
    const blijftTekst = echt.filter(r => E.eisenUit({ vereist: r.v }).eisen
      .some(g => g.some(x => x.soort === 'tekst')));
    // Twee zijn echt proza en horen tekst te blijven; meer dan vijf betekent
    // dat er een soort bij gekomen is die de parser niet kent.
    assert.ok(blijftTekst.length <= 5,
      `${blijftTekst.length} eisen vallen terug op tekst: ` + blijftTekst.map(r => r.v).join(' | '));
  });

  // **De valkuil die dit twee keer stil fout liet gaan.** "of" is het woord
  // voor een keuze, maar het zit ook middenin Engelse namen.
  it('knipt een naam met "of" erin niet doormidden', () => {
    for (const [tekst, naam] of [
      ['Mark of Detection feat', 'Mark of Detection'],
      ['Strike of the Giants (Storm Strike) feat', 'Strike of the Giants (Storm Strike)'],
      ['Scion of the Outer Planes feat', 'Scion of the Outer Planes'],
    ]) {
      const { eisen } = E.eisenUit({ vereist: tekst });
      assert.deepEqual(eisen, [[{ soort: 'feat', naam }]], tekst);
    }
    // En andersom: waar élk stuk iets betekent, is het wél een keuze.
    const { eisen } = E.eisenUit({ vereist: 'Een spellcasting- of pact magic-feature of Rune Carver background' });
    assert.equal(eisen.length, 1, 'dit is één keuze');
    assert.deepEqual(eisen[0].map(e => e.soort), ['caster', 'background']);
  });

  it('kent de soorten die de campagne gebruikt', () => {
    const proef = {
      'Wereld: Eberron':        { soort: 'wereld', naam: 'Eberron' },
      'Elf (Wood)':             { soort: 'species', naam: 'Elf', onder: 'Wood' },
      'Fighting Style feature': { soort: 'classfeature', naam: 'Fighting Style' },
      'Giant Foundling background': { soort: 'background', naam: 'Giant Foundling' },
      'Martial weapon proficiency': { soort: 'training', wat: 'Martial weapons' },
      "Can't Have Another Dragonmark Feat": { soort: 'niet', tekst: 'Another Dragonmark' },
      'Charisma 13+':           { soort: 'ability', ab: 'cha', min: 13 },
      '4':                      { soort: 'level', min: 4 },
    };
    for (const [tekst, verwacht] of Object.entries(proef)) {
      assert.deepEqual(E.eisenUit({ vereist: tekst }).eisen[0][0], verwacht, tekst);
    }
  });

  it('noemt elke soort uit de inventaris in de keuzelijst van de editor', () => {
    const inLijst = E.EIS_SOORTEN.map(s => s.v);
    for (const s of ['ability', 'level', 'class', 'subclass', 'species', 'background',
                     'feat', 'classfeature', 'caster', 'training', 'wereld', 'niet']) {
      assert.ok(inLijst.includes(s), `${s} ontbreekt in EIS_SOORTEN`);
    }
    // En elke soort heeft een label, anders staat er een lege regel.
    for (const s of E.EIS_SOORTEN) assert.ok(s.label, `${s.v} heeft geen label`);
  });

  // ── eisen die je niet intikt ───────────────────────────────────────────
  // Twee regels volgen uit wát voor feat het is, niet uit wat de DM invult.
  it('laat een Origin-feat alleen op zijn eigen moment toe', () => {
    const blad = { klasse: 'Fighter', level: 4, str: 16 };
    const origin = { name: 'Alert', categorie: 'Origin', desc: '' };
    const { eisen } = E.eisenUit(origin);
    assert.equal(E.eisenStand(eisen, blad, { moment: 'asi', feats: {} }).haalt, false,
      'een Origin-feat is op een ASI-moment niet te kiezen');
    assert.equal(E.eisenStand(eisen, blad, { moment: 'origin', feats: {} }).haalt, true);
    // Weten we het moment niet, dan zegt de app niets — geen kruis.
    assert.equal(E.eisenStand(eisen, blad, { feats: {} }).haalt, null);
  });

  it('laat een feat die je al hebt niet nog eens kiezen, tenzij hij repeatable is', () => {
    const blad = { klasse: 'Fighter', level: 4 };
    const kennis = { moment: 'asi', feats: { 'Fighter|4|Ability Score Improvement': 'Alert' } };
    const heeftAl = E.eisenUit({ name: 'Alert', categorie: 'General', desc: '' });
    assert.equal(E.eisenStand(heeftAl.eisen, blad, kennis).haalt, false);
    const nogNiet = E.eisenUit({ name: 'Lucky', categorie: 'General', desc: '' });
    assert.equal(E.eisenStand(nogNiet.eisen, blad, kennis).haalt, true);
    // Vier van de 247 zeggen zelf dat het mag.
    const mag = E.eisenUit({ name: 'Alert', categorie: 'General', desc: '**Repeatable.** Nog eens.' });
    assert.deepEqual(mag.eisen, [], 'een repeatable feat krijgt die regel niet');
    assert.equal(E.isHerhaalbaar({ desc: 'Repeatable' }), true);
    assert.equal(E.isHerhaalbaar({ desc: 'Gewone tekst' }), false);
  });

  // Die regel hoort alleen in beeld te komen als hij knelt: "je hebt hem nog
  // niet" bij 243 feats is ruis.
  it('merkt de herhaalregel als stil-als-gehaald', () => {
    const { eisen } = E.eisenUit({ name: 'Lucky', categorie: 'General', desc: '' });
    assert.equal(eisen.length, 1);
    assert.equal(E.stilAlsGehaald(eisen[0]), true);
    assert.equal(E.stilAlsGehaald([{ soort: 'ability', ab: 'str', min: 13 }]), false);
  });

  // ── voorrekenen ────────────────────────────────────────────────────────
  const blad = (extra) => ({ klasse: 'Fighter', level: 4, str: 16, dex: 12, con: 14,
                             int: 10, wis: 11, cha: 8, origin: 'Human', ...extra });

  it('rekent een ability score na', () => {
    const str13 = { soort: 'ability', ab: 'str', min: 13 };
    assert.equal(E.standVan(str13, blad()), true);
    assert.equal(E.standVan(str13, blad({ str: 12 })), false);
    // Staat het getal er niet, dan weten we het niet — geen kruis.
    assert.equal(E.standVan(str13, blad({ str: undefined })), null);
  });

  it('rekent een training na uit de class, en laat het blad voorgaan', () => {
    const shields = { soort: 'training', wat: 'Shields' };
    assert.equal(E.standVan(shields, blad(), kennis), true, 'een Fighter heeft Shields');
    assert.equal(E.standVan(shields, blad({ klasse: 'Wizard' }), kennis), false, 'een Wizard niet');
    // Een training die ergens anders vandaan komt staat op het blad, en telt
    // op bij wat de class geeft — een Wizard met Shield training bestaat.
    assert.equal(E.standVan(shields, blad({ klasse: 'Wizard', armorProfs: 'Light, Shields' }), kennis), true);
    // En andersom: het blad maakt niets ongedaan dat de class geeft.
    assert.equal(E.standVan(shields, blad({ klasse: 'Fighter', armorProfs: 'Light' }), kennis), true);
    // Zonder class en zonder blad: onbekend.
    assert.equal(E.standVan(shields, { level: 1 }, kennis), null);
  });

  it('rekent "kan casten" na, en gelooft een Spell Save DC', () => {
    const c = { soort: 'caster' };
    assert.equal(E.standVan(c, blad({ klasse: 'Wizard' }), kennis), true);
    assert.equal(E.standVan(c, blad({ klasse: 'Fighter' }), kennis), false);
    // Een Eldritch Knight cast terwijl zijn class dat niet doet — en heeft
    // een DC op zijn blad. Die telt, anders zegt de app hem iets onjuists.
    assert.equal(E.standVan(c, blad({ klasse: 'Fighter', spellSaveDC: 13 }), kennis), true);
    // En een tweede class kan het ook zijn.
    assert.equal(E.standVan(c, blad({ klasse: 'Fighter', multiKlasse: 'Wizard' }), kennis), true);
  });

  it('kent species onder zijn eigen veldnaam, en onder de oude', () => {
    const elf = { soort: 'species', naam: 'Elf' };
    assert.equal(E.standVan(elf, blad({ origin: 'Elf' })), true);
    assert.equal(E.standVan(elf, blad({ origin: 'Human' })), false);
    // `ras` is de oude naam en staat nog op een profiel in Grisburgh.
    assert.equal(E.standVan(elf, { ras: 'Elf' }), true);
    assert.equal(E.standVan(elf, { level: 3 }), null);
  });

  it('weet van een tekst-eis niets, en zegt dat ook', () => {
    assert.equal(E.standVan({ soort: 'tekst', tekst: 'de gunst van Vrouwe Kwartel' }, blad()), null);
  });

  // ── de drie antwoorden bij elkaar ──────────────────────────────────────
  it('laat één gehaald deel de hele OF-groep halen', () => {
    const groep = [{ soort: 'ability', ab: 'int', min: 13 },
                   { soort: 'ability', ab: 'wis', min: 13 },
                   { soort: 'ability', ab: 'cha', min: 13 }];
    assert.equal(E.groepStand(groep, blad({ int: 14 })), true);
    assert.equal(E.groepStand(groep, blad()), false, '10/11/8 haalt geen van de drie');
    // Onbekend telt niet als afgewezen zolang er nog een kans in zit.
    assert.equal(E.groepStand(groep, blad({ int: undefined, wis: 9, cha: 9 })), null);
  });

  it('faalt zodra één groep hard faalt, en zwijgt bij twijfel', () => {
    const { eisen } = E.eisenUit({ vereist: 'Strength 13, Shield training' });
    assert.equal(E.eisenStand(eisen, blad(), kennis).haalt, true);
    assert.equal(E.eisenStand(eisen, blad({ str: 8 }), kennis).haalt, false);
    assert.equal(E.eisenStand(eisen, blad({ str: undefined }), kennis).haalt, null);
    // Een hard nee wint van een onbekend: wat je niet weet maakt het niet waar.
    const gemengd = [[{ soort: 'ability', ab: 'str', min: 20 }], [{ soort: 'tekst', tekst: 'iets' }]];
    assert.equal(E.eisenStand(gemengd, blad(), kennis).haalt, false);
  });

  it('haalt een feat zonder eisen altijd', () => {
    assert.deepEqual(E.eisenStand([], blad(), kennis), { haalt: true, groepen: [] });
  });

  // De regel waar dit allemaal om begon: niets hier weigert iets. Dat kan een
  // toets niet volledig bewijzen, maar wél dat er geen vierde antwoord is.
  it('geeft nooit iets anders dan ja, nee of onbekend', () => {
    const alles = Object.values(KOP.feats || {}).flatMap(v => E.eisenUit(v).eisen);
    for (const groep of alles) {
      for (const deel of groep) {
        const s = E.standVan(deel, blad(), kennis);
        assert.ok(s === true || s === false || s === null, `${E.deelTekst(deel)} → ${s}`);
      }
    }
  });
});
