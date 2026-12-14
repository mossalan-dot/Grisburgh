const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Een Option las als een keuze voor het leven.** Gemeten over de progressie
// zeggen 53 features letterlijk het tegendeel — "whenever you finish a Long
// Rest, you can replace…" (Khoravar · Skill Versatility, Druid · Wild Shape,
// Artificer · Spellcasting) of "whenever you gain a Bard level, you can
// replace…" (elke Spellcasting-feature, Fighting Initiate) — en er was geen
// veld om dat te zeggen. Zo werd het gemeld.
//
// Het haalt meteen een tweede gat dicht: bij Githyanki · Astral Knowledge,
// Astral Elf · Astral Trance en Kalashtar · Severed from Dreams is de
// **proficiency** tijdelijk. Dat is geen aparte soort benefit — het is deze
// keuze, die na een Long Rest opnieuw gemaakt wordt.
describe('Een Option kan terugkomen', () => {
  it('kent dezelfde momenten als een Uses-benefit', async () => {
    const { TERUG_OPTIES, kiesTerugZin } = await import('../public/js/geeft.js');
    // Twee lijsten voor één vraag lopen uiteen, dus het is er één.
    const rv = lees('public/js/render-vaardigheden.js');
    assert.match(rv, /sel\('terug', \[\{ v: '', label: 'Eenmalig[^]*?TERUG_OPTIES\.filter/,
      'de Option-rij bouwt zijn eigen lijst momenten');
    for (const o of TERUG_OPTIES.filter(o => o.v)) {
      assert.ok(kiesTerugZin(o.v), `${o.v} heeft geen zin voor een keuze`);
    }
    // **Twee vallen af.** "Eén terug na een Short Rest" is een voorraad die
    // half bijvult, en een keuze maak je heel of niet. En *Elke turn* is er
    // niet omdat er niets gebeurt: de app ruimt een keuze op bij een rust en
    // kent geen beurtwissel waarop ze teruggezet worden. Een moment aanbieden
    // dat nergens toe leidt is erger dan het weglaten.
    assert.match(rv, /!\['kort-een', 'turn'\]\.includes\(o\.v\)/,
      'de Option biedt een moment aan waar niets mee gebeurt');
    // En dat "niets gebeurt" is hier de meting: alleen een **rust** maakt een
    // keuze leeg (`bijRust`), en die lijst bevat `turn` niet.
    const api = lees('routes/api.js');
    const regel = api.slice(api.indexOf('const bijRust = '), api.indexOf(';', api.indexOf('const bijRust = ')));
    assert.ok(!/'turn'/.test(regel), 'er gebeurt wél iets per beurt — dan mag hij terug in de lijst');
    assert.strictEqual(kiesTerugZin(''), '', 'leeg is eenmalig, en dat is geen zin');
    assert.match(kiesTerugZin('lang'), /Long Rest/);
    assert.match(kiesTerugZin('level'), /level/);
  });

  it('bewaart het moment, en weigert een verzonnen moment', () => {
    const api = lees('routes/api.js');
    const i = api.indexOf('const terug = _GEEFT_TERUG.includes(');
    assert.ok(i > 0, 'de keuze-sanitiser leest `terug` niet meer');
    assert.match(api.slice(i, i + 200), /_GEEFT_TERUG\.includes\(String\(rauw\.terug/,
      'hij neemt elke waarde aan — dan belandt er een moment in de data dat nergens op slaat');
    // En hij wordt ook echt meegeschreven.
    assert.match(api, /\.\.\.\(terug \? \{ terug \} : \{\}\),/,
      'het veld wordt gelezen maar niet bewaard');
  });

  // **De machinerie stond er al, en was onbereikbaar.** `bijRust` zet een
  // keuze in het rustoverzicht (dagkeuze.js) en maakt hem leeg bij een Long
  // Rest — maar er was nergens een veld om hem aan te zetten, en nul van de
  // keuzes in de campagne droeg hem. Nu volgt hij uit het moment.
  it('zet een keuze die bij een rust terugkomt in het rustoverzicht', () => {
    const api = lees('routes/api.js');
    const i = api.indexOf('const bijRust = ');
    assert.ok(i > 0, 'bijRust staat niet meer in de keuze-sanitiser');
    const regel = api.slice(i, api.indexOf(';', i));
    assert.match(regel, /\['lang', 'kort', 'kort-een', 'dag'\]\.includes\(terug\)/,
      'bijRust wordt niet meer uit het moment afgeleid — dan is het weer een veld dat niemand kan zetten');
    assert.match(regel, /rauw\.bijRust === true/,
      'een expliciete bijRust uit oudere data telt niet meer mee');
    // `level` en `turn` horen er níét bij: dat zijn geen momenten waarop je
    // wakker wordt, en het rustoverzicht zou dan dingen vragen die er niet
    // thuishoren.
    assert.ok(!/'level'/.test(regel) && !/'turn'/.test(regel),
      'een levelkeuze hoort niet in het rustoverzicht');
  });

  // **Een veld toevoegen is drie plekken, niet twee.** Het formulier, de
  // route, én de lezer die het formulier terugleest. `_editorLees()` bouwt een
  // keuze volledig uit de DOM op; wat hij daar niet opzoekt, bestaat na de
  // eerstvolgende hertekening niet meer. Zo werd het gemeld: je koos *Long
  // Rest* en het veld sprong terug naar *Eenmalig*.
  it('leest het moment ook terug uit het formulier', () => {
    const rv = lees('public/js/render-vaardigheden.js');
    const a = rv.indexOf('function _keuzeUitDom(');
    assert.ok(a > 0, '_keuzeUitDom staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n}', rv.indexOf('return k;', a)) + 2);
    assert.match(blok, /const terug = String\(v\('terug'\) \|\| ''\)\.trim\(\);/,
      'het moment wordt niet uit het formulier teruggelezen');
    assert.match(blok, /if \(terug\) k\.terug = terug;/);
    // **Boven de vorm-tak**, want die keert eerder terug — en een vorm is net
    // zo goed een keuze die terugkomt (Duskling · Inner Magic: Ardor,
    // Mobility of Vigor, opnieuw na elke Long Rest). Eronder was dat precies
    // de soort die hem niet kreeg.
    assert.ok(blok.indexOf("const terug = String(v('terug')") < blok.indexOf("if (soort === 'variant')"),
      'het moment wordt pas ná de vorm-tak gelezen, en die keert eerder terug');
    // En het veld hoort ook in het formulier te staan bij een vorm: het stond
    // in de tak die alleen de ándere soorten tekent.
    assert.ok(rv.indexOf("sel('terug'") > rv.indexOf('vd-keuze-varianten'),
      'het momentveld staat binnen de tak die geen vorm tekent');
    // En de soorten feat staan niet in een veld maar als vinkjes in de stand,
    // net als de spreukchips: die moeten uit `was` komen, want uit het
    // formulier lezen zou ze juist wissen.
    assert.match(blok, /Array\.isArray\(was\.featCat\)/,
      'de aangevinkte soorten feat overleven geen hertekening');
  });

  it('zegt op de tijdlijn wanneer je opnieuw kiest', () => {
    const rp = lees('public/js/render-progressie.js');
    assert.match(rp, /kiesTerugZin\(sl\.keuze\?\.terug\)/,
      'de tijdlijn toont het moment niet');
    assert.match(rp, /kiesTerugZin/, 'de zin komt niet uit geeft.js');
    // De oude tekst blijft als terugval voor een keuze die alleen `bijRust`
    // draagt; die staat in geen enkele campagne, maar weghalen zou een
    // bestaande stand stil onzichtbaar maken.
    assert.match(rp, /elke dag opnieuw/, 'de terugval voor oudere data is weg');
  });
});
