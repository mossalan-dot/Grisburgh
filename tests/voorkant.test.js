// Browsers bewaren js en css sinds eind 2026. Dat is snel, en gevaarlijk zodra er één
// verkeerde inhoud onder een nummer terechtkomt: die blijft dertig dagen staan.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');

const voorkant = require('../lib/voorkant');
const { vergelijk } = require('../scripts/versieboek');
const PUBLIEK = path.join(__dirname, '..', 'public');
const lees = (f) => fs.readFileSync(path.join(PUBLIEK, 'js', f), 'utf8');

describe('Wat een browser mag bewaren', () => {
  let map, js;
  const vraag = (v, b) => v.magBewaren(js('a.js'), b, fs.statSync(js('a.js')));
  before(() => {
    map = fs.mkdtempSync(path.join(os.tmpdir(), 'voorkant-')); js = (n) => path.join(map, 'js', n);
    fs.mkdirSync(path.join(map, 'js')); fs.mkdirSync(path.join(map, 'css'));
    fs.writeFileSync(path.join(map, 'index.html'), '<script src="/js/app.js?v=3"></script>');
    fs.writeFileSync(js('app.js'), "import { x } from './a.js?v=7';\nconst later = () => import('./b.js?v=2');\n");
    fs.writeFileSync(js('a.js'), 'export const x = 1;\n'); fs.writeFileSync(js('b.js'), 'export const y = 1;\n');
  });
  after(() => fs.rmSync(map, { recursive: true, force: true }));

  it('alleen het nummer dat nu rondgaat', () => {
    const v = voorkant(map);
    assert.strictEqual(vraag(v, '7'), true);
    assert.strictEqual(vraag(v, '8'), false, 'een nummer uit een uitrol die nog bezig is');
    assert.strictEqual(vraag(v, undefined), false);
  });
  it('niets tijdens het ontwikkelen', () => assert.strictEqual(vraag(voorkant(map, { bewaren: false }), '7'), false));
  it('vraagt vooraf om wat er altijd nodig is, en niet om wat later komt', () => {
    const r = voorkant(map).vooraf();
    assert.match(r, /modulepreload" href="\/js\/app\.js\?v=3"/); assert.match(r, /\/js\/a\.js\?v=7/); assert.doesNotMatch(r, /b\.js/);
  });
  it('niet meer zodra het bestand na het opstarten veranderde', () => {
    const v = voorkant(map); fs.writeFileSync(js('a.js'), 'export const x = 22;\n');
    assert.strictEqual(vraag(v, '7'), false);
  });
});

describe('Het versieboek', () => {
  const boek = 'app.js 3 aaa\nklok.js 6 bbb\n';
  it('weigert een nummer met een andere inhoud, ook als er intussen een ander stond', () => {
    assert.deepStrictEqual(vergelijk(boek + 'app.js 2 ccc\n', [['app.js', '3', 'xxx'], ['klok.js', '6', 'bbb']]), { botsing: ['app.js?v=3'], erbij: [] });
  });
  it('schrijft een nieuw nummer erbij', () => assert.deepStrictEqual(vergelijk(boek, [['klok.js', '7', 'ddd']]), { botsing: [], erbij: ['klok.js 7 ddd'] }));
  it('gaat mee in het uitrollen: nakijken vóór het kopiëren, opschrijven vóór index.html', () => {
    const s = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'uitrollen.sh'), 'utf8');
    const kijk = s.indexOf('versieboek.js "$BOEK")'), droog = s.indexOf('if [ "$DROOG" = 1 ]'), schrijf = s.indexOf('versieboek.js "$BOEK" --schrijf'), html = s.indexOf('zet public/index.html');
    assert.ok(kijk > 0 && kijk < droog && droog < schrijf && schrijf < html, `${kijk} ${droog} ${schrijf} ${html}`);
  });
});

describe('Wat pas later komt', () => {
  const direct = voorkant.keten(PUBLIEK, 'app.js');
  const spellen = [...lees('klassekracht.js').matchAll(/import\('\.\/([\w-]+\.js)/g)].map(m => m[1]);
  it('geen klassespel en geen schets bij het openen', () => {
    assert.ok(spellen.length >= 13, `${spellen.length}`);
    for (const f of [...spellen, 'schetsen.js', 'rots.js']) assert.ok(!direct.includes(f), `${f} zit weer in de gewone importketen van app.js`);
  });
  it('elk spel dat het blad gebruikt staat in SPEL en wordt gevraagd', () => {
    const s = lees('klassekracht.js'), knip = (a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf(b, i)); };
    const namen = [...knip('const SPEL = {', '\n};').matchAll(/^  (\w+): /gm)].map(m => m[1]);
    const blad = knip('function _spellenVan', '\n}'), tafel = knip('const VAN_BERICHT', '};');
    assert.strictEqual(namen.length, 13);
    for (const n of namen) { assert.match(blad, new RegExp(`'${n}'`), n); if (n !== 'contract') assert.match(tafel, new RegExp(`'${n}'`), n); }
    const blok = knip('async function krachtBlok()', '\n}');
    assert.ok(blok.indexOf('await laad(') > 0 && blok.indexOf('await laad(') < blok.indexOf('_stand = stand'), 'eerst laden, dan pas tekenen');
  });
});

describe('De server', () => {
  const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'grisburgh-test-vk-')); let server, poort;
  const haal = (p) => new Promise((ok, nee) => http.get({ host: '127.0.0.1', port: poort, path: p }, r => { let t = ''; r.on('data', d => t += d); r.on('end', () => ok({ cache: r.headers['cache-control'], t })); }).on('error', nee));
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA; delete process.env.DEV_AUTO_DM;
    ({ server } = require('../server')); if (!server.listening) await new Promise(r => server.listen(0, r)); poort = server.address().port;
  });
  after(() => { server.closeAllConnections?.(); server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });
  it('laat een bestand onder zijn eigen nummer bewaren, en verder niets', async () => {
    const v = voorkant.versies(PUBLIEK);
    for (const p of [`/js/app.js?v=${v['app.js']}`, `/css/theme.css?v=${v['theme.css']}`]) assert.match((await haal(p)).cache, /immutable/, p);
    for (const p of ['/js/app.js', '/js/app.js?v=1', '/grisburgh', '/sw.js']) assert.match((await haal(p)).cache, /no-store/, p);
  });
  it('zet de voorbereiding in de pagina', async () => assert.strictEqual(((await haal('/grisburgh')).t.match(/rel="modulepreload"/g) || []).length, voorkant.keten(PUBLIEK, 'app.js').length));
});
