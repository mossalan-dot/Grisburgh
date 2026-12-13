const { describe, it } = require('node:test');
const assert = require('node:assert');

// **De keuzelijst met benefitsoorten stond zo'n beetje omgekeerd.**
// *Ability Score* bovenaan met zeventien vermeldingen, *Spell* — met 384
// verreweg de grootste — op plek elf, *Damage / Roll* op zestien. Geteld over
// de hele progressie van Grisburgh op 13 dec 2026, met species en feats
// ingevuld (1163 benefits):
//
//   spreuk 384 · worp 195 · bron 167 · advantage 103 · resistance 86 ·
//   taal 70 · zintuig 46 · tekst 35 · proficiency 26 · ability 17 ·
//   conditie 8 · snelheid 8 · beweging 8 · attunement 4 · hp 3 ·
//   expertise 2 · immunity 1
//
// Opnieuw meten gaat zo (op de server, tegen de live progressie):
//   GRISBURGH_DATA_DIR=/var/www/grisburgh/data node -e "…"  — zie het commit
//   bericht, of tel `geeft[].soort` over classes, subclasses, species,
//   varianten, backgrounds, feats en boons.
const BOVEN = ['spreuk', 'worp', 'bron'];

// Wat de app zelf meelevert. De classes in de seed zijn nog de dunne van
// vóór de naloopronde, dus de getallen liggen lager dan hierboven — maar de
// kop van de lijst is dezelfde, en dát is wat deze toets vastpint.
const telUitBronnen = () => {
  const prog  = require('../bronnen/class-progression.json');
  const feats = require('../bronnen/feats-2024.json');
  const tel = {};
  const pak = (f) => {
    for (const g of (f.geeft || [])) tel[g.soort] = (tel[g.soort] || 0) + 1;
    for (const k of [].concat(f.keuze || []).filter(Boolean)) {
      for (const v of (k.varianten || [])) for (const g of (v.geeft || [])) tel[g.soort] = (tel[g.soort] || 0) + 1;
    }
  };
  const lagen = (d) => { for (const a of Object.values(d.levels || {})) (a || []).forEach(pak); };
  for (const d of Object.values(prog.classes || {})) {
    lagen(d);
    for (const sd of Object.values(d.subclasses || {})) lagen(sd);
  }
  for (const d of Object.values(prog.species || {})) {
    lagen(d);
    for (const vd of Object.values(d.varianten || {})) lagen(vd);
  }
  for (const d of Object.values(prog.backgrounds || {})) lagen(d);
  [...(feats.general || []), ...(feats.epic || [])].forEach(pak);
  return tel;
};

describe('De benefitsoorten staan op volgorde van gebruik', () => {
  it('zet de drie grootste bovenaan', async () => {
    const { GEEFT_SOORTEN } = await import('../public/js/geeft.js');
    const tel = telUitBronnen();
    const grootste = Object.entries(tel).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
    assert.deepStrictEqual([...GEEFT_SOORTEN.slice(0, 3).map(s => s.v)].sort(), [...BOVEN].sort(),
      'de kop van de lijst is verschoven');
    assert.deepStrictEqual([...grootste].sort(), [...BOVEN].sort(),
      'de drie meestgebruikte soorten in de meegeleverde bronnen zijn niet meer dezelfde drie — opnieuw meten');
  });

  it('houdt Expertise bij Proficiency en Iets anders achteraan', async () => {
    const { GEEFT_SOORTEN } = await import('../public/js/geeft.js');
    const v = GEEFT_SOORTEN.map(s => s.v);
    assert.strictEqual(v[v.indexOf('proficiency') + 1], 'expertise',
      'Expertise is dezelfde vraag een trede hoger en hoort er direct achter');
    assert.strictEqual(v[v.length - 1], 'tekst',
      'Iets anders is het vangnet; bovenaan verdringt hij de soorten die wél in een vakje landen');
  });

  it('is compleet, uniek en volledig ingevuld', async () => {
    const { GEEFT_SOORTEN, BLADVELD } = await import('../public/js/geeft.js');
    const v = GEEFT_SOORTEN.map(s => s.v);
    assert.strictEqual(new Set(v).size, v.length, 'een soort staat er twee keer in');
    for (const s of GEEFT_SOORTEN) {
      assert.ok(s.label && s.icon && s.hint, `${s.v} mist een label, icoon of hint`);
    }
    // Elke soort die in de meegeleverde bronnen voorkomt, staat in de lijst —
    // anders kun je hem niet kiezen en ziet de editor hem als "Iets anders".
    const gebruikt = Object.keys(telUitBronnen());
    const kent = new Set(v);
    assert.deepStrictEqual(gebruikt.filter(s => !kent.has(s)), []);
    // En `BLADVELD` weet van elke soort of hij op het blad landt — een
    // ontbrekende sleutel is daar "nee", en dat is een stil antwoord.
    assert.deepStrictEqual(v.filter(s => !(s in BLADVELD)), [],
      'deze soorten staan niet in BLADVELD; dan landt hun waarde nergens zonder dat je het ziet');
  });
});
