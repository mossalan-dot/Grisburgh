// Alle teksten in de schetsen, als JSON. Hulpje van `schets-teksten.py`.
// Tekst staat in de code op honderden plekken; daarom lezen we hem niet uit de
// broncode maar spelen we elke schets af en schrijven op wat er verschijnt.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const js = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'js');
// De modules dragen `?v=`, dus we leggen ze even los neer waar Node ze als module leest.
const map = fs.mkdtempSync(path.join(os.tmpdir(), 'schets-'));
try {
  fs.writeFileSync(path.join(map, 'package.json'), '{"type":"module"}');
  for (const f of fs.readdirSync(js)) if (f.endsWith('.js')) fs.copyFileSync(path.join(js, f), path.join(map, f));
  globalThis.window = { icon: () => '' }; globalThis.document = { addEventListener() {} };
  const laad = (f) => import(pathToFileURL(path.join(map, f)).href);
  const { SCHETS } = await laad('schetsen.js'), { papier } = await laad('schetspapier.js'), { UITKOMST, ONDER } = await laad('schets.js'), { TEKSTEN } = await laad('schetsteksten.js');
  const bak = Object.assign({}, ...await Promise.all([['schetsen-vecht.js', 'VECHT', 'Class'], ['schetsen-magie.js', 'MAGIE', 'Class'], ['schetsen-sub.js', 'SUB', 'Subclass'], ['schetsen-species.js', 'SPECIES', 'Species'], ['schetsen-feats.js', 'KEUZE', 'Class'], ['schetsen-feats.js', 'FEAT', 'Feats'], ['schetsen-spells.js', 'SPELL', 'Spells']].map(async ([f, n, soort]) => Object.fromEntries(Object.keys((await laad(f))[n]).map(k => [k, soort])))));
  const uit = [];
  for (const [id, s] of Object.entries(SCHETS)) {
    const zag = new Map();
    for (const wie of s.van) for (let t = 0; t <= s.eind + .01; t += .1) { const p = papier(t); s.teken(p, wie); for (const q of p.teksten) if (/[a-zà-ÿ]{2}/i.test(q.bron ?? q.tekst)) zag.set(q.bron ?? q.tekst, q.y === ONDER || zag.get(q.bron ?? q.tekst) || false); }
    for (const [oud, bubbel] of zag) uit.push({ id, groep: bak[id], van: s.van[0] === '*' ? 'Elke class' : s.van.join(', '), naam: id.split('#')[0], bubbel, oud, nu: TEKSTEN[id]?.[oud] ?? oud });
  }
  for (const [m, oud] of [...Object.entries(UITKOMST), ['Graze', 'Mis…']]) uit.push({ id: `mastery:${m}`, groep: 'Wapens', van: 'Weapon Mastery', naam: m, bubbel: oud !== 'Mis…', oud, nu: TEKSTEN[`mastery:${m}`]?.[oud] ?? oud });
  fs.writeFileSync(process.argv[2], JSON.stringify(uit));
} finally { fs.rmSync(map, { recursive: true, force: true }); }
