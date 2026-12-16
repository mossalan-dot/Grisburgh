const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Wat je lichaam niet nodig heeft, stond als vrije tekst of nergens.**
// Trance (Elf, Eladrin, Sea Elf, Shadar-kai, Astral Elf), Sentry's Rest
// (Warforged), Everlasting (Reborn), Sleepless (Thri-kreen), Mechanical Nature
// (Autognome), Tireless, Undying Nature, Grave Touched, plus zes die hun adem
// inhouden: een stuk of twintig regels met telkens dezelfde handvol zinnen.
// En er zit mechaniek in die de app al kan gebruiken — "you can finish a Long
// Rest in 4 hours" is een getal waar het rustsysteem iets mee kan.
describe('De benefit Body', () => {
  it('kent acht standen, en drie daarvan hebben een getal', async () => {
    const { LICHAAM_WAT, GEEFT_SOORTEN, BLADVELD, deelTekst } = await import('../public/js/geeft.js');
    assert.ok(GEEFT_SOORTEN.some(s => s.v === 'lichaam'), 'de soort staat niet in de lijst');
    // De **sleutel** blijft `lichaam` (hernoemen kost een migratie van elke
    // campagne die hem al draagt); alleen wat je leest is Engels.
    assert.strictEqual(GEEFT_SOORTEN.find(s => s.v === 'lichaam').label, 'Body');
    assert.deepStrictEqual(LICHAAM_WAT.map(o => o.v),
      ['slaap', 'slaapmagie', 'rust', 'eten', 'adem', 'water', 'ademinhouden', 'uitputting']);
    assert.deepStrictEqual(LICHAAM_WAT.filter(o => o.getal).map(o => o.v), ['rust', 'water', 'ademinhouden']);
    // **Het is een PHB-term, dus Engels.** "Lange rust" stond er, en die
    // vertaling hoort niet — ook niet midden in een Nederlandse zin.
    assert.match(LICHAAM_WAT.find(o => o.v === 'rust').label, /Long Rest/);
    assert.ok(!/lange rust/i.test(JSON.stringify(LICHAAM_WAT)));
    for (const o of LICHAAM_WAT) assert.ok(o.zin, `${o.v} heeft geen zin`);
    // Hij landt in geen enkel vakje op het blad: dit hoort bij je kenmerken.
    // `null` is hier een antwoord en geen vergeten regel.
    assert.strictEqual(BLADVELD.lichaam({}), null);
    assert.strictEqual(deelTekst({ soort: 'lichaam', wat: 'rust', bedrag: 4 }), 'Long Rest in 4 uur');
    assert.strictEqual(deelTekst({ soort: 'lichaam', wat: 'slaap' }), 'slaapt niet');
    // Een getal zonder stand die er een vraagt hoort niet in de zin.
    assert.strictEqual(deelTekst({ soort: 'lichaam', wat: 'slaap', bedrag: 9 }), 'slaapt niet');
  });

  it('komt door de server, en een verzonnen stand niet', () => {
    const api = require('../routes/api.js');
    assert.deepStrictEqual(api.geeftUitBody([
      { soort: 'lichaam', wat: 'slaap' },
      { soort: 'lichaam', wat: 'rust', bedrag: 4 },
      { soort: 'lichaam', wat: 'rust', bedrag: 'zes' },
      { soort: 'lichaam', wat: 'water', bedrag: 1 },
      { soort: 'lichaam', wat: 'verzonnen' },
      { soort: 'lichaam', wat: 'slaap', bedrag: 9 },
    ]), [
      { soort: 'lichaam', wat: 'slaap' },
      { soort: 'lichaam', wat: 'rust', bedrag: 4 },
      { soort: 'lichaam', wat: 'rust' },
      { soort: 'lichaam', wat: 'water', bedrag: 1 },
      { soort: 'lichaam', wat: 'slaap' },
    ]);
    // **Let op welke `switch`.** Deze route heeft er twee met een `case
    // 'worp'` erin: die van de klassekrachten en die van de benefits. De
    // eerste versie belandde in de verkeerde en gaf netjes een lege lijst
    // terug — geen fout, geen melding, alleen een soort die nooit aankwam.
    assert.match(lees('routes/api.js'), /const _GEEFT_SOORTEN = \['ability'[^\]]*'lichaam'/,
      'de soort staat niet op de whitelist van de benefit-route');
  });

  it('vraagt alleen een getal waar er een hoort', () => {
    const rv = lees('public/js/render-vaardigheden.js');
    assert.match(rv, /lichaam:\s+\{ velden: \['wat', 'bedrag'\] \}/, 'de rij heeft geen velden');
    assert.match(rv, /if \(f === 'bedrag' && d\.soort === 'lichaam'\)/, 'het getal hoort bij elke stand');
    // **En vóór de kale `bedrag`-tak.** Die vangt elk veld met die naam af en
    // zet er een cijfervakje neer; stond deze eronder, dan kreeg *Slaapt niet*
    // er ook een — en zo werd het gemeld. Zelfde val als bij `ab`.
    assert.ok(rv.indexOf("f === 'bedrag' && d.soort === 'lichaam'") < rv.indexOf("f === 'bedrag' || f === 'bereik'"),
      'de kale bedrag-tak vangt de lichaamsregel af');
    assert.match(rv, /if \(!o\?\.getal\) return '';/, '"slaapt niet 4" is een geldige invoer geworden');
  });
});
