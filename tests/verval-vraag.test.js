// **Het venster dat de vraag stelt.** Eén venster voor drie momenten (einde
// gevecht, korte rust, lange rust), want ze stellen dezelfde vraag. Wat hier
// bewaakt wordt is de verdeling: wat de app **zeker** weet staat voorgevinkt,
// de rest staat uit — en er verdwijnt niets zonder dat er op de knop gedrukt is.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const W = path.join(__dirname, '..');
const src = () => fs.readFileSync(path.join(W, 'public/js/dm-panel.js'), 'utf8');

// Het blok uit de module knippen en in een vm draaien, met een nagebootst
// venster: de toets hoort op de echte code te staan.
function laad() {
  const s = src();
  const van = s.indexOf('const _VERVAL_KOP = {');
  const tot = s.indexOf('window._dmRust = async function');
  assert.ok(van > 0 && tot > van, 'het vervalblok staat niet meer waar het stond');
  const gezien = { geopend: null, gesloten: 0, gepost: null, toast: null };
  const zand = {
    esc: (x) => String(x ?? ''),
    api: { post: async (p, body) => { gezien.gepost = { p, body }; return { weg: body.regels }; } },
    alert: () => {},
    document: { querySelectorAll: () => gezien.vinkjes || [] },
    window: {
      app: { openModal: (kop, _, html) => { gezien.geopend = { kop, html }; },
             closeModal: () => { gezien.gesloten++; } },
      icon: () => '',
      _showToast: (t) => { gezien.toast = t; },
    },
  };
  zand.window.window = zand.window;
  vm.runInNewContext(s.slice(van, tot), zand);
  return { fn: zand.window, gezien };
}

const regels = [
  { soort: 'voorwerp', charId: 'c1', id: 'i1', naam: 'Shadow Blade', speler: 'Wachter', zeker: true,  reden: 'de rondes zijn om' },
  { soort: 'voorwerp', charId: 'c1', id: 'i2', naam: 'Goodberry',    speler: 'Wachter', zeker: false, reden: '1 dag — hoeveel tijd er omging weet ik niet' },
  { soort: 'summon',   charId: 'c2', id: 's1', naam: 'Bestial Spirit', speler: 'Elger', zeker: true,  reden: 'blijft tot het gevecht uit is' },
];

describe('Het vervalvenster', () => {
  it('vinkt voor wat de app zeker weet, en laat de vraag uit', () => {
    const { fn, gezien } = laad();
    fn._vervalVraag(regels, 'gevecht');
    const html = gezien.geopend.html;
    const vinkjes = [...html.matchAll(/<input type="checkbox" data-verval="(\d+)"( checked)?>/g)]
      .map(m => [Number(m[1]), !!m[2]]);
    assert.deepEqual(vinkjes, [[0, true], [1, false], [2, true]],
      'de verdeling tussen zeker en vraag klopt niet');
  });

  it('zet de reden en de speler bij elke regel', () => {
    const { fn, gezien } = laad();
    fn._vervalVraag(regels, 'rust-lang');
    const html = gezien.geopend.html;
    assert.match(html, /Shadow Blade/);
    assert.match(html, /de rondes zijn om/);
    assert.match(html, /Wachter/);
    assert.match(html, /hoeveel tijd er omging weet ik niet/);
    assert.match(html, /is-zeker/, 'een zekere reden staat er niet anders bij dan een vraag');
  });

  it('noemt het moment in de kop', () => {
    for (const [wanneer, kop] of [['gevecht', /gevecht is uit/], ['rust-kort', /korte rust/], ['rust-lang', /lange rust/]]) {
      const { fn, gezien } = laad();
      fn._vervalVraag(regels, wanneer);
      assert.match(gezien.geopend.kop, kop, `${wanneer} krijgt de verkeerde kop`);
    }
  });

  it('opent niet als er niets te vragen is', () => {
    for (const leeg of [[], null, undefined, [{}]]) {
      const { fn, gezien } = laad();
      fn._vervalVraag(leeg, 'gevecht');
      assert.equal(gezien.geopend, null, `een venster bij ${JSON.stringify(leeg)}`);
    }
  });

  it('stuurt alleen de aangevinkte regels door', async () => {
    const { fn, gezien } = laad();
    fn._vervalVraag(regels, 'gevecht');
    gezien.vinkjes = [{ checked: true, dataset: { verval: '0' } },
                      { checked: false, dataset: { verval: '1' } },
                      { checked: true, dataset: { verval: '2' } }];
    await fn._vervalDoorvoeren();
    assert.deepEqual(gezien.gepost.body.regels.map(r => r.naam), ['Shadow Blade', 'Bestial Spirit'],
      'de niet-aangevinkte regel gaat toch mee');
    assert.equal(gezien.gepost.p, '/oproep/verval');
  });

  it('stuurt niets als je alles laat staan', async () => {
    const { fn, gezien } = laad();
    fn._vervalVraag(regels, 'gevecht');
    gezien.vinkjes = [{ checked: false, dataset: { verval: '0' } }];
    await fn._vervalDoorvoeren();
    assert.equal(gezien.gepost, null, 'er gaat een leeg verzoek uit');
    assert.ok(gezien.gesloten > 0, 'het venster blijft open');
  });

  // ── De bedrading ─────────────────────────────────────────────────────────
  it('wordt op alle drie de momenten gesteld', () => {
    const s = src();
    assert.match(s, /window\._vervalVraag\(r\.vervalt, 'rust-kort'\)/, 'de korte rust vraagt niets');
    assert.match(s, /window\._vervalVraag\(r\.vervalt, 'rust-lang'\)/, 'de lange rust vraagt niets');
    assert.match(s, /window\._vervalVraag\(r\?\.vervalt, 'gevecht'\)/, 'het einde van een gevecht vraagt niets');
    assert.equal((s.match(/function _vervalVraag|window\._vervalVraag = /g) || []).length, 1,
      'er is meer dan één vervalvenster');
  });

  it('vangt het antwoord van endCombat op, anders is er niets te vragen', () => {
    const s = src();
    assert.match(s, /const r = await api\.endCombat\(\);/,
      'het antwoord van endCombat wordt weggegooid — dan komt de lijst nooit aan');
  });
});
