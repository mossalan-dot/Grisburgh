const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

// Vangt de klasse "dangling import" die de hele app stil kan breken: een
// statische import naar een .js-bestand dat niet (meer) bestaat. De node-server
// serveert dan index.html (HTML) i.p.v. JS → module-graaf faalt zonder console-
// error. Zo ging glossary.js mis na een revert (juni 2026).

const JS_DIR  = path.join(__dirname, '..', 'public', 'js');
const PUB_DIR = path.join(__dirname, '..', 'public');

// Alle relatieve import-specifiers uit een bronbestand (statisch + dynamisch),
// querystring (?v=N) afgepeld.
function relativeImports(src) {
  const specs = [];
  const re = /(?:from|import)\s*\(?\s*['"](\.\.?\/[^'"]+)['"]/g;
  let m;
  while ((m = re.exec(src)) !== null) specs.push(m[1].replace(/\?.*$/, ''));
  return specs;
}

describe('Frontend module-imports', () => {
  const jsFiles = fs.readdirSync(JS_DIR).filter(f => f.endsWith('.js'));

  it('heeft .js-bestanden om te controleren', () => {
    assert.ok(jsFiles.length > 0);
  });

  for (const file of jsFiles) {
    it(`alle imports in ${file} verwijzen naar bestaande bestanden`, () => {
      const src = fs.readFileSync(path.join(JS_DIR, file), 'utf8');
      for (const spec of relativeImports(src)) {
        const resolved = path.resolve(JS_DIR, spec);
        assert.ok(
          fs.existsSync(resolved),
          `${file} importeert "${spec}" maar ${path.relative(PUB_DIR, resolved)} bestaat niet`
        );
      }
    });
  }

  // Of een module überhaupt nog parseert. Klinkt overbodig, maar de fout die
  // hier het vaakst doorheen glipte is subtiel: een **backtick in een
  // HTML-commentaar binnen een template literal**. JS kent geen HTML-commentaar,
  // dus die backtick sluit de literal en alles erna wordt code. De browser stopt
  // dan stil met laden en je staart naar een leeg scherm. In dit project drie
  // keer gebeurd, telkens in een commentaar dat een veldnaam aanhaalde.
  //
  // Pariteit tellen helpt niet: `(x)` met twee backticks breekt evengoed.
  // Alleen echt parseren wijst het aan — als **module**, want dat is wat de
  // browser doet. Vandaar een kopie met .mjs en `node --check`.
  for (const file of jsFiles) {
    it(`${file} parseert als module`, () => {
      const tmp = path.join(os.tmpdir(), `gris-parse-${process.pid}-${file}.mjs`);
      fs.copyFileSync(path.join(JS_DIR, file), tmp);
      try {
        execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' });
      } catch (e) {
        assert.fail(`${file} parseert niet:\n${(e.stderr || '').toString().split('\n').slice(0, 4).join('\n')}`);
      } finally {
        try { fs.unlinkSync(tmp); } catch { /* weg is weg */ }
      }
    });
  }

  it('alle <script src> in index.html verwijzen naar bestaande bestanden', () => {
    const html = fs.readFileSync(path.join(PUB_DIR, 'index.html'), 'utf8');
    const re = /<script[^>]+src=['"](\/[^'"?]+)(?:\?[^'"]*)?['"]/g;
    let m;
    while ((m = re.exec(html)) !== null) {
      // /socket.io/ wordt runtime door de Socket.io-middleware geserveerd, geen statisch bestand.
      if (m[1].startsWith('/socket.io/')) continue;
      const rel = m[1].replace(/^\//, '');
      // Alleen lokale bestanden controleren (geen CDN; src begint met /)
      const resolved = path.join(PUB_DIR, rel);
      assert.ok(
        fs.existsSync(resolved),
        `index.html laadt "${m[1]}" maar public/${rel} bestaat niet`
      );
    }
  });
});

// De andere helft van diezelfde valkuil: de server. Bovenstaande tests vangen
// een dangling import in de code, maar een bestand kan ook op de server
// ontbreken terwijl de code klopt (of andersom blijven staan, zoals
// glossary.js daar tot 24 sep 2026 deed). Dan hoort er een 404 te komen en
// geen 200 met HTML — dat laatste laat de module-graaf stil vallen.
describe('Een ontbrekend bestand geeft 404, geen HTML', () => {
  const http = require('http');
  const os   = require('os');
  const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-404-${Date.now()}`);
  let server, io;

  const haal = (p) => new Promise((resolve, reject) => {
    const r = http.request(
      { method: 'GET', hostname: 'localhost', port: server.address().port, path: p },
      (res) => { let d = ''; res.on('data', c => d += c);
                 res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'] || '', body: d })); });
    r.on('error', reject); r.end();
  });

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
  });
  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('geeft 404 voor een .js dat er niet is', async () => {
    const r = await haal('/js/bestaat-echt-niet.js');
    assert.equal(r.status, 404, 'een 200 met HTML breekt de module-graaf stil');
    assert.ok(!/text\/html/.test(r.type), `kreeg ${r.type}`);
  });

  it('geeft 404 voor een ontbrekende stylesheet en afbeelding', async () => {
    for (const p of ['/css/weg.css', '/img/weg.png']) {
      const r = await haal(p);
      assert.equal(r.status, 404, `${p} hoort 404 te geven`);
    }
  });

  it('serveert een campagnepad nog gewoon als de app', async () => {
    const r = await haal('/grisburgh');
    assert.equal(r.status, 200);
    assert.ok(/text\/html/.test(r.type), 'een campagnepad is juist wél de SPA');
    assert.ok(r.body.includes('<!DOCTYPE html>') || r.body.includes('<!doctype html>'));
  });

  // Het app-icoon en het manifest zijn per campagne. De campagne komt daar uit
  // de querystring, en die moet `campagne` heten: `_campagneVan` kent geen
  // andere naam en valt anders terug op de **actieve** campagne — dan krijgt
  // elke campagne hetzelfde icoon. Dat ging bij het bouwen precies zo mis.
  it('noemt de campagne in de icoon- en manifest-url bij name', async () => {
    const shell = await haal('/grisburgh');
    const urls = [...shell.body.matchAll(/href="(\/app-icon-[^"]+|\/manifest\.webmanifest[^"]*)"/g)].map(m => m[1]);
    assert.ok(urls.length >= 3, `verwachtte icoon- en manifest-links, kreeg ${urls.length}`);
    for (const u of urls) {
      assert.ok(/[?&]campagne=/.test(u), `${u} moet ?campagne= dragen, anders wint de actieve campagne`);
    }
  });

  it('serveert het app-icoon en valt terug op het meegeleverde wapen', async () => {
    const r = await haal('/app-icon-192.png?campagne=grisburgh');
    assert.equal(r.status, 200);
    assert.ok(/image\/png/.test(r.type), `kreeg ${r.type}`);
  });

  it('weigert een maat die geen PWA-maat is', async () => {
    assert.equal((await haal('/app-icon-64.png?campagne=grisburgh')).status, 404);
  });

  it('serveert een bestand dat er wél is', async () => {
    const r = await haal('/js/app.js');
    assert.equal(r.status, 200);
    assert.ok(/javascript/.test(r.type), `kreeg ${r.type}`);
  });
});

// ════════════════════════════════════════════════════════════════════════════
//  WINDOW-HELPERS DIE NIET BESTAAN
// ════════════════════════════════════════════════════════════════════════════
// De frontend is opgedeeld in modules die elkaar niet importeren; wat ze delen
// gaat via `window`. Vergeet je de regel `window._x = _x`, dan is er geen
// foutmelding: met `window._x?.(…)` ervoor valt de aanroep stil terug op niets,
// en zonder die `?.` gooit hij in de console terwijl de knop gewoon niets doet.
//
// Zo bleef de enige knop van de waarzegger maanden dood (`_ursulaVoorspel`
// bestond nergens), vroeg de woekeraar om een bedrag "in de kleinste munt"
// omdat `_bedragVeldHtml` niet aankwam, en zei hij "10000 cl" omdat
// `formatCl` dat ook niet deed. Deze test vangt de hele soort in één keer.
// ── Wat `initDmPanel()` oplevert ────────────────────────────────────────────
// `dm-panel.js` hangt vijf handlers op modulehoogte aan `window.dmPanel`
// (beursToggle, beursOpslaan, marktGebiedenOpslaan, marktGebiedenLeeg,
// conceptBesluit) — die draaien bij het importeren. `initDmPanel()` draait
// later, en zolang die een kále toewijzing deed (`window.dmPanel = { … }`)
// gooide hij ze alle vijf weg. De knoppen die ze aanroepen deden daarna niets,
// zonder foutmelding: een inline `onclick` die struikelt schrijft alleen in de
// console. Gevonden op 24 nov 2026 bij de gedeelde beurs.
describe('window.dmPanel overleeft initDmPanel', () => {
  const bron = () => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'dm-panel.js'), 'utf8');

  it('vult initDmPanel het object aan in plaats van het te vervangen', () => {
    const code = bron();
    const opModulehoogte = [...code.matchAll(/^window\.dmPanel\.([A-Za-z_$][\w$]*)\s*=/gm)].map(m => m[1]);
    if (!opModulehoogte.length) return;   // niemand hangt er meer iets buiten de init aan
    assert.match(code, /window\.dmPanel\s*=\s*Object\.assign\(\s*window\.dmPanel/,
      `${opModulehoogte.join(', ')} worden buiten initDmPanel gezet; die functie moet het object `
      + 'aanvullen (Object.assign) en niet overschrijven, anders zijn ze weg zodra het paneel start');
  });

  it('bestaat elke window.dmPanel.x() die vanuit de markup wordt aangeroepen', () => {
    const code = bron();
    const gezet = new Set([...code.matchAll(/^window\.dmPanel\.([A-Za-z_$][\w$]*)\s*=/gm)].map(m => m[1]));
    // De sleutels van het object-literal in initDmPanel: `naam:` of `naam(` op
    // twee spaties inspringing, binnen die functie.
    const start = code.indexOf('window.dmPanel = Object.assign');
    const stuk = start >= 0 ? code.slice(start, code.indexOf('\n  });', start)) : '';
    // Sleutels in het literal: `naam:`, `naam(` en `async naam(` — alle drie
    // komen voor, en de inspringing verschilt per blok.
    for (const m of stuk.matchAll(/^\s+(?:async\s+)?([A-Za-z_$][\w$]*)\s*[:(]/gm)) gezet.add(m[1]);

    const mis = new Set();
    for (const m of code.matchAll(/window\.dmPanel\??\.([A-Za-z_$][\w$]*)\s*\(/g)) {
      if (!gezet.has(m[1])) mis.add(m[1]);
    }
    assert.deepEqual([...mis], [],
      `deze worden aangeroepen maar staan niet op window.dmPanel: ${[...mis].join(', ')}`);
  });
});

describe('Gedeelde window-helpers', () => {
  // Wat de browser zelf levert. Alles daarbuiten moeten wij ergens zetten.
  const BROWSER = new Set([
    'app', 'dmPanel', 'location', 'open', 'close', 'alert', 'confirm', 'prompt',
    'matchMedia', 'getComputedStyle', 'scrollTo', 'requestAnimationFrame',
    'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'fetch',
    'addEventListener', 'removeEventListener', 'dispatchEvent', 'focus', 'print',
    'io', 'L', 'cytoscape', 'Image', 'URL', 'FormData', 'Event', 'CustomEvent',
    'Audio', 'btoa', 'atob', 'parseInt', 'parseFloat', 'isNaN', 'structuredClone',
    'encodeURIComponent', 'decodeURIComponent', 'speechSynthesis', 'history',
    'SpeechSynthesisUtterance', 'AudioContext', 'webkitAudioContext', 'Spotify',
    'onSpotifyWebPlaybackSDKReady', 'MutationObserver', 'ResizeObserver',
    'IntersectionObserver', 'DOMParser', 'Blob', 'FileReader', 'Notification',
  ]);

  it('wordt elke window.x() die wordt aangeroepen ook ergens gezet', () => {
    const dir = path.join(__dirname, '..', 'public', 'js');
    let code = '';
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
      code += '\n' + fs.readFileSync(path.join(dir, f), 'utf8');
    }
    const gezet = new Set();
    for (const m of code.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=/g)) gezet.add(m[1]);
    for (const m of code.matchAll(/window\[["']([^"']+)["']\]\s*=/g)) gezet.add(m[1]);

    const mis = new Set();
    for (const m of code.matchAll(/window\.([A-Za-z_$][\w$]*)\s*\??\.?\(/g)) {
      if (!gezet.has(m[1]) && !BROWSER.has(m[1])) mis.add(m[1]);
    }
    assert.deepEqual([...mis], [],
      `deze worden aangeroepen maar nergens op window gezet: ${[...mis].join(', ')}`);
  });
});

// ════════════════════════════════════════════════════════════════════════════
//  ÉÉN BESTAND = ÉÉN VERSIE, OOK OP DE SERVER
// ════════════════════════════════════════════════════════════════════════════
// De regel staat al in CLAUDE.md, maar niets bewaakte hem. Op 2 okt 2026 vroegen
// dertien bestanden op productie `api.js?v=301`, één `v=302` en drie `v=303`:
// de browser laadde dezelfde module dan drie keer, elk met eigen state. Dat
// gebeurt vanzelf zodra je een versie bumpt en maar een deel van de importeurs
// meedeployt — en je ziet het nergens aan, want alle drie de verzoeken geven
// hetzelfde bestand terug.
describe('Versies van frontend-modules', () => {
  it('vraagt elk bestand onder precies één ?v=', () => {
    const dir = path.join(__dirname, '..', 'public', 'js');
    const perBestand = new Map();
    const noem = (vanuit, m) => {
      const [, naam, versie] = m;
      if (!perBestand.has(naam)) perBestand.set(naam, new Map());
      if (!perBestand.get(naam).has(versie)) perBestand.get(naam).set(versie, []);
      perBestand.get(naam).get(versie).push(vanuit);
    };
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
      const src = fs.readFileSync(path.join(dir, f), 'utf8');
      for (const m of src.matchAll(/['"`]\.\/([a-z-]+\.js)\?v=(\d+)['"`]/g)) noem(f, m);
    }
    const scheef = [...perBestand].filter(([, versies]) => versies.size > 1)
      .map(([naam, versies]) => `${naam}: ` +
        [...versies].map(([v, wie]) => `v=${v} (${wie.join(', ')})`).join(' tegenover '));
    assert.deepEqual(scheef, [],
      'deze bestanden worden onder meer dan één versie geïmporteerd:\n  ' + scheef.join('\n  '));
  });

  it('importeert alleen bestanden die ook echt bestaan', () => {
    const dir = path.join(__dirname, '..', 'public', 'js');
    const aanwezig = new Set(fs.readdirSync(dir).filter(f => f.endsWith('.js')));
    const mis = [];
    for (const f of aanwezig) {
      const src = fs.readFileSync(path.join(dir, f), 'utf8');
      for (const m of src.matchAll(/['"`]\.\/([a-z-]+\.js)(?:\?v=\d+)?['"`]/g)) {
        if (!aanwezig.has(m[1])) mis.push(`${f} → ${m[1]}`);
      }
    }
    assert.deepEqual(mis, [], 'import naar een bestand dat er niet is: ' + mis.join(', '));
  });
});

// ════════════════════════════════════════════════════════════════════════════
//  ELK AANGEROEPEN ICOON BESTAAT OOK
// ════════════════════════════════════════════════════════════════════════════
// `icon('x')` zet een `<use href="…#icon-x">` neer. Bestaat dat symbool niet,
// dan tekent de browser **niets** — geen foutmelding, geen vraagteken, gewoon
// een leeg vlakje van 16 bij 16. Zo stond `alert-triangle` op vijf plekken
// (het beheerdersoverzicht en de hele escalatieladder van de woekeraar) zonder
// dat er ooit een driehoek verscheen.
describe('Iconen', () => {
  it('verwijst elke icon(...)-aanroep naar een symbool in de sprite', () => {
    const sprite = fs.readFileSync(path.join(__dirname, '..', 'public', 'img', 'icons.svg'), 'utf8');
    const bestaat = new Set([...sprite.matchAll(/id="icon-([a-z0-9-]+)"/g)].map(m => m[1]));
    const dir = path.join(__dirname, '..', 'public', 'js');
    const mis = new Map();
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
      const src = fs.readFileSync(path.join(dir, f), 'utf8');
      // Alleen letterlijke namen: `icon(soort.icon)` kan deze test niet nakijken.
      for (const m of src.matchAll(/\bicon\(\s*['"]([a-z0-9-]+)['"]/g)) {
        if (!bestaat.has(m[1])) {
          if (!mis.has(m[1])) mis.set(m[1], new Set());
          mis.get(m[1]).add(f);
        }
      }
    }
    const regels = [...mis].map(([naam, waar]) => `${naam} (${[...waar].join(', ')})`);
    assert.deepEqual(regels, [], 'deze iconen bestaan niet in de sprite:\n  ' + regels.join('\n  '));
  });

  // De tegelrij van de species leeft van zijn iconen: de kleur zegt overal
  // "species" en de naam staat klein eronder, dus het icoon is het enige dat
  // ze van elkaar onderscheidt. Vielen er veertig terug op `user`, dan stond er
  // een rij identieke poppetjes. Deze test houdt de lijst compleet én uniek.
  it('geeft elk species een eigen icoon', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'render-vaardigheden.js'), 'utf8');
    const blok = src.match(/const SPECIES_ICOON = \{[\s\S]*?\n\};/);
    assert.ok(blok, 'SPECIES_ICOON niet gevonden');
    const kaart = {};
    for (const m of blok[0].matchAll(/(?:'([^']+)'|([A-Za-z][\w-]*))\s*:\s*'([a-z0-9-]+)'/g)) {
      kaart[m[1] || m[2]] = m[3];
    }
    const seed = require('../bronnen/class-progression.json');
    const volken = require('../bronnen/volken-klassen.json');
    const alle = [...new Set([...Object.keys(seed.species || {}), ...(volken.volkenOverig || [])])];

    const zonder = alle.filter(n => !kaart[n]);
    assert.deepEqual(zonder, [], 'deze species hebben geen icoon: ' + zonder.join(', '));

    const wees = Object.keys(kaart).filter(n => !alle.includes(n));
    assert.deepEqual(wees, [], 'dit icoon hoort bij geen enkel species: ' + wees.join(', '));

    const waarden = Object.values(kaart);
    const dubbel = [...new Set(waarden.filter((x, i) => waarden.indexOf(x) !== i))];
    assert.deepEqual(dubbel, [], 'twee species delen een icoon: ' + dubbel.join(', '));

    const sprite = fs.readFileSync(path.join(__dirname, '..', 'public', 'img', 'icons.svg'), 'utf8');
    const bestaat = new Set([...sprite.matchAll(/id="icon-([a-z0-9-]+)"/g)].map(m => m[1]));
    const mis = waarden.filter(n => !bestaat.has(n));
    assert.deepEqual(mis, [], 'deze iconen staan niet in de sprite: ' + mis.join(', '));
  });

  // De levels waarop een feature verandert staan alleen in zijn eigen tekst.
  // Die eruit lezen is prozawerk, en daar zit één gemene val in: een
  // spreuklevel is ook een level. "slots you have of 2nd level or higher"
  // kostte een ronde — Wind Caller kreeg er een trede 2 van.
  it('leest de groeilevels uit de tekst, en spreuklevels niet', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'render-vaardigheden.js'), 'utf8');
    const stuk = src.match(/const _GROEI_ORD[\s\S]*?\nfunction _groeiUitTekst[\s\S]*?\n\}/);
    assert.ok(stuk, '_groeiUitTekst niet gevonden');
    const f = new Function(stuk[0] + '; return _groeiUitTekst;')();

    assert.deepEqual(f('The die becomes a d8 at 5th level.', 1), [5]);
    assert.deepEqual(f('You learn another curse at 6th, 10th, 14th, and 18th level.', 1), [6, 10, 14, 18]);
    assert.deepEqual(f('You gain this feature again at Fighter levels 6, 8, and 12.', 4), [6, 8, 12]);
    assert.deepEqual(f('When you reach character level 5, you can fly.', 1), [5]);
    assert.deepEqual(f('The die becomes a d8 at level 5, a d10 at level 10, and a d12 at level 15.', 1),
      [5, 10, 15], 'de vorm zonder classnaam ervoor');
    assert.deepEqual(f('Starting at level 17, you can use it twice.', 2), [17]);

    // En wat er níét uit mag komen
    assert.deepEqual(f('You can cast it using any spell slots you have of 2nd level or higher.', 1), [],
      'een spreukslot is geen trede');
    assert.deepEqual(f('Choose one level 6 Warlock Spell as your arcanum.', 11), [],
      'een spreuklevel is geen trede');
    assert.deepEqual(f('You know two level 1 spells from the Bard list.', 1), []);
    assert.deepEqual(f('This uses the skill list available to Barbarians at level 1.', 3), [],
      'een lager level is geen groei');
    assert.deepEqual(f('', 1), []);
  });

  // De 1 van een species-trait stond er even niet — je bént tenslotte een
  // Dragonborn — maar hij is terug: naast de open pillen van een trait die
  // verandert is een losse "3" niet te lezen zonder de gevulde 1 ernaast.
  it('toont een level zodra er een is, en anders niets', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'render-vaardigheden.js'), 'utf8');
    const blok = src.match(/function _toontLevel\(soort, level\) \{[\s\S]*?\n\}/);
    assert.ok(blok, '_toontLevel niet gevonden');
    const f = new Function('return ' + blok[0].replace('function _toontLevel', 'function'))();
    assert.equal(f('species', 1), true, 'de 1 hoort erbij, anders is een open pil niet te duiden');
    assert.equal(f('variant', 1), true);
    assert.equal(f('species', 3), true);
    assert.equal(f('class', 1), true);
    assert.equal(f('feat', 0), false, 'een feat hangt aan geen level');
  });

  // Een deur filtert op soort, en alles wat er niet in staat valt weg vóór
  // enig ander filter. De tweede laag kwam later dan die regel: `variant`
  // ontbrak bij Species, en dus kon je traits van een subspecies wel maken en
  // opslaan maar nooit zien staan.
  it('laat elke deur ook de tweede laag door', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'render-vaardigheden.js'), 'utf8');
    const regels = [...src.matchAll(/\{ id: '(class|species)',[\s\S]*?soorten: \[([^\]]*)\]/g)]
      .map(m => [m[1], m[2].replace(/['\s]/g, '').split(',')]);
    assert.equal(regels.length, 2, 'de deuren Classes en Species niet gevonden');
    for (const [id, soorten] of regels) {
      const tweede = id === 'class' ? 'subclass' : 'variant';
      assert.ok(soorten.includes(id), `de deur ${id} laat ${id} niet door`);
      assert.ok(soorten.includes(tweede), `de deur ${id} laat ${tweede} niet door`);
    }
  });

  // game-icons.net levert elk icoon op een zwart vlak: een eerste pad dat het
  // hele doek vult. Blijft dat staan, dan is het icoon een gevuld vierkant en
  // zie je van het paard niets. Dat is één keer gebeurd, en je ziet het pas
  // in de app — dus hier.
  it('zet geen zwart vlak achter een icoon', () => {
    const sprite = fs.readFileSync(path.join(__dirname, '..', 'public', 'img', 'icons.svg'), 'utf8');
    const vlak = /^M\s*0\s*0\s*h\s*512\s*v\s*512\s*H\s*0\s*z$/i;
    const stout = [];
    for (const m of sprite.matchAll(/<symbol id="icon-([a-z0-9-]+)"[\s\S]*?<\/symbol>/g)) {
      for (const pad of m[0].matchAll(/d="([^"]+)"/g)) if (vlak.test(pad[1].trim())) stout.push(m[1]);
    }
    assert.deepEqual([...new Set(stout)], [], 'deze iconen staan nog op hun achtergrondvlak');
  });

  it('verwijst ook vanuit index.html naar bestaande symbolen', () => {
    const sprite = fs.readFileSync(path.join(__dirname, '..', 'public', 'img', 'icons.svg'), 'utf8');
    const bestaat = new Set([...sprite.matchAll(/id="icon-([a-z0-9-]+)"/g)].map(m => m[1]));
    const shell = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
    const mis = [...shell.matchAll(/#icon-([a-z0-9-]+)/g)].map(m => m[1]).filter(n => !bestaat.has(n));
    assert.deepEqual([...new Set(mis)], [], 'ontbrekende iconen in de shell');
  });
});

// ════════════════════════════════════════════════════════════════════════════
//  GEEN BACKTICK IN EEN HTML-COMMENTAAR
// ════════════════════════════════════════════════════════════════════════════
// Dit is zeven keer misgegaan, steeds op dezelfde manier: je schrijft in een
// template literal een `<!-- … -->` en noemt daarin een klasse of een variabele
// tussen backticks. Die backtick sluit de literal, en de rest van het bestand
// wordt onzin. `node --check` ziet het niet (als CommonJS-script parseert het
// vaak gewoon), en in de browser valt de hele module-graaf stil zónder
// foutmelding.
//
// De module-parse hierboven vangt het óók, maar pas als het al stuk is en met
// een foutmelding die nergens naar wijst ("Unexpected identifier 'herberg'").
// Deze test wijst het bestand, de regel en de tekst aan.
describe('Commentaar in template literals', () => {
  it('gebruikt nergens een backtick in een HTML-commentaar', () => {
    const dir = path.join(__dirname, '..', 'public', 'js');
    const fout = [];
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
      const regels = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
      let inComment = false;
      regels.forEach((r, i) => {
        const opent = r.includes('<!--');
        const sluit = r.includes('-->');
        const binnen = inComment || opent;
        if (binnen && r.includes('`')) {
          // Een regel die het commentaar opent én sluit mag een backtick ná de
          // afsluiting hebben; alleen wat ertussen staat telt.
          let deel = opent && sluit ? r.slice(r.indexOf('<!--'), r.indexOf('-->'))
            : opent ? r.slice(r.indexOf('<!--'))
            : sluit ? r.slice(0, r.indexOf('-->'))
            : r;
          // Backticks bínnen een ${…} horen bij een geneste template literal en
          // zijn volkomen geldig — zo staat er in render-campagne.js een stuk
          // uitgecommentarieerde code dat prima parseert. Alleen een backtick in
          // de **tekst** van het commentaar sluit de literal eromheen.
          // Van binnen naar buiten strippen: een `${…}` kan er zelf weer een
          // bevatten, en één niet-gretige match stopt dan bij de binnenste `}`.
          let vorig;
          do { vorig = deel; deel = deel.replace(/\$\{[^{}]*\}/g, ''); } while (deel !== vorig);
          if (deel.includes('`')) fout.push(`${f}:${i + 1}  ${r.trim().slice(0, 70)}`);
        }
        if (opent && !sluit) inComment = true;
        if (sluit) inComment = false;
      });
    }
    assert.deepEqual(fout, [],
      'backtick in een HTML-commentaar — die sluit de template literal:\n  ' + fout.join('\n  '));
  });
});

// **Een knop die geen enkele opgemaakte klasse draagt, is geen knop.**
// `theme.css` kent duizenden klassen; staat de naam die een element draagt er
// niet bij, dan gebeurt er niets en klaagt er niemand. Zo stonden de ±-knopjes
// bij *Aantal:* op een trait (`.skill-adj-btn`) als kale tekens van 9×24 px in
// een rij die verder wél opgemaakt was — gevonden met `scripts/css-nalopen.js`
// op 25 nov 2026, en de enige in zijn soort.
//
// Deze bewaker kijkt alleen naar **knoppen**, want dat is de categorie met
// gevolgen: je ziet niet dat je erop kunt drukken, en op een telefoon is 9 px
// niet te raken. Tailwind-klassen tellen niet mee (die komen van een CDN), en
// samengestelde namen (`best-card-niv--${k}`) evenmin: hun staart valt niet te
// kennen.
describe('Elke knop heeft opmaak', () => {
  it('draagt minstens één klasse die theme.css kent', () => {
    // **Commentaar eerst eruit.** Een toelichting noemt de klasse waar hij over
    // gaat (`.skill-adj-btn` staat zo in zijn eigen uitleg), en dan telt die
    // naam als "bekend" terwijl er geen regel meer staat. Daarmee bleef deze
    // bewaker groen toen ik de regel bij wijze van kanarie weghaalde.
    const css = fs.readFileSync(path.join(PUB_DIR, 'css', 'theme.css'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ');
    const bekend = new Set();
    for (const m of css.matchAll(/\.([a-zA-Z][a-zA-Z0-9_-]{2,})/g)) bekend.add(m[1]);

    const bestanden = fs.readdirSync(JS_DIR).filter(f => f.endsWith('.js'));
    const stammen = new Set();
    for (const f of bestanden) {
      const t = fs.readFileSync(path.join(JS_DIR, f), 'utf8');
      for (const m of t.matchAll(/([a-zA-Z][a-zA-Z0-9_-]*-)\$\{/g)) stammen.add(m[1]);
    }
    const viaStam = (n) => [...stammen].some(s => n.startsWith(s));
    const tailwind = /^(text|px|py|pt|pb|mt|mb|ml|mr|flex|grid|w|h|gap|top|left|right|bottom|z|absolute|relative|hidden|block|inline)-?/;

    const fout = [];
    for (const f of bestanden) {
      const t = fs.readFileSync(path.join(JS_DIR, f), 'utf8');
      for (const m of t.matchAll(/<button\s+class="([^"$]+)"/g)) {
        const klassen = m[1].trim().split(/\s+/).filter(Boolean);
        const kaal = klassen.filter(k => !bekend.has(k) && !viaStam(k) && !tailwind.test(k));
        if (kaal.length === klassen.length) {
          fout.push(`${f}:${t.slice(0, m.index).split('\n').length}  ${klassen.join(' ')}`);
        }
      }
    }
    assert.deepEqual(fout, [],
      'deze knoppen dragen geen enkele klasse die theme.css kent:\n  ' + fout.join('\n  '));
  });
});

// **Elke conditie heeft een icoon, en dat is niet alleen opmaak.**
// Het canvas tekent een merkteken op de token alleen als `COND_ICON[id]`
// bestaat (`if (m)`), dus zonder regel draagt die conditie geen teken — stil.
// En `condGroep()` leidt de **groep** af uit de kleur in diezelfde regel, dus
// een conditie zonder icoon valt terug op 'conditie' ook als hij situationeel
// is. Gemeten op 25 nov 2026: `flying` was de enige van de veertig zonder
// icoon, en stond daardoor in de verkeerde groep — precies de indeling die het
// commentaar in `dm-panel.js` zegt te hebben rechtgezet.
describe('Condities', () => {
  const knip = (src, naam, open, dicht) => {
    const i = src.indexOf(naam);
    assert.ok(i > 0, `${naam} niet gevonden`);
    const a = src.indexOf(open, i);
    let d = 0, b = a;
    for (; b < src.length; b++) { if (src[b] === open) d++; else if (src[b] === dicht) { d--; if (!d) break; } }
    return src.slice(a, b + 1).replace(/\/\/[^\n]*/g, '');   // commentaar eruit
  };

  it('geeft elke conditie een icoon', () => {
    const src = fs.readFileSync(path.join(JS_DIR, 'conditions.js'), 'utf8');
    const iconen = knip(src, 'const COND_ICON', '{', '}');
    const met = new Set([...iconen.matchAll(/^\s*'?([a-z0-9-]+)'?\s*:/gm)].map(m => m[1]));
    const ids = [...knip(src, 'const CONDITIONS', '[', ']').matchAll(/id:\s*'([a-z0-9-]+)'/g)].map(m => m[1]);

    assert.ok(ids.length > 30, 'de conditielijst is niet leeg geraakt');
    assert.deepEqual(ids.filter(i => !met.has(i)), [],
      'deze condities krijgen geen merkteken op de token, en vallen in de verkeerde groep');
    assert.deepEqual([...met].filter(i => !ids.includes(i)), [],
      'deze iconen horen bij een conditie die niet meer bestaat');
  });

  it('wijst naar symbolen die in de sprite staan', () => {
    const src = fs.readFileSync(path.join(JS_DIR, 'conditions.js'), 'utf8');
    const sprite = fs.readFileSync(path.join(PUB_DIR, 'img', 'icons.svg'), 'utf8');
    const iconen = knip(src, 'const COND_ICON', '{', '}');
    const namen = [...iconen.matchAll(/\[\s*'([a-z0-9-]+)'/g)].map(m => m[1]);
    const mist = [...new Set(namen)].filter(n => !sprite.includes(`id="icon-${n}"`));
    assert.deepEqual(mist, [], 'deze conditie-iconen staan niet in icons.svg: ' + mist.join(', '));
  });
});

// **Sectiekoppen en een dicht gepakt raster gaan niet samen.**
// `.cards-grid.tegel-raster` staat op `grid-auto-flow: row dense`, zodat de
// gaten die een opengeklapte tegel (2×2) achterlaat gevuld worden. Een kop over
// de volle breedte laat óók gaten achter — en dan trekt de browser de kaartjes
// die eróńder horen omhoog, de rij vóór hun eigen kop in. Zo stonden vier
// Berserker- en vier World Tree-features boven het kopje dat ze aankondigde.
describe('Het Heldenboek per sectie', () => {
  it('zet het dicht pakken uit zodra er koppen staan', () => {
    const css = fs.readFileSync(path.join(PUB_DIR, 'css', 'theme.css'), 'utf8');
    const regel = /\.cards-grid\.tegel-raster\.vd-secties\s*\{[^}]*grid-auto-flow:\s*row\s*;?[^}]*\}/.exec(css);
    assert.ok(regel, 'de sectie-stand moet `grid-auto-flow: row` zetten, anders schuiven de kaartjes omhoog');
    assert.ok(!/dense/.test(regel[0]), 'en zeker geen dense');

    const js = fs.readFileSync(path.join(JS_DIR, 'render-vaardigheden.js'), 'utf8');
    assert.match(js, /classList\.toggle\('vd-secties'/,
      'het raster krijgt die klasse niet, dus de regel hierboven doet niets');
  });
});

// **Het menu en de deur noemen hetzelfde ding.** De Naslag-dropdown staat als
// vaste knoppen in `index.html` en de deuren zelf in `_DEUREN`; dat zijn twee
// lijsten van hetzelfde, en die lopen uit elkaar. Zo heette de deur *Feats &
// Epic Boons* terwijl het menu *Feats & Boons* bleef zeggen — gemeld door de
// DM op 27 nov 2026. Je ziet het alleen als je de twee naast elkaar legt.
describe('De deuren van het Heldenboek', () => {
  it('noemt elke deur in het menu zoals de deur zelf heet', () => {
    const fs = require('fs');
    const path = require('path');
    const wortel = path.join(__dirname, '..');
    const html = fs.readFileSync(path.join(wortel, 'public', 'index.html'), 'utf8');
    const rv = fs.readFileSync(path.join(wortel, 'public', 'js', 'render-vaardigheden.js'), 'utf8');

    const van = rv.indexOf('const _DEUREN');
    assert.ok(van > 0, '_DEUREN staat niet meer waar het stond');
    const blok = rv.slice(van, rv.indexOf('\n];', van));
    const deuren = Object.fromEntries([...blok.matchAll(/\{ id: '([^']+)',\s*label: '([^']+)'/g)]
      .map(m => [m[1], m[2]]));
    assert.ok(Object.keys(deuren).length >= 5, `${Object.keys(deuren).length} deuren gevonden`);

    const scheef = [];
    for (const m of html.matchAll(/data-deur="([^"]+)"[^>]*>(?:<svg[\s\S]*?<\/svg>)?\s*([^<]*)</g)) {
      const id = m[1];
      const label = m[2].replace(/&amp;/g, '&').trim();
      if (!deuren[id]) { scheef.push(`${id} bestaat niet als deur`); continue; }
      if (label !== deuren[id]) scheef.push(`${id}: menu "${label}" ≠ deur "${deuren[id]}"`);
    }
    assert.ok(scheef.length === 0, 'menu en deur zeggen iets anders:\n  ' + scheef.join('\n  '));
  });
});

// **Naslag draagt overal dezelfde medaille.** Het open boek is in deze app
// het teken van het Logboek; Naslag had hem in de tabbalk, in het menu-item
// *Alles*, in de zoekchip en in de sectielabels, terwijl zijn eigen banner al
// een medaille droeg. Vijf plekken die hetzelfde moeten zeggen lopen uit
// elkaar zodra er een bijkomt — vandaar deze toets.
describe('Het icoon van Naslag', () => {
  const fs = require('fs');
  const path = require('path');
  const wortel = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(wortel, 'public', 'index.html'), 'utf8');
  const app  = fs.readFileSync(path.join(wortel, 'public', 'js', 'app.js'), 'utf8');
  const rv   = fs.readFileSync(path.join(wortel, 'public', 'js', 'render-vaardigheden.js'), 'utf8');

  it('is een medaille op elk van de vijf plekken', () => {
    // **Zoek op twee kenmerken.** Er zijn vier menu-items "Alles" (archief,
    // naslag, avontuur, diensten); op alleen die klasse zoeken vindt die van
    // het Archief, met zijn eigen map-icoon. Dat liet deze toets eerst een
    // fout melden die er niet was.
    const regel = (...zoek) => html.split('\n').find(r => zoek.every(z => r.includes(z)));
    for (const [wat, ...zoek] of [['de tabknop', 'naslag-nav-label'],
                                  ['het menu-item Alles', 'archief-menu-item--alles', 'data-section="vaardigheden"'],
                                  ['de zoekchip', 'data-gs-type="heldenboek"']]) {
      const r = regel(...zoek);
      assert.ok(r, `${wat} staat niet meer waar het stond`);
      assert.match(r, /#icon-award/, `${wat} draagt geen medaille`);
      assert.ok(!/#icon-book-open/.test(r), `${wat} draagt nog een boek`);
    }
    assert.match(app, /vaardigheden: `\$\{icon\('award'\)\} Naslag`/, 'het sectielabel');
    assert.match(app, /icon\('award'\)\} Naslag<\/div>/, 'de groepskop in het zoeken');
    assert.match(rv, /section-banner-icon-wrap">\$\{icon\('award'\)\}/, 'de banner');
  });

  it('valt op de voorpagina terug op de medaille, niet op een boek', () => {
    const a = app.indexOf('const deurIc = ');
    assert.ok(a > 0, 'de terugval staat niet meer waar het stond');
    const regel = app.slice(a, app.indexOf(';', a));
    assert.match(regel, /\|\| 'award'/, 'de terugval is geen medaille');
  });
});
