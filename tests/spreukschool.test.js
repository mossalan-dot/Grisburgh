// **Het spreukenboek liep stuk op de school van een spreuk.**
//
// In de bibliotheek is `school` een object (`{name: 'Illusion'}`) en zo kwam
// hij ook in het boek van een speler terecht; `_sbSchoolLabel` deed daar
// `school.charAt(0)` op. Dat gooit, en omdat het midden in de render gebeurt
// komt er niets meer in beeld — je ziet een leeg boek, geen foutmelding.
// Gemeten op productie 30 nov 2026: negen regels met een object, waarvan
// **zeven van Rafaël**: zijn complete spreukenboek.
//
// Drie kanten worden hier bewaakt: de lezer slikt beide vormen, de schrijver
// zet hem om zodat er geen nieuwe bijkomen, en het script trekt recht wat er al
// ligt. Toets de regel **én** zijn bedrading — dat is hier precies waar het
// misging: er stond al een normaliseerder (`_sbSchoolKey`) die beide vormen
// kende, en één regel verder deed het label het alsnog verkeerd.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');
const os   = require('os');
const http = require('http');
const { execFileSync } = require('child_process');

const W = path.join(__dirname, '..');

describe('De school als label', () => {
  // De twee helpers uit app.js knippen en in een vm draaien: de toets hoort op
  // de echte code te staan.
  const helpers = (() => {
    const src = fs.readFileSync(path.join(W, 'public/js/app.js'), 'utf8');
    const van = src.indexOf('function _sbSchoolKey(school) {');
    const tot = src.indexOf('function _sbRibbonMiniSvg');
    assert.ok(van > 0 && tot > van, 'de schoolhelpers staan niet meer waar ze stonden');
    const zand = {};
    vm.runInNewContext(src.slice(van, tot)
      + '\nthis.label = _sbSchoolLabel; this.key = _sbSchoolKey; this.naam = _sbSchoolNaam;', zand);
    return zand;
  })();

  it('leest een school die als object is opgeslagen', () => {
    assert.equal(helpers.label({ name: 'Illusion' }), 'Illusion',
      'dit is de vorm waarop het hele spreukenboek stuk liep');
    assert.equal(helpers.key({ name: 'Illusion' }), 'illusion');
  });

  it('leest er ook een die als string is opgeslagen', () => {
    assert.equal(helpers.label('necromancy'), 'Necromancy');
    assert.equal(helpers.key('Necromancy'), 'necromancy');
  });

  it('valt niet om op leeg of op iets onverwachts', () => {
    for (const v of [null, undefined, '', {}, { naam: '' }]) {
      assert.doesNotThrow(() => helpers.label(v), `label(${JSON.stringify(v)}) gooit`);
      assert.doesNotThrow(() => helpers.key(v), `key(${JSON.stringify(v)}) gooit`);
    }
    assert.equal(helpers.label({}), '');
    assert.equal(helpers.key({}), null);
  });

  it('gebruikt één normaliseerder voor label en sleutel', () => {
    const src = fs.readFileSync(path.join(W, 'public/js/app.js'), 'utf8');
    const van = src.indexOf('function _sbSchoolKey(school) {');
    const blok = src.slice(van, src.indexOf('function _sbRibbonMiniSvg'));
    assert.equal((blok.match(/_sbSchoolNaam\(/g) || []).length, 3,
      'label en sleutel lezen de vorm niet via dezelfde helper — dan lopen ze weer uiteen');
  });
});

describe('De schrijfkant laat er geen nieuwe bijkomen', () => {
  const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-school-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  let server, io, dm, speler;

  function req(method, p, body, cookie) {
    return new Promise((resolve, reject) => {
      const url  = new URL(p, `http://localhost:${server.address().port}`);
      const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname, headers: {} };
      if (body) {
        const json = JSON.stringify(body);
        opts.headers['Content-Type'] = 'application/json';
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

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req('POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    speler = (await req('POST', '/api/entities/personages',
      { name: 'Schoolganger', subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
  });

  after(async () => {
    io?.close?.();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
    delete process.env.GRISBURGH_DATA_DIR;
  });

  it('zet een school die als object binnenkomt om naar een string', async () => {
    await req('POST', `/api/player-spells/${speler}`,
      { index: 'shadow-blade', name: 'Shadow Blade', level: 2, school: { name: 'Illusion' } }, dm);
    const boek = (await req('GET', `/api/player-spells/${speler}`, null, dm)).body;
    const sp = boek.find(s => s.index === 'shadow-blade');
    assert.equal(typeof sp.school, 'string', 'de school komt nog als object in het boek');
    assert.equal(sp.school, 'Illusion');
  });

  it('laat een string ongemoeid', async () => {
    await req('POST', `/api/player-spells/${speler}`,
      { index: 'light', name: 'Light', level: 0, school: 'Evocation' }, dm);
    const boek = (await req('GET', `/api/player-spells/${speler}`, null, dm)).body;
    assert.equal(boek.find(s => s.index === 'light').school, 'Evocation');
  });
});

describe('Het script trekt recht wat er al ligt', () => {
  function draai(spells, args = []) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grisburgh-school-'));
    const camp = path.join(dir, 'campaigns', 'proef');
    fs.mkdirSync(camp, { recursive: true });
    fs.writeFileSync(path.join(camp, 'dm-state.json'), JSON.stringify({ playerSpells: { c1: spells } }));
    fs.writeFileSync(path.join(camp, 'entities.json'),
      JSON.stringify({ personages: [{ id: 'c1', name: 'Rafaël' }] }));
    const uit = execFileSync('node', ['scripts/spreukschool-rechttrekken.js', 'proef', ...args],
      { cwd: W, encoding: 'utf8', env: { ...process.env, GRISBURGH_DATA_DIR: dir } });
    const na = JSON.parse(fs.readFileSync(path.join(camp, 'dm-state.json'), 'utf8'));
    return { uit, spells: na.playerSpells.c1, camp };
  }

  const kapot = [
    { index: 'light', name: 'Light', school: { name: 'Evocation' } },
    { index: 'toll',  name: 'Toll the Dead', school: { name: 'Necromancy' } },
    { index: 'bolt',  name: 'Fire Bolt', school: 'Evocation' },
  ];

  it('schrijft niets in een proefronde, en noemt de speler bij naam', () => {
    const { uit, spells } = draai(kapot);
    assert.match(uit, /Rafaël \(2\)/, 'de uitvoer zegt niet van wie de regels zijn');
    assert.equal(typeof spells[0].school, 'object', 'de proefronde heeft toch geschreven');
  });

  it('zet alleen de objecten om, en laat de strings staan', () => {
    const { spells, camp } = draai(kapot, ['--schrijf']);
    assert.deepEqual(spells.map(s => s.school), ['Evocation', 'Necromancy', 'Evocation']);
    for (const s of spells) assert.equal(typeof s.school, 'string');
    assert.ok(!('_nieuweSchool' in spells[0]), 'het werkveld blijft in de data achter');
    assert.equal(fs.readdirSync(camp).filter(f => f.includes('voor-spreukschool')).length, 1,
      'er staat geen kopie naast — dan is er geen weg terug');
  });

  it('doet niets als er niets te doen is', () => {
    const { uit } = draai([{ index: 'bolt', name: 'Fire Bolt', school: 'Evocation' }], ['--schrijf']);
    assert.match(uit, /Niets te doen/);
  });
});
