#!/usr/bin/env node
// **De zin wordt een regel.**
//
// De prerequisite van een feat stond als vrije tekst op de regel. In Grisburgh
// zijn dat er 124, in 77 verschillende schrijfwijzen — zie
// `docs/voorstel-prerequisites.md` voor de inventaris. Sinds het
// bewerkformulier regels kent (`eisen`) kan de DM ze per feat uitlezen met één
// klik, maar 124 keer een venster openen is geen werk. Dit script doet de hele
// ronde.
//
// Drie regels, en ze zijn alle drie bedoeld om jouw werk niet te overschrijven:
//
//   • **Alleen waar `eisen` nog leeg is.** Heeft een feat al regels, dan heeft
//     iemand ze gezet en blijven ze staan.
//   • **De zin blijft bewaard.** `vereist` is wat er in het boek stond; de
//     regels winnen bij het narekenen, maar de bron gooi je niet weg.
//   • **Wat niet te ontleden valt, slaan we over.** Twee eisen in Grisburgh
//     zijn echt proza. Daar een `tekst`-regel van maken voegt niets toe aan de
//     zin die er al staat — het zou alleen de indruk wekken dat hij gelezen is.
//     Ze worden bij naam gemeld, zodat je weet welke twee een hand nodig hebben.
//
// Dezelfde parser als het formulier (`public/js/eisen.js`), dus wat hier
// uitkomt is wat je in het venster te zien zou krijgen.
//
//   node scripts/eisen-uit-tekst.js <campagne>
//   node scripts/eisen-uit-tekst.js <campagne> --schrijf
//   node scripts/eisen-uit-tekst.js <campagne> --alles     (ook de regels tonen)
// `eisen.js` is een browsermodule in een CommonJS-project; Node waarschuwt
// daarover bij elke dynamische import. Dat is hier geen nieuws en het zet vier
// regels ruis boven een rapport dat je moet lezen.
process.removeAllListeners('warning');

const fs   = require('fs');
const path = require('path');

const args     = process.argv.slice(2);
const campagne = args.find(a => !a.startsWith('--'));
const schrijf  = args.includes('--schrijf');
const alles    = args.includes('--alles');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

(async () => {
  // `eisen.js` is een browsermodule; vandaar de dynamische import. Bewust
  // dezelfde parser als het formulier — een tweede zou gaan afwijken.
  const E = await import(path.join(__dirname, '..', 'public', 'js', 'eisen.js'));

  const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));
  const bakken = [['general', prog.feats?.general || []], ['epic', prog.feats?.epic || []]];

  const gedaan = [], proza = [], alStaat = [], zonder = [];
  const perSoort = {};

  for (const [, lijst] of bakken) {
    for (const f of lijst) {
      if (Array.isArray(f.eisen) && f.eisen.length) { alStaat.push(f.name); continue; }
      const zin = String(f.vereist || '').trim();
      const lvl = Number(f.vereistLevel) || 0;
      if (!zin && !lvl) { zonder.push(f.name); continue; }

      // **Alleen wat de DM zelf opschreef.** `ingebouwdeEisen` voegt het
      // keuzemoment en de herhaalregel toe, maar die leidt de app elke keer
      // vers af uit `categorie` en `desc` — ze vastleggen zou betekenen dat
      // een feat die later Origin wordt zijn oude regel houdt.
      //
      // Daarom geven we hier **alleen de zin en het level** mee en niet de
      // hele feat: zonder naam en categorie voegt `ingebouwdeEisen` niets
      // toe, en komt er precies uit wat er in de tekst stond. (Eerst sneed
      // ik die ingebouwde regels er achteraf af met een `slice` — maar ze
      // zaten er in deze aanroep helemaal niet in, dus hakte dat de échte
      // eisen eraf: 48 in plaats van 124.)
      const { eisen: eigen } = E.eisenUit({ vereist: zin, vereistLevel: lvl });

      if (!eigen.length) { zonder.push(f.name); continue; }
      if (eigen.some(g => g.some(d => d.soort === 'tekst'))) { proza.push([f.name, zin]); continue; }

      f._nieuweEisen = eigen;
      gedaan.push([f.name, zin, E.eisenTekst(eigen)]);
      for (const g of eigen) for (const d of g) perSoort[d.soort] = (perSoort[d.soort] || 0) + 1;
    }
  }

  // ── Rapport ──────────────────────────────────────────────────────────────
  const totaal = bakken.reduce((n, [, l]) => n + l.length, 0);
  console.log(`\n${campagne}: ${totaal} feats\n`);
  console.log(`  ${String(gedaan.length).padStart(4)}  worden regels`);
  console.log(`  ${String(alStaat.length).padStart(4)}  hebben al regels — blijven zoals ze zijn`);
  console.log(`  ${String(zonder.length).padStart(4)}  hebben geen eis`);
  console.log(`  ${String(proza.length).padStart(4)}  zijn proza — die blijven een zin`);

  if (Object.keys(perSoort).length) {
    console.log('\n── wat eruit komt, per soort ──');
    for (const [s, n] of Object.entries(perSoort).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${String(n).padStart(4)}  ${s}`);
    }
  }
  if (proza.length) {
    console.log('\n── deze twee hebben een hand nodig ──');
    for (const [naam, zin] of proza) console.log(`  ${naam}\n      "${zin}"`);
  }
  if (alles && gedaan.length) {
    console.log('\n── wat er van elke zin wordt ──');
    for (const [naam, zin, uit] of gedaan) {
      console.log(`  ${naam}`);
      console.log(`      "${zin}"`);
      console.log(`      → ${uit}`);
    }
  }

  if (!schrijf) {
    console.log(`\nProefronde — draai opnieuw met --schrijf.${alles ? '' : ' (--alles toont elke regel.)'}`);
    process.exit(0);
  }
  if (!gedaan.length) { console.log('\nNiets te doen.'); process.exit(0); }

  for (const [, lijst] of bakken) {
    for (const f of lijst) { if (f._nieuweEisen) { f.eisen = f._nieuweEisen; delete f._nieuweEisen; } }
  }
  const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
  fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-eisen.${stempel}.json`));
  fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
  console.log(`\nGeschreven: ${gedaan.length} feats. Kopie ernaast als progression.voor-eisen.${stempel}.json`);
})().catch(e => { console.error(e); process.exit(1); });
