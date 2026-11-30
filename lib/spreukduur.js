// ════════════════════════════════════════════════════════════════════════════
//  HOE LANG BLIJFT HET ER?
// ════════════════════════════════════════════════════════════════════════════
// Een spreuk die een voorwerp of een metgezel achterlaat, laat dat niet voor
// altijd achter. Hoe lang staat in de bron, in het veld `duration` — en dat
// veld is verrassend netjes: over 544 spreuken staan er **36 verschillende
// waarden**, en het verschil zit vooral in schrijfwijze ("8 Hours",
// "Concentration up to 10 minutes", "Concentration, up to1 minute",
// "Until Dispelled"). Dus valt het te lezen, net zoals `lib/materiaal.js`
// uit de componenten haalt wát een spreuk kost en of het verbruikt wordt.
//
// **Gerekend in rondes, niet in turns.** Een *ronde* is de zes seconden
// waarin iedereen één keer aan zet is geweest; een *turn* is de beurt van
// één deelnemer. Er zitten dus zoveel turns in een ronde als er deelnemers
// zijn, en wie turns telt maakt elke duur een factor zes tot acht te kort.
// Het gevecht houdt de juiste teller al bij (`combat.round`), en
// `_aftellenTik()` telt daar al iets per nieuwe ronde af.
//
// **Wat dit níét weet, en met opzet.** De duur van de *spreuk* is niet de duur
// van het *ding*. Find Familiar staat op "Instantaneous" en die familiar
// blijft tot je hem wegstuurt; Create Food and Water is ook instantaan,
// terwijl het voedsel na 24 uur bederft — dat staat in de lopende tekst, niet
// in dit veld. Daarom is alles hier een **voorstel** dat de DM overschrijft,
// precies zoals een percentage in deze app altijd een voorgevuld veld is en
// nooit een eindoordeel.

const RONDE_SEC = 6;
const PER = {            // hoeveel rondes zit er in een eenheid
  round:  1,
  minute: 10,            // 60 s / 6
  hour:   600,
  day:    14400,
};
// Een korte rust is een uur, een lange acht. Dat zijn de enige twee klokken
// die de app buiten een gevecht heeft — hoeveel tijd er aan tafel verstrijkt
// weet hij niet.
const KORTE_RUST = PER.hour;
const LANGE_RUST = PER.hour * 8;

const WOORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
                seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };

// De ruis eruit: hoofdletters, dubbele spaties, een punt op het eind, en de
// twee plakfouten die in de bron staan ("up to1", "concentration up to").
function normaliseer(ruw) {
  return String(ruw || '')
    .replace(/\s+/g, ' ')
    .replace(/\.\s*$/, '')
    .trim()
    .toLowerCase();
  // Géén reparatie van "up to1 minute" of de ontbrekende komma in
  // "concentration up to": de getalregex hieronder kijkt niet naar "up to" en
  // de Concentration-vlag niet naar de komma, dus die schrijffouten lopen er
  // vanzelf door. Nagekeken met een kanarie — die ging niet af, en dat betekende
  // hier niet een zwakke toets maar twee regels die niets deden.
}

function getalUit(woord) {
  const n = WOORD[woord] ?? Number(woord);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// ── De lezer ────────────────────────────────────────────────────────────────
// Geeft terug:
//   rondes        hoeveel rondes het duurt, of null als het niet in tijd staat
//   concentratie  eindigt het zodra de Concentration eraf gaat?
//   tot           'rondes' | 'opheffing' | 'niets' | 'onbekend'
//   tekst         de genormaliseerde bronwaarde, voor als je het wil tonen
//
// `tot: 'niets'` is "Instantaneous": de spreuk zelf duurt niet. Wat hij
// achterlaat kan er wél nog zijn, en juist dát weet dit veld niet — vandaar
// een eigen waarde en niet gewoon `rondes: 0`.
function duurUit(duration) {
  const tekst = normaliseer(duration);
  const leeg = { rondes: null, concentratie: false, tot: 'onbekend', tekst };
  if (!tekst || tekst === 'special') return leeg;
  if (tekst === 'instantaneous') return { ...leeg, rondes: 0, tot: 'niets' };
  if (/^until dispelled/.test(tekst)) return { ...leeg, tot: 'opheffing' };

  const concentratie = /^concentration/.test(tekst);
  const m = tekst.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s*(round|minute|hour|day)s?\b/);
  if (!m) return { ...leeg, concentratie };
  const n = getalUit(m[1]);
  if (n === null) return { ...leeg, concentratie };
  return { rondes: n * PER[m[2]], concentratie, tot: 'rondes', tekst };
}

// ── Wat je ermee kunt zeggen ────────────────────────────────────────────────
// Overleeft dit een rust? Alleen "zeker niet" is een antwoord dat de app mag
// geven; "zeker wel" bestaat hier niet, want hij weet niet hoeveel tijd er
// tussen twee rusten omgaat. Drie uitkomsten dus, en de derde is eerlijk:
//   false   → weg (de duur is korter dan de rust zelf)
//   null    → dat weet de app niet
function overleeftRust(d, soort = 'lang') {
  if (!d || d.rondes === null) return null;
  if (d.tot === 'niets') return null;          // de spreuk duurt niet; het ding misschien wel
  const rust = soort === 'kort' ? KORTE_RUST : LANGE_RUST;
  return d.rondes <= rust ? false : null;
}

// Past het binnen één gevecht? Tien minuten is honderd rondes, en een gevecht
// aan tafel is korter — dus hier is "ja" wél een antwoord.
function binnenEenGevecht(d) {
  return !!d && d.rondes !== null && d.rondes > 0 && d.rondes <= 10 * PER.minute;
}

// Een voorstel voor het bestaande veld `verdwijnt` op een naslagkaart, dat nu
// twee waarden kent ('gevecht', 'rust'). Dat veld is **in geen enkele van de
// 25 metgezellen ingevuld** — de machinerie hangt er, aan beide momenten, en
// heeft geen data. Dit vult hem, en de DM mag hem overschrijven.
// Let op: de afbeelding is grover dan de werkelijkheid. Een Shadow Blade van
// tien rondes haalt het einde van het gevecht niet; 'gevecht' betekent hier
// dus "uiterlijk tot het gevecht uit is", en `rondes` zegt het precieze.
function voorstelVerdwijnt(d) {
  if (!d) return null;
  // "tot iemand hem opheft" heeft geen getal, en de takken hieronder eisen er
  // een — dus die valt vanzelf op null uit. Een eigen uitstap ervoor leek
  // netter maar was onbereikbaar; de kanarie wees dat aan.
  if (binnenEenGevecht(d)) return 'gevecht';
  if (d.rondes !== null && d.rondes > 0 && d.rondes <= LANGE_RUST) return 'rust';
  return null;                                        // de app weet het niet
}

// Hoe je het aan tafel opschrijft. Geen uitleg, alleen de maat — de uitleg
// hoort in het boekje.
function duurTekst(d) {
  if (!d) return '';
  if (d.tot === 'opheffing') return 'tot iemand hem opheft';
  if (d.tot === 'onbekend')  return '';
  if (d.tot === 'niets')     return 'de spreuk zelf duurt niet';
  const r = d.rondes;
  const basis = r < PER.minute ? `${r} ${r === 1 ? 'ronde' : 'rondes'}`
    : r < PER.hour   ? `${r / PER.minute} min (${r} rondes)`
    : r < PER.day    ? `${r / PER.hour} uur`
    : `${r / PER.day} ${r === PER.day ? 'dag' : 'dagen'}`;
  return d.concentratie ? `${basis}, en zolang je Concentration houdt` : basis;
}

module.exports = {
  RONDE_SEC, PER, KORTE_RUST, LANGE_RUST,
  normaliseer, duurUit, overleeftRust, binnenEenGevecht, voorstelVerdwijnt, duurTekst,
};
