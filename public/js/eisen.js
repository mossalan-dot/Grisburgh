// ── Wat een feat van je vraagt ──────────────────────────────────────────────
// Een prerequisite stond als vrije tekst op een feat, en dat kwam niet verder
// dan een tooltip. **Het probleem is niet dat tekst lelijk is, maar dat de
// komma er twee tegengestelde dingen betekent:**
//
//   "Intelligence, Wisdom of Charisma 13"  →  één van deze drie   (een keuze)
//   "Strength 13, Shield training"         →  deze twee allebei   (twee eisen)
//
// Zelfde teken, omgekeerde betekenis. Elke parser die daarop gokt zit bij een
// van de twee groepen fout, en dat merk je pas aan tafel. Daarom is een eis
// hier een **lijst OF-groepen**: alles in de lijst moet gelden, en binnen een
// groep mag je kiezen.
//
//   eisen: [ [ {soort:'ability', ab:'int', min:13},
//              {soort:'ability', ab:'wis', min:13},
//              {soort:'ability', ab:'cha', min:13} ] ]        ← één van de drie
//   eisen: [ [ {soort:'ability', ab:'str', min:13} ],
//            [ {soort:'training', wat:'Shields'} ] ]          ← allebei
//
// **De laatste soort is de belangrijkste: `tekst`.** Wat we niet kunnen
// ontleden blijft een zin en gedraagt zich precies zoals het veld altijd deed.
// Daardoor is dit geen migratie met risico — `vereist` blijft bestaan en wordt
// bij het lezen omgezet.
//
// En de huisregel: **voorrekenen, niet blokkeren.** Niets hier weigert iets.
// `standVan()` geeft drie antwoorden — ja, nee, en *dat weten we niet* — en die
// derde is net zo belangrijk als de eerste twee: de uitzonderingen zijn in 5e
// eerder regel dan uitzondering (een feat uit een background, een variant, een
// DM die iets toestaat), en een rood kruis dat vaak genoeg fout zit ga je
// wantrouwen.
//
// Eigen bestand om dezelfde reden als `ac-rekenen.js`: het is pure rekenkunde,
// vier schermen hebben het nodig (het Heldenboek, de tijdlijn van de speler, de
// personagemaker en de aansluit-afleiding), en in een closure valt er niets aan
// te toetsen.

export const AB_NAAM = { str: 'Strength', dex: 'Dexterity', con: 'Constitution',
                         int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
const AB_SLEUTEL = Object.fromEntries(Object.entries(AB_NAAM).map(([k, v]) => [v.toLowerCase(), k]));

export const TRAINING = ['Light', 'Medium', 'Heavy', 'Shields'];

// **"Geen eis" is geen eis.** Zestien van de 51 feats in het meegeleverde
// koppelbestand droegen die woorden letterlijk — een leeg veld dat is
// uitgeschreven. De data is opgeschoond, maar de regel blijft staan: een DM
// tikt het net zo goed zelf in, en dan hoort het veld leeg te zijn.
const GEEN = /^\s*(geen(\s+eis(en)?)?|niets|n\.?v\.?t\.?|none|[-–—])\s*$/i;

// Een level is het enige dat als getal apart stond (`vereistLevel`). Hij mag
// ook in de tekst staan; dan wint de tekst, want die schreef de DM zelf.
const LEVEL = /(?:^|[,;·]\s*)level\s*(\d{1,2})\s*(?=$|[,;·])/i;

const leeg = (t) => !String(t || '').trim() || GEEN.test(String(t));

// ── Van tekst naar structuur ───────────────────────────────────────────────
// Eén deel van een eis. Herkent hij het niet, dan wordt het `tekst` — en dat
// is geen fout maar de bedoeling.
function deelUit(deel) {
  const t = String(deel || '').trim();
  if (!t) return null;

  // "Strength 13", "Dexterity 13"
  const ab = t.match(/^([A-Za-z]+)\s+(\d{1,2})$/);
  if (ab && AB_SLEUTEL[ab[1].toLowerCase()]) {
    return { soort: 'ability', ab: AB_SLEUTEL[ab[1].toLowerCase()], min: Number(ab[2]) };
  }
  // "Light armor training", "Shield training", "Medium armor"
  const tr = t.match(/^(light|medium|heavy|shield)s?\b.*\btraining$|^(light|medium|heavy|shield)s?\s+armor$/i);
  if (tr) {
    const woord = (tr[1] || tr[2]).toLowerCase();
    return { soort: 'training', wat: woord === 'shield' ? 'Shields' : woord[0].toUpperCase() + woord.slice(1) };
  }
  // "Een spellcasting- of pact magic-feature"
  if (/spellcasting|pact magic/i.test(t)) return { soort: 'caster' };
  // "Level 4" — alleen als het er op zichzelf staat.
  const lv = t.match(/^level\s*(\d{1,2})$/i);
  if (lv) return { soort: 'level', min: Number(lv[1]) };

  return { soort: 'tekst', tekst: t };
}

// **Een OF-groep splitsen.** "Intelligence, Wisdom of Charisma 13" is één
// groep van drie, en de drempel (13) staat maar één keer — achteraan. Dus
// splitsen we eerst op het woord "of" en de komma's die ervóór staan, en
// dragen we het getal van het laatste deel terug naar de delen zonder getal.
// Zonder dat laatste wordt "Intelligence" een `tekst`-eis en rekent de app
// niets voor bij zes van de feats die een eis hébben.
function groepUit(stuk) {
  const delen = String(stuk).split(/\s*\bof\b\s*|\s*,\s*(?=[^,]*\bof\b)/i)
    .map(x => x.trim()).filter(Boolean);
  // **Dezelfde eis twee keer is één eis.** "Een spellcasting- of pact
  // magic-feature" splitst op dat "of" in twee stukken die allebei `caster`
  // opleveren; zonder ontdubbelen staat er in beeld "… of …" met twee keer
  // hetzelfde.
  const gezien = new Set();
  const uit = delen.map(deelUit).filter(e => {
    if (!e) return false;
    const sleutel = JSON.stringify(e);
    if (gezien.has(sleutel)) return false;
    gezien.add(sleutel);
    return true;
  });
  const metGetal = uit.find(e => e.soort === 'ability' && e.min);
  if (metGetal) {
    for (let i = 0; i < uit.length; i++) {
      const e = uit[i];
      if (e.soort !== 'tekst') continue;
      const sl = AB_SLEUTEL[e.tekst.toLowerCase()];
      if (sl) uit[i] = { soort: 'ability', ab: sl, min: metGetal.min };
    }
  }
  return uit;
}

/**
 * De eisen van een feat, als lijst OF-groepen.
 * @param it  het item of de koppeling: `{eisen?, vereist?, vereistLevel?}`
 * @returns   `{ eisen: [[deel, …], …], level: number, rest: string }`
 *            `level` en `rest` zijn er voor de penningenhoek, die het
 *            minimumlevel apart toont van de rest van de eis.
 */
export function eisenUit(it) {
  if (!it) return { eisen: [], level: 0, rest: '' };
  // Staat er een structuur, dan is dát de waarheid; de tekst is dan hoogstens
  // nog wat er ooit stond.
  if (Array.isArray(it.eisen) && it.eisen.length) {
    const eisen = it.eisen.map(g => (Array.isArray(g) ? g : [g])).filter(g => g.length);
    const lvl = eisen.find(g => g.length === 1 && g[0].soort === 'level');
    return {
      eisen,
      level: Number(lvl?.[0]?.min) || Number(it.vereistLevel) || 0,
      rest: eisen.filter(g => g !== lvl).map(groepTekst).join(', '),
    };
  }

  let tekst = leeg(it.vereist) ? '' : String(it.vereist).trim();
  let level = Number(it.vereistLevel) || 0;
  const m = tekst.match(LEVEL);
  if (m) {
    level = Number(m[1]);
    tekst = (tekst.slice(0, m.index) + tekst.slice(m.index + m[0].length))
      .replace(/^\s*[,;·]\s*|\s*[,;·]\s*$/g, '').trim();
  }

  // Wat overblijft is een EN-lijst van OF-groepen. Een komma scheidt alleen
  // EN-eisen als er geen "of" achteraan in datzelfde stuk staat — zie de
  // toelichting bovenaan.
  const eisen = [];
  if (level) eisen.push([{ soort: 'level', min: level }]);
  for (const stuk of tekst.split(/\s*,\s*(?![^,]*\bof\b)/i)) {
    const groep = groepUit(stuk);
    if (groep.length) eisen.push(groep);
  }
  return { eisen, level, rest: tekst };
}

// ── Van structuur naar woorden ─────────────────────────────────────────────
export function deelTekst(e) {
  switch (e?.soort) {
    case 'ability':  return `${AB_NAAM[e.ab] || e.ab} ${e.min}`;
    case 'training': return e.wat === 'Shields' ? 'Shield training' : `${e.wat} armor training`;
    case 'caster':   return 'een spellcasting- of pact magic-feature';
    case 'level':    return `level ${e.min}`;
    case 'class':    return e.naam;
    case 'subclass': return e.naam;
    case 'species':  return e.naam;
    case 'feat':     return `de feat ${e.naam}`;
    default:         return String(e?.tekst || '');
  }
}
// **Een gedeelde drempel noem je één keer.** Het boek schrijft "Intelligence,
// Wisdom of Charisma 13", niet "Intelligence 13 of Wisdom 13 of Charisma 13" —
// en wie de eis in de editor naast de brontekst legt moet hetzelfde lezen.
export function groepTekst(groep) {
  const g = groep || [];
  const abs = g.filter(e => e?.soort === 'ability');
  if (g.length > 1 && abs.length === g.length && new Set(abs.map(e => e.min)).size === 1) {
    const namen = abs.map(e => AB_NAAM[e.ab] || e.ab);
    const laatste = namen.pop();
    return `${namen.join(', ')} of ${laatste} ${abs[0].min}`;
  }
  return g.map(deelTekst).join(' of ');
}
export const eisenTekst = (eisen) => (eisen || []).map(groepTekst).join(', ');

// ── Voorrekenen ────────────────────────────────────────────────────────────
// Drie antwoorden: `true` (haalt het), `false` (haalt het niet) en `null`
// (dat weten we niet). Die derde is geen gemakzucht: een `tekst`-eis kunnen we
// per definitie niet narekenen, en dan is zwijgen beter dan gokken.
//
// `profiel` is het spelersblad zoals het in `playerProfiles` staat.
// `kennis` levert wat niet op het blad staat: `armorVan(klasse)` en
// `castVan(klasse)` uit `klasse-basis.json`.
const getal = (x) => { const n = parseInt(x, 10); return Number.isFinite(n) ? n : null; };
const norm  = (s) => String(s || '').trim().toLowerCase();

function klassenVan(profiel) {
  return [profiel?.klasse, profiel?.multiKlasse].map(norm).filter(Boolean);
}

export function standVan(e, profiel, kennis = {}) {
  if (!profiel) return null;
  switch (e?.soort) {
    case 'ability': {
      const v = getal(profiel[e.ab]);
      return v === null ? null : v >= Number(e.min);
    }
    case 'level': {
      // Het personagelevel, niet het klasselevel: een feat kies je op je
      // eigen level, ook als je hem in je tweede class haalt.
      const v = getal(profiel.level);
      return v === null ? null : v >= Number(e.min);
    }
    case 'training': {
      // **Allebei tellen mee, niet het een óf het ander.** Een training komt
      // meestal van je class, maar net zo goed van een feat, een background
      // of omdat de DM hem gaf — en dat laatste staat op het blad. Dus is dit
      // de optelsom; alleen als er nergens iets staat is het antwoord
      // onbekend in plaats van nee.
      const eigen = norm(profiel.armorProfs);
      const uitKlasse = klassenVan(profiel)
        .map(k => norm(kennis.armorVan?.(k))).filter(Boolean).join(', ');
      const alles = [eigen, uitKlasse].filter(Boolean).join(', ');
      if (!alles) return null;
      if (/\ball\b|\balle\b/.test(alles)) return true;
      return alles.includes(norm(e.wat)) || alles.includes(norm(e.wat).replace(/s$/, ''));
    }
    case 'caster': {
      // Een Spell Save DC op het blad is het hardste bewijs dat iemand cast;
      // anders de class. Een Eldritch Knight cast zonder dat zijn class dat
      // doet, en die heeft wél een DC.
      if (profiel.spellSaveDC || profiel.spellAttackBonus) return true;
      const klassen = klassenVan(profiel);
      if (!klassen.length) return null;
      const weet = klassen.map(k => kennis.castVan?.(k));
      if (weet.some(Boolean)) return true;
      return weet.every(x => x !== undefined) ? false : null;
    }
    case 'class':
    case 'subclass': {
      const mijn = e.soort === 'class' ? klassenVan(profiel)
        : [profiel.subclass, profiel.multiSubclass].map(norm).filter(Boolean);
      return mijn.length ? mijn.includes(norm(e.naam)) : null;
    }
    case 'species': {
      // Het veld heet `origin`; `ras` is de oude naam en staat nog op één
      // profiel in Grisburgh. Een scan op alleen `ras` vindt er dus niets.
      const mijn = norm(profiel.origin || profiel.ras);
      return mijn ? mijn.includes(norm(e.naam)) : null;
    }
    case 'feat': {
      const gekozen = Object.values(kennis.feats || {}).map(norm);
      return gekozen.length ? gekozen.includes(norm(e.naam)) : null;
    }
    default: return null;   // `tekst` — dit valt niet na te rekenen.
  }
}

// Een OF-groep: haalt één van de delen het, dan de groep. Weet er geen enkele
// het zeker en is er één onbekend, dan is de groep onbekend — niet afgewezen.
export function groepStand(groep, profiel, kennis) {
  const standen = (groep || []).map(e => standVan(e, profiel, kennis));
  if (standen.some(s => s === true)) return true;
  if (standen.some(s => s === null)) return null;
  return standen.length ? false : null;
}

/**
 * De hele eis nagerekend.
 * @returns `{ haalt: true|false|null, groepen: [{groep, stand, tekst}] }`
 *          `haalt` is `false` zodra één groep hard faalt — wat je nog niet
 *          weet maakt het niet onwaar.
 */
export function eisenStand(eisen, profiel, kennis) {
  const groepen = (eisen || []).map(groep => ({
    groep, stand: groepStand(groep, profiel, kennis), tekst: groepTekst(groep),
  }));
  if (!groepen.length) return { haalt: true, groepen };
  if (groepen.some(g => g.stand === false)) return { haalt: false, groepen };
  if (groepen.some(g => g.stand === null))  return { haalt: null, groepen };
  return { haalt: true, groepen };
}

// ── Wat de campagne erbij weet ─────────────────────────────────────────────
// `standVan` krijgt zijn achtergrondkennis van buiten, want die hangt aan de
// campagne en niet aan de regel: welke class geeft welke training, en wie
// cast. Twee schermen hebben hem nodig (het Heldenboek en de tijdlijn van de
// speler), en die moeten hem **op dezelfde manier** bouwen — anders zegt het
// ene scherm ja waar het andere nee zegt.
//
// `klassen` is `bronnen/klasse-basis.json → klassen`; `featChoices` is het
// veld van het spelersblad (een JSON-string of een object).
export function kennisVan(klassen, featChoices) {
  const tabel = klassen || {};
  const naam = (kleine) => Object.keys(tabel)
    .find(n => n.toLowerCase() === String(kleine || '').toLowerCase()) || '';
  let feats = featChoices;
  if (typeof feats === 'string') { try { feats = JSON.parse(feats || '{}'); } catch { feats = {}; } }
  return {
    armorVan: (k) => tabel[naam(k)]?.armor,
    castVan:  (k) => { const n = naam(k); return n ? !!tabel[n].castAbility : undefined; },
    feats: feats || {},
  };
}
