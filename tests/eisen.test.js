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
