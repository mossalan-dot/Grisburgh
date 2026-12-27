// De regels van de jacht: waar je doelwit zit, wanneer het verder loopt, en hoe
// rustig je moet kijken. Dit bestand weet niets van een scherm; jacht.js tekent
// het, en een toets kan het echt spelen.
//
// Alles op de x-as is gemeten in "beelden": 1 is de breedte van wat je tegelijk ziet.
export const BREED = 3.4, SPAN = 1.35, SCHRIK = 1.15;
const klem = (x, a, b) => Math.max(a, Math.min(b, x));

/**
 * `toeval` geeft getallen van 0 tot 1. `vorm` is hoogte gedeeld door breedte van het
 * beeld: de ring is een vast deel van de hoogte, dus op een smal scherm is hij breder.
 */
export function maakJacht(toeval, vorm = .7) {
  const n = 7, plekken = Array.from({ length: n }, (_, i) => ({ x: .4 + (BREED - .8) * (i + .5) / n + (toeval() - .5) * .16, y: (toeval() - .5) }));
  const S = { plekken, breed: BREED, vorm, kijk: 0, mik: 0, snel: 0, focus: 0, onraad: 0, klaar: false, tijd: 0 };
  const links = toeval() < .5, begin = links ? 0 : n - 1, ver = links ? n - 1 - ((toeval() * 2) | 0) : (toeval() * 2) | 0;
  S.kijk = S.mik = plekken[begin].x;
  const prooi = S.prooi = { i: ver, x: plekken[ver].x, y: plekken[ver].y, kant: links ? 1 : -1, loopt: 0, rust: 5 + toeval() * 3, open: .3 };
  S.kijk = S.mik = klem(S.kijk, .5, BREED - .5);
  // Zijn spoor: van waar jij staat naar waar hij zit. Elke keer dat hij verhuist komt er een stuk bij.
  S.spoor = [{ van: S.kijk, naar: prooi.x }];
  let ritsel = 1.2;
  /** Hoe breed de ring is, in beelden. */
  S.tol = () => .12 * S.vorm;
  S.af = () => prooi.x - S.kijk;
  S.ziet = () => Math.abs(S.af()) < .56;
  /** Kijk opzij. Je mikpunt springt, je blik loopt er achteraan. */
  S.schuif = (d) => { S.mik = klem(S.mik + d, .5, BREED - .5); };
  const naar = (i, vaart) => { i = klem(i, 0, n - 1); if (i === prooi.i) return; prooi.van = prooi.i; prooi.i = i; prooi.kant = plekken[i].x > prooi.x ? 1 : -1; prooi.loopt = vaart; S.spoor.push({ van: prooi.x, naar: plekken[i].x }); if (S.spoor.length > 5) S.spoor.shift(); };
  /** Een stap in de tijd. Geeft terug wat er gebeurde: 'ritsel', 'loopt', 'staat', 'vlucht' of 'raak'. */
  S.stap = (dt) => {
    S.tijd += dt; const was = S.kijk; S.kijk += (S.mik - S.kijk) * Math.min(1, dt * 9); S.snel = dt ? Math.abs(S.kijk - was) / dt : 0;
    if (S.klaar) { prooi.open = Math.min(1, prooi.open + dt * 2); return null; }
    let uit = null;
    if (prooi.loopt) {
      const p = plekken[prooi.i], d = p.x - prooi.x, stuk = prooi.loopt * dt;
      if (Math.abs(d) <= stuk) { prooi.x = p.x; prooi.loopt = 0; prooi.rust = 3.4 + toeval() * 3.6; uit = 'staat'; } else { prooi.x += Math.sign(d) * stuk; prooi.y += (p.y - prooi.y) * Math.min(1, dt * 2); }
    } else {
      prooi.rust -= dt; ritsel -= dt;
      if (ritsel <= 0) { ritsel = 1.5 + toeval() * 1.4; uit = 'ritsel'; }
      // Heb je hem bijna, dan blijft hij staan: hij spitst zijn oren.
      if (prooi.rust <= 0 && S.focus < .3) { const k = prooi.i === 0 ? 1 : prooi.i === n - 1 ? -1 : toeval() < .5 ? 1 : -1; naar(prooi.i + k, .2); uit = 'loopt'; }
    }
    prooi.open += ((prooi.loopt ? 1 : .3) - prooi.open) * Math.min(1, dt * 4);
    // Wild zwaaien vlakbij hoort en ziet hij.
    const af = Math.abs(S.af());
    if (af < .5 && S.snel > SCHRIK) S.onraad += (S.snel - SCHRIK) * dt * .95; else S.onraad = Math.max(0, S.onraad - dt * .3);
    if (S.onraad >= 1) { S.onraad = 0; S.focus = 0; naar(prooi.x > BREED / 2 ? prooi.i - 3 : prooi.i + 3, .75); return 'vlucht'; }
    if (af < S.tol()) S.focus = Math.min(1, S.focus + dt / SPAN); else S.focus = Math.max(0, S.focus - dt * 1.1);
    if (S.focus >= 1) { S.klaar = true; prooi.loopt = 0; S.onraad = 0; return 'raak'; }
    return uit;
  };
  /** Zet het doelwit vast in beeld: het teken staat er al, of de tafel kijkt mee. */
  S.gevonden = () => { S.klaar = true; prooi.loopt = 0; prooi.open = 1; S.kijk = S.mik = klem(prooi.x, .5, BREED - .5); };
  return S;
}
