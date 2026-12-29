// **De progressie als spreadsheet, en terug.**
//
// 1563 features, waarvan 1123 zonder enkele benefit. Die in de editor
// invullen is per feature vijf handelingen; in een tabel is het een kolom
// doorslepen. Daarom drie CSV's — één rij per feature, per benefit en per eis —
// die je in Excel invult en weer inleest.
//
// **De controle die ertoe doet is de heen-en-terug**: exporteren en meteen
// weer inlezen hoort *niets* te willen veranderen. Zelfde afspraak als bij
// `scripts/helpteksten.js`, en met dezelfde reden: pas als die controle geen
// ruis geeft, is een melding over een echte wijziging te vertrouwen. Hij vond
// in deze ronde twee dingen die ik anders niet had gezien — `onder` is geen
// vinkje maar de variant van een species, en de route kapte één advantage-regel
// stil af op 60 tekens.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const V = require('../lib/vaardigblad.js');
const api = require('../routes/api.js');

// Een kleine progressie met één van elk: een benefit met een voorwaarde, een
// trap, een lijstveld, en een eis met een variant erin.
const proef = () => ({
  classes: {
    Barbarian: {
      levels: { 1: [{ name: 'Rage', desc: 'Je raast; ook met een puntkomma; erin',
        geeft: [{ soort: 'resistance', schade: 'Fire', mits: "While you're raging" },
                { soort: 'worp', worp: '1d6', schade: 'Fire' },
                { soort: 'worp', worp: '2d6', schade: 'Fire', level: 10 }] }] },
      subclasses: { 'Path of the Zealot': { levels: { 3: [{ name: 'Divine Fury',
        geeft: [{ soort: 'bron', naam: 'Uses', formule: 'keuze', opties: ['Ardor', 'Vigor'], terug: 'lang' }] }] } } },
    },
  },
  species: { Elf: { levels: { 1: [{ name: 'Languages' }] } } },
  feats: {
    general: [{ name: 'Wood Elf Magic', categorie: 'General', vereist: 'Elf (Wood)',
      eisen: [[{ soort: 'species', naam: 'Elf', onder: 'Wood' }]] }],
    epic: [],
  },
});

describe('Eruit, en in Excel te openen', () => {
  it('schrijft drie tabellen met een rij per ding', () => {
    const uit = V.exporteer(proef());
    assert.deepEqual(Object.keys(uit).sort(), ['benefits', 'eisen', 'features']);
    const rijen = (t) => V.csvLees(t);
    assert.equal(rijen(uit.features).length, 4, 'vier features');
    assert.equal(rijen(uit.benefits).length, 4, 'vier benefits');
    assert.equal(rijen(uit.eisen).length, 1, 'één eis');
  });

  it('doet de drie dingen die Excel nodig heeft', () => {
    const t = V.exporteer(proef()).features;
    // Een BOM, anders leest Excel het als Latin-1.
    assert.ok(t.startsWith('﻿'), 'geen BOM — dan staan de accenten fout in Excel');
    // `sep=;` want een Nederlandse Excel maakt van een komma-CSV één kolom.
    assert.match(t, /^﻿sep=;\n/, 'geen scheidingsteken-instructie');
    // En quoting: de beschrijving van Rage heeft een puntkomma.
    assert.match(t, /"[^"]*puntkomma[^"]*"/, 'een veld met een scheidingsteken staat niet tussen quotes');
  });

  it('zet geen formule in een cel', () => {
    // Een cel die met = of @ begint wordt door Excel uitgevoerd. Er staat hier
    // niets van buiten, maar de regel is goedkoop — en de apostrof gaat er bij
    // het inlezen weer af, zodat de waarde heel blijft.
    const prog = proef();
    prog.classes.Barbarian.levels['1'][0].geeft.push({ soort: 'tekst', tekst: '=1+1' });
    const t = V.exporteer(prog).benefits;
    assert.match(t, /'=1\+1/, 'de formule staat er onbeschermd in');
    const terug = V.csvLees(t).find(r => r.soort === 'tekst');
    assert.equal(terug.tekst, '=1+1', 'de apostrof blijft aan de waarde hangen');
  });
});

describe('Terug naar binnen', () => {
  it('wil na een kale heen-en-terug niets veranderen', () => {
    const prog = proef();
    const uit = V.exporteer(prog);
    const { wijzigingen, meldingen, index } = V.leesBladen(prog, uit);
    assert.deepEqual(meldingen, []);
    for (const [sleutel, w] of wijzigingen) {
      const { f } = index.get(sleutel);
      if (w.geeft) assert.ok(V.gelijk(api.geeftUitBody(w.geeft), f.geeft || []),
        `${sleutel}: de benefits komen er anders uit dan ze erin gingen`);
      if (w.eisen) assert.ok(V.gelijk(api.eisenUitBody(w.eisen), f.eisen || []),
        `${sleutel}: de eisen komen er anders uit dan ze erin gingen`);
    }
  });

  it('houdt een variant van een species heel', () => {
    // `onder` lijkt een vlag maar is een naam: "Elf (Wood)". Las je hem als
    // vinkje, dan werd Wood Elf Magic een eis aan élke Elf — en dat zag je
    // alleen door de heen-en-terug naast elkaar te leggen.
    const prog = proef();
    const { wijzigingen } = V.leesBladen(prog, { eisen: V.exporteer(prog).eisen });
    const w = [...wijzigingen.values()].find(x => x.eisen);
    assert.deepEqual(api.eisenUitBody(w.eisen), [[{ soort: 'species', naam: 'Elf', onder: 'Wood' }]]);
  });

  it('neemt een rij erbij als een nieuwe benefit', () => {
    // Dit is waar de tabel voor is: een rij kopiëren, de sleutel laten staan,
    // de velden invullen.
    const prog = proef();
    const uit = V.exporteer(prog);
    const extra = 'species|Elf||1|Languages;Languages;;;taal;Druidic;;;;;;;;;;;;;;;;;;\n';
    const { wijzigingen } = V.leesBladen(prog, { benefits: uit.benefits + extra });
    const w = wijzigingen.get('species|Elf||1|Languages');
    assert.ok(w, 'de nieuwe rij kwam nergens terecht');
    assert.deepEqual(api.geeftUitBody(w.geeft), [{ soort: 'taal', naam: 'Druidic' }]);
  });

  it('haalt alleen weg wat een x in de kolom weg heeft', () => {
    const prog = proef();
    const uit = V.exporteer(prog);
    // Een rij met `weg` gaat eruit…
    const metX = uit.benefits.replace(/^(species\|Elf.*)$/m, (r) => r);
    const rijen = V.csvLees(uit.benefits);
    const idx = rijen.findIndex(r => r.worp === '2d6');
    assert.ok(idx >= 0);
    const regels = uit.benefits.split('\n');
    const i = regels.findIndex(r => r.includes(';2d6;'));
    regels[i] = regels[i].replace(/;;worp;/, ';x;worp;');
    const { wijzigingen } = V.leesBladen(prog, { benefits: regels.join('\n') });
    const w = wijzigingen.get('class|Barbarian||1|Rage');
    assert.equal(api.geeftUitBody(w.geeft).filter(d => d.soort === 'worp').length, 1,
      'de rij met een x staat er nog');
    // …en een feature die helemáál niet in het bestand staat blijft met rust,
    // zodat je met een deel van de tabel kunt werken.
    const alleenRage = [regels[0], regels[1], ...regels.filter(r => r.startsWith('class|Barbarian'))].join('\n');
    const { wijzigingen: w2 } = V.leesBladen(prog, { benefits: alleenRage });
    assert.ok(!w2.has('subclass|Barbarian|Path of the Zealot|3|Divine Fury'),
      'een feature buiten het bestand wordt alsnog aangeraakt');
  });

  it('meldt een sleutel die niet bestaat en gooit hem weg', () => {
    const prog = proef();
    const uit = V.exporteer(prog);
    const { wijzigingen, meldingen } = V.leesBladen(prog,
      { benefits: uit.benefits + 'class|Verzonnen||1|Niks;Niks;;;taal;Elvish;;;;;;;;;;;;;;;;;;\n' });
    assert.ok(!wijzigingen.has('class|Verzonnen||1|Niks'), 'er wordt een feature uit de tabel aangemaakt');
    assert.match(meldingen.join(' '), /bestaat niet in deze campagne/);
  });

  it('gebruikt de zeef van de app en niet een eigen', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'scripts/vaardigblad.js'), 'utf8');
    assert.match(src, /api\.geeftUitBody\(/, 'het script keurt benefits zelf');
    assert.match(src, /api\.eisenUitBody\(/, 'het script keurt eisen zelf');
    // Een worp die de dobbelsteen niet kan gooien valt eruit — dezelfde
    // weigering als in de editor.
    assert.deepEqual(api.geeftUitBody([{ soort: 'worp', worp: '1d12 + your Strength modifier' }]), []);
  });
});

describe('Het bijzonderhedenveld van een advantage', () => {
  it('wordt niet meer stil afgekapt', () => {
    // 64 tekens: "against any creature within 5 feet of you that is hostile to
    // you" (Totem Spirit). Op 60 werd dat "…hostile to", en dat kan het
    // tegenovergestelde gaan betekenen.
    const lang = 'against any creature within 5 feet of you that is hostile to you';
    const uit = api.geeftUitBody([{ soort: 'advantage', waarop: 'attack', naam: lang }]);
    assert.equal(uit[0].naam, lang, 'de bijzin wordt ingekort');
  });
});
