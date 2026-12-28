// ════════════════════════════════════════════════════════════════════════════
//  OMSLAAN — een bladzijde die over de rug van het spreukenboek draait
// ════════════════════════════════════════════════════════════════════════════
// Het boek zelf verandert niet: er staan twee bladzijden en die worden in één
// keer met de nieuwe spreuk gevuld. Het blad dat je ziet draaien ligt er los
// bovenop en bestaat uit **kopieën**: op de voorkant de bladzijde die je
// verlaat, op de achterkant die waar je naartoe gaat. `backface-visibility`
// laat steeds één kant zien, precies zoals bij papier.
//
// Papier is geen plank. Een blad bestaat daarom uit stroken die aan elkaar
// scharnieren, elk met zijn eigen reep van de bladzijde: de buitenrand gaat
// voorop als je hem optilt en komt als laatste neer.
//
// Is het blad geland, dan gaan de kopieën weg en kijk je naar het echte boek.
// Klik je halverwege door, dan is dat ook meteen de uitweg: opruimen kan altijd.

const DUUR = 760, TUSSEN = 85, SPREIDING = 600;
const STAPPEN = 18, BUIGING = 62;

/** Hoeveel bladen draaien er mee? Eén per spreuk, en negen is "het hele boek". */
export const vellen = (afstand) => Math.max(1, Math.min(9, Math.abs(afstand)));

/** De hoek van het blad op tijd `t`: `u` is 0 aan de rug en 1 aan de buitenrand. */
export const hoek = (t, u, tot) => tot * t * t * (3 - 2 * t) + BUIGING * Math.sin(2 * Math.PI * t) * u;

// De omgeslagen hoekjes met de pijl zijn knoppen van het boek, want ze horen niet
// bij één spreuk. Maar het is het blad dat daar omkrult, dus op een kopie van de
// bladzijde gaan ze mee. Rechtop zitten ze allebei onderaan het rechterblad.
export const hoekjesVan = (rechts, staand) => (staand ? (rechts ? ['prev', 'next'] : []) : [rechts ? 'next' : 'prev']);

function kopie(el) {
  const k = el.cloneNode(true), boek = el.parentNode;
  const staand = getComputedStyle(boek).flexDirection === 'column';
  for (const h of hoekjesVan(el.classList.contains('sb-page-right'), staand)) {
    const knop = boek.querySelector(`:scope > .sb-hoek--${h}`);
    if (knop) k.append(knop.cloneNode(true));
  }
  k.removeAttribute('id');
  k.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));   // geen dubbele id's in de pagina
  // Een gekloond canvas is leeg: de verf van een schets nemen we zelf mee.
  const verf = el.querySelectorAll('canvas'); k.querySelectorAll('canvas').forEach((c, i) => { if (verf[i].width && verf[i].height) c.getContext('2d').drawImage(verf[i], 0, 0); });
  // De plaat van de nieuwe spreuk is op dit moment nog onderweg.
  const plaat = k.querySelector('.sb-left-img');
  if (plaat) plaat.onload = () => { plaat.style.display = 'block'; };
  return k;
}
const doos = (klas, ...in_) => { const d = document.createElement('div'); d.className = klas; d.append(...in_); return d; };

const reeks = (f) => Array.from({ length: STAPPEN + 1 }, (_, k) => f(k / STAPPEN));

/**
 * Eén blad van `n` stroken. `spil` is de kant waar het vastzit ('l' of 'r'),
 * `voor` en `achter` maken telkens een verse kopie (of null: kaal perkament),
 * `terug` speelt de beweging achterstevoren: dan komt het blad erbij.
 */
function vel({ n, breed, spil, voor, achter, oud, tot, z, terug, opties, speel }) {
  // Op hele pixels knippen, anders verspringt de tekst op elke naad.
  const x = (i) => Math.round(i * breed / n), d = spil === 'l' ? -1 : 1, tijd = (t) => (terug ? 1 - t : t);
  // Donker op zijn hoogtepunt: het licht valt van boven, een blad dat rechtop staat vangt niets.
  const donker = (i) => reeks(t => ({ opacity: Math.sin(Math.PI * Math.max(0, Math.min(180, hoek(tijd(t), i / n, tot))) / 180) ** 2.4 }));
  const kant = (i, maak, klas, reep, rug) => {
    const deel = maak ? doos('sb-omslag-deel', ...maak()) : doos('sb-omslag-deel sb-omslag-leeg');
    Object.assign(deel.style, { width: `${breed}px`, left: `${-reep}px` });
    // Twee verlopen die elkaar kruisen: zo loopt de schaduw van strook naar
    // strook door en zie je geen naden.
    const bij = doos(`sb-omslag-licht sb-omslag-licht--${rug}`), ver = doos(`sb-omslag-licht sb-omslag-licht--${rug === 'l' ? 'r' : 'l'}`);
    speel(bij, donker(i), opties); speel(ver, donker(i + 1), opties);
    return doos(`sb-omslag-kant ${klas}`, deel, bij, ver);
  };
  let binnen = null;
  for (let i = n - 1; i >= 0; i--) {
    const [heen, om] = spil === 'l' ? [x(i), breed - x(i + 1)] : [breed - x(i + 1), x(i)];
    const strook = doos(`sb-omslag-strook sb-omslag-strook--${spil}`,
      kant(i, voor, oud ? 'sb-omslag-oud' : '', heen, spil), kant(i, achter, 'sb-omslag-kant--achter', om, spil === 'l' ? 'r' : 'l'));
    strook.style.width = `${x(i + 1) - x(i)}px`;
    if (binnen) strook.append(binnen);
    speel(strook, reeks(t => {
      const h = i ? hoek(tijd(t), i / n, tot) - hoek(tijd(t), (i - 1) / n, tot) : hoek(tijd(t), 0, tot);
      return { transform: `rotateY(${(d * h).toFixed(2)}deg)${i ? '' : ` translateZ(${z}px)`}` };
    }), opties);
    binnen = strook;
  }
  return binnen;
}

/**
 * Sla om. `ververs()` vult het echte boek met de nieuwe spreuk; `richting` is 1
 * (verder) of -1 (terug), `aantal` hoeveel bladen er meegaan. Geeft een functie
 * die alles meteen laat landen, of null als er niets draait (minder beweging).
 */
export function slaOm({ boek, links, rechts, richting, aantal = 1, ververs, klaar }) {
  globalThis._hoor?.('blad', { aantal });
  if (!boek?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { ververs(); return null; }
  const verder = richting > 0;
  const staand = getComputedStyle(boek).flexDirection === 'column';
  // Hoeveel stroken? Een los blad mag soepel zijn; bij een heel boek vliegt het
  // te snel voorbij om dat te zien, en een telefoon heeft er dan genoeg aan.
  const n = aantal > 1 ? (staand ? 3 : 4) : 7, stap = Math.min(TUSSEN, SPREIDING / aantal);
  const gelezen = rechts.querySelector('.sb-right-content')?.scrollTop || 0;
  // De oude bladzijden zijn straks weg, dus daar zijn alle kopieën nu al van nodig.
  const oud = (...welke) => { const l = Array.from({ length: n }, () => welke.map(kopie)); return () => l.pop(); };
  const stil = staand ? (verder ? null : [kopie(links), kopie(rechts)]) : [kopie(verder ? links : rechts)];
  const oudVoor = staand ? (verder ? oud(links, rechts) : null) : oud(verder ? rechts : links);
  ververs();
  const nieuw = (...welke) => () => welke.map(kopie);

  const toneel = doos('sb-omslag' + (staand ? ' sb-omslag--staand' : ''));
  toneel.setAttribute('aria-hidden', 'true');
  Object.assign(toneel.style, { left: `${boek.offsetLeft}px`, top: `${boek.offsetTop}px`, width: `${boek.offsetWidth}px`, height: `${boek.offsetHeight}px` });
  const lopen = [];
  const speel = (el, frames, opties) => { const a = el.animate(frames, { duration: DUUR, easing: 'linear', fill: 'both', ...opties }); lopen.push(a); return a; };
  const totaal = DUUR + (aantal - 1) * stap;

  if (staand) {
    // Rechtop liggen de bladzijden onder elkaar: dan is het hele scherm één vel
    // dat langs de linkerrand omslaat. Terug komen de vellen er juist bij.
    if (stil) toneel.append(doos('sb-omslag-stil sb-omslag-stil--heel sb-omslag-oud', ...stil));
  } else {
    // Onder het draaiende blad ligt aan de ene kant al de nieuwe bladzijde (het
    // echte boek) en aan de andere nog de oude, tot het blad hem bedekt.
    toneel.append(doos(`sb-omslag-stil sb-omslag-stil--${verder ? 'l' : 'r'} sb-omslag-oud`, ...stil));
    // Het blad werpt zijn schaduw eerst waar het vandaan komt, dan waar het landt.
    const van = doos(`sb-omslag-schaduw sb-omslag-schaduw--${verder ? 'r' : 'l'}`), op = doos(`sb-omslag-schaduw sb-omslag-schaduw--${verder ? 'l' : 'r'}`);
    toneel.append(van, op);
    speel(van, [{ opacity: .85 }, { opacity: 0 }], { duration: totaal * .7 });
    speel(op, [{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: .7, offset: .72 }, { opacity: 0 }], { duration: totaal });
  }
  for (let i = 0; i < aantal; i++) {
    const eerste = i === 0, laatste = i === aantal - 1;
    const blad = vel({
      n, speel, opties: { delay: i * stap }, terug: staand && !verder, tot: staand ? 118 : 180,
      breed: boek.offsetWidth / (staand ? 1 : 2), spil: staand || verder ? 'l' : 'r',
      // Het bovenste blad is na het omslaan vanzelf het onderste, zoals in een
      // echt boek: `translateZ` ná de draai. Rechtop komt het nieuwe er bovenop.
      z: (staand && !verder ? 1 : -1) * (i + 1) * .6,
      voor: staand && !verder ? (laatste ? nieuw(links, rechts) : null) : (eerste ? oudVoor : null),
      achter: staand || !laatste ? null : nieuw(verder ? links : rechts), oud: eerste && !!oudVoor,
    });
    toneel.append(doos(`sb-omslag-blad sb-omslag-blad--${staand ? 'heel' : verder ? 'r' : 'l'}`, blad));
  }
  boek.parentNode.append(toneel);
  boek.classList.add('sb-book--draait');
  // Een kopie vergeet hoe ver je gelezen had.
  if (gelezen) toneel.querySelectorAll('.sb-omslag-oud .sb-right-content').forEach(x => { x.scrollTop = gelezen; });

  let weg = false;
  const af = () => { if (weg) return; weg = true; lopen.forEach(a => a.cancel()); toneel.remove(); boek.classList.remove('sb-book--draait'); klaar?.(); };
  // Een timer en geen `onfinish`: in een tabblad op de achtergrond loopt een
  // animatie niet, en dan bleef er een kopie over het boek liggen.
  setTimeout(af, totaal + 20);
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
  bak.append(toneel); boek.classList.add('sb-book--draait');
  let weg = false;
  const af = () => { if (weg) return; weg = true; lopen.forEach(a => a.cancel()); toneel.remove(); bak.classList.remove('sb-bak--dicht'); boek.classList.remove('sb-book--draait'); klaar?.(); };
  setTimeout(af, duur + 20);
  return af;
}
