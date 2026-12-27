// De looppas: hoe elk dier loopt, en of jij meeloopt. Dit weet niets van een scherm.
//
// Elke afdruk uit sporen.js heeft een gang: een rij stappen met een kant (-1 links, 1
// rechts, 0 met alles tegelijk) en hoeveel tellen je erna wacht. De eerste stap telt
// altijd. Daarna is een stap op de maat een hele, een stap naast de maat een halve, en
// een stap met de verkeerde poot is er geen. Zo kom je er altijd, alleen sneller als je meeloopt.

const L = -1, R = 1, A = 0;
/** `tel` is een tel in milliseconden, `rij` een lijst [kant, tellen tot de volgende]. */
export const GANG = {
  hond:      { naam: 'Draf', tel: 340, rij: [[L, 1], [R, 1]] },
  kat:       { naam: 'Sluipgang', tel: 520, rij: [[L, 1], [R, 1]], zacht: true },
  beer:      { naam: 'Zware stap', tel: 610, rij: [[L, 1], [R, 1]], zwaar: 1 },
  klein:     { naam: 'Trippelpas', tel: 250, rij: [[L, 1], [R, 1]], zacht: true },
  hand:      { naam: 'Op de knokkels', tel: 400, rij: [[L, 1], [R, 1]], zwaar: .5 },
  gespleten: { naam: 'Lichte draf', tel: 330, rij: [[L, 1], [R, 1]] },
  hoef:      { naam: 'Galop', tel: 210, rij: [[L, 1], [R, 1], [L, 2.4], [R, 1], [L, 1], [R, 2.4]], zwaar: .6 },
  rond:      { naam: 'Dreunende stap', tel: 740, rij: [[L, 1], [R, 1]], zwaar: 1.5 },
  vogel:     { naam: 'Vleugelslag', tel: 480, rij: [[A, 1]], zacht: true },
  klauw:     { naam: 'Jachtpas', tel: 300, rij: [[L, 1], [R, 1]], zwaar: .7 },
  hagedis:   { naam: 'Kruipgang', tel: 420, rij: [[L, 1], [R, 1]] },
  kikker:    { naam: 'Sprong', tel: 640, rij: [[A, 1]] },
  insect:    { naam: 'Gekriebel', tel: 240, rij: [[L, 1], [R, 1]], zacht: true },
  spin:      { naam: 'Acht poten', tel: 230, rij: [[L, 1], [R, 1], [L, 1], [R, 2]], zacht: true },
  krab:      { naam: 'Zijwaarts', tel: 300, rij: [[R, 1], [R, 2], [L, 1], [L, 2]] },
  slang:     { naam: 'Kronkel', tel: 560, rij: [[L, 1], [R, 1]], zacht: true },
  vin:       { naam: 'Staartslag', tel: 560, rij: [[L, 1], [R, 1]], zacht: true },
  arm:       { naam: 'Stuwing', tel: 700, rij: [[A, 1]], zacht: true },
};
export const STAPPEN = 10, RUIM = .36;

/** Eén loop van `n` stappen. `stap(kant, t)` geeft 'raak', 'half' of 'mis' terug. */
export function maakLoop(soort, n = STAPPEN) {
  const g = GANG[soort] || GANG.hond, bij = (i) => g.rij[i % g.rij.length]; let i = 0, laatst = null, ver = 0, raak = 0, totaal = 0;
  return {
    gang: g, n,
    /** Met welke kant de volgende stap moet, en wanneer (null zolang je nog niet loopt). */
    get kant() { return bij(i)[0]; }, get straks() { return laatst === null ? null : laatst + bij(i - 1)[1] * g.tel; }, get tussen() { return i ? bij(i - 1)[1] * g.tel : g.tel; },
    get i() { return i; }, get ver() { return Math.min(1, ver / n); }, get klaar() { return ver >= n; }, get zuiver() { return totaal ? raak / totaal : 0; },
    stap(kant, t) {
      if (ver >= n) return ''; const moet = bij(i)[0]; if (moet !== A && kant !== A && kant !== moet) { totaal++; return 'mis'; }
      const op = laatst === null || Math.abs((t - laatst) / (bij(i - 1)[1] * g.tel) - 1) <= RUIM; totaal++; if (op) raak++; ver += op ? 1 : .5; laatst = t; i++; return op ? 'raak' : 'half';
    },
  };
}
