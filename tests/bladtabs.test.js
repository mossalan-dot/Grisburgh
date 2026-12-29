// Groep, Boedel, Berichten en Facties op het spelersblad: de html uit bladtabs.js, en de
// rekenregels die erbij horen (een bedrag lezen, in welk vak een voorwerp ligt).
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const c = { window: { icon: n => `<svg data-i="${n}"></svg>`, formatCl: n => `${n} cl` }, console }; c.globalThis = c;
vm.runInNewContext(`${lees('public', 'js', 'bladtabs.js').replace(/^export /gm, '')}\nthis.T = { hpWoord, wie, groep, beurs, bedrag, inCl, uitCl, vakVan, vakken, opVolgorde, goddelijk, losseDingen, isOpen, zetOpen, post, aanzien };`, c);
const { T } = c, tel = (s, re) => (s.match(re) || []).length, plat = x => JSON.parse(JSON.stringify(x));
const app = lees('public', 'js', 'app.js'), stuk = (van, tot) => { const i = app.indexOf(van), j = app.indexOf(tot, i); assert.ok(i > 0 && j > i, van); return app.slice(i, j); };
const N = { fl: 'Florinde', kn: 'Knaker', cl: 'Centeling' }, M = { fl: 3, kn: 4, cl: 5 };

describe('Groep', () => {
  it('gebruikt dezelfde woorden voor HP als het gevecht', () => {
    const blok = lees('public', 'js', 'dm-panel.js').match(/const HP_LABELS = \[([\s\S]*?)\];/)[1];
    const rij = [...blok.matchAll(/min: (-?[\d.]+|-Infinity),\s+label: '([^']+)'/g)]; assert.strictEqual(rij.length, 7);
    for (const [, min, woord] of rij) assert.strictEqual(T.hpWoord(min === '-Infinity' ? 0 : Number(min) * 100), woord);
  });

  it('een medespeler toont een woord en geen cijfers, en houdt zijn badges', () => {
    const h = T.wie({ id: 'a', badges: true, naam: 'Teun <b>', beeld: '/x', pct: 45, stand: T.hpWoord(45), klik: 'k()', conds: [1, 2, 3, 4].map(i => ({ icoon: 'zap', kleur: '#111', label: `C${i}` })) });
    assert.match(h, /gewond<\/span>/); assert.doesNotMatch(h, /\d+ \/ \d+|party-hp-ring|45/, 'een ring verraadt het percentage'); assert.match(h, /Teun &lt;b&gt;/);
    assert.match(h, /party-portrait-avatar-wrap"\s+data-char="a"/); assert.match(T.wie({ id: 'a', zelf: true, naam: 'x', pct: 45 }), /data-ring="a" data-pct="45"/);
    const kleur = p => T.wie({ id: 'a', naam: 'x', pct: p, stand: T.hpWoord(p) }).match(/is-(hp-\w+)/)[1]; assert.strictEqual(kleur(41), kleur(59), 'de kleur verraadt niet meer dan het woord');
    assert.match(h, /C3/); assert.match(h, /title="C4">\+1/);
    assert.match(h, /role="button" tabindex="0"/); assert.doesNotMatch(T.wie({ id: 's', naam: 'Uil', pct: null }), /role="button"|party-hp-ring/);
  });

  it('zet jezelf bovenaan en laat lege groepjes weg', () => {
    const g = T.groep({ party: [{ id: 'ik', zelf: true, naam: 'Hazel', pct: 50 }, { id: 'b', naam: 'Teun', pct: 90 }], beurten: [], groepen: [{ kop: 'Medestanders', icoon: 'x', lijst: [] }, { kop: 'Huisdieren', icoon: 'x', lijst: [{ id: 'd', naam: 'Snuf', pct: null }] }] });
    assert.ok(g.indexOf('Hazel') < g.indexOf('Teun')); assert.doesNotMatch(g, /Medestanders|Initiativevolgorde/); assert.match(g, /Huisdieren/);
    for (const id of ['party-stemronde', 'party-gevangenen', 'party-gevallenen']) assert.strictEqual(tel(g, new RegExp(`id="${id}"`, 'g')), 1, id);
    assert.match(stuk('  const _groepData = {', '    groepen:'), /party: \[\{ id: charId, zelf: true/);
  });
});

describe('De beurs', () => {
  it('leest een bedrag, en gokt nooit', () => {
    const goed = { '1,34': 134, '1.3': 130, 5: 500, '0,05': 5, '3 kn': 30, '3sp': 30, '2 gp, 5 cp': 205, '1 pp': 1000 };
    for (const [t, n] of Object.entries(goed)) assert.strictEqual(T.bedrag(t), n, t);
    for (const t of ['', ' ', 'veel', '-3', '1,345', '3 kp', '2 gp en wat']) assert.strictEqual(T.bedrag(t), null, t);
    for (const n of [0, 7, 134, 3462]) assert.strictEqual(T.inCl(T.uitCl(n)), n);
    assert.deepStrictEqual(plat(T.uitCl(1230)), { fl: 12, kn: 3, cl: 0 });
  });

  it('wie de beurs niet mag bijhouden, krijgt geen knop of veld dat toch niets doet', () => {
    const b = o => T.beurs({ munten: M, namen: N, ...o });
    for (const beheer of [false, true]) assert.doesNotMatch(b({ mag: false, beheer }), /<input|<button/);
    assert.strictEqual(tel(b({ mag: true, beheer: true }), /id="dash-cur-(fl|kn|cl)"[^>]*onchange/g), 3); assert.doesNotMatch(b({ mag: true, beheer: true }), /_beursBoek/);
    for (const beheer of [false, true]) { const h = b({ mag: false, vraag: true, beheer }); assert.match(h, /id="dash-cur-waarvoor"/); assert.match(h, /_beursBoek\(-1\)/); assert.doesNotMatch(h, /_dashCurrencySave/, 'zijn stand overtypen mag alleen de DM'); }
    const w = b({ vraag: true, wacht: [{ id: 'q', deltaCl: -135, waarvoor: 'touw <i>' }] }); assert.match(w, /135 cl betalen<small>touw &lt;i&gt;/); assert.match(w, /_beursIntrekken\('q'\)/);
    const spelen = b({ mag: true, gedeeld: true }); assert.strictEqual(tel(spelen, /<input/g), 1); assert.match(spelen, /_beursBoek\(-1\)">Betalen/); assert.match(spelen, /_beursBoek\(1\)">Ontvangen/);
    assert.match(app, /mag: !!partyCurrency\.enabled \|\| state\.role === 'dm', vraag: !partyCurrency\.enabled && state\.role !== 'dm'/);
  });

  it('wat je half intikte overleeft een hertekening, maar alleen op je eigen blad', () => {
    const f = stuk('function _halfGetypt(el, charId)', '\nasync function renderMijnKarakter('), velden = {}, el = { dataset: {} };
    const doc = { getElementById: id => velden[id] || null, activeElement: null }, d = { document: doc, window: { _bladtabs: { reken() {} } } };
    vm.runInNewContext(`${f}\nthis.H = _halfGetypt;`, d);
    const veld = v => ({ id: 'dash-cur-bedrag', value: v, selectionStart: 3, focus() { doc.activeElement = this; }, setSelectionRange(p) { this.plek = p; } });
    d.H(el, 'a')(); velden['dash-cur-bedrag'] = veld('1,3'); doc.activeElement = velden['dash-cur-bedrag'];
    let terug = d.H(el, 'a'); velden['dash-cur-bedrag'] = veld(''); terug(); assert.strictEqual(velden['dash-cur-bedrag'].value, '1,3'); assert.strictEqual(velden['dash-cur-bedrag'].plek, 3);
    terug = d.H(el, 'b'); velden['dash-cur-bedrag'] = veld(''); terug(); assert.strictEqual(velden['dash-cur-bedrag'].value, '');
    const r = stuk('async function renderMijnKarakter(', '  _levelUpBalk();'); assert.ok(r.indexOf('_halfGetypt(el, charId)') > 0 && r.indexOf('_halfGetypt(el, charId)') < r.lastIndexOf('terug();'));
  });

  it('met je cursor in het bedragveld zie je toch wat de DM besloot', () => assert.doesNotMatch(lees('public', 'js', 'socket-client.js'), /startsWith\('dash-cur-'\)/));

  it('betalen kijkt eerst vers in de beurs en gaat nooit onder nul', () => {
    const f = stuk('window._beursBoek = async function', 'window._dashCurrencySave');
    assert.ok(f.indexOf('await api.getPartyCurrency()') > 0 && f.indexOf('await api.getPartyCurrency()') < f.indexOf('patchPartyCurrency')); assert.match(f, /if \(straks < 0\) return fout/);
    assert.ok(f.indexOf("zet('', '')") > 0 && f.indexOf("zet('', '')") < f.indexOf('await '), 'een tweede tik mag niet nog eens betalen');
  });
});

describe('De boedel', () => {
  const item = (t, i = 0) => ({ id: t + i, name: t, data: { itemType: t } });
  it('elk type uit de editor ligt in zijn eigen vak', () => {
    const blok = lees('public', 'js', 'render-campagne.js').match(/const ITEM_TYPE_GROEPEN = \[([\s\S]*?)\n\];/)[1];
    let n = 0;
    for (const [, groep, opties] of blok.matchAll(/groep: '([^']+)', opties: \[([\s\S]*?)\]/g)) for (const [, v] of opties.matchAll(/value: '([^']+)'/g)) { n++; assert.strictEqual(T.vakVan(item(v)), groep === 'Goddelijk' ? 'Overig' : groep, v); }
    assert.ok(n > 20);
  });

  it('een filter staat er pas als er iets te kiezen valt', () => {
    const vol = [...Array(6)].map((_, i) => item('Weapon', i));
    assert.strictEqual(T.vakken([...vol, item('Weapon', 9)], ''), ''); assert.strictEqual(T.vakken([item('Weapon'), item('Potion')], ''), '');
    const h = T.vakken([...vol, item('Potion')], 'Verbruik'); assert.strictEqual(tel(h, /<button/g), 3); assert.match(h, /^<details class="sv-vakken"><summary aria-label="Laat zien: Verbruik">/, 'dicht zie je wat er aanstaat');
    assert.strictEqual(tel(app, /id="boedel-vakken"/g), 1); assert.match(h, /aria-pressed="true" onclick="window\._boedelVakKies\('Verbruik'\)"/);
    assert.deepStrictEqual(plat(T.opVolgorde([item('Vreemd'), item('Potion'), item('Weapon')]).map(i => i.name)), ['Weapon', 'Potion', 'Vreemd']);
    assert.match(stuk('window._boedelOpen = (id) => {', 'window._boedelVensterVernieuw'), /const l = _boedelInBeeld\(\)/, 'bladeren volgt het filter');
  });

  it('een vloek zonder zegen of eed verdwijnt niet tussen de lijsten', () => {
    assert.ok(T.goddelijk({ subtype: 'vloek' })); assert.ok(!T.goddelijk({ name: 'Touw' }));
    assert.match(app, /simpleItems\.filter\(tabs\.goddelijk\)/); assert.match(app, /simpleItems\.filter\(si => !tabs\.goddelijk\(si\)\)/);
  });

  it('losse spullen schrijf je op en gooi je weg in Beheer', () => {
    const l = [{ id: 'x', name: "O'Brien", note: 'n' }];
    assert.doesNotMatch(T.losseDingen(l, false), /<input|_dashRemoveItem/); assert.strictEqual(T.losseDingen([], false), '');
    assert.match(T.losseDingen(l, true), /_dashRemoveItem\('x','O\\&#39;Brien'\)/); assert.match(T.losseDingen([], true), /id="dash-item-name"/);
    assert.match(stuk('window._dashRemoveItem = async', '};'), /confirm\(/);
  });

  it('een voorwerp met een plaat krijgt de lichte naam', () => assert.match(stuk('function _boedelKaartHtml(item)', 'const merken'), /onload="[^"]*classList\.remove\('no-img'\)"/));
});

describe('Berichten', () => {
  const b = lijst => ({ lijst, briefhoofd: () => 'HOOFD', datum: () => 'vandaag', kleur: () => '#123', tekst: t => t });
  it('een nieuw geheim bericht ligt dicht, en wat je opent blijft open', () => {
    const m = { id: 'g1', tekst: 'Sst', gelezen: false, timestamp: 1 }; assert.strictEqual(T.isOpen(m), false); assert.strictEqual(T.isOpen({ id: 'g2', gelezen: true }), true); assert.strictEqual(T.isOpen({ id: 'g3', type: 'brief', gelezen: true }), false);
    T.zetOpen('g1', true); assert.match(T.post(b([m])), /sv-briefje speler-bericht-item--nieuw is-open/);
    T.zetOpen('g1', false); assert.doesNotMatch(T.post(b([{ ...m, gelezen: true }])), /is-open/);
  });

  it('nieuw staat vooraan, en een brief houdt zijn stijl en kaartje', () => {
    const h = T.post(b([{ id: 'oud', type: 'brief', titel: 'Oud', gelezen: true, timestamp: 9, briefstijl: 'hand', entityId: 'e', entityType: 'personages' }, { id: 'nw', type: 'brief', titel: 'Nieuw', thema: 'factie', gelezen: false, timestamp: 1 }]));
    assert.ok(h.indexOf('data-mid="nw"') < h.indexOf('data-mid="oud"')); assert.match(h, /data-stijl="hand"/); assert.match(h, /_openDetail\('personages','e'\)/); assert.match(h, /speler-brief-card--factie speler-brief-card--verzegeld/); assert.match(h, /HOOFD/);
  });

  it('weggooien vraagt eerst', () => {
    for (const f of ['_berichtPlayerDelete', '_briefPlayerDelete']) { const s = stuk(`window.${f} = async`, '};'); assert.ok(s.indexOf('if (!confirm(') > 0 && s.indexOf('if (!confirm(') < s.indexOf('.remove()'), f); }
  });
});

it('Facties: de trap laat zien waar je staat en wat hierna komt', () => {
  const h = T.aanzien({ naam: 'De Eendracht', rang: { index: 1, naam: 'Bekende' }, ladder: [{ naam: 'A', bereikt: true }, { naam: 'B', bereikt: true, unlocks: [{ naam: 'Poort' }] }, { naam: 'C', unlocks: [{ naam: 'Gids' }] }] }, 'landmark');
  assert.match(h, /aria-label="Rang 2 van 3"/); assert.strictEqual(tel(h, /is-nu/g), 1); assert.match(h, /factie-boon--stil[^>]*>Poort/); assert.match(h, /Hierna: <strong>C<\/strong>, met Gids/);
});

it('elk tabblad heeft een boekje, en Beheer staat waar iets te beheren valt', () => {
  const blad = lees('public', 'js', 'blad.js');
  assert.match(blad, /MET_BEHEER = \['personage', 'progressie', 'knapzak'\]/);
  for (const t of blad.match(/const BOEK = \[([^\]]+)\]/)[1].match(/\w+/g)) assert.match(app, new RegExp(`^  ${t}: \\(\\) => \\(\\{`, 'm'), t);
});

it('de kleine kop let op het HP-getal, niet op het hele blok', () => {
  const s = lees('public', 'js', 'blad.js'), f = s.slice(s.indexOf('function mini(el)'), s.indexOf('_kijk.observe'));
  assert.match(f, /'\.sv-leven \.player-hp-hero-row'/); assert.match(f, /intersectionRatio < \.5/); assert.match(f, /threshold: \[0, \.5\]/);
});
