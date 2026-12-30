// Een feature die meer dan één wezen oproept: de DM zet ze erop, de speler kiest.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), path = require('path'), fs = require('fs'), vm = require('vm');
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-wezen-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const lees = (n) => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', n), 'utf8');

const req = (server, method, p, body, cookie) => new Promise((ok, fout) => {
  const json = body ? JSON.stringify(body) : '';
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', c => { d += c; }); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } ok({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  }); r.on('error', fout); r.end(json);
});

describe('Een wezen kiezen bij een feature', () => {
  let server, io, dm, sp, id;
  const aanbod = async (geeft) => (await req(server, 'GET', `/api/characters/${id}/summons`, null, sp)).body.aanbod.find(x => x.geeft === geeft);
  const feature = (naam, level, oproep) => req(server, 'POST', '/api/progression/feature', { soort: 'class', bron: 'Wizard', level, naam, desc: 'x', geeft: [{ soort: 'oproep', ...oproep }] }, dm);
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    id = (await req(server, 'POST', '/api/entities/personages', { name: 'Oproeper', subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
    await req(server, 'PATCH', `/api/player-profile/${id}`, { klasse: 'Wizard', level: 3 }, dm);
    sp = (await req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: id })).cookie;
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('bewaart de wezens zonder dubbele, en de naam blijft de eerste', async () => {
    const r = await feature('Menagerie', 2, { naam: 'Owl', vormen: ['Owl', 'Cat', 'Cat', ' ', 'Bat'] });
    assert.deepEqual(r.body.regel.geeft[0], { soort: 'oproep', naam: 'Owl', vormen: ['Owl', 'Cat', 'Bat'] });
    assert.equal((await feature('Uil', 2, { naam: 'Owl', vormen: ['Owl'] })).body.regel.geeft[0].vormen, undefined, 'één wezen is geen keuze');
  });
  it('laat de speler kiezen, elk wezen met zijn eigen cijfers', async () => {
    const a = await aanbod('Menagerie'); assert.equal(a.naam, 'Menagerie'); assert.deepEqual(a.vormen.map(v => v.naam), ['Owl', 'Cat', 'Bat']);
    assert.ok(a.vormen.every(v => v.bekend && v.statblok.ac)); assert.notDeepEqual(a.vormen[0].statblok, a.vormen[1].statblok);
    const r = await req(server, 'POST', `/api/characters/${id}/summons`, { metgezelId: a.id, vorm: 'Cat' }, sp);
    assert.equal(r.status, 201, JSON.stringify(r.body)); assert.equal(r.body.summon.vorm, 'Cat'); assert.match(r.body.summon.statblock.type, /beast/i);
    assert.equal((await req(server, 'POST', `/api/characters/${id}/summons`, { metgezelId: a.id, vorm: 'Dragon' }, sp)).status, 409);
  });
  it('houdt een feature met één wezen zoals hij was', async () => { const a = await aanbod('Uil'); assert.equal(a.naam, 'Owl'); assert.equal(a.vormen.length, 1); });
  it('geeft nog niets voor een level dat je niet hebt', async () => { await feature('Later', 9, { naam: 'Owl', vormen: ['Owl', 'Cat'] }); assert.equal(await aanbod('Later'), undefined); });
});

describe('De knop op de feature', () => {
  const laad = (aanbod) => {
    const window = { icon: () => '', _lastCharId: 'a', app: { openModal: (t, s, h) => { window.html = h; } } }, uit = {};
    vm.runInNewContext(`${lees('summons.js').replace(/^import .*$/gm, '').replace(/^export /gm, '')}; uit.S = window.summons;`, { window, uit, document: { getElementById: () => null }, api: { get: async () => ({ summons: [], aanbod }) } });
    return { S: uit.S, window };
  };
  const pc = { id: 'pc', naam: 'Primal Companion', geeft: 'Primal Companion', soort: 'feature', vormen: ['Land', 'Sea'].map(naam => ({ naam })) };
  const kaart = { id: 'k', naam: 'Menagerie', geeft: 'Menagerie', soort: 'kaart', vormen: [{ naam: 'Owl', bekend: true, statblok: { ac: '11', hp: '1 (1d4)' } }, { naam: 'Cat', bekend: true, statblok: { ac: '12', hp: '2 (1d4)' } }] };
  it('vindt ook een meegeleverde feature, maar geen spell met dezelfde naam', async () => {
    const { S } = laad([{ ...pc, soort: 'spreuk', geeft: 'Find Familiar' }, pc]); await S.laad('a');
    assert.equal(S.vanFeature('primal companion').id, 'pc'); assert.equal(S.vanFeature('Find Familiar'), null);
  });
  it('opent het goede aanbod, op wezen én op feature', async () => {
    for (const [w, via] of [['Owl', 'Menagerie'], ['', 'Menagerie'], ['Cat', 'Menagerie']]) { const { S, window } = laad([pc, kaart]); await S.roepOpVanKaart(w, via); assert.match(window.html, /_roep\('k'\)/, `${w}`); }
  });
  it('begint met de cijfers van het eerste wezen, of dat van de vorige keer', async () => {
    const een = laad([kaart]); await een.S.roepOpVanKaart('', 'Menagerie'); assert.match(een.window.html, /AC 11[\s\S]*Welk wezen|Welk wezen[\s\S]*AC 11/); assert.match(een.window.html, /value="1" placeholder="bv\. 30"/);
    const weer = laad([{ ...kaart, onthouden: { vorm: 'Cat' } }]); await weer.S.roepOpVanKaart('', 'Menagerie'); assert.match(weer.window.html, /value="Cat" selected/); assert.match(weer.window.html, /AC 12/);
  });
  it('staat niet op een feature die je nog niet hebt', () => { const s = lees('render-progressie.js'); assert.match(s, /const oproepHtml = \(vergrendeld \? \[\] :/); });
});

describe('De editor van de DM', () => {
  it('zet er een wezen bij, haalt er een weg, en laat het aantal staan', () => {
    const s = lees('render-vaardigheden.js'), i = s.indexOf('const _oproepNamen ='), j = s.indexOf('  oproepZet(naam, weg) {'), k = {
      _edit: { tags: [], geeft: [{ soort: 'worp', wat: 'x' }, { soort: 'oproep', naam: 'Owl', aantal: 2 }] }, _editorLees() {}, _editorHerteken() {}, TAGS: [{ v: 'summon' }], tagsVan: (e) => e.tags || [] };
    k._geeftLijst = () => k._edit.geeft;
    vm.createContext(k); vm.runInContext(`${s.slice(i, s.indexOf('\n};', i) + 3)}; zet = ({ ${s.slice(j, s.indexOf('\n  },', j) + 5)} }).oproepZet;`, k);
    const nu = () => JSON.parse(JSON.stringify(k._edit.geeft));
    k.zet('Cat'); assert.deepEqual(nu()[1], { soort: 'oproep', naam: 'Owl', aantal: 2, vormen: ['Owl', 'Cat'] }); assert.deepEqual([...k._edit.tags], ['summon']);
    k.zet(null, 'Owl'); assert.deepEqual(nu()[1], { soort: 'oproep', naam: 'Cat', aantal: 2 });
    k.zet(null, 'Cat'); assert.deepEqual(nu(), [{ soort: 'worp', wat: 'x' }]);
  });
});
