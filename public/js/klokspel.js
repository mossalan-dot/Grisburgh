// De regels van de klok. Een klok is een slinger: het touw geeft hem elke keer een
// duwtje dezelfde kant op. Trek je mee als hij al die kant op gaat, dan slingert hij
// hoger; trek je tegen, dan rem je hem af. Pas hoog genoeg slaat de klepel aan. Dit
// bestand weet niets van een scherm; klok.js tekent het, en een toets kan echt luiden.
//
// `h` is de hoek in radialen: 0 hangt stil, positief is de kant waar het touw zakt.
export const W = 3.25, DUW = 1.08, AANSLAG = .8, TOP = 1.12, WRIJF = .085, RUST = .3;
const klem = (x, a, b) => Math.max(a, Math.min(b, x));
/** Hoe hard de klok door het laagste punt gaat als hij tot hoek `h` komt. */
const vaart = (h) => 2 * W * Math.sin(h / 2);

/** `nodig` is het aantal slagen; 0 is luiden voor je plezier. */
export function maakKlok(nodig = 3) {
  const K = { h: 0, v: 0, klepel: 0, touw: 0, geteld: 0, nodig, klaar: false, tijd: 0, wacht: 0, zwaai: 0, laatst: -9, auto: false, rem: false };
  /** Hoe hoog hij nu komt, uit zijn plek en zijn vaart samen. */
  K.hoogte = () => { const e = K.v * K.v / 2 + W * W * (1 - Math.cos(K.h)); return 2 * Math.asin(Math.min(1, Math.sqrt(e / 2) / W)); };
  /** Is dit het moment? Het touw zakt, of alles hangt nog stil. */
  K.nu = () => K.wacht <= 0 && (K.hoogte() < .1 || (K.v > .35 * vaart(K.hoogte()) && K.h < .55));
  /** Trek aan het touw. Geeft terug wat het deed: 'mee', 'tegen', of niets als je net trok. */
  K.trek = () => {
    if (K.wacht > 0) return ''; const mee = K.hoogte() < .1 || K.v > 0; K.wacht = RUST; K.touw = 1; K.rem = false;
    // Meetrekken heeft effect naar hoe goed het moment is: onderin het meest.
    K.v = mee ? Math.min(vaart(TOP), K.v + DUW * klem(1 - Math.max(0, K.h) * .7, .35, 1)) : K.v + DUW * .6; return mee ? 'mee' : 'tegen';
  };
  /** Zet hem alvast in beweging, voor wie het laat doen. */
  K.opgang = () => { K.auto = true; K.h = 0; K.v = vaart(.96); };
  /** Klaar: laat hem uitluiden, en tel weer vanaf nul. */
  K.opnieuw = (n, uitluiden = false) => { K.nodig = n; K.geteld = 0; K.klaar = false; K.auto = false; if (uitluiden) K.rem = true; };
  /** Een stap in de tijd: 'na' is een slag bij het uitluiden, 'slag' als de klepel aanslaat, 'keer' als hij te laag omdraait. */
  K.stap = (dt) => {
    let uit = ''; K.tijd += dt; K.wacht -= dt; K.touw = Math.max(0, K.touw - dt * 3.2);
    for (let n = Math.max(1, Math.ceil(dt / .004)), i = 0, s = dt / n; i < n; i++) {
      const was = K.v; K.v += (-W * W * Math.sin(K.h) - (K.rem ? .3 + .5 * (Math.abs(K.h) < .5 && K.hoogte() < .7) : WRIJF) * K.v) * s; K.h += K.v * s;
      if (was * K.v < 0 && Math.abs(K.h) > .06) { K.zwaai++; if (Math.abs(K.h) >= AANSLAG && K.tijd - K.laatst > .5) { K.laatst = K.tijd; uit = K.rem ? 'na' : 'slag'; if (!K.rem) K.geteld++; if (K.nodig && K.geteld >= K.nodig) K.klaar = true; } else uit = uit || 'keer'; }
    }
    // De klepel hangt los en komt overal net te laat.
    K.klepel += (K.h * 1.18 - K.klepel) * Math.min(1, dt * 9); if (K.auto && K.nu() && K.hoogte() < 1) K.trek(); return uit;
  };
  return K;
}
