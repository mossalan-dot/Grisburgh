// De schetsen van class features: elke class gedekt, en alles op het papier.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export \{.*$/gm, '').replace(/^export /gm, '');
const c = { window: { icon: () => '' }, document: { addEventListener() {} } };
// Elk bestand als eigen blok, in de volgorde waarin ze elkaar nodig hebben.
const LAAG = ['waterverf.js', 'schets.js', 'schetspapier.js', 'schetsen-vecht.js', 'schetsen-magie.js', 'schetstoneel.js', 'schetsen-sub.js', 'schetsen.js'];
vm.runInNewContext(`let kastKlank; ${LAAG.map(f => `{ ${kaal(f)}`).join('\n')}\nthis.X = { vind, knopHtml, tegelHtml, SCHETS, SUB, STOF, DINGEN, WEZEN, EXTRA, DECOR, PLEK, VERF, HOED, decorVan, papier, HERHAAL }; ${'}'.repeat(LAAG.length)}`, c);
const { vind, knopHtml, SCHETS, SUB, STOF, DINGEN, WEZEN, EXTRA, DECOR, PLEK, VERF, HOED, decorVan, papier, HERHAAL } = c.X;
const seed = JSON.parse(lees('bronnen', 'class-progression.json')).classes;
const EIGEN = /^(Ability Score|Epic Boon)|Subclass|inspiratie$|groeien$/i;   // kiezen we elders, of een Nederlandse tussenregel

describe('De schetsen', () => {
  it('dekken elke class feature van elke class', () => {
    const mis = []; let n = 0;
    for (const [k, v] of Object.entries(seed)) for (const l of Object.values(v.levels || {})) for (const f of l) if (!EIGEN.test(f.name)) { n++; if (!vind(f.name, k)) mis.push(`${k} ${f.name}`); }
    assert.ok(n > 150, String(n)); assert.deepStrictEqual(mis.filter(x => x !== 'Paladin Oath-capstone'), []);
  });
  it('dekken elke feature van elke subclass', () => {
    const mis = []; let n = 0;
    for (const [k, v] of Object.entries(seed)) for (const [s, w] of Object.entries(v.subclasses || {})) for (const l of Object.values(w.levels || {})) for (const f of l) { n++; if (!vind(f.name, s, k)) mis.push(`${s} ${f.name}`); }
    assert.ok(n > 650, String(n)); assert.deepStrictEqual(mis, []);
  });
  it('horen allemaal bij een feature die bestaat', () => {
    const plat = (x) => x.toLowerCase().replace(/['’]/g, ''), heeft = new Set(Object.values(seed).flatMap(v => Object.entries(v.subclasses || {}).flatMap(([s, w]) => Object.values(w.levels || {}).flat().map(f => plat(`${f.name.replace(/^Channel Divinity: /, '')}#${s}`)))));
    assert.deepStrictEqual(Object.keys(SUB).filter(k => !heeft.has(plat(k))), []);
  });
  it('gebruiken alleen dingen, wezens en stoffen die er zijn', () => {
    const bron = lees('public', 'js', 'schetsen-sub.js'), alle = (re) => [...bron.matchAll(re)].map(m => m[1]), weg = (l, bak) => [...new Set(l)].filter(x => !(x in bak) && x[0] !== '=');
    assert.deepStrictEqual(weg(alle(/ ding: '([^']+)'/g), DINGEN), []); assert.deepStrictEqual(weg(alle(/dingen: \[([^\]]*)\]/g).flatMap(x => x.match(/\w+/g)), DINGEN), []); assert.deepStrictEqual(weg(alle(/wild: \[([^\]]*)\]/g).flatMap(x => x.match(/\w+/g)), DINGEN), []);
    assert.deepStrictEqual(weg(alle(/ soort: '([^']+)'/g).filter(x => x !== 'blauw'), STOF), []); assert.deepStrictEqual(weg(alle(/ terug: '([a-z]+)'/g), STOF), []); assert.deepStrictEqual(weg(alle(/ dier: '([^']+)'/g), WEZEN), []);
    assert.deepStrictEqual(weg(alle(/roep\([^\n]*?\{ wat: '([^']+)'/g), WEZEN), []); assert.deepStrictEqual(weg(alle(/extra: \[([^\]]*)\]/g).flatMap(x => x.match(/\w+/g) || []), EXTRA), []); assert.deepStrictEqual(weg(alle(/extra: '([^']+)'/g), EXTRA), []);
    assert.deepStrictEqual(weg(alle(/kies\([^\n]*?, '(\w+)', '\w+', '/g).concat(alle(/kies\([^\n]*?, '\w+', '(\w+)', '/g)), DINGEN).filter(x => !/^[A-Z]/.test(x)), []);
  });
  it('geven elke subclass zijn eigen plek en kleuren', () => {
    for (const [k, v] of Object.entries(seed)) {
      const zag = new Map(), kaalDecor = JSON.stringify(decorVan(k)); assert.ok(HOED[k], k);
      for (const s of Object.keys(v.subclasses || {})) { const d = decorVan(s, k), z = JSON.stringify(d); assert.strictEqual(d.klas, k); assert.notStrictEqual(z, kaalDecor, `${s} heeft geen eigen plek`); assert.ok(!zag.has(z), `${s} is gelijk aan ${zag.get(z)}`); zag.set(z, s); }
    }
    for (const l of Object.values(DECOR)) for (const [s, r] of Object.entries(l)) { const [plek, ...k] = r.split(' '); assert.ok(PLEK[plek], `${s} ${plek}`); assert.strictEqual(k.length, 4, s); for (const x of k) assert.ok(VERF[x], `${s} ${x}`); }
    assert.strictEqual(decorVan('Zelfverzonnen').plek, 'heuvels');
  });
  it('kleuren het poppetje in, en geven alleen de held een hoed', () => {
    const p = papier(HERHAAL, { held: 'rood', hoed: 'Wizard' }), z = p.streken.length; p.pop({ x: 60 }); const metHoed = p.streken.length - z; p.pop({ x: 200, kijk: -1 }); const zonder = p.streken.length - z - metHoed;
    assert.ok(metHoed > zonder, `${metHoed} ${zonder}`); assert.ok(p.verf.some(x => x.kleur === 'rood')); assert.ok(p.verf.some(x => x.kleur === 'karmijn'));
    for (const [k, s] of Object.entries(SCHETS)) { const q = papier(s.eind * .7, {}); s.teken(q, s.van[0]); for (const x of q.verf) { assert.ok(VERF[x.kleur] || /^#/.test(x.kleur), `${k} ${x.kleur}`); assert.ok(x.p.every(([a, b]) => Number.isFinite(a) && Number.isFinite(b)), k); } }
  });
  it('zetten de uitleg op een eigen regel, waar niets doorheen loopt', () => {
    for (const [k, s] of Object.entries(SCHETS)) for (let t = HERHAAL; t <= s.eind; t += .3) {
      const p = papier(t); s.teken(p, s.van[0]); const onder = p.teksten.filter(q => q.y === 163);
      assert.ok(onder.length <= 1, `${k}: twee zinnen op één regel`); if (onder[0]) assert.ok(onder[0].x === 160 && onder[0].tekst.length * 9.4 * onder[0].maat <= 307 && onder[0].maat > .7, `${k} ${onder[0].tekst}`);
      for (const x of p.streken) if (onder[0] && x.soort !== 'dun') assert.ok(x.p.every(([a, b]) => b < 151 || a < 0 || a > 320), `${k} ${t.toFixed(1)} ${x.soort} loopt door de uitleg`);
      // Tekst in de plaat staat ook nooit over andere tekst heen.
      p.teksten.forEach((q, i) => p.teksten.slice(i + 1).forEach(r => assert.ok(Math.abs(q.y - r.y) > 11 || Math.abs(q.x - r.x) > (q.tekst.length * q.maat + r.tekst.length * r.maat) * 4.4, `${k}: "${q.tekst}" en "${r.tekst}"`)));
    }
  });
  it('schrijven een skill nooit door zijn vinkjes heen', () => {
    for (const [k, wie] of [['Expertise', 'Bard'], ['Expertise', 'Rogue'], ['Scholar', 'Wizard'], ['Deft Explorer', 'Ranger']]) {
      const p = papier(SCHETS[k].eind); SCHETS[k].teken(p, wie); const vink = Math.min(...p.streken.filter(x => x.soort === 'blauw').flatMap(x => x.p.map(q => q[0]))), rijen = p.teksten.filter(q => q.y < 150);
      assert.ok(rijen.length >= 2 && Number.isFinite(vink), k); for (const q of rijen) assert.ok(q.x + q.tekst.length * 4.7 * q.maat < vink, `${wie} ${q.tekst}`);
    }
  });
  it('schrijven woorden voluit, en maken ze liever kleiner dan korter', () => {
    const kort = /\b(Cha|Int|Wis|Con|Dex|Str|Adv|Disadv|Resist|Conc|Bludg|Pierc|Slash|Perform|Sleight|Temp|THP|lvl|ft)\b(?! of)/;
    for (const [k, s] of Object.entries(SCHETS)) for (const wie of s.van) for (let t = 1; t <= s.eind + .2; t += .4) { const p = papier(Math.min(t, s.eind)); s.teken(p, wie); for (const q of p.teksten) if (!q.bezig) { assert.doesNotMatch(q.tekst, kort, `${k} "${q.tekst}"`); assert.ok(q.maat > .55, `${k} "${q.tekst}" ${q.maat}`); } }
    const p = papier(9); SCHETS['Tools of the Trade#Alchemist'].teken(p); assert.ok(p.teksten.some(q => q.tekst === 'Herbalism Kit')); assert.ok(p.teksten.find(q => q.tekst === 'Alchemist’s Supplies').maat < .8);
    const speel = lees('public', 'js', 'schets.js').split('export function speelVel')[1]; assert.match(speel, /el\.style\.fontSize = \(x\.maat \|\| 1\) < 1/);
  });
  it('laten wie vlucht ook echt het beeld uit rennen', () => {
    for (const k of ['Channel Divinity', 'Abjure Foes', 'Words of Terror#College of Whispers', 'Form of Dread#The Undead', 'Aspect of the Wyrm#Way of the Ascendant Dragon']) {
      const vijand = (t) => { const p = papier(t, { held: 'goud' }); SCHETS[k].teken(p, SCHETS[k].van[0]); return p.verf.filter(x => x.kleur === 'karmijn' && !x.zacht).flatMap(x => x.p.map(q => q[0])); };
      assert.ok(vijand(1.5).some(x => x < 320), `${k}: eerst staat hij er`); assert.ok(vijand(SCHETS[k].eind).every(x => x > 325), `${k}: aan het eind is hij weg`);
    }
  });
  it('staan op een eigen blad van een tegel in het Heldenboek', () => {
    const rv = lees('public', 'js', 'render-vaardigheden.js'), bladen = rv.slice(rv.indexOf('function _kaartBladen(it)'), rv.indexOf('let _talen'));
    assert.match(bladen, /tegelHtml\(it\.naam, it\.sub, it\.bron\)/); assert.ok(bladen.indexOf("soort: 'schets'") < bladen.indexOf("soort: 'beschrijving', label: 'Beschrijving'"));
    assert.match(rv.slice(rv.indexOf('  async naar(key, i)'), rv.indexOf('  tegelDicht()')), /schetsen\?\.start\(blad\)/); assert.match(rv, /schetsen\?\.start\(grid\.querySelector\('\.tegel--open'\)\)/);
    // Een tik op de schets speelt hem opnieuw en bladert niet verder.
    const html = c.X.tegelHtml('Expertise', '', 'Bard'); assert.match(html, /stopPropagation\(\); window\.schetsen\.nogEens\(this\)/); assert.strictEqual(c.X.tegelHtml('Bestaat Niet', '', 'Bard'), '');
  });
  it('laten vriend en vijand niet door elkaar lopen', () => {
    for (const l of Object.values(DECOR)) for (const [s, r] of Object.entries(l)) assert.notStrictEqual(r.split(' ')[4], 'karmijn', `${s} draagt de kleur van de vijand`);
    const wie = (k, t = 1.5) => { const p = papier(t, { held: 'goud' }); SCHETS[k].teken(p, SCHETS[k].van[0]); return ['goud', 'karmijn', 'mos'].map(z => p.verf.filter(x => x.kleur === z && !x.zacht).length); };
    for (const k of ['Channel Divinity', 'Abjure Foes', 'Devious Strikes', 'Uncanny Dodge', 'Relentless Rage', 'Elusive', 'Unarmored Defense', 'Relentless Hunter', 'Brand of Tethering']) { const [held, vijand, vriend] = wie(k); assert.ok(held && vijand && !vriend, `${k} ${held} ${vijand} ${vriend}`); }
    const [h, v, m] = wie('Aura of Courage'); assert.ok(h && !v && m, `${h} ${v} ${m}`); assert.ok(wie('Sneak Attack').every(Boolean));
  });
  it('kiezen op naam én class, want een ander kan dezelfde naam gebruiken', () => {
    assert.strictEqual(vind('Evasion', 'Rogue'), 'Evasion'); assert.strictEqual(vind('Evasion', 'Zelfverzonnen'), ''); assert.strictEqual(vind('Rage'), '');
    assert.strictEqual(vind('Channel Divinity', 'Cleric'), 'Channel Divinity'); assert.strictEqual(vind('Channel Divinity', 'Paladin'), 'Channel Divinity#Paladin');
    assert.strictEqual(vind("Paladin's Smite", 'Paladin'), 'Paladin’s Smite'); assert.strictEqual(vind('Indomitable (2x)', 'Fighter'), 'Indomitable');
    assert.strictEqual(vind('Frenzy', 'Berserker'), 'Frenzy'); assert.strictEqual(vind('Twilight Domain Spells', 'Twilight Domain', 'Cleric'), 'Subclass Spells');
    assert.strictEqual(vind('Channel Divinity: Path to the Grave', 'Grave Domain', 'Cleric'), 'Path to the Grave#Grave Domain'); assert.strictEqual(vind('Spellcasting', 'Eldritch Knight', 'Fighter'), 'Spellcasting#Eldritch Knight');
    assert.strictEqual(knopHtml('Bestaat niet', 'Rogue'), ''); assert.ok(knopHtml('Expertise', 'Bard').includes('data-wie="Bard"'));
  });
  it('blijven op het papier, op elk moment', () => {
    for (const [k, s] of Object.entries(SCHETS)) for (const wie of s.van.slice(0, 2)) for (let t = 0; t <= s.eind + .01; t += .13) {
      const p = papier(t); s.teken(p, wie);
      for (const x of p.streken) { assert.ok(x.p.length > 1, `${k} ${t} lege streek`); const klaar = t >= x.van + x.duur; for (const [a, b] of x.p) { assert.ok(Number.isFinite(a) && Number.isFinite(b), `${k} ${t.toFixed(2)} ${x.soort}`); if (klaar && x.soort === 'inkt') assert.ok(a > -110 && a < 420 && b > -90 && b < 180, `${k} ${t.toFixed(2)} ${a} ${b}`); } }
      assert.ok(p.teksten.length <= 7, `${k} ${p.teksten.length} teksten`);
      for (const q of p.teksten) assert.ok(q.y > 12 && (q.y < 150 || q.y === 163) && q.x - q.tekst.length * 4.7 * q.maat > -3 && q.x + q.tekst.length * 4.7 * q.maat < (q.y < 36 ? 290 : 323), `${k} "${q.tekst}" ${q.x}`);
    }
  });
  it('hebben hun opzet klaar als je hem nog eens speelt', () => {
    for (const [k, s] of Object.entries(SCHETS)) { const p = papier(HERHAAL); s.teken(p, s.van[0]); for (const x of p.streken) assert.ok(x.van + x.duur <= HERHAAL + .001, `${k}: ${x.soort} is op ${HERHAAL} nog bezig (${x.van}+${x.duur})`); }
  });
  it('eindigen met uitleg, en klinken met bestaande klanken', () => {
    const recepten = new Set([...lees('public', 'js', 'kast-klank.js').matchAll(/^ {2}(\w+): \(c, u/gm)].map(m => m[1]));
    for (const [k, s] of Object.entries(SCHETS)) {
      const p = papier(s.eind); s.teken(p, s.van[0]); assert.ok(p.teksten.some(t => t.tekst.length > 4), k); assert.ok(p.teksten.every(t => !t.bezig), `${k} is nog aan het schrijven`);
      for (const [t, soort] of s.klank) { assert.ok(recepten.has(soort), `${k} ${soort}`); assert.ok(t >= HERHAAL && t < s.eind, `${k} ${t}`); }
    }
  });
  it('hangen in de medaillekast, het Heldenboek en de tijdlijn', () => {
    const stuk = (f, van, tot) => { const s = lees('public', 'js', f), a = s.indexOf(van); assert.ok(a >= 0, van); return s.slice(a, s.indexOf(tot, a)); };
    assert.match(stuk('medaillekast.js', "if (_op[0] === 'o')", 'const w = wapen'), /featSchets\(o\.naam, o\.van, o\.klasse\)/);
    const p = stuk('render-progressie.js', '  openFeature(fi) {', '  async toggleFav'); assert.match(p, /bladHtml\(f\.ruweNaam \|\| f\.name, f\.subName, f\.clsName\)/); assert.match(p, /schetsen\?\.start\(/);
    const v = stuk('render-vaardigheden.js', 'function _open(key, vanWaar', 'async function _bewaarBeeld'); assert.match(v, /bladHtml\(it\.naam, it\.sub, it\.bron\)/); assert.match(v, /schetsen\?\.start\(el\)/);
  });
});
