const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const W = path.join(__dirname, '..');

// **Tekens uit de beschrijving.**
//
// De benefits dekken 600 van de 2085 features; de rest moest de DM zelf
// aantikken, en bij 1514 kaartjes is dat een avond werk. Een deel is af te
// leiden uit de tekst — en dat deel is gemeten, met voorbeelden nagekeken en
// aangescherpt tot het klopte.
//
// **Precisie boven dekking**: een verkeerd teken staat op het kaartje en
// niemand controleert het nog. Deze toets legt de vier zeven vast die bij het
// nakijken misgingen, want dat zijn precies de zinnen die er weer in sluipen.
describe('De tekens die uit een beschrijving komen', () => {
  // De tabel uit het script knippen en in een sandbox draaien — zo toetst dit
  // de échte regels en niet een kopie ervan.
  const bron = fs.readFileSync(path.join(W, 'scripts/feature-tags.js'), 'utf8');
  const van = bron.indexOf('const UIT_TEKST = {');
  assert.notStrictEqual(van, -1, 'UIT_TEKST staat niet meer in het script');
  const blok = bron.slice(van, bron.indexOf('\n};', van) + 3);
  const zand = {};
  vm.runInNewContext(`${blok}\nthis.T = UIT_TEKST;`, zand);
  const T = zand.T;

  const pakt = (tag, tekst) => T[tag].test(tekst);

  it('kent de dertien tekens die uit tekst te halen zijn', () => {
    for (const tag of ['advantage', 'resistance', 'sense', 'language', 'speed',
                       'proficiency', 'ability', 'thp', 'healing', 'damage',
                       'spell', 'body', 'condition']) {
      assert.ok(T[tag], `${tag} ontbreekt`);
    }
  });

  // ── De vier die bij het nakijken misgingen ────────────────────────────────

  it('leest een voorwaarde niet als een gave', () => {
    // Expertise: "...are recommended if you have proficiency in them."
    assert.ok(!pakt('proficiency', 'These are recommended if you have proficiency in them.'),
      'een eis om de feature te gebruiken telt als een verkregen proficiency');
    assert.ok(pakt('proficiency', 'You gain proficiency with three skills of your choice.'),
      'een echte gave wordt niet meer herkend');
  });

  it('houdt Temporary Hit Points uit de genezing', () => {
    // Improved Blessed Strikes: "a number of Temporary Hit Points equal to…"
    assert.ok(!pakt('healing', 'granting a number of Temporary Hit Points equal to twice your Wisdom modifier.'),
      'Temporary HP wordt als genezing geteld');
    assert.ok(pakt('thp', 'granting a number of Temporary Hit Points equal to twice your Wisdom modifier.'));
    assert.ok(pakt('healing', 'The target regains a number of Hit Points equal to the total.'),
      'echte genezing wordt niet meer herkend');
  });

  it('leest een trigger niet als schade die de feature doet', () => {
    // Retaliation: "When you take damage from a creature that is within…"
    assert.ok(!pakt('damage', 'When you take damage from a creature that is within 5 feet of you.'),
      'schade die je overkomt telt als schade die je uitdeelt');
    assert.ok(pakt('damage', 'You deal an extra 1d6 Necrotic damage to the target.'),
      'echte schade wordt niet meer herkend');
  });

  it('wil een spreuknaam met een hoofdletter zien', () => {
    // Magic Awareness: "you know the location of any spell or magic item"
    assert.ok(!pakt('spell', 'you know the location of any spell or magic item within 60 feet'),
      'het woord "spell" alleen is genoeg voor een spreukteken');
    assert.ok(pakt('spell', 'you always have the Speak with Animals spell prepared.'),
      'een echte spreuk wordt niet meer herkend');
  });

  it('is een losse vlag, want het is een lezing en geen gegeven', () => {
    // Hij hoort één keer te draaien en daarna nagekeken te worden; `--herzie`
    // gaat over de vocabulaire, dit over de tekst.
    assert.match(bron, /const UITTEKST = args\.includes\('--uittekst'\)/,
      'de tekstlezing zit niet achter een eigen vlag');
    // **De tekstronde vult aan, de gewone ronde slaat over.** Die wacht
    // beschermt het handwerk van de DM tegen de gewone ronde; bij een
    // tekstronde gaat het juist om een teken dat er nog niet is — *Feral
    // Instinct* draagt al *advantage* en moet er *initiative* bij. Weghalen
    // doet hij nooit.
    assert.match(bron, /if \(!HERZIE && !UITTEKST && alTags\.length\)/,
      'de tekstronde slaat alles over dat al een teken draagt, of overschrijft juist');
    assert.match(bron, /const uit = new Set\(UITTEKST \? alTags : \[\]\);/,
      'de tekstronde begint niet bij wat er al staat — dan verdwijnt het');
  });
});
