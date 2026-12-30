// Een akte bewaren zonder ooit een zin kwijt te raken.
//
// Weet niets van een scherm. Hij vraagt de tekst op met `lees`, brengt hem weg met `stuur` en
// houdt bij elke aanslag een kladje in de browser. Dat kladje gaat pas weg als de server precies
// die tekst heeft. Elke tekst heeft een `versie`: klopt die niet meer, dan schreef er intussen een
// ander scherm, en dan voegen we samen of we vragen het.
import { samenvoegen } from './tekstvak.js?v=1';

export function maakAkteBewaarder({ lees, stuur, vervang, kladje, meld = () => {}, vraag = () => {}, wacht = 1200, straks = setTimeout, stop = clearTimeout }) {
  let laatst = '', versie = null, timer = null, rij = null, poging = 0, botsing = null, dicht = false;

  const plan = (ms) => { stop(timer); timer = dicht ? null : straks(nu, ms); };
  const bewaarKladje = () => kladje.zet({ tekst: lees(), basis: laatst, versie });

  function begin(tekst, v) {
    laatst = tekst; versie = v;
    const k = kladje.lees();
    if (!k || k.tekst === tekst) { kladje.weg(); meld('bewaard'); return null; }
    // Er ligt nog iets van de vorige keer. Is de server sindsdien niet veranderd, dan is het gewoon
    // het vervolg. Anders dezelfde vraag als bij twee schermen.
    const samen = k.versie === v ? k.tekst : samenvoegen(k.basis, k.tekst, tekst);
    if (samen === null) { vervang(k.tekst); botst({ tekst, versie: v }); return 'vraag'; }
    vervang(samen);
    if (samen !== tekst) { bewaarKladje(); meld('bezig'); plan(wacht); }
    else kladje.weg();
    return samen === tekst ? null : 'terug';
  }

  function tik() {
    if (dicht) return;
    bewaarKladje();
    if (botsing) return;
    if (!poging) meld('bezig');
    plan(wacht);
  }

  function botst(hun) { botsing = hun; stop(timer); meld('vraag'); vraag({ mijn: lees(), hun: hun.tekst, basis: laatst }); }

  function nu() {
    stop(timer); timer = null;
    if (botsing) return Promise.resolve(false);
    if (rij) return rij;
    rij = stuurWeg().finally(() => { rij = null; });
    return rij;
  }

  async function stuurWeg() {
    for (let i = 0; i < 6; i++) {
      const t = lees();
      if (t === laatst) { kladje.weg(); poging = 0; meld('bewaard', t); return true; }
      try {
        const r = await stuur(t, versie);
        laatst = t; versie = r?.versie ?? null; poging = 0;
      } catch (e) {
        if (e?.status === 409 && e.data && typeof e.data.tekst === 'string') {
          const samen = samenvoegen(laatst, lees(), e.data.tekst);
          if (samen === null) { botst({ tekst: e.data.tekst, versie: e.data.versie }); return false; }
          laatst = e.data.tekst; versie = e.data.versie;
          vervang(samen); meld('samen');
          continue;
        }
        // Wifi weg, server aan het herstarten: zelf blijven proberen, steeds iets minder vaak.
        poging++;
        meld('kladje', e);
        plan(Math.min(30000, 1000 * 2 ** poging));
        return false;
      }
    }
    // Er wordt sneller getypt dan er bewaard wordt: straks weer.
    plan(wacht);
    return false;
  }

  // Het antwoord op de vraag. Neem je die van het andere scherm, dan staat die van jou één Ctrl+Z verderop.
  function kies(wie) {
    if (!botsing) return null;
    const hun = botsing; botsing = null;
    laatst = hun.tekst; versie = hun.versie;
    if (wie === 'hun') vervang(hun.tekst);
    return nu();
  }

  // Terug op dit scherm terwijl een ander doorschreef.
  function ververs(tekst, v) {
    if (v === versie || botsing || rij) return false;
    if (lees() !== laatst) return false;   // wat hier openstaat komt vanzelf langs `nu`
    laatst = tekst; versie = v;
    vervang(tekst); kladje.weg(); meld('bewaard', tekst);
    return true;
  }

  return { begin, tik, nu, kies, ververs, weg() { dicht = true; stop(timer); },
    get schoon() { return lees() === laatst && !botsing; }, get botst() { return !!botsing; }, get versie() { return versie; } };
}
