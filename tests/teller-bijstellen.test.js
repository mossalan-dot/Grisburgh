// **Een latere feature stelt een bestaande teller bij.**
//
// Advanced Artifice (Artificer 14) verschuift de oplaadregel van Flash of
// Genius (Artificer 7): die stond op een Long Rest en wordt "één terug na een
// Short Rest, alles na een Long Rest". En net zo goed kan het aantal uses
// meegroeien. Allebei langs dezelfde weg: een Uses-benefit met **exact dezelfde
// naam** stelt de rij bolletjes bij in plaats van er een tweede naast te zetten.
//
// Twee dingen worden hier vastgelegd: de nieuwe oplaadwaarde doet wat hij zegt
// (niet helemaal vol, maar één terug), en de naam is in de editor te kiezen in
// plaats van over te typen.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*(\/\/|\*|\/\*)/.test(r)).join('\n');

describe('Eén terug na een Short Rest is een eigen oplaadregel', () => {
  const api = kaal(lees('routes/api.js'));

  it('staat in de lijst die de server aanneemt', () => {
    assert.match(api, /const _GEEFT_TERUG = \[[^\]]*'kort-een'/,
      'de server filtert de waarde weg — dan bewaart de editor hem niet');
  });

  it('is in de editor te kiezen', async () => {
    const G = await import('../public/js/geeft.js');
    const v = G.TERUG_OPTIES.map(o => o.v);
    assert.ok(v.includes('kort-een'), 'de keuzelijst biedt hem niet aan');
    // En de server kent élke waarde uit die lijst: een optie die je kunt kiezen
    // en die daarna stil verdwijnt is erger dan geen optie.
    const m = api.match(/const _GEEFT_TERUG = \[([^\]]*)\]/);
    const opServer = [...m[1].matchAll(/'([a-z-]+)'/g)].map(x => x[1]);
    for (const x of v.filter(Boolean)) {
      assert.ok(opServer.includes(x), `${x} kan gekozen worden maar de server kent hem niet`);
    }
  });

  it('zegt in de zin dat het er één is, niet alles', async () => {
    const G = await import('../public/js/geeft.js');
    const zin = G.deelTekst({ soort: 'bron', naam: 'Flash of Genius', formule: 'mod', ab: 'int', terug: 'kort-een' });
    assert.match(zin, /é[ée]n terug na een Short Rest/i, `de zin zegt het niet: "${zin}"`);
    assert.match(zin, /Long Rest/, 'de Long Rest valt weg uit de zin');
  });
});

describe('De rust geeft er één terug, geen volle rij', () => {
  const DATA_DIR = path.join(os.tmpdir(), 'grisburgh-teller-test');
  let server, io2, dm, held;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../lib/media-usage', '../routes/api', '../routes/auth']) {
      delete require.cache[require.resolve(m)];
    }
    const mod = require('../server'); server = mod.server; io2 = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req('POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    await req('POST', '/api/groups', { name: 'De Tafel', password: 'tafel' }, dm);
    const gid = (await req('GET', '/api/groups', null, dm)).body.groups.find(g => g.name === 'De Tafel').id;
    held = (await req('POST', '/api/entities/personages',
      { name: 'Wilmer', subtype: 'speler', data: { groep: gid } }, dm)).body.id;
    // De actieve groep moet die van de speler zijn, anders rust er niemand.
    await req('PUT', '/api/groups/active', { groupId: gid }, dm);
  });

  after(async () => {
    await io2.close();
    await new Promise(r => server.close(r));
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  function req(method, p, body, cookie) {
    return new Promise((resolve, reject) => {
      const data = body ? JSON.stringify(body) : null;
      const r = http.request({ port: server.address().port, path: p, method,
        headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}),
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}) } }, (res) => {
        let buf = '';
        res.on('data', d => { buf += d; });
        res.on('end', () => {
          let uit = null; try { uit = JSON.parse(buf); } catch {}
          resolve({ status: res.statusCode, body: uit, cookie: res.headers['set-cookie']?.[0]?.split(';')[0] });
        });
      });
      r.on('error', reject);
      if (data) r.write(data);
      r.end();
    });
  }

  const stand = async () => (await req('GET', `/api/player-trackers/${held}`, null, dm)).body
    .find(t => t.name === 'Flash of Genius');

  it('haalt er één af bij een Short Rest en vult hem bij een Long Rest', async () => {
    const pad = `/api/player-trackers/${held}`;
    const t = await req('POST', pad, { name: 'Flash of Genius', max: 4, terug: 'kort-een' }, dm);
    assert.strictEqual(t.body.terug, 'kort-een', 'de oplaadregel is niet bewaard');
    await req('PATCH', `${pad}/${t.body.id}`, { current: 3 }, dm);

    const kort = await req('POST', '/api/party/short-rest', {}, dm);
    assert.strictEqual(kort.status, 200);
    assert.strictEqual((await stand()).current, 2, 'een Short Rest hoort er één terug te geven');

    await req('POST', '/api/party/short-rest', {}, dm);
    assert.strictEqual((await stand()).current, 1, 'de tweede Short Rest deed niets');

    const lang = await req('POST', '/api/party/long-rest', {}, dm);
    assert.strictEqual(lang.status, 200);
    assert.strictEqual((await stand()).current, 0, 'een Long Rest hoort hem helemaal te vullen');
  });

  it('laat een gewone Long-Rest-teller met rust bij een Short Rest', async () => {
    const pad = `/api/player-trackers/${held}`;
    const t = await req('POST', pad, { name: 'Alleen Lang', max: 3, terug: 'lang' }, dm);
    await req('PATCH', `${pad}/${t.body.id}`, { current: 2 }, dm);
    await req('POST', '/api/party/short-rest', {}, dm);
    const na = (await req('GET', pad, null, dm)).body.find(x => x.name === 'Alleen Lang');
    assert.strictEqual(na.current, 2, 'een Short Rest raakte een teller die alleen op een Long Rest terugkomt');
  });

  it('stelt dezelfde naam bij in plaats van een tweede rij — ook de oplaadregel', async () => {
    const pad = `/api/player-trackers/${held}`;
    const een = await req('POST', pad, { name: 'Flash of Genius', max: 4, terug: 'lang' }, dm);
    await req('PATCH', `${pad}/${een.body.id}`, { current: 2 }, dm);
    // Dít is Advanced Artifice: zelfde naam, zelfde aantal, andere rust.
    const twee = await req('POST', pad, { name: 'Flash of Genius', max: 4, terug: 'kort-een' }, dm);
    assert.strictEqual(twee.body.id, een.body.id, 'er is een tweede rij bolletjes bijgekomen');
    assert.strictEqual(twee.body.terug, 'kort-een', 'de oplaadregel groeide niet mee');
    assert.strictEqual(twee.body.current, 2, 'wat verbruikt was is kwijtgeraakt');
  });
});

describe('De naam van een teller is te kiezen, niet over te typen', () => {
  const rv = kaal(lees('public/js/render-vaardigheden.js'));

  it('biedt bestaande tellernamen aan bij een Uses-benefit', () => {
    const a = rv.indexOf('function _geeftSuggesties(');
    const blok = rv.slice(a, rv.indexOf('function _tellerNamen('));
    assert.match(blok, /d\.soort === 'bron' && sleutel === 'naam'/,
      'het naamveld van een teller biedt niets aan — dan moet je de naam foutloos overtypen');
  });

  // De functie zelf uit de module knippen en draaien, in plaats van op zijn
  // broncode te matchen: een toets die naar letterlijke tekst zoekt gaat stuk
  // op een herschrijving die niets verandert, en slaagt op een herschrijving
  // die wél iets verandert. Zelfde truc als `tests/vaardigheden-tabellen.test.js`.
  const draai = (alle, edit) => {
    const a = rv.indexOf('function _tellerNamen()');
    assert.ok(a > 0, '_tellerNamen staat er niet');
    let diep = 0, eind = a;
    for (let i = rv.indexOf('{', a); i < rv.length; i++) {
      if (rv[i] === '{') diep++;
      else if (rv[i] === '}') { diep--; if (!diep) { eind = i + 1; break; } }
    }
    const vm = require('node:vm');
    const ctx = { _all: alle, _edit: edit };
    vm.createContext(ctx);
    return vm.runInContext(`${rv.slice(a, eind)}; _tellerNamen();`, ctx);
  };

  const ALLE = [
    { bron: 'Artificer', naam: 'Flash of Genius',
      geeft: [{ soort: 'bron', naam: 'Flash of Genius', formule: 'mod' }] },
    { bron: 'Artificer', naam: 'Magical Tinkering', geeft: [{ soort: 'hp', bedrag: 1 }] },
    { bron: 'Cleric', naam: 'Channel Divinity',
      geeft: [{ soort: 'bron', naam: 'Channel Divinity', bedrag: '2' }] },
    { bron: 'Cleric', naam: 'Nog Een',
      geeft: [{ soort: 'bron', naam: 'Channel Divinity', bedrag: '3' }] },
    { bron: 'Artificer', naam: 'Advanced Artifice', geeft: [] },
  ];

  it('zet de tellers van dezelfde class vooraan', () => {
    const uit = draai(ALLE, { bron: 'Artificer', naam: 'Advanced Artifice' });
    assert.strictEqual(uit[0], 'Flash of Genius',
      `de teller van dezelfde class staat niet vooraan: ${JSON.stringify(uit)}`);
    assert.ok(uit.includes('Channel Divinity'), 'de rest hoort er ook bij te staan');
  });

  it('noemt dezelfde naam één keer', () => {
    const uit = draai(ALLE, { bron: 'Cleric', naam: 'Nog Iets' });
    assert.strictEqual(uit.filter(n => n === 'Channel Divinity').length, 1,
      `dezelfde naam staat er ${uit.filter(n => n === 'Channel Divinity').length}× in`);
  });

  it('biedt de feature die je nu bewerkt niet zichzelf aan', () => {
    const uit = draai(ALLE, { bron: 'Artificer', naam: 'Flash of Genius' });
    assert.ok(!uit.includes('Flash of Genius'),
      'je krijgt je eigen teller als suggestie om hem aan zichzelf te koppelen');
  });

  it('kijkt alleen naar Uses-benefits', () => {
    const uit = draai(ALLE, { bron: 'Artificer', naam: 'X' });
    assert.ok(!uit.includes('Magical Tinkering'), 'een benefit die geen teller is staat erbij');
  });
});
