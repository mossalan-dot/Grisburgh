const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **"Whenever you gain a Bard level, you can replace one of the spells."**
// 29 features in de progressie zeggen dat, en er gebeurde niets mee: de
// level-up toonde alleen keuzes die je nog **nooit** gemaakt had, dus een
// keuze die opnieuw openstond kwam nergens langs. Je moest zelf onthouden dát
// je mocht ruilen — en dan ruilt niemand ooit.
describe('Bij een nieuw level mag je opnieuw kiezen', () => {
  const api = lees('routes/api.js');
  const app = lees('public/js/app.js');

  it('biedt een gemaakte keuze met dat moment opnieuw aan', () => {
    const i = api.indexOf('openSlots: (() => {');
    assert.ok(i > 0, 'openSlots staat niet meer waar het stond');
    const blok = api.slice(i, api.indexOf('})(),', i));
    assert.match(blok, /over > 0 \|\| sl\.keuze\?\.terug === 'level'/,
      'een keuze die bij een nieuw level terugkomt wordt niet aangeboden');
    // Met wat er nú staat erbij: dat is de helft van de vraag.
    assert.match(blok, /opnieuw: true, nu: \(sl\.gekozen \|\| \[\]\)\.join\(', '\)/,
      'de bestaande keuze wordt niet meegestuurd');
  });

  // **En hij wordt niet leeggemaakt.** Dat is het verschil met een rust: "je
  // mag er één vervangen" is iets anders dan "je bent hem kwijt", en een Bard
  // die bij het levelen zijn hele lijst kwijt is heeft een probleem dat de app
  // zelf veroorzaakte.
  it('maakt hem niet leeg, anders dan bij een rust', () => {
    const rust = api.slice(api.indexOf('spelers.forEach(char => {'), api.indexOf('// ── 1. HP → max ──'));
    assert.match(rust, /\.filter\(sl => sl\.keuze\?\.bijRust\)/,
      'de rust ruimt iets anders op dan alleen de rustkeuzes');
    assert.match(rust, /_keuzeToepassen\(dmState, char\.id, sl, \[\]\)/, 'de rust maakt niets meer leeg');
    // En nergens in de level-up-route staat zo'n leegmaker.
    const lu = api.slice(api.indexOf('openSlots: (() => {') - 4000, api.indexOf('openSlots: (() => {'));
    assert.ok(!/_keuzeToepassen\([^)]*\[\]\)/.test(lu),
      'de level-up maakt een keuze leeg — dat hoort alleen bij een rust');
  });

  it('zet hem in het level-upscherm, los van de keuzes die nog openstaan', () => {
    assert.match(app, /const herkies = \(st\?\.openSlots \|\| \[\]\)\.filter\(k => k\.opnieuw && !k\.over\)/,
      'het level-upscherm toont de herkiesbare keuzes niet');
    assert.match(app, /Je mag opnieuw kiezen bij/);
    // **En niet twee keer.** De gewone lijst toont alleen wat nog openstaat;
    // zonder die zeef stond een herkiesbare keuze er ook tussen, met de tekst
    // "je mag nog 0 kiezen".
    assert.match(app, /const slots = \(st\?\.openSlots \|\| \[\]\)\.filter\(k => k\.over > 0\)/,
      'een herkiesbare keuze staat ook in de lijst met openstaande keuzes');
    assert.match(app, /const lijst = bellen \+ slots \+ herkies \+ kiesOpen \+ keuzes[\s\S]{0,300}el\.innerHTML = xp \+ \(n < 2 \? lijst : `<details class="sv-keuzes"[\s\S]{0,200}\$\{lijst\}<\/details>/,
      'het blok wordt niet getekend');
  });
});
