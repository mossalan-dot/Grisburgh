// Wat je subclass met je klassespel doet: elke subclass die we meeleveren heeft zijn
// eigen tekening, een onbekende valt netjes terug, en de server stuurt hem altijd mee.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const KLASSEN = require('../bronnen/class-progression.json').classes, namen = (k) => Object.keys(KLASSEN[k].subclasses);
// Een doek dat onthoudt hoeveel er getekend is, en omvalt op een getal dat geen getal is.
let geteld = 0;
const doek = () => new Proxy({ canvas: { width: 600, height: 400 } }, { set: () => true, get: (o, k) => (k === 'canvas' ? o.canvas : (...a) => { geteld++; for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${String(k)}(${a})`); return /Gradient$/.test(String(k)) ? { addColorStop(p, kl) { assert.match(String(kl), /^#[0-9a-f]{6}([0-9a-f]{2})?$|^rgba?\([\d.,% ]+\)$/i); } } : { width: 10 }; }) });
const c = { window: {}, globalThis: {}, console };
vm.runInNewContext(`${kaal('dobbel-subklassen.js').replace(/^const TAU/m, 'const TAU')}
const W = (() => { ${kaal('subklasse.js')}\nreturn { stijl, zoek, meng, patroonPad, vaandel, COLLEGE, college, decor, ATELIER, atelier, kantlijn }; })();
const { stijl, zoek, meng } = W;
const P = (() => { ${kaal('sigil.js')}\n{ ${kaal('penseel.js')}\n{ ${kaal('paden.js')}\nreturn { PADEN, pad }; } } })();
const C = (() => { ${kaal('cirkels.js')}\nreturn { CIRKELS, cirkel }; })();
const R = (() => { ${kaal('sluiers.js')}\nreturn { SLUIERS, sluier, GEWOON, wapen, hoofd, spoor }; })();
this.uit = { W, P, C, R };`, c);
const { W, P, C, R } = c.uit;
const toeval = () => { let z = 5; return () => { z = (z * 1664525 + 1013904223) % 4294967296; return z / 4294967296; }; };

describe('Elke subclass zijn eigen klassespel', () => {
  const gelijk = (klasse, lijst, f, eigen) => { const l = namen(klasse).map(f); l.forEach((x, i) => assert.ok(x && eigen(x), `${klasse}: ${namen(klasse)[i]}`)); assert.strictEqual(new Set(l.map(x => String(x.re))).size, l.length, `${klasse}: twee subclasses delen een tekening`); };
  it('Monk, Bard, Druid, Artificer en Rogue hebben er voor elke subclass uit de app een', () => {
    gelijk('Monk', P.PADEN, P.pad, x => x.voor); gelijk('Bard', W.COLLEGE, W.college, x => x.vorm); gelijk('Druid', C.CIRKELS, C.cirkel, x => x.re); gelijk('Artificer', W.ATELIER, W.atelier, x => x.kant.length === 3); gelijk('Rogue', R.SLUIERS, R.sluier, x => x.re);
  });
  it('een subclass die we alleen van de dobbelstenen kennen, houdt zijn kleur', () => { assert.strictEqual(P.pad('Way of the Cobalt Soul').kleur, '#1c3f9a'); assert.ok(C.cirkel('Circle of Twilight').was); assert.strictEqual(W.kantlijn(W.atelier('Gunsmith')), ''); });
  it('een zelfverzonnen subclass, of geen, houdt het gewone spel', () => { for (const s of ['', undefined, 'De Pannenkoek']) { assert.strictEqual(P.pad(s), null); assert.strictEqual(W.college(s), null); assert.strictEqual(C.cirkel(s), null); assert.strictEqual(W.atelier(s), null); assert.strictEqual(R.sluier(s), R.GEWOON); assert.strictEqual(W.decor(W.college(s)), ''); assert.strictEqual(W.kantlijn(W.atelier(s)), ''); assert.strictEqual(W.vaandel('fighter', s), ''); } });
  it('schildert alles zonder kapotte getallen, op een smal en een breed vel', () => {
    for (const p of P.PADEN) for (const [b, h] of [[300, 240], [1400, 780]]) { geteld = 0; p.zon?.(doek(), 100, 50, 20); p.voor(doek(), b, h, Math.min(b, h) / 400, toeval()); assert.ok(geteld > 5, `${p.re}: ${geteld}`); }
    for (const o of C.CIRKELS) for (const d of ['hoek', 'rand', 'plant', 'spat']) if (o[d]) { geteld = 0; o[d](doek(), toeval()); assert.ok(geteld > 15, `${o.re} ${d}`); }
    for (const s of [...R.SLUIERS, R.GEWOON]) for (const t of [0, 1.3, 9]) { geteld = 0; R.wapen(doek(), s.wapen, t); R.hoofd(doek(), s, t); s.extra?.(doek(), t); assert.ok(geteld > 3); if (s.spoor) { geteld = 0; R.spoor(doek(), s.spoor, .4, 1); assert.ok(geteld > 3, `spoor ${s.spoor}`); } }
  });
  it('geeft elke martial een vaandel dat je kunt tekenen', () => {
    for (const k of ['Barbarian', 'Fighter', 'Paladin', 'Ranger', 'Rogue']) for (const s of namen(k)) { const v = W.vaandel(k.toLowerCase(), s); assert.match(v, /^<svg class="mk-vaandel"/, `${k}: ${s}`); assert.doesNotMatch(v, /NaN|undefined|Infinity/, s); }
    const pad = W.patroonPad('kringen').match(/ d="([^"]+)"/)[1]; assert.match(pad, /^M[-\d.]+ [-\d.]+/); assert.ok(pad.includes('A'));
  });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-sub-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('De subclass gaat mee', () => {
  let server, io, dm; const id = {}, tafel = [];
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    const to = io.to.bind(io); io.to = (k) => { const kamer = to(k); if (String(k).startsWith('display:')) { const e = kamer.emit.bind(kamer); kamer.emit = (n, d) => { if (n === 'klasse:display') tafel.push(d); return e(n, d); }; } return kamer; };
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (k, prof) => { id[k] = (await req(server, 'POST', '/api/entities/personages', { name: k, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, prof, dm); };
    // Astral Self en Dance hebben in de app geen eigen krachten: juist die moeten hun naam houden.
    await maak('monk', { klasse: 'Monk', subclass: 'Way of the Astral Self', level: 9, wis: 16 }); await maak('bard', { klasse: 'Fighter', subclass: 'Samurai', level: 5, multiclass: true, multiKlasse: 'Bard', multiSubclass: 'College of Dance', multiKlasseLevel: 5, cha: 16 });
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });
  const van = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/klassekracht`, null, dm)).body.kracht;
  it('ook als hij geen eigen krachten heeft, en bij de goede class', async () => { const m = (await van('monk')).klassen[0]; assert.strictEqual(m.pad, 'Way of the Astral Self'); assert.ok(!m.sub, 'dit geval moet er een zonder eigen krachten zijn'); const b = (await van('bard')).klassen; assert.strictEqual(b.find(k => k.id === 'bard').pad, 'College of Dance'); assert.strictEqual(b.find(k => k.id === 'fighter')?.pad, 'Samurai'); });
  it('naar het tafelscherm, en met een lied reist het college mee', async () => {
    await req(server, 'POST', `/api/characters/${id.monk}/klassekracht`, { klasse: 'monk', actie: 'flurry' }, dm); assert.strictEqual(tafel.at(-1).pad, 'Way of the Astral Self');
    assert.strictEqual((await req(server, 'POST', `/api/characters/${id.bard}/klassekracht`, { klasse: 'bard', actie: 'inspireer', doel: id.monk }, dm)).status, 200); assert.strictEqual(tafel.at(-1).lied.college, 'College of Dance');
    // De Monk gebruikt hem: het podium is nog steeds dat van de Bard.
    await req(server, 'POST', `/api/characters/${id.monk}/inspiratie/gebruik`, {}, dm); assert.strictEqual(tafel.at(-1).lied.college, 'College of Dance');
  });
  it('en elk spel leest `pad`, niet `sub`', () => { for (const [f, w] of [['inktrol', 'monk'], ['schaduwpad', 'rogue'], ['liedboek', 'bard'], ['werkbank', 'artificer'], ['veldboek', 'klasse']]) { const s = lees('public', 'js', `${f}.js`); assert.match(s, new RegExp(`${w}\\(\\)\\??\\.pad\\b`), f); assert.doesNotMatch(s, new RegExp(`${w}\\(\\)\\??\\.sub\\b`), f); } });
});
