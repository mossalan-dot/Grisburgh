const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');
const kaal = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*$/gm, '');

// **Wat een feature je geeft, als teken.**
//
// De benefitmodule gaat de ijskast in: 1048 benefits over 583 van de 2085
// features is 28%, en de andere 72% kon er niet eens bij — de editor waarmee
// je het zou invullen was juist het dure deel. Een tag kan dat wél, omdat hij
// niets hoeft te kloppen: hij zegt "hier zit een Sense in" en verder niets.
//
// Vijftien tekens, aan te klikken, eenmalig gezaaid uit de benefits die er al
// staan (`scripts/feature-tags.js`).
describe('De tags van een feature', () => {
  const gf = lees('public/js/geeft.js');
  const rv = lees('public/js/render-vaardigheden.js');
  const api = kaal(lees('routes/api.js'));
  const sprite = lees('public/img/icons.svg');

  const TAGS = [...gf.slice(gf.indexOf('export const TAGS = ['), gf.indexOf('\n];', gf.indexOf('export const TAGS = [')))
    .matchAll(/\{\s*v:\s*'([a-z]+)',\s*label:\s*'([^']+)',\s*icon:\s*'([a-z-]+)'/g)]
    .map(m => ({ v: m[1], label: m[2], icon: m[3] }));

  it('zijn er vijftien, en elk teken bestaat', () => {
    assert.strictEqual(TAGS.length, 15, `${TAGS.length} tags`);   // 14 uit de benefits + Class Resource
    for (const t of TAGS) {
      assert.ok(sprite.includes(`id="icon-${t.icon}"`), `${t.v}: ${t.icon} staat niet in de sprite`);
    }
  });

  it('geeft elk teken één betekenis', () => {
    // De huisregel. Drie tekens zijn hiervoor verruild: advantage droeg
    // `dices` naast de `dice` van schade (twee bijna gelijke dobbelstenen, op
    // 5 kaartjes naast elkaar), speed droeg `fast-forward` — het teken van
    // Bonus Action — en attunement droeg `link`, dat hier al *koppeling*
    // betekent.
    const dubbel = TAGS.map(t => t.icon).filter((x, i, l) => l.indexOf(x) !== i);
    assert.deepStrictEqual(dubbel, [], 'twee tags delen een teken');
    // En niet botsen met de actiepillen, want die staan op hetzelfde kaartje.
    const acties = [...gf.slice(gf.indexOf('export const ACTIE_SOORTEN = ['), gf.indexOf('\n];', gf.indexOf('export const ACTIE_SOORTEN = [')))
      .matchAll(/icon:\s*'([a-z-]+)'/g)].map(m => m[1]);
    const botst = TAGS.filter(t => acties.includes(t.icon)).map(t => `${t.v}=${t.icon}`);
    assert.deepStrictEqual(botst, [], 'een tag draagt het teken van een actiekost');
    assert.ok(!TAGS.some(t => t.icon === 'dices'), 'advantage draagt nog de tweede dobbelsteen');
    assert.ok(!TAGS.some(t => t.icon === 'link'), 'attunement draagt nog het koppelteken');
  });

  it('vertaalt elke benefitsoort op twee na', () => {
    const naar = Object.fromEntries([...gf.slice(gf.indexOf('export const SOORT_NAAR_TAG = {'), gf.indexOf('\n};', gf.indexOf('export const SOORT_NAAR_TAG = {')))
      .matchAll(/(\w+):\s*'([a-z]+)'/g)].map(m => [m[1], m[2]]));
    const soorten = [...gf.slice(gf.indexOf('export const GEEFT_SOORTEN = ['), gf.indexOf('\n];', gf.indexOf('export const GEEFT_SOORTEN = [')))
      .matchAll(/\{\s*v:\s*'([a-z]+)'/g)].map(m => m[1]);
    assert.ok(soorten.length > 15, 'de soortenlijst is niet gevonden');
    // Twee leveren bewust niets op. `tekst`: 28 vrije zinnen, en een zin vang
    // je niet in een teken. `bron` (de uses): met 157 features de grootste van
    // allemaal, en juist daarom zonder onderscheidend vermogen — en sinds de
    // speler zijn eigen bolletjes op de kaart zet staat het er al.
    const mist = soorten.filter(s => !['tekst', 'bron'].includes(s) && !naar[s]);
    assert.deepStrictEqual(mist, [], 'deze benefitsoorten leveren geen tag op');
    assert.ok(!naar.tekst, 'een vrije tekst krijgt een teken, en dat kan niet kloppen');
    assert.ok(!naar.bron, 'de uses krijgen weer een teken naast de bolletjes');
    assert.ok(!TAGS.some(t => t.v === 'uses'), 'de tag Uses staat er weer');
    const namen = new Set(TAGS.map(t => t.v));
    const wees = Object.entries(naar).filter(([, v]) => !namen.has(v)).map(([k, v]) => `${k}→${v}`);
    assert.deepStrictEqual(wees, [], 'een vertaling wijst naar een tag die niet bestaat');
  });

  // **Een veld toevoegen is drie plekken**: het formulier, de route, en de
  // lezer die het formulier vult. Dat is hier vier keer misgegaan bij andere
  // velden, dus het staat als bewering in plaats van als goede bedoeling.
  it('staat op alle plekken die een veld nodig heeft', () => {
    // De tagrij zit in de soortsectie: wat het kost en wat het geeft zijn
    // dezelfde vraag, en als eigen kopje *Wat het geeft* las het als een
    // tweede onderwerp. Zo werd het gemeld.
    assert.match(rv, /class="vd-tags-blok"/, 'geen rij in het formulier');
    const soort = rv.slice(rv.indexOf('function _actieVelden(e)'), rv.indexOf('function _merkenStrookHtml'));
    assert.match(soort, /vd-tags-blok/, 'de tags staan niet onder Soort');
    assert.ok(!/function _tagVelden/.test(rv), 'de losse tagrij staat er nog naast');
    assert.match(rv, /tagToggle\(v\) \{/, 'geen handler');
    assert.match(rv, /_edit\.tags = TAGS\.filter/, 'de handler schrijft niets weg');
    assert.match(rv, /tags: tagsVan\(_edit\)/, 'de tags gaan niet mee in de payload');
    assert.match(rv, /tags: tagsVan\(it\)/, 'het formulier wordt niet gevuld bij het openen');
    assert.match(rv, /function _tagPillenHtml\(it\)/, 'het kaartje toont ze niet');
    // Via de merkenstrook, die op allebei de kaartjes staat.
    assert.strictEqual((rv.match(/_merkenStrookHtml\(it\)/g) || []).length, 3,
      'de tegel of het open kaartje mist de strook');
    assert.match(api, /if \('tags' in b\) \{/, 'de route neemt ze niet aan');
  });

  // **Class Resource valt op.** Hij zegt iets anders dan de rest: niet "deze
  // feature geeft je X" maar "deze grijpt in op de motor die je de hele avond
  // al gebruikt". Dat is de tag waar je op scant in je eigen class, dus krijgt
  // hij als enige een eigen tint — gevraagd, en zonder die tint is hij een van
  // vijftien identieke vakjes.
  it('geeft Class Resource een eigen kleur, op het kaartje en in de editor', () => {
    assert.match(rv, /vaardig-tag vaardig-tag--\$\{v\}/,
      'een tag draagt zijn naam niet, dus hij valt niet apart op te maken');
    assert.match(rv, /vd-tagchip--\$\{t\.v\}/, 'de chip in de editor draagt zijn naam niet');
    const schoon = lees('public/css/theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.match(schoon, /\.vaardig-tag--resource\s*\{[^}]*color:/,
      'Class Resource heeft geen eigen kleur op het kaartje');
    assert.match(schoon, /\.vd-tagchip--resource\.is-aan\s*\{[^}]*background:/,
      'een aangevinkte Class Resource is niet van de rest te onderscheiden');
    // En hij is de enige: twee gekleurde tags zouden de nadruk weer wegnemen.
    const gekleurd = [...schoon.matchAll(/\.vaardig-tag--([a-z]+)\s*\{/g)].map(m => m[1]);
    assert.deepStrictEqual(gekleurd, ['resource'], 'er is een tweede tag met een eigen kleur');
  });

  it('leest de volgorde uit één bron', () => {
    // Een tweede lijst in de route zou er vroeg of laat naast gaan liggen.
    assert.match(api, /_TAG_VOLGORDE_LEES/, 'de route houdt een eigen lijst bij');
    assert.ok(!/const _TAGS = \[/.test(api), 'de route heeft een eigen tagcatalogus');
  });
});

// **En de bedrading.** Een sanitiser die klopt zegt niets over de route die
// hem aanroept; dat is hier drie keer de les geweest. Dus een echte campagne,
// een echt verzoek, en terugkijken wat er in het bestand staat.
describe('De route bewaart tags zoals ze bedoeld zijn', () => {
  const DATA_DIR = path.join(os.tmpdir(), `grisburgh-tags-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  let server, io, storage, dm;

  const req = (method, p, body, cookie) => new Promise((resolve, reject) => {
    const url = new URL(p, `http://localhost:${server.address().port}`);
    const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname + url.search, headers: {} };
    let json;
    if (body) {
      json = JSON.stringify(body);
      opts.headers['Content-Type'] = 'application/json';
      opts.headers['Content-Length'] = Buffer.byteLength(json);
    }
    if (cookie) opts.headers['Cookie'] = cookie;
    const r = http.request(opts, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        const sc = res.headers['set-cookie'];
        let b; try { b = JSON.parse(d); } catch { b = d; }
        resolve({ status: res.statusCode, body: b, cookie: sc ? sc[0].split(';')[0] : cookie });
      });
    });
    r.on('error', reject);
    if (json) r.write(json);
    r.end();
  });

  const feature = () => {
    const prog = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'progression.json'), 'utf8'));
    return (prog.classes?.Barbarian?.levels?.['3'] || []).find(f => f.name === 'Tekenproef');
  };

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    storage = require('../lib/storage');
    await new Promise(r => server.listen(0, r));
    storage.createCampaign('veerhuis', { appTitle: 'Het Veerhuis' });
    fs.writeFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'dm-state.json'),
      JSON.stringify({ dmPassword: 'veerhuis-dm', groups: {} }, null, 2));
    dm = (await req('POST', '/api/auth/login', { campagne: 'veerhuis', password: 'veerhuis-dm' })).cookie;
    assert.ok(dm);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('zet ze in de volgorde van de catalogus en gooit onzin eruit', async () => {
    const r = await req('POST', '/api/progression/feature?campagne=veerhuis', {
      soort: 'class', bron: 'Barbarian', level: 3, naam: 'Tekenproef',
      // Opzettelijk door elkaar, met een dubbele en iets dat niet bestaat.
      tags: ['sense', 'spell', 'ditbestaatniet', 'sense', 'roll'],
    }, dm);
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.deepStrictEqual(feature()?.tags, ['spell', 'roll', 'sense'],
      'de volgorde van de catalogus wordt niet aangehouden, of onzin blijft staan');
  });

  it('laat een lege lijst het veld weghalen — dat is een echte keuze', async () => {
    const r = await req('POST', '/api/progression/feature?campagne=veerhuis', {
      soort: 'class', bron: 'Barbarian', level: 3, naam: 'Tekenproef', tags: [],
    }, dm);
    assert.strictEqual(r.status, 200);
    assert.ok(!('tags' in (feature() || {})), 'een leeggemaakte rij blijft staan');
  });

  it('laat staan wat er stond als het veld niet meekomt', async () => {
    await req('POST', '/api/progression/feature?campagne=veerhuis', {
      soort: 'class', bron: 'Barbarian', level: 3, naam: 'Tekenproef', tags: ['body'],
    }, dm);
    await req('POST', '/api/progression/feature?campagne=veerhuis', {
      soort: 'class', bron: 'Barbarian', level: 3, naam: 'Tekenproef', desc: 'Iets anders.',
    }, dm);
    assert.deepStrictEqual(feature()?.tags, ['body'], 'een bewerking elders wist de tags');
  });
});
