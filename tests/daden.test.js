const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), path = require('path'), fs = require('fs'), vm = require('vm');
const DAAD = require('../lib/daden');

// Wat een speler op zijn beurt kiest, en wat daarvan in het gevechtsverslag komt.
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-daden-${Date.now()}-${Math.random().toString(36).slice(2)}`);

function req(server, method, p, body, cookie) {
  return new Promise((resolve, reject) => {
    const url  = new URL(p, `http://localhost:${server.address().port}`);
    const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname + url.search, headers: {} };
    if (body) {
      const json = JSON.stringify(body);
      opts.headers['Content-Type']   = 'application/json';
      opts.headers['Content-Length'] = Buffer.byteLength(json);
    }
    if (cookie) opts.headers['Cookie'] = cookie;
    const r = http.request(opts, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        const sc = res.headers['set-cookie'];
        let parsed; try { parsed = JSON.parse(data); } catch { parsed = data; }
        resolve({ status: res.statusCode, body: parsed, cookie: sc ? sc[0].split(';')[0] : cookie });
      });
    });
    r.on('error', reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

describe('Daden: de regels', () => {
  const p = (id, initiative, type = 'player') => ({ id: `c${id}`, name: id, entityId: type === 'player' ? id : null, type, initiative });
  const vers = () => ({ active: true, round: 2, currentTurn: 0, combatants: [p('a', 20), p('g', 15, 'monster'), p('h', 15, 'monster'), p('b', 10)] });
  const slag = (deel, worp, naam = 'Axe') => DAAD.schoon({ soort: 'attack', naam, deel, worp, type: 'Slashing' });

  it('telt beurten precies als het scherm', () => {
    const c = {};
    vm.runInNewContext(`${fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'beurt-regels.js'), 'utf8').replace(/^export /gm, '')}; this.beurtStand = beurtStand;`, c);
    for (const id of ['a', 'b', 'z']) for (let round = 1; round < 4; round++) for (let currentTurn = 0; currentTurn < 4; currentTurn++) {
      const g = { ...vers(), round, currentTurn }; assert.strictEqual(DAAD.beurtNr(g, id) ?? 0, c.beurtStand(g, id).nr, `${id} ${round}.${currentTurn}`);
    }
  });
  it('een attack roll en de damage erna zijn samen één daad', () => {
    const g = vers();
    DAAD.voeg(g, 'a', slag('raak', 17)); assert.match(DAAD.voeg(g, 'a', slag('damage', 9)).regel, /9 Slashing damage/);
    DAAD.voeg(g, 'a', slag('damage', 5)); DAAD.voeg(g, 'a', slag('raak', 3, 'Bow'));
    assert.deepStrictEqual(g.daden.map(d => [d.naam, d.raak, d.damage]), [['Axe', 17, 9], ['Axe', null, 5], ['Bow', 3, null]]);
    g.round = 3; DAAD.voeg(g, 'a', slag('damage', 4, 'Bow')); assert.strictEqual(g.daden.length, 4, 'niet bij een slag uit een vorige beurt');
  });
  it('neemt niets aan wat het niet kent', () => {
    for (const x of [null, {}, { soort: 'attack' }, { soort: 'kracht', naam: 'Rage' }, { soort: 'raar', naam: 'x' }]) assert.strictEqual(DAAD.schoon(x), null);
    const d = DAAD.schoon({ soort: 'spell', naam: 'x'.repeat(200), vak: 'nee', level: 40, worp: '5000' });
    assert.deepStrictEqual([d.naam.length, d.vak, d.level, d.worp], [60, 'actie', 9, null]);
  });
  it('alleen je eigen melding mag weer weg, en zijn regel in het log gaat mee', () => {
    const g = vers(), a = DAAD.voeg(g, 'a', slag('raak', 17)).daad; DAAD.voeg(g, 'a', { soort: 'kracht', naam: 'Rage', vak: 'bonus' });
    g.log = [{ text: 'Axe', daad: a.id }, { text: 'Rage' }];
    assert.strictEqual(DAAD.haalWeg(g, 'b', a.id), false); assert.strictEqual(DAAD.haalWeg(g, 'a', g.daden[1].id), false, 'een use krijg je niet terug');
    assert.strictEqual(DAAD.haalWeg(g, 'a', a.id), true); assert.deepStrictEqual([g.daden.length, g.log.map(r => r.text)], [1, ['Rage']]);
  });
  it('het verslag telt per speler, zonder worpen', () => {
    const g = vers(); for (const n of [17, 4]) DAAD.voeg(g, 'a', slag('raak', n)); DAAD.voeg(g, 'b', DAAD.schoon({ soort: 'spell', naam: 'Fireball', level: 3 }));
    assert.deepStrictEqual(DAAD.verslag(g), [{ id: 'a', naam: 'a', keer: [{ naam: 'Axe', soort: 'attack', n: 2 }] }, { id: 'b', naam: 'b', keer: [{ naam: 'Fireball', soort: 'spell', n: 1 }] }]);
  });
});

describe('Daden: van keuze tot verslag', () => {
  let server, io, dm; const id = {}, ck = {};
  const gevecht = async (als = dm) => (await req(server, 'GET', '/api/combat', null, als)).body;
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    for (const [k, naam, klasse] of [['a', 'Hendrik Staal', 'Fighter'], ['b', 'Lyra Snaarzang', 'Barbarian']]) {
      id[k] = (await req(server, 'POST', '/api/entities/personages', { name: naam, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
      await req(server, 'PATCH', `/api/player-profile/${id[k]}`, { klasse, level: 5 }, dm);
      await req(server, 'PATCH', `/api/player-hp/${id[k]}`, { current: 20, max: 40, temp: 6 }, dm);
    }
    const pw = (await req(server, 'GET', '/api/groups', null, dm)).body.groups.find(g => g.id === 'groep1').password;
    for (const k of ['a', 'b']) ck[k] = (await req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: id[k], password: pw })).cookie;
    await req(server, 'POST', '/api/akte/actief', { key: 'h1', num: 1, title: 'Eén', groupId: 'groep1' }, dm);
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('buiten een gevecht wordt er niets bewaard', async () => assert.strictEqual((await req(server, 'POST', '/api/combat/daad', { soort: 'attack', naam: 'Axe' }, ck.a)).status, 409));
  it('een speler ziet zijn eigen keuzes, niet die van een ander en niet het log', async () => {
    for (const [k, i] of [['a', 15], ['b', 12]]) await req(server, 'POST', '/api/combat/combatant', { name: k === 'a' ? 'Hendrik Staal' : 'Lyra Snaarzang', entityId: id[k], type: 'player', initiative: i, hp: 20, maxHp: 40 }, dm);
    await req(server, 'POST', '/api/combat/combatant', { name: 'Goblin', type: 'monster', initiative: 5, hp: 7, maxHp: 7 }, dm);
    await req(server, 'POST', '/api/combat/start', {}, dm);
    assert.strictEqual((await req(server, 'POST', '/api/combat/daad', { soort: 'attack', naam: 'Axe', deel: 'raak', worp: 20, nat: 20 }, ck.a)).status, 200);
    assert.strictEqual((await req(server, 'POST', '/api/characters/' + id.b + '/rage', {}, ck.b)).status, 200);
    const a = await gevecht(ck.a), alles = await gevecht();
    assert.deepStrictEqual([a.daden.map(d => d.naam), a.log], [['Axe'], undefined]);
    assert.deepStrictEqual(alles.daden.map(d => [d.naam, d.vak]), [['Axe', 'actie'], ['Rage', 'bonus']]);
    assert.ok(alles.log.some(r => r.text === 'Hendrik Staal: Axe, Natural 20'));
  });
  it('een beurtwissel van de DM laat de keuzes staan', async () => {
    await req(server, 'PUT', '/api/combat', { currentTurn: 1, daden: [] }, dm); assert.strictEqual((await gevecht()).daden.length, 2);
  });
  it('een drankje geneest ook de token, en Temporary HP overleeft een klap', async () => {
    const it = (await req(server, 'POST', '/api/entities/voorwerpen', { name: 'Potion of Healing', data: { itemType: 'Potion', healing: '2d4+2' } }, dm)).body.id;
    const r = await req(server, 'POST', `/api/items/${it}/gebruik`, { characterId: id.a }, dm); assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const c = (await gevecht()).combatants, ik = c.find(x => x.entityId === id.a); assert.strictEqual(ik.hp, 20 + r.body.heal);
    await req(server, 'PUT', `/api/combat/combatant/${c.find(x => x.type === 'monster').id}`, { hp: 3 }, dm);
    const hp = (await req(server, 'GET', `/api/player-hp/${id.a}`, null, dm)).body; assert.deepStrictEqual([hp.current, hp.temp], [20 + r.body.heal, 6]);
  });
  it('en na afloop leest de party het terug, zonder de worpen', async () => {
    await req(server, 'DELETE', '/api/combat', null, dm);
    const v = (await req(server, 'GET', '/api/archief', null, ck.a)).body.sessieLog.at(-1);
    assert.deepStrictEqual(v.gevecht.daden.map(d => [d.naam, d.keer.map(k => `${k.naam} ${k.n}`)]), [['Hendrik Staal', ['Axe 1', 'Potion of Healing 1']], ['Lyra Snaarzang', ['Rage 1']]]);
    assert.ok(!JSON.stringify(v).includes('Natural 20')); assert.strictEqual(v.logDm, undefined);
  });
});
