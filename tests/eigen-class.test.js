const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

// ════════════════════════════════════════════════════════════════════════════
//  EEN EIGEN CLASS BEGINNEN
// ════════════════════════════════════════════════════════════════════════════
// `POST /progression/feature` kon een **level** aanmaken maar geen class: was de
// class, het species of de background er niet, dan kwam er een 400. Je kon dus
// features hangen aan wat er al was, en nooit een eigen orde of een eigen volk
// beginnen — terwijl dat juist is wat een campagne met eigen materiaal wil.
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-eigen-${Date.now()}-${Math.random().toString(36).slice(2)}`);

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
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        const sc = res.headers['set-cookie'];
        let parsed; try { parsed = JSON.parse(d); } catch { parsed = d; }
        resolve({ status: res.statusCode, body: parsed, cookie: sc ? sc[0].split(';')[0] : cookie });
      });
    });
    r.on('error', reject); if (body) r.write(JSON.stringify(body)); r.end();
  });
}

describe('Eigen class, species of background', () => {
  let server, io, dm;
  const prog = () => JSON.parse(fs.readFileSync(
    path.join(DATA_DIR, 'campaigns', 'grisburgh', 'progression.json'), 'utf8'));

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    assert.ok(dm);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  const voeg = (body) => req(server, 'POST', '/api/progression/feature', body, dm);

  // Een verzonnen naam, en met opzet: dit ging over de Artificer zolang die
  // niet meegeleverd werd, maar sinds hij in de seed staat bewees die test niets
  // meer. Een class die écht nergens staat is de enige goede proef.
  it('legt een class aan die er nog niet was', async () => {
    const r = await voeg({ soort: 'class', bron: 'Lantaarnwachter', level: 1, naam: 'Vlam Aansteken', desc: '' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const cls = prog().classes.Lantaarnwachter;
    assert.ok(cls, 'de class staat er');
    assert.equal(cls.levels['1'][0].name, 'Vlam Aansteken');
    assert.deepEqual(cls.subclasses, {}, 'met een lege plek voor subclasses');
  });

  it('legt een subclass aan onder een bestaande class', async () => {
    // **Een verzonnen naam, geen echte.** De seed draagt sinds 20 dec 2026 de
    // hele classes-sectie van Grisburgh — 135 subclasses — dus elke bestaande
    // naam botst met wat er al staat en toetst dan iets anders.
    const r = await voeg({ soort: 'subclass', bron: 'Artificer', sub: 'Leemsmid', level: 3, naam: 'Kleiharnas', desc: '' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(prog().classes.Artificer.subclasses.Leemsmid.levels['3'][0].name, 'Kleiharnas');
  });

  it('legt een species en een background aan', async () => {
    assert.equal((await voeg({ soort: 'species', bron: 'Leemlander', level: 1, naam: 'Kleivoet', desc: '' })).status, 200);
    assert.equal((await voeg({ soort: 'background', bron: 'Veerman', level: 1, naam: 'Vaarbewijs', desc: '' })).status, 200);
    assert.ok(prog().species.Leemlander);
    assert.ok(prog().backgrounds.Veerman);
  });

  it('maakt niets aan zonder naam voor de class', async () => {
    const voor = Object.keys(prog().classes).length;
    const r = await voeg({ soort: 'class', bron: '', level: 1, naam: 'Zwevend', desc: '' });
    assert.equal(r.status, 400, 'zonder bron valt er niets te maken');
    assert.equal(Object.keys(prog().classes).length, voor, 'en er is niets bijgekomen');
  });

  it('voegt niets toe bij het alleen lézen van een onbekende class', async () => {
    // `_vaardigLijst` zonder `maken` mag nooit stilletjes iets aanleggen: dat
    // zou een typefout in een filter tot een nieuwe class promoveren.
    const voor = Object.keys(prog().classes).length;
    await req(server, 'GET', '/api/progression', null, dm);
    assert.equal(Object.keys(prog().classes).length, voor);
  });

  // ── De uitleg van een houder ──────────────────────────────────────────────
  // Een subclass heeft een verhaal dat los staat van zijn features: "wat is een
  // Berserker" is iets anders dan wat Frenzy doet. Dat verhaal hangt aan de
  // houder zelf, en dat is ook de enige plek waar een subclass uit een ander
  // boek iets kwijt kan — alleen de naam van dat boek, nooit zijn tekst.
  it('legt een houder aan met zijn uitleg en het boek erbij', async () => {
    const r = await req(server, 'POST', '/api/progression/houder',
      { soort: 'subclass', bron: 'Barbarian', naam: 'Path of the Leemstorm',
        boek: "Player's Handbook (2014)", herkomst: 'overgenomen' }, dm);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const sub = prog().classes.Barbarian.subclasses['Path of the Leemstorm'];
    assert.ok(sub, 'de subclass staat erin');
    assert.deepEqual(sub.levels, {}, 'zonder features: die staan in het boek');
    assert.equal(sub.boek, "Player's Handbook (2014)");
    assert.equal(sub.desc, undefined, 'en zonder tekst — die mag er niet uit');
  });

  // Met een verzonnen subclass, niet met een bestaande: de app schrijft nooit
  // zelf wat een Berserker of een Beast is. Dat doet de DM, uit zijn eigen boek
  // of uit zijn eigen hoofd.
  it('werkt de uitleg van een bestaande houder bij', async () => {
    await req(server, 'POST', '/api/progression/houder',
      { soort: 'subclass', bron: 'Barbarian', naam: 'Pad van de Veenwachter' }, dm);
    const r = await req(server, 'PUT', '/api/progression/houder',
      { soort: 'subclass', bron: 'Barbarian', naam: 'Pad van de Veenwachter',
        desc: 'Wat de DM hier intikt.' }, dm);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const sub = prog().classes.Barbarian.subclasses['Pad van de Veenwachter'];
    assert.equal(sub.desc, 'Wat de DM hier intikt.');
    assert.deepEqual(sub.levels, {}, 'de features blijven met rust');
  });

  it('wist de uitleg als je het veld leegmaakt', async () => {
    await req(server, 'POST', '/api/progression/houder',
      { soort: 'class', naam: 'Blikslager', desc: 'Iets' }, dm);
    assert.equal(prog().classes.Blikslager.desc, 'Iets');
    await req(server, 'PUT', '/api/progression/houder', { soort: 'class', naam: 'Blikslager', desc: '  ' }, dm);
    assert.equal(prog().classes.Blikslager.desc, undefined, 'leeg is weg, niet een lege string');
  });

  it('weigert de uitleg van een houder die er niet is', async () => {
    const r = await req(server, 'PUT', '/api/progression/houder',
      { soort: 'class', naam: 'Bestaat Niet', desc: 'x' }, dm);
    assert.equal(r.status, 404);
  });

  // Een eigen class heeft geen icoon in de app — die kent alleen de namen die
  // ze meebrengt. Wat voor soort class het is, is wél in te vullen, en dáár
  // hangt het icoon aan.
  it('onthoudt of een class martial, half-caster of caster is', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Veenzanger' }, dm);
    const r = await req(server, 'PUT', '/api/progression/houder',
      { soort: 'class', naam: 'Veenzanger', basis: { aard: 'caster', hitDie: 'd6' } }, dm);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(prog().classes.Veenzanger.basis.aard, 'caster');

    await req(server, 'PUT', '/api/progression/houder',
      { soort: 'class', naam: 'Veenzanger', basis: { aard: 'onzin', hitDie: 'd6' } }, dm);
    // Niets geldigs ingevuld, dus er blijft geen afwijking over en `basis`
    // valt helemaal weg — net als bij een leeggemaakt tekstveld.
    assert.equal(prog().classes.Veenzanger.basis, undefined, 'alleen de drie die bestaan');
  });

  // De multiclass-eis hoort bij de Core Traits: op het kaartje stond hij al,
  // maar hij kwam uit een tabel van de app en was dus niet te zetten — en voor
  // een class die daar niet in staat stond er niets.
  it('onthoudt de multiclass-eis van een eigen class', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Veenwachter' }, dm);
    const r = await req(server, 'PUT', '/api/progression/houder',
      { soort: 'class', naam: 'Veenwachter',
        basis: { hitDie: 'd10', multiEis: 'Wisdom 13', multiTraining: 'Light Armor, Shields' } }, dm);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const basis = prog().classes.Veenwachter.basis;
    assert.equal(basis.multiEis, 'Wisdom 13');
    assert.equal(basis.multiTraining, 'Light Armor, Shields');
  });

  // Het bewerkvenster toont de kerngegevens van een species sinds kort
  // ingevuld in plaats van als grijze hint — anders leest een leeg veld onder
  // een kaartje waar "Humanoid" op staat als "de app is het kwijt". Maar dan
  // stuurt elke bewerkronde dus de bronwaarden mee terug, en zonder deze regel
  // maakt de campagne er een eigen kopie van: een latere verbetering aan
  // `bronnen/species-basis.json` komt er dan nooit meer doorheen.
  it('slaat van een species alleen op wat van de bron afwijkt', async () => {
    const uitBron = require('../bronnen/species-basis.json').species.Dwarf;
    assert.ok(uitBron?.creatureType, 'de bron kent Dwarf');

    await req(server, 'POST', '/api/progression/houder', { soort: 'species', naam: 'Dwarf' }, dm);
    const r = await req(server, 'PUT', '/api/progression/houder',
      { soort: 'species', naam: 'Dwarf', basis: { ...uitBron } }, dm);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(prog().species.Dwarf.basis, undefined, 'niets eigens, dus niets opgeslagen');

    await req(server, 'PUT', '/api/progression/houder',
      { soort: 'species', naam: 'Dwarf', basis: { ...uitBron, speed: '35 feet' } }, dm);
    assert.deepEqual(prog().species.Dwarf.basis, { speed: '35 feet' },
      'alleen de regel die bij ons anders is');
  });

  // De onderdelen van een background (Ability Scores, Feat, Equipment) zijn
  // features onder die houder, maar je bewerkt ze als één formulier — zoals de
  // Core Traits van een class. Ze komen dus als lijst binnen bij de houder.
  it('bewaart de onderdelen van een background als één geheel', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'background', naam: 'Veerman' }, dm);
    const r = await req(server, 'PUT', '/api/progression/houder', {
      soort: 'background', naam: 'Veerman',
      onderdelen: [
        { name: 'Skill Proficiencies', desc: 'Athletics, Insight' },
        { name: 'Equipment', desc: 'Vaarboom, touw, 10 GP' },
        // Aangeboden maar niet ingevuld, en hij had hem nog niet: dan hoort
        // hij niet als lege regel in het kaartje te belanden.
        { name: 'Languages', desc: '' },
      ],
    }, dm);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const rijen = prog().backgrounds.Veerman.levels['1'];
    assert.deepEqual(rijen.map(x => x.name), ['Skill Proficiencies', 'Equipment']);
    assert.equal(rijen[1].desc, 'Vaarboom, touw, 10 GP');

    // Een onderdeel dat er wél al stond blijft staan als je het leegmaakt: dat
    // is de Feature van een oudere background, een naam waar de tekst nog bij
    // moet.
    await req(server, 'PUT', '/api/progression/houder', {
      soort: 'background', naam: 'Veerman',
      onderdelen: [{ name: 'Skill Proficiencies', desc: '' }, { name: 'Equipment', desc: 'Vaarboom' }],
    }, dm);
    assert.deepEqual(prog().backgrounds.Veerman.levels['1'].map(x => x.name),
      ['Skill Proficiencies', 'Equipment'], 'leeggemaakt maar bekend blijft staan');
  });

  // ── En weer weg ───────────────────────────────────────────────────────────
  // Aanmaken kon, weghalen niet: een class die je per ongeluk begon bleef staan
  // tot je de hele progressie reset.
  it('haalt een eigen class weg, met zijn subclasses en features', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Veenloper' }, dm);
    await req(server, 'POST', '/api/progression/houder',
      { soort: 'subclass', bron: 'Veenloper', naam: 'Pad van het Riet' }, dm);
    await req(server, 'POST', '/api/progression/feature',
      { soort: 'class', bron: 'Veenloper', level: 1, naam: 'Moerasvoet', desc: 'x' }, dm);
    await req(server, 'POST', '/api/progression/feature',
      { soort: 'subclass', bron: 'Veenloper', sub: 'Pad van het Riet', level: 3, naam: 'Rietsnede', desc: 'x' }, dm);

    const r = await req(server, 'POST', '/api/progression/houder/verwijderen',
      { soort: 'class', naam: 'Veenloper' }, dm);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.subclasses, 1, 'het zegt hoeveel subclasses er meegingen');
    assert.equal(r.body.features, 2, 'en hoeveel features — die van de subclass ook');
    assert.equal(prog().classes.Veenloper, undefined);
  });

  it('weigert een houder weg te halen die in gebruik is, tenzij je doordrukt', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Kruidenlezer' }, dm);
    const pc = await req(server, 'POST', '/api/entities/personages',
      { name: 'Griet', data: { klasse: 'Kruidenlezer' } }, dm);
    assert.equal(pc.status, 201, JSON.stringify(pc.body));

    const weigering = await req(server, 'POST', '/api/progression/houder/verwijderen',
      { soort: 'class', naam: 'Kruidenlezer' }, dm);
    assert.equal(weigering.status, 409);
    assert.deepEqual(weigering.body.gebruik, ['Griet'], 'het zegt bij wie hij staat');
    assert.ok(prog().classes.Kruidenlezer, 'en hij staat er nog');

    const toch = await req(server, 'POST', '/api/progression/houder/verwijderen',
      { soort: 'class', naam: 'Kruidenlezer', toch: true }, dm);
    assert.equal(toch.status, 200, JSON.stringify(toch.body));
    assert.equal(prog().classes.Kruidenlezer, undefined);
  });

  it('hernoemt een class en neemt mee wie hem draagt', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Veenwachter' }, dm);
    await req(server, 'POST', '/api/progression/houder',
      { soort: 'subclass', naam: 'Orde van het Riet', bron: 'Veenwachter' }, dm);
    const pc = await req(server, 'POST', '/api/entities/personages',
      { name: 'Marre', data: { klasse: 'Veenwachter' } }, dm);
    assert.equal(pc.status, 201, JSON.stringify(pc.body));

    const r = await req(server, 'POST', '/api/progression/houder/hernoemen',
      { soort: 'class', naam: 'Veenwachter', nieuweNaam: 'Veenloper' }, dm);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual(r.body.meegegaan, ['Marre'], 'het zegt wie er meeging');

    const p_ = prog();
    assert.ok(p_.classes.Veenloper, 'hij staat onder de nieuwe naam');
    assert.equal(p_.classes.Veenwachter, undefined, 'en niet meer onder de oude');
    assert.ok(p_.classes.Veenloper.subclasses['Orde van het Riet'], 'zijn subclass ging mee');

    // En het kaartje van de speler draagt de nieuwe naam, anders wijst zijn
    // blad naar een class die niet meer bestaat.
    const lijst = await req(server, 'GET', '/api/entities/personages', null, dm);
    const marre = (lijst.body || []).find(e => e.name === 'Marre');
    assert.equal(marre?.data?.klasse, 'Veenloper');
  });

  it('weigert een naam die al bezet is, en laat alles staan', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Zoutzieder' }, dm);
    const r = await req(server, 'POST', '/api/progression/houder/hernoemen',
      { soort: 'class', naam: 'Zoutzieder', nieuweNaam: 'Veenloper' }, dm);
    assert.equal(r.status, 409);
    assert.ok(prog().classes.Zoutzieder, 'hij staat er nog onder zijn eigen naam');
  });

  it('houdt een hernoemde class op zijn plek in de lijst', async () => {
    // De volgorde is redactioneel — de Barbarian staat vooraan omdat hij
    // vooraan hoort. Een sleutel weghalen en opnieuw toevoegen zet hem
    // onderaan.
    const voor = Object.keys(prog().classes);
    const i = voor.indexOf('Veenloper');
    assert.ok(i >= 0);
    const r = await req(server, 'POST', '/api/progression/houder/hernoemen',
      { soort: 'class', naam: 'Veenloper', nieuweNaam: 'Veenzieder' }, dm);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(Object.keys(prog().classes)[i], 'Veenzieder');
  });

  it('houdt een verborgen class weg bij de speler, maar niet bij de DM', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Nevelloper' }, dm);
    await req(server, 'POST', '/api/progression/houder',
      { soort: 'subclass', naam: 'Pad van de Mist', bron: 'Nevelloper' }, dm);

    const aan = await req(server, 'PUT', '/api/meta/heldenboek/verborgen',
      { classes: ['Nevelloper'], subclasses: [] }, dm);
    assert.equal(aan.status, 200, JSON.stringify(aan.body));

    // Zonder sessie ben je in deze app een speler.
    const speler = await req(server, 'GET', '/api/progression');
    assert.equal(speler.body.classes?.Nevelloper, undefined, 'de speler ziet hem niet');
    const vanDm = await req(server, 'GET', '/api/progression', null, dm);
    assert.ok(vanDm.body.classes?.Nevelloper, 'de DM wel — hij moet hem terug kunnen zetten');

    // En een subclass apart, met zijn class gewoon zichtbaar.
    await req(server, 'PUT', '/api/meta/heldenboek/verborgen',
      { classes: [], subclasses: ['Pad van de Mist'] }, dm);
    const weer = await req(server, 'GET', '/api/progression');
    assert.ok(weer.body.classes?.Nevelloper, 'de class staat er weer');
    assert.equal(weer.body.classes.Nevelloper.subclasses['Pad van de Mist'], undefined,
      'maar zijn subclass niet');

    await req(server, 'PUT', '/api/meta/heldenboek/verborgen', { classes: [], subclasses: [] }, dm);
  });

  it('weigert te verbergen wat iemand speelt', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Mosdrager' }, dm);
    const pc = await req(server, 'POST', '/api/entities/personages',
      { name: 'Tijmen', data: { klasse: 'Mosdrager' } }, dm);
    assert.equal(pc.status, 201, JSON.stringify(pc.body));

    const r = await req(server, 'PUT', '/api/meta/heldenboek/verborgen',
      { classes: ['Mosdrager'], subclasses: [] }, dm);
    assert.equal(r.status, 409);
    assert.deepEqual(r.body.gebruik, ['Tijmen'], 'het zegt wie hem speelt');

    // En er is niets opgeslagen: een halve wijziging is erger dan geen.
    const speler = await req(server, 'GET', '/api/progression');
    assert.ok(speler.body.classes?.Mosdrager, 'hij staat er nog gewoon');
  });

  it('bewaart een eigen keuze-optie bij haar subclass, en verhuist en verbergt mee', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Kaarsendrager' }, dm);
    await req(server, 'POST', '/api/progression/houder', { soort: 'subclass', naam: 'Orde van Was', bron: 'Kaarsendrager' }, dm);
    const optie = { naam: 'Druipende Lont', klasse: 'Kaarsendrager', bij: '', label: 'Lonten' };
    const r = await req(server, 'PUT', '/api/meta/klassekeuzes', { opties: [
      optie, { ...optie, subklasse: 'Orde van Was' }, { ...optie, naam: 'druipende lont', subklasse: 'orde van was' }] }, dm);
    // Dezelfde naam mag bij de class én bij de subclass, maar geen twee keer op één plek.
    assert.deepEqual(r.body.opties.map(o => o.subklasse), [undefined, 'Orde van Was']);

    await req(server, 'POST', '/api/progression/houder/hernoemen',
      { soort: 'subclass', naam: 'Orde van Was', bron: 'Kaarsendrager', nieuweNaam: 'Orde van Talg' }, dm);
    await req(server, 'POST', '/api/progression/houder/hernoemen',
      { soort: 'class', naam: 'Kaarsendrager', nieuweNaam: 'Kaarsenmaker' }, dm);
    const van = async (wie) => (await req(server, 'GET', '/api/meta', null, wie)).body.klassekeuzes.map(o => `${o.klasse}/${o.subklasse || ''}`);
    assert.deepEqual(await van(dm), ['Kaarsenmaker/', 'Kaarsenmaker/Orde van Talg']);

    await req(server, 'PUT', '/api/meta/heldenboek/verborgen', { classes: [], subclasses: ['Orde van Talg'] }, dm);
    assert.deepEqual(await van(), ['Kaarsenmaker/'], 'de naam van een verborgen subclass lekt naar de speler');
    assert.equal((await van(dm)).length, 2);
    await req(server, 'PUT', '/api/meta/heldenboek/verborgen', { classes: [], subclasses: [] }, dm);
  });

  it('weigert een houder weg te halen die er niet is', async () => {
    const r = await req(server, 'POST', '/api/progression/houder/verwijderen',
      { soort: 'class', naam: 'Bestaat Niet' }, dm);
    assert.equal(r.status, 404);
  });
});
