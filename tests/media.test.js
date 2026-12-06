const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
// Alleen om in één toets echte plaatjes te maken; de app gebruikt hem al.
let sharp = null;
try { sharp = require('sharp'); } catch { /* dan slaat die toets zichzelf over */ }
const os = require('os');
const path = require('path');
const fs = require('fs');

// Mediabibliotheek: registratie bij upload, backfill, hernoemen, en de guarded
// delete (409 zolang in gebruik, force=1 omzeilt, wees verdwijnt echt).
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-media-${Date.now()}-${Math.random().toString(36).slice(2)}`);

function jsonReq(server, method, p, body, cookie) {
  return new Promise((resolve, reject) => {
    const url = new URL(p, `http://localhost:${server.address().port}`);
    const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname + url.search, headers: {} };
    if (body) { opts.headers['Content-Type'] = 'application/json'; }
    if (cookie) opts.headers['Cookie'] = cookie;
    const r = http.request(opts, (res) => {
      let data = ''; res.on('data', c => data += c);
      res.on('end', () => {
        const setCookie = res.headers['set-cookie'];
        let parsed; try { parsed = JSON.parse(data); } catch { parsed = data; }
        resolve({ status: res.statusCode, body: parsed, cookie: setCookie ? setCookie[0].split(';')[0] : cookie });
      });
    });
    r.on('error', reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

// Een GET die de bytes teruggeeft in plaats van JSON: een thumbnail is een
// plaatje, en juist de inhoud is wat hier moet veranderen.
function binReq(server, p, cookie) {
  return new Promise((resolve, reject) => {
    const req = http.request({ port: server.address().port, path: p, method: 'GET',
      headers: cookie ? { Cookie: cookie } : {} }, (res) => {
      const stukken = [];
      res.on('data', (d) => stukken.push(d));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(stukken) }));
    });
    req.on('error', reject);
    req.end();
  });
}

function uploadReq(server, p, cookie, { filename, contentType, content, fields = {} }) {
  const boundary = '----grismediatest' + Math.random().toString(36).slice(2);
  const parts = [];
  for (const [k, v] of Object.entries(fields)) {
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  }
  parts.push(Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
    `Content-Type: ${contentType}\r\n\r\n`));
  parts.push(Buffer.isBuffer(content) ? content : Buffer.from(content));
  parts.push(Buffer.from(`\r\n--${boundary}--\r\n`));
  const payload = Buffer.concat(parts);
  return new Promise((resolve, reject) => {
    const url = new URL(p, `http://localhost:${server.address().port}`);
    const opts = {
      method: 'POST', hostname: url.hostname, port: url.port, path: url.pathname,
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': payload.length,
        ...(cookie ? { Cookie: cookie } : {}),
      },
    };
    const r = http.request(opts, (res) => {
      let data = ''; res.on('data', c => data += c);
      res.on('end', () => { let b; try { b = JSON.parse(data); } catch { b = data; } resolve({ status: res.statusCode, body: b }); });
    });
    r.on('error', reject);
    r.write(payload); r.end();
  });
}

// Geldige 1x1 PNG.
const PNG_1PX = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010802000000907753' +
  'de0000000c49444154789c63f80f00010101001b0a2db40000000049454e44ae426082',
  'hex');

describe('Mediabibliotheek', () => {
  let server, io, dmCookie;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../lib/media-usage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server'); server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dmCookie = (await jsonReq(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('registreert een upload in media.json met naam, type en afmetingen', async () => {
    const up = await uploadReq(server, '/api/files/m_one', dmCookie, {
      filename: 'knight.png', contentType: 'image/png', content: PNG_1PX, fields: { naam: 'gareth-personages' },
    });
    assert.strictEqual(up.status, 200);
    const list = await jsonReq(server, 'GET', '/api/media', null, dmCookie);
    const f = list.body.files.find(x => x.id === 'm_one');
    assert.ok(f, 'bestand staat in de bibliotheek');
    assert.strictEqual(f.naam, 'gareth-personages');
    assert.strictEqual(f.type, 'afbeelding');
    assert.strictEqual(f.breedte, 1);
    assert.strictEqual(f.origineleNaam, 'knight.png');
    assert.deepStrictEqual(f.gebruik, []);
  });

  it('hernoemt een bestand zonder verwijzingen te raken', async () => {
    const r = await jsonReq(server, 'PATCH', '/api/media/m_one', { naam: 'gareth-hernoemd' }, dmCookie);
    assert.strictEqual(r.status, 200);
    const list = await jsonReq(server, 'GET', '/api/media', null, dmCookie);
    assert.strictEqual(list.body.files.find(x => x.id === 'm_one').naam, 'gareth-hernoemd');
  });

  it('weigert verwijderen zolang het bestand in gebruik is (409 + gebruikslijst)', async () => {
    // Koppel het bestand aan een monster zodat de usage-scan het vindt.
    await jsonReq(server, 'POST', '/api/monsters', { name: 'Owlbear', imageId: 'm_one' }, dmCookie);
    const del = await jsonReq(server, 'DELETE', '/api/media/m_one', null, dmCookie);
    assert.strictEqual(del.status, 409);
    assert.ok(Array.isArray(del.body.gebruik) && del.body.gebruik.some(l => /Owlbear/.test(l)), 'gebruikslijst noemt het monster');
  });

  it('force=1 verwijdert ook een bestand dat nog in gebruik is', async () => {
    const del = await jsonReq(server, 'DELETE', '/api/media/m_one?force=1', null, dmCookie);
    assert.strictEqual(del.status, 200);
    const list = await jsonReq(server, 'GET', '/api/media', null, dmCookie);
    assert.ok(!list.body.files.find(x => x.id === 'm_one'), 'bestand is uit de bibliotheek');
  });

  it('verwijdert een wees-bestand direct (geen verwijzingen)', async () => {
    await uploadReq(server, '/api/files/m_wees', dmCookie, { filename: 'los.png', contentType: 'image/png', content: PNG_1PX });
    const del = await jsonReq(server, 'DELETE', '/api/media/m_wees', null, dmCookie);
    assert.strictEqual(del.status, 200);
  });

  it('blokkeert media-toegang zonder DM-sessie', async () => {
    const r = await jsonReq(server, 'GET', '/api/media', null, null);
    assert.strictEqual(r.status, 403);
  });

  // Minimale geldige MP4 (ftyp-box op offset 4) — voldoende voor de magic-byte-sniff.
  const MP4_MIN = Buffer.concat([Buffer.from([0,0,0,0x18]), Buffer.from('ftypmp42'), Buffer.alloc(16)]);

  // Zelfde conventie als de portretvideo hieronder, en die ontbrak: een
  // spreukplaat staat op `spell-img-<index>` en wordt nergens als dataveld
  // bewaard — de tegel leidt hem af uit het bestaan van het bestand. In
  // Grisburgh meldde de scan daardoor 165 platen als wees: de hele
  // spreukkunst van de campagne.
  it('beschermt een spreukplaat (spell-img-<index>) tegen wees-verwijdering', async () => {
    const up = await uploadReq(server, '/api/files/spell-img-fire-bolt', dmCookie, {
      filename: 'firebolt.png', contentType: 'image/png', content: PNG_1PX,
    });
    assert.strictEqual(up.status, 200);

    const del = await jsonReq(server, 'DELETE', '/api/media/spell-img-fire-bolt', null, dmCookie);
    assert.strictEqual(del.status, 409,
      'de plaat van een spreuk hangt aan zijn bestandsnaam en mag niet als wees verdwijnen');
    const tekst = JSON.stringify(del.body);
    assert.match(tekst, /Fire Bolt/i, 'en het antwoord hoort te zeggen bij welke spreuk hij hoort');
  });

  it('beschermt de speler-portretvideo ({id}_video) tegen wees-verwijdering', async () => {
    // Maak een personage en upload de portretvideo op de vaste-naam-conventie.
    const ent = await jsonReq(server, 'POST', '/api/entities/personages', { name: 'Held', subtype: 'speler' }, dmCookie);
    const charId = ent.body.id;
    const up = await uploadReq(server, `/api/files/${charId}_video`, dmCookie, {
      filename: 'intro.mp4', contentType: 'video/mp4', content: MP4_MIN,
    });
    assert.strictEqual(up.status, 200);
    // De usage-scan moet de video als 'in gebruik' zien, ondanks dat geen dataveld ernaar verwijst.
    const list = await jsonReq(server, 'GET', '/api/media', null, dmCookie);
    const vid = list.body.files.find(f => f.id === `${charId}_video`);
    assert.ok(vid, 'video staat in de bibliotheek');
    assert.strictEqual(vid.type, 'video');
    // Een label is een string óf `{ tekst, soort, id }` — dat laatste sinds het
    // scherm er een knop van maakt die het kaartje opent.
    const tekst = (l) => (typeof l === 'string' ? l : (l?.tekst || ''));
    assert.ok(vid.gebruik.some(l => /Held/.test(tekst(l)) && /startscherm-video/.test(tekst(l))),
      'gelabeld als startscherm-video');
    const video = vid.gebruik.find(l => typeof l === 'object');
    assert.strictEqual(video?.soort, 'personages', 'draagt het soort mee, zodat het kaartje te openen is');
    assert.strictEqual(video?.id, charId);
    // Verwijderen zonder force moet 409 geven (in gebruik).
    const del = await jsonReq(server, 'DELETE', `/api/media/${charId}_video`, null, dmCookie);
    assert.strictEqual(del.status, 409);
  });

  // **"Ik vervang de afbeelding en zie nog steeds de eerste."**
  //
  // De eerste verdenking was een achtergebleven thumbnail op de server. Dat
  // bleek níét zo — `storage.saveFile` roept `deleteFile` aan en die gooit de
  // thumbnail al weg — en de kanarie liet dat zien: een extra `deleteThumb`
  // in de kopieerroute veranderde niets, dus was het dode code.
  //
  // Het zat in de **browser**: `/api/thumb/:id` gaf een week `public,
  // max-age` mee, zonder hercontrole. Een id wordt met opzet hergebruikt als
  // je een andere plaat kiest, dus die URL wijst dan naar iets anders — en de
  // browser bleef een week de oude tonen.
  it('laat een thumbnail hercontroleren in plaats van hem een week vast te houden', async (t) => {
    // **Een echt plaatje, anders toets je de noodtak.** `PNG_1PX` hierboven
    // is voor sharp een kapotte header; dan slaat de route de thumbnail over
    // en valt hij terug op het origineel — en dan zegt deze toets niets over
    // de regel die hij denkt te toetsen. Dat liet de kanarie zien.
    if (!sharp) return t.skip('zonder sharp maakt de route geen thumbnail');
    const plaat = await sharp({ create: {
      width: 80, height: 40, channels: 3, background: { r: 200, g: 20, b: 20 } } }).png().toBuffer();
    await uploadReq(server, '/api/files/m_plaat', dmCookie,
      { filename: 'een.png', contentType: 'image/png', content: plaat });
    const r = await binReq(server, '/api/thumb/m_plaat', dmCookie);
    assert.strictEqual(r.status, 200);
    const cc = r.headers['cache-control'] || '';
    assert.ok(!/max-age=(?:[0-9]{4,})/.test(cc), `houdt hem te lang vast: ${cc}`);
    assert.match(cc, /must-revalidate/, `hercontroleert niet: ${cc}`);
    // Niet in een gedeelde cache: een thumbnail hangt achter een sessie.
    assert.ok(!/\bpublic\b/.test(cc), `staat in een gedeelde cache: ${cc}`);
    // En de ETag moet er zijn, anders is hercontroleren een volledige download.
    assert.ok(r.headers.etag, 'geen ETag — dan levert elke hercontrole het hele plaatje opnieuw');
  });

  it('ziet een spreukafbeelding als gebruik van het bronbestand', async () => {
    // De DM kiest een bibliotheekbestand voor een spreuk; dat wordt gekopieerd
    // naar spell-img-<index>. De kopie hoort niet in de bibliotheek, maar het
    // bronbestand moet wél als "in gebruik" gelden — anders staat het als wees
    // in de lijst en verwijdert de DM het beeld van een spreuk die het gebruikt.
    await uploadReq(server, '/api/files/m_spreuk', dmCookie, { filename: 'vuur.png', contentType: 'image/png', content: PNG_1PX });
    const kopie = await jsonReq(server, 'POST', '/api/files/spell-img-fire-bolt/copy-from/m_spreuk', null, dmCookie);
    assert.strictEqual(kopie.status, 200);

    const list = await jsonReq(server, 'GET', '/api/media', null, dmCookie);
    const tekst = (l) => (typeof l === 'string' ? l : (l?.tekst || ''));
    const bron = list.body.files.find(f => f.id === 'm_spreuk');
    assert.ok(bron.gebruik.some(l => /Spreuk: Fire Bolt/.test(tekst(l))), 'gelabeld met de spreuk');
    assert.ok(!list.body.files.some(f => f.id === 'spell-img-fire-bolt'), 'de kopie zelf staat niet in de bibliotheek');

    const del = await jsonReq(server, 'DELETE', '/api/media/m_spreuk', null, dmCookie);
    assert.strictEqual(del.status, 409, 'niet te verwijderen zolang een spreuk hem gebruikt');
  });

  // **De scan leest de hele campagnemap, niet een lijst bestanden.** Die lijst
  // noemde er elf terwijl een campagne er zesentwintig heeft, en wat er niet in
  // stond telde niet mee als gebruik — een plaat die alléén aan een
  // bastion-facility hangt gold als wees en mocht dus weg. Hier staat een
  // verwijzing in een bestand dat vroeger buiten de scan viel.
  it('ziet gebruik ook in een databak die geen vaste plek in de scan had', async () => {
    await uploadReq(server, '/api/files/m_bastionplaat', dmCookie, { filename: 'burcht.png', contentType: 'image/png', content: PNG_1PX });

    const pad = path.join(DATA_DIR, 'campaigns', 'grisburgh', 'bastion.json');
    fs.writeFileSync(pad, JSON.stringify({
      groep1: { naam: 'De Burcht', facilities: [{ id: 'f1', key: 'smithy', naam: 'Smithy', beeldId: 'm_bastionplaat' }] },
    }, null, 2));

    const del = await jsonReq(server, 'DELETE', '/api/media/m_bastionplaat', null, dmCookie);
    assert.strictEqual(del.status, 409,
      'een plaat die aan een bastion-facility hangt is in gebruik en mag niet als wees verdwijnen');

    fs.rmSync(pad, { force: true });
  });

  it('telt het register zelf en de kopieën niet als gebruik', async () => {
    await uploadReq(server, '/api/files/m_wees', dmCookie, { filename: 'los.png', contentType: 'image/png', content: PNG_1PX });
    // media.json noemt dit id per definitie; een kopie-bestand bevriest het verleden.
    const map = path.join(DATA_DIR, 'campaigns', 'grisburgh');
    fs.writeFileSync(path.join(map, 'entities.bak.20260101_000000.json'),
      JSON.stringify({ voorwerpen: [{ id: 'x', name: 'Oud', data: { imageId: 'm_wees' } }] }));

    const del = await jsonReq(server, 'DELETE', '/api/media/m_wees', null, dmCookie);
    assert.strictEqual(del.status, 200, 'alleen in het register en in een backup = geen gebruik');

    fs.rmSync(path.join(map, 'entities.bak.20260101_000000.json'), { force: true });
  });
});
