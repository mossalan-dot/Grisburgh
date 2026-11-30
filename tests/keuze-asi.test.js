// **Ability Score Improvement, en de drie dingen die eromheen in de weg zaten.**
//
// ASI zegt: *"Increase one ability score of your choice by 2, or increase two
// ability scores of your choice by 1. This feat can't increase an ability score
// above 20."* Dat is een keuze met **twee vormen** en een **grens**.
//
// De twee vormen kan het formulier al: een keuze van de soort `variant` met per
// vorm een korte notatie ("1 ability +2", "2 ability +1"). Die notatie wordt
// hier heen en terug getoetst, want hij is met de hand te typen en een stille
// leesfout zou de tweede vorm laten verdwijnen.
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
    // De renderfuncties eruit: die vragen om een DOM. De notatie en de
    // passend-tabel staan los en zijn wat hier telt.
    const blok = s.slice(van, tot).replace(/function _keuzeRijHtml[\s\S]*?\n}\n/m, '');
    const zand = { _KEUZE_SOORTEN: [{ v: 'ability' }, { v: 'skill' }, { v: 'variant' }, { v: 'language' }] };
    vm.runInNewContext(blok
      + '\nthis.uit = _variantUit; this.kort = _variantKort;'
      + '\nthis.passend = _keuzePassend; this.opties = _keuzeOpties;'
      + '\nthis.GEEFT = _KEUZE_GEEFT; this.opruimen = _keuzeOpruimen;'
      + '\nthis.stand = _keuzeUitStand; this.UIT = _KEUZE_UIT;', zand);
    return zand;
  })();

  it('leest de twee vormen van een ASI', () => {
    assert.deepEqual(helpers.uit('1 ability +2'), { soort: 'ability', aantal: 1, geeft: '+2' });
    assert.deepEqual(helpers.uit('2 ability +1'), { soort: 'ability', aantal: 2, geeft: '+1' });
  });

  it('schrijft ze net zo terug, zodat bewerken ze niet stil verandert', () => {
    for (const t of ['1 ability +2', '2 ability +1', '2 skill', '1 language']) {
      assert.equal(helpers.kort({ keuze: [helpers.uit(t)] }), t, `${t} komt anders terug`);
    }
  });

  it('weigert wat geen soort is, in plaats van er iets van te maken', () => {
    for (const t of ['', 'onzin', '2 onzin', '1 variant']) {
      assert.equal(helpers.uit(t), null, `${t} levert toch een vorm op`);
    }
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
  it('leidt hem af uit de soort feat, zonder invulveld', () => {
    const rp = fs.readFileSync(path.join(W, 'public/js/render-progressie.js'), 'utf8');
    assert.match(rp, /const _abMax = \(isEpic\) => \(isEpic \? 30 : 20\);/,
      'de grens staat niet als afleiding in de progressie');
    assert.equal((rp.match(/abMax: _abMax\(/g) || []).length, 2,
      'niet elke plek die een voorstel maakt geeft de grens mee');
    assert.match(RV(), /abMax: it\.soort === 'boon' \? 30 : 20/,
      'het Heldenboek geeft de grens niet mee');
    assert.ok(!/data-veld="abmax"|placeholder="Maximum/i.test(RV()),
      'er is toch een invulveld voor de grens gekomen');
  });

  it('toont het labelveld alleen waar er iets te onderscheiden valt', () => {
    const s = RV();
    assert.match(s, /\$\{\(_keuzeLijst\(\)\.length > 1 \|\| k\.label\) \? `/,
      'het labelveld staat er altijd, ook bij één keuze');
    assert.ok(!/alleen nodig als deze feature meer dan één keuze heeft/.test(s),
      'de oude tekst die zichzelf moest uitleggen staat er nog');
  });
});
