// **"Ik kan een afbeelding uploaden, maar krijg niet de bekende focuspicker."**
//
// Een wezen was de laatste plek die een plaat aannam zonder te vragen wát er
// in beeld moest blijven. Dat is geen schoonheidsfoutje: de tegel in het
// bestiarium is 3/4 en snijdt bij (`object-fit: cover`), en het portret op een
// tekstblad is een rondje van 26 px — van een brede plaat blijft daar het
// midden over, en dat is bij een wezen zelden het kopje. Gemeten op productie:
// 46 wezens hebben een plaat, nul hadden een focuspunt, want het veld bestond
// niet.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*(\/\/|\*|\/\*)/.test(r)).join('\n');

describe('Het focuspunt van een wezen', () => {
  const dm  = kaal(lees('public/js/dm-panel.js'));
  const rb  = kaal(lees('public/js/render-bestiarium.js'));
  const css = lees('public/css/theme.css');

  it('gebruikt de gedeelde kiezer en geen eigen variant', () => {
    // Er zijn er eerder drie geweest, en twee ervan rekenden verkeerd — zie de
    // kop boven `window._fpBlokHtml` in render-campagne.js. Eén plek dus.
    const a = dm.indexOf('function _monsterImgRowHtml(');
    assert.ok(a > 0, 'de portret-rij van de monster-editor staat er niet');
    const blok = dm.slice(a, dm.indexOf('function _monsterFocusHaak('));
    assert.match(blok, /window\._fpBlokHtml/, 'de editor biedt geen focuskiezer aan');
    assert.ok(!/fp-wrap|fp-crosshair/.test(blok), 'er wordt een eigen kiezer nagebouwd');
  });

  it('toont de twee uitsnedes die een wezen echt krijgt', () => {
    const a = dm.indexOf('function _monsterImgRowHtml(');
    const blok = dm.slice(a, dm.indexOf('function _monsterFocusHaak('));
    assert.match(blok, /fp-prev--tegel/, 'de preview van de tegel ontbreekt');
    assert.match(blok, /fp-prev--rond/, 'de preview van het ronde portret ontbreekt');
  });

  // Een preview die een andere uitsnede toont dan het echte kaartje is erger
  // dan geen preview: je zet het kruisje op wat in het strookje goed staat en
  // op de tegel valt het hoofd er alsnog af. Vandaar deze som.
  it('heeft een preview in de verhouding van de tegel zelf', () => {
    const tegel = css.match(/\.tegel\.entity-card \{[\s\S]*?aspect-ratio:\s*(\d+)\s*\/\s*(\d+)/);
    assert.ok(tegel, 'de tegel heeft geen aspect-ratio meer');
    const prev = css.match(/\.fp-prev--tegel \{[^}]*width:\s*(\d+)px;\s*height:\s*(\d+)px/);
    assert.ok(prev, '.fp-prev--tegel staat niet in de stylesheet');
    const echt = Number(tegel[1]) / Number(tegel[2]);
    const uit  = Number(prev[1]) / Number(prev[2]);
    assert.ok(Math.abs(echt - uit) < 0.02,
      `de preview is ${uit.toFixed(2)} breed-staand en de tegel ${echt.toFixed(2)}`);
  });

  it('bewaart hem bij het verslepen, zonder op Opslaan te wachten', () => {
    // De plaat wordt bij het kiezen al opgeslagen; dan hoort het focuspunt dat
    // ook te doen. De helft van een handeling bewaren is het soort verschil
    // waar niemand op rekent.
    const a = dm.indexOf('function _monsterFocusHaak(');
    assert.ok(a > 0, 'er is geen haak die het focuspunt opvangt');
    const blok = dm.slice(a, a + 900);
    assert.match(blok, /window\._fpOnChange = /, 'de kiezer meldt zijn uitkomst aan niemand');
    assert.match(blok, /updateMonster\(_editingMonsterId, \{ imgFocus: waarde \}\)/,
      'de uitkomst wordt niet opgeslagen');
    assert.match(blok, /_editingMonsterIsNew \|\| !_editingMonsterId/,
      'bij een nieuw wezen bestaat er nog niets om bij te werken');
  });

  it('reist mee in de opslagknop van een nieuw wezen', () => {
    assert.match(dm, /imageId: _editingMonsterImageId, imgFocus: _editingMonsterFocus/,
      'een nieuw wezen bewaart zijn focuspunt niet');
  });

  it('vergeet het punt zodra er een andere plaat komt', () => {
    // Een punt in de vórige plaat zegt niets over deze.
    assert.match(dm, /updateMonster\(_editingMonsterId, \{ imageId: fileId, imgFocus: '' \}\)/,
      'het oude focuspunt blijft op een nieuwe afbeelding staan');
  });

  it('wordt in het bestiarium ook echt toegepast — op beide uitsnedes', () => {
    assert.match(rb, /const _focusStyle = \(m\) =>/, 'de renderer kent geen focuspunt');
    const tegel = rb.match(/<img class="tegel-img"[^\n]*/);
    assert.ok(tegel && /_focusStyle\(m\)/.test(tegel[0]), 'de tegel negeert het focuspunt');
    const portret = rb.match(/<img class="tegel-vel-portret"[^\n]*/);
    assert.ok(portret && /_focusStyle\(m\)/.test(portret[0]),
      'het ronde portret op een tekstblad negeert het focuspunt');
  });
});

// En de bedrading. `_bestiariumForTier` is een **whitelist**: wat er niet in
// staat gaat niet de deur uit. Zonder die ene regel ziet de DM de uitsnede die
// hij koos en de speler die niet — precies het soort verschil dat niemand
// meldt, want beide schermen tonen gewoon een plaat.
describe('De speler krijgt hetzelfde focuspunt als de DM', () => {
  const DATA_DIR = path.join(os.tmpdir(), 'grisburgh-wezenfocus-test');
  let server, io2, dm, speler, gid;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../lib/media-usage', '../routes/api', '../routes/auth']) {
      delete require.cache[require.resolve(m)];
    }
    const mod = require('../server'); server = mod.server; io2 = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req('POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;

    await req('POST', '/api/groups', { name: 'De Tafel', password: 'tafel' }, dm);
    gid = (await req('GET', '/api/groups', null, dm)).body.groups.find(g => g.name === 'De Tafel').id;
    const held = (await req('POST', '/api/entities/personages',
      { name: 'Wilmer', subtype: 'speler', data: { groep: gid } }, dm)).body.id;
    speler = (await req('POST', '/api/auth/player-login',
      { campagne: 'grisburgh', characterId: held, password: 'tafel' })).cookie;
  });

  after(async () => {
    await io2.close();
    await new Promise(r => server.close(r));
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  function req(method, p, body, cookie) {
    return new Promise((resolve, reject) => {
      const data = body ? JSON.stringify(body) : null;
      const r = http.request({ port: server.address().port, path: p, method,
        headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}),
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}) } }, (res) => {
        let buf = '';
        res.on('data', d => { buf += d; });
        res.on('end', () => {
          let uit = null; try { uit = JSON.parse(buf); } catch {}
          resolve({ status: res.statusCode, body: uit, cookie: res.headers['set-cookie']?.[0]?.split(';')[0] });
        });
      });
      r.on('error', reject);
      if (data) r.write(data);
      r.end();
    });
  }

  it('bewaart het punt en stuurt het mee, al op naam-niveau', async () => {
    const maak = await req('POST', '/api/monsters',
      { name: 'ZZZ Proefwezen', imageId: 'f_proef', imgFocus: '30% 20%' }, dm);
    assert.strictEqual(maak.status, 201);
    assert.strictEqual(maak.body.imgFocus, '30% 20%', 'de route neemt het veld niet aan');
    const id = maak.body.id;

    // Op *naam* weet de party alleen hoe hij heet — en ziet ze dus zijn plaat
    // op de tegel staan. Juist daar moet het punt al meekomen.
    await req('PUT', `/api/bestiarium/${id}`, { niveau: 'naam', groep: gid }, dm);

    const uit = await req('GET', '/api/bestiarium', null, speler);
    assert.strictEqual(uit.body?.role, 'player', 'dit is niet het scherm van een speler');
    const m = (uit.body.monsters || []).find(x => x.id === id);
    assert.ok(m, 'de speler ziet het wezen helemaal niet');
    assert.strictEqual(m.imageId, 'f_proef');
    assert.strictEqual(m.imgFocus, '30% 20%',
      'het focuspunt komt niet door de kennisfilter — de speler ziet een andere uitsnede dan de DM');
    // En het statblok blijft dicht: dit veld mag geen deur openzetten.
    assert.strictEqual(m.maxHp, undefined, 'op naam-niveau gaat er te veel mee');

    await req('DELETE', `/api/monsters/${id}`, null, dm);
  });
});
