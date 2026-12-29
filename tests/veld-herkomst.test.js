// **Waar komt dit vakje vandaan?**
//
// Op je blad staat "Resistances: Fire, Poison" en nergens staat waaróm. De
// benefits die sinds 8 dec 2026 op de features staan zijn precies dat
// antwoord: elke gave weet in welk vakje hij landt, en `wordtGegeven` weet
// welke features dit personage heeft. Samen is dat per veld een lijstje
// "waarvandaan" — afgeleid, dus niet nog eens opgeslagen.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*(\/\/|\*|\/\*)/.test(r)).join('\n');

describe('De herkomst wordt afgeleid, niet bijgehouden', () => {
  const api = kaal(lees('routes/api.js'));

  it('leest de veldentabel uit geeft.js en schrijft hem niet over', () => {
    assert.match(api, /await import\('\.\.\/public\/js\/geeft\.js'\)/,
      'de server heeft een eigen kopie van de veldentabel — twee waarheden');
    assert.match(api, /G\.BLADVELD\[d\.soort\]/, 'de afleiding gebruikt BLADVELD niet');
    // En nergens een tweede lijst met dezelfde namen.
    assert.ok(!/const _BLADVELD/.test(api), 'er staat alsnog een eigen veldentabel op de server');
  });

  it('telt een gave die pas op een hoger level komt nog niet mee', () => {
    const a = api.indexOf('async function _veldHerkomst');
    const blok = api.slice(a, a + 1200);
    assert.match(blok, /if \(opLevel >= 1 && opLevel > \(g\.bronLevel \?\? g\.level\)\) continue;/,
      'een benefit van level 14 staat al op je blad bij level 3');
  });

  it('markeert een voorwaardelijke gave als zodanig', () => {
    const a = api.indexOf('async function _veldHerkomst');
    const blok = api.slice(a, a + 1200);
    assert.match(blok, /G\.isVoorwaardelijk\(d\) \? \{ mits:/,
      'Rage zijn resistance komt er zonder voorwaarde in te staan');
  });
});

describe('Het merkje verschijnt alleen als er iets te zeggen valt', () => {
  const app = kaal(lees('public/js/app.js'));

  it('bouwt elke rij op het blad uit één plek', () => {
    assert.match(app, /window\._profRijHtml = \(label, veld, plaats, waarde\)/,
      'de rijen staan weer los uitgeschreven');
    // Zeven velden: Armor, Weapons, Tools, Languages, Senses, Resistances,
    // Condition Immunities. Een achtste hoort dezelfde bouwsteen te gebruiken.
    assert.strictEqual((app.match(/window\._profRijHtml\(/g) || []).length, 1, 'de rij wordt op meer plekken gebouwd');
    assert.match(app, /const _naslagRij = [^\n]*window\._profRijHtml\(label, veld, hint/);
    assert.strictEqual((app.match(/ _naslagRij\('/g) || []).length, 7,
      'niet elk vakje gebruikt de gedeelde rij');
  });

  // Het merkje zelf is sinds de ability-kaarten een eigen bouwsteen: twee
  // soorten vakjes gebruiken hem (de tekstrijen en de zes scores), en een
  // tweede kopie zou uit de pas gaan lopen. Deze twee keken daarvóór in
  // `_profRijHtml` en wezen dus naar een functie waar het niet meer staat.
  it('laat het merkje weg als er geen herkomst en geen aantekening is', () => {
    const a = app.indexOf('window._herkomstMerkHtml = ');
    assert.ok(a > 0, 'het merkje heeft geen eigen bouwsteen meer');
    const blok = app.slice(a, a + 900);
    assert.match(blok, /if \(!regels\.length\) return '';/,
      'het merkje staat er altijd — bij een Wizard zou het nooit iets doen');
  });

  it('zet de aantekening van de speler in dezelfde hover', () => {
    const a = app.indexOf('window._herkomstMerkHtml = ');
    const blok = app.slice(a, a + 900);
    assert.match(blok, /Jouw aantekening: \$\{notitie\}/,
      'je eigen woorden staan niet in de hover');
  });

  it('gebruikt dat merkje ook bij de zes ability scores', () => {
    // Die hebben een ander soort vakje (een getal, geen tekstveld) maar
    // dezelfde vraag: welke feature gaf me dit punt?
    assert.match(app, /merk: _merk\(ab, _AB_LABELS\[ab\]\)/,
      'een ability score toont niet waar hij vandaan komt');
  });
});

describe('De aantekening is van de speler', () => {
  const DATA_DIR = path.join(os.tmpdir(), 'grisburgh-herkomst-test');
  let server, io2, dm, held, gid;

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
    gid = (await req('GET', '/api/groups', null, dm)).body.groups.find(g => g.name === 'De Tafel').id;
    held = (await req('POST', '/api/entities/personages',
      { name: 'Wilmer', subtype: 'speler', data: { groep: gid } }, dm)).body.id;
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

  // **De toets die het echt bewijst.** Alle andere lezen broncode; deze zet
  // een benefit op een feature, geeft het personage die class, en kijkt of de
  // route hem in het juiste vakje terugmeldt. Zonder deze zou een route die
  // altijd `{}` teruggeeft er net zo groen uitzien.
  it('wijst een benefit toe aan het vakje waar hij landt', async () => {
    await req('POST', '/api/progression/feature', {
      soort: 'class', bron: 'Barbarian', level: 1, naam: 'ZZZ Proefgave',
      desc: 'Proef.', geeft: [
        { soort: 'resistance', schade: 'Fire' },
        { soort: 'resistance', schade: 'Cold', mits: 'terwijl je raast' },
        { soort: 'zintuig', naam: 'Darkvision', bereik: 60 },
        // Deze komt pas op level 9 en hoort er op level 3 nog niet te staan.
        { soort: 'taal', naam: 'Infernal', level: 9 },
      ],
    }, dm);
    await req('PATCH', `/api/player-profile/${held}`, { klasse: 'Barbarian', level: 3 }, dm);

    const uit = await req('GET', `/api/characters/${held}/veldherkomst`, null, dm);
    assert.strictEqual(uit.status, 200);
    const v = uit.body.velden || {};
    const res = (v.resistances || []).filter(x => x.van === 'ZZZ Proefgave');
    assert.strictEqual(res.length, 2, `${res.length} resistances in het vakje — verwacht 2`);
    assert.ok(res.some(x => /Fire/.test(x.zin) && !x.mits), 'de onvoorwaardelijke ontbreekt');
    assert.ok(res.some(x => /Cold/.test(x.zin) && x.mits === 'terwijl je raast'),
      'de voorwaarde komt niet mee — dan leest hij als altijd geldig');
    assert.ok((v.senses || []).some(x => /Darkvision/.test(x.zin)), 'het zintuig landt niet in Senses');
    assert.ok(!(v.languages || []).some(x => x.van === 'ZZZ Proefgave'),
      'een gave van level 9 staat al op het blad van een personage van level 3');

    await req('POST', '/api/progression/feature/verwijderen',
      { soort: 'class', bron: 'Barbarian', level: 1, naam: 'ZZZ Proefgave' }, dm);
  });

  it('bewaart hem en geeft hem terug bij de herkomst', async () => {
    const put = await req('PUT', `/api/characters/${held}/veldnotitie`,
      { veld: 'languages', tekst: 'Infernal geleerd van Vrouwe Kwartel' }, dm);
    assert.strictEqual(put.status, 200);
    const uit = await req('GET', `/api/characters/${held}/veldherkomst`, null, dm);
    assert.strictEqual(uit.status, 200);
    assert.strictEqual(uit.body.notities.languages, 'Infernal geleerd van Vrouwe Kwartel');
  });

  it('haalt hem weg als je het veld leegmaakt', async () => {
    await req('PUT', `/api/characters/${held}/veldnotitie`, { veld: 'languages', tekst: '  ' }, dm);
    const uit = await req('GET', `/api/characters/${held}/veldherkomst`, null, dm);
    assert.deepStrictEqual(uit.body.notities, {}, 'een lege aantekening blijft als lege regel staan');
  });

  it('laat een ander personage er niet bij', async () => {
    const ander = (await req('POST', '/api/entities/personages',
      { name: 'Rozemarijn', subtype: 'speler', data: { groep: gid } }, dm)).body.id;
    const speler = (await req('POST', '/api/auth/player-login',
      { campagne: 'grisburgh', characterId: ander, password: 'tafel' })).cookie;
    const put = await req('PUT', `/api/characters/${held}/veldnotitie`, { veld: 'languages', tekst: 'x' }, speler);
    assert.strictEqual(put.status, 403, 'een speler kan op het blad van een ander schrijven');
    const kijk = await req('GET', `/api/characters/${held}/veldherkomst`, null, speler);
    assert.strictEqual(kijk.status, 403, 'een speler kan het blad van een ander uitlezen');
  });
});
