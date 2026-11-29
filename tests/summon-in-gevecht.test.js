// **Een summon mag uit de bibliotheek komen.**
//
// In een gevecht kan een deelnemer vier dingen zijn: Monster, Summon,
// Medestander of Speler. Voor een monster bood de app de wezenbibliotheek aan
// — één keuze en je had naam, initiative, HP, AC, portret en statblok. Voor de
// twee typen die je bij een familiar of een opgeroepen wezen juist kiest, deed
// hij dat niet:
//
//  • In het **snelle formulier** verdween de keuzelijst zodra je Summon of
//    Medestander koos (`type !== 'monster'`). Je tikte naam, initiative en HP
//    met de hand en kreeg geen statblok en geen portret.
//  • In het **opstelscherm** stond de keuzelijst er wél — die biedt hem aan
//    voor monster, ally én summon, en zet kaartjes met `kant: bondgenoot` er
//    zelfs bovenaan — maar bij het opslaan werd je keuze weggegooid, omdat
//    daar `=== 'monster'` stond. Je koos een Owl en kreeg een naam met 1 HP.
//    Hetzelfde gold voor een gekozen **kaartje**: `summon` ontbrak in de lijst
//    die `entityId` meestuurt.
//
// Twee schermen die hetzelfde moeten aanbieden lopen uit elkaar; vandaar dat
// deze toets ze naast elkaar legt. Hij leest de bron, want dit is bedrading:
// de regel klopte al, de aanroeper niet — zelfde soort fout als bij
// `fouten.isRuis`.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const DM = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'dm-panel.js'), 'utf8');
// Commentaar eerst weg: een toelichting noemt de regel waar hij over gaat.
const kaal = DM.split('\n').filter(r => !/^\s*\/\//.test(r)).join('\n');

const blok = (kop) => {
  const a = kaal.indexOf(kop);
  assert.ok(a > 0, `${kop} staat niet meer waar het stond`);
  const b = kaal.indexOf('\n};', a);
  return kaal.slice(a, b > a ? b : a + 2500);
};

describe('Een summon uit de bibliotheek', () => {
  it('toont de wezenlijst bij elk type behalve een speler', () => {
    const b = blok('function _combatAddTypeChange(type)');
    assert.ok(!/type !== 'monster'/.test(b),
      'de wezenlijst verdwijnt weer bij alles wat geen monster is');
    assert.match(b, /type !== 'player'/, 'de wezenlijst hangt niet aan het spelertype');
  });

  it('bewaart de gekozen preset ook bij een summon of medestander', () => {
    const b = blok('async function _setupAddSubmit()');
    assert.match(b, /\['monster', 'ally', 'summon'\]\.includes\(_setupSelectedType\) && _setupSelectedPresetId/,
      'de preset wordt nog steeds alleen bij een monster bewaard');
  });

  it('bewaart een gekozen kaartje ook bij een summon', () => {
    const b = blok('async function _setupAddSubmit()');
    const m = b.match(/\[([^\]]*)\]\.includes\(_setupSelectedType\) && _setupSelectedEntityId/);
    assert.ok(m, 'de entityId-regel staat niet meer waar het stond');
    assert.match(m[1], /'summon'/, 'summon ontbreekt in de lijst die een kaartje meestuurt');
  });

  // Wat het opstelscherm aanbiedt en wat het bewaart, hoort hetzelfde te zijn.
  // Dat is de fout die hier zat: het ene zei ja, het andere nee.
  it('biedt en bewaart dezelfde typen', () => {
    const aanbod = kaal.match(/const _metStatblok = \[([^\]]*)\]/);
    assert.ok(aanbod, '_metStatblok staat niet meer waar het stond');
    const bewaard = blok('async function _setupAddSubmit()')
      .match(/\[([^\]]*)\]\.includes\(_setupSelectedType\) && _setupSelectedPresetId/);
    const lijst = (s) => [...s.matchAll(/'([a-z]+)'/g)].map(x => x[1]).sort();
    assert.deepEqual(lijst(bewaard[1]), lijst(aanbod[1]),
      'het zoekveld biedt andere typen aan dan de opslag bewaart');
  });

  it('geeft de AC van de preset mee aan de token', () => {
    const b = blok('async function _combatAddSubmit()');
    assert.match(b, /ac: parseInt\(preset\.statblock\?\.ac\)/,
      'de AC blijft leeg, dus moet je in het gevecht alsnog het statblok openen');
  });

  // De vier typen zelf. **Per formulier**, want ze staan er twee keer: in de
  // snelle toevoegknop en in het opstelscherm. Zocht ik in het hele bestand,
  // dan dekte het ene formulier het gat in het andere af — en precies dat
  // liet de kanarie zien.
  it('kent dezelfde vier typen in allebei de formulieren', () => {
    const uit = (van, tot) => {
      const a = DM.indexOf(van); assert.ok(a > 0, `${van} niet gevonden`);
      const b = DM.indexOf(tot, a); assert.ok(b > a, `einde van ${van} niet gevonden`);
      return [...DM.slice(a, b).matchAll(/<option value="([a-z]+)"/g)].map(m => m[1]).sort();
    };
    const snel = uit('<select id="co-add-type"', '</select>');
    // Het opstelscherm heeft bewust géén "Speler": die staan er al in.
    const opstel = uit('<select id="dm-setup-type"', '</select>');
    assert.deepEqual(snel, ['ally', 'monster', 'player', 'summon'], 'de snelle knop');
    for (const t of ['summon', 'ally', 'monster']) {
      assert.ok(opstel.includes(t), `${t} ontbreekt in het opstelscherm`);
    }
  });
});
