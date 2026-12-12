// **De progressie als drie platte tabellen, en terug.**
//
// 1563 features, 826 benefits en 323 eisen — en 1123 van die features hebben
// nog geen enkele benefit. Die in de editor invullen is per feature: open het
// venster, kies een soort, tik een waarde, sla op, sluit. Dat is het geklik
// waar dit bestand vanaf helpt: exporteer naar CSV, vul in Excel honderd rijen
// in één beweging, lees terug.
//
// **Waarom drie tabellen en niet één.** Een feature heeft nul of meer
// benefits en nul of meer eisen; die in één rij proppen vraagt een mini-taal
// in een cel ("ability str +1; worp 1d6 Fire @10"), en dan typ je spelfouten
// die niemand ziet. Eén rij per benefit is in Excel juist de vorm die werkt:
// filteren op soort, een kolom doorslepen, sorteren op class. De koppeling is
// de **sleutel** van de feature, en die staat in elke tabel vooraan.
//
// **Waarom CSV en geen .xlsx.** De app heeft zeven dependencies en daar hoort
// geen spreadsheet-library bij voor een eenmalige invulronde. Een .xlsx met de
// hand bouwen (een zip met XML) is veel code om fout te krijgen. CSV opent in
// Excel én in Numbers, en is in dertig regels te lezen en te schrijven — als
// je drie dingen goed doet, en die staan hieronder.
'use strict';

// ── CSV, met de drie dingen die Excel nodig heeft ──────────────────────────
//  1. `sep=;` als eerste regel. Excel kiest zijn scheidingsteken anders op de
//     landinstelling: in een Nederlandse Excel is de komma het decimaalteken
//     en wordt een komma-CSV één kolom. Deze regel is een instructie die Excel
//     leest en Numbers negeert (daar is het een lege eerste rij).
//  2. Een **BOM** vooraan, anders leest Excel het als Latin-1 en wordt
//     "Hellish Resistance" nog wel goed maar "Fey Ancestry · Eladrin" niet.
//  3. Quoting: een veld met `;`, `"` of een regeleinde erin gaat tussen
//     dubbele quotes, en een quote binnenin wordt verdubbeld. Dat is de hele
//     RFC, en zonder dat schuift één featuretekst met een puntkomma de rest
//     van de rij een kolom op.
const SEP = ';';
const BOM = '﻿';

// **Een cel die met `=` begint is in Excel een formule.** Dat is niet alleen
// lelijk (`=1d6` wordt een foutwaarde) maar ook een bekende injectievector:
// een cel die met `=`, `@`, of een plus begint wordt uitgevoerd zodra iemand
// het bestand opent. Er staat hier niets van buiten, maar de regel is
// goedkoop: we zetten er een apostrof voor, en bij het inlezen gaat die er
// weer af. Een `-` laten we staan — dat is een geldig getal.
const RISICO = /^[=@+]/;
const cel = (v) => {
  let s = v === undefined || v === null ? '' : String(v);
  if (RISICO.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const rij = (velden) => velden.map(cel).join(SEP);

// De lezer: één pass door de tekst, want een regex kan geen quotes tellen.
function csvLees(tekst) {
  const t = String(tekst || '').replace(/^﻿/, '').replace(/^sep=.\r?\n/i, '');
  const rijen = [];
  let veld = '', huidig = [], inQuote = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inQuote) {
      if (c === '"' && t[i + 1] === '"') { veld += '"'; i++; }
      else if (c === '"') inQuote = false;
      else veld += c;
      continue;
    }
    if (c === '"') { inQuote = true; continue; }
    if (c === SEP) { huidig.push(veld); veld = ''; continue; }
    if (c === '\r') continue;
    if (c === '\n') { huidig.push(veld); rijen.push(huidig); huidig = []; veld = ''; continue; }
    veld += c;
  }
  if (veld !== '' || huidig.length) { huidig.push(veld); rijen.push(huidig); }
  if (!rijen.length) return [];
  const kop = rijen[0].map(k => k.trim());
  return rijen.slice(1)
    .filter(r => r.some(v => String(v).trim() !== ''))     // lege regels overslaan
    .map(r => Object.fromEntries(kop.map((k, i) => {
      let v = (r[i] ?? '').trim();
      if (v.startsWith("'") && RISICO.test(v.slice(1))) v = v.slice(1);
      return [k, v];
    })));
}

// ── De sleutel van een feature ─────────────────────────────────────────────
// Dezelfde vorm als in het Heldenboek (`soort|bron|sub|level|naam`), want dat
// is al de identiteit waarop de app een feature terugvindt — en met de subclass
// erin, anders dragen de Bonus Proficiency van het Death Domain en die van het
// Nature Domain dezelfde sleutel.
const sleutelVan = (f) => [f.soort, f.bron, f.sub || '', f.level, f.naam].join('|');

// Elke feature in de progressie, met waar hij staat. Eén lezer, zodat de
// export en de import dezelfde rijen in dezelfde orde zien.
function* features(prog) {
  for (const [kl, d] of Object.entries(prog.classes || {})) {
    for (const [lvl, l] of Object.entries(d.levels || {}))
      for (const f of (l || [])) yield { f, soort: 'class', bron: kl, sub: '', level: Number(lvl), naam: f.name };
    for (const [sub, sd] of Object.entries(d.subclasses || {}))
      for (const [lvl, l] of Object.entries(sd.levels || {}))
        for (const f of (l || [])) yield { f, soort: 'subclass', bron: kl, sub, level: Number(lvl), naam: f.name };
  }
  for (const [sp, d] of Object.entries(prog.species || {})) {
    for (const [lvl, l] of Object.entries(d.levels || {}))
      for (const f of (l || [])) yield { f, soort: 'species', bron: sp, sub: '', level: Number(lvl), naam: f.name };
    for (const [v, vd] of Object.entries(d.varianten || {}))
      for (const [lvl, l] of Object.entries(vd.levels || {}))
        for (const f of (l || [])) yield { f, soort: 'variant', bron: sp, sub: v, level: Number(lvl), naam: f.name };
  }
  for (const f of (prog.feats?.general || [])) yield { f, soort: 'feat', bron: 'Feats', sub: '', level: 0, naam: f.name };
  for (const f of (prog.feats?.epic || [])) yield { f, soort: 'boon', bron: 'Epic Boons', sub: '', level: 0, naam: f.name };
}

// ── De kolommen ────────────────────────────────────────────────────────────
// De velden van een benefit komen uit de data zelf (gemeten: twintig
// verschillende), niet uit een lijst die ik hier overtik — die zou achterlopen
// zodra er een soort bij komt. `soort` en `level` staan vooraan omdat je daar
// op filtert; `mits` achteraan omdat hij lang is.
const BENEFIT_KOLOMMEN = ['sleutel', 'feature', 'nr', 'weg', 'soort', 'naam', 'worp', 'schade', 'heelt',
  'ab', 'bedrag', 'wat', 'waarop', 'formule', 'bereik', 'max', 'perLevel', 'min', 'terug',
  'opties', 'cast', 'voorwaarden', 'tekst', 'level', 'mits'];
const EIS_KOLOMMEN = ['sleutel', 'feature', 'groep', 'weg', 'soort', 'naam', 'ab', 'min', 'wat', 'onder', 'tekst'];
const FEATURE_KOLOMMEN = ['sleutel', 'soort', 'bron', 'sub', 'level', 'naam', 'categorie', 'herhaalbaar',
  'vereist', 'benefits', 'eisen', 'begin van de tekst'];

// Een lijst in een cel: komma's ertussen, want zo typ je hem ook terug.
const lijstUit = (v) => (Array.isArray(v) ? v.join(', ') : String(v ?? ''));
const lijstIn = (v) => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
const vinkUit = (v) => (v === true ? 'x' : '');
const vinkIn = (v) => /^(x|ja|yes|waar|true|1)$/i.test(String(v || '').trim());

function exporteer(prog) {
  const fr = [rij(FEATURE_KOLOMMEN)], br = [rij(BENEFIT_KOLOMMEN)], er = [rij(EIS_KOLOMMEN)];
  for (const { f, soort, bron, sub, level, naam } of features(prog)) {
    const sleutel = sleutelVan({ soort, bron, sub, level, naam });
    const geeft = Array.isArray(f.geeft) ? f.geeft : [];
    const eisen = Array.isArray(f.eisen) ? f.eisen : [];
    fr.push(rij([sleutel, soort, bron, sub, level, naam, f.categorie || '', vinkUit(f.herhaalbaar),
      f.vereist || '', geeft.length, eisen.flat().length,
      String(f.desc || '').replace(/\s+/g, ' ').slice(0, 120)]));
    geeft.forEach((d, i) => br.push(rij(BENEFIT_KOLOMMEN.map(k => {
      if (k === 'sleutel') return sleutel;
      if (k === 'feature') return naam;
      if (k === 'nr') return i + 1;
      if (k === 'weg') return '';
      if (k === 'heelt') return vinkUit(d.heelt);
      if (k === 'opties' || k === 'voorwaarden') return lijstUit(d[k]);
      return d[k] ?? '';
    }))));
    eisen.forEach((groep, gi) => (groep || []).forEach(d => er.push(rij(EIS_KOLOMMEN.map(k => {
      if (k === 'sleutel') return sleutel;
      if (k === 'feature') return naam;
      if (k === 'groep') return gi + 1;
      if (k === 'weg') return '';
      return d[k] ?? '';
    })))));
  }
  const maak = (regels) => BOM + `sep=${SEP}\n` + regels.join('\n') + '\n';
  return { features: maak(fr), benefits: maak(br), eisen: maak(er) };
}

// ── Terug naar binnen ──────────────────────────────────────────────────────
// **De nakijkregels staan niet hier.** `routes/api.js` beslist al wat een
// geldige benefit is (`_geeftUitBody`) en wat een geldige eis
// (`_eisenUitBody`); die twee zijn de enige plek waar dat hoort te staan, want
// anders neemt de spreadsheet iets aan dat de editor zou weigeren. Dit bestand
// zet de rijen alleen in de vórm die die functies verwachten en meldt wat er
// onderweg afvalt.
//
// Drie dingen die een invulronde nodig heeft en die daarom hier wél staan:
//   · een **nieuwe rij** is een nieuwe benefit — dat is de hele bedoeling, dus
//     een rij zonder `nr` wordt toegevoegd in plaats van gemeld;
//   · een **lege cel** betekent "dit veld heeft deze benefit niet", niet
//     "haal weg wat er stond": de rij wordt in zijn geheel opnieuw opgebouwd;
//   · **weghalen gaat met een `x`** in de kolom `weg`, nooit door een rij uit
//     het bestand te laten vallen. Een vergeten rij mag geen stille
//     verwijdering zijn — zelfde regel als bij elke andere destructieve actie
//     in deze app.
function benefitUitRij(r) {
  const d = { soort: String(r.soort || '').trim() };
  for (const k of ['naam', 'worp', 'schade', 'ab', 'bedrag', 'wat', 'waarop', 'formule',
                   'bereik', 'max', 'perLevel', 'min', 'terug', 'cast', 'tekst', 'level', 'mits']) {
    const v = String(r[k] ?? '').trim();
    if (v) d[k] = v;
  }
  if (vinkIn(r.heelt)) d.heelt = true;
  for (const k of ['opties', 'voorwaarden']) {
    const l = lijstIn(r[k]);
    if (l.length) d[k] = l;
  }
  return d;
}

function eisUitRij(r) {
  const d = { soort: String(r.soort || '').trim() };
  // **`onder` is geen vinkje maar een naam**: de variant binnen een species,
  // "Elf (Wood)" → `{naam: 'Elf', onder: 'Wood'}`. Ik had hem als vlag gelezen
  // omdat het woord daarop lijkt, en dan werd *Wood Elf Magic* een eis aan elke
  // Elf. De heen-en-terug-controle vond het: vier feats kwamen er anders uit
  // dan ze erin gingen. Vandaar dat die controle er is, en niet alleen een
  // totaal dat "0 fouten" zegt.
  for (const k of ['naam', 'ab', 'min', 'wat', 'tekst', 'onder']) {
    const v = String(r[k] ?? '').trim();
    if (v) d[k] = v;
  }
  return d;
}

// Wat de drie bestanden samen aan de progressie zouden veranderen. Geeft per
// feature de nieuwe `geeft`, `eisen` en losse velden terug plus een lijst
// meldingen; schrijven doet de aanroeper, zodat dit te toetsen is zonder een
// bestand aan te raken.
// **Vergelijken zonder op sleutelvolgorde te vallen.** `{soort, naam, mits}`
// en `{soort, mits, naam}` zijn dezelfde benefit; een kale `JSON.stringify`
// noemt ze verschillend, en dan meldt een heen-en-terug 36 "wijzigingen" die
// er niet zijn. De controle die ertoe doet is: komt er hetzelfde uit als er in
// ging — en die is pas bruikbaar als hij geen ruis geeft.
const _sorteer = (x) => (Array.isArray(x) ? x.map(_sorteer)
  : x && typeof x === 'object'
    ? Object.fromEntries(Object.keys(x).sort().map(k => [k, _sorteer(x[k])]))
    : x);
const gelijk = (a, b) => JSON.stringify(_sorteer(a)) === JSON.stringify(_sorteer(b));

function leesBladen(prog, { features: fcsv, benefits: bcsv, eisen: ecsv } = {}) {
  const index = new Map();
  for (const r of features(prog)) index.set(sleutelVan(r), r);
  const meldingen = [], wijzigingen = new Map();
  const voor = (sleutel) => {
    if (!wijzigingen.has(sleutel)) wijzigingen.set(sleutel, {});
    return wijzigingen.get(sleutel);
  };
  const zoek = (r, waar, nr) => {
    const sleutel = String(r.sleutel || '').trim();
    if (!sleutel) { meldingen.push(`${waar} rij ${nr}: geen sleutel — overgeslagen`); return null; }
    if (!index.has(sleutel)) {
      meldingen.push(`${waar} rij ${nr}: "${sleutel}" bestaat niet in deze campagne — overgeslagen`);
      return null;
    }
    return sleutel;
  };

  // De benefits: per feature opnieuw opgebouwd uit de rijen die erbij horen.
  // Een feature die in het bestand niet voorkomt blijft met rust — zo kun je
  // een deel van de tabel bewerken en de rest laten staan.
  if (bcsv) {
    const perFeature = new Map();
    csvLees(bcsv).forEach((r, i) => {
      const sleutel = zoek(r, 'benefits', i + 2);
      if (!sleutel) return;
      if (!perFeature.has(sleutel)) perFeature.set(sleutel, []);
      if (vinkIn(r.weg)) { perFeature.get(sleutel); return; }   // weg = niet meenemen
      if (!String(r.soort || '').trim()) {
        meldingen.push(`benefits rij ${i + 2}: geen soort — overgeslagen`);
        return;
      }
      perFeature.get(sleutel).push(benefitUitRij(r));
    });
    for (const [sleutel, lijst] of perFeature) voor(sleutel).geeft = lijst;
  }

  if (ecsv) {
    const perFeature = new Map();
    csvLees(ecsv).forEach((r, i) => {
      const sleutel = zoek(r, 'eisen', i + 2);
      if (!sleutel) return;
      if (!perFeature.has(sleutel)) perFeature.set(sleutel, new Map());
      if (vinkIn(r.weg)) return;
      if (!String(r.soort || '').trim()) {
        meldingen.push(`eisen rij ${i + 2}: geen soort — overgeslagen`);
        return;
      }
      // De groep is de OF: twee rijen met groep 1 zijn "dit óf dat", twee
      // groepen zijn "dit én dat". Zonder groep is het een eigen groep.
      const g = String(r.groep || '').trim() || `los${i}`;
      const bak = perFeature.get(sleutel);
      if (!bak.has(g)) bak.set(g, []);
      bak.get(g).push(eisUitRij(r));
    });
    for (const [sleutel, bak] of perFeature) voor(sleutel).eisen = [...bak.values()];
  }

  // En de velden op de feature zelf. Alleen deze drie: de rest van die tabel
  // (soort, bron, level, naam) ís de sleutel, en die veranderen zou een
  // feature verplaatsen in plaats van bijwerken.
  if (fcsv) {
    csvLees(fcsv).forEach((r, i) => {
      const sleutel = zoek(r, 'features', i + 2);
      if (!sleutel) return;
      const w = voor(sleutel);
      w.categorie = String(r.categorie || '').trim();
      w.vereist = String(r.vereist || '').trim();
      w.herhaalbaar = vinkIn(r.herhaalbaar);
    });
  }

  return { wijzigingen, meldingen, index };
}

module.exports = { exporteer, csvLees, leesBladen, gelijk, benefitUitRij, eisUitRij, sleutelVan, features, lijstIn, vinkIn,
                   BENEFIT_KOLOMMEN, EIS_KOLOMMEN, FEATURE_KOLOMMEN, SEP };
