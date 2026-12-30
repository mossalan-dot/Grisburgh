const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');
const kaal = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*$/gm, '');

// **Wat een feature je geeft, als teken.**
//
// De benefitmodule gaat de ijskast in: 1048 benefits over 583 van de 2085
// features is 28%, en de andere 72% kon er niet eens bij — de editor waarmee
// je het zou invullen was juist het dure deel. Een tag kan dat wél, omdat hij
// niets hoeft te kloppen: hij zegt "hier zit een Sense in" en verder niets.
//
// Vijftien tekens, aan te klikken, eenmalig gezaaid uit de benefits die er al
// staan (`scripts/feature-tags.js`).
describe('De tags van een feature', () => {
  const gf = lees('public/js/geeft.js');
  const rv = lees('public/js/render-vaardigheden.js');
  const api = kaal(lees('routes/api.js'));
  const sprite = lees('public/img/icons.svg');

  const TAGS = [...gf.slice(gf.indexOf('export const TAGS = ['), gf.indexOf('\n];', gf.indexOf('export const TAGS = [')))
    .matchAll(/\{\s*v:\s*'([a-z]+)',\s*label:\s*'([^']+)',\s*icon:\s*'([a-z-]+)',\s*n:\s*(\d+)/g)]
    .map(m => ({ v: m[1], label: m[2], icon: m[3], n: Number(m[4]) }));

  it('heeft voor elk teken een bestaand symbool, en geen twee hetzelfde', () => {
    // 35. Zeventien komen uit de benefits (waarvan Roll in vieren gesplitst —
    // Damage, Healing, Temporary Hit Points, Damage Reduction, want één teken
    // voor vier mededelingen zei te weinig); de overige vijftien komen
    // **alleen uit de tekst** en staan hieronder bij naam.
    assert.strictEqual(TAGS.length, 35, `${TAGS.length} tags`);
    // Die achttien hebben geen benefitsoort — ze staan dus niet in
    // SOORT_NAAR_TAG en komen alleen uit `UIT_TEKST` in het migratiescript.
    // Staat er één niet in, dan is hij aan te klikken maar oogst hij nooit
    // iets: de kanarie hierop is een tag zonder zeef.
    const TEKST_ONLY = ['initiative', 'inspiration', 'fly', 'swim', 'climb', 'jump', 'sleep',
      'reroll', 'opportunity', 'teleport', 'concentration', 'cover', 'critical', 'ac', 'size',
      'disadvantage', 'grapple'];
    const script = lees('scripts/feature-tags.js');
    for (const v of TEKST_ONLY) {
      assert.match(script, new RegExp(`${v}:\\s*[/{]`), `${v} wordt nergens uit de tekst gelezen`);
      assert.ok(TAGS.some(t => t.v === v), `${v} heeft een zeef maar geen tag`);
    }
    for (const t of TAGS) {
      assert.ok(sprite.includes(`id="icon-${t.icon}"`), `${t.v}: ${t.icon} staat niet in de sprite`);
    }
  });

  it('geeft elk teken één betekenis', () => {
    // De huisregel. Drie tekens zijn hiervoor verruild: advantage droeg
    // `dices` naast de `dice` van schade (twee bijna gelijke dobbelstenen, op
    // 5 kaartjes naast elkaar), speed droeg `fast-forward` — het teken van
    // Bonus Action — en attunement droeg `link`, dat hier al *koppeling*
    // betekent.
    const dubbel = TAGS.map(t => t.icon).filter((x, i, l) => l.indexOf(x) !== i);
    assert.deepStrictEqual(dubbel, [], 'twee tags delen een teken');
    // En niet botsen met de actiepillen, want die staan op hetzelfde kaartje.
    const acties = [...gf.slice(gf.indexOf('export const ACTIE_SOORTEN = ['), gf.indexOf('\n];', gf.indexOf('export const ACTIE_SOORTEN = [')))
      .matchAll(/icon:\s*'([a-z-]+)'/g)].map(m => m[1]);
    const botst = TAGS.filter(t => acties.includes(t.icon)).map(t => `${t.v}=${t.icon}`);
    assert.deepStrictEqual(botst, [], 'een tag draagt het teken van een actiekost');
    assert.ok(!TAGS.some(t => t.icon === 'dices'), 'advantage draagt nog de tweede dobbelsteen');
    assert.ok(!TAGS.some(t => t.icon === 'link'), 'attunement draagt nog het koppelteken');
  });

  it('vertaalt elke benefitsoort op vier na', () => {
    const naar = Object.fromEntries([...gf.slice(gf.indexOf('export const SOORT_NAAR_TAG = {'), gf.indexOf('\n};', gf.indexOf('export const SOORT_NAAR_TAG = {')))
      .matchAll(/(\w+):\s*'([a-z]+)'/g)].map(m => [m[1], m[2]]));
    const soorten = [...gf.slice(gf.indexOf('export const GEEFT_SOORTEN = ['), gf.indexOf('\n];', gf.indexOf('export const GEEFT_SOORTEN = [')))
      .matchAll(/\{\s*v:\s*'([a-z]+)'/g)].map(m => m[1]);
    assert.ok(soorten.length > 15, 'de soortenlijst is niet gevonden');
    // Twee leveren bewust niets op. `tekst`: 28 vrije zinnen, en een zin vang
    // je niet in een teken. `bron` (de uses): met 157 features de grootste van
    // allemaal, en juist daarom zonder onderscheidend vermogen — en sinds de
    // speler zijn eigen bolletjes op de kaart zet staat het er al.
    // `worp` en `lichaam` staan niet in deze lijst: welke tag die worden hangt
    // af van hun **stand**, en dat staat in WORP_NAAR_TAG en LICHAAM_NAAR_TAG.
    // Bij `lichaam` is dat op 21 dec 2026 zo geworden omdat hij platweg naar
    // `body` vertaalde terwijl 22 van zijn 32 standen over slaap gaan — en
    // daarmee kwam de dubbeling met Sleep na elke scriptronde terug.
    const mist = soorten.filter(s => !['tekst', 'bron', 'worp', 'lichaam'].includes(s) && !naar[s]);
    assert.deepStrictEqual(mist, [], 'deze benefitsoorten leveren geen tag op');
    assert.ok(!naar.tekst, 'een vrije tekst krijgt een teken, en dat kan niet kloppen');
    assert.ok(!naar.bron, 'de uses krijgen weer een teken naast de bolletjes');
    assert.ok(!TAGS.some(t => t.v === 'uses'), 'de tag Uses staat er weer');
    assert.ok(!TAGS.some(t => t.v === 'roll'), 'de vage tag Roll staat er weer');
    // **En Damage draagt geen dobbelsteen meer.** Die was logisch toen dit nog
    // *Roll* heette; sinds de splitsing in vier zegt hij alleen "er wordt
    // gegooid" en niet wát. Zo werd het gemeld.
    assert.notStrictEqual(TAGS.find(t => t.v === 'damage').icon, 'dice',
      'Damage draagt weer de dobbelsteen van toen het nog Roll heette');
    // Geen derde hart erbij: Healing en Damage staan op elf kaartjes samen, en
    // twee bijna gelijke harten is precies de `dice`/`dices`-fout.
    const harten = TAGS.filter(t => t.icon.startsWith('heart')).map(t => t.v);
    assert.deepStrictEqual(harten.sort(), ['healing', 'hp'], 'er is een derde hart bijgekomen');
    // Het label van Resistance noemt Immunity, want die soort vertaalt hierheen.
    const res = TAGS.find(t => t.v === 'resistance');
    assert.match(res.label, /Immunity/, 'het label verzwijgt dat Immunity hier ook onder valt');
    // De vier waar hij in uiteenviel, elk met een eigen teken.
    const vier = new Set(TAGS.map(t => t.v));
    for (const v of ['damage', 'healing', 'thp', 'reduction']) {
      assert.ok(vier.has(v), `de tag ${v} ontbreekt`);
    }
    const worp = Object.fromEntries([...gf.slice(gf.indexOf('export const WORP_NAAR_TAG = {'), gf.indexOf('\n};', gf.indexOf('export const WORP_NAAR_TAG = {')))
      .matchAll(/(\w+):\s*'([a-z]+)'/g)].map(m => [m[1], m[2]]));
    assert.deepStrictEqual(Object.keys(worp).sort(), ['heelt', 'minder', 'schade', 'thp'],
      'de worp-standen vertalen niet alle vier');
    assert.ok(!naar.lichaam, 'lichaam vertaalt weer platweg, buiten zijn standen om');
    const namen = new Set(TAGS.map(t => t.v));
    const wees = Object.entries(naar).filter(([, v]) => !namen.has(v)).map(([k, v]) => `${k}→${v}`);
    assert.deepStrictEqual(wees, [], 'een vertaling wijst naar een tag die niet bestaat');
  });

  // **Een veld toevoegen is drie plekken**: het formulier, de route, en de
  // lezer die het formulier vult. Dat is hier vier keer misgegaan bij andere
  // velden, dus het staat als bewering in plaats van als goede bedoeling.
  it('staat op alle plekken die een veld nodig heeft', () => {
    // De tagrij zit in de soortsectie: wat het kost en wat het geeft zijn
    // dezelfde vraag, en als eigen kopje *Wat het geeft* las het als een
    // tweede onderwerp. Zo werd het gemeld.
    assert.match(rv, /class="vd-tags-blok"/, 'geen rij in het formulier');
    const soort = rv.slice(rv.indexOf('function _actieVelden(e)'), rv.indexOf('function _merkenStrookHtml'));
    assert.match(soort, /vd-tags-blok/, 'de tags staan niet onder Icoon');
    // **De tekenrij heeft een eigen knop en hangt niet aan *Anders*.**
    // Dat was één vinkje met twee betekenissen, en die sloten elkaar uit:
    // *Anders* wist `acties` ("kost geen action") en was tegelijk de enige
    // weg naar de tekenrij, dus wie Action had aangevinkt en er een teken bij
    // wilde, raakte zijn Action kwijt. Zo werd het gemeld.
    assert.ok(!/\(\(eigen && !nu\.length\) \|\| aanTags\.size\) \? `/.test(soort),
      'de tekenrij hangt weer aan Anders — dan wist het vinkje je actiekosten');
    assert.match(soort, /_tagRijUit \? TAGS : aan/,
      'dicht hoort hij alleen de aangetikte tekens te tonen');
    assert.match(soort, /vaardigheden\.tagRij\(/, 'de rij heeft geen eigen opener');
    assert.match(rv, /tagRij\(aan\) \{/, 'geen handler voor de opener');
    // En hij begint dicht bij het volgende kaartje, net als `_geeftOpen`.
    assert.match(rv, /_spreukExtraOpen\.clear\(\); _tagRijUit = false;/,
      'de rij blijft openstaan bij het volgende kaartje');
    // *Anders* gaat alleen nog over de kost en laat de tekens met rust.
    const anders = rv.slice(rv.indexOf('actieAnders(aan) {'), rv.indexOf('tagRij(aan) {'));
    assert.ok(!/tags/.test(anders), 'actieAnders komt aan de tekens');
    assert.ok(!/function _tagVelden/.test(rv), 'de losse tagrij staat er nog naast');
    assert.match(rv, /tagToggle\(v\) \{/, 'geen handler');
    assert.match(rv, /_edit\.tags = TAGS\.filter/, 'de handler schrijft niets weg');
    assert.match(rv, /tags: tagsVan\(_edit\)/, 'de tags gaan niet mee in de payload');
    assert.match(rv, /tags: tagsVan\(it\)/, 'het formulier wordt niet gevuld bij het openen');
    assert.match(rv, /function _tagPillenHtml\(it\)/, 'het kaartje toont ze niet');
    // Via de merkenstrook, die op allebei de kaartjes staat.
    assert.strictEqual((rv.match(/_merkenStrookHtml\(it\)/g) || []).length, 3,
      'de tegel of het open kaartje mist de strook');
    assert.match(api, /if \('tags' in b\) \{/, 'de route neemt ze niet aan');
  });

  // **Class Resource valt op.** Hij zegt iets anders dan de rest: niet "deze
  // feature geeft je X" maar "deze grijpt in op de motor die je de hele avond
  // al gebruikt". Dat is de tag waar je op scant in je eigen class, dus krijgt
  // hij als enige een eigen tint — gevraagd, en zonder die tint is hij een van
  // vijftien identieke vakjes.
  it('geeft Class Resource een eigen kleur, op het kaartje en in de editor', () => {
    assert.match(rv, /vaardig-tag vaardig-tag--\$\{v\}/,
      'een tag draagt zijn naam niet, dus hij valt niet apart op te maken');
    assert.match(rv, /vd-tagchip--\$\{t\.v\}/, 'de chip in de editor draagt zijn naam niet');
    const schoon = lees('public/css/theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.match(schoon, /\.vaardig-tag--resource\s*\{[^}]*color:/,
      'Class Resource heeft geen eigen kleur op het kaartje');
    assert.match(schoon, /\.vd-tagchip--resource\.is-aan\s*\{[^}]*background:/,
      'een aangevinkte Class Resource is niet van de rest te onderscheiden');
    // En hij is de enige: twee gekleurde tags zouden de nadruk weer wegnemen.
    // Ontdubbeld: één tag mag meer dan één regel hebben (een tweede regel met
    // dezelfde klasse twee keer is hoe je hier van de basisregel wint zonder
    // `!important`). Wat telt is dat er maar één tag een eigen kleur heeft.
    const gekleurd = [...new Set([...schoon.matchAll(/\.vaardig-tag--([a-z]+)[.\s{]/g)].map(m => m[1]))];
    assert.deepStrictEqual(gekleurd, ['resource'], 'er is een tweede tag met een eigen kleur');
  });

  // **Het oproepveld hangt aan zijn eigen teken.** Het stond altijd uitgestald
  // terwijl één feature van de 2085 er iets in heeft staan — een veld dat bij
  // vrijwel iedereen niets doet. Nu verschijnt het zodra je *Summon* aantikt,
  // en het blijft staan zodra er een naam in staat: een ingevulde waarde
  // verbergen is erger dan een leeg veld tonen.
  it('toont het oproepveld alleen bij Summon of een ingevulde naam', () => {
    assert.match(rv, /\$\{\(aanTags\.has\('summon'\) \|\| _oproepNaam\(e\)\) \? `/,
      'het oproepveld staat er altijd, of juist nooit');
    // En andersom: wie een wezen invult krijgt het teken erbij, anders staat
    // er een oproepknop op een kaartje dat dat nergens zegt.
    const h = rv.slice(rv.indexOf('oproepZet(naam, weg) {'), rv.indexOf('oproepZet(naam, weg) {') + 800);
    assert.match(h, /tagsVan\(_edit\)\.includes\('summon'\)/,
      'een ingevuld wezen zet de tag Summon niet');
  });

  it('houdt Body en Sleep uit elkaar', () => {
    // Bij het splitsen kreeg *Sleep* een eigen maan, maar bleef de body-zeef
    // slaaptermen bevatten: gemeten droegen **9 van de 10** Sleep-features óók
    // Body, en dan staan er twee tekens op een kaart die hetzelfde zeggen. Zo
    // werd het ook gemeld — "het icoon voor body is een bed, terwijl we sleep
    // al hebben gesplitst". Body gaat sindsdien over levensbehoeften (niet
    // hoeven eten, drinken of ademen) en draagt daarom geen bed meer.
    const script = lees('scripts/feature-tags.js');
    const zeef = script.slice(script.indexOf('  body:'), script.indexOf('\n', script.indexOf('  body:')));
    assert.ok(!/sleep/i.test(zeef), 'de body-zeef vangt weer op slaap — dan dubbelt hij met Sleep');
    assert.match(zeef, /eat|breathe|drink/, 'de body-zeef gaat niet meer over levensbehoeften');
    // En de twee tekens mogen niet hetzelfde beeld dragen.
    const body = TAGS.find(t => t.v === 'body');
    const slaap = TAGS.find(t => t.v === 'sleep');
    assert.strictEqual(slaap.icon, 'moon', 'Sleep hoort de maan te dragen');
    assert.notStrictEqual(body.icon, 'bed', 'Body draagt weer het bed van vóór de splitsing');
    assert.notStrictEqual(body.icon, slaap.icon, 'Body en Sleep delen een teken');
    // **En de benefitkant telt net zo zwaar.** De eerste reparatie versmalde
    // alleen de tekstzeef, en de volgende scriptronde draaide hem meteen terug:
    // `lichaam` vertaalde platweg naar `body`, dus een Trance kreeg hem uit zijn
    // benefits. Van de 32 standen op 16 features gaan er 22 over slaap.
    assert.ok(!/lichaam: 'body'/.test(gf),
      'de soort lichaam vertaalt weer platweg naar body — dan dubbelt hij met Sleep');
    const naar = Object.fromEntries([...gf.slice(gf.indexOf('export const LICHAAM_NAAR_TAG = {'),
      gf.indexOf('\n};', gf.indexOf('export const LICHAAM_NAAR_TAG = {')))
      .matchAll(/(\w+):\s*'([a-z]+)'/g)].map(m => [m[1], m[2]]));
    // Elke stand moet vertaald zijn: eentje vergeten betekent een benefit die
    // stil geen teken oplevert.
    const standen = [...gf.slice(gf.indexOf('export const LICHAAM_WAT = ['),
      gf.indexOf('\n];', gf.indexOf('export const LICHAAM_WAT = [')))
      .matchAll(/\{\s*v:\s*'(\w+)'/g)].map(m => m[1]);
    assert.deepStrictEqual(standen.filter(v => !naar[v]), [], 'een lichaam-stand heeft geen tag');
    for (const v of ['slaap', 'slaapmagie', 'rust']) {
      assert.strictEqual(naar[v], 'sleep', `${v} hoort naar Sleep te gaan, niet naar Body`);
    }
    for (const v of ['eten', 'adem', 'water', 'ademinhouden', 'uitputting']) {
      assert.strictEqual(naar[v], 'body', `${v} hoort naar Body te gaan`);
    }
    // En het script moet die vertaling ook echt gebruiken.
    assert.match(script, /soort === 'lichaam' \? lichaamTag\(d\)/,
      'het script vertaalt lichaam niet via zijn stand');
  });

  it('knipt bij Give Disadvantage eerst het tegendeel weg', () => {
    // De enige zeef in twee stappen, en met reden: het woord staat in 69
    // features in drie betekenissen. Nagemeten 48 mét en 57 zónder de
    // `niet`-stap — de negen die erbij komen zeggen juist het tegendeel
    // ("dim light doesn't impose disadvantage", "you don't have Disadvantage").
    // Bij `size` bleek zo'n uitsluiting dode code en is hij weggelaten; hier
    // doet hij werk, en dat verschil hoort vastgelegd te staan.
    const script = lees('scripts/feature-tags.js');
    const blok = script.slice(script.indexOf('disadvantage: {'), script.indexOf('// **Size:'));
    assert.match(blok, /niet:\s*\/.+\/gi,/, 'de niet-stap ontbreekt of mist de g-vlag');
    assert.match(blok, /doesn't impose disadvantage/, 'de gemeten valse vangst staat er niet in');
    assert.match(blok, /don't have Disadvantage/, 'de gemeten valse vangst staat er niet in');
    // En de lus moet die vorm kúnnen lezen; anders is de zeef er wel maar doet
    // hij niets — een tag die stil nooit geoogst wordt.
    assert.match(script, /zeef instanceof RegExp \? zeef : zeef\.re/, 'de lus leest de twee-staps-vorm niet');
    assert.match(script, /t\.replace\(zeef\.niet, ' '\)/, 'de lus past de niet-stap niet toe');
  });

  it('staat op alfabet, op label', () => {
    // Niet cosmetisch: deze volgorde is óók die van de knoppenrij in de editor
    // en van de pillen op het kaartje. Hij stond op aantal, en met
    // tweeëndertig knoppen zoek je een teken op zijn naam. Zonder bewaker
    // glijdt de volgende tag er onderaan in — precies hoe de lijst eerder
    // uit de pas liep.
    const labels = TAGS.map(t => t.label);
    assert.deepStrictEqual(labels, [...labels].sort((a, b) => a.localeCompare(b, 'en')),
      'de tags staan niet op alfabet');
    // De frequentie is niet verdwenen maar verhuisd naar `n`; blijft die leeg,
    // dan is de meting weg en staat er een schatting in de plaats.
    for (const t of TAGS) {
      assert.ok(Number.isFinite(t.n), `${t.v} draagt geen gemeten aantal`);
    }
  });

  it('filtert het Heldenboek op tekens, met of en niet met en', () => {
    // **Waar**: naast de leveltrechter in `_filterBar`. Dezelfde soort vraag —
    // eentje die je minder vaak stelt maar die breed is — dus dezelfde plek.
    // Gemeten per deur: Feats 231/241 (96%), Species 346/372 (93%), Classes
    // 573/957 (60%), Backgrounds 1/609 (0%). Achter die laatste hoort hij niet
    // te staan, en dat regelt de telling vanzelf.
    // **Waar**: binnen een class onder *Sorteer* in de subclass-kolom — daar
    // staan de bedieningen voor "wat zie ik", en daar werd hij gevraagd. Is er
    // geen kolom (Feats, zoeken), dan staat hij in de filterbalk.
    const kiezer = rv.slice(rv.indexOf('function _tekensKiezerHtml()'), rv.indexOf('function _filterBar()'));
    assert.match(kiezer, /<details class="vaardig-tekens"/, 'het is geen uitklapper — gevraagd was geen knoppenrij');
    assert.match(kiezer, /type="checkbox"/, 'de opties zijn niet aan te vinken');
    const kolom = rv.slice(rv.indexOf('function _subKolomHtml'), rv.indexOf('function _volgordeKnopHtml'));
    assert.ok(kolom.indexOf('_tekensKiezerHtml()') > kolom.indexOf('_volgordeKnopHtml()'),
      'de kiezer staat niet onder Sorteer in de subclass-kolom');
    // Eén renderer, twee ingangen — de balk draagt hem alleen als er geen kolom is.
    const bar = rv.slice(rv.indexOf('function _filterBar()'), rv.indexOf('function _toontRaster'));
    assert.match(bar, /_heeftSubKolom\(\) \? '' : _tekensKiezerHtml\(\)/,
      'de knop staat op twee plekken tegelijk, of nergens');
    // **En hij sluit als je ernaast klikt.** Een `<details>` doet dat niet uit
    // zichzelf; zonder dit hangt er een paneel van vijfendertig regels over het
    // raster. Zo werd het gemeld. Eén luisteraar op het document, niet één per
    // hertekening — anders stapelen ze zich op bij elk vinkje.
    assert.match(rv, /const open = document\.querySelector\('\.vaardig-tekens\[open\]'\)/,
      'de kiezer sluit niet bij een klik ernaast');
    assert.strictEqual((rv.match(/\.vaardig-tekens\[open\]/g) || []).length, 2,
      'het sluiten hangt niet aan precies één klik- en één toetsluisteraar');
    // **Of, niet en.** Gemeten: 681 van de 1148 getagde features dragen er
    // precies één, en Fly+Swim+Climb+Jump geeft met `en` nul treffers.
    assert.match(rv, /!tagsVan\(it\)\.some\(v => _filters\.tags\.includes\(v\)\)/,
      'het tekenfilter is geen of-filter (met `every` levert elke combinatie bijna niets op)');
    // **De telling mag niet door zijn eigen keuze verdwijnen** — precies de
    // fout die bij de bronchips in dit bestand beschreven staat: dan kun je het
    // filter niet meer uitzetten.
    assert.match(kiezer, /const tagTel = _tekenTelling\(\)/, 'de kiezer telt niet via de gedeelde telling');
    assert.match(rv, /_filtered\(\{ zonderTags: true \}\)/,
      'de tellingen lopen niet over de lijst vóór het tagfilter');
    // **En binnen een class blijft hij staan.** De hele balk verdween daar,
    // want de soortenrij stelde dezelfde vraag als de subclass-kolom ernaast.
    // De tekenkiezer stelt een ándere vraag en is juist dáár het nuttigst — een
    // Barbarian heeft 52 getagde features over 27 tekens. Zo werd het gemeld:
    // de knop stond er niet terwijl er negentien kaartjes lagen.
    assert.match(rv, /function _heeftSubKolom\(\)/, 'de twee plekken worden niet uit elkaar gehouden');
    const toont = rv.slice(rv.indexOf('function _toontFilters()'), rv.indexOf('function _toontRaster()'));
    assert.match(toont, /!_heeftSubKolom\(\) && \(_tekenTelling\(\)\.size >= 2/,
      'zonder kolom verschijnt de balk niet voor de tekenkiezer');
    // Een actief filter mag nooit onzichtbaar zijn, net als de levelrij.
    assert.match(kiezer, /tagLijst\.length < 2 && !aanTags\.length/,
      'de kiezer kan verdwijnen terwijl hij aanstaat');
    // De drie handlers, en de open-stand die een hertekening overleeft.
    for (const h of ['tagFilter(v) {', 'tagsWis() {', 'tekensOpen(aan) {']) {
      assert.ok(rv.includes(h), `handler ontbreekt: ${h}`);
    }
    assert.match(rv, /let _tekensOpen = false;/, 'de uitklapper houdt geen eigen stand');
    assert.match(rv, /ontoggle="window\.vaardigheden\.tekensOpen\(this\.open\)"/,
      'de open-stand wordt niet teruggemeld — dan klapt hij dicht bij elk vinkje');
    // En een deurwissel wist hem: achter Backgrounds valt er niets te filteren.
    const deur = rv.slice(rv.indexOf('  deur(id'), rv.indexOf('  kies(naam'));
    assert.match(deur, /_filters\.tags = \[\]/, 'een deurwissel laat het tekenfilter staan');
  });

  it('onthoudt welke subclasses je aanvinkte', () => {
    // Je vinkt er twee aan om ze te vergelijken, klikt door naar een feature en
    // komt terug — en dan stond je weer bij de kale class. Zo werd het gemeld.
    // Het is een keuze van de **kijker** en niet van de campagne, dus
    // `localStorage`, net als de volgorde op level of per sectie.
    assert.match(rv, /const _SUB_SLEUTEL = \(bron\) => `vdSub:/, 'geen sleutel per class');
    // **Per class.** Wat je bij een Barbarian aanvinkt zegt niets over een Bard,
    // en één gedeelde sleutel zou de selectie van de vorige class meenemen.
    assert.match(rv, /_SUB_SLEUTEL\(bron\)/, 'de sleutel hangt niet aan de class');
    // Laden waar eerst gewist werd — en op allebei de ingangen naar een class.
    const kies = rv.slice(rv.indexOf('  kies(naam) {'), rv.indexOf('  subToggle(naam)'));
    assert.match(kies, /_subAan = _subLaad\(naam\)/, 'kies() wist de selectie nog steeds');
    const band = rv.slice(rv.indexOf('  bandKies(groep, naam) {'), rv.indexOf('  bandKies(groep, naam) {') + 1200);
    assert.match(band, /_subAan = _subLaad\(naam\)/, 'de tweede ingang naar een class laadt niet');
    // En aanvinken bewaart.
    const toggle = rv.slice(rv.indexOf('  subToggle(naam) {'), rv.indexOf('  subBekijk(naam)'));
    assert.match(toggle, /_subBewaar\(_filters\.bron\)/, 'aanvinken wordt niet bewaard');
    // Niets aangevinkt is ook een keuze: dan hoort de sleutel weg, niet als
    // lege lijst te blijven liggen.
    assert.match(rv, /else localStorage\.removeItem\(_SUB_SLEUTEL\(bron\)\)/,
      'een lege selectie laat een lege sleutel achter');
    // localStorage kan gooien (privémodus) — alle drie de plekken afgeschermd.
    const blok = rv.slice(rv.indexOf('const _SUB_SLEUTEL'), rv.indexOf('const _subBewaar') + 700);
    assert.strictEqual((blok.match(/catch/g) || []).length, 2,
      'lezen of schrijven staat niet in een try/catch');
  });

  it('zet een teken zonder actiepil niet lager dan een actiepil', () => {
    // De tagstrook draagt `margin-top: 7px` om hem van de actiepillen te
    // scheiden, en die telde ook als er niets bóven stond: gemeten op de
    // Barbarian-rij begon *Rage* zijn Action-pil op 8 en *Unarmored Defense*
    // zijn teken op 15. Zo werd het ook gemeld.
    const css = lees('public/css/theme.css');
    assert.match(css, /\.vaardig-merken > \.vaardig-card-tags:first-child \{ margin-top: 0; \}/,
      'een teken zonder actiepil erboven zakt weer zeven pixels');
    // En hij moet ná de basisregels staan, anders wint die op volgorde — de
    // val die in dit bestand al vaker is opgeschreven.
    assert.ok(css.lastIndexOf('.vaardig-merken > .vaardig-card-tags:first-child')
      > css.lastIndexOf('.vaardig-card-tags { display: inline-flex'),
      'de regel staat boven zijn basisregel en doet dus niets');
  });

  it('zet de levelpenningen onder elkaar, niet in twee kolommen', () => {
    // Ze braken af naar een tweede kolom zodra het er meer dan vier waren, en
    // dan stond de 20 van Storm Aura naast de 3 — alsof het twee rijtjes waren
    // in plaats van één oplopende reeks. Zo werd het gemeld.
    // De wrap bestond omdat zeven penningen tot over de titel liepen, maar
    // gemeten heeft één kaartje er zes en één vijf; de rest vier of minder.
    const css = lees('public/css/theme.css');
    assert.match(css, /\.vaardig-card-nivs\.vaardig-card-nivs \{\s*flex-wrap: nowrap;/,
      'de penningen breken weer af naar een tweede kolom');
    // Het hoogteprobleem is niet verdwenen maar opgelost door te krimpen.
    assert.match(css, /:has\(> \.vaardig-card-niv:nth-child\(6\)\)/,
      'bij zes penningen krimpen ze niet — dan lopen ze over de titel');
    // Dubbele klasse, want de basisregel staat hoger in het bestand en wint
    // anders op volgorde: de val die hier al vaker is opgeschreven.
    assert.ok(css.lastIndexOf('.vaardig-card-nivs.vaardig-card-nivs')
      > css.indexOf('.vaardig-card-nivs {'),
      'de regel staat boven zijn basisregel en doet dus niets');
  });

  it('leest de volgorde uit één bron', () => {
    // Een tweede lijst in de route zou er vroeg of laat naast gaan liggen.
    assert.match(api, /_TAG_VOLGORDE_LEES/, 'de route houdt een eigen lijst bij');
    assert.ok(!/const _TAGS = \[/.test(api), 'de route heeft een eigen tagcatalogus');
  });
});

// **En de bedrading.** Een sanitiser die klopt zegt niets over de route die
// hem aanroept; dat is hier drie keer de les geweest. Dus een echte campagne,
// een echt verzoek, en terugkijken wat er in het bestand staat.
describe('De route bewaart tags zoals ze bedoeld zijn', () => {
  const DATA_DIR = path.join(os.tmpdir(), `grisburgh-tags-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  let server, io, storage, dm;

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

  const feature = () => {
    const prog = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'progression.json'), 'utf8'));
    return (prog.classes?.Barbarian?.levels?.['3'] || []).find(f => f.name === 'Tekenproef');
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
      JSON.stringify({ dmPassword: 'veerhuis-dm', groups: {} }, null, 2));
    dm = (await req('POST', '/api/auth/login', { campagne: 'veerhuis', password: 'veerhuis-dm' })).cookie;
    assert.ok(dm);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('zet ze in de volgorde van de catalogus en gooit onzin eruit', async () => {
    const r = await req('POST', '/api/progression/feature?campagne=veerhuis', {
      soort: 'class', bron: 'Barbarian', level: 3, naam: 'Tekenproef',
      // Opzettelijk door elkaar, met een dubbele en iets dat niet bestaat.
      tags: ['sense', 'spell', 'ditbestaatniet', 'sense', 'damage'],
    }, dm);
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    // Alfabetisch op label sinds 20 dec 2026: Damage · Sense · Spell.
    assert.deepStrictEqual(feature()?.tags, ['damage', 'sense', 'spell'],
      'de volgorde van de catalogus wordt niet aangehouden, of onzin blijft staan');
  });

  it('laat een lege lijst het veld weghalen — dat is een echte keuze', async () => {
    const r = await req('POST', '/api/progression/feature?campagne=veerhuis', {
      soort: 'class', bron: 'Barbarian', level: 3, naam: 'Tekenproef', tags: [],
    }, dm);
    assert.strictEqual(r.status, 200);
    assert.ok(!('tags' in (feature() || {})), 'een leeggemaakte rij blijft staan');
  });

  it('laat staan wat er stond als het veld niet meekomt', async () => {
    await req('POST', '/api/progression/feature?campagne=veerhuis', {
      soort: 'class', bron: 'Barbarian', level: 3, naam: 'Tekenproef', tags: ['body'],
    }, dm);
    await req('POST', '/api/progression/feature?campagne=veerhuis', {
      soort: 'class', bron: 'Barbarian', level: 3, naam: 'Tekenproef', desc: 'Iets anders.',
    }, dm);
    assert.deepStrictEqual(feature()?.tags, ['body'], 'een bewerking elders wist de tags');
  });
});
