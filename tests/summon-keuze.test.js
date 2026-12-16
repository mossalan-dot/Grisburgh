// **Wat wordt er opgeroepen, en wie mag dat kiezen?**
//
// Drie dingen, en ze hangen aan elkaar.
//
// 1. De keuzemechaniek bestond al: `vormen` op een metgezel wordt het
//    keuzelijstje *Gedaante* in het oproepvenster. Alleen was hij bij de
//    spirits leeg, dus kreeg de speler bij Summon Beast geen keuze terwijl de
//    regels Air, Land en Water kennen. Die gedaantes zijn **afgeleid uit de
//    statblokteksten van de campagne zelf** — alles wat daar als "(Air Only)"
//    staat — en niet uit een boek overgetikt.
// 2. Een gedaante is niet altijd een wezen. Bij een Familiar wél (kies Bat en
//    zijn statblok is het hele verhaal); bij een spirit blijft het hetzelfde
//    wezen en verandert de gedaante één regel in zíjn statblok. Zonder dat
//    onderscheid zegt het venster bij elke spirit "statblok onbekend", en dat
//    is een onwaarheid.
// 3. De koppeling spreuk ↔ metgezel stond in één richting in
//    `bronnen/metgezellen.json` (`geeft`). Een spreuk die de campagne zélf
//    verzon kan daar niet in — het is meegeleverde broncode — dus legt hij
//    dezelfde relatie van zijn eigen kant: `summons` op de eigen spreuk, één
//    of meer. `_oproepRelatie()` is de enige plek die die twee samenvoegt.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

const W = path.join(__dirname, '..');
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-keuze-${Date.now()}-${Math.random().toString(36).slice(2)}`);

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

describe('De gedaantes van de spirits staan in de bron', () => {
  const bron = JSON.parse(fs.readFileSync(path.join(W, 'bronnen/metgezellen.json'), 'utf8'));
  const op = (naam) => bron.metgezellen.find(c => c.naam === naam);

  it('kent de gedaantes die uit hun eigen statblok volgen', () => {
    assert.deepEqual(op('Bestial Spirit').vormen, ['Air', 'Land', 'Water']);
    assert.deepEqual(op('Celestial Spirit').vormen, ['Avenger', 'Defender']);
    assert.deepEqual(op('Construct Spirit').vormen, ['Clay', 'Metal', 'Stone']);
    // Draconic Spirit kiest een *resistance* en geen gedaante; dat is geen
    // vergeten rij maar het antwoord.
    assert.ok(!op('Draconic Spirit').vormen, 'Draconic Spirit heeft geen gedaantes');
  });

  it('zegt bij elk van hen dat het varianten zijn en geen wezens', () => {
    for (const n of ['Aberrant Spirit', 'Bestial Spirit', 'Celestial Spirit', 'Construct Spirit']) {
      assert.equal(op(n).vormSoort, 'variant', `${n} wordt als los wezen gelezen`);
    }
    // En een Familiar is juist wél een rij wezens — daar is `wezen` de
    // standaard, dus het veld hoort er níét te staan.
    assert.ok(!op('Familiar').vormSoort, 'een Familiar is geen variant');
  });

  it('houdt zich aan de grens van dit bestand: namen, geen tekst', () => {
    for (const c of bron.metgezellen) {
      for (const v of (c.vormen || [])) {
        assert.ok(v.length <= 40 && !/[.!]/.test(v), `"${v}" leest als tekst, niet als een naam`);
      }
    }
  });
});

describe('Kiezen wat er opgeroepen wordt', () => {
  let server, io, dm, speler;
  const WIZ = 'e_keuze_wiz';
  const GROEP = 'g_keuze';
  const pad = () => path.join(DATA_DIR, 'campaigns', 'keuzeproef');
  const lees = (f) => JSON.parse(fs.readFileSync(path.join(pad(), f), 'utf8'));
  const schrijf = (f, d) => fs.writeFileSync(path.join(pad(), f), JSON.stringify(d, null, 2));
  const aanbod = async (c = speler) =>
    (await req(server, 'GET', `/api/characters/${WIZ}/summons`, null, c)).body.aanbod;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    const storage = require('../lib/storage');
    await new Promise(r => server.listen(0, r));
    storage.createCampaign('keuzeproef', { appTitle: 'Keuzeproef' });

    schrijf('dm-state.json', {
      dmPassword: 'keuzeproef-dm',
      activeGroup: GROEP,
      groups: { [GROEP]: { name: 'Proef', password: 'proef' } },
      playerProfiles: { [WIZ]: { klasse: 'Wizard', level: 9 } },
      playerSpells: { [WIZ]: [
        { index: 'summon-beast', name: 'Summon Beast', level: 2 },
        { index: 'eigen-roep-de-veenkat', name: 'Roep de Veenkat', level: 3 },
      ] },
      playerHp: {},
    });
    const ent = lees('entities.json');
    ent.personages = [{ id: WIZ, name: 'Proefmagiër', subtype: 'speler', data: { groep: GROEP, klasse: 'Wizard' } }];
    schrijf('entities.json', ent);

    dm     = (await req(server, 'POST', '/api/auth/login', { campagne: 'keuzeproef', password: 'keuzeproef-dm' })).cookie;
    speler = (await req(server, 'POST', '/api/auth/player-login', { campagne: 'keuzeproef', characterId: WIZ, password: 'proef' })).cookie;
    assert.ok(dm && speler);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('biedt de gedaantes van een spirit aan, als variant', async () => {
    const b = (await aanbod()).find(x => x.id === 'summon-beast');
    assert.ok(b, 'Summon Beast staat in zijn boek maar levert niets op');
    assert.deepEqual(b.vormen.map(v => v.naam), ['Air', 'Land', 'Water']);
    // Allemaal varianten, en dus niet "onbekend": het statblok is dat van de
    // spirit zelf.
    assert.ok(b.vormen.every(v => v.variant === true), 'ze gelden als losse wezens');
  });

  it('laat de campagne zijn eigen gedaantes en naam zetten', async () => {
    const r = await req(server, 'PUT', '/api/meta/naslagkaart',
      { soort: 'metgezel', naam: 'Bestial Spirit', eigenNaam: 'Veenbeest', vormen: ['Veen', 'Hei'] }, dm);
    assert.equal(r.status, 200);
    const b = (await aanbod()).find(x => x.id === 'summon-beast');
    assert.equal(b.naam, 'Veenbeest', 'de eigen naam komt niet door in het oproepvenster');
    assert.equal(b.bronNaam, 'Bestial Spirit', 'de bronnaam is weg — dan is de sleutel van zijn kaartje weg');
    assert.deepEqual(b.vormen.map(v => v.naam), ['Veen', 'Hei']);
  });

  it('leeg laten betekent: hou wat het boek zegt', async () => {
    await req(server, 'PUT', '/api/meta/naslagkaart',
      { soort: 'metgezel', naam: 'Bestial Spirit', eigenNaam: '', vormen: [] }, dm);
    const b = (await aanbod()).find(x => x.id === 'summon-beast');
    assert.equal(b.naam, 'Bestial Spirit');
    assert.deepEqual(b.vormen.map(v => v.naam), ['Air', 'Land', 'Water']);
    const bak = lees('meta.json').naslagkaarten || {};
    assert.ok(!bak['metgezel:Bestial Spirit']?.vormen, 'een lege lijst blijft als [] staan');
  });

  it('koppelt een of meer summons aan een eigen spreuk', async () => {
    const r = await req(server, 'POST', '/api/spreuken/eigen', {
      name: 'Roep de Veenkat', level: 3, school: 'Conjuration',
      summons: ['Bestial Spirit', 'Fey Spirit'],
    }, dm);
    assert.equal(r.status, 201);
    assert.deepEqual(r.body.summons, ['Bestial Spirit', 'Fey Spirit']);
    assert.equal(r.body.index, 'eigen-roep-de-veenkat');

    // Fey Spirit staat op geen enkele spreuk in zijn boek behalve déze eigen
    // spreuk — dus hij is er alleen omdat de koppeling werkt.
    const fey = (await aanbod()).find(x => x.id === 'summon-fey');
    assert.ok(fey, 'de eigen spreuk roept niets op');
    assert.equal(fey.spreukIndex, 'eigen-roep-de-veenkat',
      'hij hangt aan de verkeerde spreuk — dan klopt het slotniveau niet');
    assert.equal(fey.geeft, 'Roep de Veenkat', 'hij noemt de spreuk uit het boek in plaats van de eigen');
  });

  it('neemt geen naam aan die nergens naar wijst', async () => {
    const r = await req(server, 'POST', '/api/spreuken/eigen',
      { name: 'Roep de Niksnut', summons: ['Een Verzinsel'] }, dm);
    assert.equal(r.status, 201);
    assert.ok(!r.body.summons, 'een onbekende naam wordt bewaard en verwijst nergens naar');
  });

  it('zet de metgezel bij de spreuk in het spreukenboek', async () => {
    // Dit was de ontbrekende bedrading: `_sbSummonBijCast` leest
    // `spell._metgezel`, en deze route stuurde dat veld nooit mee — dus bood
    // het casten van Summon Beast nooit iets aan.
    const r = await req(server, 'GET', `/api/player-spells/${WIZ}`, null, speler);
    assert.equal(r.status, 200);
    const sb = r.body.find(s => s.index === 'summon-beast');
    assert.equal(sb._metgezel?.naam, 'Bestial Spirit', 'de spreuk weet niet wat hij oproept');
    const eigen = r.body.find(s => s.index === 'eigen-roep-de-veenkat');
    assert.equal(eigen._metgezellen?.length, 2, 'een eigen spreuk met twee summons levert er geen twee');
  });
});

// **En de plek waar de DM ze invult.** De gedaantes van een spirit staan in
// zijn eigen statblok ("(Air Only)"), dus hoort het veld in de editor waar hij
// dat statblok schrijft — en alleen bij een wezen dat een metgezel ook echt
// noemt: een veld dat bij een Wolf niets kan doen is erger dan geen veld.
// Opslag is níét het statblok maar de naslagkaart, want dat is de plek die het
// oproepvenster leest.
describe('Waar de DM de gedaantes invult', () => {
  const kaal = (s) => s.split('\n').filter(r => !/^\s*(\/\/|\*|\/\*|<!--)/.test(r)).join('\n');
  const dmp = kaal(fs.readFileSync(path.join(W, 'public/js/dm-panel.js'), 'utf8'));
  const sp  = kaal(fs.readFileSync(path.join(W, 'public/js/render-spreuken.js'), 'utf8'));
  const sm  = kaal(fs.readFileSync(path.join(W, 'public/js/summons.js'), 'utf8'));

  // **Dat veld is er op 16 dec 2026 uitgehaald.** Het was een tweede plek
  // waar stond wát er opgeroepen kan worden, náást het kaartje zelf — en
  // sinds een kaartje zijn eigen *Roept op*-benefit draagt is één wezen per
  // kaartje het hele verhaal. Zo werd het ook gevraagd: "varianten maken we
  // met de nieuwe opzet overbodig; de speler ziet alles en kiest zelf".
  //
  // Wat het boek aan gedaantes kent blijft gewoon werken (een Familiar heeft
  // er veertien); alleen het **overschrijven** vanuit de monster-editor is
  // weg. De toets blijft staan om te bewaken dat hij niet terugsluipt: twee
  // plekken voor één lijst is precies waar dit hele blok over ging.
  it('is er niet meer, en laat ook geen tweede opslagplek achter', () => {
    assert.ok(!/id="dm-mon-vormen"/.test(dmp), 'het gedaante-vak staat er weer');
    assert.ok(!/_vormenRijVul/.test(dmp), 'de vuller staat er nog — dode code of een tweede bron');
    assert.ok(!/saveNaslagkaart\('metgezel', vormBron/.test(dmp),
      'de editor schrijft weer gedaantes naar de naslagkaart');
    // En het statblok draagt ze nog steeds niet: dát was de oorspronkelijke
    // fout die dit blok voorkwam.
    const sb = dmp.slice(dmp.indexOf('const sb = {'), dmp.indexOf('const sb = {') + 1400);
    assert.ok(!/vormen/.test(sb), 'ze staan in het statblok — twee bronnen voor één lijst');
  });

  it('laat een eigen spreuk zijn summons aanvinken', () => {
    assert.match(sp, /_EIG_OPROEPBAAR/, 'de editor kent geen metgezellen');
    assert.match(sp, /id="eig-sum-\$\{i\}" data-naam=/,
      'de naam staat in de id — een metgezelnaam met een spatie is geen id');
    assert.match(sp, /summons: _EIG_OPROEPBAAR\.map/, 'wat je aanvinkt wordt niet verstuurd');
  });

  it('noemt een variant geen onbekend statblok', () => {
    assert.match(sm, /v\.bekend \|\| v\.variant \? '' : ' — statblok onbekend'/,
      'bij een spirit staat er dat zijn statblok onbekend is, en dat is niet waar');
  });
});
