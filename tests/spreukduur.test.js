// **De duur van een spreuk, gelezen uit de bron.** Deze toets staat op de
// échte 544 spreuken en niet op een handvol voorbeelden: het hele punt van
// `lib/spreukduur.js` is dat het veld netjes genoeg is om machinaal te lezen,
// en dat is een bewering over de bron.
//
// Twee dingen worden hier het scherpst getoetst, want daar gaat het mis:
// de rekeneenheid (een **ronde** van zes seconden, niet een turn van één
// deelnemer) en de valkuil dat de duur van de spreuk niet de duur van het
// ding is — Find Familiar staat op "Instantaneous" en die familiar blijft.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const D = require('../lib/spreukduur.js');

const bron = require('../bronnen/spells-2024.json');
const SPREUKEN = bron.results || bron.spells || bron;
const vind = (n) => SPREUKEN.find(s => s.name.includes(n));

describe('De duur van een spreuk', () => {
  it('leest elke spreuk waar iets in het duurveld staat', () => {
    const stuk = SPREUKEN
      .filter(s => String(s.duration || '').trim())
      .filter(s => D.duurUit(s.duration).tot === 'onbekend')
      .map(s => s.duration);
    // "Special" is de enige eerlijke onbekende: de duur hangt per geval af van
    // het materiaal, en dat kan dit veld niet zeggen.
    assert.deepEqual([...new Set(stuk)], ['Special'],
      'deze schrijfwijzen worden niet gelezen: ' + [...new Set(stuk)].join(' | '));
  });

  it('laat niets zonder uitkomst', () => {
    const tot = {};
    for (const s of SPREUKEN) { const t = D.duurUit(s.duration).tot; tot[t] = (tot[t] || 0) + 1; }
    assert.equal(Object.values(tot).reduce((a, b) => a + b, 0), SPREUKEN.length);
    // De 23 zonder duurveld zijn de magische voorwerpen die in dit bestand
    // zijn meegekomen; die hebben geen duur en horen er ook geen te krijgen.
    assert.ok(tot.rondes > 300, `maar ${tot.rondes} spreuken met een leesbare duur`);
    assert.ok(tot.niets > 150, 'Instantaneous wordt niet herkend');
  });

  // ── De rekeneenheid ──────────────────────────────────────────────────────
  it('rekent in rondes van zes seconden, niet in turns', () => {
    assert.equal(D.RONDE_SEC, 6);
    assert.equal(D.duurUit('1 round').rondes, 1);
    assert.equal(D.duurUit('1 minute').rondes, 10, 'een minuut is tien rondes');
    assert.equal(D.duurUit('10 minutes').rondes, 100);
    assert.equal(D.duurUit('1 hour').rondes, 600);
    assert.equal(D.duurUit('8 hours').rondes, 4800);
    assert.equal(D.duurUit('24 hours').rondes, 14400);
    assert.equal(D.duurUit('10 days').rondes, 144000);
  });

  it('leest de schrijfwijzen die werkelijk in de bron staan', () => {
    // Alle vier komen letterlijk voor; zonder normalisatie valt er één uit.
    assert.equal(D.duurUit('8 Hours').rondes, 4800, 'hoofdletter in de eenheid');
    assert.equal(D.duurUit('Concentration up to 10 minutes').rondes, 100, 'komma ontbreekt');
    assert.equal(D.duurUit('Concentration, up to1 minute').rondes, 10, 'spatie ontbreekt na "up to"');
    assert.equal(D.duurUit('Concentration, up to 1 minute.').rondes, 10, 'punt op het eind');
    assert.equal(D.duurUit('Until Dispelled').tot, 'opheffing', 'hoofdletter in "Dispelled"');
    assert.equal(D.duurUit('Concentration, up to 6 rounds').rondes, 6);
  });

  it('ziet Concentration zonder het getal op te eten', () => {
    const d = D.duurUit('Concentration, up to 1 hour');
    assert.equal(d.concentratie, true);
    assert.equal(d.rondes, 600);
    assert.equal(D.duurUit('1 hour').concentratie, false, 'zonder Concentration staat de vlag aan');
  });

  // ── De valkuil ───────────────────────────────────────────────────────────
  // Dit is de belangrijkste toets van het bestand. Zou "Instantaneous" als
  // "nul rondes, dus meteen weg" gelezen worden, dan ruimt de app straks
  // iedereens familiar op na één ronde.
  it('zegt bij Instantaneous niet dat het ding weg is', () => {
    const d = D.duurUit(vind('Find Familiar').duration);
    assert.equal(d.tot, 'niets', 'Instantaneous hoort een eigen uitkomst te hebben');
    assert.equal(D.voorstelVerdwijnt(d), null,
      'de app stelt voor de familiar op te ruimen — maar die blijft tot je hem wegstuurt');
    assert.equal(D.overleeftRust(d, 'lang'), null, 'de app beweert iets over een rust dat hij niet weet');
    assert.equal(D.binnenEenGevecht(d), false);
  });

  // ── Wat de app mag beweren ───────────────────────────────────────────────
  it('zegt alleen "zeker weg", nooit "zeker nog er"', () => {
    const kort = D.duurUit('10 minutes');
    assert.equal(D.overleeftRust(kort, 'kort'), false, 'tien minuten overleeft geen uur rust');
    const lang = D.duurUit('24 hours');
    assert.equal(D.overleeftRust(lang, 'lang'), null,
      '24 uur tegenover acht uur rust: hoeveel tijd omging weet de app niet');
    assert.equal(D.overleeftRust(D.duurUit('8 hours'), 'lang'), false);
    assert.equal(D.overleeftRust(D.duurUit('Until dispelled'), 'lang'), null);
  });

  it('kent het einde van een gevecht alleen als het er zeker binnen valt', () => {
    assert.equal(D.binnenEenGevecht(D.duurUit('Concentration, up to 1 minute')), true);
    assert.equal(D.binnenEenGevecht(D.duurUit('10 minutes')), true, '100 rondes valt binnen een gevecht');
    assert.equal(D.binnenEenGevecht(D.duurUit('1 hour')), false, 'een uur is geen gevecht');
    assert.equal(D.binnenEenGevecht(D.duurUit('Instantaneous')), false);
  });

  it('stelt het bestaande verdwijnt-veld voor, en zwijgt als het niet kan', () => {
    const geval = (naam) => D.voorstelVerdwijnt(D.duurUit(vind(naam).duration));
    assert.equal(geval('Shadow Blade'), 'gevecht');
    assert.equal(geval('Summon Beast'), 'rust', 'een uur concentratie haalt geen lange rust');
    assert.equal(geval('Goodberry'), null, '24 uur: dat weet de app niet');
    assert.equal(geval('Instant Summons'), null, 'tot opheffing is geen rust en geen gevecht');
  });

  // ── Wat het aan tafel zegt ───────────────────────────────────────────────
  it('schrijft de maat op zoals je hem voorleest', () => {
    assert.equal(D.duurTekst(D.duurUit('Concentration, up to 1 minute')),
      '1 min (10 rondes), en zolang je Concentration houdt');
    assert.equal(D.duurTekst(D.duurUit('1 round')), '1 ronde');
    assert.equal(D.duurTekst(D.duurUit('6 rounds')), '6 rondes');
    assert.equal(D.duurTekst(D.duurUit('24 hours')), '1 dag');
    assert.equal(D.duurTekst(D.duurUit('Until dispelled')), 'tot iemand hem opheft');
    assert.equal(D.duurTekst(D.duurUit('Special')), '', 'een lege uitkomst hoort geen tekst te verzinnen');
  });

  // ── En waar het voor bedoeld is ──────────────────────────────────────────
  // Het veld `verdwijnt` op een naslagkaart is in Grisburgh nul keer ingevuld,
  // terwijl de opruiming er aan beide kanten op wacht. Vijftien van de
  // vijfentwintig metgezellen komen uit een spreuk, dus die kan dit vullen.
  it('vult de duur van de metgezellen die uit een spreuk komen', () => {
    const mg = require('../bronnen/metgezellen.json');
    const lijst = Array.isArray(mg) ? mg : (mg.metgezellen || Object.values(mg).find(Array.isArray));
    const nrm = (s) => String(s || '').replace(/[’']/g, "'").toLowerCase();
    const uitSpreuk = lijst
      .map(m => SPREUKEN.find(s => nrm(s.name) === nrm(m.geeft)))
      .filter(Boolean);
    assert.ok(uitSpreuk.length >= 15, `${uitSpreuk.length} metgezellen uit een spreuk — dat waren er vijftien`);
    const gelezen = uitSpreuk.filter(s => D.duurUit(s.duration).tot !== 'onbekend');
    assert.equal(gelezen.length, uitSpreuk.length, 'niet elke metgezel-spreuk geeft een uitkomst');
    // Twaalf van de vijftien zijn "Concentration, up to 1 hour" — en dat is
    // iets anders dan "tot je lange rust", wat met de huidige twee waarden
    // het enige was dat je kon opschrijven.
    const conc = uitSpreuk.filter(s => D.duurUit(s.duration).concentratie);
    assert.ok(conc.length >= 12, `${conc.length} met Concentration — dat waren er twaalf`);
  });
});
