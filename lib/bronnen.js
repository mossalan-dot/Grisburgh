// ── Meegeleverde bronbestanden ───────────────────────────────────────────────
// Spreuken, class features en backgrounds. Deze stonden in `public/data/` en
// waren daarmee zonder inloggen op te halen: 760 kB volledige PHB-tekst voor wie
// het pad raadt. Ze staan nu buiten `public/` en gaan via `GET /api/bron/:naam`,
// dus achter een sessie.
//
// Naar buiten toe geven we **structuur, geen teksten**: een tweede DM krijgt de
// namen, niveaus, scholen en tijden — de feitelijke velden die je nodig hebt om
// een spreuk te herkennen — met een leeg beschrijvingsveld dat hij zelf vult.
// Alleen een campagne met `meta.bronTeksten` (standaard alleen de beheer-
// campagne) krijgt de volledige teksten.

const fs   = require('fs');
const path = require('path');
const duur = require('./spreukduur');

const DIR = path.join(__dirname, '..', 'bronnen');

// Whitelist: het pad komt uit de URL, dus geen vrije bestandsnaam.
// `feats-2024` is de featlijst: namen, hun categorie (General/Origin/Fighting
// Style/Epic Boon/…), hun prerequisites en wat ze geven — **structuur, geen
// tekst**, dus die mag elke campagne hebben. Let op: dit bestand gaat
// ongefilterd de deur uit, anders dan de progressie-seed; er hoort dus geen
// letter beschrijving in. De tekst komt uit `srd-features.json`, met de
// CC-BY-vermelding die daarbij hoort. Bijwerken: `scripts/feats-seed.js`.
const BRONNEN = ['spells-2024', 'hp-spells', 'extra-spells', 'feature-descriptions', 'backgrounds-2024', 'volken-klassen', 'srd-monsters', 'srd-items', 'srd-magic-items', 'feats-2024', 'klasse-basis', 'srd-spreukentellers', 'feat-koppelingen', 'subclasses-elders', 'features-elders', 'srd-multiclass-eisen', 'boeken', 'species-basis', 'talen', 'metgezellen', 'oproep-wezens', 'spreukvoorwerpen', 'gereedschap', 'klassetabel', 'klassekeuzes', 'srd-invocaties', 'artificer-plannen', 'srd-masteries'];

// ── Wat mag er wél de deur uit? ──────────────────────────────────────────────
// De teksten in spells-2024.json komen deels uit de PHB 2024 en zijn beschermd.
// Maar de **System Reference Document 5.2** staat onder CC BY 4.0, en die dekt
// 331 van onze 517 spreuken. Die mogen we dus gewoon tonen, mits we de bron
// vermelden — dat scheelt een tweede DM honderden lege hulzen.
// Gegenereerd met scripts/srd-2024/srd-spelteksten.js.
const SRD_ATTRIBUTIE = 'Deze tekst komt uit de System Reference Document 5.2 ("SRD 5.2") '
  + 'van Wizards of the Coast LLC, beschikbaar op https://www.dndbeyond.com/srd, '
  + 'onder de Creative Commons Attribution 4.0 International License '
  + '(https://creativecommons.org/licenses/by/4.0/legalcode).';

const _srdCache = new Map();
function srdBestand(naam) {
  if (_srdCache.has(naam)) return _srdCache.get(naam);
  let data = {};
  try { data = JSON.parse(fs.readFileSync(path.join(DIR, `${naam}.json`), 'utf8')); } catch { data = {}; }
  _srdCache.set(naam, data);
  return data;
}
const srdTeksten  = () => srdBestand('srd-spells');
// Class features, species traits en feats, met dezelfde sleutels als
// feature-descriptions.json ("Klasse|Naam" en "Naam").
const srdFeatures = () => srdBestand('srd-features');

const _cache = new Map();
function lees(naam) {
  if (!BRONNEN.includes(naam)) return null;
  const bestand = path.join(DIR, `${naam}.json`);
  let mtime = 0;
  try { mtime = fs.statSync(bestand).mtimeMs; } catch { return null; }
  const gecacht = _cache.get(naam);
  if (gecacht?.mtime === mtime) return gecacht.data;
  try {
    const data = JSON.parse(fs.readFileSync(bestand, 'utf8'));
    _cache.set(naam, { mtime, data });
    return data;
  } catch { return null; }
}

// Eén spreuk zonder de beschermde tekst. Staat hij in de SRD, dan zetten we
// díé tekst erin (`_srd`, zodat de app de bronvermelding kan tonen); anders
// blijft alleen de structuur over en zegt `_geenTekst` dat er elders gekeken
// moet worden.
function kaleSpreuk(s) {
  const { desc, higher_level, material, ...rest } = s;
  const srd = srdTeksten()[s.index];
  if (srd?.desc?.length) {
    return { ...rest, desc: srd.desc, higher_level: srd.higher_level || [], material: material || '', _srd: true };
  }
  return { ...rest, desc: [], higher_level: [], material: material ? '…' : '', _geenTekst: true };
}

// **Welke spreuk je een wezen geeft.** Find Familiar, Summon Beast, Animate
// Dead: vijftien spreuken leveren iets dat meeloopt, en dat wezen heeft in
// Naslag een eigen kaartje achter de deur Familiars. Die twee moeten naar
// elkaar wijzen, en `metgezellen.json` zegt al wélke spreuk het is (`geeft`) —
// dus is dat de enige bron en hangen we hier alleen de naam aan de spreuk.
// Alleen een id en een naam: geen tekst, dus dit gaat bij elke campagne mee.
// Een **lijst** per spreuk, geen enkel wezen: in de meegeleverde bron roept
// elke spreuk er precies één op, maar een spreuk die de campagne zelf verzon
// mag er meer koppelen (`summons` op de eigen spreuk, zie `_oproepRelatie` in
// routes/api.js). Eén vorm aan beide kanten, zodat de weergave niet hoeft te
// weten waar de spreuk vandaan komt.
function metgezelBij() {
  const m = new Map();
  for (const c of (lees('metgezellen')?.metgezellen || [])) {
    if (c?.soort !== 'spreuk' || !c.geeft) continue;
    const sl = String(c.geeft).toLowerCase();
    if (!m.has(sl)) m.set(sl, []);
    m.get(sl).push({ id: c.id, naam: c.naam, bronNaam: c.naam });
  }
  return m;
}

// **Welke spreuk je een voorwerp geeft.** Zelfde vorm en zelfde reden als
// hierboven: `spreukvoorwerpen.json` zegt al wélke spreuk het is (`geeft`), dus
// dat is de enige bron en hier hangt alleen de verwijzing aan de spreuk.
// De zeef staat in dat bestand: er komt alleen iets in als het een AC, HP of
// een telbaar aantal uses heeft — anders vertelt een kaartje je niets wat je
// niet al in de spreuktekst leest.
// Alleen namen en getallen, geen spreuktekst, dus dit gaat bij elke campagne mee.
function voorwerpBij() {
  const m = new Map();
  for (const v of (lees('spreukvoorwerpen')?.voorwerpen || [])) {
    if (v?.soort === 'spreuk' && v.geeft) m.set(String(v.geeft).toLowerCase(), v);
  }
  return m;
}

// Welk voorwerp hoort bij déze spreuk? Eén lezer per keer, dus geen Map nodig;
// `voorwerpBij()` hieronder bouwt die wel, voor de hele lijst in één keer.
function voorwerpVoor(spreuknaam) {
  const sleutel = String(spreuknaam || '').toLowerCase();
  return (lees('spreukvoorwerpen')?.voorwerpen || [])
    .find(v => v?.soort === 'spreuk' && String(v.geeft || '').toLowerCase() === sleutel) || null;
}

// **De afgeleide duur, in één vorm.** Twee lezers hebben hem nodig: de
// bronlijst hieronder en de eigen spreuken van de campagne, die niet langs
// `bronVoor` gaan. Zonder deze helper had Grisburghs eigen *Virtue* ("1 round")
// als enige van de 524 geen duur — gemeten op productie, en Sharari kent hem.
function duurVoor(spreuk) {
  const d = duur.duurUit(spreuk?.duration);
  return { ...d, verdwijnt: duur.voorstelVerdwijnt(d), maat: duur.duurTekst(d) };
}

// Levert de bron zoals die campagne hem mag zien. `eigen` zijn de teksten die de
// DM zelf heeft geschreven; die winnen altijd, ook in een kale campagne — het is
// zijn eigen werk.
function bronVoor(naam, { volledig, eigen = {} } = {}) {
  const data = lees(naam);
  if (!data) return null;
  // Namenlijsten: geen teksten, dus niets om weg te laten.
  if (naam === 'volken-klassen') return data;
  // Hit die, het castende ability en de featlevels: dat zijn getallen uit een
  // tabel, geen tekst. Niets om weg te laten.
  if (naam === 'klasse-basis') return data;
  // De eis om in een klasse bij te beginnen en wat je er dan aan training bij
  // krijgt: ook een tabel. Staat voluit in de SRD 5.2.
  if (naam === 'srd-multiclass-eisen') return data;
  // Alleen titels van boeken, voor de keuzelijst bij "Uit welk boek?".
  if (naam === 'boeken') return data;
  // Hoeveel cantrips en voorbereide spreuken per level: getallen uit een tabel.
  if (naam === 'srd-spreukentellers') return data;
  // Wat een feat vraagt en geeft: een eis en een spreuknaam, geen beschrijving.
  if (naam === 'feat-koppelingen') return data;
  // Alleen namen en vindplaatsen van subclasses die niet in de app staan. Een
  // naam is geen beschermd werk; de beschrijving wél, en die staat er dan ook
  // niet in. Gaat dus bij élke campagne compleet mee.
  if (naam === 'subclasses-elders') return data;
  // Hetzelfde verhaal voor de namen van hun features, en die van de classes en
  // species die niet in de app staan: alleen namen, zodat een leeg kaartje toch
  // zegt wát je krijgt en waar je het opzoekt.
  if (naam === 'features-elders') return data;
  // Creature Type, Size en Speed per species. Structuur, geen tekst uit een
  // boek — net als klasse-basis.json gaat dit bij elke campagne compleet mee.
  if (naam === 'species-basis') return data;
  // De standaard-statblokken zijn **volledig** SRD 5.2 en dus CC BY 4.0: die
  // gaan bij élke campagne compleet de deur uit. Geen kale variant nodig — dat
  // onderscheid bestaat alleen voor bestanden waar PHB-tekst in zit.
  if (naam === 'srd-monsters') return data;
  // De Eldritch Invocations van 2024 staan voltallig in de SRD 5.2.
  if (naam === 'srd-invocaties') return data;
  // De Magic Item Plans: namen en getallen, geen regeltekst.
  if (naam === 'artificer-plannen') return data;
  // De acht mastery properties: SRD-tekst, dus voor elke campagne compleet.
  if (naam === 'srd-masteries') return data;
  // Zelfde verhaal voor de uitrusting en de magische voorwerpen: SRD 5.2, dus
  // CC BY 4.0 en compleet mee naar elke campagne. Ze staan er als **bron om uit
  // te putten**, niet als kaartjes: een magisch voorwerp hoort pas in het
  // archief als de DM het in zijn wereld heeft neergelegd.
  if (naam === 'srd-items' || naam === 'srd-magic-items') return data;
  // De cijfers van wat een spreuk of feature oproept en wat niet in de SRD
  // staat: maat, type, snelheid, zintuigen en de AC- en HP-regel. Namen en
  // getallen dus, geen traits of actions — zelfde grens als feats-2024.json, en
  // daarmee gaat het bij elke campagne compleet mee. Wélke spreuk hem oproept
  // staat niet hierin maar in metgezellen.json; dat is één relatie, één bron.
  if (naam === 'oproep-wezens') return data;
  // De beschrijvingenlijst gaat kaal de deur uit — behalve wat in de SRD staat.
  if (naam === 'feature-descriptions') return volledig ? data : srdFeatures();
  if (naam === 'backgrounds-2024') {
    if (volledig) return data;
    return Object.fromEntries(Object.entries(data).map(([bg, def]) => [bg, {
      ...def,
      levels: Object.fromEntries(Object.entries(def.levels || {}).map(([lv, items]) => [
        // `_geenTekst` zegt de app dat er iets wegvalt; anders staat er een leeg
        // vak zonder uitleg waar de tekst gebleven is.
        lv, (items || []).map(i => ({ ...i, desc: '', _geenTekst: true })),
      ])),
    }]));
  }
  // Spreukenlijsten
  const roept = metgezelBij();
  const geeft = voorwerpBij();
  const lijst = data.results || data.spells || (Array.isArray(data) ? data : []);
  const uit = lijst.map(s => {
    const mijn = eigen[s.index];
    const sleutel = String(s.name || '').toLowerCase();
    const mg = roept.get(sleutel);
    const vw = geeft.get(sleutel);
    const basis = mijn?.desc?.length
      ? { ...s, desc: mijn.desc, higher_level: mijn.higher_level || [], _eigen: true }
      // Een spreuk uit een boek dat we niet mogen overnemen heeft nergens tekst,
      // ook niet hier: dan zegt `_geenTekst` dat je hem elders leest.
      : (volledig ? (s.kort && !s.desc?.length ? { ...s, _geenTekst: true } : s) : kaleSpreuk(s));
    // **De duur gaat bij élke spreuk mee, niet alleen bij deze dertien.** Hij
    // is afgeleid uit een veld dat er al staat, dus het kost niets, en er zijn
    // meer vragers dan dit blok: de metgezellen hebben hem net zo hard nodig
    // (hun `verdwijnt` is in geen enkele campagne ingevuld). Eén afleider op
    // één plek — `lib/spreukduur.js` — zodat er nooit een tweede parser komt.
    const met = { ...basis, _duur: duurVoor(s) };
    if (mg?.length) { met._metgezellen = mg; met._metgezel = mg[0]; }
    if (vw) met._voorwerp = vw;
    return met;
  });
  return Array.isArray(data) ? uit : { ...data, results: uit };
}

// Beschrijvingen uit een progressie-seed halen: namen en levels blijven, de
// tekst niet. De DM vult ze in de progressie-editor zelf aan.
function kaleProgressie(prog) {
  // Wat in de SRD staat houdt zijn tekst; de rest wordt leeg en krijgt
  // `_geenTekst`, zodat de app ernaar kan verwijzen in plaats van een leeg vak
  // te tonen.
  const srd = srdFeatures();
  const kaalNiveaus = (levels, groepNaam) => Object.fromEntries(Object.entries(levels || {}).map(([lv, feats]) => [
    lv, (feats || []).map(f => {
      const tekst = srd[`${groepNaam}|${f.name}`] || srd[f.name];
      return tekst ? { ...f, desc: tekst, _srd: true } : { ...f, desc: '', _geenTekst: true };
    }),
  ]));
  const kaalGroep = (groep) => Object.fromEntries(Object.entries(groep || {}).map(([naam, def]) => [
    naam,
    {
      ...def,
      levels: kaalNiveaus(def.levels, naam),
      subclasses: def.subclasses
        ? Object.fromEntries(Object.entries(def.subclasses).map(([sn, sd]) => [sn, { ...sd, levels: kaalNiveaus(sd.levels) }]))
        : undefined,
    },
  ]));
  return {
    ...prog,
    classes:     kaalGroep(prog.classes),
    species:     kaalGroep(prog.species),
    backgrounds: kaalGroep(prog.backgrounds),
    feats:       prog.feats ? Object.fromEntries(Object.entries(prog.feats).map(([n, f]) => (
      srd[n] ? [n, { ...f, desc: srd[n], _srd: true }] : [n, { ...f, desc: '', _geenTekst: true }]
    ))) : undefined,
    gedeeld:     prog.gedeeld,
  };
}

module.exports = { SRD_ATTRIBUTIE, BRONNEN, DIR, lees, bronVoor, kaleProgressie, duurVoor, voorwerpVoor };
