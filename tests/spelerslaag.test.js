const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Wat een speler zelf bijhoudt op een featurekaart.**
//
// De benefits gingen de ijskast in; wat de speler nodig heeft houdt hij
// voortaan zelf bij: bolletjes, een eigen keuzelijst, een moment waarop het
// terugkomt, een vinkje "verwerkt op mijn blad" en een aantekening.
//
// Dit bestond grotendeels al en niemand vond het. Gemeten op 20 dec 2026 in
// de echte campagne: **122 trait-regels over 11 spelers, 12 met bolletjes,
// nul met een aantekening, nul met een moment** — want je zag het blok alleen
// op een feature die je eerst elders had vastgezet.
describe('De spelerslaag staat op elke featurekaart', () => {
  const rp = lees('public/js/render-progressie.js');
  const app = lees('public/js/app.js');

  it('toont het blok ook als er nog niets is', () => {
    // De regel die het onvindbaar maakte.
    // De opmaak woont in app.js (daar zit `charId` in de closure), de
    // tijdlijn roept hem alleen aan.
    assert.match(app, /prog-detail-bijhouden/, 'het blok heeft geen opmaak meer');
    assert.match(rp, /window\._bijhoudenBlokHtml\?\.\(/, 'de tijdlijn roept het blok niet aan');
    assert.ok(!/if \(!t\) return '';/.test(rp),
      'de uitstap die het blok onvindbaar maakte staat er nog');
  });

  it('maakt de regel pas bij de eerste aanraking, en nooit twee keer', () => {
    // Anders staat er na een avond scrollen een bak vol lege regels.
    const i = app.indexOf('const _bijDoe ='), f = app.slice(i, app.indexOf('window._bijZet', i));
    assert.ok(i > 0); assert.match(f, /_bijRij = _bijRij\.then/, 'twee snelle tikken maken twee regels');
    assert.match(f, /if \(!t\) \{[\s\S]*addPlayerTrait/);
    assert.ok(!/addPlayerTrait/.test(app.slice(app.indexOf('window._bijhoudenBlokHtml ='), app.indexOf('window._traitDotsHtml ='))), 'kijken maakt al een regel aan');
  });

  it('houdt het bij de speler — de DM ziet de bibliotheek', () => {
    // **Binnen het blok zoeken, niet in het hele bestand.** `if (!charId)
    // return ''` staat er vaker; een losse bewerking hierop sloeg altijd aan
    // en dat liet de kanarie zien.
    const i = rp.indexOf('window._bijhoudenBlokHtml');
    assert.ok(i > 0, 'het blok wordt niet aangeroepen');
    const rond = rp.slice(Math.max(0, i - 900), i);
    assert.match(rond, /if \(!charId\) return '';/,
      'de DM krijgt bolletjes op een kaart uit de bibliotheek');
  });

  it('biedt de zes dingen aan die een speler zelf bijhoudt', () => {
    const vorm = lees('public/js/bijhouden.js');
    for (const [wat, pat] of [
      ['de bolletjes',   /class="bh-dots">\$\{dots\}/],
      ['het moment',     /<span>Recharge<\/span><select/],
      ['de keuzelijst',  /window\._bijOptie\(/],
      ['het vinkje',     /\{verwerkt:this\.checked\}/],
      ['de herinnering', /zet\('herinner'/],
      ['de aantekening', /data-bh="note"/],
    ]) assert.match(vorm, pat, `${wat} ontbreekt in het blok`);
  });
});

// **En de bedrading.** Een sanitiser die klopt zegt niets over de route.
describe('Wat de speler bijhoudt en wat de DM terugziet', () => {
  const DATA_DIR = path.join(os.tmpdir(), `grisburgh-sl-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  let server, io, storage, dm, traitId;
  const CHAR = 'e_proef_1';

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

  const trait = () => {
    const d = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'dm-state.json'), 'utf8'));
    return (d.playerTraits?.[CHAR] || []).find(t => t.id === traitId);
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
      JSON.stringify({ dmPassword: 'veerhuis-dm', groups: { g1: { name: 'De Proef' } } }, null, 2));
    fs.writeFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'entities.json'),
      // `subtype: 'speler'` is wat `_aanwezigeSpelers` zoekt — zonder dat
      // raakt een Long Rest nul personages en toetst deze ronde niets.
      JSON.stringify({ personages: [{ id: CHAR, name: 'Proefridder', subtype: 'speler', data: { groep: 'g1' } }] }, null, 2));
    dm = (await req('POST', '/api/auth/login', { campagne: 'veerhuis', password: 'veerhuis-dm' })).cookie;
    const r = await req('POST', `/api/player-traits/${CHAR}?campagne=veerhuis`, { name: 'Totem Spirit' }, dm);
    traitId = r.body?.id || r.body?.trait?.id;
    assert.ok(traitId, JSON.stringify(r.body));
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  const patch = (body) => req('PATCH', `/api/player-traits/${CHAR}/${traitId}?campagne=veerhuis`, body, dm);

  it('bewaart een eigen keuzelijst en wat eruit gekozen is', async () => {
    await patch({ opties: ['Bear', 'Eagle', 'Wolf', 'Bear'] });
    assert.deepStrictEqual(trait().opties, ['Bear', 'Eagle', 'Wolf'], 'dubbele blijven staan');
    const r = await patch({ gekozen: ['Eagle'] });
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(trait().gekozen, ['Eagle']);
    assert.ok(!trait().kiesOpen, 'het keuzemoment blijft openstaan terwijl er gekozen is');
  });

  it('weigert een keuze die niet in zijn eigen lijst staat', async () => {
    const r = await patch({ gekozen: ['Draak'] });
    assert.strictEqual(r.status, 409, 'alles mag gekozen worden');
    assert.deepStrictEqual(trait().gekozen, ['Eagle'], 'de oude keuze is weg');
  });

  it('laat er meer kiezen als de speler dat zegt, en niet meer dan dat', async () => {
    await patch({ kiesAantal: 2 });
    const ok = await patch({ gekozen: ['Bear', 'Wolf'] });
    assert.strictEqual(ok.status, 200);
    assert.deepStrictEqual(trait().gekozen, ['Bear', 'Wolf']);
    const teveel = await patch({ gekozen: ['Bear', 'Wolf', 'Eagle'] });
    assert.strictEqual(teveel.status, 409, 'er mag er één te veel gekozen worden');
  });

  it('houdt het moment open zolang er te weinig gekozen is', async () => {
    await patch({ gekozen: ['Bear'] });
    assert.ok(trait().kiesOpen, 'bij één van de twee staat het moment al dicht');
  });

  // **Het vinkje en het moment horen bij elkaar.** Aangevinkt betekent "ik heb
  // dit op mijn blad gezet". Staat er een moment bij, dan klopt dat na dat
  // moment niet meer en valt het vinkje om.
  it('laat het vinkje omvallen op het moment dat het terugkomt', async () => {
    await patch({ gekozen: ['Bear', 'Wolf'], terug: 'lang', verwerkt: true });
    assert.strictEqual(trait().verwerkt, true);
    const r = await req('POST', '/api/party/long-rest?campagne=veerhuis', {}, dm);
    assert.strictEqual(r.status, 200, JSON.stringify(r.body).slice(0, 200));
    assert.ok(r.body?.spelers > 0, 'de rust raakte niemand — dan toetst dit niets');
    assert.strictEqual(trait().verwerkt, false, 'het vinkje bleef staan na een Long Rest');
    assert.ok(trait().kiesOpen, 'de keuze ging niet weer open');
  });

  it('laat een eenmalig vinkje juist staan', async () => {
    await patch({ terug: '', verwerkt: true });
    assert.ok(!trait().terug, 'het moment bleef staan');
    await req('POST', '/api/party/long-rest?campagne=veerhuis', {}, dm);
    assert.strictEqual(trait().verwerkt, true, 'een eenmalig vinkje valt toch om');
  });

  it('vertelt de DM wie deze feature bijhoudt', async () => {
    await patch({ note: 'Bij Bear denk ik aan oom Wander.' });
    const r = await req('GET', '/api/features/wie?naam=Totem%20Spirit&campagne=veerhuis', null, dm);
    assert.strictEqual(r.status, 200);
    const p = (r.body.spelers || [])[0];
    assert.ok(p, 'niemand gevonden terwijl er een regel staat');
    assert.strictEqual(p.naam, 'Proefridder');
    assert.strictEqual(p.groep, 'De Proef');
    assert.deepStrictEqual(p.gekozen, ['Bear', 'Wolf']);
    assert.match(p.note, /oom Wander/, 'de aantekening gaat niet mee');
  });

  it('houdt die vraag bij de DM', async () => {
    const r = await req('GET', '/api/features/wie?naam=Totem%20Spirit&campagne=veerhuis', null, null);
    assert.ok(r.status === 401 || r.status === 403, `een bezoeker kreeg ${r.status}`);
  });

  // ── De herinnering ──
  const V = '?campagne=veerhuis', open = async () => (await req('GET', `/api/characters/${CHAR}/level-up${V}`, null, dm)).body;
  const omhoog = () => req('POST', `/api/characters/${CHAR}/level-up${V}`, {}, dm);
  it('herinnert op het gekozen level, en niet eerder', async () => {
    await req('PATCH', `/api/player-profile/${CHAR}${V}`, { klasse: 'Fighter', level: '5' }, dm);
    assert.strictEqual((await patch({ herinner: 5 })).status, 409, 'een level dat je al hebt komt nooit meer');
    assert.strictEqual((await patch({ herinner: 21 })).status, 400);
    await patch({ terug: 'lang', herinner: 7, herinnerTekst: 'Wissel je totem', verwerkt: true });
    assert.strictEqual((await omhoog()).status, 200);
    assert.deepStrictEqual((await open()).herinneringen, []); assert.strictEqual(trait().verwerkt, true);
    const r = await omhoog();
    assert.ok(r.body.kiezen.some(k => k.soort === 'herinnering' && k.tekst === 'Wissel je totem'), JSON.stringify(r.body.kiezen));
    assert.deepStrictEqual((await open()).herinneringen.map(h => [h.naam, h.tekst, h.level]), [['Totem Spirit', 'Wissel je totem', 7]]);
    assert.strictEqual(trait().verwerkt, false, 'het vinkje klopt niet meer');
  });
  it('een teruggedraaid level haalt de melding weg en zet het vinkje terug', async () => {
    assert.strictEqual((await req('POST', `/api/characters/${CHAR}/level-up/undo${V}`, {}, dm)).status, 200);
    assert.deepStrictEqual((await open()).herinneringen, []); assert.strictEqual(trait().verwerkt, true); assert.strictEqual(trait().herinner, 7);
  });
  it('een Long Rest vult de uses en laat het vinkje staan als er niets te kiezen valt', async () => {
    const oud = trait().opties; await patch({ opties: [], maxUses: 2, currentUses: 2, terug: 'lang', verwerkt: true });
    assert.strictEqual((await req('POST', `/api/party/long-rest${V}`, { groepId: 'g1' }, dm)).status, 200);
    assert.strictEqual(trait().currentUses, 0); assert.strictEqual(trait().verwerkt, true, 'je stelt niet elke nacht opnieuw in');
    await patch({ opties: oud });
  });
  it('gedaan is gedaan op één level, en komt terug bij "elk level"', async () => {
    await req('PATCH', `/api/player-profile/${CHAR}${V}`, { level: '8' }, dm);   // de DM zet het met de hand, over 7 heen
    assert.strictEqual((await open()).herinneringen.length, 1, 'een overgeslagen level telt mee');
    await omhoog(); assert.strictEqual((await open()).herinneringen[0].level, 8, 'een herinnering die nog openstaat gaat opnieuw af');
    await patch({ verwerkt: true });
    assert.deepStrictEqual((await open()).herinneringen, []); assert.ok(!trait().herinner && !trait().herinnerTekst);
    await patch({ herinner: 'elk' }); await omhoog(); await patch({ herinnerKlaar: true });
    assert.deepStrictEqual((await open()).herinneringen, []); assert.strictEqual(trait().herinner, 'elk');
    await omhoog(); assert.strictEqual((await open()).herinneringen.length, 1);
  });
  it('een nieuw level levert geen spreuk van "level undefined" op', async () => {
    await patch({ terug: 'level', verwerkt: true }); await omhoog();
    for (const k of (await open()).openKeuzes) assert.ok(['feat', 'cantrip', 'niveau'].includes(k.soort), k.soort);
  });
});

// Wat je tikt terwijl je blad ververst. In bijhouden.js, los van de server.
describe('Een half getikte aantekening', () => {
  const vm = require('node:vm');
  it('komt terug na een hertekening, en bewaart zich pas als je het veld echt verlaat', () => {
    const f = lees('public/js/bijhouden.js'), zet = [], d = { window: { _bijZet: (...a) => zet.push(a) } };
    vm.runInNewContext(`${f.slice(f.indexOf('let _half = null;'), f.indexOf('if (globalThis.document')).replace(/export /g, '')}\nthis.R = { onthoud, bewaar, zetTerug };`, d);
    const vorm = (naam) => { const v = { dataset: { bh: 'note' }, value: '', selectionStart: 2, isConnected: true, closest: () => form, focus() { this.in = true; }, setSelectionRange(a) { this.plek = a; } };
      const form = { dataset: { naam, meta: 'm' }, querySelector: () => v }; return { v, wortel: { querySelectorAll: () => [form] } }; };
    const een = vorm('Rage'); een.v.value = 'half'; d.R.onthoud(een.v); een.v.isConnected = false; d.R.bewaar(een.v); assert.strictEqual(zet.length, 0);
    const ander = vorm('Totem'); d.R.zetTerug(ander.wortel); assert.strictEqual(ander.v.value, '');
    const twee = vorm('Rage'); d.R.zetTerug(twee.wortel); assert.deepStrictEqual([twee.v.value, twee.v.plek, twee.v.in], ['half', 2, true]);
    d.R.bewaar(twee.v); assert.deepStrictEqual(JSON.parse(JSON.stringify(zet)), [['Rage', 'm', { note: 'half' }]]);
    assert.match(f, /'focusout', \(e\) => setTimeout\(\(\) => bewaar/, 'weghalen telt als verlaten');
    d.R.bewaar(twee.v); assert.strictEqual(zet.length, 1, 'zonder iets te tikken wordt er niets bewaard');
  });
});

describe('Wanneer uses terugkomen', () => {
  const vm = require('node:vm'), d = {}; vm.runInNewContext(`${lees('public/js/bijhouden.js').replace(/^export /gm, '')}\nthis.R = rechargeUit; this.T = tekens; this.F = formulier;`, d);
  const srd = require('../bronnen/srd-features.json'), T = srd.teksten || srd, tekst = (k) => (typeof T[k] === 'string' ? T[k] : T[k].desc);
  it('leest het uit de tekst zoals die in het boek staat', () => {
    for (const [k, w] of [['Barbarian|Rage', 'kort-een'], ['Cleric|Channel Divinity', 'kort-een'], ['Ranger|Favored Enemy', 'lang'], ['Fighter|Action Surge', 'kort'], ["Monk|Monk's Focus", 'kort'], ['Paladin|Lay On Hands', 'lang'], ['Orc|Adrenaline Rush', 'kort'], ['Fighter|Indomitable', 'lang'],
      // Hier komt niets terug: je mag na een rust iets ruilen, of het gaat over een ander getal.
      ['Fighter|Weapon Mastery', ''], ["Hunter|Hunter's Prey", ''], ['Human|Resourceful', ''], ['Barbarian|Relentless Rage', '']]) assert.strictEqual(d.R(tekst(k)), w, k);
    assert.strictEqual(d.R(''), '');
  });
  it('staat altijd in het formulier, en kort in de regel', () => {
    assert.match(d.F('X', '', null, {}), /Recharge<\/span><select[^>]*maxUses:1/, 'zonder uses kun je hem niet kiezen');
    assert.match(d.T({ maxUses: 2, currentUses: 1, terug: 'lang' }), /1\/2 · Long Rest/);
    assert.match(lees('public/js/app.js').split('window._bijUses =')[1].slice(0, 700), /bij\.rechargeUit\(window\.progressie\?\.tekstVan/);
  });
});
