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
    const { voorstel, bijKenmerk, tellers } = G.voorstelVoorBlad([
      { soort: 'bron', naam: 'Uses', bedrag: '2', terug: 'lang' },
      { soort: 'spreuk', naam: 'Misty Step' },
      { soort: 'tekst', tekst: 'je kunt door muren kijken' },
    ], blad());
    assert.deepEqual(voorstel, [], 'hier is geen vakje voor');
    // Een teller hoorde hier eerst ook bij de kenmerken — er was nergens een
    // plek voor. Sinds 1 dec wordt hij een rij **bolletjes** die je kunt
    // afvinken, dus heeft hij een eigen uitgang. Een **spreuk** sinds 8 dec
    // net zo: die hoort in je spreukenboek, en hem bij de kenmerken laten
    // betekende dat je hem met de hand moest toevoegen terwijl je feature hem
    // je gaf. Wat hier overblijft is de eigen tekst: die verandert niets.
    assert.equal(bijKenmerk.length, 1, 'er staat meer bij de kenmerken dan de losse tekst');
    assert.ok(!bijKenmerk.some(x => /Misty Step/.test(x)),
      'de spreuk staat nog bij de kenmerken in plaats van in het boek');
    assert.equal(tellers.length, 1, 'de teller wordt geen rij bolletjes');
    assert.equal(tellers[0].max, 2);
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
    // "Resource" zei niet wát je invult, en "Uses per rust" zei het te stellig:
    // van de 52 feats met een teller komen er vijf elke **turn** terug en één
    // helemaal niet. Wannéér hij vol is staat nu in een eigen veld, dus de kop
    // hoeft er geen aanname meer over te doen.
    assert.equal(G.GEEFT_SOORTEN.find(s => s.v === 'bron').label, 'Uses');
    // `kort-een` kwam er op 7 dec 2026 bij: "Short or Long Rest" betekent
    // *helemaal vol*, en dat is te gunstig voor de tien features die zeggen
    // "you regain one expended use" — Advanced Artifice verschuift zo de rust
    // van Flash of Genius. Hij staat ná `kort`, want dat is de volgorde waarin
    // je ze in het menu leest: van ruim naar krap.
    // `level` kwam er op 9 dec 2026 bij: een Battle Master mag bij elk
    // Fighter-level een maneuver inruilen, en dat is geen rust. Hij staat
    // achteraan, want het is het verste moment weg.
    assert.deepEqual(G.TERUG_OPTIES.map(o => o.v), ['', 'lang', 'kort', 'kort-een', 'turn', 'dag', 'level'],
      'de momenten waarop een teller terugkomt zijn veranderd');
    // De tekst noemt het moment erbij, anders staat er "(PB)" zonder dat je
    // weet wanneer je ze terugkrijgt.
    // Het aantal is sinds 1 dec een formule in plaats van vrije tekst: "PB"
    // intikken werkte, maar een keuzelijst voorkomt dat er een getal staat dat
    // bij het volgende level niet meer klopt.
    assert.equal(G.deelTekst({ soort: 'bron', naam: 'Cunning Diversion', formule: 'pb', terug: 'lang' }),
                 'Cunning Diversion (je Proficiency Bonus keer, terug na een Long Rest)');
    assert.equal(G.deelTekst({ soort: 'bron', naam: 'Iets', bedrag: '2' }), 'Iets (2×)',
      'zonder moment hoort er niets bij verzonnen te worden');
    assert.equal(G.deelTekst({ soort: 'resistance', schade: 'Fire', mits: 'in zonlicht' }),
                 'resistance tegen Fire — in zonlicht');
  });

  // **Waar een benefit landt, hangt niet af van wat je al hebt.** Dat ging
  // mis in beeld: "expertise in Stealth" las als "komt bij je kenmerken" op
  // het moment dat je die expertise net gekregen had — want dan staat hij
  // niet meer in het voorstel. `landtOpBlad` kijkt naar de soort, niet naar
  // de stand.
  it('zegt per soort of hij in een vakje op het blad landt', () => {
    for (const d of [{ soort: 'ability', ab: 'str' }, { soort: 'expertise', naam: 'Stealth' },
                     { soort: 'taal', naam: 'Druidic' }, { soort: 'resistance', schade: 'Fire' },
                     { soort: 'zintuig', naam: 'Darkvision' }, { soort: 'snelheid', bedrag: 10 }]) {
      assert.equal(G.landtOpBlad(d), true, `${d.soort} hoort op het blad te landen`);
    }
    for (const d of [{ soort: 'bron', naam: '2 per rust' }, { soort: 'spreuk', naam: 'Misty Step' },
                     { soort: 'tekst', tekst: 'iets' }, { soort: 'hp', bedrag: 1 }]) {
      assert.equal(G.landtOpBlad(d), false, `${d.soort} heeft geen vakje`);
    }
    // Een voorwaarde haalt hem er altijd af, ook bij een soort die wél een
    // vakje heeft.
    assert.equal(G.landtOpBlad({ soort: 'resistance', schade: 'Fire', mits: 'terwijl je raast' }), false);
    // En het antwoord verandert niet als je het al hebt.
    const heeftAl = { ...blad(), skillProfs: '{"stealth":"expert"}' };
    assert.deepEqual(G.voorstelVoorBlad([{ soort: 'expertise', naam: 'Stealth' }], heeftAl).voorstel, []);
    assert.equal(G.landtOpBlad({ soort: 'expertise', naam: 'Stealth' }), true);
  });

  it('geeft elke soort een plek of een duidelijke niet-plek', () => {
    for (const s of G.GEEFT_SOORTEN) {
      assert.ok(Object.hasOwn(G.BLADVELD, s.v), `${s.v} weet niet waar hij landt`);
      assert.ok(s.label, `${s.v} heeft geen label`);
    }
  });
});
