// De schetsen van class features: elke class gedekt, en alles op het papier.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export \{.*$/gm, '').replace(/^export /gm, '');
const c = { window: { icon: () => '' }, document: { addEventListener() {} } };
// Elk bestand als eigen blok, in de volgorde waarin ze elkaar nodig hebben.
const LAAG = ['schetsteksten.js', 'schetsleven.js', 'waterverf.js', 'schets.js', 'schetsvolk.js', 'schetsvijand.js', 'schetspapier.js', 'schetsen-vecht.js', 'schetsen-magie.js', 'schetstoneel.js', 'schetsen-sub.js', 'schetsen-species.js', 'schetsen-feats.js', 'schetsen-spells.js', 'schetsen.js'];
vm.runInNewContext(`let kastKlank; ${LAAG.map(f => `{ ${kaal(f)}`).join('\n')}\nthis.X = { VIJAND, WAAR, tegenVan, camera, doorCam, doorschiet, knippert, naijl, bel, belSoort, BEL, LUCHT, WEER, FEAT, SPELL, KEUZE, KLEED, uitSpell, decorBij, spellHtml, vind, knopHtml, tegelHtml, SCHETS, SUB, SPECIES, VOLK, volkVan, STOF, DINGEN, WEZEN, EXTRA, DECOR, PLEK, VERF, HOED, decorVan, papier, HERHAAL }; ${'}'.repeat(LAAG.length)}`, c);
const { FEAT, SPELL, KLEED, uitSpell, decorBij, spellHtml, vind, knopHtml, SCHETS, SUB, SPECIES, VOLK, volkVan, STOF, DINGEN, WEZEN, EXTRA, DECOR, PLEK, VERF, HOED, decorVan, papier, HERHAAL, camera, doorCam, doorschiet, knippert, naijl, bel, belSoort, BEL, LUCHT, WEER } = c.X;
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
  const volken = JSON.parse(lees('bronnen', 'class-progression.json')).species, elders = JSON.parse(lees('bronnen', 'features-elders.json'));
  // [naam, variant, species], uit de seed én uit de lijst van wat we alleen bij naam kennen.
  const traits = [...Object.entries(volken).flatMap(([s, v]) => [...Object.values(v.levels || {}).flat().map(f => [f.name, '', s]), ...Object.entries(v.varianten || {}).flatMap(([n, w]) => Object.values(w.levels || {}).flat().map(f => [f.name, n, s]))]),
    ...Object.entries(elders.species).flatMap(([s, l]) => l.map(f => [f.naam || f, '', s])), ...Object.entries(elders.varianten).flatMap(([k, l]) => l.map(f => [f.naam || f, k.split('|')[1], k.split('|')[0]]))];
  // De seed heeft de Legacy alleen per variant; een campagne kan hem ook bij de Tiefling zelf hebben staan.
  it('dekken elke trait van elke species en elke variant', () => {
    assert.ok(traits.length > 500, String(traits.length)); assert.deepStrictEqual([...new Set(traits.filter(([n, v, s]) => !vind(n, v, s)).map(x => x.join(' | ')))], []);
    const eigen = new Set(traits.map(([n, v, s]) => vind(n, v, s))); assert.deepStrictEqual(Object.keys(SPECIES).filter(k => !eigen.has(k)), ['Fiendish Legacy#Tiefling'], 'een schets waar geen trait bij hoort');
  });
  it('geven een variant zijn eigen schets, en niet die van een ander', () => {
    assert.strictEqual(vind('Elven Lineage', 'Drow', 'Elf'), 'Elven Lineage#Drow'); assert.strictEqual(vind('Elven Lineage', '', 'Elf'), 'Elven Lineage#Elf');
    assert.strictEqual(vind('Gnomish Lineage', '', 'Gnome'), 'Gnomish Lineage#Gnome'); assert.strictEqual(vind('Fey Gift', '', 'Hobgoblin'), 'Fey Gift#Hobgoblin'); assert.strictEqual(vind('Darkvision', '', 'Zelfverzonnen volk'), '');
  });
  it('laten elke species er anders uitzien, op zijn eigen plek', () => {
    const beeld = (s, tak = '') => { const p = papier(HERHAAL, { held: 'ultra', hoed: s, tak }); p.pop({ x: 100 }); return JSON.stringify([p.streken, p.verf]); }, zag = new Map(), plek = new Map();
    for (const s of Object.keys(volken)) { assert.ok(VOLK[s], s); const b = beeld(s), d = JSON.stringify(decorVan('', s)); assert.ok(!zag.has(b), `${s} is ${zag.get(b)}`); assert.ok(!plek.has(d), s); zag.set(b, s); plek.set(d, s); assert.strictEqual(decorVan('', s).klas, s);
      const varianten = new Set([...Object.keys(volken[s].varianten || {}), ...Object.keys(elders.varianten).filter(k => k.startsWith(`${s}|`)).map(k => k.split('|')[1])]), vz = new Set();
      for (const v of varianten) { const x = decorVan(v, s); assert.ok(x.tak, `${s} ${v} heeft geen eigen plek`); const z = JSON.stringify(x); assert.ok(!vz.has(z), `${s} ${v}`); vz.add(z); } }
    const hoog = (s) => { const p = papier(HERHAAL, { held: 'ultra', hoed: s, tak: '' }); return 150 - p.pop({ x: 100 }).kop[1]; }; assert.ok(hoog('Gnome') < hoog('Human') - 10 && hoog('Human') < hoog('Goliath') - 3, 'een Gnome is klein, een Goliath groot');
    assert.notStrictEqual(beeld('Dragonborn', 'Red'), beeld('Dragonborn', 'Blue')); assert.strictEqual(volkVan('Wizard'), undefined);
    for (const v of Object.values(VOLK)) for (const k of [v.huid, ...Object.values(v.tak || {})]) if (k) assert.ok(VERF[k] || /^#[0-9a-f]{6}$/.test(k), k);
    // Alleen de held: een vijand of vriend blijft een gewoon mens.
    const los = (o) => { const p = papier(HERHAAL, o); p.pop({ x: 60 }); const n = p.streken.length; p.pop({ x: 200, kijk: -1 }); return p.streken.length - n; }; assert.strictEqual(los({ hoed: 'Tabaxi' }), los({}));
  });
  it('zetten een oog boven de oren en hoeden, en niet erdoorheen', () => {
    const top = (s) => { const p = papier(HERHAAL, { held: 'ultra', hoed: s, tak: '' }); return p.pop({ x: 100 }).top; }; assert.ok(top('Harengon') > 8 && top('Gnome') > 8, `${top('Harengon')} ${top('Gnome')}`); assert.ok(top('Vedalken') < 4);
  });
  it('starten op elke weg waarlangs een kaartje opengaat, en kennen in Progressie de variant', () => {
    const v = lees('public', 'js', 'render-vaardigheden.js'), raster = v.slice(v.indexOf('function _hertekenRaster('), v.indexOf('function _paint()')); assert.match(raster, /schetsen\?\.start\(el\)/);
    const g = lees('public', 'js', 'render-progressie.js'), blok = g.slice(g.indexOf('function _speciesBlock('), g.indexOf('<div class="prog-species">')); assert.match(blok, /subName: ctx\.originVariant/);
    const a = lees('public', 'js', 'app.js'), ctx = a.slice(a.indexOf('window._lastProgCtx = {')).split('};')[0]; assert.match(ctx, /originVariant:\s+playerProfile\.originVariant/);
  });
  it('blijven op het papier met oren, hoorns en staart eraan', () => {
    for (const [naam, v, s] of traits) { const k = vind(naam, v, s), x = SCHETS[k], d = decorVan(v, s); for (const f of [.42, .55, .7, 1]) { const t = x.eind * f, p = papier(t, { held: d.pak, hoed: d.klas, tak: d.tak }); x.teken(p, s); const onder = p.teksten.some(q => q.y === 163);
      for (const q of p.streken) for (const [a, b] of q.p) { assert.ok(Number.isFinite(a) && Number.isFinite(b), `${s} ${naam}`); if (q.soort === 'inkt' && t >= q.van + q.duur) assert.ok(a > -110 && a < 420 && b > -90 && b < 180, `${s} ${naam} ${a} ${b}`); if (onder && q.soort !== 'dun') assert.ok(b < 151 || a < 0 || a > 320, `${s} ${naam} loopt door de uitleg`); }
      for (const q of p.verf) { assert.ok(VERF[q.kleur] || /^#/.test(q.kleur), `${s} ${naam} ${q.kleur}`); } for (const q of p.teksten) if (!q.bezig) assert.ok(q.maat > .55, `${s} "${q.tekst}"`); } }
  });
  it('dekken ook wat een class te kiezen krijgt, ook bij een class van de campagne zelf', () => {
    const mis = []; let n = 0; for (const [k, v] of Object.entries(seed)) for (const l of Object.values(v.levels || {})) for (const f of l) if (EIGEN.test(f.name)) { n++; if (!vind(f.name, k)) mis.push(`${k} ${f.name}`); }
    assert.ok(n > 80, String(n)); assert.deepStrictEqual(mis, []); assert.ok(vind('Oath-capstone', 'Paladin'));
    for (const naam of ['Ability Score Improvement', 'Epic Boon', 'Subclass']) assert.ok(vind(naam, 'Zelfverzonnen'), naam);
    assert.strictEqual(vind('Martial Archetype: Samurai', 'Fighter'), 'Subclass#Keuze'); assert.strictEqual(vind('Arcane Tradition Spells', 'Zelfverzonnen'), '');
    // Bij een class speelt hij op de plek van die class, bij een feat op zijn eigen.
    const asi = SCHETS[vind('Ability Score Improvement', 'Druid')]; assert.strictEqual(decorBij(asi, ['Druid']).klas, 'Druid'); assert.strictEqual(decorBij(asi, ['Feats']).plek, 'arena');
  });
  it('dekken elke feat, elke Epic Boon en elke spell', () => {
    const feats = JSON.parse(lees('bronnen', 'feats-2024.json')), pak = (f) => { const d = JSON.parse(lees('bronnen', f)); return Array.isArray(d) ? d : Object.values(d).find(Array.isArray); };
    assert.deepStrictEqual(feats.general.map(f => f.name).filter(n => !vind(n, 'Feats')), []); assert.deepStrictEqual(feats.epic.map(f => f.name).filter(n => !vind(n, 'Epic Boons')), []);
    const spells = [...pak('spells-2024.json'), ...pak('extra-spells.json')].map(s => ({ ...s, school: { name: s.school?.name || (typeof s.school === 'string' ? s.school : '') } })).filter(s => s.school.name); assert.ok(spells.length > 500, String(spells.length));
    assert.deepStrictEqual(spells.map(s => s.name).filter(n => !vind(n, 'Spells')), []); assert.deepStrictEqual([...new Set(spells.map(s => s.school.name))].filter(x => !KLEED[x]), []);
  });
  it('geven een feat en een spell een eigen plek, en een spell de kleren van zijn school', () => {
    for (const [k, s] of Object.entries({ ...FEAT, ...SPELL })) { const [plek, ...kl] = s.decor.split(' '); assert.ok(PLEK[plek], `${k} ${plek}`); assert.strictEqual(kl.length, 3, k); for (const x of kl) assert.ok(VERF[x], `${k} ${x}`); }
    for (const x of Object.values(KLEED)) { assert.ok(VERF[x], x); assert.notStrictEqual(x, 'karmijn'); }
    const d = decorBij(SCHETS[vind('Fireball', 'Spells', 'Evocation')], ['Spells', 'Evocation']); assert.deepStrictEqual([d.plek, d.pak, d.klas], ['hel', KLEED.Evocation, 'Wizard']); assert.notStrictEqual(decorBij(SPELL['Fireball#Spells'], ['Spells', 'Illusion']).pak, d.pak);
  });
  it('maken voor een spell van de campagne een schets uit zijn eigen gegevens', () => {
    const soort = (o) => { const s = uitSpell({ name: 'x', desc: [], ...o }), p = papier(s.eind); s.teken(p, 'Spells'); assert.ok(p.teksten.some(q => q.y === 163), JSON.stringify(o)); for (const q of p.teksten) assert.ok(q.maat > .55, q.tekst); return [s.decor.split(' ')[0], p.teksten.find(q => q.y === 163).tekst]; };
    assert.deepStrictEqual(soort({ damage: '3d6 fire', desc: ['Each creature in a 15-foot cone takes 3d6 Fire damage.'] }), ['hel', '3d6 damage']); assert.strictEqual(soort({ desc: ['It regains 2d8 Hit Points.'] })[1], 'Een spell van deze wereld');
    for (const t of ['You teleport 30 feet', 'You summon a spirit', 'It is Charmed', 'It is Frightened', 'It is Restrained', 'You gain a Fly Speed', 'You become Invisible', 'You sense magic', '', '8d6 Necrotic damage in a 20-foot sphere', '2d8 Cold damage along a wall']) soort({ desc: [t], duration: '1 minute' });
    const html = spellHtml({ index: 'eigen-soep', name: 'Soep van Oma', school: { name: 'Conjuration' }, desc: ['Lekker.'] }); assert.match(html, /data-schets="~eigen-soep"/); assert.ok(SCHETS['~eigen-soep']); delete SCHETS['~eigen-soep']; assert.match(spellHtml({ name: 'Fireball', school: { name: 'Evocation' } }, 'tegel'), /sf-tegel.*data-schets="Fireball#Spells" data-wie="Spells" data-van="Spells\|Evocation"/);
    assert.strictEqual(spellHtml(null), '');
  });
  it('staan bij een spell in de bibliotheek en in het venster, en bij de feat die je kiest', () => {
    const v = lees('public', 'js', 'render-spreuken.js'), st = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf(b, i)); };
    assert.match(st(v, 'function _bladen(s)', 'function _bladInhoud'), /spellHtml\(s, 'tegel'\)/); assert.match(st(v, 'function _detailHtml(s)', '// ── Eigen spreuk schrijven'), /spellHtml\(s\)/);
    assert.match(st(v, '  async open(index) {', '  // Naam + school'), /schetsen\?\.start\(ov\)/); assert.match(st(v, '  async naar(index, k)', '  dicht()'), /schetsen\?\.start\(blad\)/);
    const p = st(lees('public', 'js', 'render-progressie.js'), '  async previewFeat(', '  // Feat bevestigd'); assert.match(p, /bladHtml\(featName, isEpicKey\(key\) \? 'Epic Boons' : 'Feats'\)/); assert.match(p, /schetsen\?\.start\(prevEl\)/);
    assert.match(lees('public', 'js', 'omslaan.js').split('function kopie(el)')[1].split('return k;')[0], /drawImage\(verf\[i\]/);
  });
  it('horen allemaal bij een feature die bestaat', () => {
    const plat = (x) => x.toLowerCase().replace(/['’]/g, ''), heeft = new Set(Object.values(seed).flatMap(v => Object.entries(v.subclasses || {}).flatMap(([s, w]) => Object.values(w.levels || {}).flat().map(f => plat(`${f.name.replace(/^Channel Divinity: /, '')}#${s}`)))));
    assert.deepStrictEqual(Object.keys(SUB).filter(k => !heeft.has(plat(k))), []);
  });
  it('gebruiken alleen dingen, wezens en stoffen die er zijn', () => {
    const bron = lees('public', 'js', 'schetsen-sub.js') + lees('public', 'js', 'schetsen-feats.js') + lees('public', 'js', 'schetsen-spells.js').split('// ── Een spell die niet')[0] + lees('public', 'js', 'schetsen-species.js').split('const DEEL = {')[1].replace(/taai\([^\n]*?\)/g, ''), alle = (re) => [...bron.matchAll(re)].map(m => m[1]), weg = (l, bak) => [...new Set(l)].filter(x => !(x in bak) && x[0] !== '=');
    assert.deepStrictEqual(weg(alle(/ ding: '([^']+)'/g), DINGEN), []); assert.deepStrictEqual(weg(alle(/dingen: \[([^\]]*)\]/g).flatMap(x => x.match(/\w+/g)), DINGEN), []); assert.deepStrictEqual(weg(alle(/wild: \[([^\]]*)\]/g).flatMap(x => x.match(/\w+/g)), DINGEN), []);
    assert.deepStrictEqual(weg(alle(/ soort: '([^']+)'/g).filter(x => x !== 'blauw' && !VERF[x]), STOF), []); assert.deepStrictEqual(weg(alle(/ terug: '([a-z]+)'/g), STOF), []); assert.deepStrictEqual(weg(alle(/ dier: '([^']+)'/g), WEZEN), []);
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
  it('laten iedereen ademen en knipperen, ook als hij niets doet', () => {
    const beeld = (leef) => { const p = papier(3, { leef }); p.pop({ x: 100 }); return JSON.stringify(p.streken.map(q => q.p)); };
    assert.notStrictEqual(beeld(3), beeld(3.6)); assert.strictEqual(beeld(3), beeld(3), 'hetzelfde moment is hetzelfde beeld');
    const n = Array.from({ length: 600 }, (_, i) => knippert(i / 60, 1)).filter(Boolean).length; assert.ok(n > 10 && n < 60, String(n));
  });
  it('nemen een aanloop en zwaaien door, maar alleen als het snel gaat', () => {
    const l = Array.from({ length: 101 }, (_, i) => doorschiet(i / 100, .2)); assert.ok(Math.min(...l) < -.02 && Math.max(...l) > 1.02); assert.strictEqual(l[0], 0); assert.ok(Math.abs(l[100] - 1) < 1e-9);
    const traag = Array.from({ length: 101 }, (_, i) => doorschiet(i / 100, 1.2)); assert.ok(Math.min(...traag) >= 0 && Math.max(...traag) <= 1);
    assert.ok(naijl(100, 80, 0) < -8 && Math.abs(naijl(300, 80, 0)) < 2, 'wie zich verplaatst sleept zijn jas niet over het hele blad');
  });
  it('schudden bij een klap, met de grond op zijn plek, en komen weer tot rust', () => {
    const k = [{ x: 180, van: 2, r: 1 }], stil = camera(9, k); assert.strictEqual(JSON.stringify([stil.z, stil.dx, stil.dy]), '[1,0,0]'); assert.ok(camera(1.95, k).z > 1.02); assert.ok(Math.abs(camera(2.01, k).dx) > 1);
    assert.strictEqual(JSON.stringify(camera(3, [])), JSON.stringify({ x: 160, z: 1, dx: 0, dy: 0 })); assert.strictEqual(doorCam([40, 130], { x: 160, z: 1.03, dx: 0, dy: 0 })[1], 130);
    // Een echte klap uit een echte schets komt bij de camera aan.
    const p = papier(3); SCHETS['Extra Attack'].teken(p, 'Fighter'); assert.ok(p.klappen.length >= 2);
  });
  it('hebben op elke plek iets in de lucht, en elk soort bestaat', () => {
    for (const p of Object.keys(PLEK)) assert.ok(LUCHT[p], p); for (const [p, l] of Object.entries(LUCHT)) { assert.ok(PLEK[p], p); for (const w of l.split(' ')) assert.ok(WEER[w], w); }
  });
  it('zetten de uitleg in een bubbel die op het blad past en naar de held wijst', () => {
    assert.strictEqual(belSoort('Raak!'), 'roep'); assert.strictEqual(belSoort('Mis?'), 'denk'); assert.strictEqual(belSoort('Klaar'), 'zeg');
    for (const z of ['Kort', 'Raak!', 'Een hele lange zin met een vraagteken?', 'Een hele lange zin zonder vraagteken']) for (const x of [-40, 60, 160, 290, 400, undefined]) {
      const half = Math.min(142, z.length * 4.7), b = bel(z, half, x), xs = b.om.map(p => p[0]), ys = b.om.map(p => p[1]); assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= 320 && Math.max(...ys) < 177 && Math.min(...ys) > 134, `${z} ${x} ${Math.min(...xs)} ${Math.max(...xs)} ${Math.min(...ys)} ${Math.max(...ys)}`);
      assert.ok(Math.min(...xs) < 160 - half && Math.max(...xs) > 160 + half, `${z}: tekst steekt uit de bubbel`);
      if (b.soort === 'denk') assert.strictEqual(b.los.length, 2); else { const top = b.om[ys.indexOf(Math.min(...ys))]; if (x > 30 && x < 300) assert.ok(Math.abs(top[0] - x) < Math.abs(160 - x) + 1 && (x === 160 || Math.sign(top[0] - 160) === Math.sign(x - 160)), `${z} ${x} ${top}`); }
    }
    const p = papier(SCHETS['Extra Attack'].eind); SCHETS['Extra Attack'].teken(p, 'Fighter'); assert.ok(Number.isFinite(p.wieX)); assert.ok(p.teksten.find(q => q.y === 163).vol);
  });
  it('geven elke plek vijanden, en elke schets altijd dezelfde', () => {
    const { VIJAND, WAAR, tegenVan } = c.X; const gezien = new Set();
    for (const p of Object.keys(PLEK)) assert.ok(WAAR[p], p); for (const [p, l] of Object.entries(WAAR)) { assert.ok(PLEK[p], p); for (const v of l.split(' ')) { gezien.add(v); assert.ok(VIJAND[v], `${p} ${v}`); } }
    for (const v of Object.keys(VIJAND)) assert.ok(gezien.has(v), `${v} komt nergens voor`);
    assert.strictEqual(tegenVan('Sneak Attack', 'daken'), tegenVan('Sneak Attack', 'daken')); assert.strictEqual(tegenVan('Hold Person', 'hel'), 'boef'); assert.strictEqual(tegenVan('Turn Undead', 'fee'), 'skelet'); assert.strictEqual(tegenVan('Animal Friendship', 'zee'), 'beer');
    assert.ok(new Set(Object.keys(SCHETS).map(k => tegenVan(k, 'arena'))).size >= 5);
    assert.match(lees('public', 'js', 'schetsen.js').split('export function speel(')[1], /tegen: tegenVan\(/); assert.match(lees('public', 'js', 'medaillekast.js').split('const _decor')[1].split('\n')[0], /tegen: vijandVan/);
  });
  it('tekenen elke vijand op het papier, staand, vallend en liggend, en alleen bij een vijand', () => {
    const { VIJAND } = c.X;
    for (const v of Object.keys(VIJAND)) for (const rol of [0, 50, 88, -88]) { const p = papier(2, { tegen: v }), kaal = papier(2, {}); p.pop({ x: 60 }); kaal.pop({ x: 60 }); assert.strictEqual(p.streken.length, kaal.streken.length, 'de held blijft wie hij is'); p.pop({ x: 200, kijk: -1, wie: 'vriend' }); kaal.pop({ x: 200, kijk: -1, wie: 'vriend' }); assert.strictEqual(p.streken.length, kaal.streken.length);
      p.pop({ x: 240, kijk: -1, wie: 'vijand', rol }); kaal.pop({ x: 240, kijk: -1, wie: 'vijand', rol }); assert.ok(p.streken.length > kaal.streken.length + 1, v); assert.ok(p.verf.some(q => q.kleur === 'karmijn'), `${v} houdt zijn rode tuniek`);
      for (const q of p.streken) for (const [a, b] of q.p) assert.ok(Number.isFinite(a) && Number.isFinite(b) && b > 5 && b < (rol ? 142 : 136), `${v} ${rol} ${b}`); for (const q of p.verf) assert.ok(VERF[q.kleur] || /^#/.test(q.kleur), `${v} ${q.kleur}`); }
  });
  it('blijven ook met hun eigen vijand uit de buurt van de uitleg', () => {
    const { tegenVan } = c.X;
    for (const [k, s] of Object.entries(SCHETS)) { const d = decorBij(s, s.van); for (const f of [.45, .65, 1]) { const t = s.eind * f, p = papier(t, { held: d.pak, hoed: d.klas, tak: d.tak, tegen: tegenVan(k.split('#')[0], d.plek) }); s.teken(p, s.van[0]); if (!p.teksten.some(q => q.y === 163)) continue; for (const q of p.streken) if (q.soort !== 'dun') for (const [a, b] of q.p) assert.ok(b < 151 || a < 0 || a > 320, `${k} ${a} ${b}`); } }
  });
  it('laten bij Spellcasting zien dát je magie kunt, niet dat een slot op gaat', () => {
    // Gemeld op 30 dec 2026. De schets telde drie spell slots af met een kruis
    // erdoor; dat is wat casten kóst, en dat verhaal vertelt elke andere
    // schets al. Waar deze feature over gaat is dat déze class magie kan.
    const s = SCHETS['Spellcasting'];
    const zie = (k) => { const d = decorBij(s, [k]), p = papier(s.eind * .9, { held: d.pak, hoed: d.klas, tak: d.tak }); s.teken(p, k); return p; };
    for (const k of ['Bard', 'Cleric', 'Wizard', 'Artificer', 'Sorcerer']) {
      const p = zie(k);
      // Geen afgetelde slots meer: dat waren drie kringetjes op een rij op y 36.
      const slots = p.streken.filter(q => q.p.length > 8 && q.p.every(([, b]) => Math.abs(b - 36) < 10));
      assert.ok(slots.length < 3, `${k} telt nog slots af`);
      assert.ok(!p.streken.some(q => q.soort === 'rood' && q.p.length === 2
        && Math.abs(q.p[0][0] - 169) < 3), `${k} heeft nog het kruis door een slot`);
      // En het teken van de class staat er wél, in de lucht.
      assert.ok(p.streken.some(q => q.p.some(([a, b]) => a > 180 && a < 250 && b < 90)),
        `${k} krijgt geen teken in de lucht`);
    }
    // Eén tekst voor alle acht de classes, en hij past.
    const p = zie('Wizard');
    assert.ok(p.teksten.some(q => q.y === 163 && /spells/.test(q.tekst)), 'geen uitleg onder de plaat');
  });
  it('nemen een eigen tekst uit de Excel over, ook in een rijtje, en rekenen dan met de nieuwe lengte', () => {
    const p = papier(9, { tekst: { 'Herbalism Kit': 'Kruidentas', Oud: 'Dit is een heel stuk langer dan het was, echt' } }); SCHETS['Tools of the Trade#Alchemist'].teken(p); assert.ok(p.teksten.some(q => q.tekst === 'Kruidentas')); assert.ok(!p.teksten.some(q => q.tekst === 'Herbalism Kit'));
    p.zeg('Oud', 160, 163, 0); const q = p.teksten.at(-1); assert.strictEqual(q.bron, 'Oud'); assert.ok(q.maat < .75);
    assert.match(lees('public', 'js', 'schetsen.js').split('export function speel(')[1], /tekst: TEKSTEN\[k\]/); assert.match(lees('public', 'js', 'schets.js').split('export function speelSchets(')[1], /tekst: TEKSTEN\[`mastery:\$\{m\}`\]/);
  });
});
