const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const pub = (f) => path.join(__dirname, '../public', f);
const lees = (f) => fs.readFileSync(pub(f), 'utf8');

// De browser haalt modules op met een versienummer erachter; node kent alleen het pad.
let T, V, B;
before(async () => {
  T = await import(pub('js/akte-tafel.js'));
  V = await import(pub('js/tekstvak.js'));
  B = await import(pub('js/akte-bewaren.js'));
});

describe('Tekst zetten en samenvoegen', () => {
  it('raakt alleen aan wat anders is', () => {
    const o = 'een twee drie', n = 'een TWEE drie', d = V.verschil(o, n);
    assert.deepEqual(d, { van: 4, tot: 8, tekst: 'TWEE' });
    assert.deepEqual(V.verschil('aa', 'aaa'), { van: 2, tot: 2, tekst: 'a' });
    assert.deepEqual(V.verschil('x', 'x'), { van: 1, tot: 1, tekst: '' });
  });
  it('knipt een teken van twee helften niet doormidden', () => {
    const d = V.verschil('a😀b', 'a😁b');
    assert.equal(d.tekst, '😁'); assert.equal(d.van, 1); assert.equal(d.tot, 3);
  });
  it('voegt samen wat op een andere regel staat, in allebei de volgordes', () => {
    const basis = 'een\ntwee\ndrie\nvier';
    const mijn = 'EEN\ntwee\ndrie\nvier', hun = 'een\ntwee\ndrie\nvier!';
    assert.equal(V.samenvoegen(basis, mijn, hun), 'EEN\ntwee\ndrie\nvier!');
    assert.equal(V.samenvoegen(basis, hun, mijn), 'EEN\ntwee\ndrie\nvier!');
  });
  it('kiest niet als het dezelfde regel is', () => {
    assert.equal(V.samenvoegen('de deur is dicht', 'de DEUR is dicht', 'de deur is OPEN'), null);
    assert.equal(V.samenvoegen('a\nb', 'a\nX', 'a\nY'), null);
  });
  it('neemt de enige die iets veranderde', () => {
    assert.equal(V.samenvoegen('a', 'a', 'b'), 'b');
    assert.equal(V.samenvoegen('a', 'b', 'a'), 'b');
  });
});

describe('Een akte bewaren', () => {
  // Een server, een scherm en een klok van niks. `loop` laat de eerstvolgende timer afgaan.
  function opzet({ tekst = 'begin\nmidden\neind', klad = null } = {}) {
    const s = { server: tekst, versie: 'v1', n: 1, offline: false, gestuurd: 0 };
    const w = { tekst, klad, standen: [], vragen: [], timers: [], ms: [] };
    const b = B.maakAkteBewaarder({
      lees: () => w.tekst,
      vervang: (t) => { w.tekst = t; },
      stuur: async (t, basis) => {
        s.gestuurd++;
        if (s.offline) throw Object.assign(new Error('Geen verbinding.'), { status: 0 });
        if (basis !== s.versie) throw Object.assign(new Error('x'), { status: 409, data: { tekst: s.server, versie: s.versie } });
        s.server = t; s.versie = 'v' + (++s.n);
        if (w.tijdens) { const f = w.tijdens; w.tijdens = null; f(); }
        return { versie: s.versie };
      },
      kladje: { lees: () => w.klad, zet: (k) => { w.klad = { ...k }; }, weg: () => { w.klad = null; } },
      meld: (st) => w.standen.push(st), vraag: (v) => w.vragen.push(v),
      straks: (f, ms) => { w.timers.push(f); w.ms.push(ms); return f; },
      stop: (f) => { w.timers = w.timers.filter(x => x !== f); },
    });
    const typ = (t) => { w.tekst = t; b.tik(); };
    const loop = async () => { const f = w.timers.shift(); await f?.(); };
    const elders = (t) => { s.server = t; s.versie = 'v' + (++s.n); };
    return { s, w, b, typ, loop, elders };
  }

  it('houdt bij elke aanslag een kladje, tot de server precies die tekst heeft', async () => {
    const { s, w, b, typ, loop } = opzet();
    b.begin(w.tekst, 'v1');
    typ('begin!\nmidden\neind');
    assert.equal(w.klad.tekst, 'begin!\nmidden\neind');
    assert.equal(s.gestuurd, 0, 'nog niet bij elke letter naar de server');
    await loop();
    assert.equal(s.server, 'begin!\nmidden\neind');
    assert.equal(w.klad, null);
  });
  it('gaat door met wat je typte terwijl hij bezig was', async () => {
    const { s, w, b, typ } = opzet();
    b.begin(w.tekst, 'v1');
    typ('een'); w.tijdens = () => typ('een twee');
    await b.nu();
    assert.equal(s.server, 'een twee');
    assert.equal(w.klad, null);
  });
  it('probeert het zelf opnieuw, steeds iets later, en houdt het kladje', async () => {
    const { s, w, b, typ, loop } = opzet();
    b.begin(w.tekst, 'v1');
    s.offline = true; typ('zonder wifi');
    await loop(); await loop(); await loop();
    assert.equal(w.standen.at(-1), 'kladje');
    assert.equal(w.klad.tekst, 'zonder wifi');
    assert.deepEqual(w.ms.slice(-3), [2000, 4000, 8000]);
    s.offline = false; await loop();
    assert.equal(s.server, 'zonder wifi');
    assert.equal(w.standen.at(-1), 'bewaard');
  });
  it('zet het kladje van de vorige keer terug', async () => {
    const { s, w, b, loop } = opzet({ klad: { tekst: 'begin\nmidden\neind en nog iets', basis: 'begin\nmidden\neind', versie: 'v1' } });
    assert.equal(b.begin(w.tekst, 'v1'), 'terug');
    assert.equal(w.tekst, 'begin\nmidden\neind en nog iets');
    await loop();
    assert.equal(s.server, w.tekst);
  });
  it('voegt een oud kladje samen met wat er intussen op de server kwam', async () => {
    const { w, b } = opzet({ tekst: 'BEGIN\nmidden\neind', klad: { tekst: 'begin\nmidden\neind!', basis: 'begin\nmidden\neind', versie: 'v0' } });
    b.begin(w.tekst, 'v1');
    assert.equal(w.tekst, 'BEGIN\nmidden\neind!');
  });
  it('voegt twee schermen samen als ze ergens anders schreven', async () => {
    const { s, w, b, typ, loop, elders } = opzet();
    b.begin(w.tekst, 'v1');
    elders('begin\nmidden\neind van de iPad');
    typ('begin van de laptop\nmidden\neind'); await loop();
    assert.equal(s.server, 'begin van de laptop\nmidden\neind van de iPad');
    assert.equal(w.tekst, s.server);
    assert.equal(w.vragen.length, 0);
  });
  it('vraagt het bij dezelfde regel, en stuurt tot het antwoord niets', async () => {
    const { s, w, b, typ, loop, elders } = opzet();
    b.begin(w.tekst, 'v1');
    elders('iPad\nmidden\neind'); typ('laptop\nmidden\neind'); await loop();
    assert.equal(w.vragen.length, 1);
    typ('laptop erbij\nmidden\neind'); await b.nu();
    assert.equal(s.server, 'iPad\nmidden\neind');
    assert.equal(w.klad.tekst, 'laptop erbij\nmidden\neind');
    assert.equal(w.vragen.length, 1, 'niet nog een keer vragen'); assert.equal(s.gestuurd, 1);
    await b.kies('mijn');
    assert.equal(s.server, 'laptop erbij\nmidden\neind');
  });
  it('kan ook die van het andere scherm nemen', async () => {
    const { s, w, b, typ, loop, elders } = opzet();
    b.begin(w.tekst, 'v1');
    elders('iPad\nmidden\neind'); typ('laptop\nmidden\neind'); await loop();
    await b.kies('hun');
    assert.equal(w.tekst, 'iPad\nmidden\neind'); assert.equal(s.server, w.tekst); assert.equal(w.klad, null);
  });
  it('ververst alleen een scherm waar niets openstaat', () => {
    const { w, b } = opzet();
    b.begin(w.tekst, 'v1');
    assert.equal(b.ververs('nieuw', 'v2'), true); assert.equal(w.tekst, 'nieuw');
    w.tekst = 'nieuw en van mij';
    assert.equal(b.ververs('van hun', 'v3'), false); assert.equal(w.tekst, 'nieuw en van mij');
  });
});

describe('De tekst in kleur', () => {
  const kaal = (h) => h.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const TEKST = '# Hoofd\n## Kop met [[Naam|bij]]\n\n> [!gevecht] Het "hof"\n> **vet** & <script>\n> \ngewoon *x* DC14 en DC 15 {rood:au}\n![[a.png|bij]]\n- lijst\n1. een\n| a | b |\n---\n> citaat\n  ruimte  ';
  it('laat elke letter staan waar hij stond', () => {
    const r = T.kleurRegels(TEKST);
    assert.equal(r.length, TEKST.split('\n').length);
    assert.equal(r.map(x => kaal(x.html)).join('\n'), TEKST);
  });
  it('laat geen html uit de tekst door', () => {
    assert.ok(!T.kleurRegels(TEKST).some(r => /<script/.test(r.html)));
    assert.ok(!/<img/.test(T.kleurRegels('> [!gevecht] <img onerror=x>')[0].html));
  });
  it('kleurt een blok door tot het ophoudt', () => {
    const c = T.kleurRegels('> [!buit] Kist\n> erin\n\n> los').map(r => r.cls);
    assert.match(c[0], /at-blok--buit at-blok-kop/); assert.match(c[1], /at-blok--buit/); assert.equal(c[2], ''); assert.equal(c[3], 'at-citaat');
  });
  it('ziet een naam die je nog typt niet als één lange naam met de volgende', () => {
    const t = '[[Bram hij heeft [[Teun]] gezien', kent = (n) => n === 'Teun';
    assert.ok(!T.kleurRegels(t, { kent })[0].html.includes('at-mis'));
    assert.deepEqual(T.draad(t, { kent }), []);
  });
  it('zegt alleen dat iets ontbreekt als hij het zeker weet', () => {
    const met = (kent) => T.kleurRegels('[[Teun]]', { kent: () => kent })[0].html.includes('at-mis');
    assert.equal(met(false), true); assert.equal(met(true), false); assert.equal(met(null), false);
  });
  it('verandert nergens de maat van een letter: dan staat je cursor ernaast', () => {
    const css = lees('css/theme.css'), blok = css.slice(css.indexOf('/* ══ De schrijftafel van een akte'));
    for (const m of blok.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const op = m[1].trim();
      if (!/\.at-(teken\b|kop\b|kop--|naam|beeld|mis|dc|citaat|breuk|blok|kopnaam|tabel|lijst)/.test(op) || /::|at-tk/.test(op)) continue;
      assert.doesNotMatch(m[2], /font|letter-spacing|padding|margin|border(?!-radius)|line-height/, op);
    }
    assert.match(blok, /\.at-laag, \.akte-schrijf-ta \{[^}]*font:/);
  });
});

describe('De rode draad en zoeken', () => {
  const ctx = { kent: (n) => n === 'Teun', klopt: (s, k) => s === 'gevecht' ? k === 'Het hof' : null, bestand: (r) => !/\.png/.test(r) ? null : false, geluid: (id) => id === 'lied' };
  it('telt per sectie alleen het eigen stuk', () => {
    const d = T.draad('voorwoord\n## Een\n> [!gevecht] Het hof\n[[Teun]] en [[Niemand]] en [[Niemand|hem]]\n### Twee\n> [!gevecht] Weg\n![[x.png]] ![[lied]]', ctx);
    assert.deepEqual(d.map(s => s.titel), ['Een', 'Twee']);
    assert.deepEqual(d[0].tekens.map(t => t.soort), ['gevecht']);
    assert.deepEqual(d[0].open.map(o => o.wat), ['Niemand']);
    assert.deepEqual(d[1].tekens.map(t => t.soort), ['gevecht', 'beeld', 'geluid']);
    assert.deepEqual(d[1].open.map(o => o.soort + o.regel), ['blok5', 'bestand6']);
  });
  it('kent een stuk vóór de eerste kop alleen als er iets in zit', () => {
    assert.equal(T.draad('zomaar\n## Een', ctx).length, 1);
    assert.equal(T.draad('[[Niemand]]\n## Een', ctx)[0].niveau, 0);
  });
  it('vindt zonder op accenten of hoofdletters te letten, op de goede plek', () => {
    const t = '## Ursûn\nde ursun en URSÛN', r = T.zoekIn(t, 'ursun');
    assert.equal(r.length, 3);
    for (const x of r) assert.equal(T.plat(t.slice(x.pos, x.pos + x.lengte)), 'ursun');
    assert.equal(r[2].sectie, 'Ursûn'); assert.equal(r[2].regel, 1);
    assert.deepEqual(T.zoekIn(t, 'u'), []);
  });
});

describe('Invoegen met een schuine streep', () => {
  const bronnen = { gevecht: [{ naam: 'Bij de poort' }, { naam: 'Het hof' }], kaartje: [{ naam: 'Ursûn' }], omgeving: [{ naam: 'Stijgend water', kop: 'water' }] };
  const rijen = (q, o) => T.slashRijen(q, { bronnen, ...o });
  it('gaat open aan het begin van een woord en nergens anders', () => {
    const op = (t) => T.slashBij(t, t.length);
    assert.deepEqual(op('tekst /gev h'), { van: 6, q: 'gev h' });
    assert.deepEqual(op('regel\n/'), { van: 6, q: '' });
    for (const t of ['en/of', '1/2', 'http://x', 'a / ', 'niets']) assert.equal(op(t), null, t);
  });
  it('vindt de soort op een half woord en daarna de naam', () => {
    assert.equal(rijen('gev')[0].id, 'gevecht');
    assert.equal(rijen('loot')[0].id, 'buit');
    assert.deepEqual(rijen('gev hof').map(r => [r.soort, r.kop]), [['gevecht', 'Het hof']]);
    assert.equal(rijen('hof')[0].kop, 'Het hof');
    assert.equal(rijen('omgeving water')[0].kop, 'water');
    assert.deepEqual(rijen('zzz'), []); assert.deepEqual(rijen('zzz hof'), []);
  });
  it('neemt mee wat je erachter typt', () => {
    const [r] = rijen('check DC 14 Stealth');
    assert.equal(r.soort, 'check'); assert.equal(r.kop, 'DC 14 Stealth');
  });
  it('biedt een nieuw kaartje aan, maar niet als de naam er al is', () => {
    assert.ok(rijen('kaartje Kwartel').at(-1).nieuw);
    assert.ok(!rijen('kaartje ursun').some(r => r.nieuw));
  });
  it('zet bovenaan wat je het vaakst gebruikt, en nergens dubbel', () => {
    const l = rijen('', { telling: { brief: 9, buit: 3 } });
    assert.deepEqual(l.slice(0, 2).map(r => r.id), ['brief', 'buit']);
    assert.equal(new Set(l.map(r => r.id)).size, l.length);
    assert.equal(l.length, T.SOORTEN.length);
  });
  it('geeft elke soort een eigen toets en een teken uit de sprite', () => {
    const sprite = lees('img/icons.svg');
    assert.equal(new Set(T.SOORTEN.map(s => s.toets)).size, T.SOORTEN.length);
    for (const s of T.SOORTEN) assert.ok(sprite.includes(`id="icon-${s.icon}"`), s.icon);
  });
  it('zet een blok los, zonder witregels te stapelen', () => {
    const zet = (t, van, tot, stuk, o) => { const l = T.landing(t, van, tot, stuk, o); return t.slice(0, l.van) + l.tekst + t.slice(l.tot); };
    assert.equal(zet('zin /gev', 4, 8, 'BLOK', { blok: true }), 'zin\n\nBLOK\n\n');
    assert.equal(zet('zin\n\n/x\n\nna', 5, 7, 'BLOK', { blok: true }), 'zin\n\nBLOK\n\nna');
    assert.equal(zet('/x', 0, 2, '## ', { marker: true }), '## ');
    assert.equal(zet('bij /k thuis', 4, 6, '[[Teun]]'), 'bij [[Teun]] thuis');
  });
});

describe('Het schrijfscherm', () => {
  const js = lees('js/akte-schrijven.js'), app = lees('js/app.js');
  it('zet nergens tekst buiten het ongedaan maken om', () => {
    assert.doesNotMatch(js, /\bta\)?\.value\s*=[^=]|setRangeText/);
    const fmt = app.slice(app.indexOf('window._fmt = '), app.indexOf('window._fmtVoorbeeld = '));
    assert.doesNotMatch(fmt, /ta\.value\s*=[^=]/);
    assert.equal((fmt.match(/zetTekst\(/g) || []).length, 7);
  });
  it('tekent het tekstvak maar één keer per keer openen', () => {
    assert.equal((js.match(/(?<!function )_teken\(\);/g) || []).length, 1);
  });
  it('kijkt op een Mac naar de toets en blijft van de accenten af', () => {
    const stuk = js.slice(js.indexOf('const _MAC_LETTER'), js.indexOf('const _tellen')).replace('export ', '').replace(/const _toetsTekst.*\n/, '');
    const f = new Function('_MAC', `${stuk}; return altLetter;`)(false);
    const t = (key, code, mac, x = {}) => f({ altKey: true, key, code, ...x }, mac);
    assert.equal(t('ß', 'KeyS', true), 's');
    assert.equal(t('s', 'KeyS', false), 's');
    assert.equal(t('Dead', 'KeyE', true), ''); assert.equal(t('ç', 'KeyC', true), '');
    assert.equal(t('e', 'KeyE', false), 'e');
    assert.equal(t('€', 'KeyE', false, { ctrlKey: true }), '', 'AltGr is geen sneltoets');
    assert.equal(t('q', 'KeyA', false), 'q', 'op een AZERTY telt de letter');
  });
  it('opent niet zonder de tekst van de server', () => {
    const open = js.slice(js.indexOf('export async function openAkteSchrijven'));
    assert.match(open, /catch \(e\) \{[^}]*return; \}/);
  });
  it('heeft geen knoppen die iets onthullen: die zitten in de lade', () => {
    const vb = js.slice(js.indexOf('function _tekenVoorbeeld'), js.indexOf('// ── Invoegen met een'));
    assert.doesNotMatch(vb, /acties: true/);
  });
});
