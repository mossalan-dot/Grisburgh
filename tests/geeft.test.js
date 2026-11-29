// **Wat een feat of feature je oplevert.** De spiegel van `eisen.js`, met één
// verschil in vorm: een platte lijst, geen OF-groepen — krijgen is geen keuze.
//
// Het gevoelige punt is `mits`. Gemeten over 2.088 featureregels is de
// voorwaarde eerder regel dan uitzondering, en hij staat vaak niet in de zin
// maar in de feature: *Rage* geeft "Resistance to Bludgeoning" alleen terwijl
// je raast. Zet de app dat op het blad, dan loopt een Barbarian de rest van de
// campagne met een resistance die hij niet heeft. Alles met een `mits` blijft
// daarom van het blad af en komt bij het kenmerk te staan.
const { describe, it, before } = require('node:test');
const assert = require('node:assert');

let G;
const blad = () => ({ str: 14, dex: 12, speed: '30 ft', languages: 'Common, Elves',
                      skillProfs: '{"arcana":"prof"}', senses: '', resistances: '' });

describe('Wat een feature geeft', () => {
  before(async () => { G = await import('../public/js/geeft.js'); });

  it('zet een ability-verhoging op het blad', () => {
    const { voorstel } = G.voorstelVoorBlad([{ soort: 'ability', ab: 'str', bedrag: 1 }], blad());
    assert.equal(voorstel.length, 1);
    assert.deepEqual([voorstel[0].veld, voorstel[0].van, voorstel[0].naar], ['str', 14, 15]);
  });

  // Dit is waar het om draait.
  it('laat alles met een voorwaarde van het blad af', () => {
    const { voorstel, bijKenmerk } = G.voorstelVoorBlad([
      { soort: 'resistance', schade: 'Bludgeoning', mits: 'terwijl je raast' },
      { soort: 'ability', ab: 'str', bedrag: 2, mits: 'in een gevecht' },
    ], blad());
    assert.deepEqual(voorstel, [], 'een voorwaardelijke gave komt op het blad');
    assert.equal(bijKenmerk.length, 2);
    assert.match(bijKenmerk[0], /terwijl je raast/, 'de voorwaarde gaat verloren');
  });

  it('voegt niets toe wat er al staat', () => {
    const { voorstel } = G.voorstelVoorBlad([{ soort: 'taal', naam: 'Common' }], blad());
    assert.deepEqual(voorstel, [], 'Common staat er al');
    const b = G.voorstelVoorBlad([{ soort: 'taal', naam: 'Druidic' }], blad());
    assert.equal(b.voorstel[0].naar, 'Common, Elves, Druidic');
  });

  // `skillProfs` is geen tekst maar een object met twee standen.
  it('maakt van proficiency expertise, maar nooit andersom', () => {
    const op = G.voorstelVoorBlad([{ soort: 'expertise', naam: 'Arcana' }], blad());
    assert.deepEqual([op.voorstel[0].sleutel, op.voorstel[0].van, op.voorstel[0].naar],
                     ['arcana', 'prof', 'expert']);
    // Al expert? Dan niets. En een proficiency bovenop expertise is een stap
    // terug — die hoort er ook niet te komen.
    const alExpert = { ...blad(), skillProfs: '{"arcana":"expert"}' };
    assert.deepEqual(G.voorstelVoorBlad([{ soort: 'expertise', naam: 'Arcana' }], alExpert).voorstel, []);
    assert.deepEqual(G.voorstelVoorBlad([{ soort: 'proficiency', wat: 'skill', naam: 'Arcana' }], alExpert).voorstel, []);
  });

  it('telt een snelheid op bij wat er staat', () => {
    const { voorstel } = G.voorstelVoorBlad([{ soort: 'snelheid', bedrag: 10 }], blad());
    assert.deepEqual([voorstel[0].van, voorstel[0].naar], ['30 ft', '40 ft']);
  });

  // Resistances is het vakje dat op het blad ontbrak; met zestig
  // onvoorwaardelijke vermeldingen is het juist de grootste groep.
  it('kent een plek voor resistances', () => {
    assert.equal(G.BLADVELD.resistance(), 'resistances');
    const { voorstel } = G.voorstelVoorBlad([{ soort: 'resistance', schade: 'Fire' }], blad());
    assert.equal(voorstel[0].veld, 'resistances');
    assert.equal(voorstel[0].naar, 'Fire');
    // Het label noemt het vakje, niet de waarde: "Fire — → Fire" las als een
    // fout, "Resistances — → Fire" zegt wat er gebeurt.
    assert.equal(voorstel[0].label, 'Resistances');
  });

  it('weet waar niets voor is, en zegt dat', () => {
    const { voorstel, bijKenmerk } = G.voorstelVoorBlad([
      { soort: 'bron', naam: '2 per lange rust' },
      { soort: 'spreuk', naam: 'Misty Step' },
      { soort: 'tekst', tekst: 'je kunt door muren kijken' },
    ], blad());
    assert.deepEqual(voorstel, [], 'hier is geen vakje voor');
    assert.equal(bijKenmerk.length, 3);
  });

  it('noemt de herkomst bij elke verandering', () => {
    const { voorstel } = G.voorstelVoorBlad([{ soort: 'ability', ab: 'str' }], blad(), 'Alert, level 4');
    assert.match(voorstel[0].waarom, /Alert, level 4/, 'zonder herkomst weet niemand waar het vandaan komt');
  });

  it('zegt in woorden wat er staat', () => {
    assert.equal(G.deelTekst({ soort: 'ability', ab: 'cha', bedrag: 2 }), 'Charisma +2');
    // Afstanden in `ft`, zoals het blad ze schrijft ("30 ft", "Darkvision
    // 60 ft"); "voet" stond er als enige Nederlands tussen.
    assert.equal(G.deelTekst({ soort: 'zintuig', naam: 'Darkvision', bereik: 60 }), 'Darkvision 60 ft');
    assert.equal(G.deelTekst({ soort: 'snelheid', bedrag: 10 }), '+10 ft Speed');
    assert.ok(!G.GEEFT_SOORTEN.some(s => /voet/i.test(`${s.label} ${s.hint || ''}`)),
      'er staat nog ergens "voet"');
    // "Resource" zei niet wát je invult.
    assert.equal(G.GEEFT_SOORTEN.find(s => s.v === 'bron').label, 'Uses per rust');
    assert.equal(G.deelTekst({ soort: 'resistance', schade: 'Fire', mits: 'in zonlicht' }),
                 'resistance tegen Fire — in zonlicht');
  });

  it('geeft elke soort een plek of een duidelijke niet-plek', () => {
    for (const s of G.GEEFT_SOORTEN) {
      assert.ok(Object.hasOwn(G.BLADVELD, s.v), `${s.v} weet niet waar hij landt`);
      assert.ok(s.label, `${s.v} heeft geen label`);
    }
  });
});
