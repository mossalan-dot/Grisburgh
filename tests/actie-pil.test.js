// **Wat een feature je kost, afgeleid uit zijn eigen tekst.**
//
// "Kan ik dit met mijn Bonus Action?" is de vraag die je midden in een gevecht
// stelt, en het antwoord staat er al letterlijk. Geteld over 1970
// featureteksten: 183 zeggen iets met een Bonus Action, 66 met een Reaction en
// 83 met een action. Met de hand invullen zou 332 keer typen zijn voor iets dat
// er staat — en bij de class- en subclassfeatures (de grote helft) zou het
// nooit gebeuren.
//
// De valkuil die hier bewaakt wordt: **"take the Attack action" is een
// voorwaarde, geen gift.** 41 teksten zeggen "when you take the Attack action,
// you can…"; die mogen geen pil krijgen, anders draagt elke martial feature er
// een en betekent de pil niets meer.
const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');

describe('De actie uit de tekst lezen', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });

  it('leest de twee schrijfwijzen van elke soort', () => {
    assert.deepEqual(G.actiesUitTekst('You can enter it as a Bonus Action.'), ['bonus']);
    assert.deepEqual(G.actiesUitTekst('You can take a Bonus Action to move it.'), ['bonus']);
    assert.deepEqual(G.actiesUitTekst('You can take a Reaction to roll 1d4.'), ['reactie']);
    assert.deepEqual(G.actiesUitTekst('As a Reaction, you halve the damage.'), ['reactie']);
    assert.deepEqual(G.actiesUitTekst('As a Magic action, you cast it.'), ['actie']);
    assert.deepEqual(G.actiesUitTekst('You can take the Magic action to do so.'), ['actie']);
    // De oudere schrijfwijze staat nog in 47 teksten.
    assert.deepEqual(G.actiesUitTekst('As an action, you unleash it.'), ['actie']);
  });

  it('zet geen pil bij een voorwaarde', () => {
    assert.deepEqual(G.actiesUitTekst('When you take the Attack action, you can make one extra attack.'), [],
      '"take the Attack action" is een voorwaarde — 41 teksten zeggen dat');
    assert.deepEqual(G.actiesUitTekst('You can use the Dodge action.'), [],
      'alleen een actie noemen is nog niet er een geven');
  });

  it('geeft er meer dan één als de tekst dat zegt', () => {
    const uit = G.actiesUitTekst('As a Magic action you cast it, and you can repeat it as a Bonus Action.');
    assert.deepEqual([...uit].sort(), ['actie', 'bonus']);
  });

  it('zwijgt bij een tekst die er niets over zegt', () => {
    for (const t of ['', null, undefined, 'Je snelheid wordt 40 ft.']) {
      assert.deepEqual(G.actiesUitTekst(t), [], `${JSON.stringify(t)} levert toch een pil`);
    }
  });

  it('kent vier soorten, elk met een icoon uit de sprite', () => {
    // **De volgorde van de PHB**: Action, Bonus Action, Reaction. Hij stond
    // omgekeerd ("van specifiek naar algemeen"), en dat was een redenering van
    // de leesregel — niet van wat je op een kaartje verwacht. Gevraagd en
    // omgedraaid op 2 dec 2026; deze lijst is de enige, dus hij bepaalt ook de
    // vinkjes in de editor en de volgorde van de pillen van boven naar onder.
    // Ability Check kwam er op 2 dec 2026 bij, achteraan: hij is geen kost
    // zoals de drie ervoor maar beantwoordt wel dezelfde vraag.
    assert.deepEqual(G.ACTIE_SOORTEN.map(o => o.v), ['actie', 'bonus', 'reactie', 'check']);
    const sprite = fs.readFileSync(path.join(W, 'public/img/icons.svg'), 'utf8');
    for (const o of G.ACTIE_SOORTEN) {
      assert.ok(sprite.includes(`id="icon-${o.icon}"`), `${o.icon} staat niet in de sprite`);
      assert.ok(/^[A-Z]/.test(o.label), `${o.label} is geen PHB-term met hoofdletter`);
    }
  });

  it('leest twee soorten in de volgorde van de PHB', () => {
    const uit = G.actiesUitTekst('As a Reaction you may, and as a Bonus Action you may too.');
    assert.deepEqual(uit, ['bonus', 'reactie'], 'de leesvolgorde volgt de lijst niet');
  });

  // Wat vóór deze omdraaiing is opgeslagen staat nog in de oude volgorde. De
  // volgorde is weergave, geen gegeven — dus hij wordt bij het lezen gezet en
  // niet per kaartje onthouden.
  it('zet ook opgeslagen keuzes in die volgorde', () => {
    const uit = G.actiesVan({ acties: [{ kost: 'reactie' }, { kost: 'actie' }, { kost: 'bonus' }] });
    assert.deepEqual(uit.map(a => a.kost), ['actie', 'bonus', 'reactie']);
  });
});

describe('De pil op het kaartje', () => {
  const rv = fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');

  it('staat op het open én het dichte kaartje', () => {
    // **Via de merkenstrook.** De pil stond los in de kaart met zijn eigen
    // anker; sinds de tags erbij kwamen dragen ze samen één kolom — en dat
    // moest wel, want de tags bleven anders static en verdwenen achter de
    // plaat. De definitie telt niet mee, dus één aftrekken.
    const alle = (rv.match(/_merkenStrookHtml\(it\)/g) || []).length;
    assert.equal(alle - 1, 2, 'de strook staat niet op allebei de kaartjes');
    assert.match(rv, /\$\{_merkenStrookHtml\(it\)\}/, 'het open kaartje mist de strook');
    assert.match(rv, /\$\{it\.pill \? '' : _merkenStrookHtml\(it\)\}/, 'het dichte kaartje mist de strook');
    // En de strook draagt allebei, anders is er niets gewonnen.
    const fn = rv.slice(rv.indexOf('function _merkenStrookHtml'), rv.indexOf('function _tagPillenHtml'));
    assert.match(fn, /_actiePillenHtml\(it\)/, 'de kost zit niet in de strook');
    assert.match(fn, /_tagPillenHtml\(it\)/, 'de tags zitten niet in de strook');
  });

  // **Op 2 dec 2026 is de pil van een afleiding een afleiding mét afdruk
  // geworden.** Hij las alleen de tekst; nu wint `acties` op de feature zodra
  // de DM hem zette — gevraagd, en het is dezelfde afspraak als overal: de app
  // rekent voor, de DM tekent af. De bewering over `actiesUitTekst` is dus
  // vervangen en niet aangepast: die legde vast dat de tekst het énige
  // antwoord was.
  it('leest wat de DM zei, en anders de tekst van de feature', () => {
    const m = rv.match(/function _actiePillenHtml\(it\) \{[\s\S]*?\n\}/);
    assert.ok(m, '_actiePillenHtml staat er niet');
    assert.match(m[0], /actiesVan\(\{ \.\.\.it, desc: _tekst\(it\) \}\)/,
      'de pil gaat niet langs de gedeelde regel');
    assert.match(m[0], /if \(!acties\.length\) return '';/,
      'een feature zonder actie krijgt toch een lege pil');
    // De tooltip hoort te zeggen wáár het vandaan komt — maar alleen als het
    // een lezing is. Staat het vast, dan is "gelezen uit de tekst" een leugen.
    assert.match(m[0], /Array\.isArray\(it\.acties\)[\s\S]{0,120}gelezen uit de tekst/,
      'de pil zegt niet of hij een lezing is of een keuze');
  });

  it('laat de DM de drie kosten zelf aanvinken', () => {
    assert.match(rv, /function _actieVelden\(e\)/, 'het blok staat er niet');
    assert.match(rv, /window\.vaardigheden\.actieKost\(/, 'er valt niets aan te vinken');
    // Terug naar de afleiding moet kunnen, en dat is iets anders dan alles
    // uitvinken: een lege rij betekent "deze kost niets".
    assert.match(rv, /actieTerug\(\) \{[\s\S]{0,160}delete _edit\.acties;/,
      'je kunt niet terug naar wat de tekst zegt');
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    assert.match(api, /if \(b\.acties === null \|\| b\.acties === undefined\) delete regel\.acties;/,
      'de server kent het verschil tussen "volg de tekst" en "kost niets" niet');
    assert.match(api, /const _ACTIE_KOST = \['actie', 'bonus', 'reactie', 'check'\];/);
    // En wát je mag aanwijzen hangt af van wat het kost: zonder dat
    // onderscheid kon er "Strength" onder een Bonus Action belanden.
    assert.match(api, /const _actieWatVoor = \(kost\) =>/,
      'de server toetst de soort niet tegen de kost');
  });

  it('kent de twaalf actions van de PHB 2024', async () => {
    const G = await import('../public/js/geeft.js');
    assert.equal(G.ACTIE_WAT.length, 12);
    for (const w of ['Dodge', 'Disengage', 'Help', 'Attack', 'Magic', 'Utilize']) {
      assert.ok(G.ACTIE_WAT.includes(w), `${w} ontbreekt`);
    }
    // Cunning Action kost een Bonus Action en ís Dash, Disengage of Hide —
    // dus welke action het is hangt aan de kost, niet aan de feature.
    assert.equal(G.actieTitel({ kost: 'bonus', wat: ['Dash', 'Disengage', 'Hide'] }),
      'Bonus Action — Dash, Disengage of Hide');
    assert.equal(G.actieTitel({ kost: 'actie', wat: [] }), 'Action');
  });

  it('laat een lege rij "kost niets" betekenen, en geen afleiding', async () => {
    const G = await import('../public/js/geeft.js');
    const tekst = 'You can take the Dodge action as a Bonus Action.';
    assert.deepEqual(G.actiesVan({ desc: tekst }).map(a => a.kost), ['bonus'],
      'zonder eigen keuze wordt de tekst niet gelezen');
    assert.deepEqual(G.actiesVan({ desc: tekst, acties: [] }), [],
      'een lege rij valt terug op de tekst — dan kan de DM een foute lezing niet weghalen');
    assert.deepEqual(G.actiesVan({ desc: tekst, acties: [{ kost: 'reactie' }] }).map(a => a.kost),
      ['reactie'], 'de keuze van de DM wint niet');
    // Onzin hoort er niet in te glippen.
    assert.deepEqual(G.actiesVan({ desc: '', acties: [{ kost: 'onzin' }] }), []);
  });

  // Op een kaartje van 150 px nam "⚡ REACTION" de halve bovenrand in beslag.
  // Het icoon zegt genoeg; de tooltip doet de rest. Op het open kaartje is er
  // wél ruimte, dus daar blijft de naam staan — en dát verschil moet blijven,
  // anders is de pil op het open kaartje een raadseltje.
  it('toont op de tegel alleen zijn teken, en op het open kaartje zijn naam', () => {
    assert.match(rv, /<span class="vaardig-actie-naam">\$\{esc\(naam\)\}<\/span>/,
      'de naam zit niet in een eigen span — dan valt hij niet apart te verbergen');
    const css = fs.readFileSync(path.join(W, 'public/css/theme.css'), 'utf8');
    assert.match(css, /\.vaardig-card\.tegel \.vaardig-actie-naam \{ display: none; \}/,
      'de tegel verbergt de naam niet');
    // Alleen op de tegel: een kale `.vaardig-actie-naam { display:none }` zou
    // hem overal weghalen.
    assert.ok(!/(^|\n)\.vaardig-actie-naam\s*\{[^}]*display:\s*none/.test(css),
      'de naam is overal verborgen, ook waar er ruimte is');
    // En de tooltip moet er dan wél staan, anders is het teken onleesbaar.
    // **Binnen de pil-functie zoeken, niet in het hele bestand**: `esc(titel)`
    // staat er vier keer (de levelpenningen, de boekcode, de sorteerknop), dus
    // een losse bewerking hierop sloeg altijd aan — dat liet de kanarie zien.
    const pil = rv.match(/function _actiePillenHtml\(it\) \{[\s\S]*?\n\}/);
    assert.ok(pil, '_actiePillenHtml staat er niet');
    // De tooltip wordt nu per pil opgebouwd (`titel`), want hij zegt ook
    // wélke soort het is; `waar` erin houdt vast dat een afgeleide pil blijft
    // vertellen dat hij uit de tekst gelezen is.
    assert.match(pil[0], /title="\$\{esc\(titel\)\}"/, 'de pil heeft geen tooltip');
    assert.match(pil[0], /\$\{o\.label\}\$\{waar\}/, 'de tooltip zegt niet meer dat hij afgeleid is');
  });

  it('herhaalt niet in woorden wat de knop al zegt', () => {
    // Zolang de DM niets koos volgt het kaartje de beschrijving; dat stond er
    // als cursieve regel bij, terwijl de knop *Volg de tekst* pas verschijnt
    // zodra er wél iets gekozen is. Twee signalen voor één stand.
    assert.ok(!/vd-actie-hint/.test(rv), 'de regel staat er nog');
    const css = fs.readFileSync(path.join(W, 'public/css/theme.css'), 'utf8');
    assert.ok(!/\.vd-actie-hint/.test(css), 'de opmaak ervoor staat er nog');
  });

  // **Eén pil per ding, en de kleur draagt de kost.**
  //
  // Dit is de derde vorm, en de twee ervoor staan hier omdat ze alle twee om
  // een reden sneuvelden. Eerst één pil met één teken (dat van de soort in
  // plaats van dat van de kost): stuk op features met méér dan één soort —
  // Cunning Action is Dash, Disengage *of* Hide, en dan dekt geen enkel teken
  // de lading. Toen twee pillen naast elkaar, kost plus soort: dubbelop, want
  // Dodge *is* een Action, en op een tegel van 150 px vraten ze de hele regel.
  //
  // Nu: één pil per **soort** (dus drie bij Cunning Action, elk met zijn eigen
  // teken — daar ging vorm één op stuk), in de **kleur** van de kost, en de
  // kost in de tooltip. Koos de DM geen soort, dan blijft de kale kostpil
  // staan; "alleen een Bonus Action" is een volwaardig antwoord. Gemeten over
  // de campagne: 56 acties zonder soort, 91 met precies één, 20 met meer.
  it('zet één pil neer per ding, in de kleur van de kost', () => {
    assert.ok(!/actieIcoon/.test(rv), 'de pil kiest nog één teken voor allebei');
    const pil = rv.match(/function _actiePillenHtml\(it\) \{[\s\S]*?\n\}/);
    assert.ok(pil, '_actiePillenHtml staat er niet');
    assert.ok(!/vaardig-actie-pil--wat/.test(pil[0]),
      'de soort krijgt nog een eigen pil naast de kost — dat is de dubbeling');
    // De kleur komt van de kost, ook op een pil die een soort toont.
    assert.match(pil[0], /vaardig-actie-pil--\$\{a\.kost\}/,
      'de pil draagt de kleur van zijn kost niet');
    // Eén per soort, niet één voor alle soorten samen: anders valt vorm één
    // terug en dekt één teken drie actions.
    assert.match(pil[0], /\(a\.wat \|\| \[\]\)\.length \? a\.wat : \[null\]/,
      'de pillen worden niet per soort gemaakt');
    // Zonder soort blijft de kale kost staan.
    assert.match(pil[0], /const naam\s*=\s*w \|\| o\.label/,
      'een actie zonder soort verliest zijn label');
    // En de kost moet in de tooltip, want een kleur lees je pas als je hem kent.
    assert.match(pil[0], /\$\{o\.label\}: \$\{w\}/,
      'de tooltip zegt niet bij welke kost deze soort hoort');
  });

  it('heeft voor elke kost een eigen kleur', () => {
    // De kleur ís nu het enige dat de kost nog zegt op de pil zelf, dus hij
    // moet er voor alle vier zijn. Ze stonden er al; dit legt vast dat ze
    // blijven staan.
    const css = fs.readFileSync(path.join(W, 'public/css/theme.css'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    for (const k of ['actie', 'bonus', 'reactie', 'check']) {
      assert.match(css, new RegExp(`\\.vaardig-actie-pil--${k}\\s*\\{[^}]*color:`),
        `de kost "${k}" heeft geen eigen kleur`);
    }
  });

  it('geeft elke soort action zijn eigen teken', async () => {
    const G = await import('../public/js/geeft.js');
    assert.equal(Object.keys(G.ACTIE_WAT_ICOON).length, 12, 'niet elke action heeft een teken');
    assert.equal(G.ACTIE_WAT_ICOON.Dodge, 'shield-half');
    assert.equal(G.ACTIE_WAT_ICOON.Hide, 'eye-off');
    // Nooit hetzelfde teken als een kost: dan zegt één symbool twee dingen,
    // en ze staan nu naast elkaar op dezelfde regel.
    const kosten = new Set(G.ACTIE_SOORTEN.map(o => o.icon));
    for (const [wat, ic] of Object.entries(G.ACTIE_WAT_ICOON)) {
      assert.ok(!kosten.has(ic), `${wat} leent het teken van een kost (${ic})`);
    }
  });

  // **De zes abilities hadden er geen**, en op de tegel staat de naam niet —
  // dus bij een Ability Check hing er een leeg rondje naast de dobbelsteen.
  it('geeft ook elke ability een teken', async () => {
    const G = await import('../public/js/geeft.js');
    assert.deepEqual(Object.keys(G.AB_ICOON),
      ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma']);
    // Eén ingang voor allebei de lijsten; anders raadpleegt de pil er een en
    // de editor de andere.
    assert.equal(G.watIcoon('Dodge'), 'shield-half');
    assert.equal(G.watIcoon('Wisdom'), 'eye');
    assert.equal(G.watIcoon('Onzin'), '');
    // Elke ability die de editor aanbiedt moet er een hebben, anders is het
    // rondje leeg.
    for (const ab of G.actieWatLijst('check')) {
      assert.ok(G.watIcoon(ab), `${ab} heeft geen teken`);
    }
  });

  // Een skill *is* een check met een ability ("Wisdom (Medicine)"), dus hij
  // leent dat teken. Achttien eigen tekens zouden achttien keer hetzelfde
  // zeggen — en een skill zonder teken is weer een leeg rondje.
  it('geeft een skill het teken van zijn ability', async () => {
    const G = await import('../public/js/geeft.js');
    assert.equal(G.watIcoon('Medicine'), G.watIcoon('Wisdom'));
    assert.equal(G.watIcoon('Athletics'), G.watIcoon('Strength'));
    assert.equal(Object.keys(G.SKILL_AB).length, 18);
    for (const sk of G.SKILLS) {
      assert.ok(G.SKILL_AB[sk], `${sk} hoort bij geen enkele ability`);
      assert.ok(G.watIcoon(sk), `${sk} heeft geen teken`);
    }
  });

  it('komt met skill en al door de server heen', () => {
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    assert.match(api, /const _actieWatAb = \(\) => \['Strength'[\s\S]{0,160}\.\.\._ALLE_SKILLS\]/,
      'de server laat een skill niet door bij een Ability Check');
    // **Een functie en geen const**: `_ALLE_SKILLS` staat verderop in het
    // bestand, dus een spread op moduleniveau liet de server niet meer
    // opstarten ("Cannot access before initialization").
    assert.ok(!/const _ACTIE_WAT_AB = \[[\s\S]{0,160}\.\.\._ALLE_SKILLS/.test(api),
      'de lijst wordt bij het inlezen al uitgerold');
  });

  it('laat een ability niet het teken van een kost of een action lenen', async () => {
    const G = await import('../public/js/geeft.js');
    // Ze staan op dezelfde regel naast elkaar, dus daar mag niets dubbel zijn.
    const bezet = new Set([...G.ACTIE_SOORTEN.map(o => o.icon), ...Object.values(G.ACTIE_WAT_ICOON)]);
    for (const [ab, ic] of Object.entries(G.AB_ICOON)) {
      assert.ok(!bezet.has(ic), `${ab} leent het teken ${ic}`);
    }
    // En onderling ook niet.
    assert.equal(new Set(Object.values(G.AB_ICOON)).size, 6, 'twee abilities delen een teken');
  });

  it('gebruikt alleen tekens die de sprite heeft', async () => {
    const G = await import('../public/js/geeft.js');
    const sprite = fs.readFileSync(path.join(W, 'public/img/icons.svg'), 'utf8');
    const alle = [...Object.values(G.ACTIE_WAT_ICOON), ...Object.values(G.AB_ICOON),
                  ...G.ACTIE_SOORTEN.map(o => o.icon)];
    for (const ic of alle) {
      assert.ok(sprite.includes(`id="icon-${ic}"`), `${ic} bestaat niet in de sprite`);
    }
  });

  // **Een Ability Check is geen kost zoals de drie andere**, en toch hoort hij
  // in dezelfde adem: wat moet ik doen om dit te gebruiken? Hij wordt daarom
  // wél aangeboden maar **nooit uit de tekst gelezen** — van de 58 teksten die
  // "ability check" noemen gaan de meeste over een voordeel dat je erop krijgt.
  it('kent Ability Check, maar leest hem niet uit de tekst', async () => {
    const G = await import('../public/js/geeft.js');
    assert.ok(G.ACTIE_SOORTEN.some(o => o.v === 'check' && o.label === 'Ability Check'));
    for (const t of ['You make a Strength check.', 'You have Advantage on Strength checks.']) {
      assert.ok(!G.actiesUitTekst(t).includes('check'), `"${t}" levert toch een pil`);
    }
    // Maar zodra de DM hem zet, telt hij gewoon mee.
    assert.deepEqual(G.actiesVan({ acties: [{ kost: 'check', wat: ['Strength'] }] }),
      [{ kost: 'check', wat: ['Strength'] }]);
    assert.equal(G.actieTitel({ kost: 'check', wat: ['Strength'] }), 'Ability Check — Strength');
  });

  it('vraagt per kost de juiste lijst', async () => {
    const G = await import('../public/js/geeft.js');
    // **Een check is vaker een skill dan een kale ability**: geteld over de
    // progressie schrijven 75 teksten "Wisdom (Insight) check" en 21 een kale
    // "Strength check". De zes staan vooraan, de achttien erachter.
    const check = G.actieWatLijst('check');
    assert.deepEqual(check.slice(0, 6),
      ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma']);
    assert.equal(check.length, 24, 'de skills ontbreken, of staan er dubbel in');
    for (const sk of ['Medicine', 'History', 'Insight', 'Sleight of Hand']) {
      assert.ok(check.includes(sk), `${sk} valt niet te kiezen`);
    }
    assert.equal(G.actieWatLijst('actie').length, 12);
    assert.equal(G.actieWatLijst('bonus').length, 12);
    // Een Reaction is geen van de twaalf actions; een lijst daar zou onzin
    // aanbieden.
    assert.deepEqual(G.actieWatLijst('reactie'), []);
  });

  it('heeft opmaak voor elke soort', () => {
    const css = fs.readFileSync(path.join(W, 'public/css/theme.css'), 'utf8');
    for (const v of ['bonus', 'reactie', 'actie']) {
      assert.ok(css.includes(`.vaardig-actie-pil--${v}`), `${v} heeft geen eigen tint`);
    }
  });
});
