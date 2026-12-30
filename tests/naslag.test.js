// De naslag: dezelfde kop als het archief, het kompas, de rij subclasses en de indeling.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const stuk = (s, van, tot) => { const i = s.indexOf(van); assert.ok(i >= 0, van); const j = s.indexOf(tot, i + van.length); assert.ok(j > 0, tot); return s.slice(i, j); };
const mod = (f) => import('data:text/javascript;base64,' + Buffer.from(lees('js', f)).toString('base64'));
let N, K, V, S;
before(async () => {
  globalThis.window ||= {}; window.icon ||= (n) => `<svg data-i="${n}"></svg>`;
  N = await mod('naslag.js'); K = await mod('kaartenbak.js');
  V = lees('js', 'render-vaardigheden.js'); S = lees('js', 'render-spreuken.js');
});
const DEUREN = [{ id: 'class', label: 'Classes', icoon: 'swords' }, { id: 'feats', label: 'Feats', icoon: 'zap' }];

describe('De balk van de naslag', () => {
  it('is die van het archief, met eigen tabbladen en eigen knoppen', () => {
    const h = K.kop({ nu: 'class', haak: '_nb', naam: 'Naslag', lijst: N.lijst(DEUREN), telling: { class: 15, feats: 241 }, invoer: '' });
    assert.match(h, /window\._nb\.naar\('feats'\)/); assert.match(h, /window\._nb\.wis\('class'\)/);
    assert.doesNotMatch(h, /_kb\.|Personages/);
    assert.match(h, /aria-label="Naslag"/); assert.match(h, />241</);
  });
  it('laat het archief zoals het was', () => {
    const h = K.kop({ nu: 'personages', invoer: '' });
    assert.match(h, /window\._kb\.naar\('locaties'\)/); assert.match(h, /window\._kb\.wis\('personages'\)/);
  });
  it('dooft bij het zoeken een leeg tabblad, maar nooit het overzicht', () => {
    const h = K.tabs({ nu: 'feats', haak: '_nb', lijst: N.lijst(DEUREN), treffers: { class: 0, feats: 2 } });
    assert.match(h, /is-leeg"\s+data-kb="class"/);
    assert.doesNotMatch(h, /is-leeg"\s+data-kb="naslag"/);
  });
  it('staat ook boven Spells, en neemt je zoekterm mee', () => {
    assert.match(stuk(S, 'export async function renderSpreuken', '\n}\n'), /window\._nb\.kopHtml\('spreuken'/);
    const naar = stuk(V, '  async naar(id) {', '\n  },');
    assert.match(naar, /window\.spreuken\.zetZoek\(q\)/); assert.match(naar, /deur\(id === nb\.BEGIN \? null : id, q\)/);
  });
  it('zoekt op een tabblad alleen daar, en op het overzicht in alles', () => {
    const f = stuk(V, 'function _filtered(', 'if (tokens.length) return lijst.sort');
    assert.match(f, /if \(_deur\) \{\s*const d = _DEUR\(_deur\);\s*if \(d && !d\.soorten\.includes\(it\.soort\)\) return false;/);
  });
  it('zegt bij nul treffers waar het wel staat', () => {
    const h = N.leeg({ zoek: '<b>', waar: 'Species', elders: [{ id: 'class', label: 'Classes', icoon: 'swords', n: 3 }] });
    assert.match(h, /_nb\.naar\('class'\)/); assert.match(h, /&lt;b&gt;/); assert.match(h, />3</);
  });
});

describe('Het kompas', () => {
  const namen = ['Bard', 'Cleric', 'Druid'];
  it('loopt rond en kent zijn buren', () => {
    const h = N.kompas({ label: 'Classes', namen, nu: 'Bard' });
    assert.match(h, /aria-label="Vorige: Druid"/); assert.match(h, /aria-label="Volgende: Cleric"/);
    assert.match(h, /<option selected>Bard</); assert.match(h, /Alle classes/);
  });
  it('overleeft een apostrof in een naam', () => {
    assert.match(N.kompas({ label: 'Species', namen: ["K'tarr", 'Elf'], nu: 'Elf' }), /bron\('K\\'tarr'\)/);
  });
});

describe('De rij met subclasses', () => {
  const eigen = [{ naam: 'Berserker', kleur: '#a02010', aan: true }, { naam: 'White', kleur: '#ffffff', aan: true }];
  const elders = [{ naam: 'Battlerager', code: 'SCAG', boek: 'Sword Coast' }];
  it('toont ze allemaal, en zegt welke aanstaan', () => {
    const h = N.subrij({ eigen: Array.from({ length: 14 }, (_, i) => ({ naam: `S${i}`, kleur: '#123456', aan: i === 2 })), woord: 'Subclasses' });
    assert.equal((h.match(/data-sub=/g) || []).length, 14); assert.equal((h.match(/aria-pressed="true"/g) || []).length, 1);
  });
  it('maakt een bijna witte kleur zichtbaar, en laat de rest met rust', () => {
    assert.equal(N.zichtbaar('#ffffff'), '#8d8672'); assert.equal(N.zichtbaar('#c8c800'), '#c8c800');
    assert.equal(N.zichtbaar('#5a2e8a'), '#5a2e8a'); assert.equal(N.zichtbaar(''), '');
    assert.match(stuk(V, 'const _subVerf = ', ';'), /nb\.zichtbaar\(/); assert.match(stuk(V, 'function _subKleur(', '\n}\n'), /nb\.zichtbaar\(/);
  });
  it('houdt andere boeken achter één knop, en de plus alleen voor de DM', () => {
    assert.doesNotMatch(N.subrij({ eigen, elders, woord: 'x' }), /Battlerager/);
    assert.match(N.subrij({ eigen, elders, woord: 'x' }), /Nog 1 uit andere boeken/);
    assert.doesNotMatch(N.subrij({ eigen, elders, woord: 'x', open: true }), /erbij\(/);
    assert.match(N.subrij({ eigen, elders, woord: 'x', open: true, dm: true }), /erbij\('Battlerager'\)/);
    assert.match(N.subrij({ eigen: [], elders, woord: 'x' }), /Battlerager/, 'zonder eigen subclasses is dit juist het aanbod');
  });
  it('ligt boven de kaarten, zodat de knop blijft waar hij was', () => {
    const v = stuk(V, 'function _vlakHtml()', '\n}\n');
    assert.ok(v.indexOf('_subRijHtml(') > 0 && v.indexOf('_subRijHtml(') < v.indexOf('nb-kaarten'));
  });
});

describe('De indeling', () => {
  const h = { boek: (x) => x.b, soort: (x) => x.s };
  const items = [{ naam: 'Élan', b: 'PHB' }, { naam: 'Boon', b: '' }, { naam: 'Actor', b: 'Xanathar' }, { naam: 'Dash', b: 'PHB' }];
  it('legt op naam alles op volgorde, ook met een accent', () => {
    assert.deepEqual(N.schik('naam', [...items], h).map(x => x.naam), ['Actor', 'Boon', 'Dash', 'Élan']);
    assert.equal(N.letter('Élan'), 'E'); assert.equal(N.letter('9 lives'), '#');
    assert.equal(N.schik('naam', [{ naam: '9 lives' }, { naam: 'Dash' }], h)[1].naam, '9 lives');
  });
  it('zet op boek wat geen boek heeft achteraan', () => {
    assert.deepEqual(N.schik('boek', [...items], h).map(x => x.naam), ['Dash', 'Élan', 'Actor', 'Boon']);
    assert.equal(N.schik('boek', [{ naam: 'A', b: '' }, { naam: 'B', b: 'Zzz' }], h)[1].naam, 'A');
  });
  it('valt bij een onbekende keuze terug op de eerste, en kent er geen voor een class', () => {
    assert.equal(N.wijze('feats', 'soort'), 'soort'); assert.equal(N.wijze('background', 'soort'), 'naam'); assert.equal(N.wijze('class', 'naam'), '');
  });
  it('sorteert waar de lijst gemaakt wordt, zodat bladeren dezelfde volgorde loopt', () => {
    assert.match(stuk(V, 'function _filtered(', '\n}\n'), /if \(_nbWijze\(\)\) return nb\.schik\(_nbWijze\(\), lijst, _NB_H\)/);
  });
  it('zet tijdens het zoeken geen koppen tussen de treffers', () => {
    const p = stuk(V, 'function _paint()', '\n}\n');
    assert.match(p, /kopVan = \(it\) => _zoekt\(\) \? ''/); assert.match(p, /!_zoekt\(\) && lijst\.some/);
  });
});
