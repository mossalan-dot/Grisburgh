// **De attunement-grens was een zin in het lexicon.**
//
// Attunement bestond als badge per voorwerp in `localStorage`: geen teller,
// geen grens, geen serverstand — en de enige plek waar "ten hoogste drie"
// stond was een tooltip. Vier features veranderen dat getal (Magic Item Adept
// 4, Advanced Artifice 5, Magic Item Master 6, Use Magic Device 4), en voor
// een Artificer van 14 was die tooltip dus onwaar.
//
// Drie dingen worden hier vastgelegd: de grens volgt uit je features, de stand
// hangt aan het personage en niet aan de browser, en een verwijderd voorwerp
// laat geen slot achter.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const pc = require('../lib/personage-concept.js');

const PROG = { classes: {
  Artificer: { levels: {
    10: [{ name: 'Magic Item Adept',  desc: '', geeft: [{ soort: 'attunement', bedrag: 4 }] }],
    14: [{ name: 'Advanced Artifice', desc: '', geeft: [{ soort: 'attunement', bedrag: 5 }] }],
    18: [{ name: 'Magic Item Master', desc: '', geeft: [{ soort: 'attunement', bedrag: 6 }] }],
  } },
  Rogue: { levels: { 1: [{ name: 'Expertise', desc: '' }] }, subclasses: {
    Thief: { levels: { 13: [{ name: 'Use Magic Device', desc: '', geeft: [{ soort: 'attunement', bedrag: 4 }] }] } },
  } },
} };

describe('De grens volgt uit je features', () => {
  it('is drie zonder iets dat hem verhoogt', () => {
    assert.strictEqual(pc.attunementMax({ klasse: 'Rogue', level: 5 }, PROG), 3);
    assert.strictEqual(pc.ATTUNEMENT_STANDAARD, 3);
  });

  it('schuift op het level waarop de feature komt, niet eerder', () => {
    assert.strictEqual(pc.attunementMax({ klasse: 'Artificer', level: 9 }, PROG), 3);
    assert.strictEqual(pc.attunementMax({ klasse: 'Artificer', level: 10 }, PROG), 4);
    assert.strictEqual(pc.attunementMax({ klasse: 'Artificer', level: 14 }, PROG), 5);
    assert.strictEqual(pc.attunementMax({ klasse: 'Artificer', level: 18 }, PROG), 6);
  });

  it('neemt de hoogste en telt niet op', () => {
    // Een Artificer van 18 heeft alle drie de features. Optellen zou 4+5+6
    // zijn; het boek zegt "up to six".
    assert.strictEqual(pc.attunementMax({ klasse: 'Artificer', level: 20 }, PROG), 6);
  });

  it('telt ook een subclass mee', () => {
    const zonder = pc.attunementMax({ klasse: 'Rogue', level: 13 }, PROG);
    const met    = pc.attunementMax({ klasse: 'Rogue', level: 13, subclass: 'Thief' }, PROG);
    assert.strictEqual(zonder, 3, 'een Rogue zonder Thief hoort op drie te staan');
    assert.strictEqual(met, 4, 'Use Magic Device verhoogt de grens niet');
  });

  it('kijkt naar het level van een benefit die er zelf een draagt', () => {
    const prog = { classes: { Druid: { levels: {
      2: [{ name: 'Iets', desc: '', geeft: [{ soort: 'attunement', bedrag: 5, level: 11 }] }],
    } } } };
    assert.strictEqual(pc.attunementMax({ klasse: 'Druid', level: 5 }, prog), 3,
      'een benefit die pas op 11 komt telt al mee op 5');
    assert.strictEqual(pc.attunementMax({ klasse: 'Druid', level: 11 }, prog), 5);
  });
});

describe('De stand hangt aan het personage, niet aan de browser', () => {
  const app = lees('public/js/app.js');

  it('leest hem niet meer uit localStorage', () => {
    assert.ok(!/attSlots_/.test(app),
      'de attunement-stand wordt nog uit localStorage gelezen — dan verschilt hij per browser');
  });

  it('en de grens staat niet meer hardcoded op drie', () => {
    const a = app.indexOf('player-dash-section--attunement');
    assert.ok(a > 0, 'het attunement-paneel staat er niet meer');
    const blok = app.slice(a - 2200, a + 1200);
    assert.ok(!/\$\{attItems\.length\}\/3/.test(blok), 'de teller zegt altijd "/3"');
    assert.match(blok, /\$\{attItems\.length\}\/\$\{max\}/, 'de teller leest de grens niet');
  });

  // **De volgorde binnen het blok telt.** De aanroep die de aangevulde slots
  // wegschrijft stond vóór de regel die `_attBewaar` definieert — allebei in
  // hetzelfde IIFE — dus deed hij op de eerste render niets: het scherm toonde
  // drie gevulde slots en de server hield er nul. Gemeten op productie.
  it('schrijft de aangevulde slots pas weg als de bewaarfunctie bestaat', () => {
    const def = app.indexOf('window._attBewaar = async (slots)');
    const roep = app.indexOf('window._attBewaar(slotIds)');
    assert.ok(def > 0, 'de bewaarfunctie staat er niet');
    assert.ok(roep > 0, 'de aangevulde slots worden nergens weggeschreven');
    assert.ok(roep > def,
      'de aanroep staat vóór de definitie — dan bewaart de eerste render niets');
  });

  it('zegt in het lexicon niet dat drie de enige mogelijkheid is', () => {
    assert.ok(!/At most three attuned items/.test(app),
      'de uitleg beweert nog dat drie de grens is — onwaar voor een Artificer van 14');
    assert.match(app, /Attunement: bonding with a magic item/, 'de uitleg is helemaal weg');
  });
});

describe('De route bewaart de slots', () => {
  const DATA_DIR = path.join(os.tmpdir(), 'grisburgh-attunement-test');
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

  // Slots horen voorwerpen te bevatten die je ook echt hebt — de route leest
  // ze zo terug. Verzonnen ids waren een kortsluiting in deze toetsen.
  async function geef(naam) {
    const id = (await req('POST', '/api/entities/voorwerpen',
      { name: naam, data: { attunement: 'true' } }, dm)).body.id;
    await req('PUT', `/api/items/${id}/owner`,
      { characterId: held, playerName: 'Wilmer', groupId: gid, qty: 1 }, dm);
    return id;
  }

  it('bewaart ze en geeft ze terug', async () => {
    const a = await geef('Proefring'); const b = await geef('Proefstaf');
    const r = await req('PUT', `/api/characters/${held}/attunement`, { slots: [a, b] }, dm);
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(r.body.slots, [a, b]);
    assert.strictEqual(r.body.max, 3, 'zonder features hoort de grens drie te zijn');
  });

  it('topt af op de grens in plaats van te weigeren', async () => {
    // Een scherm dat achterloopt is geen aanval; het laatste slot laten vallen
    // is beter dan de hele opslagbeurt afwijzen.
    const vijf = [];
    for (let i = 0; i < 5; i++) vijf.push(await geef(`Proefstuk ${i}`));
    const r = await req('PUT', `/api/characters/${held}/attunement`, { slots: vijf }, dm);
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.slots.length, 3, 'er worden meer slots bewaard dan je grens');
  });

  it('laat een ander personage er niet bij', async () => {
    const ander = (await req('POST', '/api/entities/personages',
      { name: 'Rozemarijn', subtype: 'speler', data: { groep: gid } }, dm)).body.id;
    const speler = (await req('POST', '/api/auth/player-login',
      { campagne: 'grisburgh', characterId: ander, password: 'tafel' })).cookie;
    const r = await req('PUT', `/api/characters/${held}/attunement`, { slots: ['x'] }, speler);
    assert.strictEqual(r.status, 403, 'een speler kan de slots van een ander zetten');
  });

  it('toont geen slot voor iets wat hij niet meer heeft', async () => {
    // Eigendom eindigt op negen plekken; daar allemaal de slots laten
    // opruimen is negen kansen om er één te vergeten. Dus bij het lezen.
    const item = (await req('POST', '/api/entities/voorwerpen',
      { name: 'Staf van de proef', data: { attunement: 'true' } }, dm)).body.id;
    await req('PUT', `/api/items/${item}/owner`,
      { characterId: held, playerName: 'Wilmer', groupId: gid, qty: 1 }, dm);
    await req('PUT', `/api/characters/${held}/attunement`, { slots: [item] }, dm);

    const speler = (await req('POST', '/api/auth/player-login',
      { campagne: 'grisburgh', characterId: held, password: 'tafel' })).cookie;
    const voor = await req('GET', '/api/items/ownership', null, speler);
    assert.deepStrictEqual(voor.body.attunement, [item],
      'het slot staat er niet — dan toetst de rest niets');

    await req('DELETE', `/api/items/${item}/owner?characterId=${held}&groupId=${gid}`, null, dm);
    const na = await req('GET', '/api/items/ownership', null, speler);
    assert.deepStrictEqual(na.body.attunement, [],
      'het slot wijst nog naar een voorwerp dat hij niet meer bezit');
  });

  it('haalt een verwijderd voorwerp uit ieders slots', async () => {
    const item   = await geef('Ring of Proef');
    const blijft = await geef('Blijft Liggen');
    await req('PUT', `/api/characters/${held}/attunement`, { slots: [item, blijft] }, dm);

    // **Als de speler zelf**, en dat is hier geen detail: `GET
    // /items/ownership` geeft de DM de **actieve** party en die is in een
    // verse campagne een andere dan deze. De eerste versie van deze toets las
    // dus een lege bak en slaagde ook als er niets was opgeruimd — vacuüm.
    const speler = (await req('POST', '/api/auth/player-login',
      { campagne: 'grisburgh', characterId: held, password: 'tafel' })).cookie;
    const voor = await req('GET', '/api/items/ownership', null, speler);
    assert.deepStrictEqual(voor.body.attunement, [item, blijft],
      'de slots staan er niet — dan toetst de rest van deze test niets');

    await req('DELETE', `/api/entities/voorwerpen/${item}`, null, dm);
    const na = await req('GET', '/api/items/ownership', null, speler);
    assert.deepStrictEqual(na.body.attunement, [blijft],
      'het verwijderde voorwerp staat nog in een slot, of de rest is meegegaan');
  });
});
