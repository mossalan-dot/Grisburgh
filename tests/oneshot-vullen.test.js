const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const os   = require('os');
const path = require('path');
const vm   = require('vm');
const { spawnSync } = require('child_process');

// Het vulscript van De Lantaarnmarkt. Drie beloften: elk blok in de akte vindt
// wat het zoekt, `--weg` laat niets achter en raakt niets van een ander aan, en
// twee keer vullen verandert niets.
const ROOT   = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'oneshot-vullen.js');
const DATA   = path.join(os.tmpdir(), `grisburgh-test-oneshot-${process.pid}-${Date.now()}`);
const MAP    = path.join(DATA, 'campaigns', 'Test');

const draai = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], {
  encoding: 'utf8', env: { ...process.env, GRISBURGH_DATA_DIR: DATA, BEHEER_CAMPAGNE: 'grisburgh' } });
const goed = (...args) => { const r = draai(...args); assert.strictEqual(r.status, 0, r.stderr || r.stdout); return r.stdout; };
const lees = (f) => JSON.parse(fs.readFileSync(path.join(MAP, f), 'utf8'));
const zet  = (f, x) => fs.writeFileSync(path.join(MAP, f), JSON.stringify(x));
const datafiles = () => fs.readdirSync(MAP).filter(f => f.endsWith('.json') && !f.includes('.voor-'));
const alles = () => Object.fromEntries(datafiles().map(f => [f, lees(f)]));
// Een lege lijst en een ontbrekende lijst betekenen in de app hetzelfde.
const kern = (x) => Array.isArray(x) ? x.map(kern)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, kern(v)])
      .filter(([, v]) => v !== null && !(typeof v === 'object' && !Object.keys(v).length)))
  : x;

const AKTE = fs.readFileSync(path.join(ROOT, 'docs', 'oneshot', 'lantaarnmarkt-akte.md'), 'utf8');
const blokken = (soort) => [...AKTE.matchAll(new RegExp(`^> \\[!${soort}\\] (.+)$`, 'gm'))].map(m => m[1].trim());

describe('One-shot vullen — De Lantaarnmarkt', () => {
  let vooraf;
  before(() => {
    fs.mkdirSync(path.join(MAP, 'files'), { recursive: true });
    // Een campagne waar al iets in staat: een andere party, een eigen herberg,
    // en een gevecht. Dáár mag niets mee gebeuren.
    zet('entities.json', { personages: [{ id: 'e_1', name: 'Wilmer', subtype: 'speler', data: { groep: 'g1' } }], locaties: [], organisaties: [],
      voorwerpen: [{ id: 'v_1', name: 'Potion of Healing', data: {} }], documenten: [] });
    zet('dm-state.json', { activeGroup: 'g1', dmPassword: 'x', groups: { g1: { name: 'Eersten', password: 'p', visibility: { e_1: 'visible' }, itemOwners: { v_1: [{ characterId: 'e_1', qty: 2 }] } } },
      playerProfiles: { e_1: { klasse: 'Wizard', level: '7' } }, playerHp: { e_1: { current: 9, max: 30 } } });
    zet('meta.json', { appTitle: 'Test', hoofdstukken: { h1: { num: 1, title: 'Begin' } }, herberg: { naam: 'De Gouden Gans', menu: [{ id: 'm1', naam: 'Bier' }] },
      modules: { bastion: false }, facties: [{ id: 'f1', naam: 'De Eersten', rangen: [] }], bastion: { cadans: 9 } });
    zet('monsters.json', { monsters: [{ id: 'm_1', name: 'Wolf', statblock: { hp: '11', ac: '12' } }] });
    zet('combat.json', { active: true, round: 3, currentTurn: 0, combatants: [{ id: 'c1', characterId: 'e_1' }] });
    zet('map.json', { maps: [{ id: 'k1', label: 'Stad' }], pins: [{ id: 'p1', mapId: 'k1', locId: 'l1', x: 1, y: 2 }] });
    zet('media.json', { files: {} });
    vooraf = alles();
  });
  after(() => fs.rmSync(DATA, { recursive: true, force: true }));

  it('schrijft zonder --schrijf niets', () => {
    assert.match(goed('Test'), /Proefronde/);
    assert.deepStrictEqual(alles(), vooraf);
  });

  it('weigert de campagne waar echt gespeeld wordt', () => {
    const map = path.join(DATA, 'campaigns', 'grisburgh');
    fs.cpSync(MAP, map, { recursive: true });
    assert.notStrictEqual(draai('grisburgh', '--schrijf').status, 0);
    assert.strictEqual(fs.existsSync(path.join(map, 'oneshot-lantaarnmarkt.json')), false);
  });

  it('geeft elk blok in de akte iets om te vinden', () => {
    goed('Test', '--schrijf');
    const ent = lees('entities.json');
    const kaartjes = new Set(Object.values(ent).flat().map(e => e.name));
    const dungeons = lees('dungeon-maps.json').maps;
    const namen = [...AKTE.matchAll(/\[\[([^\]|]+)/g)].map(m => m[1]);
    assert.ok(namen.length > 15, 'de akte noemt kaartjes');
    assert.deepStrictEqual([...new Set(namen)].filter(n => !kaartjes.has(n)), [], 'namen zonder kaartje');

    const mist = (soort, bekend, kop = (x) => x) => blokken(soort).map(kop).filter(n => !bekend.has(n));
    assert.deepStrictEqual(mist('gevecht', new Set(lees('encounters.json').encounters.map(e => e.name))), []);
    assert.deepStrictEqual(mist('buit',    new Set(lees('loot.json').events.map(e => e.naam))), []);
    assert.deepStrictEqual(mist('tabel',   new Set(lees('tables.json').tables.map(t => t.name))), []);
    assert.deepStrictEqual(mist('kaart',   new Set(dungeons.map(m => m.name))), []);
    assert.deepStrictEqual(mist('kamer',   new Set(dungeons.flatMap(m => m.rooms.map(r => `${m.name} · ${r.name}`)))), []);
    assert.deepStrictEqual(mist('quest',   new Set(lees('quests.json').quests.map(q => q.title)), (x) => x.split(' · ')[0]), []);
    for (const s of ['gevecht', 'buit', 'tabel', 'kaart', 'kamer', 'quest']) assert.ok(blokken(s).length, `de akte heeft een blok ${s}`);
  });

  it('laat geen enkele verwijzing in het niets wijzen', () => {
    // Elk id dat ergens genoemd wordt, ook in de JSON-strings op een kaartje,
    // moet ook ergens bestáán.
    const bestaat = new Set(), genoemd = new Set();
    const loop = (x) => {
      if (Array.isArray(x)) return x.forEach(loop);
      if (x && typeof x === 'object') {
        for (const [k, v] of Object.entries(x)) {
          if (/^lm_/.test(k)) bestaat.add(k);
          if (k === 'id' && typeof v === 'string') bestaat.add(v); else loop(v);
        }
        return;
      }
      if (typeof x !== 'string') return;
      if (/^[[{]/.test(x)) { try { return zoek(JSON.parse(x)); } catch { /* gewone tekst */ } }
      if (/^(m_ent_)?lm_[a-z0-9_]+$/.test(x)) genoemd.add(x);
    };
    // Binnen een kaartjes-string is `id` een verwijzing en geen definitie.
    const zoek = (x) => {
      if (x && typeof x === 'object') return Object.values(x).forEach(zoek);
      if (typeof x === 'string' && /^lm_/.test(x)) genoemd.add(x);
    };
    for (const f of datafiles().filter(n => n !== 'oneshot-lantaarnmarkt.json')) {
      const d = lees(f);
      // Zichtbaarheid is een sleutel op andermans id en bewijst dus niets.
      if (f === 'dm-state.json') { for (const g of Object.values(d.groups)) { Object.keys(g.visibility || {}).forEach(k => /^lm_/.test(k) && genoemd.add(k)); g.visibility = {}; g.itemOwners = {}; } }
      loop(d);
    }
    bestaat.add('lm_pandhuis_gebouw');            // een groepsnaam, geen ding
    assert.ok(genoemd.size > 40);
    assert.deepStrictEqual([...genoemd].filter(x => !bestaat.has(x)), []);
  });

  it('kan twee keer, en laat staan wat je zelf bijstelde', () => {
    const ent = lees('entities.json');
    ent.personages.find(e => e.id === 'lm_olle').data.desc = 'Van mij';
    zet('entities.json', ent);
    const meta = lees('meta.json'); meta.herberg.naam = 'De Droge Emmer'; zet('meta.json', meta);
    const stand = alles();
    assert.match(goed('Test', '--schrijf'), /alles stond er al/);
    assert.deepStrictEqual(alles(), stand);
  });

  it('ruimt ook op wat er tijdens het spelen bij kwam', () => {
    const dm = lees('dm-state.json');
    assert.strictEqual(dm.activeGroup, 'lm_party');
    dm.playerBuffs = { lm_pc_wizard: [{ id: 'buff_1' }] };
    dm.schulden = [{ id: 'schuld_1', characterId: 'lm_pc_cleric' }, { id: 'schuld_2', characterId: 'e_1' }];
    dm.groups.g1.visibility.lm_olle = 'visible';
    dm.activeAkte = { key: 'lm_akte', num: 3 };
    dm.lootPhase = { actief: true, goud: { fl: 150 }, deelnemers: ['lm_pc_cleric'], items: [] };
    dm.omgevingEffect = { id: 'om_1', doelen: [{ id: 'lm_pc_cleric' }] };
    zet('dm-state.json', dm);
    const arch = lees('archief.json');
    arch.sessieLog.push({ id: 'gv_1', soort: 'gevecht', groep: 'lm_party' }, { id: 'gv_2', soort: 'gevecht', groep: 'g1' });
    zet('archief.json', arch);
    fs.writeFileSync(path.join(MAP, 'files', 'lm_olle.webp'), 'portret van de DM');

    assert.match(goed('Test', '--weg', '--schrijf'), /herberg is na het vullen nog gewijzigd/);

    const na = alles();
    assert.strictEqual(JSON.stringify(na).match(/lm_/), null, 'er staat nog iets van de one-shot');
    assert.deepStrictEqual(na['dm-state.json'].schulden, [{ id: 'schuld_2', characterId: 'e_1' }]);
    assert.deepStrictEqual(na['archief.json'].sessieLog, [{ id: 'gv_2', soort: 'gevecht', groep: 'g1' }]);
    delete na['dm-state.json'].schulden; delete na['archief.json'];
    assert.deepStrictEqual(kern(Object.fromEntries(Object.entries(na).filter(([f]) => vooraf[f]))), kern(vooraf));
    assert.strictEqual(fs.existsSync(path.join(MAP, 'quest-states', 'lm_party.json')), false);
    assert.strictEqual(fs.existsSync(path.join(MAP, 'files', 'lm_kaart.webp')), false);
    assert.ok(fs.existsSync(path.join(MAP, 'files', 'lm_olle.webp')), 'een portret van de DM blijft staan');
  });

  it('--opnieuw zet een bespeelde one-shot terug naar het begin', () => {
    goed('Test', '--schrijf');
    const dm = lees('dm-state.json'); dm.groups.lm_party.secretReveals = { lm_olle: { alias: true } }; zet('dm-state.json', dm);
    goed('Test', '--opnieuw', '--schrijf');
    assert.deepStrictEqual(lees('dm-state.json').groups.lm_party.secretReveals, {});
    assert.strictEqual(lees('meta.json').herberg.naam, 'De Lekke Emmer', 'de kramen staan er weer');
    goed('Test', '--weg', '--schrijf');
    assert.strictEqual(lees('meta.json').herberg.naam, 'De Gouden Gans', 'de oude herberg is na twee rondes nog bekend');
  });
});

describe('De afzender van een brief in een akte', () => {
  const src = fs.readFileSync(path.join(ROOT, 'public', 'js', 'akte-schrijven.js'), 'utf8');
  const begin = src.indexOf('function _afzenderUitBrief');
  const fn = src.slice(begin, src.indexOf('\n}\n', begin) + 2);
  const box = {}; vm.runInNewContext(fn + '\nthis.f = _afzenderUitBrief;', box);
  it('leest hem uit de ondertekening', () => {
    assert.strictEqual(box.f('Geacht gezelschap,\n\nKom.\n\nOlle Dooven, marktmeester'), 'Olle Dooven, marktmeester');
    assert.strictEqual(box.f('Kom.\n--handtekening--\nS.W.'), 'S.W.');
  });
  it('verzint er geen', () => {
    assert.strictEqual(box.f('Beste allen,\n\nWacht niet op mij.\n\nKom snel!'), '');
    assert.strictEqual(box.f('Beste allen,\n\nWacht niet op mij.'), '');
    assert.strictEqual(box.f('Eén regel zonder naam'), '');
  });
  it('en de knop stuurt hem mee', () => {
    const b = src.indexOf('async stuurBrief(');
    const stuk = src.slice(b, src.indexOf('\n  },', b));
    assert.match(stuk, /const afzender = _afzenderUitBrief\(tekst\)/);
    assert.match(stuk, /tekst, afzender,/);
  });
});
