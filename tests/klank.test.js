// Het mengpaneel (`klankbord.js`), de lijst met klanken (`klanken.js`) en de ene luidspreker (`sound-manager.js`).
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), os = require('node:os');
const JS = path.join(__dirname, '..', 'public', 'js');
const lees = (f) => fs.readFileSync(path.join(JS, f), 'utf8');
// Elk bestand krijgt zijn eigen ruimte, zoals een module dat ook heeft.
const mod = (f, invoer) => { const s = lees(f), uit = [...s.matchAll(/^export (?:function|const|let) (\w+)/gm)].map(m => m[1]);
  return `const ${invoer} = (() => {\n${s.replace(/^import .*$/gm, '').replace(/^export \{.*$/gm, '').replace(/^export /gm, '')}\nreturn { ${uit.join(', ')} };\n})();`; };
const kaal = (s) => s.replace(/^\s*\/\/.*$/gm, '');

// Een nagemaakte browser die alleen onthoudt wat er gestart en gestopt wordt.
function laad({ bewaard = {}, ook = '' } = {}) {
  const S = { n: 0, uit: 0, fout: [], audio: [], bewaard };
  const param = () => ({ value: 0, setValueAtTime(v) { if (!Number.isFinite(v)) S.fout.push(v); }, cancelScheduledValues() {}, connect() {}, exponentialRampToValueAtTime(v, t) { if (!(v > 0) || !Number.isFinite(t)) S.fout.push([v, t]); } });
  const knoop = () => ({ gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), attack: param(), connect: (x) => x, disconnect() {}, stop() { S.uit++; }, start() { S.n++; } });
  class AudioContext { constructor() { this.state = 'running'; this.sampleRate = 100; this.currentTime = 0; } resume() { return Promise.resolve(); } createBuffer() { return { sampleRate: 100, getChannelData: () => new Float32Array(400) }; } }
  for (const k of ['Gain', 'Oscillator', 'BufferSource', 'BiquadFilter', 'DynamicsCompressor']) AudioContext.prototype[`create${k}`] = knoop;
  class Audio { constructor(u) { this.u = u; this.mis = []; S.audio.push(this); } addEventListener(s, f) { if (s === 'error') this.mis.push(f); } play() { return Promise.resolve(); } pause() {} }
  let nu = 0;
  const g = { window: { AudioContext }, Audio, navigator: {}, performance: { now: () => nu }, Math, Promise, setInterval: () => 1, clearInterval() {}, setTimeout: (f) => { f(); return 1; }, fetch: async () => ({ ok: false }),
    localStorage: { getItem: k => bewaard[k] ?? null, setItem: (k, v) => { bewaard[k] = v; } } };
  vm.runInNewContext(`${mod('klankbord.js', '{ kraan, context, speel, stand, opWijzig, zet, sterkte, isStil, zetStil, wek, bestand, eigen }')}
    ${mod('werkbank-klank.js', '{ slag, toon, vlaag }')}\n${mod('klanken.js', '{ KLANK, SCHADE, CONDITIE, LUCHT, hoor: _echt, lucht }')}
    let hoor = _echt;\n${ook}\nthis.K = { KLANK, SCHADE, CONDITIE, LUCHT, hoor, lucht, zet, zetStil, isStil, stand, sterkte, bestand, eigen, speel };`, g);
  return { ...g.K, S, w: g.window, later: (ms) => { nu += ms; } };
}

describe('Het mengpaneel', () => {
  it('heeft drie kranen die los van elkaar dichtgaan, en onthoudt dat', () => {
    const a = laad(); a.zet({ klein: 0 });
    assert.equal(a.hoor('munt'), false); assert.equal(a.S.n, 0); assert.ok(a.hoor('level')); assert.ok(a.S.n > 0);
    const b = laad({ bewaard: a.S.bewaard }); assert.equal(b.sterkte('klein'), 0); assert.equal(b.sterkte('spel'), 1);
  });
  it('zet met één knop alles stil, ook bestanden', () => {
    const a = laad(); a.zetStil(true);
    assert.equal(a.hoor('level'), false); assert.equal(a.bestand('snd_x'), null); assert.equal(a.sterkte('sfeer'), 0); assert.equal(a.S.n + a.S.audio.length, 0);
  });
  it('laat stil wie de klassespellen al had uitgezet', () => { assert.equal(laad({ bewaard: { werkbankStil: '1' } }).isStil(), true); assert.equal(laad().isStil(), false); });
  it('kiest het bestand van de DM, anders de eigen klank, en bij "stil" niets', () => {
    const a = laad(); let n = 0; const anders = () => n++;
    a.eigen('snd_x', anders); assert.deepEqual([a.S.audio.length, n], [1, 0]);
    a.S.audio[0].mis.forEach(f => f()); assert.equal(n, 1, 'een verdwenen bestand valt terug op de eigen klank');
    a.eigen(null, anders); assert.equal(n, 2);
    a.eigen('stil', anders); a.eigen('/api/files/stil?campagne=x', anders); assert.deepEqual([a.S.audio.length, n], [1, 2]);
  });
  it('is de enige plek waar geluid naar buiten gaat', () => {
    // Voorproeven van een bestand in een editor en de sfeerlussen hebben een eigen knop en mogen dus zelf.
    const mag = { 'klankbord.js': 9, 'sound-manager.js': 4, 'dm-panel.js': 1, 'personage-maken.js': 1, 'render-campagne.js': 1 };
    for (const f of fs.readdirSync(JS).filter(f => f.endsWith('.js'))) {
      const s = kaal(lees(f)), n = (s.match(/new Audio\(/g) || []).length;
      assert.ok(n <= (mag[f] || 0), `${f} speelt ${n} bestanden buiten het mengpaneel om`);
      if (f !== 'klankbord.js') assert.ok(!/AudioContext/.test(s), `${f} heeft een eigen AudioContext`);
      if (f !== 'klankbord.js') assert.ok(!/\bc(tx)?\.destination/.test(s), `${f} sluit aan op de uitgang zelf`);
    }
  });
});

describe('De klanken', () => {
  const { KLANK, SCHADE, CONDITIE, LUCHT } = laad();
  it('maken allemaal geluid, zonder kapotte getallen', () => {
    const a = laad();
    for (const k of Object.keys(KLANK)) { const n = a.S.n; assert.ok(a.hoor(k), k); assert.ok(a.S.n > n, k); }
    for (const k of Object.keys(LUCHT)) { const n = a.S.n, uit = a.S.uit, stop = a.lucht(k); assert.ok(a.S.n > n, k); const gestart = a.S.n - n; stop(); assert.equal(a.S.uit - uit, gestart, `${k} houdt weer op`); }
    assert.deepEqual(a.S.fout, []);
  });
  it('klinken niet dubbel als een scherm zich twee keer tekent', () => {
    const a = laad(); assert.ok(a.hoor('munt', { bij: true })); a.later(40); assert.equal(a.hoor('munt'), false); a.later(2000); assert.ok(a.hoor('munt'));
  });
  it('bestaan als de app erom vraagt, en worden allemaal gebruikt', () => {
    const alles = fs.readdirSync(JS).filter(f => f.endsWith('.js') && f !== 'klanken.js').map(f => lees(f)).join('\n');
    const gevraagd = new Set([...Object.values(SCHADE), ...Object.values(CONDITIE)]);
    for (const re of [/_hoor\?\.\(\s*([^)]*)/g, /\bhoor\(([^)]*)/g, /\.(?:groep|moment|mits)\?\.\(\s*'\w*',\s*([^)]*)/g, /_standaard\('\w+', ([^)]*)/g])
      for (const m of alles.matchAll(re)) for (const q of m[1].split('{')[0].matchAll(/'(\w+)'/g)) if (!['crit', 'fumble'].includes(q[1])) gevraagd.add(q[1]);
    gevraagd.add('twintig'); gevraagd.add('een');
    for (const k of gevraagd) assert.ok(KLANK[k], `${k} bestaat niet`);
    for (const k of Object.keys(KLANK)) assert.ok(gevraagd.has(k), `${k} wordt nergens gespeeld`);
  });
  it('dekken elk schadetype dat de ondergrond verandert, elke conditie en elke dienst', () => {
    const effect = [...lees('dobbel-effect.js').matchAll(/^ {2}(\w+):\s+\{ (?:vlek|onder|spoor)/gm)].map(m => m[1]);
    // De drie wapensoorten hebben de tik van de steen zelf.
    assert.deepEqual(effect.filter(k => !SCHADE[k]).sort(), ['bludgeoning', 'piercing', 'slashing']);
    const api = fs.readFileSync(path.join(__dirname, '..', 'routes', 'api.js'), 'utf8');
    const ids = [...lees('conditions.js').matchAll(/^\s*\{ id: '([a-z-]+)'/gm)].map(m => m[1]); assert.ok(ids.length > 30);
    const mag = api.slice(api.indexOf('const _CONDITION_SOUND_KEYS'), api.indexOf(']);', api.indexOf('const _CONDITION_SOUND_KEYS')));
    for (const id of ids) { assert.ok(CONDITIE[id] || id === 'concentration', id); assert.ok(mag.includes(`'${id}'`), `de server weigert ${id}`); }
    const diensten = /_DIENST_SVC_KEYS = \[([^\]]*)/.exec(api)[1].match(/\w+/g), rust = /_REST_SVC_KEYS = \[([^\]]*)/.exec(api)[1].match(/[\w-]+/g);
    for (const d of [...diensten, ...rust]) assert.ok(LUCHT[d], d);
    const labels = lees('app.js'); const blok = labels.slice(labels.indexOf('const _DIENST_AMB_LABELS'), labels.indexOf('};', labels.indexOf('const _DIENST_AMB_LABELS')));
    for (const d of diensten) assert.ok(blok.includes(`${d}:`), d);
  });
  it('blijven weg bij navigeren', () => {
    const s = lees('app.js');
    for (const f of ['function switchSection(', 'window._setPlayerSubTab =']) { const i = s.indexOf(f); assert.ok(i > 0, f); assert.ok(!/_hoor/.test(s.slice(i, s.indexOf('\n}', i))), f); }
    assert.ok(!/_hoor/.test(lees('schuif.js')));
  });
});

describe('Eén luidspreker', () => {
  const maak = ({ tafel = false, dm = false, erIs = false } = {}) => {
    const a = laad({ ook: `window._log = []; hoor = (k) => { window._log.push(k); return true; };\n${mod('sound-manager.js', '{}')}` });
    a.w._isDisplayMode = tafel; a.w.app = { isDM: () => dm, state: {} }; a.w.soundManager.tafel(erIs); return a;
  };
  const gevecht = (hp, nog = {}) => ({ active: true, round: 1, currentTurn: 0, combatants: [{ id: 'm', type: 'monster', hp, conditions: [] }], ...nog });
  const speel = (a) => { a.w.soundManager.onCombatUpdated(gevecht(20)); a.later(1000); a.w.soundManager.onCombatUpdated(gevecht(12)); return a.w._log.join(); };
  it('is het tafelscherm als dat er ligt, en anders de DM', () => {
    assert.equal(speel(maak({ tafel: true, erIs: true })), 'klap'); assert.equal(speel(maak({ dm: true })), 'klap');
    assert.equal(speel(maak({ dm: true, erIs: true })), '', 'dan zwijgt de laptop'); assert.equal(speel(maak()), '', 'een speler hoort het niet uit zijn telefoon');
  });
  it('hoort ook een klap die de cijfers op tafel niet verzet', () => {
    const a = maak({ tafel: true }), c = (nr) => ({ active: true, round: 1, currentTurn: 0, combatants: [{ id: 'm', type: 'monster', hpPct: 90, conditions: [], ...(nr ? { geraakt: { nr } } : {}) }] });
    a.w.soundManager.onCombatUpdated(c()); a.later(1000); a.w.soundManager.onCombatUpdated(c(4)); assert.equal(a.w._log.join(), 'klap'); a.later(1000); a.w.soundManager.onCombatUpdated(c()); assert.equal(a.w._log.join(), 'klap');
  });
  it('kondigt beurt, ronde en conditie aan', () => {
    const a = maak({ dm: true }), s = a.w.soundManager; s.onCombatUpdated(gevecht(20)); a.later(1000); s.onCombatUpdated(gevecht(20, { currentTurn: 1 })); s.onCombatUpdated(gevecht(20, { currentTurn: 0, round: 2 }));
    const g = gevecht(20, { round: 2 }); g.combatants[0].conditions = ['burning', 'concentration']; s.onCombatUpdated(g); assert.equal(a.w._log.join(), 'volgende,ronde,vuur');
  });
  it('speelt een onthulling uit een bestand alleen op tafel, of bij iedereen als er geen tafel is', () => {
    const n = (o) => { const a = maak(o); a.w.soundManager.playReveal({ fileId: 'snd_x' }); return a.S.audio.length; };
    assert.deepEqual([n({ erIs: true, tafel: true }), n({ erIs: true, dm: true }), n({ erIs: true }), n({})], [1, 0, 0, 1]);
  });
  it('maakt zelf de sfeer van een dienst zonder bestand, en houdt op als je weggaat', () => {
    const a = maak(), s = a.w.soundManager; s.setServiceAmbiance('herberg', 'De herberg'); const n = a.S.n; assert.ok(n > 0); assert.equal(s.ambianceState().active, true);
    s.setServiceAmbiance(null); assert.equal(a.S.uit, n); assert.equal(s.ambianceState().active, false);
    s.setServiceAmbiance('factie:x', 'Een factie'); assert.equal(s.ambianceState().active, false, 'een factie heeft geen eigen sfeer');
  });
});

describe('De server', () => {
  const DATA = path.join(os.tmpdir(), `grisburgh-test-klank-${Date.now()}`);
  let server, io, cookie, url; const open = [];
  const vraag = (m, p, body) => fetch(url + p, { method: m, headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(ok => server.listen(0, ok)); url = `http://localhost:${server.address().port}`;
    cookie = (await vraag('POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).headers.get('set-cookie').split(';')[0];
    await vraag('GET', '/api/sounds');
    // **Wachten tot de sessie écht op schijf staat.** `session-file-store`
    // schrijft asynchroon, en een socket leest zijn sessie **één keer, bij de
    // handshake**: verbindt hij te vroeg, dan houdt hij voorgoed een lege
    // sessie en weigert `display:register` hem — ook als je het honderd keer
    // opnieuw stuurt (geprobeerd). Daarom hier wachten op het bestand zelf en
    // niet op de klok: een vaste pauze is altijd te kort of te lang, en met
    // twaalf seconden viel deze toets nog steeds om.
    const sid = decodeURIComponent(cookie.split('=')[1]).replace(/^s:/, '').split('.')[0];
    const tot = Date.now() + 5000;
    while (!fs.existsSync(path.join(DATA, 'sessions', `${sid}.json`))) {
      if (Date.now() > tot) throw new Error('de sessie komt niet op schijf');
      await new Promise(r => setTimeout(r, 15));
    }
  });
  after(async () => { open.forEach(s => s.close()); await io.close(); await new Promise(ok => server.close(ok)); fs.rmSync(DATA, { recursive: true, force: true }); });
  const wacht = (f, naam = '') => new Promise((ok, mis) => { const t0 = Date.now(), k = setInterval(() => { if (f()) { clearInterval(k); ok(); } else if (Date.now() - t0 > 5000) { clearInterval(k); mis(new Error('duurt te lang' + (naam ? ': ' + naam : ''))); } }, 15); });
  const socket = () => { const s = require('socket.io-client').io(url, { extraHeaders: { cookie }, transports: ['polling'], forceNew: true }); s.stand = []; s.on('tafel:stand', d => s.stand.push(d.aan)); open.push(s); return s; };
  it('vertelt iedereen of er een tafelscherm ligt, ook als het wegvalt', async () => {
    const a = socket(); await wacht(() => a.stand.length === 1, 'eerste stand'); assert.equal(a.stand[0], false);
    const t = socket(); await wacht(() => t.stand.length, 'tweede socket verbindt');
    t.emit('display:register');
    await wacht(() => a.stand.at(-1) === true, 'het tafelscherm meldt zich');
    const laat = socket(); await wacht(() => laat.stand.length, 'late socket krijgt de stand'); assert.equal(laat.stand[0], true, 'wie later komt weet het ook');
    t.close(); await wacht(() => a.stand.at(-1) === false, 'het weggevallen scherm wordt gemerkt');
  });
  it('bewaart "stil" zonder te melden dat er een bestand mist', async () => {
    await vraag('PUT', '/api/sounds', { serviceAmbiance: { herberg: 'stil', markt: 'snd_weg' }, conditions: { blessed: 'stil' } });
    const d = await (await vraag('GET', '/api/sounds')).json();
    assert.equal(d.serviceAmbiance.herberg, 'stil'); assert.equal(d.conditions.blessed, 'stil'); assert.deepEqual(d._ontbreekt, ['serviceAmbiance.markt']);
  });
});
