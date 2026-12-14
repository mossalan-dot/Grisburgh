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
    // Op één na: "één terug na een Short Rest, alles na een Long Rest" is een
    // voorraad die half bijvult, en een keuze maak je heel of niet.
    assert.match(rv, /o\.v !== 'kort-een'/, 'de Option biedt een halve hervulling aan');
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
