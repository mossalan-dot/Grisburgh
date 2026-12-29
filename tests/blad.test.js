// Het spelersblad: spelen is lezen en gooien, invullen gebeurt in Beheer. Hier staat wat
// er in welke stand hoort te staan, en dat er bij de verbouwing niets is weggevallen.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const c = { window: {}, globalThis: {}, console };
vm.runInNewContext(`${kaal('dobbel-subklassen.js')}
const W = (() => { ${kaal('subklasse.js')}\nreturn { stijl, meng, patroonPad }; })();
this.SUB = SUB; this.B = (() => { const { stijl, meng, patroonPad } = W; ${kaal('blad.js')}\nreturn { meng, plus, beheert, zetBeheer, helder, kopStijl, kopDoek, initWorp, waarden, leven, abilities, skills, naslag, miniHtml, hitDice }; })();`, c);
const { B, SUB } = c;
const app = lees('public', 'js', 'app.js'), tel = (s, re) => (s.match(re) || []).length;
const stuk = (van, tot) => { const i = app.indexOf(van), j = app.indexOf(tot, i); assert.ok(i > 0 && j > i, van); return app.slice(i, j); };

const AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const blad = (o = {}) => ({ hp: 44, max: 52, pct: 85, hpCls: 'hp-healthy', temp: 0, beeld: '/x', ac: '16', initiative: '+4', speed: '30 ft', extraSpeeds: [{ label: 'Fly', value: '60 ft' }], profBonus: '4', passief: 20,
  hitDice: '<i>dobbels</i>', abilities: AB.map((ab, i) => ({ ab, label: ab.toUpperCase(), kleur: '#4a8a5a', score: 10 + i * 2, mod: i - 1, prof: ab === 'dex', save: ab === 'dex' ? 4 : i - 1 })),
  skills: [{ key: 'stealth', label: 'Stealth', ab: 'dex', kleur: '#4a8a5a', prof: 'expert', adj: 0, bonus: 12 }, { key: 'arcana', label: 'Arcana', ab: 'int', kleur: '#4a6f9a', prof: null, adj: -1, bonus: -1 }],
  naslag: [{ label: 'Languages', waarde: "Thieves' Cant <b>", veldHtml: '<input data-v="l">' }, { label: 'Senses', waarde: ' ', veldHtml: '<input data-v="s">' }], ...o });
const alles = (b) => B.leven(b) + B.abilities(b) + B.skills(b) + B.naslag(b);

describe('Het spelersblad', () => {
  beforeEach(() => B.zetBeheer(false));

  it('de speelstand heeft geen invulvelden, op je HP na', () => {
    const h = alles(blad());
    assert.deepStrictEqual([...h.matchAll(/<input id="([\w-]+)"/g)].map(m => m[1]), ['dash-hp-current', 'dash-hp-max', 'dash-hp-temp']);
    assert.strictEqual(tel(h, /<input/g), 3);
    assert.match(h, /id="dash-hp-max"[^>]*readonly/, 'je maximum zet je in Beheer');
    assert.doesNotMatch(h, /_cycleSkillProf|_toggleSaveProf|_adjSkill|_saveProfileField/, 'een tik naast een skill mag je blad niet veranderen');
  });

  it('zonder maximum HP kun je dat ook in de speelstand invullen', () => assert.doesNotMatch(B.leven(blad({ max: null })), /readonly/));

  it('alles wat je kunt gooien, gooit wat er staat', () => {
    const w = [...alles(blad()).matchAll(/data-sv-gooi="([^"]+)"/g)].map(m => m[1]);
    assert.strictEqual(w.length, 1 + 6 * 2 + 2);
    for (const x of ['1d20+4 Initiative', '1d20-1 STR check', '1d20+0 DEX check', '1d20+4 DEX save', '1d20+12 Stealth', '1d20-1 Arcana']) assert.ok(w.includes(x), x);
  });

  it('elke Hit Die heeft zijn eigen vorm, en je ziet en hoort wat er over is', () => {
    const om = s => B.hitDice(s, 1, 1).match(/hd-om" d="([^"]+)"/)[1];
    assert.strictEqual(new Set([6, 8, 10, 12].map(om)).size, 4);
    const h = B.hitDice(10, 9, 7);
    assert.strictEqual(tel(h, /is-vrij/g), 7); assert.strictEqual(tel(h, /is-op/g), 2); assert.match(h, /aria-label="7 van 9 d10 over"/);
    assert.strictEqual(tel(app, /blad\.hitDice\(s, totaal, vrij\)/g), 3, 'je blad, het rustpaneel en het rustpaneel na een worp');
  });

  it('de drie bladen noemen het blok hetzelfde', () => {
    const kop = 'Proficiencies, Senses &amp; Languages';
    assert.ok(B.naslag(blad()).includes(kop)); assert.ok(lees('public', 'js', 'render-campagne.js').includes(kop)); assert.ok(lees('lib', 'character-sheet.js').includes(kop));
  });

  it('Proficiencies staan in beide standen onderaan, onder je abilities en skills', () => {
    const i = app.indexOf('${blad.abilities(_bladData)}'), blok = app.slice(i, app.indexOf('TAB: Facties', i));
    assert.ok(i > 0); assert.match(blok, /blad\.skills\(_bladData\)\}\s*\$\{blad\.naslag\(_bladData\)\}/);
    assert.strictEqual(tel(app, /blad\.naslag\(/g), 1, 'het blok staat er twee keer');
  });

  it('Beheer geeft het blad een andere tint, en alleen waar er iets te bewerken is', () => {
    const f = ((s) => s.slice(s.indexOf('function knoppen(tab)'), s.indexOf('function beheer(aan)')))(lees('public', 'js', 'blad.js'));
    assert.match(f, /classList\.toggle\('is-beheer', _beheer && MET_BEHEER\.includes\(tab\)\)/);
    assert.match(lees('public', 'css', 'theme.css'), /\.player-dashboard\.is-beheer \.player-dash-section \{ background:/);
  });

  it('een initiative die geen getal is, is geen knop', () => {
    assert.deepStrictEqual(['+4', '4', ' - 1', '−2', 'ADV', '', null, '1d4'].map(B.initWorp), ['+4', '+4', '-1', '-2', null, null, null, null]);
    assert.doesNotMatch(B.waarden(blad({ initiative: 'ADV' })), /data-sv-gooi/);
  });

  it('proficiency en Expertise zie je, en je hoort ze ook', () => {
    const h = B.skills(blad());
    assert.match(h, /sv-skill is-prof"[^>]*data-sv-gooi="1d20\+12 Stealth" aria-label="Gooi Stealth \(DEX, expertise\)"/);
    assert.match(h, /is-expert/); assert.match(h, /aria-label="Gooi Arcana \(INT, geen proficiency\)"/);
  });

  it('Beheer heeft elk veld dat er altijd al was', () => {
    B.zetBeheer(true); const h = alles(blad());
    for (const v of ['ac', 'initiative', 'speed', 'profBonus']) assert.match(h, new RegExp(`_saveProfileField\\('${v}'`), v);
    for (const f of ['_acUitHarnas', '_addExtraSpeed', '_removeExtraSpeed', '_saveExtraSpeedFull', '_dashHpSave', '_dashTempHpSave']) assert.ok(h.includes(f), f);
    assert.strictEqual(tel(h, /_saveAbilityScore/g), 6); assert.strictEqual(tel(h, /_toggleSaveProf/g), 6);
    assert.strictEqual(tel(h, /_cycleSkillProf/g), 2); assert.strictEqual(tel(h, /_adjSkill/g), 4);
    assert.match(h, /data-v="l"/); assert.match(h, /data-v="s"/, 'ook wat leeg is'); assert.doesNotMatch(h, /data-sv-gooi|readonly/);
  });

  it('naslag die leeg is, staat er niet', () => {
    const h = B.naslag(blad()); assert.match(h, /Languages/); assert.doesNotMatch(h, /Senses<\/dt>|Senses<\/dt/);
    assert.match(h, /Thieves&#39; Cant &lt;b&gt;/); assert.strictEqual(B.naslag(blad({ naslag: [] })), '');
  });

  it('elke subclass heeft een kop waarop je de naam kunt lezen', () => {
    const contrast = (a, b) => { const [x, y] = [B.helder(a), B.helder(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
    const steen = lees('public', 'js', 'dobbel3d.js');   // een paar patronen tekent de dobbelsteen zelf
    let n = 0; for (const k in SUB) for (const s of Object.keys(SUB[k])) {
      const q = B.kopStijl(k, s.split('|')[0]); n++;
      // Achter je naam is het doek een tikje lichter dan `vel` (zie .sv-kop): reken met die kant.
      assert.ok(contrast('#fff4da', B.meng(q.vel, '#ffffff', .12)) >= 5.5, `${k} ${s}: ${q.vel}`); assert.ok(contrast(q.lijn, q.vel) >= 2.5, `lijn ${k} ${s}`);
      assert.ok(B.kopDoek(q).includes('<path') || new RegExp(`^  ${q.patroon}: +\\{`, 'm').test(steen), `patroon ${q.patroon} ${k} ${s}`);
    }
    assert.ok(n > 100); assert.match(B.kopStijl('Zelfbedacht', '').vel, /^#[0-9a-f]{6}$/);
  });
});

describe('Het spelersblad in de app', () => {
  const paneel = stuk('<div id="pst-personage"', '<!-- ═══ TAB: Facties');

  it('er is bij de verbouwing niets van het tabblad gevallen', () => {
    for (const id of ['levelup-balk', 'gedaante-blok', 'rage-blok', 'kracht-blok', 'dagkeuze-blok', 'summon-blok']) assert.strictEqual(tel(paneel, new RegExp(`id="${id}"`, 'g')), 1, id);
    for (const x of ['blad.leven(', 'blad.abilities(', 'blad.skills(', 'window._condInfo(', 'playerBuffs.map(', 'window._dashEmote(', '_profielVeldenHtml()', 'window._beurt.wapenLijst(weapons)', '_weaponPropsPickerHtml(w, i)', 'window._wapenUitSpullen()', 'window._addWeapon()', 'window._deleteWeapon(']) assert.ok(paneel.includes(x), x);
    assert.strictEqual(tel(paneel, /blad\.naslag\(/g), 1, 'onderaan, in beide standen');
    const data = stuk('const _bladData = {', 'const _beheer =');
    for (const x of ['armorProfs', 'weaponProfs', 'toolProfs', 'languages', 'senses', 'resistances', 'condImmunities', 'window._dashExhaustion(', "_beurt?.open()", '_hitDiceDotsHtml(', 'inspiratie: !!inspired']) assert.ok(data.includes(x), x);
  });

  it('wie je bent staat er in Beheer, en zolang er iets open staat', () => assert.match(paneel, /_beheer \|\| _wieLeeg\(\) \|\| _variantOpen \?/));

  it('de kleine kop hangt erin en telt mee met snelle klikken', () => {
    const t = stuk('el.innerHTML = `\n    <div class="player-dashboard', '<div class="player-subtabs">'); assert.match(t, /blad\.miniHtml\(_bladData\)/);
    assert.match(stuk('async function _hpVerzet(', 'async function renderMijnKarakter('), /data-spiegel="\$\{veldId\}"[\s\S]*textContent = naar/);
    assert.match(B.miniHtml(blad()), /data-spiegel="dash-hp-current">44</);
  });

  it('één boekje per tabblad, met een hoofdstuk per blok', () => {
    assert.doesNotMatch(paneel, /_helpBtn/);
    for (const f of ['rage.js', 'dagkeuze.js', 'summons.js']) assert.doesNotMatch(lees('public', 'js', f), /_helpBtn/, f);
    const h = stuk('const HELP_HOOFDSTUKKEN = {', '};'), rij = [...h.matchAll(/\['([a-z_]+)'/g)].map(m => m[1]);
    assert.ok(rij.length >= 15); for (const k of rij) assert.match(app, new RegExp(`^  ${k}: \\(\\) => \\(\\{`, 'm'), `geen boekje ${k}`);
    for (const k of [...app.matchAll(/^  (personage_[a-z]+): \(\)/gm)].map(m => m[1])) assert.ok(rij.includes(k), `${k} is nergens meer te openen`);
  });

  it('latere levels zitten achter "Wat komt er nog", en een keuze daar klapt open', () => {
    const p = lees('public', 'js', 'render-progressie.js'), t = p.slice(p.indexOf('function _classTimeline('), p.indexOf('function _speciesBlock('));
    assert.match(t, /\(!unlocked \? later : f\._kind === 'sub' \? sub : klas\)\.push\(fi\)/); assert.match(t, /<details class="prog-later"/);
    assert.match(stuk('window._luNaarProgressie =', '// Naar de bibliotheek'), /closest\('details'\)\?\.setAttribute\('open'/);
  });
});
