#!/usr/bin/env node
// Houdt bij welk bestand onder welk `?v=`-nummer op de server stond, met zijn som.
//
// Browsers bewaren een js- of css-bestand dertig dagen onder zijn nummer (zie
// lib/voorkant.js). Rol je een andere inhoud uit onder een nummer dat er al eens stond, dan
// blijft iedereen die de oude heeft daaraan vastzitten. Dat gebeurt het makkelijkst na een
// terugdraai: de server staat dan weer op de oude nummers, maar bezoekers kunnen de kapotte
// versie nog bewaren. Daarom telt het hele boek mee en niet alleen wat er nu ligt.
//
//   node scripts/versieboek.js <boek>              kijkt na (1 = een nummer is hergebruikt)
//   node scripts/versieboek.js <boek> --schrijf    zet de huidige stand erbij
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { versies } = require('../lib/voorkant');

/** Regels "naam nummer som". `botsing` is wat onder hetzelfde nummer al eens iets anders was. */
function vergelijk(boek, nu) {
  const kent = new Map();
  for (const r of boek.split('\n').filter(Boolean)) { const [n, v, som] = r.split(' '); kent.set(`${n} ${v}`, som); }
  const botsing = [], erbij = [];
  for (const [n, v, som] of nu) {
    const was = kent.get(`${n} ${v}`);
    if (!was) erbij.push(`${n} ${v} ${som}`); else if (was !== som) botsing.push(`${n}?v=${v}`);
  }
  return { botsing, erbij };
}
module.exports = { vergelijk };

if (require.main === module) {
  const publiek = path.join(__dirname, '..', 'public'), bestand = process.argv[2];
  if (!bestand) { console.error('Gebruik: node scripts/versieboek.js <boek> [--schrijf]'); process.exit(2); }
  const nu = Object.entries(versies(publiek)).map(([n, v]) => [n, v, crypto.createHash('md5').update(fs.readFileSync(path.join(publiek, path.extname(n).slice(1), n))).digest('hex')]);
  const { botsing, erbij } = vergelijk(fs.existsSync(bestand) ? fs.readFileSync(bestand, 'utf8') : '', nu);
  if (botsing.length) { console.log(botsing.join('\n')); process.exit(1); }
  if (process.argv.includes('--schrijf') && erbij.length) fs.appendFileSync(bestand, erbij.join('\n') + '\n');
}
