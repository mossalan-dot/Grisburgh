// Het logboek en het missiebord (public/js/avontuur.js): de renderers zelf, en hoe ze hangen.
const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const lees = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

describe('Avontuur', () => {
  let av;
  before(async () => { globalThis.window ??= {}; window.icon = (n) => `<svg data-i="${n}"></svg>`; av = await import('../public/js/avontuur.js'); });
  const q = (o) => ({ id: 'q1', title: 'Zoek de luit', status: 'actief', ...o });

  it('schrijft een datum voluit, en laat staan wat geen datum is', () => {
    assert.equal(av.datum('2026-07-20'), '20 juli 2026');
    assert.equal(av.datum('Dauwdag 3'), 'Dauwdag 3');
    assert.equal(av.datum(null), '');
  });

  it('zet de laatste akte voorop en losse verslagen onderaan', () => {
    assert.deepEqual(av.volgorde(['a', '_', 'c', 'a', 'b'], { a: { num: 1 }, b: { num: 2 }, c: { num: 10 } }), ['c', 'b', 'a', '_']);
  });

  it('knipt een stukje rond wat je zocht, zonder opmaaktekens', () => {
    const lang = `${'Er gebeurde niets bijzonders. '.repeat(20)}Toen vond **Wanda** [[kwartel|Vrouwe Kwartel]] bij de beek.`;
    const k = av.knipsel(lang, ['kwartel']);
    assert.match(k, /Wanda Vrouwe Kwartel bij de beek\.$/);
    assert.match(k, /^… /);
    assert.ok(k.length < 210);
  });

  it('laat een speler alleen zien wat hij kan gebruiken', () => {
    assert.deepEqual(av.kolommen([], false).map(k => k.key), ['actief', 'in-uitvoering']);
    assert.deepEqual(av.kolommen([q({ status: 'mislukt' }), q({ status: 'verborgen' })], false).map(k => k.key), ['actief', 'in-uitvoering', 'mislukt']);
    assert.equal(av.kolommen([], true).length, 6);
  });

  it('noemt de beloning in woorden, en Renown alleen bij een factie', () => {
    const geld = (c) => `${c} koper`;
    assert.equal(av.beloning(q({ valuta: { fl: 3, kn: 1 }, factieId: 'f', renownBeloning: 2 }), geld), '310 koper en 2 Renown');
    assert.equal(av.beloning(q({ renownBeloning: 1 }), geld), '');
  });

  it('geeft een speler geen knoppen, en geen akte of aanvrager', () => {
    const speler = av.briefje(q({ door: 'Wanda', opTijd: '2026-12-01' }), { dm: false, akte: 'Akte 3 · Het Luikhuis' });
    assert.doesNotMatch(speler, /mb-stap|draggable|Luikhuis|Wanda/);
    const dm = av.briefje(q({ door: 'Wanda', opTijd: '2026-12-01' }), { dm: true, akte: 'Akte 3 · Het Luikhuis' });
    assert.match(dm, /mb-stap[\s\S]*Starten/); assert.match(dm, /Luikhuis/); assert.match(dm, /Wanda/); assert.match(dm, /draggable="true"/);
  });

  it('heeft voor elke stap een kolom om in te landen, en nooit Mislukt', () => {
    const keys = av.KOLOMMEN.map(k => k.key);
    for (const [van, s] of Object.entries(av.STAP)) { assert.ok(keys.includes(van)); assert.ok(keys.includes(s.naar)); assert.notEqual(s.naar, 'mislukt'); }
    assert.equal(av.STAP.voltooid, undefined);
  });

  it('kan een missie alleen laten aanvragen als hij van een factie is en vrij', () => {
    const knop = (o) => /_questVraag/.test(av.missieHtml(q(o), {}));
    assert.equal(knop({ factieId: 'f' }), true);
    assert.equal(knop({}), false);
    assert.equal(knop({ factieId: 'f', status: 'in-uitvoering' }), false);
  });

  it('maakt van titels en namen nooit html of code', () => {
    const vuil = `x');alert(1);('<img src=x>`;
    const html = av.briefje(q({ id: vuil, title: vuil, description: vuil }), { dm: true, gever: { naam: vuil }, factie: vuil })
      + av.verslagHtml({ id: vuil, titel: vuil, fotos: [{ id: vuil, bij: vuil, src: vuil }], wie: [{ naam: vuil, id: vuil, soort: 'personages', icoon: 'user' }], dm: true, notitie: vuil })
      + av.inhoudHtml({ rijen: [{ key: vuil, num: 1, titel: vuil }], open: vuil, zoek: vuil, extra: [], hulp: '' });
    assert.doesNotMatch(html, /<img src=x>/);
    assert.doesNotMatch(html, /on\w+="[^"]*[^\\]'\);alert/);
  });

  it('geeft de DM geen aantekenvak en een speler geen oogjes', () => {
    const v = (dm, notitie) => av.verslagHtml({ id: 's', titel: 't', fotos: [{ id: 'f', bij: '', src: 'x' }], wie: [], dm, notitie });
    assert.doesNotMatch(v(true, null), /data-notitie/); assert.match(v(true, null), /av-foto-oog/);
    assert.match(v(false, ''), /data-notitie/); assert.doesNotMatch(v(false, ''), /av-foto-oog|av-knoppen/);
  });

  it('houdt de vorm die het bord nodig heeft om briefjes te laten verhuizen', () => {
    const html = av.missiebordHtml({ quests: [q()], dm: true, kolom: 'actief', bij: () => ({}), hulp: '' });
    assert.match(html, /class="prikbord" data-kolom="actief"/);
    assert.match(html, /class="prikbord-col[^"]*" data-status="actief"[\s\S]*class="quest-card [^"]*" data-qid="q1"/);
  });
});

describe('Avontuur, de bedrading', () => {
  const archief = lees('public/js/render-archief.js');
  it('begint een ander tabblad bovenaan', () => {
    const fn = archief.slice(archief.indexOf('export async function renderLogboek'), archief.indexOf('const _logEchte'));
    assert.match(fn, /dataset\.tab !== _logboekActiveTab\) \{ tabContent\.scrollTop = 0/);
  });
  it('toont een speler alleen platen die zichtbaar zijn', () => {
    const regel = archief.split('\n').find(r => r.startsWith('const _fotosVan'));
    assert.match(regel, /isDM\(\) \|\| f\.visible !== false/);
  });
  it('leest een aantekening terug uit het veld dat de server een speler geeft', () => {
    // Stond op `notes[naam]`, de vorm voor de DM: je tekst kwam dus nooit terug.
    const fn = archief.slice(archief.indexOf('function _logboekNotities'), archief.indexOf('// Normalize images'));
    assert.match(fn, /getPlayerNotes\(id\)\.then\(d => \{\s*const v = d\?\.note \|\| ''/);
    const api = lees('routes/api.js'), route = api.slice(api.indexOf("router.get('/player-notes/:entityId'"), api.indexOf("router.put('/player-notes/:entityId'"));
    assert.match(route, /res\.json\(\{ note: notes\[key\]/);
  });
  it('meldt een aantekening één keer, niet bij elke bewaarbeurt', () => {
    const api = lees('routes/api.js'), i = api.indexOf("router.put('/player-notes/:entityId'"), route = api.slice(i, api.indexOf('\n});', i));
    assert.match(route, /if \(!had\) req\.app[\s\S]*notes:created/);
  });
  it('vraagt het eerst voordat een missie verdwijnt', () => {
    const fn = archief.slice(archief.indexOf('window._questDelete'), archief.indexOf('window._questVraag'));
    assert.match(fn, /if \(!confirm\([\s\S]*return;[\s\S]*deleteQuest/);
  });
  it('laat op de voorpagina niets staan van wie er eerder keek', () => {
    const s = lees('public/js/render-campagne.js'), fn = s.slice(s.indexOf('export async function renderAvontuurDeuren'));
    assert.match(fn.slice(0, 1500), /if \(wie !== _avontuurWie\) \{[^}]*_avontuurVorig = \{\}/);
  });
  it('heeft een boekje bij het missiebord', () => assert.match(lees('public/js/app.js'), /\n  missies: \(\) => \(\{/));
});
