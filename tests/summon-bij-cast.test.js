// **Een slot afvinken ís casten — ook als de spreuk iets oproept.**
//
// De app deed bij het casten al iets met het **voorwerp** dat een spreuk
// achterlaat (`_sbOproepBijCast`), maar niets met de **metgezel**. Wie Summon
// Beast castte, vinkte zijn slot af en moest daarna zelf naar het
// Summons-blok; dat de spreuk een Bestial Spirit oproept wist de app allang
// (`_metgezel`, uit metgezellen.json) en zei hij alleen als wegwijzer.
//
// En het slotniveau: dat is het enige moment waarop de app het weet. De
// getallen van een spirit hangen eraan ("AC 11 + the spell's level"), dus het
// gaat mee naar het oproepvenster en wordt bij de summon bewaard.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*(\/\/|\*|\/\*)/.test(r)).join('\n');

describe('Casten biedt de oproep aan', () => {
  const app = kaal(lees('public/js/app.js'));
  const sm  = kaal(lees('public/js/summons.js'));

  it('kijkt bij het afvinken of de spreuk een metgezel heeft', () => {
    assert.match(app, /function _sbSummonBijCast\(lvl\)/, 'er gebeurt niets bij het casten');
    assert.match(app, /if \(cast\) _sbSummonBijCast\(lvl\);/,
      'het aanbod hangt niet aan het afvinken');
    const a = app.indexOf('function _sbSummonBijCast(lvl)');
    const blok = app.slice(a, a + 1200);
    assert.match(blok, /spell\?\._metgezel\?\.naam/, 'hij kijkt niet naar de metgezel van de spreuk');
  });

  it('biedt aan en doet het niet uit zichzelf', () => {
    // Een venster dat opengaat terwijl je in een gevecht een bolletje afvinkt
    // staat in de weg; en er valt nog iets te kiezen (de gedaante).
    const a = app.indexOf('function _sbSummonBijCast(lvl)');
    const blok = app.slice(a, a + 1200);
    assert.match(blok, /_showToast/, 'er wordt niets aangeboden');
    assert.ok(!/api\.post\(`\/characters\/\$\{[^}]+\}\/summons`/.test(blok),
      'hij roept hem meteen op, zonder dat je een gedaante koos');
  });

  it('geeft het slotniveau door aan het venster', () => {
    const a = app.indexOf('function _sbSummonBijCast(lvl)');
    const blok = app.slice(a, a + 1200);
    assert.match(blok, /roepOpMetSlot\?\.\([^,]+, *Number\(lvl\)/,
      'het slot gaat niet mee — dan weet niemand meer met welk slot hij geroepen is');
    assert.match(sm, /function kies\(metgezelId, slot = null\)/, 'het venster kent geen slot');
    assert.match(sm, /\.\.\.\(_slotNiveau \? \{ slot: _slotNiveau \} : \{\}\)/,
      'het slot wordt niet meegestuurd bij het oproepen');
  });
});

describe('De zin met zijn formule komt mee, ongewijzigd', () => {
  const api = kaal(lees('routes/api.js'));

  it('toont alleen een statblokregel waar een formule in staat', () => {
    const a = api.indexOf('function _formuleZin(');
    assert.ok(a > 0, 'de helper staat er niet');
    const blok = api.slice(a, a + 600);
    assert.match(blok, /_FORMULE\.test\(t\)/, 'elke AC en HP wordt herhaald, ook een kaal getal');
    // En hij rekent niets uit: proza ontleden tot een getal op een token is
    // precies wat we niet doen.
    assert.ok(!/parseInt|Number\(/.test(blok), 'hij probeert er een getal van te maken');
  });

  it('hangt hem aan het aanbod', () => {
    assert.match(api, /formuleZin: _formuleZin\(/, 'het aanbod draagt de zin niet');
  });

  // **De regel klopte, de bedrading niet.** De eerste versie keek naar de
  // gedaante en naar een gekoppeld kaartje — maar een spirit heeft geen van
  // beide; hij staat als *Bestial Spirit* in het bestiarium, en dáár staat
  // zijn formule. Gemeten op productie: de zin bleef leeg bij precies de
  // wezens waarvoor hij bedoeld is.
  // **En hij leest het genest.** `monsters.json` bewaart het statblok onder
  // `statblock`, maar `_wezenOpNaam` geeft bij een eigen monster het hele
  // object terug als "statblock" — dus `sb.ac` bestaat daar niet. Die valkuil
  // staat in CLAUDE.md en heeft een eigen helper (`_monsterStatblok`); zonder
  // die kwam er bij geen enkele spirit een zin uit. Twee keer gemeten op
  // productie voordat dit klopte.
  it('leest een statblok dat genest is opgeslagen', () => {
    const a = api.indexOf('function _formuleZin(');
    const blok = api.slice(a, a + 700);
    assert.match(blok, /const sb = _monsterStatblok\(ruw\);/,
      'hij leest het monster plat — dan vindt hij ac en hp niet');
  });

  it('kijkt ook naar het wezen dat zo heet', () => {
    assert.match(api, /_formuleZin\(eigen\?\.statblock \|\| _wezenOpNaam\(c\.naam\)\?\.statblock/,
      'een spirit zonder gedaantes en zonder kaartje levert geen formulezin op');
  });
});

describe('Het slot wordt bij de summon bewaard', () => {
  const DATA_DIR = path.join(os.tmpdir(), 'grisburgh-summonslot-test');
  let server, io2, dm;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../lib/media-usage', '../routes/api', '../routes/auth']) {
      delete require.cache[require.resolve(m)];
    }
    const mod = require('../server'); server = mod.server; io2 = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req('POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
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

  let held;
  before(async () => {
    await req('POST', '/api/groups', { name: 'De Tafel', password: 'tafel' }, dm);
    const gid = (await req('GET', '/api/groups', null, dm)).body.groups.find(g => g.name === 'De Tafel').id;
    held = (await req('POST', '/api/entities/personages',
      { name: 'Wilmer', subtype: 'speler', data: { groep: gid } }, dm)).body.id;
    // Find Familiar in zijn boek: anders staat de Familiar niet in zijn aanbod.
    await req('POST', `/api/player-spells/${held}`,
      { index: 'find-familiar', name: 'Find Familiar', level: 1, school: 'Conjuration' }, dm);
  });

  it('bewaart met welk slot hij geroepen is', async () => {
    const aanbod = await req('GET', `/api/characters/${held}/summons`, null, dm);
    const def = (aanbod.body?.aanbod || []).find(x => x.id === 'familiar');
    assert.ok(def, 'de Familiar staat niet in zijn aanbod — dan toetst de rest niets');

    const r = await req('POST', `/api/characters/${held}/summons`,
      { metgezelId: 'familiar', vorm: 'Owl', slot: 3 }, dm);
    assert.strictEqual(r.status, 201, JSON.stringify(r.body));
    const na = await req('GET', `/api/characters/${held}/summons`, null, dm);
    const s = (na.body?.summons || [])[0];
    assert.ok(s, 'hij staat niet in de lijst');
    assert.strictEqual(s.slot, 3, 'het slotniveau is niet bewaard');
  });

  it('laat een onmogelijk slotniveau weg in plaats van het te bewaren', async () => {
    const r = await req('POST', `/api/characters/${held}/summons`,
      { metgezelId: 'familiar', vorm: 'Cat', slot: 99 }, dm);
    assert.strictEqual(r.status, 201);
    const na = await req('GET', `/api/characters/${held}/summons`, null, dm);
    const s = (na.body?.summons || []).find(x => x.vorm === 'Cat');
    assert.ok(s, 'hij staat niet in de lijst');
    assert.strictEqual(s.slot, undefined, 'een slot van 99 wordt bewaard');
  });
});
