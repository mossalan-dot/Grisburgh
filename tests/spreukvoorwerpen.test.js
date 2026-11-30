// **Wat een spreuk je aan voorwerp geeft.** Dertien spreuken laten iets achter
// met een AC, HP of een telbaar aantal uses; `bronnen/spreukvoorwerpen.json` is
// de enige bron van die koppeling en `lib/bronnen.js` hangt hem aan de spreuk,
// precies zoals `_metgezel` dat al deed.
//
// Drie dingen staan hier op het spel. Dat elke regel naar een spreuk wijst die
// écht bestaat (een typefout maakt er anders stil een wees van). Dat er **geen
// spreuktekst** in die bron staat — dat is dezelfde grens als bij
// `features-elders.json`: namen en getallen mogen mee, tekst uit het boek niet.
// En dat een kale campagne hem óók krijgt: er valt niets te beschermen aan
// "AC 20".
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const W = path.join(__dirname, '..');
const BRON = require('../bronnen/spreukvoorwerpen.json');
const bronnen = require('../lib/bronnen.js');
const spells = require('../bronnen/spells-2024.json');
const SPREUKEN = spells.results || spells.spells || spells;

const nrm = (s) => String(s || '').replace(/[’']/g, "'").toLowerCase();

describe('De bronlijst', () => {
  it('heeft dertien voorwerpen, in twee groepen', () => {
    assert.equal(BRON.voorwerpen.length, 13);
    const per = {};
    for (const v of BRON.voorwerpen) per[v.groep] = (per[v.groep] || 0) + 1;
    assert.deepEqual(per, { boedel: 8, wapen: 5 });
  });

  it('wijst met elke regel naar een spreuk die bestaat', () => {
    const wezen = BRON.voorwerpen
      .filter(v => !SPREUKEN.some(s => nrm(s.name) === nrm(v.geeft)))
      .map(v => `${v.naam} → ${v.geeft}`);
    assert.deepEqual(wezen, [], 'deze wijzen naar een spreuk die er niet is: ' + wezen.join(', '));
  });

  it('geeft elke regel een eigen id en een eigen naam', () => {
    const ids = BRON.voorwerpen.map(v => v.id);
    assert.equal(new Set(ids).size, ids.length, 'dubbel id');
    for (const v of BRON.voorwerpen) {
      assert.ok(v.id && v.naam && v.geeft && v.soort === 'spreuk', `${v.id || '?'} is niet compleet`);
    }
  });

  // De zeef zelf: elke regel hoort een AC, HP, een aantal, uses, een schaderegel
  // of iets dat hij draagt te hebben. Zonder zo'n getal vertelt een kaartje je
  // niets wat je niet al in de spreuktekst leest — en dan hoort hij hier niet.
  it('laat niets toe zonder een getal om bij te houden', () => {
    const leeg = BRON.voorwerpen
      .filter(v => ['ac', 'hp', 'aantal', 'uses', 'damage', 'healing', 'draagt', 'waarde']
        .every(k => v[k] === undefined || v[k] === null || v[k] === ''))
      .map(v => v.naam);
    assert.deepEqual(leeg, [], 'deze hebben niets bij te houden: ' + leeg.join(', '));
  });

  // Dezelfde grens als bij features-elders.json: namen en getallen mogen mee,
  // tekst uit het boek niet. `kort` is onze eigen aantekening en mag dus wel,
  // maar blijft kort — een alinea is een overgeschreven alinea.
  it('bevat geen spreuktekst', () => {
    for (const v of BRON.voorwerpen) {
      assert.ok(!('desc' in v), `${v.naam} draagt een desc`);
      for (const [k, w] of Object.entries(v)) {
        if (typeof w !== 'string' || k === 'kort') continue;
        assert.ok(w.length < 60, `${v.naam}.${k} is te lang voor een naam of getal: ${w}`);
      }
      if (v.kort) assert.ok(v.kort.length <= 150, `${v.naam}.kort leest als een alinea`);
    }
  });
});

describe('Hoe het aan de spreuk hangt', () => {
  const geladen = (volledig) => {
    const d = bronnen.bronVoor('spells-2024', { volledig, eigen: {} });
    return d.results || d;
  };

  it('hangt het aan precies dertien spreuken', () => {
    const l = geladen(true);
    assert.equal(l.filter(s => s._voorwerp).length, 13);
  });

  it('laat de metgezellen ongemoeid', () => {
    const l = geladen(true);
    assert.equal(l.filter(s => s._metgezel).length, 15,
      'de koppeling naar de metgezellen is veranderd');
  });

  it('geeft élke spreuk een duur, want die kost niets', () => {
    const l = geladen(true);
    assert.equal(l.filter(s => !s._duur).length, 0);
    const blade = l.find(s => s.name === 'Shadow Blade');
    assert.equal(blade._duur.rondes, 10);
    assert.equal(blade._duur.concentratie, true);
    assert.equal(blade._duur.verdwijnt, 'gevecht');
    assert.match(blade._duur.maat, /10 rondes/);
  });

  // Een kale campagne krijgt geen spreuktekst, maar hier valt niets te
  // beschermen: "AC 20" en "2d8 psychic" zijn getallen uit een tabel.
  it('gaat ook naar een campagne die de teksten niet mag zien', () => {
    const kaal = geladen(false);
    assert.equal(kaal.filter(s => s._voorwerp).length, 13,
      'een kale campagne krijgt de koppeling niet');
    const blade = kaal.find(s => s.name === 'Shadow Blade');
    assert.equal(blade._voorwerp.damage, '2d8 psychic');
    assert.ok(!(blade.desc || []).length, 'de kale campagne krijgt wél de tekst — dat is iets anders');
  });

  it('staat in de whitelist, zodat de client hem kan ophalen', () => {
    assert.ok(bronnen.bronVoor('spreukvoorwerpen', { volledig: false }),
      'de bron is niet op te halen — dan is hij voor de client onzichtbaar');
  });
});

describe('Het blok in het spreukdetail', () => {
  // De échte renderer uit de module knippen en in een vm draaien: de toets
  // hoort op de code te staan en niet op een kopie ervan.
  function blok() {
    const src = fs.readFileSync(path.join(W, 'public/js/render-spreuken.js'), 'utf8');
    const van = src.indexOf('const _VW_VELD = [');
    const tot = src.indexOf('// ── Tegels ─');
    assert.ok(van > 0 && tot > van, 'het blok staat niet meer waar het stond');
    const zand = { icon: () => '<svg></svg>', esc: (x) => String(x) };
    vm.runInNewContext(src.slice(van, tot) + '\nthis.uit = _voorwerpBlokHtml;', zand);
    return zand.uit;
  }
  const html = blok();

  it('toont alleen de velden die er staan', () => {
    const h = html({ _voorwerp: { naam: 'Shadow Blade', damage: '2d8 psychic', props: ['Finesse', 'Light'] },
                     _duur: { maat: '10 rondes' } });
    assert.match(h, /Schade/);
    assert.match(h, /Finesse · Light/, 'de eigenschappen worden niet samengevoegd');
    assert.ok(!/\bAC\b/.test(h), 'er staat een AC-regel bij iets zonder AC');
    assert.ok(!/Geneest/.test(h), 'er staat een lege genezingsregel');
  });

  it('zet de duur onderaan, en laat hem weg als die er niet is', () => {
    const met = html({ _voorwerp: { naam: 'X', ac: 20 }, _duur: { maat: '1 uur' } });
    assert.match(met, /Hoe lang[\s\S]*1 uur/);
    const zonder = html({ _voorwerp: { naam: 'X', ac: 20 }, _duur: { maat: '' } });
    assert.ok(!/Hoe lang/.test(zonder), 'een lege duur levert toch een regel');
    assert.match(zonder, /\bAC\b/, 'de rest van het blok valt weg');
  });

  it('schrijft een aantal en uses uit zoals je het zegt', () => {
    assert.match(html({ _voorwerp: { naam: 'Goodberry', aantal: 10 } }), /10 stuks/);
    assert.match(html({ _voorwerp: { naam: 'Eén', aantal: 1 } }), /1 stuk\b/);
    assert.match(html({ _voorwerp: { naam: 'Soul Cage', uses: 6 } }), /6×/);
  });

  it('komt niet in beeld bij een spreuk die niets geeft', () => {
    assert.equal(html({ _duur: { maat: '10 rondes' } }), '');
    assert.equal(html({}), '');
  });

  it('draait op de echte bron zonder gaten', () => {
    const l = bronnen.bronVoor('spells-2024', { volledig: true }).results;
    for (const s of l.filter(x => x._voorwerp)) {
      const h = html(s);
      assert.ok(h.includes('spreuk-voorwerp'), `${s.name} levert geen blok`);
      assert.ok(/Hoe lang|AC|Schade|Hoeveel|Te gebruiken|Draagt/.test(h), `${s.name} levert een leeg blok`);
    }
  });
});

// ── De bedrading, met een écht verzoek ──────────────────────────────────────
// `duurVoor` toetsen zegt niets over wie hem aanroept. Gemeten op productie:
// van de 524 spreuken in de bibliotheek had er precies één geen duur —
// Grisburghs eigen *Virtue* ("1 round"), want een eigen spreuk komt uit
// `spells.json` en gaat niet langs `bronVoor`. Sharari kent hem. Dit is dus de
// toets op de bedrading en niet op de regel.
const http = require('http');
const os   = require('os');
const { before, after } = require('node:test');

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-spreukvw-${Date.now()}-${Math.random().toString(36).slice(2)}`);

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

describe('De duur komt ook bij een eigen spreuk aan', () => {
  let server, io, dm;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    await req(server, 'POST', '/api/spreuken/eigen',
      { name: 'Virtue', level: 0, school: 'Abjuration', duration: '1 round' }, dm);
    await req(server, 'POST', '/api/spreuken/eigen',
      { name: 'Eeuwige Luim', level: 2, school: 'Illusion', duration: 'Concentration, up to 10 minutes' }, dm);
  });

  after(async () => {
    io?.close?.();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
    delete process.env.GRISBURGH_DATA_DIR;
  });

  it('geeft een eigen spreuk dezelfde afgeleide duur als een spreuk uit de bron', async () => {
    const r = await req(server, 'GET', '/api/spreuken/eigen', null, dm);
    assert.equal(r.status, 200);
    const virtue = (r.body.results || []).find(s => s.name === 'Virtue');
    assert.ok(virtue, 'de eigen spreuk komt niet terug');
    assert.ok(virtue._duur, 'een eigen spreuk krijgt geen duur — dan is hij de enige zonder');
    assert.equal(virtue._duur.rondes, 1);
    assert.equal(virtue._duur.maat, '1 ronde');
  });

  it('leest Concentration ook bij een eigen spreuk', async () => {
    const r = await req(server, 'GET', '/api/spreuken/eigen', null, dm);
    const luim = (r.body.results || []).find(s => s.name === 'Eeuwige Luim');
    assert.equal(luim._duur.rondes, 100);
    assert.equal(luim._duur.concentratie, true);
    assert.equal(luim._duur.verdwijnt, 'gevecht');
  });

  it('haalt de koppeling op langs de bron-route, ook als speler', async () => {
    const r = await req(server, 'GET', '/api/bron/spells-2024', null, dm);
    assert.equal(r.status, 200);
    const l = r.body.results || r.body;
    assert.equal(l.filter(s => s._voorwerp).length, 13, 'de route levert de koppeling niet');
    assert.equal(l.filter(s => !s._duur).length, 0, 'de route levert de duur niet');
  });
});
