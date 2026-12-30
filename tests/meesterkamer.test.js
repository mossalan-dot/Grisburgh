// De meesterkamer: niets kwijt, een onderbalk op de telefoon, en Vanavond.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), path = require('path'), fs = require('fs');
const pub = (p) => path.join(__dirname, '..', 'public', p);
const lees = (p) => fs.readFileSync(pub(p), 'utf8');
const blok = (s, van, tot) => { const i = s.indexOf(van); assert.ok(i >= 0, `${van} niet gevonden`); return s.slice(i, s.indexOf(tot, i + van.length)); };
const even = (ms = 5) => new Promise(r => setTimeout(r, ms));

describe('Vanzelf bewaren', () => {
  let m;
  before(async () => { m = await import(pub('js/bewaren.js')); });
  const opzet = (extra = {}) => {
    const w = { stand: { naam: 'Oud' }, weg: [], standen: [] };
    w.b = m.maakBewaarder({ wacht: 5, meld: (n, s) => w.standen.push(s) });
    w.b.registreer('x', { lees: () => ({ ...w.stand }), stuur: async (nu, was) => { w.weg.push([nu, was]); await extra.stuur?.(w); } });
    w.merk = { isConnected: true };
    w.b.nul('x', w.merk);
    return w;
  };

  it('stuurt niets als er niets veranderde', async () => {
    const w = opzet(); w.b.raak('x', w.merk); await even(20);
    assert.strictEqual(w.weg.length, 0); assert.strictEqual(w.b.alles(), null);
  });
  it('stuurt één keer, met wat er stond erbij', async () => {
    const w = opzet(); w.stand.naam = 'Nieuw'; w.b.raak('x', w.merk); w.b.raak('x', w.merk); await even(25);
    assert.deepStrictEqual(w.weg, [[{ naam: 'Nieuw' }, { naam: 'Oud' }]]);
    assert.deepStrictEqual(w.standen, ['bezig', 'klaar']);
  });
  it('brengt bij het wisselen van tabblad alles meteen weg', async () => {
    const w = opzet(); w.stand.naam = 'Snel'; await w.b.alles();
    assert.strictEqual(w.weg.length, 1);
  });
  it('probeert het na een mislukking opnieuw', async () => {
    let stuk = true;
    const w = opzet({ stuur: async () => { if (stuk) throw new Error('weg'); } });
    w.stand.naam = 'Nieuw'; await w.b.nu('x'); assert.strictEqual(w.standen.at(-1), 'fout');
    stuk = false; await w.b.nu('x'); assert.strictEqual(w.standen.at(-1), 'klaar'); assert.strictEqual(w.weg.length, 2);
  });
  it('bewaart nooit een paneel dat er niet meer staat', async () => {
    const w = opzet(); w.stand.naam = ''; w.merk.isConnected = false; await w.b.alles();
    assert.strictEqual(w.weg.length, 0);
  });
  it('houdt een kladje vast, en ruimt een leeg kladje op', () => {
    const bak = new Map(), opslag = { getItem: k => bak.get(k) ?? null, setItem: (k, v) => bak.set(k, v), removeItem: k => bak.delete(k) };
    const k = m.maakConcept('brief', opslag);
    assert.strictEqual(k.zet({ titel: 'Hoi', tekst: '' }), true); assert.deepStrictEqual(k.lees(), { titel: 'Hoi', tekst: '' });
    k.zet({ titel: ' ', tekst: '' }); assert.strictEqual(k.lees(), null); assert.strictEqual(bak.size, 0);
  });
});

describe('De meesterkamer gebruikt het ook', () => {
  const dm = lees('js/dm-panel.js');
  it('brengt weg vóór het wisselen, en tekent pas daarna', () => {
    const s = blok(dm, 'function _switchTab(tab) {', '\n}\n');
    assert.ok(s.indexOf('_bewaar.alles()') >= 0 && s.indexOf('_bewaar.alles()') < s.indexOf('_activeTab = tab'));
    assert.match(s, /nogBezig\.then\(\(\) => \{ if \(_activeTab === tab\) _tekenTab\(tab\)/);
  });
  it('heeft voor elk bewaarmerk iemand die bewaart, en andersom', () => {
    const merken = new Set([...dm.matchAll(/_bewaarMerk\('([a-z]+)'\)/g)].map(x => x[1]));
    const wie = new Set([...dm.matchAll(/_bewaar\.registreer\('([a-z]+)'/g)].map(x => x[1]));
    assert.deepStrictEqual([...merken].sort(), [...wie].sort());
    assert.ok(merken.size >= 12, `maar ${merken.size}`);
  });
  it('kiest in een paneel met meer merken het merk van het eigen blok', () => {
    assert.match(blok(dm, 'function _merkBij(el) {', '\n}\n'), /:scope > \[data-bewaar\]/);
  });
  it('zet het wachtwoord nooit vanzelf', () => {
    const s = blok(dm, "_bewaar.registreer('instellingen'", '\n});\n');
    assert.ok(!/dm-pw|achtwoord/.test(s));
    assert.match(blok(dm, 'window._dmWachtwoordBewaar = async', '\n};\n'), /veld\.value !== \(herhaal/);
  });
  it('gooit het kladje pas weg na het versturen', () => {
    const s = blok(dm, 'async function _postSend(', '\n}');
    assert.ok(s.indexOf('api.sendPost(') < s.indexOf('_postKlad().weg()') && s.indexOf('_postKlad().weg()') > 0);
  });
  it('heeft op de telefoon vijf vaste knoppen, met Meer', () => {
    const tabs = blok(dm, 'const _DM_TABS = [', '\n];');
    const vast = [...tabs.matchAll(/id: '(\w+)'[^\n]*vast: true/g)].map(x => x[1]);
    assert.deepStrictEqual(vast, ['vanavond', 'verzoeken', 'aktes', 'gevecht']);
    assert.match(lees('css/theme.css'), /\.dm-tabs-vast \{ display: grid; grid-template-columns: repeat\(5, 1fr\); \}/);
    assert.match(blok(dm, 'function _buildTabs() {', '\n}'), /_dmTabsMeer\(\)/);
  });
  it('toont in de toegangstabel op een telefoon bij elke keuze de party', () => {
    assert.match(blok(dm, 'async function _renderDienstenToegang(', '\n}\n'), /<td data-party="\$\{esc\(g\.name\)\}"/);
  });
});

describe('Vanavond op het scherm', () => {
  let V;
  before(async () => { global.window = { icon: (n) => `<svg data-i="${n}"></svg>` }; V = await import(pub('js/vanavond.js')); });
  after(() => { delete global.window; });
  const kaal = { party: { id: 'g1', naam: 'Groep 1', leden: [] }, akte: null, volgende: null, gevechten: [], vondsten: [], vondstenElders: 0, wacht: [], tafels: [], herberg: 'de herberg' };

  it('werkt in een lege campagne', () => {
    const h = V.vanavondHtml(kaal);
    assert.match(h, /Nog geen aktes/); assert.match(h, /nog geen personages/); assert.match(h, /je bent bij/); assert.ok(!/undefined|null|NaN/.test(h));
  });
  it('kleurt de ring naar HP', () => {
    assert.deepStrictEqual([40, 20, 5, 0].map(hp => V.hpStand(hp, 40).soort), ['goed', 'half', 'slecht', 'neer']);
    assert.strictEqual(V.hpStand(null, 40).deel, 1); assert.strictEqual(V.hpStand(3, null).soort, 'leeg');
  });
  it('biedt Spelen aan, en Verhaal zodra de akte loopt', () => {
    const akte = { key: "o'k", num: 3, titel: 'Nacht' };
    assert.match(V.vanavondHtml({ ...kaal, akte }), /akteSpeel\(&#39;|akteSpeel\('o\\&#39;k'\)/);
    const loopt = V.vanavondHtml({ ...kaal, akte, loopt: true });
    assert.match(loopt, /_va\.verhaal\(\)/); assert.ok(!/akteSpeel/.test(loopt));
  });
  it('vraagt bij een rust eerst wat en dan waar', () => {
    assert.ok(!/rustNu/.test(V.vanavondHtml(kaal))); assert.match(V.vanavondHtml({ ...kaal, rust: 'long' }), /rustNu\('veld'\)/);
  });
  it('zegt nooit een naam onontsnapt', () => {
    const h = V.vanavondHtml({ ...kaal, tafels: [{ id: 't', name: '<b>x' }], gevechten: [{ id: 'e', naam: '<i>y', aantal: 1 }] });
    assert.ok(!/<b>x|<i>y/.test(h)); assert.match(h, /1 tegenstander</);
  });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-vanavond-${Date.now()}-${Math.random().toString(36).slice(2)}`);
describe('GET /vanavond', () => {
  let server, io, dm, camp;
  const req = (method, p, body, cookie) => new Promise((ok, nee) => {
    const j = body && JSON.stringify(body);
    const r = http.request({ method, port: server.address().port, path: p, headers: { ...(j ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(j) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } ok({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
    });
    r.on('error', nee); if (j) r.write(j); r.end();
  });
  const zet = (f, fn) => { const p = path.join(camp, f); const d = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}; fn(d); fs.writeFileSync(p, JSON.stringify(d)); };

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server'));
    if (!server.listening) await new Promise(r => server.listen(0, r));
    camp = path.join(DATA_DIR, 'campaigns', 'grisburgh');
    dm = (await req('POST', '/api/auth/login', { campagne: 'grisburgh', password: require('../config').dmPassword })).cookie;
    zet('entities.json', d => { d.personages = [
      { id: 'a', name: 'An', subtype: 'speler', data: { groep: 'g1' } }, { id: 'b', name: 'Bo', subtype: 'speler', data: { groep: 'g1' } },
      { id: 'c', name: 'Cas', subtype: 'speler', data: { groep: 'g2' } }]; });
    zet('dm-state.json', d => { d.groups = { g1: { name: 'Een', afwezig: ['b'], activeAkte: { key: 'k2' } }, g2: { name: 'Twee' } }; d.activeGroup = 'g1'; d.playerHp = { a: { current: 7, max: 20, temp: 3 } }; });
    zet('meta.json', d => { d.hoofdstukken = { k1: { num: 1, title: 'Een' }, k2: { num: 2, title: 'Twee', tekst: '> [!buit] Geldzak in de haard\n' }, k3: { num: 3, title: 'Drie' } }; });
    zet('encounters.json', d => { d.encounters = [{ id: 'e1', name: 'Ratten', akteId: 'k2', lootId: 'l2', monsters: [{ count: 3 }, {}] }, { id: 'e2', name: 'Elders', akteId: 'k3' }]; });
    zet('loot.json', d => { d.events = [{ id: 'l1', naam: 'Geldzak in de haard', dc: 12 }, { id: 'l2', naam: 'Kist' }, { id: 'l3', naam: 'Los' }, { id: 'l4', naam: 'Al gezien', onthuld: true }]; });
  });
  after(async () => { io?.close(); await new Promise(r => server?.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); delete process.env.GRISBURGH_DATA_DIR; });

  it('geeft de party met HP en wie er niet is', async () => {
    const { body } = await req('GET', '/api/vanavond', null, dm);
    assert.deepStrictEqual(body.party.leden.map(l => [l.id, l.aanwezig]), [['a', true], ['b', false]]);
    assert.deepStrictEqual([body.party.leden[0].hp, body.party.leden[0].max, body.party.leden[0].temp], [7, 20, 3]);
  });
  it('geeft de akte, de volgende, en wat eraan hangt', async () => {
    const { body } = await req('GET', '/api/vanavond', null, dm);
    assert.deepStrictEqual([body.akte.key, body.volgende.key], ['k2', 'k3']);
    assert.deepStrictEqual(body.gevechten, [{ id: 'e1', naam: 'Ratten', aantal: 4 }]);
    assert.deepStrictEqual(body.vondsten.map(v => v.id), ['l1', 'l2']); assert.strictEqual(body.vondstenElders, 1);
  });
  it('is alleen voor de DM', async () => { assert.ok([401, 403].includes((await req('GET', '/api/vanavond')).status)); });
});

describe('Vinden', () => {
  let v;
  const dm = lees('js/dm-panel.js'), app = lees('js/app.js');
  const kaal = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  before(async () => {
    globalThis.window = { ...(globalThis.window || {}), icon: (n) => `<i data-i="${n}"></i>`, _normSearch: kaal, _searchTokens: (q) => kaal(q).split(/\s+/).filter(Boolean) };
    v = await import(pub('js/vinden.js'));
  });
  const M = [
    { id: 'a', name: 'Wolf Spider', maxHp: 11, statblock: { type: 'Beast', cr: '1/4', ac: '13' } },
    { id: 'b', name: 'Ghoul', maxHp: 22, statblock: { type: 'Undead', cr: '1' } },
    { id: 'c', name: 'Dire Wolf', maxHp: 22, statblock: { type: 'Beast', cr: '1' } },
    { id: 'd', name: 'Ursûn', maxHp: 40 },
  ];
  const namen = (h) => [...h.matchAll(/class="vn-naam">([^<]*)</g)].map(m => m[1]);
  const lijst = (q, extra = {}) => v.monstersHtml({ monsters: M, totaal: M.length, q, heeftBlok: m => !!m.statblock, ...extra });

  it('zoekt op naam, soort en CR, zonder accenten, en zet de beste naam voorop', () => {
    assert.deepStrictEqual(namen(lijst('wolf')), ['Wolf Spider', 'Dire Wolf']);
    assert.deepStrictEqual(namen(lijst('ursun')), ['Ursûn']);
    assert.deepStrictEqual(namen(lijst('beast cr 1/4')), ['Wolf Spider']);
    assert.deepStrictEqual(namen(lijst('')), ['Dire Wolf', 'Ghoul', 'Ursûn', 'Wolf Spider']);
  });
  it('houdt zich aan de gekozen akte', () => assert.deepStrictEqual(namen(lijst('', { inAkte: new Set(['b']) })), ['Ghoul']));
  it('wijst naar de SRD als je iets zoekt wat je nog niet hebt, en nooit naar wat je al hebt', () => {
    const srd = [{ key: 'g', name: 'Ghoul', cr: '1' }, { key: 'h', name: 'Ghoul Lord', cr: '9' }];
    const h = lijst('ghoul', { srd });
    assert.match(h, /_vn\.srd\(&#39;h&#39;\)|_vn\.srd\('h'\)/); assert.doesNotMatch(h, /_vn\.srd\('g'\)/);
    assert.doesNotMatch(lijst('', { srd }), /vn-srd/);
  });
  it('escapet een naam in de knop én op de tegel', () => {
    const h = v.monsterTegel({ id: "x');alert(1);('", name: '<b>O\'Dim</b>', maxHp: 1 }, false);
    assert.doesNotMatch(h, /<b>O/); assert.doesNotMatch(h, /\('x'\);alert/);
  });

  const A = [1, 2, 3, 4, 5].map(n => ({ key: `h${n}`, num: n, titel: `T${n}`, label: `Akte ${n}` }));
  it('zet de akte van nu voorop, dan wat komt, dan terug in de tijd', () => {
    assert.deepStrictEqual(v.akteVolgorde(A, 'h3').map(a => a.num), [3, 4, 5, 2, 1]);
    assert.deepStrictEqual(v.akteVolgorde(A, null).map(a => a.num), [5, 4, 3, 2, 1]);
    const h = v.aktesHtml({ aktes: A, nu: 'h3', loopt: false, party: 'P', open: () => false, binnen: () => '' });
    assert.deepStrictEqual([...h.matchAll(/data-akte="(\w+)"/g)].map(m => m[1]), ['h3', 'h4', 'h5', 'h2', 'h1']);
    assert.strictEqual((h.match(/va-akte-titel/g) || []).length, 1);
  });
  it('laat aan een verborgen akte zien dat hij verborgen is, ook dicht', () => {
    const h = v.aktesHtml({ aktes: [{ ...A[0], verborgen: true }], nu: null, party: 'P', open: () => false, binnen: () => '' });
    assert.match(h, /vn-slot/);
  });

  const E = [{ id: '1', name: 'Later', akteId: 'h4', monsters: [{ monsterId: 'b', name: 'Ghoul', count: 2 }] }, { id: '2', name: 'Nu', akteId: 'h3', monsters: [] },
    { id: '3', name: 'Oud', akteId: 'h1' }, { id: '4', name: 'Los', akteId: null }, { id: '5', name: 'Wees', akteId: 'weg' }];
  const gev = (q, akte = '') => v.gevechtenHtml({ gevechten: E, q, akte, aktes: A, nu: 'h3', akteNaam: k => A.find(a => a.key === k)?.label || k, monsterVan: id => M.find(m => m.id === id), themaVan: () => ({ player: [1, 2, 3], monster: [3, 2, 1], label: 'Bos', iconName: 'tree-pine' }) });
  it('verliest geen gevecht, ook niet als zijn akte weg is', () => assert.deepStrictEqual(namen(gev('')), ['Nu', 'Later', 'Oud', 'Los', 'Wees']));
  it('vindt een gevecht op het monster dat erin zit', () => { assert.deepStrictEqual(namen(gev('ghoul')), ['Later']); assert.match(gev('ghoul'), /2 × Ghoul/); });

  it('vindt voor de DM ook aktes, encounters, vondsten en tafels', () => {
    const bron = { aktes: A, gevechten: E, vondsten: [{ id: 'v', naam: 'Kist', items: [{ naam: 'Ghoulklauw' }] }, { id: 's', naam: 'Ghoul-mal', sjabloon: true }], tafels: [{ id: 't', name: 'Ghoulnamen' }] };
    assert.deepStrictEqual(v.zoekMeesterkamer('ghoul', bron, k => k).map(g => g.treffers.map(t => `${t.type}:${t.id}`)), [['gevechten:1'], ['vondsten:v'], ['tafels:t']]);
    assert.deepStrictEqual(v.zoekMeesterkamer('g', bron, k => k), []);
    const zoek = blok(app, 'window.app._globalSearchRun = async', 'function _gsSetActive');
    assert.match(zoek, /if \(_gsDm && state\.role === 'dm'/);
    const open = blok(app, 'window.app.openGlobalSearch = async', '\n};\n');
    assert.match(open, /state\.role === 'dm'\) window\._vn\?\.haal/); assert.match(open, /'documenten'\]/);
    const ga = blok(app, 'window.app._globalSearchGo = function', '\n};\n');
    for (const t of ['aktes', 'gevechten', 'vondsten', 'tafels']) assert.ok(ga.includes(`'${t}'`), t);
  });
  it('hertekent bij het typen alleen wat eronder ligt', () => {
    const s = blok(dm, 'window._vn = {', '\n};\n');
    assert.match(blok(s, 'zoek(soort, q)', '\n'), /_vnVul\(soort\)/);
    assert.match(blok(dm, 'function _vnRomp(', '\n}\n'), /activeElement\?\.id === `vn-q-\$\{soort\}`\) return _vnVul/);
  });
});
