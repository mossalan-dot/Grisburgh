// De dienstschermen (public/js/diensten.js): wat ze tekenen, waar je betaalt, en
// de twee dingen die bij het verbouwen op de server mis bleken te gaan.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-schermen-${Date.now()}-${Math.random().toString(36).slice(2)}`);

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

const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const js = lees('public', 'js', 'diensten.js'), app = lees('public', 'js', 'app.js'), css = lees('public', 'css', 'theme.css');

describe('De bon', () => {
  let D;
  before(async () => {
    // De echte lezer van een prijs, uit het bestand geknipt waar hij woont.
    const rc = lees('public', 'js', 'render-campagne.js'), van = rc.indexOf('function _prijsNaarCl(');
    const kaart = rc.match(/const _MUNT_CL_KAART = [^;]+;/)[0];
    const _prijsNaarCl = new Function(`${kaart} ${rc.slice(van, rc.indexOf('\n}', van) + 2)} return _prijsNaarCl;`)();
    const afk = { fl: 'gp', kn: 'sp', cl: 'cp' };
    globalThis.window = { icon: () => '', _prijsNaarCl, _muntAfk: (k) => afk[k],
      _muntKort: ({ cl }, sep) => [[Math.floor(cl / 100), 'gp'], [Math.floor(cl / 10) % 10, 'sp'], [cl % 10, 'cp']].filter(x => x[0]).map(x => x.join(' ')).join(sep) };
    D = await import('../public/js/diensten.js');
  });
  after(() => { delete globalThis.window; });

  it('zegt wat je overhoudt', () => {
    const h = D.bonHtml({ wat: 'Touw', cl: 250, beurs: { fl: 10, kn: 0, cl: 0 }, doe: 'Koop' });
    assert.match(h, /Je houdt over<\/dt><dd>7 gp 5 sp</);
    assert.match(h, /data-bon="ja"/);
  });
  it('heeft geen betaalknop als je tekortkomt, en noemt het verschil', () => {
    const h = D.bonHtml({ wat: 'Touw', cl: 250, beurs: { fl: 1, kn: 0, cl: 0 } });
    assert.doesNotMatch(h, /data-bon="ja"/);
    assert.match(h, /1 gp 5 sp tekort/);
  });
  it('rekent in kleine munten, zodat 60 van een florinde afgaat', () => {
    assert.strictEqual(D.inCl({ fl: 1, kn: 3, cl: 4 }), 134);
    assert.strictEqual(D.leesBedrag('2,5'), 250);
    assert.strictEqual(D.leesBedrag('6 kn'), 60);
    assert.ok(!D.leesBedrag('niets'), 'geen getal is geen bedrag');
  });
  it('staat elke naam veilig in zijn knop', () => {
    const h = D.kramen([{ id: "x');alert(1);('", soort: 'locaties', naam: "Bigby's <b>", items: [] }], '');
    assert.doesNotMatch(h, /_marktOpen\('locaties','x'\)/);
    assert.doesNotMatch(h, /<strong>Bigby's <b>/);
  });
});

describe('De schermen', () => {
  it('roepen alleen functies aan die er zijn', () => {
    const rest = ['app.js', 'render-campagne.js'].map(f => lees('public', 'js', f)).join('\n') + js;
    // Alles wat in een knop belandt: in een onclick, of als tekst die `knop` erin zet.
    const namen = new Set([...js.matchAll(/window\.(_[A-Za-z]+)/g)].map(m => m[1]));
    assert.ok(namen.size > 30, `er horen er veel te zijn, het zijn er ${namen.size}`);
    const weg = [...namen].filter(n => !new RegExp(`window\\.${n}\\s*=[^=]`).test(rest));
    assert.deepStrictEqual(weg, []);
  });
  it('hebben voor elke klasse opmaak', () => {
    const schoon = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const klassen = new Set([...js.matchAll(/(?<![\w$-])(dv-[a-z]+(?:-[a-z]+)*)(?![\w-]|\$)/g)].map(m => m[1]));
    // Alleen een naam om iets terug te vinden, of een vlak met een eigen soort.
    const haken = ['dv-bon-achter', 'dv-bon-bedrag', 'dv-bon-fout', 'dv-bon-wat', 'dv-inzet'];
    assert.deepStrictEqual([...klassen].filter(k => !haken.includes(k) && !new RegExp(`\\.${k}(?![\\w-])`).test(schoon)), []);
  });
  it('vragen nergens iets in een kaal browservenster', () => {
    const a = app.indexOf('async function renderMarkt('), b = app.indexOf('function showMissieAanvraagToast(');
    assert.ok(a > 0 && b > a);
    const stuk = app.slice(a, b);
    assert.doesNotMatch(stuk, /(?<![\w.])(confirm|prompt|alert)\(/);
    // En waar geld afgaat staat een bon: zegening, eed, boete, onderzoek, praatje, voorspelling…
    assert.ok((stuk.match(/_dienstBon\(/g) || []).length >= 14);
  });
});

describe('Rust op het scherm', () => {
  let D;
  before(async () => { globalThis.window = { icon: () => '' }; D = await import('../public/js/diensten.js'); });
  after(() => { delete globalThis.window; });

  it('zegt wat er nog bij moet, niet wat je van hoeveel hebt', () => {
    const ladder = [{ naam: 'Vertrouweling', bereikt: true }, { naam: 'Broeder', bereikt: false }];
    assert.strictEqual(D.nogRenown({ renown: 4, drempelVolgende: 10, ladder }), 'Nog 6 renown tot Broeder');
    assert.strictEqual(D.nogRenown({ renown: 50, drempelVolgende: null, ladder }), 'Hoogste rang bereikt');
    const h = D.facties({ lijst: [{ id: 'f', naam: 'De Lantaarn', renown: 4, drempelVolgende: 10, ladder, rang: { index: 0, naam: 'Vertrouweling' } }], label: 'Facties', beurs: null, embleem: () => '' });
    assert.match(h, /Nog 6 renown tot Broeder/);
    assert.doesNotMatch(h, /4 van 10/);
  });
  it('bladert door een lange lijst, met pijlen die er pas staan als het nodig is', () => {
    assert.strictEqual(D.bladzijden(16, 9), 2);
    assert.strictEqual(D.bladzijden(9, 9), 1);
    assert.strictEqual(D.bladzijden(0, 9), 1);
    const h = D.kiezer('proef', [{ id: 'a', type: 'personages', name: 'Anne' }], 'window._gockKies');
    assert.match(h, /data-blader="rijen"/);
    assert.match(h, /<div class="dv-blader" hidden>/);
  });
  it('houdt de tekstwolk van de waard op een vaste maat', () => {
    const waard = (tekst) => D.herberg({ d: { config: { naam: 'De Proefkroeg', menu: [], maxVragen: 3 }, state: {}, entities: [] }, tab: 'roddels', keus: [], antwoord: tekst ? { tekst } : null, groet: 'Kom binnen.', delen: { roddels: true } });
    assert.match(waard(''), /dv-wie--vast/); assert.match(waard(''), /dv-wolk is-kort/);
    assert.doesNotMatch(waard('Hij telt zijn vaten dubbel, en elke derde nacht telt hij er een te weinig.'), /is-kort/);
    const telefoon = css.slice(css.lastIndexOf('.dv-wie--vast { position'), css.lastIndexOf('.dv-hok--open'));
    assert.match(telefoon, /height: \d+px/);
  });
  it('tekent het hok met een veilige naam en het spoor van het dier', async () => {
    const A = await import('../public/js/adoptie.js');
    const h = A.hokHtml({ naam: '<b>Pip</b>', dier: 'Owl', baasje: 'Anne' });
    assert.doesNotMatch(h, /<b>Pip/); assert.match(h, /ad-tralies/); assert.match(h, /sp-stap/); assert.match(h, /ad-knop/);
    const t = A.hokHtml({ naam: 'Pip', dier: 'Owl', baasje: 'Anne', tafel: true });
    assert.doesNotMatch(t, /ad-knop/); assert.match(t, /Anne heeft er een vriend bij/);
  });
});

describe('Aan de tap en op het bord', () => {
  let server, io, dm, speler, gidA, gidB, waard, stil;
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    for (const [n, w] of [['Tafel A', 'tafel-a'], ['Tafel B', 'tafel-b']]) await req(server, 'POST', '/api/groups', { name: n, password: w }, dm);
    const g = (await req(server, 'GET', '/api/groups', null, dm)).body.groups;
    gidA = g.find(x => x.name === 'Tafel A').id; gidB = g.find(x => x.name === 'Tafel B').id;
    const anne = (await req(server, 'POST', '/api/entities/personages', { name: 'Anne', subtype: 'speler', data: { groep: gidA } }, dm)).body.id;
    const maak = async (name, zinnen) => (await req(server, 'POST', '/api/entities/personages', { name, data: { flavours: JSON.stringify(zinnen) } }, dm)).body.id;
    await req(server, 'PUT', '/api/meta/herberg', { naam: 'De Proefkroeg', waard: 'Mie', maxVragen: 5 }, dm);
    waard = await maak('Bram', ['Hij telt zijn vaten dubbel.', 'Zijn kelder heeft twee deuren.']);
    stil = await maak('De Schim', ['Hij bestaat.']);
    for (const gid of [gidA, gidB]) {
      await req(server, 'PUT', '/api/groups/active', { groupId: gid }, dm);
      await req(server, 'PUT', `/api/entities/personages/${waard}/visibility`, { target: 'visible' }, dm);
    }
    speler = (await req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: anne, password: 'tafel-a' })).cookie;
  });
  after(async () => {
    await io.close(); await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });
  const vraag = (id) => req(server, 'POST', '/api/herberg/vraag', { entityId: id }, speler);
  const gehoord = async (gid) => {
    await req(server, 'PUT', '/api/groups/active', { groupId: gid }, dm);
    return ((await req(server, 'GET', `/api/entities/personages/${waard}`, null, dm)).body._roddels || []).filter(r => r.gehoord).length;
  };

  it('vertelt een roddel uit de lijst, en daarna de volgende', async () => {
    const een = await vraag(waard), twee = await vraag(waard);
    assert.strictEqual(een.status, 200, JSON.stringify(een.body));
    assert.strictEqual(een.body.flavour, 'Hij telt zijn vaten dubbel.');
    assert.strictEqual(twee.body.flavour, 'Zijn kelder heeft twee deuren.');
    assert.strictEqual(await gehoord(gidA), 2);
    assert.strictEqual(await gehoord(gidB), 0, 'tafel B zat er niet bij');
  });
  it('vertelt niets over wie de party niet kent', async () => {
    const r = await vraag(stil);
    assert.strictEqual(r.status, 404);
    assert.match(r.body.error, /weet hij niets van/);
  });
  it('laat een adoptie zien: bij de speler, op de markt van dieren en voor de tafel', async () => {
    const uil = (await req(server, 'POST', '/api/entities/personages', { name: 'Owl', subtype: 'dier', data: { adopteerbaar: true, adoptiePrijsCl: 0, soortLabel: 'Kerkuil' } }, dm)).body.id;
    const gestuurd = [], to = io.to.bind(io);
    io.to = (kamer) => { const k = to(kamer), emit = k.emit.bind(k); k.emit = (soort, d) => { gestuurd.push([kamer, soort, d]); return emit(soort, d); }; return k; };
    const a = await req(server, 'POST', '/api/magizoo/adopteer', { petId: uil, naam: 'Pip' }, speler); io.to = to;
    assert.strictEqual(a.status, 200, JSON.stringify(a.body));
    assert.deepStrictEqual([a.body.naam, a.body.soort, a.body.baasje], ['Pip', 'Kerkuil', 'Anne']);
    const tafel = gestuurd.filter(x => x[1] === 'adoptie:display');
    assert.deepStrictEqual(tafel.map(x => x[0]), ['display:grisburgh']);
    assert.ok(gestuurd.find(x => x[1] === 'companion:link')[2].van, 'zonder afzender krijgt het baasje ook nog een bericht');
    const m = (await req(server, 'GET', '/api/magizoo', null, speler)).body.metgezel;
    assert.deepStrictEqual([m.name, m.soort, m.baasje], ['Pip', 'Kerkuil', 'Anne']);
  });
  it('stuurt een verborgen missie en de notities van de DM niet mee', async () => {
    const maak = (title) => req(server, 'POST', '/api/quests', { title, notes: 'De opdrachtgever liegt.' }, dm);
    const open = (await maak('De verdwenen vracht')).body.id; await maak('Het verraad');
    const z = await req(server, 'PUT', `/api/quests/${open}`, { status: 'actief', groepId: gidA }, dm);
    assert.strictEqual(z.status, 200);
    const l = (await req(server, 'GET', '/api/quests', null, speler)).body;
    assert.deepStrictEqual(l.map(q => q.title), ['De verdwenen vracht']);
    assert.ok(!('notes' in l[0]));
    assert.strictEqual((await req(server, 'GET', '/api/quests', null, dm)).body.length, 2);
  });
});
