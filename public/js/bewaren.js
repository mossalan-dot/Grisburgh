// Vanzelf bewaren, en een half geschreven brief onthouden.
//
// `maakBewaarder` weet niets van een scherm: hij krijgt per paneel een functie die de velden
// leest en een functie die ze wegbrengt, en vergelijkt wat er staat met wat er stond. Is er
// niets veranderd, dan gaat er niets de deur uit; ook niet als je alleen ergens klikte.
//
// Het `merk` is het element dat bij die ene tekening van het paneel hoort. Staat er een nieuwe
// tekening, dan is er een nieuw merk en begint het vergelijken opnieuw. Zo kan een half
// getekend paneel nooit lege velden bewaren.
export function maakBewaarder({ wacht = 600, meld = () => {} } = {}) {
  const lijst = new Map();

  const lees = (p) => {
    if (!p.merk || p.merk.isConnected === false) return null;
    try { return p.lees() ?? null; } catch { return null; }
  };

  function registreer(naam, { lees: l, stuur }) {
    lijst.set(naam, { naam, lees: l, stuur, merk: null, laatst: null, timer: null, rij: null });
  }

  // Zo staat het er nu. Bij een nieuw merk, of met `opnieuw` na iets dat zelf al bewaard is.
  function nul(naam, merk, opnieuw = false) {
    const p = lijst.get(naam);
    if (!p || !merk || (p.merk === merk && !opnieuw)) return;
    p.merk = merk;
    const nu = lees(p);
    p.laatst = nu === null ? null : JSON.stringify(nu);
  }

  function raak(naam, merk) {
    const p = lijst.get(naam);
    if (!p) return;
    nul(naam, merk);
    clearTimeout(p.timer);
    p.timer = setTimeout(() => nu(naam), wacht);
  }

  function nu(naam) {
    const p = lijst.get(naam);
    if (!p) return null;
    clearTimeout(p.timer); p.timer = null;
    const waarde = lees(p);
    if (waarde === null || p.laatst === null) return p.rij;
    const tekst = JSON.stringify(waarde);
    if (tekst === p.laatst) return p.rij;
    const vorige = p.laatst, merk = p.merk;
    p.laatst = tekst;
    meld(naam, 'bezig', merk);
    // Achter elkaar, nooit door elkaar: anders wint soms de oudste.
    const beurt = (p.rij || Promise.resolve())
      .then(() => p.stuur(waarde, JSON.parse(vorige)))
      .then(() => { if (p.rij === beurt) { p.rij = null; meld(naam, 'klaar', merk); } })
      .catch((fout) => {
        // Niet gelukt, dus de volgende poging moet het weer als nieuw zien.
        if (p.laatst === tekst) p.laatst = vorige;
        if (p.rij === beurt) p.rij = null;
        meld(naam, 'fout', merk, fout);
      });
    p.rij = beurt;
    return beurt;
  }

  function alles() {
    const l = [...lijst.keys()].map(nu).filter(Boolean);
    return l.length ? Promise.all(l) : null;
  }

  return { registreer, nul, raak, nu, alles };
}

// Een naam die leeggemaakt is terwijl het ding nog bestaat houdt zijn oude naam. Een leeg veld is
// halverwege typen, en de server gooit een drankje of god zonder naam weg.
export const naamOfOud = (naam, id, oud = []) =>
  (naam || '').trim() || (id && (oud || []).find(x => x.id === id)?.naam) || '';

// ── Een brief die je nog niet verstuurde ──
// In de browser en niet op de server: het is jouw kladje, en je mag het ook kwijt willen.
export function maakConcept(sleutel, opslag) {
  const van = () => { try { return opslag ?? localStorage; } catch { return null; } };
  return {
    lees() { try { return JSON.parse(van()?.getItem(sleutel)) || null; } catch { return null; } },
    zet(velden) {
      const gevuld = Object.values(velden || {}).some(v => String(v || '').trim());
      try { gevuld ? van()?.setItem(sleutel, JSON.stringify(velden)) : van()?.removeItem(sleutel); } catch { /* privémodus */ }
      return gevuld;
    },
    weg() { try { van()?.removeItem(sleutel); } catch { /* privémodus */ } },
  };
}
