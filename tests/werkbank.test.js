// De werkbank van de Artificer: de plannen, de tekeningen, en wat er met je
// Boedel gebeurt als je bouwt, vol zit, sleutelt of een plan vergeet.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const { io: ioClient } = require('socket.io-client');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const WB = require('../lib/werkbank');
const plannen = JSON.parse(lees('bronnen', 'artificer-plannen.json')).plannen;
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const c = {};
vm.runInNewContext(`${kaal('sigil.js')}\n{ ${kaal('geschut.js')}\n${kaal('wapens.js')}\n${kaal('blauwdruk.js')}\nthis.S = { VUUR, vuur, blauwdrukSvg, vormVan, tekenNaam, VORMEN, MATERIALEN, onderdelen, rang, GLOED }; }`, c);
const { VUUR, vuur, blauwdrukSvg, vormVan, tekenNaam, VORMEN, MATERIALEN, onderdelen, rang, GLOED } = c.S;
const css = lees('public', 'css', 'theme.css').replace(/\/\*[\s\S]*?\*\//g, '');

describe('De Magic Item Plans', () => {
  it('dragen alleen namen en getallen, geen regeltekst', () => {
    assert.ok(plannen.length > 180);
    assert.strictEqual(new Set(plannen.map(p => p.naam)).size, plannen.length, 'geen dubbele');
    for (const p of plannen) {
      assert.ok([2, 6, 10, 14].includes(p.level), `${p.naam}: level ${p.level}`);
      for (const [k, v] of Object.entries(p)) assert.ok(typeof v !== 'string' || v.length < 60, `${p.naam}.${k} leest als tekst`);
    }
  });
  it('vinden hun regels in de SRD, voor elk wapen en harnas dat je mag kiezen', () => {
    for (const p of WB.lijst()) {
      if (!p.kies) continue;
      assert.ok(p.uit.length, `${p.naam} heeft niets om uit te kiezen`);
      if (p.desc) for (const k of p.uit) assert.ok(WB.kaartje(p, k, 'x').data.desc, `${p.naam} met ${k}`);
    }
    assert.match(WB.lijst().find(p => p.naam === 'Wand of Web').desc, /cast Web/, 'niet de tekst van de Wand of Fear');
    assert.ok(!WB.lijst().find(p => p.naam === 'Repeating Shot').uit.includes('Longsword'));
  });
  it('heten Alpha, Beta, Gamma, en raken nooit op', () => {
    assert.deepStrictEqual([undefined, 1, 2, 3, 24, 25, 49].map(WB.modelNaam), ['Alpha', 'Alpha', 'Beta', 'Gamma', 'Omega', 'Alpha 2', 'Alpha 3']);
  });
  it('volgen de tabel van de Artificer', () => {
    assert.deepStrictEqual([1, 2, 6, 10, 14, 18].map(WB.plannenOp), [0, 4, 5, 6, 7, 8]);
    assert.deepStrictEqual([1, 2, 6, 10, 14, 18].map(WB.itemsOp), [0, 2, 3, 4, 5, 6]);
  });
  it('worden een kaartje met alles wat de Boedel nodig heeft', () => {
    const l = WB.lijst(), wand = WB.kaartje(l.find(p => p.naam === 'Wand of Web'), '', 'x').data, bijl = WB.kaartje(l.find(p => p.naam === 'Weapon +1'), 'Battleaxe', 'y');
    assert.deepStrictEqual([wand.maxCharges, wand.rechargeOn, wand.rechargeRoll, wand.attunement], ['7', 'longRestRoll', '1d6+1', 'true']);
    assert.strictEqual(bijl.name, 'Battleaxe (+1)');
    assert.deepStrictEqual([bijl.data.damage, bijl.data.mastery, bijl.data.nietVerkoopbaar], ['1d8 slashing', 'Topple', 'true']);
    assert.doesNotMatch(wand.desc, /\*\*_/, 'tussenkopjes in de vorm die onze opmaak kent');
  });
});

describe('De blauwdrukken', () => {
  it('kennen voor bijna elk plan een eigen vorm, en gebruiken ze allemaal', () => {
    const v = plannen.map(p => vormVan(p.naam)), wapens = WB.keuzes({ kies: 'weapon' }).map(k => vormVan(`${k} weapon`));
    assert.ok(v.filter(x => x === 'raderwerk').length <= 12, 'de rest is een ding dat we kunnen tekenen');
    for (const x of VORMEN) if (!/^(kanon|pantser)-/.test(x)) assert.ok(v.includes(x) || wapens.includes(x), `${x} wordt nergens getekend`);
    assert.deepStrictEqual(['Bowl of Commanding Water Elementals', 'Robe of Eyes', 'Ring of the Ram', 'Battleaxe weapon', 'Light Crossbow weapon', 'Rope of Climbing'].map(n => vormVan(n)), ['kruik', 'mantel', 'ring', 'battleaxe', 'light crossbow', 'touw']);
  });
  it('zijn elke keer dezelfde tekening, zonder kapotte getallen', () => {
    for (const p of plannen) {
      const s = blauwdrukSvg(p.naam);
      assert.strictEqual(s, blauwdrukSvg(p.naam), p.naam);
      assert.doesNotMatch(s, /NaN|undefined|Infinity/, p.naam);
    }
    assert.notStrictEqual(blauwdrukSvg('Ring of Jumping'), blauwdrukSvg('Ring of Swimming'));
  });
  it('bestaan uit losse onderdelen van een materiaal dat de css kan verven', () => {
    for (const p of plannen) {
      const d = onderdelen(p.naam);
      assert.ok(d.length >= 3, p.naam);
      assert.ok(d.filter(x => x.dx || x.dy).length >= d.length - 1, `${p.naam}: bijna alles moet los kunnen`);
      for (const x of d) assert.ok(MATERIALEN.includes(x.mat), `${p.naam}: ${x.mat}`);
    }
    for (const m of MATERIALEN) assert.ok(css.includes(`fill: url(#bd-${m})`), m);
    assert.ok(css.includes('.bd-deel.is-los { transform: translate(var(--dx), var(--dy))'));
  });
  it('laten zien hoe zeldzaam het is', () => {
    assert.deepStrictEqual(['Common', 'Uncommon', 'Rare', 'Very rare', 'Very Rare', 'Legendary', 'Ongewoon', 'Zeldzaam', 'Zeer zeldzaam', '', undefined].map(rang), [0, 1, 2, 3, 3, 4, 1, 2, 3, 0, 0]);
    const t = (g) => blauwdrukSvg('Shield +1', { rang: g });
    assert.doesNotMatch(t(0), /bd-halo|bd-goud/); assert.match(t(0), /bd-messing/);
    assert.match(t(1), /url\(#bd-gloed-1\)/); assert.match(t(1), /bd-messing/, 'Uncommon blijft messing');
    assert.match(t(2), /bd-goud/); assert.doesNotMatch(t(2), /bd-messing/, 'vanaf Rare is het goud');
    assert.strictEqual(new Set(GLOED).size, 5);
    assert.ok(css.includes('.blauwdruk:not(:has(.bd-deel:not(.is-af))) .bd-halo { opacity: 1; }'), 'de gloed wacht tot alles erop zit');
  });
  it('client en server tekenen hetzelfde voorwerp', () => {
    for (const [plan, k] of [['Weapon +1', 'Maul'], ['Armor +1', 'Plate Armor'], ['Bag of Holding', '']]) {
      const p = WB.lijst().find(x => x.naam === plan);
      assert.strictEqual(WB.kaartje(p, k, 'x').data.werkbank, tekenNaam(p, k));
    }
  });
});

describe('Kanon en harnas', () => {
  const alle = WB.EIGEN.flatMap(e => WB.eigenStand(e.id === 'kanon' ? 'Artillerist' : 'Armorer', { level: 15, int: 3, dc: 16, raak: 8 }).vormen);
  it('hebben elk hun eigen tekening, die de css kan verven', () => {
    assert.strictEqual(alle.length, 6); assert.strictEqual(new Set(alle.map(v => vormVan(v.tekening))).size, 6);
    for (const v of alle) { const d = onderdelen(v.tekening); assert.ok(d.length >= 7, v.tekening); for (const x of d) { assert.ok(MATERIALEN.includes(x.mat)); assert.doesNotMatch(x.svg, /NaN|undefined/); } }
    assert.strictEqual(vormVan('Chain Mail armor'), 'harnas', 'een gewoon harnas blijft een gewoon harnas');
  });
  it('elk schot heeft een film, en elk stukje ervan beweegt', () => {
    const acties = alle.flatMap(v => v.acties); assert.deepStrictEqual([...new Set(acties.map(a => a.vuur))].sort(), Object.keys(VUUR).sort());
    for (const k of Object.keys(VUUR)) { const s = vuur(k); assert.doesNotMatch(s, /NaN|undefined/); for (const [, kl] of s.matchAll(/class="(vf-\w+)/g)) assert.match(css, new RegExp(`\\.${kl} \\{[^}]*animation: `), kl); }
    // Bliksem flitst hooguit drie keer per seconde.
    const t = [...vuur('bliksem').matchAll(/--t:(\d+)ms/g)].map(m => Number(m[1])); t.slice(1).forEach((x, i) => assert.ok(x - t[i] >= 333));
  });
});
describe('Zelf bouwen', () => {
  it('stuurt pas iets op als alles op zijn plek zit', () => {
    const wb = lees('public', 'js', 'werkbank.js'), maak = wb.slice(wb.indexOf('const _maak = '), wb.indexOf('const _tinker = '));
    const [vraag, zelf, stuur] = ["await _vraag('/bouw'", 'if (!await _zelf(el))', "_stuur('/bouw'"].map(x => maak.indexOf(x));
    assert.ok(vraag > 0 && vraag < zelf && zelf < stuur, [vraag, zelf, stuur].join());
    assert.match(maak.slice(zelf, stuur), /er is niets gebouwd'\); return;/, 'halverwege stoppen bouwt niets');
    const sluit = wb.slice(wb.indexOf('export function sluit()'), wb.indexOf('export function bijgewerkt()'));
    assert.match(sluit, /_hand\?\.stop\(\)/, 'sluiten laat niets hangen');
  });
  // Zes onderdelen en een startstuk op een vel van 360 bij 250, in het midden op elkaar.
  const wb = lees('public', 'js', 'werkbank.js');
  const { _hussel, _plek } = vm.runInNewContext(`const _delen = el => el.delen, _maat = () => ({ s: 1 });\n${wb.match(/^const _plek = .*$/m)[0]}\n${wb.slice(wb.indexOf('const _tussen = '), wb.indexOf('async function _losmaken'))}\n({ _hussel, _plek })`);
  const leg = () => {
    const deel = (w, h, los) => { const v = { '--dx': los ? '5px' : '0', '--dy': '0' }; return { getBBox: () => ({ x: -w / 2, y: -h / 2, width: w, height: h }), style: { getPropertyValue: k => v[k] || '', setProperty: (k, x) => { v[k] = x; } } }; };
    const delen = [deel(70, 90, 0), deel(90, 25, 1), deel(60, 30, 1), deel(14, 80, 1), deel(14, 80, 1), deel(20, 20, 1), deel(40, 20, 1)];
    _hussel({ delen, clientWidth: 360, clientHeight: 250, querySelector: () => null });
    return delen.map(d => { const [x, y] = _plek(d), draai = parseFloat(d.style.getPropertyValue('--draai')) || 0, r = draai * Math.PI / 180, b = d.getBBox(), hoek = [[1, 1], [1, -1]].map(([p, q]) => [p * b.width / 2 * Math.cos(r) - q * b.height / 2 * Math.sin(r), p * b.width / 2 * Math.sin(r) + q * b.height / 2 * Math.cos(r)].map(Math.abs)), bw = Math.max(hoek[0][0], hoek[1][0]), bh = Math.max(hoek[0][1], hoek[1][1]); return { x, y, draai, bw, bh }; });
  };
  it('husselt de onderdelen elke keer anders, scheef en binnen het vel', () => {
    const beurten = Array.from({ length: 40 }, leg);
    assert.strictEqual(new Set(beurten.map(b => JSON.stringify(b))).size, 40);
    for (const [start, ...los] of beurten) {
      assert.deepStrictEqual([start.x, start.y, start.draai], [0, 0, 0], 'het startstuk ligt vast');
      for (const d of los) {
        assert.ok(Math.abs(d.x) + d.bw <= 176.1 && Math.abs(d.y) + d.bh <= 121.1, JSON.stringify(d));
        assert.ok(Math.abs(d.draai) >= 12 && Math.abs(d.draai) <= 38, String(d.draai));
      }
    }
    // Ver van huis: gemiddeld ruim verder dan de oude, vaste plekken.
    const ver = beurten.flatMap(b => b.slice(1)).map(d => Math.hypot(d.x, d.y));
    assert.ok(ver.reduce((a, b) => a + b) / ver.length > 70, 'de onderdelen blijven te dicht bij huis');
    // En ze liggen naast elkaar: twee middens bijna op dezelfde plek komt niet voor.
    const dicht = beurten.map(b => Math.min(...b.flatMap((p, i) => b.slice(i + 1).map(q => Math.hypot(p.x - q.x, p.y - q.y)))));
    assert.ok(dicht.every(d => d > 12), Math.min(...dicht).toFixed(1));
  });
});

describe('Het geluid van de werkbank', () => {
  const bron = lees('public', 'js', 'werkbank-klank.js').replace(/^export /gm, '');
  // Een nagemaakt AudioContext dat alleen telt wat er gestart wordt.
  const laad = (staat = 'running', bewaard = {}) => {
    const stand = { n: 0, fout: [] };
    const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime(v) { if (!(v > 0)) stand.fout.push(v); } });
    const knoop = () => ({ gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), attack: param(), connect: (x) => x, stop() {}, start() { stand.n++; } });
    class AudioContext {
      constructor() { this.state = staat; this.sampleRate = 100; this.currentTime = 0; }
      resume() { return Promise.resolve(); }
      createBuffer() { return { sampleRate: 100, getChannelData: () => new Float32Array(200) }; }
    }
    for (const k of ['Gain', 'Oscillator', 'BufferSource', 'BiquadFilter', 'DynamicsCompressor']) AudioContext.prototype[`create${k}`] = knoop;
    const g = { window: { AudioContext }, performance, Math, setInterval, clearInterval, Promise, localStorage: { getItem: k => bewaard[k] ?? null, setItem: (k, v) => { bewaard[k] = v; } } };
    vm.runInNewContext(`${bron}\nthis.K = { MAT, KLANKEN, klank, zetStil, isStil };`, g);
    return { ...g.K, stand, bewaard };
  };
  it('kent een klank voor elk materiaal, en geen twee zijn gelijk', () => {
    const { MAT, klank, stand } = laad();
    assert.deepStrictEqual(Object.keys(MAT).sort(), [...MATERIALEN].sort());
    assert.strictEqual(new Set(Object.values(MAT).map(m => m.f)).size, MATERIALEN.length);
    for (const mat of MATERIALEN) { const voor = stand.n; klank('deel', { mat, i: 7 }); assert.ok(stand.n > voor, mat); }
  });
  it('heeft een recept voor alles wat de werkbank speelt, zonder kapotte getallen', () => {
    const { KLANKEN, klank, stand } = laad(), wb = lees('public', 'js', 'werkbank.js');
    const gevraagd = [...wb.matchAll(/\b_?klank\((?:el, )?'(\w+)'/g)].map(m => m[1]);
    assert.ok(gevraagd.length > 10);
    // Een schot geeft zijn eigen naam door: elke film heeft dus een klank.
    assert.match(wb, /_klank\(el, soort\);/); gevraagd.push(...Object.keys(VUUR));
    for (const k of new Set(gevraagd)) { assert.ok(KLANKEN[k], k); const voor = stand.n; klank(k, { mat: 'hout', i: 3 }); assert.ok(stand.n > voor, `${k} maakt geluid`); }
    for (const k of Object.keys(KLANKEN)) assert.ok(gevraagd.includes(k) || k === 'tandwiel' || VUUR[k], `${k} wordt nergens gespeeld`);
    assert.deepStrictEqual(stand.fout, []);
  });
  it('speelt een voller slotakkoord naarmate het zeldzamer is', () => {
    const { klank, stand } = laad(), tel = [0, 1, 2, 3, 4].map(rang => { const voor = stand.n; klank('klap', { rang }); return stand.n - voor; });
    for (let i = 1; i < 5; i++) assert.ok(tel[i] > tel[i - 1], tel.join());
  });
  it('zwijgt als je het uitzet, en onthoudt dat', () => {
    const a = laad(); a.zetStil(true); a.klank('klap'); assert.strictEqual(a.stand.n, 0);
    const b = laad('running', a.bewaard); assert.strictEqual(b.isStil(), true);
    b.zetStil(false); b.klank('klap'); assert.ok(b.stand.n > 0);
  });
  it('bewaart niets voor later als de browser nog geen geluid toelaat', async () => {
    const { klank, stand } = laad('suspended'); klank('klap'); await new Promise(ok => setTimeout(ok, 5));
    assert.strictEqual(stand.n, 0);
  });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-wb-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});

describe('Bouwen op de werkbank', () => {
  let server, io, dm, speler, art, maat, storage;
  const K = (d, als = dm, wie = art) => req(server, d.m || 'POST', `/api/characters/${wie}/klassekracht/werkbank${d.u || ''}`, d.b, als);
  const bouw = (plan, meer = {}, als = dm) => K({ u: '/bouw', b: { plan, ...meer } }, als);
  const tinker = (b, als) => K({ u: '/tinker', b }, als);
  const bank = async () => (await req(server, 'GET', `/api/characters/${art}/klassekracht`, null, dm)).body.kracht.klassen.find(k => k.werkbank)?.werkbank;
  const staat = () => storage.runInCampaign('grisburgh', () => storage.readJSON('dm-state.json'));
  const kaarten = () => storage.runInCampaign('grisburgh', () => storage.readJSON('entities.json')).voorwerpen;
  const wat = async () => (await bank()).gebouwd.map(b => b.plan);
  const level = (l) => req(server, 'PATCH', `/api/player-profile/${art}`, { klasse: 'Artificer', level: l, int: 16 }, dm);

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); storage = require('../lib/storage');
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (name) => (await req(server, 'POST', '/api/entities/personages', { name, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
    art = await maak('Tibbe Klepel'); maat = await maak('Hendrik Staal');
    await req(server, 'PATCH', `/api/player-profile/${maat}`, { klasse: 'Fighter', level: 3 }, dm);
    const pw = (await req(server, 'GET', '/api/groups', null, dm)).body.groups.find(g => g.id === 'groep1').password;
    speler = (id) => req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: id, password: pw }).then(r => r.cookie);
    await level(3);
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  const mijn = (b, als = dm) => K({ u: '/eigen', b }, als);
  const soort = (sub, l, meer = {}) => req(server, 'PATCH', `/api/player-profile/${art}`, { klasse: 'Artificer', subclass: sub, level: l, int: 16, ...meer }, dm);
  it('geeft een Artillerist zijn kanon: een keer gratis, daarna voor een spell slot', async () => {
    await soort('Artillerist', 5); let e = (await bank()).eigen;
    assert.strictEqual(e.id, 'kanon'); assert.strictEqual(e.gratis, 1); assert.deepStrictEqual(e.staand, []);
    assert.strictEqual((await mijn({ doe: 'bouw', vorm: 'vleugels' })).status, 400);
    assert.strictEqual((await mijn({ doe: 'bouw', vorm: 'poten' }, await speler(maat))).status, 403);
    assert.ok((await mijn({ doe: 'bouw', vorm: 'poten', proef: true })).body.proef); assert.strictEqual((await bank()).eigen.staand.length, 0, 'een proef bewaart niets');
    assert.strictEqual((await mijn({ doe: 'bouw', vorm: 'poten' })).status, 200);
    e = (await bank()).eigen; assert.strictEqual(e.staand[0].hp, 25); assert.strictEqual(e.gratis, 0);
    assert.ok(!e.staand[0].acties.some(a => a.id === 'detonate'), 'Detonate komt op level 9');
    assert.strictEqual((await mijn({ doe: 'bouw', vorm: 'wielen', slot: 1 })).status, 409, 'er staat er al een');
    for (let i = 0; i < 12; i++) { const r = (await mijn({ doe: 'vuur', actie: 'protector' })).body.worp; assert.ok(r.totaal >= 4 && r.totaal <= 11, `1d8+3 gaf ${r.totaal}`); assert.strictEqual(r.totaal, r.worpen[0] + 3); }
    await mijn({ doe: 'hp', bij: -10 }); assert.strictEqual((await bank()).eigen.staand[0].hp, 15); await mijn({ doe: 'hp', bij: 99 }); assert.strictEqual((await bank()).eigen.staand[0].hp, 25, 'nooit boven het maximum');
    assert.strictEqual(staat().playerKracht[art].werkbank.eigen.kanon[0].hp, 25);
    await soort('Artillerist', 4); assert.strictEqual((await bank()).eigen.staand[0].hp, 20, 'zakt je level, dan zakt hij mee'); await soort('Artillerist', 5);
    await mijn({ doe: 'hp', bij: -25 }); assert.strictEqual((await bank()).eigen.staand.length, 0, 'op nul is hij weg');
    assert.strictEqual((await mijn({ doe: 'bouw', vorm: 'wielen' })).status, 409, 'nu kost het een spell slot');
    const slot = async () => (await req(server, 'GET', `/api/characters/${art}/klassekracht`, null, dm)).body.kracht.slots[1].used, voor = await slot();
    assert.strictEqual((await mijn({ doe: 'bouw', vorm: 'wielen', slot: 1 })).status, 200); assert.strictEqual(await slot(), voor + 1);
    // Hij houdt het een uur vol, en dat is een Short Rest.
    await req(server, 'POST', '/api/party/short-rest', { groep: 'groep1' }, dm); e = (await bank()).eigen; assert.strictEqual(e.staand.length, 0); assert.strictEqual(e.gratis, 0, 'een Short Rest geeft geen nieuwe');
    await req(server, 'POST', '/api/party/long-rest', { groep: 'groep1' }, dm); assert.strictEqual((await bank()).eigen.gratis, 1);
  });
  it('geeft er op level 15 twee, en ontploffen kost je het kanon dat je aanwees', async () => {
    await soort('Artillerist', 15);
    for (const vorm of ['wielen', 'hand']) assert.strictEqual((await mijn({ doe: 'bouw', vorm })).status, 200);
    assert.strictEqual((await mijn({ doe: 'bouw', vorm: 'poten', slot: 1 })).status, 409);
    const r = await mijn({ doe: 'vuur', actie: 'detonate', i: 0 }); assert.strictEqual(r.body.worp.worpen.length, 3);
    assert.deepStrictEqual((await bank()).eigen.staand.map(s => s.vorm), ['hand']); assert.strictEqual((await bank()).eigen.staand[0].acties[0].worp, '3d8', 'Firepower: een dobbelsteen erbij');
  });
  it('geeft een Armorer een harnas dat je ombouwt, met het wapen van dat model', async () => {
    await soort('Armorer', 3); assert.strictEqual((await bank()).eigen.id, 'pantser');
    await mijn({ doe: 'bouw', vorm: 'guardian' }); assert.strictEqual((await mijn({ doe: 'bouw', vorm: 'guardian' })).status, 409);
    await mijn({ doe: 'bouw', vorm: 'infiltrator' }); const [s, ...rest] = (await bank()).eigen.staand;
    assert.strictEqual(rest.length, 0, 'je draagt er een'); assert.deepStrictEqual([s.vorm, s.acties[0].naam, s.acties[0].worp], ['infiltrator', 'Lightning Launcher', '1d6+3']);
    assert.strictEqual((await mijn({ doe: 'hp', bij: -5 })).status, 400, 'een harnas heeft geen HP');
    await req(server, 'POST', '/api/party/long-rest', { groep: 'groep1' }, dm); assert.strictEqual((await bank()).eigen.staand.length, 1, 'dat houd je aan');
    await soort('Armorer', 15); assert.deepStrictEqual((await bank()).eigen.vormen.map(v => v.acties[0].worp), ['2d6+3', '1d10+3', '2d6+3']);
  });
  it('en wie iets anders is, of nog geen level 3, bouwt niets eigens', async () => {
    await soort('Artillerist', 2); assert.strictEqual((await bank()).eigen, null);
    await soort('Alchemist', 5); assert.strictEqual((await bank()).eigen, null); assert.strictEqual((await mijn({ doe: 'bouw', vorm: 'poten' })).status, 409);
    await soort('', 3);
  });

  it('begint op level 2, ook al heeft een Artificer dan nog geen andere kracht', async () => {
    await level(1); assert.strictEqual(await bank().catch(() => undefined), undefined);
    await level(3); const q = await bank();
    assert.deepStrictEqual([q.bekend, q.max, q.tinker], [4, 2, null]);
  });
  it('kent alleen plannen die bestaan, tot je maximum, en alleen jij mag eraan zitten', async () => {
    const vreemd = await speler(maat), ik = await speler(art);
    assert.strictEqual((await K({ m: 'PUT', b: { plannen: ['Bag of Holding'] } }, vreemd)).status, 403);
    assert.strictEqual((await bouw('Bag of Holding', {}, vreemd)).status, 403);
    assert.strictEqual((await tinker({ wat: 'leeg', id: 'x' }, vreemd)).status, 403);
    assert.strictEqual((await K({ m: 'PUT', b: { plannen: ['Zwaard van Niks'] } })).status, 400);
    const vier = ['Bag of Holding', 'Weapon +1', 'Wand of Web', 'Goggles of Night'];
    assert.strictEqual((await K({ m: 'PUT', b: { plannen: [...vier, 'Sending Stones'] } })).status, 400);
    assert.strictEqual((await K({ m: 'PUT', b: { plannen: vier } }, ik)).status, 200);
    assert.strictEqual((await req(server, 'GET', '/api/werkbank/plannen', null)).status, 403);
    assert.strictEqual((await req(server, 'PUT', `/api/characters/${maat}/klassekracht/werkbank`, { plannen: [] }, dm)).status, 409);
  });
  it('legt het voorwerp echt in de Boedel, met charges en Attunement', async () => {
    const s = ioClient(`http://localhost:${server.address().port}`, { transports: ['polling'], forceNew: true, extraHeaders: { Cookie: dm } });
    await new Promise(r => s.on('connect', r));
    const melding = new Promise(r => { s.once('klasse:updated', r); setTimeout(() => r(null), 1500); });
    assert.strictEqual((await bouw('Wand of Web', { attune: true })).status, 200);
    const m = await melding; s.close();
    assert.strictEqual(m?.woord, 'Wand of Web', 'de tafel hoort het');
    assert.deepStrictEqual([m.blauwdruk.wat, m.blauwdruk.naam, m.blauwdruk.rariteit, m.blauwdruk.maker, m.blauwdruk.model], ['bouw', 'Wand of Web', 'Uncommon', 'Tibbe Klepel', 'Alpha']);
    const id = WB.itemId(art, 'Wand of Web'), g = staat().groups.groep1;
    assert.ok(JSON.stringify(g.itemOwners[id]).includes(art));
    assert.strictEqual(g.itemCharges[art][id], 7);
    assert.deepStrictEqual(g.attunement[art], [id]);
    assert.strictEqual(g.visibility[id], 'visible');
    assert.strictEqual((await bouw('Wand of Web')).status, 409, 'van elk plan maar één');
  });
  it('kijkt op proef alleen of het mag', async () => {
    const voor = JSON.stringify([staat(), kaarten()]), ik = await speler(art);
    assert.deepStrictEqual((await bouw('Goggles of Night', { proef: true }, ik)).body, { ok: true, proef: true });
    assert.strictEqual(JSON.stringify([staat(), kaarten()]), voor, 'er is niets bewaard');
    assert.strictEqual((await bouw('Wand of Web', { proef: true })).status, 409, 'die staat er al');
    assert.strictEqual((await bouw('Weapon +1', { proef: true })).status, 400, 'eerst een wapen');
  });
  it('zet er een stempel op: wie het maakte, en welk model', async () => {
    const q = await bank(), b = q.gebouwd[0];
    assert.strictEqual(q.maker, 'Tibbe Klepel');
    assert.strictEqual(b.model, 'Alpha');
    assert.match(b.rariteit, /uncommon/i);
  });
  it('vraagt bij een wapen eerst welk', async () => {
    assert.strictEqual((await bouw('Weapon +1')).status, 400);
    assert.strictEqual((await bouw('Weapon +1', { keuze: 'Boterham' })).status, 400);
    assert.strictEqual((await bouw('Weapon +1', { keuze: 'Battleaxe' })).status, 200);
    assert.deepStrictEqual((await bank()).gebouwd.map(b => b.naam), ['Wand of Web', 'Battleaxe (+1)']);
  });
  it('laat het oudste pas verdwijnen na een ja, ook als een ander het draagt', async () => {
    const id = WB.itemId(art, 'Wand of Web');
    assert.strictEqual((await req(server, 'POST', `/api/items/${id}/geef`, { targetId: maat }, await speler(art))).status, 200);
    assert.strictEqual((await bank()).gebouwd[0].bij, 'Hendrik Staal');
    const nee = await bouw('Bag of Holding');
    assert.deepStrictEqual([nee.status, nee.body.verdwijnt], [409, ['Wand of Web']]);
    const vraag = await bouw('Bag of Holding', { proef: true });
    assert.deepStrictEqual([vraag.status, vraag.body.verdwijnt], [409, ['Wand of Web']], 'ook op proef zegt hij wat er weg gaat');
    assert.strictEqual((await bouw('Bag of Holding', { proef: true, toch: true })).status, 200);
    assert.deepStrictEqual(await wat(), ['Wand of Web', 'Weapon +1'], 'er is nog niets gebeurd');
    assert.strictEqual((await bouw('Bag of Holding', { toch: true })).status, 200);
    assert.deepStrictEqual(await wat(), ['Weapon +1', 'Bag of Holding']);
    const g = staat().groups.groep1;
    assert.strictEqual(g.itemOwners[id], undefined);
    assert.ok(!Object.values(g.itemCharges || {}).some(per => id in per), 'geen achtergebleven charges');
    assert.ok(!(g.attunement[art] || []).includes(id));
    assert.strictEqual(g.visibility[id], 'hidden');
    assert.ok(kaarten().some(k => k.id === id), 'het kaartje blijft bewaard voor de DM');
  });
  it('houdt wat de DM aan het kaartje veranderde als je het opnieuw bouwt', async () => {
    const id = WB.itemId(art, 'Wand of Web'), k = kaarten().find(x => x.id === id);
    assert.strictEqual((await req(server, 'PUT', `/api/entities/voorwerpen/${id}`, { data: { ...k.data, desc: 'Van oma geweest.' } }, dm)).status, 200);
    await bouw('Wand of Web', { toch: true });
    assert.strictEqual(kaarten().filter(x => x.id === id).length, 1);
    assert.strictEqual(kaarten().find(x => x.id === id).data.desc, 'Van oma geweest.');
    assert.deepStrictEqual((await bank()).gebouwd.map(b => [b.plan, b.model]), [['Bag of Holding', 'Alpha'], ['Wand of Web', 'Beta']], 'elk plan telt voor zich');
  });
  it('telt niet meer mee wat de DM terugnam', async () => {
    const id = WB.itemId(art, 'Bag of Holding');
    storage.runInCampaign('grisburgh', () => { const d = storage.readJSON('dm-state.json'); delete d.groups.groep1.itemOwners[id]; storage.writeJSON('dm-state.json', d); });
    assert.deepStrictEqual(await wat(), ['Wand of Web']);
    assert.strictEqual((await bouw('Goggles of Night')).status, 200, 'er is weer een plek vrij');
  });
  it('sleutelt pas vanaf level 6: opladen kost een spell slot en stopt bij vol', async () => {
    const id = WB.itemId(art, 'Wand of Web');
    assert.strictEqual((await tinker({ wat: 'laad', id, slot: 1 })).status, 409);
    await level(7);
    const zet = (f) => storage.runInCampaign('grisburgh', () => { const d = storage.readJSON('dm-state.json'); f(d); storage.writeJSON('dm-state.json', d); });
    zet(d => { d.playerSpellSlots = { ...(d.playerSpellSlots || {}), [art]: { 1: { max: 4, used: 0 }, 2: { max: 3, used: 0 } } }; });
    assert.strictEqual((await tinker({ wat: 'laad', id, slot: 2 })).status, 409, 'zit al vol');
    zet(d => { d.groups.groep1.itemCharges[art][id] = 6; });
    assert.strictEqual((await tinker({ wat: 'laad', id, slot: 2 })).status, 200);
    assert.strictEqual(staat().groups.groep1.itemCharges[art][id], 7);
    assert.strictEqual(staat().playerSpellSlots[art][2].used, 1);
  });
  it('bouwt om op dezelfde plek, één keer per Long Rest', async () => {
    const id = WB.itemId(art, 'Wand of Web');
    assert.strictEqual((await tinker({ wat: 'ombouw', id, plan: 'Goggles of Night' })).status, 409, 'die staat er al');
    assert.strictEqual((await tinker({ wat: 'ombouw', id, plan: 'Weapon +1', keuze: 'Maul' })).status, 200);
    assert.deepStrictEqual((await bank()).gebouwd.map(b => b.naam), ['Maul (+1)', 'Goggles of Night']);
    assert.strictEqual((await tinker({ wat: 'ombouw', id: WB.itemId(art, 'Weapon +1'), plan: 'Bag of Holding' })).status, 409);
  });
  it('trekt leeg voor een verbruikte spell slot, en dat ook één keer', async () => {
    const id = WB.itemId(art, 'Goggles of Night');
    assert.strictEqual((await tinker({ wat: 'leeg', id })).status, 200, 'Uncommon geeft level 2 terug');
    assert.strictEqual(staat().playerSpellSlots[art][2].used, 0);
    assert.deepStrictEqual(await wat(), ['Weapon +1']);
    assert.strictEqual((await tinker({ wat: 'leeg', id: WB.itemId(art, 'Weapon +1') })).status, 409);
    await req(server, 'POST', '/api/party/long-rest', {}, dm);
    const q = await bank();
    assert.deepStrictEqual({ ...q.tinker }, { leeg: true, ombouw: true });
    assert.strictEqual(q.vandaag, 0);
    assert.strictEqual((await tinker({ wat: 'leeg', id: WB.itemId(art, 'Weapon +1') })).status, 409, 'na de rust is er geen verbruikte slot');
  });
  it('haalt het voorwerp weg als je zijn plan vergeet, maar niet zonder te vragen', async () => {
    const r = await K({ m: 'PUT', b: { plannen: ['Bag of Holding'] } });
    assert.deepStrictEqual([r.status, r.body.verdwijnt], [409, ['Weapon +1']]);
    assert.strictEqual((await K({ m: 'PUT', b: { plannen: ['Bag of Holding'], toch: true } })).status, 200);
    assert.deepStrictEqual(await wat(), []);
    assert.strictEqual(staat().groups.groep1.itemOwners[WB.itemId(art, 'Weapon +1')], undefined);
  });
  it('laat het maximum meestijgen met wat je erbij zette', async () => {
    await K({ m: 'PUT', b: { meer: { plannen: 1, items: 2 } } });
    let q = await bank(); assert.deepStrictEqual([q.bekend, q.max], [6, 5]);
    await level(10); q = await bank(); assert.deepStrictEqual([q.bekend, q.max], [7, 6]);
  });
});
