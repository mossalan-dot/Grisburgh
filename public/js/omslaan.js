// ════════════════════════════════════════════════════════════════════════════
//  OMSLAAN — een bladzijde die over de rug van het spreukenboek draait
// ════════════════════════════════════════════════════════════════════════════
// Het boek zelf verandert niet: er staan twee bladzijden en die worden in één
// keer met de nieuwe spreuk gevuld. Het blad dat je ziet draaien ligt er los
// bovenop en bestaat uit **kopieën**: op de voorkant de bladzijde die je
// verlaat, op de achterkant die waar je naartoe gaat. `backface-visibility`
// laat steeds één kant zien, precies zoals bij papier.
//
// Is het blad geland, dan gaan de kopieën weg en kijk je naar het echte boek.
// Klik je halverwege door, dan is dat ook meteen de uitweg: opruimen kan altijd.

const DUUR = 640, TUSSEN = 85;

/** Hoeveel bladen draaien er mee? Een buur is één blad, een sprong hooguit drie. */
export const vellen = (afstand) => Math.max(1, Math.min(3, Math.ceil(Math.abs(afstand) / 2)));

function kopie(el) {
  const k = el.cloneNode(true);
  k.removeAttribute('id');
  k.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));   // geen dubbele id's in de pagina
  // Een kopie vergeet hoe ver je gelezen had.
  const van = el.querySelector('.sb-right-content'), naar = k.querySelector('.sb-right-content');
  if (van && naar) requestAnimationFrame(() => { naar.scrollTop = van.scrollTop; });
  // De plaat van de nieuwe spreuk is op dit moment nog onderweg.
  const plaat = k.querySelector('.sb-left-img');
  if (plaat) plaat.onload = () => { plaat.style.display = 'block'; };
  return k;
}
const doos = (klas, ...in_) => { const d = document.createElement('div'); d.className = klas; d.append(...in_); return d; };

/**
 * Sla om. `ververs()` vult het echte boek met de nieuwe spreuk; `richting` is 1
 * (verder) of -1 (terug). Geeft een functie die het blad meteen laat landen, of
 * null als er niets draait (minder beweging).
 */
export function slaOm({ boek, links, rechts, richting, aantal = 1, ververs, klaar }) {
  if (!boek?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { ververs(); return null; }
  const verder = richting > 0;
  const staand = getComputedStyle(boek).flexDirection === 'column';
  const oudL = kopie(links), oudR = kopie(rechts);
  ververs();
  const nwL = kopie(links), nwR = kopie(rechts);

  const toneel = doos('sb-omslag' + (staand ? ' sb-omslag--staand' : ''));
  toneel.setAttribute('aria-hidden', 'true');
  Object.assign(toneel.style, { left: `${boek.offsetLeft}px`, top: `${boek.offsetTop}px`, width: `${boek.offsetWidth}px`, height: `${boek.offsetHeight}px` });
  const lopen = [];
  const speel = (el, frames, opties) => { const a = el.animate(frames, { duration: DUUR, easing: 'cubic-bezier(.42,.02,.3,1)', fill: 'both', ...opties }); lopen.push(a); return a; };

  if (staand) {
    // Rechtop liggen de bladzijden onder elkaar: dan is het hele scherm één vel
    // dat langs de linkerrand omslaat. Terug komt het vel er juist bij.
    const vel = verder ? doos('sb-omslag-vel', oudL, oudR) : doos('sb-omslag-vel', nwL, nwR);
    if (!verder) toneel.append(doos('sb-omslag-vel', oudL, oudR));
    const licht = doos('sb-omslag-licht'); vel.append(licht); toneel.append(vel);
    const open = { transform: 'rotateY(-104deg) skewY(-5deg)' }, dicht = { transform: 'rotateY(0deg) skewY(0deg)' };
    speel(vel, verder ? [dicht, open] : [open, dicht]);
    speel(licht, verder ? [{ opacity: 0 }, { opacity: .7 }] : [{ opacity: .7 }, { opacity: 0 }]);
  } else {
    // Onder het draaiende blad ligt aan de ene kant al de nieuwe bladzijde (het
    // echte boek) en aan de andere nog de oude, tot het blad hem bedekt.
    toneel.append(doos(`sb-omslag-stil sb-omslag-stil--${verder ? 'l' : 'r'}`, verder ? oudL : oudR));
    const schaduw = doos(`sb-omslag-schaduw sb-omslag-schaduw--${verder ? 'r' : 'l'}`); toneel.append(schaduw);
    speel(schaduw, [{ opacity: .8 }, { opacity: 0 }]);
    for (let i = 0; i < aantal; i++) {
      const voor = i === 0 ? (verder ? oudR : oudL) : doos('sb-omslag-leeg');
      const achter = i === aantal - 1 ? (verder ? nwL : nwR) : doos('sb-omslag-leeg');
      const lv = doos('sb-omslag-licht'), la = doos('sb-omslag-licht');
      const blad = doos(`sb-omslag-blad sb-omslag-blad--${verder ? 'r' : 'l'}`,
        doos('sb-omslag-kant', voor, lv), doos('sb-omslag-kant sb-omslag-kant--achter', achter, la));
      toneel.append(blad);
      // `translateZ` ná de draai: het bovenste blad rechts is na het omslaan
      // vanzelf het onderste links, zoals in een echt boek.
      const z = `translateZ(${-(i + 1) * 0.6}px)`, d = verder ? -1 : 1, start = { delay: i * TUSSEN };
      speel(blad, [
        { transform: `rotateY(0deg) skewY(0deg) ${z}` },
        { transform: `rotateY(${d * 90}deg) skewY(${d * 4}deg) ${z}`, offset: .5 },
        { transform: `rotateY(${d * 180}deg) skewY(0deg) ${z}` },
      ], start);
      speel(lv, [{ opacity: 0 }, { opacity: .85, offset: .5 }, { opacity: .85 }], start);
      speel(la, [{ opacity: .85 }, { opacity: .85, offset: .5 }, { opacity: 0 }], start);
    }
  }
  boek.parentNode.append(toneel);

  let weg = false;
  const af = () => { if (weg) return; weg = true; lopen.forEach(a => a.cancel()); toneel.remove(); klaar?.(); };
  // Een timer en geen `onfinish`: in een tabblad op de achtergrond loopt een
  // animatie niet, en dan bleef er een kopie over het boek liggen.
  setTimeout(af, DUUR + (staand ? 0 : (aantal - 1) * TUSSEN) + 20);
  return af;
}

/**
 * Sla het boek open: de kaft draait over de rug, met de linkerbladzijde aan zijn
 * binnenkant. Zolang hij draait bestaat er links nog geen boek (`sb-bak--dicht`
 * knipt die helft weg); dicht ligt het boek in het midden van het scherm en het
 * schuift naar rechts terwijl het opengaat.
 */
export function slaOpen({ boek, links, kaft, klaar }) {
  if (!boek?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  const bak = boek.parentNode, staand = getComputedStyle(boek).flexDirection === 'column';
  const duur = staand ? 620 : 820, opties = { duration: duur, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' };
  const toneel = doos('sb-omslag' + (staand ? ' sb-omslag--staand' : ''));
  toneel.setAttribute('aria-hidden', 'true');
  Object.assign(toneel.style, { left: `${boek.offsetLeft}px`, top: `${boek.offsetTop}px`, width: `${boek.offsetWidth}px`, height: `${boek.offsetHeight}px` });
  const lopen = [];
  if (staand) {
    const vel = doos('sb-omslag-vel', kaft); toneel.append(vel);
    lopen.push(vel.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-104deg) skewY(-5deg)' }], opties));
  } else {
    const licht = doos('sb-omslag-licht');
    const blad = doos('sb-omslag-blad sb-omslag-blad--r', doos('sb-omslag-kant', kaft), doos('sb-omslag-kant sb-omslag-kant--achter', kopie(links), licht));
    toneel.append(blad); bak.classList.add('sb-bak--dicht');
    lopen.push(blad.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }], opties),
      licht.animate([{ opacity: .9 }, { opacity: .9, offset: .5 }, { opacity: 0 }], opties),
      bak.animate([{ transform: 'translateX(-25%)' }, { transform: 'none' }], opties));
  }
  bak.append(toneel);
  let weg = false;
  const af = () => { if (weg) return; weg = true; lopen.forEach(a => a.cancel()); toneel.remove(); bak.classList.remove('sb-bak--dicht'); klaar?.(); };
  setTimeout(af, duur + 20);
  return af;
}
