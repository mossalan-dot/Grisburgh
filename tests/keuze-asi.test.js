// **Ability Score Improvement, en de drie dingen die eromheen in de weg zaten.**
//
// ASI zegt: *"Increase one ability score of your choice by 2, or increase two
// ability scores of your choice by 1. This feat can't increase an ability score
// above 20."* Dat is een keuze met **twee vormen** en een **grens**.
//
// De twee vormen kan het formulier al: een keuze van de soort `variant`. Die
// vorm droeg eerst een **korte notatie** die je met de hand intikte ("1 ability
// +2"), en op 2 dec 2026 is dat vervangen: elke vorm draagt nu dezelfde
// Option-regel als een gewone keuze. Zo gemeld ook — *"als ik dat heb
// aangevinkt wil ik eigenlijk de standaard lijst van options krijgen"* — en
// het is dezelfde afspraak als overal: vindbaar, niet vrij in te vullen.
// Een afkorting die je uit je hoofd moet kennen is het tegendeel daarvan, en
// bij ASI valt er bovendien een maximum op te geven dat er niet in paste.
//
// De grens was er niet. Hij staat nu niet als invulveld in het formulier maar
// als afleiding: 20, en 30 bij een Epic Boon. Dat is wat er in hun eigen tekst
// staat, dus een vakje dat bij alle 247 feats hetzelfde getal bevat is er een
// te veel.
const { describe, it, before } = require("node:test");
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const W = path.join(__dirname, '..');
const RV = () => fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');

// ── De twee vormen ─────────────────────────────────────────────────────────
describe('De vormen van een keuze', () => {
  const helpers = (() => {
    const s = RV();
    const van = s.indexOf('const _KEUZE_GEEFT = [');
    const tot = s.indexOf('let _edit = null;');
    assert.ok(van > 0 && tot > van, 'het keuzeblok staat niet meer waar het stond');
    // De renderfuncties eruit: die vragen om een DOM. De passend-tabel staat
    // los en is wat hier telt.
    const blok = s.slice(van, tot).replace(/function _keuzeRijHtml[\s\S]*?\n}\n/m, '');
    const zand = { _KEUZE_SOORTEN: [{ v: 'ability' }, { v: 'skill' }, { v: 'variant' }, { v: 'language' }] };
    vm.runInNewContext(blok
      + '\nthis.passend = _keuzePassend; this.opties = _keuzeOpties;'
      + '\nthis.GEEFT = _KEUZE_GEEFT; this.opruimen = _keuzeOpruimen;'
      + '\nthis.stand = _keuzeUitStand; this.UIT = _KEUZE_UIT;', zand);
    return zand;
  })();

  // **De korte notatie is weg.** `_variantUit` las "1 ability +2" en
  // `_variantKort` schreef het terug; die twee zijn vervangen door een echte
  // Option-regel per vorm, dus de drie toetsen die hun heen-en-weer bewaakten
  // zijn hier vervangen in plaats van aangepast — ze bewaakten een vorm die we
  // niet meer willen.
  it('heeft geen handgetikte afkorting meer', () => {
    const s = RV();
    assert.ok(!/_variantUit|_variantKort/.test(s),
      'de afkorting staat er nog — dan zijn er twee manieren om een vorm te vullen');
    assert.ok(!/Wat die vorm laat kiezen/.test(s), 'het oude tekstveld staat er nog');
  });

  it('geeft elke vorm dezelfde Option-regel', () => {
    const s = RV();
    // **Maar alleen als die vorm er een heeft.** Hij stond er altijd en leeg,
    // en sinds een vorm ook een benefit kan dragen leest zo'n lege rij als een
    // keuze die er niet is: bij een vorm die enkel een Swim Speed geeft stond
    // er "Vrije keuze, 1" bovenaan. Nu zet je hem er met een knop bij, net als
    // een Benefit.
    assert.match(s, /\(v\.keuze \|\| \[\]\)\[0\]\?\.soort \?[\s\S]{0,200}?_keuzeRijHtml\(v\.keuze\[0\], i, \{ j \}\)/,
      'een vorm tekent geen volwaardige keuze');
    assert.match(s, /variantKeuzeErbij\(/, 'er is geen knop om er een bij te zetten');
    // **En er weer af.** De knop *+ Option* verdwijnt zodra er een keuze
    // staat, en de rij die er dan komt wordt met `sub` getekend — daar zit
    // geen kruisje op (op een gewone Option zit dat op de rij zelf). Je kon
    // hem dus aanmaken en nooit meer kwijt; zo werd het gemeld.
    assert.match(s, /variantKeuzeWeg\(i, j\) \{/, 'de vervolgkeuze van een vorm kan er niet meer af');
    assert.match(s, /window\.vaardigheden\.variantKeuzeWeg\(\$\{i\},\$\{j\}\)/,
      'er staat geen knop bij om hem weg te halen');
    assert.match(s, /function _keuzeRijHtml\(k, i, sub = null\)/,
      'de rij kan niet genest worden');
    // Eén niveau diep: een vorm binnen een vorm is geen formulier meer maar
    // een doolhof, en in de boeken komt het niet voor.
    assert.match(s, /_KEUZE_SOORTEN\.filter\(o => o\.v !== 'variant'\)/,
      'binnen een vorm kun je weer een vorm kiezen');
    // En een vorm die niets laat kiezen bestaat (Half-Elf heeft er zo een).
    assert.match(s, /label: '— laat niets kiezen'/);
  });

  // **De vorm werd ook als lósse Option gelezen.** `_editorLees` pakt elke
  // `.vd-keuze-rij` in het venster, en sinds een vorm dezelfde rij draagt was
  // dat er één te veel per onderdeel: één vorm met twee onderdelen gaf drie
  // keuzes, de teller liep op ("7 benefits"), er verschenen Skill-rijen uit
  // het niets, en een rij weghalen trof de verkeerde. Zo gemeld.
  it('leest een vorm niet óók als losse keuze', () => {
    const s = RV();
    assert.match(s, /class="vd-keuze-rij\$\{sub \? ' vd-keuze-rij--sub' : ''\}"/,
      'een geneste rij is niet van een gewone te onderscheiden');
    // Elke zoekopdracht naar die rij moet de geneste overslaan — ook een
    // tweede die er later bij komt.
    // Let op: `[^)]*` kapt hier af op de haak ván `:not(…)`. De selector is
    // altijd één string, dus lees die.
    const zoek = [...s.matchAll(/querySelectorAll\(\s*'([^']*vd-keuze-rij[^']*)'/g)].map(m => m[1]);
    assert.ok(zoek.length >= 1, 'er wordt nergens naar de rijen gezocht');
    for (const q of zoek) {
      assert.match(q, /:not\(\.vd-keuze-rij--sub\)/,
        `deze zoekopdracht pakt ook de rijen binnen een vorm: ${q}`);
    }
  });

  // **"Als ik de eisen verander nadat ik 'wat geeft het' heb ingevuld,
  // verdwijnen er dingen."** De twee tabbladen stonden niet samen in de DOM,
  // dus op *Wat is vereist?* vond de lezer nooit keuzerijen. Dat las hij als
  // "de DM heeft ze allemaal weggehaald", en dus wiste elke bewerking aan een
  // eis stilletjes de Options.
  //
  // **Sinds 20 dec 2026 is die tak helemaal weg**, en dat is de sterkere
  // garantie: de Options staan niet meer in de editor (ASI en Epic Boon
  // blijven achter de schermen gekoppeld), dus er worden nóóit keuzerijen
  // getekend. Een lezer die uit hun afwezigheid iets afleidt zou nu bij élke
  // bewerking alles wissen.
  it('kan de keuzes helemaal niet meer wissen', () => {
    const s = RV();
    const i = s.indexOf('function _editorLees');
    assert.ok(i > 0, '_editorLees staat er niet meer');
    const blok = s.slice(i, s.indexOf('\nfunction _editorHerteken', i));
    assert.ok(!/_edit\.keuze = \[\];/.test(blok),
      'er is weer een tak die de Options leegt — die wist nu bij elke bewerking alles');
    // En er wordt ook niet meer naar het verdwenen paneel gekeken.
    assert.ok(!/vd-geeft-blok/.test(s), 'het Options-paneel staat er weer');
    assert.ok(!/function _geeftEditorHtml/.test(s), 'de Options-editor staat er weer');
  });

  it('houdt de Options wél in de data en in de payload', () => {
    const s = RV();
    // Achter de schermen gekoppeld: ze gaan mee bij het opslaan, anders was
    // "niet bewerken" alsnog "weggooien".
    assert.match(s, /keuze: \(\(\) => \{ const l = _keuzeLijst\(\);/,
      'de Options gaan niet mee in de payload');
  });

  it('leest een vorm met dezelfde lezer als een gewone rij', () => {
    const s = RV();
    assert.match(s, /function _keuzeUitDom\(rij, i, was = \{\}, j = null\)/,
      'er is geen gedeelde lezer — twee lezers lopen uiteen');
    assert.match(s, /const sub = heeftRij \? _keuzeUitDom\(rij, i, \(oud\.keuze \|\| \[\]\)\[0\] \|\| \{\}, vj\) : \{ soort: '' \};/,
      'een vorm wordt niet met die lezer gelezen');
    // Staat er geen keuzerij in beeld, dan mag er ook niets uit komen: zonder
    // die controle kreeg een vorm die alleen iets geeft elke opslagbeurt een
    // lege keuze terug.
    assert.match(s, /const heeftRij = !!rij\.querySelector/, 'een lege keuzerij wordt alsnog gelezen');
  });

  it('beschrijft een naamloze vorm zelf, en gooit hem niet weg', () => {
    const s = RV();
    assert.match(s, /function _variantNaamHint\(v\)/, 'er is geen beschrijving');
    // Als placeholder, niet als waarde: anders staat hij vast zodra je de
    // keuze erna bijstelt.
    assert.match(s, /placeholder="\$\{esc\(_variantNaamHint\(v\)\)\}"/,
      'de beschrijving wordt als waarde opgeslagen');
    // Sinds 13 dec 2026 kan een vorm ook een **benefit** dragen in plaats van
    // een vervolgkeuze (Drow Magic geeft drie vaste spreuken), en dan telt hij
    // net zo goed mee zonder naam.
    assert.match(s, /if \(!naam && !sub\.soort && !geeftV\.length\) return null;/,
      'een vorm zonder naam valt weg, ook als hij wél iets laat kiezen of geeft');
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    assert.match(api, /if \(!naam && !sub\.length && !geeftV\.length\) return null;/,
      'de server gooit een naamloze vorm weg');
  });

  // ── De dropdown die "—" aanbood ──────────────────────────────────────────
  it('biedt bij een ability geen "niets" aan', () => {
    const past = helpers.passend('ability');
    const opties = helpers.opties(helpers.GEEFT, past.geeft, past.moet).map(o => o.v);
    assert.deepEqual(opties, ['+1', '+2'],
      'er staat een leeg streepje bij een score die altijd ergens mee omhoog gaat');
  });

  it('houdt "niets" wél waar het een antwoord is', () => {
    const past = helpers.passend('skill');
    const opties = helpers.opties(helpers.GEEFT, past.geeft, past.moet).map(o => o.v);
    assert.deepEqual(opties, ['', 'proficiency', 'expertise'],
      'een skill mag je ook gewoon kiezen zonder dat er iets bij komt');
  });

  // **Waar bewerk je die eigen lijst?** Nergens, want het invoerveld verscheen
  // pas als er al namen in stonden — en typen kon alleen in dat veld. Je koos
  // *Een eigen lijst*, het formulier hertekende, en de keuzelijst sprong terug
  // naar *Alles van die soort*.
  it('onthoudt "een eigen lijst" ook als hij nog leeg is', () => {
    assert.equal(helpers.stand({ soort: 'skill', uit: [] }), 'lijst',
      'een lege lijst telt niet als lijst — dan verschijnt het invoerveld nooit');
    assert.equal(helpers.stand({ soort: 'skill', uit: ['Stealth', 'Arcana'] }), 'lijst');
    assert.equal(helpers.stand({ soort: 'skill' }), '', 'zonder uit is het alles van die soort');
    assert.equal(helpers.stand({ soort: 'skill', uit: 'class' }), 'class');
  });

  it('houdt de lege lijst door de opruiming heen', () => {
    const lijst = [{ soort: 'skill', uit: [] }];
    helpers.opruimen(lijst);
    assert.ok(Array.isArray(lijst[0].uit), 'de opruiming gooit de lege lijst weg');
  });

  it('laat de opruiming een waarde staan die nog past', () => {
    const lijst = [{ soort: 'ability', geeft: '+2' }, { soort: 'skill', geeft: 'expertise' }];
    helpers.opruimen(lijst);
    assert.equal(lijst[0].geeft, '+2');
    assert.equal(lijst[1].geeft, 'expertise');
  });
});

// ── De grens ───────────────────────────────────────────────────────────────
describe('Een ability score gaat niet boven de 20', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });

  const asi = [{ soort: 'ability', ab: 'str', bedrag: 2 }];

  it('stelt gewoon voor wat erbij kan', () => {
    const { voorstel } = G.voorstelVoorBlad(asi, { str: 14 }, 'ASI');
    assert.equal(voorstel.length, 1);
    assert.deepEqual([voorstel[0].van, voorstel[0].naar], [14, 16]);
    assert.ok(!voorstel[0].noot, 'er staat een noot terwijl er niets knelt');
  });

  it('kapt af op 20 en zegt waarom', () => {
    const { voorstel } = G.voorstelVoorBlad(asi, { str: 19 }, 'ASI');
    assert.deepEqual([voorstel[0].van, voorstel[0].naar], [19, 20],
      'de score gaat boven de 20 — dat kan deze feat niet');
    assert.match(voorstel[0].noot, /niet hoger dan 20/);
  });

  it('zegt het bij je kenmerken als je er al bent', () => {
    const { voorstel, bijKenmerk } = G.voorstelVoorBlad(asi, { str: 20 }, 'ASI');
    assert.equal(voorstel.length, 0, 'hij stelt een verandering voor die niets verandert');
    assert.match(bijKenmerk.join(' '), /al op 20/);
  });

  it('laat een Epic Boon tot 30 gaan', () => {
    const boon = [{ soort: 'ability', ab: 'str', bedrag: 1 }];
    const { voorstel } = G.voorstelVoorBlad(boon, { str: 20 }, 'Boon', { abMax: 30 });
    assert.deepEqual([voorstel[0].van, voorstel[0].naar], [20, 21],
      'een Epic Boon wordt op 20 gekapt — die gaat tot 30');
    const bij20 = G.voorstelVoorBlad(boon, { str: 30 }, 'Boon', { abMax: 30 });
    assert.equal(bij20.voorstel.length, 0);
    assert.match(bij20.bijKenmerk.join(' '), /al op 30/);
  });

  it('raakt de andere soorten niet aan', () => {
    const { voorstel } = G.voorstelVoorBlad(
      [{ soort: 'snelheid', bedrag: 10 }], { speed: '30 ft' }, 'X');
    assert.equal(voorstel[0].naar, '40 ft', 'de grens van een ability raakt de snelheid');
  });
});

// ── De bedrading ───────────────────────────────────────────────────────────
describe('Waar de grens vandaan komt', () => {
  // Eerst had dit géén veld: de grens staat in de tekst van elke ASI en elke
  // Epic Boon, dus een vakje met bij 247 feats hetzelfde getal leek er een te
  // veel. Omgekeerd op verzoek, en terecht — een afleiding die je niet kunt
  // bijstellen is onbruikbaar zodra hij ernaast zit. Huisregel: voorrekenen
  // met een voorgevuld veld dat je mag overtypen.
  // **De grens hoort bij de regel, niet bij de feat.** Hij stond eerst als veld
  // op de feat; maar het staat in de zin zelf ("increase … to a maximum of
  // 20") en een feat kan meer dan één ability-regel hebben. De standaard blijft
  // een afleiding uit de soort: 20, en 30 bij een Epic Boon.
  it('zet de grens op de regel die de score verhoogt', () => {
    assert.match(RV(), /ability:\s+\{ velden: \['ab', 'bedrag', 'max'\] \}/,
      'de ability-regel heeft geen grensveld');
    assert.ok(!/id="vd-abmax"/.test(RV()), 'het oude veld op de feat staat er nog');
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    assert.match(api, /if \(max !== null && max > 0\) uit\.max = Math\.min\(99, max\);/,
      'de server bewaart de grens van een regel niet');
    assert.match(api, /delete regel\.abMax;/,
      'de oude grens op de feat wordt niet opgeruimd');
  });

  it('houdt de soort feat als standaard', () => {
    const rp = fs.readFileSync(path.join(W, 'public/js/render-progressie.js'), 'utf8');
    assert.match(rp, /const _abMax = \(isEpic\) => \(isEpic \? 30 : 20\);/,
      'de afleiding uit de soort feat is weg');
    // **Drie sinds 8 dec 2026**: het feat-voorbeeld, de level-up, en nieuw de
    // kaart van een class- of species-feature — die toonde zijn benefits
    // nergens. Deze telling is precies waarvoor hij er staat: een vierde plek
    // die het vergeet, valt hier om.
    assert.equal((rp.match(/abMax: _abMax\(/g) || []).length, 3,
      'niet elke plek die een voorstel maakt geeft de standaard mee');
    assert.match(RV(), /abMax: it\.soort === 'boon' \? 30 : 20/,
      'het Heldenboek geeft de standaard niet mee');
  });

  // Twee standen, want "wat de tekst zegt" is geen antwoord op de vraag of
  // deze feat herhaalbaar is — hoogstens hoe de app het raadt.
  it('vraagt herhaalbaar als ja of nee, zonder derde stand', () => {
    assert.match(RV(), /id="vd-herhaalbaar"/, 'er is geen veld voor herhaalbaar');
    assert.ok(!/Volgt de tekst/.test(RV()), 'de derde stand staat er nog');
    const opties = [...RV().matchAll(/<option value="(ja|nee)"/g)].map(m => m[1]);
    assert.deepEqual(opties, ['nee', 'ja'], 'de twee standen kloppen niet');
    assert.match(RV(), /_edit\.herhaalbaar = v\('vd-herhaalbaar'\) === 'ja';/,
      'de keuze wordt niet als expliciete waarde bewaard');
    // De afleiding uit de tekst blijft bestaan: hij vult de stand voor.
    assert.match(RV(), /isHerhaalbaar\(e\)/, 'de stand wordt niet voorgevuld uit de tekst');
  });

  it('toont het labelveld alleen waar er iets te onderscheiden valt', () => {
    const s = RV();
    // `!sub &&` erbij sinds een vorm zelf een rij is: binnen een vorm is de
    // naam van die vorm het label, en een tweede labelveld zou verwarren.
    //
    // En **bij een vrije keuze staat hij altijd**: daar is verder niets —
    // geen soort, geen lijst, geen opbrengst — dus zonder label is de regel
    // een leeg vakje met een aantal ervoor. Zo gemeld op 2 dec 2026.
    assert.match(s, /\$\{\(!sub && \(_keuzeLijst\(\)\.length > 1 \|\| k\.label \|\| k\.soort === 'vrij'\)\) \? `/,
      'het labelveld staat er altijd, ook bij één keuze — of juist niet bij een vrije keuze');
    // Een vrije keuze heeft geen enkel ander veld; dát is de reden.
    assert.match(s, /vrij:\s+\{ geeft: \[\],\s+uit: \[\] \}/,
      'een vrije keuze heeft nu wél andere velden — dan vervalt die uitzondering');
    assert.ok(!/alleen nodig als deze feature meer dan één keuze heeft/.test(s),
      'de oude tekst die zichzelf moest uitleggen staat er nog');
  });
});

// ── De twee vormen die in de eerste tien kaartjes nergens pasten ───────────
// Geteld over de hele progressie (1962 teksten): **200 regels houden iets bij**
// en **24 feats** vragen met welke ability je een gekregen spreuk cast. Dat
// waren de twee dingen die bij het nalopen van de eerste tien feats geen veld
// hadden.
describe('Een teller zegt hoeveel én wanneer hij terugkomt', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });

  it('laat het aantal een formule zijn', () => {
    // 21 feats zeggen "a number of times equal to your Proficiency Bonus". Een
    // vast getal zou fout zijn: dat groeit met je level.
    assert.equal(G.deelTekst({ soort: 'bron', naam: 'Cunning Diversion', formule: 'pb', terug: 'lang' }),
                 'Cunning Diversion (je Proficiency Bonus keer, terug na een Long Rest)');
  });

  it('kent de vier momenten die in de teksten voorkomen', () => {
    const zin = (terug) => G.deelTekst({ soort: 'bron', naam: 'X', bedrag: '1', terug });
    // Het aantal staat er nu altijd bij, ook zonder moment.
    // Long Rest en Short Rest zijn PHB-termen en blijven Engels.
    assert.match(zin('lang'), /Long Rest/);
    assert.match(zin('kort'), /Short or Long Rest/);
    assert.ok(!/lange rust/i.test(zin('lang')), 'de PHB-term is vertaald');
    assert.match(zin('turn'), /elke turn/);
    assert.match(zin('dag'), /per dag/);
    assert.equal(zin(''), 'X (1×)', 'een teller zonder moment krijgt er toch een');
  });

  it('houdt de kop neutraal, want niet elke teller hangt aan een rust', () => {
    assert.equal(G.GEEFT_SOORTEN.find(s => s.v === 'bron').label, 'Uses');
  });

  // Eerst was dit een vrij tekstveld waar je "PB" in kon tikken. Een
  // keuzelijst is beter: 85 teksten zeggen "your <Ability> modifier" en 77
  // "your Proficiency Bonus", en vrij typen levert net zo makkelijk een getal
  // op dat bij het volgende level niet meer klopt.
  it('laat het aantal kiezen in plaats van intikken', () => {
    const s = fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');
    // `min` erbij op 7 dec 2026: "minimum of once" stond in 48 van de 50
    // teksten en nergens in het formulier.
    // `opties` erbij op 9 dec 2026: niet elk "uses" is een aantal. *Armor
    // Model* geeft je één gekozen stand, en dan hoort er een tekstveld te
    // staan in plaats van een cijfervakje — zie `tests/uses-keuze.test.js`.
    assert.match(s, /bron:\s+\{ velden: \['naam', 'formule', 'opties', 'bedrag', 'min', 'terug'\]/,
      'de teller heeft geen formuleveld');
    assert.ok(!/vrijBedrag/.test(s), 'het vrije tekstveld staat er nog');
    assert.match(s, /if \(f === 'formule'\)/, 'de formule krijgt geen keuzelijst');
    // Het cijfervakje verschijnt alleen bij *een vast aantal*: een getal naast
    // "je Proficiency Bonus" zou niet weten wat het betekent.
    assert.match(s, /return d\.formule \? '' : inp\(f, 'bv\. 2'/,
      'het cijfervakje staat er ook bij een formule');
    // En bij *een ability modifier* vraagt hij wélke.
    assert.match(s, /d\.formule === 'mod' \? kies\('ab', Object\.entries\(AB_NAAM\)\)/,
      'bij een modifier wordt niet gevraagd welke ability');
  });
});

// **Deze toets is op 2 dec 2026 herschreven, en het hoort erbij waarom.**
// De casting ability stond eerst als een eigen soort Option (`castability`).
// Dat werkte, maar het las verkeerd: in de keuzelijst kwam hij als een losse
// regel te staan, zonder enig verband met de spreuk waar hij over gaat — en de
// melding was dan ook *"er staat nu wel een losse optie Casting Ability bij
// Options"*. Hij is een **veld op de spreukregel** geworden. De oude
// beweringen zijn dus niet zomaar aangepast: ze toetsten iets wat we niet meer
// willen.
describe('Met welke ability je de spreuk cast', () => {
  it('staat op de spreukregel zelf en niet als losse soort', () => {
    const s = fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');
    assert.ok(!/castability/.test(s),
      'de losse soort staat er nog — dan stelt de editor de vraag twee keer');
    assert.match(s, /\$\{sel\('cast', _CAST_OPTIES, k\.cast\)\}/,
      'de spreukregel vraagt er niet naar');
    // De keuze die 39 van de 69 regels letterlijk maken, plus de zes vaste.
    const m = s.match(/const _CAST_OPTIES = \[([\s\S]*?)\];/);
    assert.ok(m, 'de lijst staat er niet');
    assert.match(m[1], /v: 'keuze'/, 'Int/Wis/Cha-naar-keuze ontbreekt');
    assert.match(m[1], /Object\.entries\(AB_NAAM\)/,
      'de zes abilities worden niet uit de bestaande lijst gehaald');
  });

  it('komt door de server heen', () => {
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    assert.match(api, /const _CAST_WAARDEN = \['keuze', 'str', 'dex', 'con', 'int', 'wis', 'cha'\];/,
      'de whitelist staat er niet');
    assert.match(api, /if \(_CAST_WAARDEN\.includes\(cast\)\) spell\.cast = cast;/,
      'de server gooit het veld stil weg — dan is het na één keer opslaan verdwenen');
  });

  it('laat één spreuk uit meerdere lijsten komen', () => {
    const s = fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');
    // Arcane Undertaker: "one Cleric or Wizard cantrip". Eén select kon dat niet.
    assert.match(s, /function _spellLijstUit\(k\) \{/, 'de lezer staat er niet');
    assert.match(s, /spellLijstErbij\(i, naam, j = null\)/, 'er valt geen lijst bij te zetten');
    assert.match(s, /spellLijstEraf\(i, naam, j = null\)/, 'er valt geen lijst af te halen');
    // En het veld mag niet uit het formulier gelezen worden: de chips zijn de
    // stand, dus dat zou ze juist wissen.
    // Alleen de velden die écht een veld zijn. De lijsten én de scholen zijn
    // chips en leven in de stand; uit het formulier lezen zou ze juist wissen.
    assert.match(s, /for \(const f of \['spellNiveau', 'cast'\]\)/,
      'spellLijst of spellSchool wordt uit het formulier gelezen en daarmee gewist');
    assert.match(s, /const scholen = _spellSchoolUit\(was\);/,
      'de scholen komen niet uit de stand van vóór de hertekening');
    assert.match(s, /const lijsten = _spellLijstUit\(was\);/,
      'de chips komen niet uit de stand van vóór de hertekening');
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    assert.match(api, /Array\.isArray\(rauw\.spellLijst\) \? rauw\.spellLijst : \[rauw\.spellLijst\]/,
      'de server houdt er één van — en leest een oude string niet meer');
  });

  it('laat een teller ook door de server', () => {
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    // `kort-een` erbij sinds 7 dec 2026 — zie TERUG_OPTIES in geeft.js. Deze
    // toets legt de lijst letterlijk vast, dus hij hoort mee te verschuiven;
    // dat is ook precies waarvoor hij er staat.
    assert.match(api, /const _GEEFT_TERUG = \['lang', 'kort', 'kort-een', 'turn', 'dag', 'level'\];/);
    assert.match(api, /if \(_GEEFT_TERUG\.includes\(terug\) && terug\) uit\.terug = terug;/,
      'het moment wordt niet bewaard, of zonder whitelist doorgelaten');
  });
});

// ── Twee dingen die bij het nalopen van de kaartjes bovenkwamen ───────────
describe('Het formulier hertekent zonder iets kwijt te raken', () => {
  const s = () => fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');

  // Het paneel klapte dicht zodra je op een tabje drukte — maar alleen bij een
  // feat waar nog níéts in stond: `open` werd afgeleid uit de telling, en die
  // is dan leeg. Bij een gevulde feat hield de telling hem open, dus het leek
  // willekeurig.
  it('onthoudt of de uitklap openstond, in plaats van het te raden', () => {
    assert.match(s(), /let _featTabsOpen = null;/, 'de stand wordt nergens bewaard');
    assert.match(s(), /_featTabsOpen === null \? !!telling : _featTabsOpen/,
      'de uitklap leidt zijn stand nog af uit de telling');
    assert.match(s(), /ontoggle="window\.vaardigheden\.featTabsToggle\(this\.open\)"/,
      'open- en dichtklappen wordt niet onthouden');
    assert.match(s(), /featTabsToggle\(open\) \{ _featTabsOpen = !!open; \}/);
  });

  it('houdt het paneel open als je een tabje indrukt', () => {
    const m = s().match(/featTab\(id\) \{[\s\S]*?\n  \},/);
    assert.ok(m, 'featTab staat er niet meer');
    assert.match(m[0], /_featTabsOpen = true;/,
      'een tabje indrukken laat het paneel dichtklappen');
  });

  // Je koos bij Proficiency *Wapen* en kreeg Medicine en Animal Handling
  // aangeboden: de datalist bleef van de vorige stand.
  it('hertekent zodra de soort proficiency verandert', () => {
    const m = s().match(/geeftVeld\(i, sleutel, waarde\) \{[\s\S]*?\n  \},/);
    assert.ok(m, 'geeftVeld staat er niet meer');
    assert.match(m[0], /if \(_HERTEKEN_BIJ\.includes\(sleutel\)\) _editorHerteken\(\);/,
      'het zoeklijstje blijft van de vorige soort hangen');
    // Drie velden veranderen de vórm van de rij: `wat` (welk zoeklijstje),
    // `formule` (of er een cijfervakje en een ability bij komen) en sinds
    // 12 dec 2026 `heelt` — dat vinkje laat het schadeveld van een worp
    // verdwijnen, want genezing heeft geen schadesoort. Een vinkje kost je
    // geen focus, dus hertekenen mag daar.
    // `plus` erbij op 13 dec 2026: bij *een ability modifier* komt de vraag
    // wélke erbij, en die moet dus verschijnen zodra je hem kiest.
    assert.match(s(), /const _HERTEKEN_BIJ = \['wat', 'formule', 'heelt', 'plus'\];/,
      'de formule hertekent niet — dan blijft het cijfervakje staan');
    // En alléén daar: hertekenen bij elke toetsaanslag kost je de focus midden
    // in het typen. Eén aanroep in deze handler, en hij hangt aan de lijst.
    assert.equal((m[0].match(/_editorHerteken\(\)/g) || []).length, 1,
      'er wordt op meer dan één plek hertekend in deze handler');
    assert.ok(!/^\s*_editorHerteken\(\);/m.test(m[0]),
      'er wordt onvoorwaardelijk hertekend — dan verlies je de focus bij elk veld');
  });
});

describe('Herhaalbaar: afgeleid, tenzij', () => {
  let E;
  before(async () => { E = await import('../public/js/eisen.js'); });

  it('leest het uit de tekst', () => {
    assert.equal(E.isHerhaalbaar({ desc: '_Repeatable._ You can take this feat more than once.' }), true);
    assert.equal(E.isHerhaalbaar({ desc: 'Gewoon een feat.' }), false);
  });

  it('laat de keuze van de DM winnen, in beide richtingen', () => {
    const tekst = '_Repeatable._ You can take this feat more than once.';
    assert.equal(E.isHerhaalbaar({ desc: tekst, herhaalbaar: false }), false,
      'de tekst zegt repeatable en de DM zei van niet — dan wint de DM');
    assert.equal(E.isHerhaalbaar({ desc: 'Gewoon een feat.', herhaalbaar: true }), true);
  });

  it('houdt de tekst apart opvraagbaar, voor wat het formulier toont', () => {
    const f = { desc: '_Repeatable._ You can take this feat more than once.', herhaalbaar: false };
    assert.equal(E.herhaalbaarUitTekst(f), true, 'het formulier kan niet laten zien wat de tekst zegt');
    assert.equal(E.isHerhaalbaar(f), false);
  });
});

describe('De grens per regel', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });

  it('laat de regel winnen van de standaard', () => {
    const { voorstel } = G.voorstelVoorBlad(
      [{ soort: 'ability', ab: 'str', bedrag: 2, max: 30 }], { str: 19 }, 'Boon', { abMax: 20 });
    assert.deepEqual([voorstel[0].van, voorstel[0].naar], [19, 21],
      'de regel zegt 30, maar hij kapt alsnog op de standaard af');
    assert.ok(!voorstel[0].noot, 'er staat een noot terwijl er niets knelt');
  });

  it('valt terug op de standaard als de regel niets zegt', () => {
    const { voorstel } = G.voorstelVoorBlad(
      [{ soort: 'ability', ab: 'str', bedrag: 2 }], { str: 19 }, 'ASI', { abMax: 20 });
    assert.deepEqual([voorstel[0].van, voorstel[0].naar], [19, 20]);
    assert.match(voorstel[0].noot, /niet hoger dan 20/);
  });

  it('noemt de grens van de regel ook in de noot', () => {
    // Een regel mag ook een lágere grens hebben dan de standaard; dan hoort de
    // noot dát getal te noemen en niet de 20.
    const { voorstel } = G.voorstelVoorBlad(
      [{ soort: 'ability', ab: 'str', bedrag: 2, max: 18 }], { str: 17 }, 'X', { abMax: 20 });
    assert.equal(voorstel[0].naar, 18, 'de lagere grens van de regel telt niet');
    assert.match(voorstel[0].noot, /niet hoger dan 18/,
      'de noot noemt de standaard in plaats van de grens van deze regel');
  });

  it('noemt de grens van de regel in de melding', () => {
    const { bijKenmerk } = G.voorstelVoorBlad(
      [{ soort: 'ability', ab: 'str', bedrag: 1, max: 22 }], { str: 22 }, 'X', { abMax: 20 });
    assert.match(bijKenmerk.join(' '), /al op 22/,
      'de melding noemt de standaard in plaats van de grens van deze regel');
  });

  it('negeert een onzinnige grens op de regel', () => {
    const { voorstel } = G.voorstelVoorBlad(
      [{ soort: 'ability', ab: 'str', bedrag: 2, max: 0 }], { str: 19 }, 'X', { abMax: 20 });
    assert.equal(voorstel[0].naar, 20, 'een grens van nul wordt serieus genomen');
  });
});
