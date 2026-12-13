#!/usr/bin/env node
// **De worp van een feature afleiden uit zijn tekst.**
//
// 229 features in Grisburgh noemen een dobbelsteen in hun beschrijving —
// Divine Fury 1d6, Battlerager Armor 1d4 Piercing, Storm Aura 1d6 dat 4d6
// wordt — en zolang dat alleen proza is kan de kaart er geen knop van maken.
// Sinds 12 dec 2026 is een worp een benefit (`soort: 'worp'`), en dit script
// vult hem in waar de zin eenduidig is.
//
// **De afleiding staat niet hier.** `worpenUitTekst()` in
// `public/js/geeft.js` is de enige plek die weet hoe een worp in een
// featuretekst wordt opgeschreven — dezelfde functie die de knop *Worpen uit
// de tekst* in de editor gebruikt. Een tweede lezer hier zou uit de pas gaan
// lopen, en dan vindt de knop iets anders dan dit script.
//
// Twee regels, zoals bij `benefits-afleiden.js`:
//   · staat er al een worp op de feature, dan blijft hij met rust — dit script
//     vult aan en overschrijft niet;
//   · wat niet eenduidig is komt op een lijst in plaats van in de data. De
//     zeef zit in `worpenUitTekst` en weigert bij twijfel: "until you finish
//     2d4 Long Rests" is tijd, "instead of restoring 2d6" een voorbeeld.
//     Hieronder staat wát er daardoor blijft liggen, zodat je ziet wat je zelf
//     nog zou willen invullen.
//
//   node scripts/worpen-afleiden.js <campagne>
//   node scripts/worpen-afleiden.js <campagne> --schrijf
//   node scripts/worpen-afleiden.js <campagne> --lijst    (alleen wat blijft liggen)
const fs   = require('fs');
const path = require('path');

const campagne = process.argv[2];
const schrijf  = process.argv.includes('--schrijf');
const alleenLijst = process.argv.includes('--lijst');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }
const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));

// Ook de feats en Epic Boons: die dragen de helft van de benefits in deze
// campagne, en `benefits-afleiden.js` sloeg ze over.
function* features(p) {
  for (const [k, d] of Object.entries(p.classes || {})) {
    for (const [lvl, l] of Object.entries(d.levels || {})) for (const f of (l || [])) yield [f, `${k} ${lvl}`];
    for (const [s, sd] of Object.entries(d.subclasses || {}))
      for (const [lvl, l] of Object.entries(sd.levels || {})) for (const f of (l || [])) yield [f, `${k}/${s} ${lvl}`];
  }
  for (const [k, d] of Object.entries(p.species || {})) {
    for (const [lvl, l] of Object.entries(d.levels || {})) for (const f of (l || [])) yield [f, `${k} ${lvl}`];
    for (const [v, vd] of Object.entries(d.varianten || {}))
      for (const [lvl, l] of Object.entries(vd.levels || {})) for (const f of (l || [])) yield [f, `${k}/${v} ${lvl}`];
  }
  for (const f of (p.feats?.general || [])) yield [f, 'feat'];
  for (const f of (p.feats?.epic || [])) yield [f, 'boon'];
}

// Wat er blijft liggen: een tekst die wél een dobbelsteen noemt maar waar de
// zeef niets uit haalt. Dát is de lijst die je met de hand wil nalopen.
const RUWE_WORP = /\b\d{1,2}d\d{1,3}\b/;

// **Waar staat `geeft.js`?** Normaal naast dit script (`../public/js`), maar
// `scripts/` wordt niet meegedeployd: op de server draait dit bestand vanuit
// `/tmp` en dan wijst een relatief pad naar niets. Vandaar een zoektocht langs
// de plekken waar de app kan staan, in plaats van een vlag die je moet
// onthouden. Zie CLAUDE.md, *Server & Deploy*.
const GEEFT = [
  path.join(__dirname, '..', 'public/js/geeft.js'),
  '/var/www/grisburgh/public/js/geeft.js',
  path.join(process.cwd(), 'public/js/geeft.js'),
].find(p => fs.existsSync(p));
if (!GEEFT) { console.error('geeft.js niet gevonden — draai dit script vanuit de app-map.'); process.exit(1); }

(async () => {
  const { worpenUitTekst, worpTekst } = await import('file://' + GEEFT);
  const toegevoegd = [], blijftLiggen = [], alGevuld = [];

  for (const [f, waar] of features(prog)) {
    const tekst = String(f.desc || '');
    if (!RUWE_WORP.test(tekst)) continue;
    const geeft = Array.isArray(f.geeft) ? f.geeft : [];
    const al = geeft.filter(d => d?.soort === 'worp');
    const gevonden = worpenUitTekst(tekst);
    if (al.length) {
      // **Een feature die al een worp heeft, kan nog een trap missen.** Dat
      // gebeurde bij vier: de afleiding kende eerst maar twee van de drie
      // vormen waarin de PHB een trap opschrijft, dus van Breath Weapon
      // stonden 1d10 en 2d10 er wel en 3d10 (level 11) en 4d10 (level 17)
      // niet. Zo werd het ook gemeld. Ze aanvullen is hetzelfde werk als
      // aanvullen bij een lege feature — een worp die er al staat wordt nooit
      // aangeraakt, dus dit overschrijft niets.
      const mist = gevonden.filter(d =>
        !al.some(h => h.worp === d.worp && (Number(h.level) || 0) === (Number(d.level) || 0)));
      // **En een veld dat op een bestaande regel ontbreekt.** De worp-benefit
      // kent sinds 13 dec een optelling (`plus`/`ab`): "1d12 + je Strength
      // modifier". Regels die er vóór die dag in kwamen hebben hem niet,
      // terwijl de tekst hem wél noemt — 36 stuks. Aanvullen is hetzelfde
      // werk als een trap aanvullen; een veld dat er al staat blijft met rust,
      // dus dit overschrijft nooit een keuze van de DM.
      const bijgevuld = [];
      for (const d of gevonden) {
        if (!d.plus) continue;
        const h = al.find(x => x.worp === d.worp && (Number(x.level) || 0) === (Number(d.level) || 0));
        if (!h || h.plus) continue;
        h.plus = d.plus;
        if (d.ab) h.ab = d.ab;
        bijgevuld.push(h);
      }
      if (mist.length || bijgevuld.length) {
        if (mist.length) f.geeft.push(...mist);
        toegevoegd.push({ waar, naam: f.name, regels: [...mist, ...bijgevuld], bij: al.length,
                          alleenAangevuld: !mist.length });
      } else {
        alGevuld.push({ waar, naam: f.name, had: al.map(d => d.worp).join(', ') });
      }
      continue;
    }
    if (!gevonden.length) {
      // Welke worp staat er dan wél in de tekst? Met de zin erbij, want dat is
      // wat je nodig hebt om te beslissen of er een pil bij hoort.
      const m = tekst.replace(/\s+/g, ' ').match(/[^.]{0,70}\b\d{1,2}d\d{1,3}\b[^.]{0,70}/);
      blijftLiggen.push({ waar, naam: f.name, zin: (m ? m[0] : '').trim() });
      continue;
    }
    if (!f.geeft) f.geeft = [];
    f.geeft.push(...gevonden);
    toegevoegd.push({ waar, naam: f.name, regels: gevonden });
  }

  if (!alleenLijst) {
    console.log(`── Toegevoegd (${toegevoegd.length}) ──`);
    for (const x of toegevoegd) {
      console.log(`  ${x.waar} — ${x.naam}${
        x.alleenAangevuld ? '  (bestaande regel aangevuld)' : x.bij ? `  (had er al ${x.bij})` : ''}`);
      console.log(`     ${x.regels.map(d => worpTekst(d) + (d.level ? ` (vanaf level ${d.level})` : '')).join(' · ')}`);
    }
  }
  if (blijftLiggen.length) {
    console.log(`\n── Blijft liggen: een worp in de tekst waar de zeef niets uit haalt (${blijftLiggen.length}) ──`);
    console.log('   Bijna altijd met reden: tijd ("2d4 Long Rests"), een voorbeeld');
    console.log('   ("instead of restoring 2d6"), een dobbeltabel, of een worp zonder');
    console.log('   schade ("roll 1d6 and subtract"). Wat er tóch bij hoort, vul je in de');
    console.log('   editor in — daar staat dezelfde knop.\n');
    for (const x of blijftLiggen) console.log(`  ${x.waar} — ${x.naam}\n     "${x.zin.slice(0, 150)}"`);
  }
  if (alGevuld.length) {
    console.log(`\n── Had al een worp, met rust gelaten (${alGevuld.length}) ──`);
    for (const x of alGevuld) console.log(`  ${x.waar} — ${x.naam}: ${x.had}`);
  }

  const regels = toegevoegd.reduce((n, x) => n + x.regels.length, 0);
  const trappen = toegevoegd.filter(x => x.regels.length > 1).length;
  console.log(`\n${toegevoegd.length} features · ${regels} worpen · ${trappen} met een trap` +
    ` · ${blijftLiggen.length} blijft liggen · ${alGevuld.length} al gevuld`);
  if (alleenLijst) return;
  if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); return; }
  if (!toegevoegd.length) { console.log('Niets te doen.'); return; }
  const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
  fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-worpen.${stempel}.json`));
  fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
  console.log(`\nGeschreven: ${regels} worpen bij ${toegevoegd.length} features. Kopie ernaast gezet.`);
})();
