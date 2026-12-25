// ── Een steen per subclass ──
//
// De rand is van je class, de binnenkant van je subclass: een Hexblade en een
// Fathomless herken je allebei als Warlock, maar niet als dezelfde. Eén regel per
// subclass: materiaal, inkt, patroon, en als het nodig is de kleur van de lijn.
// Achter `|` staan andere namen voor hetzelfde (een oudere druk). Een naam telt
// als hij ergens in de volledige naam voorkomt, dus "Wild Magic (Chaos)" vindt
// *Wild Magic*. Wat hier niet staat, gooit met de steen van zijn class.
//
// `dobbel3d.js` leest dit via `globalThis._dobbelSub`; zet dit bestand dus eerder
// in de importlijst.

export const SUB = {
  barbarian: {
    'Berserker':          ['8e1512', 'ffe2c0', 'spetters', '3a0404'],
    'Wild Heart':         ['6b4a24', 'fbe6b8', 'poten', '2a1804'],
    'World Tree':         ['3c5a38', 'f2e2a4', 'wortels', 'c9a24a'],
    'Zealot':             ['c9a03a', '3a1204', 'stralen', '8e2208'],
    'Totem Warrior':      ['8a5a34', 'fff0cc', 'veren', '3a1a08'],
    'Battlerager':        ['4c4a4a', 'ffe6d0', 'tanden', 'b8b4ae'],
    'Ancestral Guardian': ['4a6a78', 'eafaff', 'rook', 'bfe6f2'],
    'Storm Herald':       ['34507a', 'fff2b0', 'schicht', 'ffe27a'],
    'Beast':              ['5a2a1a', 'ffe9c8', 'klauw', '180602'],
    'Wild Magic':         ['7a2a78', 'ffe67a', 'spiraal', '6af0d0'],
    'Giant':              ['5e6a70', 'fff4d6', 'runen', 'f0a24a'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Juggernaut': ['6e6256', 'fff2d8', 'barst', 'd8b890'],
  },
  bard: {
    'Lore':       ['4a3a78', 'ffeab0', 'letters', 'd8c4ff'],
    'Dance':      ['b03a6a', 'fff2dc', 'linten', 'ffc8a0'],
    'Glamour':    ['8a3a9a', 'fff0fa', 'sterren', 'ffc4f0'],
    'Valor':      ['8a2a2a', 'ffe6a8', 'zwaarden', 'e8c060'],
    'Whispers':   ['2e2838', 'e4d8f4', 'rook', '9a86c0'],
    'Creation':   ['2a4a7a', 'ffeeb8', 'balk', 'ffd070'],
    'Eloquence':  ['8a6a1e', 'fffbe8', 'letters', 'fff0b0'],
    'Spirits':    ['3a5a66', 'e8fff8', 'ogen', 'a4e8dc'],
    'Moon':       ['3a4668', 'f4f6ff', 'maan', 'd8e0ff'],
    'Swords':     ['56606e', 'fff6e0', 'zwaarden', 'd4dce8'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Tragedy': ['3a1622', 'ffdcd4', 'druppels', 'c8404a'],
    'Satire': ['2e6a4a', 'fff6c0', 'linten', 'ffb04a'],
  },
  cleric: {
    'Life':      ['e6dcb8', '7a1c14', 'hart', 'd8685a'],
    'Twilight':  ['4a3a6e', 'ffe9c4', 'maan', 'f0b46a'],
    'Light':     ['f0cc62', '6a2c00', 'stralen', 'fff6cc'],
    'War':       ['7a2420', 'ffe8b8', 'zwaarden', 'e8b458'],
    'Trickery':  ['3a4a3e', 'f0f4d0', 'linten', '9ad48a'],
    'Knowledge': ['2e4a72', 'fff0c0', 'letters', 'c8dcff'],
    'Nature':    ['4e7034', 'fff8d0', 'bladeren', 'b8dc78'],
    'Tempest':   ['2c4664', 'f4fbff', 'schicht', 'a8dcff'],
    'Death':     ['2a2a28', 'e6e0c8', 'schedels', 'a8a48e'],
    'Arcana':    ['3e3a8a', 'fff4c8', 'runen', 'b8b0ff'],
    'Forge':     ['8a3a14', 'ffeeb0', 'hamer', 'ffb04a'],
    'Grave':     ['5a5a5c', 'f6f2e4', 'schedels', '1e1e20'],
    'Order':     ['e2ddd0', '2a3a72', 'ketting', '6a7ab8'],
    'Peace':     ['a8c8d0', '1e3e4a', 'veren', 'ffffff'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Blood': ['6a0e18', 'ffe4dc', 'druppels', 'f0605a'],
    'Moon': ['39507e', 'f6f8ff', 'maan', 'd0dcff'],
    'Solidarity': ['b88a4a', '2a1604', 'ketting', 'fff0c4'],
    'Strength': ['8a4e2a', 'fff4d8', 'hamer', 'ffcf8a'],
    'Ambition': ['4e1e5a', 'ffe8a0', 'kroon', 'e8b84a'],
    'Zeal': ['b04a18', 'fff6d4', 'vlam', 'ffd060'],
    'Protection': ['4a6e8a', 'fafcff', 'schubben', 'c4e2f4'],
    'City': ['5a5348', 'fff2cc', 'raster', 'e0c080'],
  },
  druid: {
    'Land':     ['5a6a34', 'fff6cc', 'wortels', '24300c'],
    'Moon':     ['34405e', 'f4f4e4', 'maan', 'e4e8f8'],
    'Sea':      ['1e5a70', 'e8fffa', 'golven', '8adce0'],
    'Stars':    ['1c2348', 'fff4cc', 'baan', 'c4d0ff'],
    'Dreams':   ['6a4a8a', 'fff0fc', 'spiraal', 'e8b8f0'],
    'Shepherd': ['7a6a44', 'fffae0', 'poten', 'f4e4b0'],
    'Spores':   ['5a4a50', 'f0ffc8', 'stippen', 'b8d868'],
    'Wildfire': ['a03e12', 'ffeeb4', 'vlam', 'ffb83e'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Blighted': ['2e2a2e', 'e4f4b8', 'doorns', '94b04a'],
    'Twilight': ['43305c', 'ffe8cc', 'schedels', 'e09a5a'],
  },
  fighter: {
    'Champion':      ['8a6a1c', 'fffbea', 'kroon', 'ffe58a'],
    'Battle Master': ['3a4450', 'f4e6c0', 'raster', 'a8b8c8'],
    'Eldritch Knight': ['34407a', 'eaf0ff', 'runen', '9ab4ff'],
    'Psi Warrior':   ['4a5a8a', 'f8eaff', 'kringen', 'd8a4f4'],
    'Banneret|Purple Dragon': ['5a2a6a', 'ffe9b0', 'schubben', 'c49ad8'],
    'Arcane Archer': ['2e5a50', 'fff4c8', 'pijlen', '8ae8c8'],
    'Cavalier':      ['6e4a2a', 'fff2d4', 'ketting', 'e4c08a'],
    'Samurai':       ['8e1c22', 'fff6ea', 'bloesem', 'ffc0c4'],
    'Rune Knight':   ['4e5a5e', 'ffd890', 'runen', 'ff9a3a'],
    'Echo Knight':   ['5c6272', 'f6f8ff', 'kringen', '1c202c'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Sorrow Knight': ['2c2a3e', 'e8e6f8', 'druppels', '8a92d0'],
    'Brute': ['74301e', 'ffeccc', 'spetters', '2a0a02'],
    'Monster Hunter': ['44502e', 'fbf4cc', 'klauw', 'c8c070'],
    'Sharpshooter': ['1f4058', 'fff2cc', 'kring', '8ac8e8'],
    'Scout': ['566236', 'fffbdc', 'bladeren', 'c4d48a'],
  },
  monk: {
    'Open Hand':     ['b8923c', '3a1c04', 'kring', '6a3a08'],
    'Shadow':        ['24242e', 'dcd8ea', 'rook', '7a74a0'],
    'Elements|Four Elements': ['2e6a78', 'fff6d0', 'golven', 'ffb86a'],
    'Mercy':         ['7a2a30', 'fff0e4', 'druppels', 'f4a8a0'],
    'Long Death':    ['32342c', 'e8ecc8', 'schedels', '94a06a'],
    'Drunken Master': ['8a4a1e', 'fff2c8', 'linten', 'ffd07a'],
    'Kensei':        ['3a3e44', 'fff6e6', 'zwaarden', 'c8ccd4'],
    'Sun Soul':      ['c8761a', 'fff8dc', 'stralen', 'ffe07a'],
    'Astral Self':   ['3a2a7a', 'f0e8ff', 'sterren', 'b8a4ff'],
    'Ascendant Dragon': ['2a6a4a', 'fff0c0', 'schubben', '8ae0a4'],
    'Mystic Arts':   ['5a3a86', 'fff0d0', 'runen', 'd4b4ff'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Cobalt Soul': ['1c3f9a', 'f6f8ff', 'ogen', '8ab8ff'],
    'Tranquility': ['7a9a8a', '10261c', 'bloesem', 'f4fff4'],
  },
  paladin: {
    'Devotion':    ['e4e0d4', '1e3a78', 'stralen', 'c8a03c'],
    'Ancients':    ['3e6a3c', 'fff4c4', 'bladeren', 'a8dc84'],
    'Glory':       ['b8862a', 'fffdf0', 'kroon', 'fff0a8'],
    'Vengeance':   ['3a2228', 'ffd8cc', 'snede', 'e02c2c'],
    'Oathbreaker': ['242026', 'f0c8c0', 'barst', 'a83a34'],
    'Conquest':    ['5a1a1a', 'ffe2c4', 'tanden', 'c8b49a'],
    'Redemption':  ['b4c4d4', '1c3050', 'veren', 'ffffff'],
    'Watchers':    ['2a4a5e', 'f0fcff', 'ogen', '8ad4e8'],
    'Crown':       ['6a2440', 'ffe8a4', 'kroon', 'f0c050'],
    'Noble Genies': ['1e6a78', 'fff2bc', 'linten', 'ffcf6a'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Open Sea': ['124e78', 'f0fcff', 'golven', '7ad4ec'],
    'Treachery': ['33402a', 'f0ecc0', 'web', 'a0b85a'],
    'Spellguard': ['4a3a92', 'fff4d0', 'kubus', 'bcacff'],
  },
  ranger: {
    'Hunter':         ['4e5a2e', 'fff4d0', 'pijlen', 'd8c88a'],
    'Beast Master':   ['7a4e2a', 'fff0d0', 'poten', '34180a'],
    'Fey Wanderer':   ['7a4a8a', 'f4ffe4', 'bloesem', 'c4f4a8'],
    'Gloom Stalker':  ['1e2230', 'd4e0f0', 'ogen', '6a8ac0'],
    'Horizon Walker': ['2e5a8a', 'fff6e0', 'baan', 'a8e0ff'],
    'Monster Slayer': ['5a2424', 'fff0dc', 'klauw', '1a0404'],
    'Swarmkeeper':    ['6a5a1e', 'fffbd4', 'stippen', '1e1804'],
    'Drakewarden':    ['7a2e1e', 'ffecc0', 'schubben', 'f0a060'],
    'Hollow Warden':  ['38402e', 'e8f0c8', 'doorns', '9ab06a'],
    'Winter Walker':  ['5a86a4', 'ffffff', 'kristal', 'e4f6ff'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Primeval Guardian': ['2f6238', 'fdf6cc', 'wortels', 'a8d480'],
  },
  rogue: {
    'Thief':            ['5a4a2a', 'fff2c4', 'munten', 'ecc85a'],
    'Swashbuckler':     ['7a1e3a', 'fff0d4', 'golven', 'f4b88a'],
    'Arcane Trickster': ['3a2e7a', 'fdf0ff', 'sterren', 'd49af4'],
    'Assassin':         ['1c1a1e', 'f0d0cc', 'druppels', 'c01c24'],
    'Soulknife':        ['4a2a6e', 'f0f4ff', 'zwaarden', '9ac4ff'],
    'Inquisitive':      ['4a4238', 'fff6dc', 'ogen', 'd8b47a'],
    'Mastermind':       ['26383e', 'f4ecd0', 'web', '94b8b8'],
    'Scout':            ['46583a', 'fbf6d4', 'bladeren', 'a4bc7a'],
    'Phantom':          ['3a4e54', 'e4fffa', 'schedels', '8ad0c8'],
    'Scion of the Three': ['4a1418', 'ffe0c8', 'schedels', 'e0503c'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Magic Stealer': ['1e4a5a', 'f4f0ff', 'spiraal', '8af0e8'],
  },
  sorcerer: {
    'Draconic|Dragon': ['8e2a1a', 'ffe8a8', 'schubben', 'f4b04a'],
    'Wild Magic':  ['7a2a9a', 'fff6a8', 'spiraal', '5af0c8', 'b03a4a'],
    'Clockwork':   ['8a6a30', 'fff8e0', 'klok', 'ffe09a'],
    'Aberrant':    ['3e3a5a', 'e8ffd4', 'tentakels', 'a86ad0'],
    'Divine Soul': ['e8d8a4', '6a2a08', 'veren', 'ffffff'],
    'Shadow':      ['221e2a', 'dcd0f0', 'rook', '6a5a94'],
    'Storm':       ['2a5276', 'f6fcff', 'schicht', 'a0e4ff'],
    'Spellfire':   ['2a4aa0', 'f4faff', 'vlam', '9ae0ff', '1c7aa8'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Lunar': ['5a628e', 'ffffff', 'maan', 'e8ecff'],
    'Runechild': ['1e6a62', 'fff2c0', 'runen', '7af0d0'],
    'Stone': ['5a564e', 'fff4dc', 'barst', 'c8bca4'],
    'Phoenix': ['c4480e', 'fff8d0', 'veren', 'ffd84a'],
    'Sea': ['14607a', 'ecfffc', 'golven', '84e0e4'],
    'Giant Soul': ['4a5e74', 'fff0d0', 'runen', 'a8d0f0'],
    'Pyromancer': ['941c0a', 'ffeea8', 'vlam', 'ff9a2a'],
  },
  warlock: {
    'Fiend':         ['7e1a12', 'ffe0a4', 'vlam', 'ff8a2a'],
    'Archfey':       ['5a2e7a', 'ecffd0', 'doorns', '8ae07a'],
    'Celestial':     ['e2cc8a', '5a2404', 'stralen', 'fffbe0'],
    'Great Old One': ['1e4a42', 'e4ffd8', 'tentakels', '6ad8a0'],
    'Undying':       ['54503e', 'fff6d0', 'klok', 'c8bc8a'],
    'Hexblade':      ['2a2832', 'ead8ff', 'zwaarden', '9a5ae0'],
    'Fathomless':    ['12405a', 'd8fff8', 'golven', '3ec4c4'],
    'Genie':         ['1e6a86', 'fff0b0', 'linten', 'ffc85a'],
    'Undead':        ['34402e', 'eeffcc', 'schedels', '9ad06a'],
    'Vestige':       ['6a5a72', 'fff4e4', 'barst', '221a2a'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Raven Queen': ['16161e', 'e4e8f4', 'veren', '7a86a8'],
    'Seeker': ['2a3a7e', 'fffae0', 'baan', 'a8c4ff'],
    'Ghost in the Machine': ['2e4a3e', 'd4ffe4', 'raster', '4ae08a'],
  },
  wizard: {
    'Evoker|Evocation':       ['96340e', 'fff0b4', 'vlam', 'ffc04a'],
    'Abjurer|Abjuration':     ['2a5a9a', 'f8fcff', 'kubus', 'a8dcff'],
    'Diviner|Divination':     ['5a4a8e', 'fff8dc', 'ogen', 'd4c4ff'],
    'Illusionist|Illusion':   ['7a3a86', 'f4fff8', 'linten', '8af0e0', '2e6a8a'],
    'War Magic':              ['4a3436', 'ffe8c8', 'zwaarden', 'd88a5a'],
    'Scribes':                ['d4c08e', '2a1c48', 'letters', '5a4470'],
    'Chronurgy':              ['3a4a5a', 'ffedb8', 'klok', 'e8c470'],
    'Graviturgy':             ['241e3e', 'ece4ff', 'kringen', '8a74d8'],
    'Bladesinger|Bladesinging': ['2e6a70', 'fff6dc', 'zwaarden', 'a8f0e4'],
    'Conjurer|Conjuration':   ['8a6a22', 'fffbe4', 'baan', 'ffeaa0'],
    'Enchanter|Enchantment':  ['a83a72', 'fff4fa', 'spiraal', 'ffbcdc'],
    'Necromancer|Necromancy': ['2a3226', 'e4f8c4', 'schedels', '7ab05a'],
    'Transmuter|Transmutation': ['3a6a52', 'fff0c4', 'kubus', 'e8c45a'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Blood Magic': ['7a1420', 'ffe8dc', 'druppels', 'f0686a'],
    'Invention': ['7a5226', 'fff6d8', 'tandwiel', 'f0c47a'],
    'Onomancy': ['2c5e44', 'fff8d8', 'letters', 'a0e0b4'],
    'Theurgy': ['e6dcc0', '5a2a08', 'stralen', 'd8a83a'],
    'Lore Mastery': ['46266a', 'fff0c8', 'letters', 'cca4f4'],
    'Technomancy': ['14464e', 'd8fff4', 'raster', '3ae8c0'],
  },
  artificer: {
    'Alchemist':    ['4a6a2e', 'fbffd4', 'stippen', 'c8ec6a'],
    'Armorer':      ['5a626a', 'fff4dc', 'schubben', 'c8d0d8'],
    'Artillerist':  ['7a2e1a', 'fff0c4', 'pijlen', 'ffa45a'],
    'Battle Smith': ['4a4e58', 'ffe4b0', 'hamer', 'e0a45a'],
    'Cartographer': ['cbb27a', '4a1c0a', 'raster', '7a4a20'],
    'Reanimator':   ['3a4a46', 'e8ffe0', 'schicht', '8af08a'],
    // Partnerboeken, digitale uitgaven en playtests.
    'Archivist': ['33406e', 'fff4d0', 'letters', 'a4b8f0'],
    'Gunsmith': ['36302c', 'ffe8c4', 'kring', 'd89a54'],
  },
  'blood hunter': {
    'Ghostslayer':  ['4a5a66', 'f4fcff', 'rook', 'c8ecf8'],
    'Lycan':        ['4a3424', 'ffeccc', 'klauw', 'c02a20'],
    'Mutant':       ['3e5a26', 'f8ffcc', 'druppels', 'b4e850'],
    'Profane Soul': ['3a1a4a', 'ffd8f0', 'oog', 'd03a6a'],
  },
};

// Welke regel hoort er bij de naam op het blad?
export function zoekSub(klasse, naam) {
  const n = String(naam || '').toLowerCase();
  if (!n) return null;
  // De langste naam wint: "Battle Smith" is geen "Smith".
  let beste = null, lang = 0;
  for (const sleutel of Object.keys(SUB[klasse] || {})) for (const w of sleutel.toLowerCase().split('|')) {
    if (w.length > lang && new RegExp(`\\b${w}\\b`).test(n)) { beste = sleutel; lang = w.length; }
  }
  return beste;
}

// ── De patronen ── zelfde maat als in dobbel3d.js: honderdsten van de straal, het
// getal in het midden, dus de tekening leeft in de ring eromheen.
const TAU = Math.PI * 2;
const rond = (n, q, doe, van = 0) => { for (let i = 0; i < n; i++) { const h = van + i * TAU / n; doe(Math.cos(h) * q, Math.sin(h) * q, h, i); } };
const poly = (p, punten) => { punten.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q[0], q[1])); p.closePath(); };
// Een vorm in eigen maten neerzetten: gedraaid, geschaald, verschoven.
const zet = (x, y, h, s, punten) => punten.map(([a, b]) => [x + (a * Math.cos(h) - b * Math.sin(h)) * s, y + (a * Math.sin(h) + b * Math.cos(h)) * s]);
const blad = (p, x, y, h, l, b) => {
  const [t, a, c] = zet(x, y, h, 1, [[l, 0], [l * 0.45, -b], [l * 0.45, b]]);
  p.moveTo(x, y); p.quadraticCurveTo(a[0], a[1], t[0], t[1]); p.quadraticCurveTo(c[0], c[1], x, y);
};
const kras = (p, x, y, h, stap, n, r) => { p.moveTo(x, y); for (let i = 0; i < n; i++) { h += (r() - 0.5) * 1.1; x += Math.cos(h) * stap; y += Math.sin(h) * stap; p.lineTo(x, y); } };

export const PATROON = {
  spetters: { vul: true, teken(p, r) { for (let i = 0; i < 30; i++) { const h = r() * TAU, q = 34 + r() * 62, s = 2 + r() ** 3 * 13, x = Math.cos(h) * q, y = Math.sin(h) * q; p.moveTo(x + s, y); p.arc(x, y, s, 0, 7); if (s > 6) blad(p, x, y, h, s * 3.2, s * 0.6); } } },
  poten: { vul: true, teken(p, r) { rond(5, 62, (x, y, h) => { const d = h + r(); const [m] = zet(x, y, d, 1, [[0, 4]]); p.moveTo(m[0] + 9, m[1]); p.arc(m[0], m[1], 9, 0, 7); for (const [a, b] of [[-12, -6], [-4, -13], [6, -12], [13, -4]]) { const [q] = zet(x, y, d, 1, [[a, b]]); p.moveTo(q[0] + 4, q[1]); p.arc(q[0], q[1], 4, 0, 7); } }, r() * 6); } },
  wortels: { dik: 5, teken(p, r) { rond(7, 40, (x, y, h) => { kras(p, x, y, h, 16, 5, r); kras(p, x * 1.4, y * 1.4, h + 0.7, 13, 4, r); }, r() * 6); p.moveTo(38, 0); p.arc(0, 0, 38, 0, 7); } },
  veren: { vul: true, teken(p, r) { rond(9, 38, (x, y, h, i) => { blad(p, x, y, h + 0.35, 48 + (i % 3) * 12, 13); }, r()); } },
  tanden: { vul: true, teken(p, r) { rond(14, 112, (x, y, h, i) => { const l = i % 2 ? 40 : 58; poly(p, zet(x, y, h + Math.PI, 1, [[0, -19], [l, 4], [0, 19]])); }, r()); } },
  rook: { dik: 6, teken(p, r) { for (let i = 0; i < 8; i++) { const x = -90 + i * 26, f = r() * 6; for (let k = 0; k <= 20; k++) p[k ? 'lineTo' : 'moveTo'](x + Math.sin(k * 0.45 + f) * (4 + k * 0.7), 110 - k * 11); } } },
  schicht: { vul: true, teken(p, r) { rond(4, 66, (x, y, h, i) => poly(p, zet(x, y, (r() - 0.5) * 0.9, i % 2 ? 1.05 : 1.5, [[4, -26], [-12, 4], [-2, 4], [-7, 26], [13, -6], [2, -6], [11, -26]])), 0.5 + r()); } },
  spiraal: { dik: 6, teken(p, r) { for (const v of [0, Math.PI]) for (let i = 0; i <= 70; i++) { const h = v + i * 0.13 + r() * 0.02, q = 22 + i * 1.35; p[i ? 'lineTo' : 'moveTo'](Math.cos(h) * q, Math.sin(h) * q); } } },
  runen: { dik: 5, teken(p, r) { rond(8, 66, (x, y, h) => { const v = [[[0, -13], [0, 13]], [[0, -13], [10, -4], [0, 3]], [[0, -13], [-9, -5]], [[0, 0], [10, 9]], [[-8, 13], [0, 3], [8, 13]], [[-9, 0], [9, -8]]]; for (const l of [v[0], v[1 + Math.floor(r() * 5)], v[1 + Math.floor(r() * 5)]]) zet(x, y, h + Math.PI / 2, 1.15, l).forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q[0], q[1])); }); p.moveTo(46, 0); p.arc(0, 0, 46, 0, 7); p.moveTo(88, 0); p.arc(0, 0, 88, 0, 7); } },
  letters: { dik: 4, teken(p, r) { for (let y = -92; y < 100; y += 13) for (let x = -100; x < 100;) { const l = 8 + r() * 26; p.moveTo(x, y); p.lineTo(x + l, y); x += l + 7; } } },
  linten: { vul: true, teken(p, r) { for (let i = 0; i < 4; i++) { const y = -84 + i * 50 + r() * 10, f = r() * 6, a = []; for (let k = 0; k <= 24; k++) { const x = -112 + k * 9.4; a.push([x, y + Math.sin(k * 0.42 + f) * 17, 6.5 * Math.abs(Math.cos(k * 0.42 + f)) + 1]); } poly(p, [...a.map(q => [q[0], q[1] - q[2]]), ...a.reverse().map(q => [q[0], q[1] + q[2]])]); } } },
  zwaarden: { vul: true, teken(p, r) { const t = (r() - 0.5) * 0.3; for (const h of [Math.PI / 4 + t, Math.PI * 0.75 + t]) { poly(p, zet(0, 0, h, 1, [[108, 0], [92, -9], [-54, -9], [-54, 9], [92, 9]])); poly(p, zet(0, 0, h, 1, [[-54, -26], [-63, -26], [-63, 26], [-54, 26]])); poly(p, zet(0, 0, h, 1, [[-63, -5], [-94, -5], [-94, 5], [-63, 5]])); } } },
  ogen: { dik: 4, teken(p, r) { rond(7, 66, (x, y, h) => { const b = 15 + r() * 5; p.moveTo(x - b, y); p.quadraticCurveTo(x, y - b, x + b, y); p.quadraticCurveTo(x, y + b, x - b, y); p.moveTo(x + 3, y); p.arc(x, y, 3, 0, 7); }, r() * 6); } },
  maan: { vul: true, teken(p, r) { p.moveTo(-20, -74); p.arc(8, 0, 80, -1.95, 1.95, true); p.bezierCurveTo(-72, 44, -72, -44, -20, -74); rond(5, 72, (x, y, h, i) => { const s = i % 2 ? 6 : 10; p.moveTo(x, y - s); for (const [a, b] of [[s, 0], [0, s], [-s, 0], [0, -s]]) p.quadraticCurveTo(x, y, x + a, y + b); }, -1 + r() * 0.3); } },
  hart: { vul: true, teken(p, r) { rond(7, 66, (x, y, h, i) => { const s = i % 2 ? 9 : 14; p.moveTo(x, y + s); p.bezierCurveTo(x - s * 1.9, y - s * 0.2, x - s * 0.8, y - s * 1.5, x, y - s * 0.4); p.bezierCurveTo(x + s * 0.8, y - s * 1.5, x + s * 1.9, y - s * 0.2, x, y + s); }, r() * 6); } },
  schedels: { vul: true, evenodd: true, teken(p, r) { rond(6, 65, (x, y, h, i) => { const s = i % 2 ? 0.95 : 1.3; p.moveTo(x + 13 * s, y - 3 * s); p.arc(x, y - 3 * s, 13 * s, 0, 7); p.rect(x - 7 * s, y + 10.5 * s, 14 * s, 6 * s); for (const k of [-5, 5]) { p.moveTo(x + (k + 3.6) * s, y - 2 * s); p.arc(x + k * s, y - 2 * s, 3.6 * s, 0, 7); } poly(p, [[x, y + 3 * s], [x - 2 * s, y + 7 * s], [x + 2 * s, y + 7 * s]]); }, r() * 6); } },
  ketting: { dik: 5.5, teken(p, r) { rond(12, 64, (x, y, h, i) => { p.moveTo(...zet(x, y, h + Math.PI / 2, 1, [[21, 0]])[0]); p.ellipse(x, y, 21, i % 2 ? 9 : 4, h + Math.PI / 2, 0, 7); }, r()); } },
  bladeren: { vul: true, teken(p, r) { for (let i = 0; i < 20; i++) { const h = i * 2.4, q = 36 + i * 3.2; blad(p, Math.cos(h) * q, Math.sin(h) * q, h + 0.6 + r(), 26 + r() * 10, 13); } } },
  golven: { dik: 5, teken(p, r) { const f = r() * 20; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = -120 + i * 30 + (j % 2) * 15 + f, y = -100 + j * 25; p.moveTo(x, y); p.quadraticCurveTo(x + 12, y - 20, x + 24, y - 4); p.quadraticCurveTo(x + 25, y + 3, x + 18, y + 1); } } },
  baan: { dik: 3.5, teken(p, r) { const t = r() * 3; for (const [a, b, h] of [[96, 40, t], [96, 40, t + 1.05], [96, 40, t + 2.1]]) { p.moveTo(Math.cos(h) * a, Math.sin(h) * a); p.ellipse(0, 0, a, b, h, 0, 7); const [q] = zet(0, 0, h, 1, [[a * 0.7, b * 0.71]]); for (const s of [3, 6]) { p.moveTo(q[0] + s, q[1]); p.arc(q[0], q[1], s, 0, 7); } } } },
  stippen: { vul: true, teken(p, r) { for (let i = 0; i < 44; i++) { const h = i * 2.4 + r() * 0.4, q = 32 + i * 1.7, s = 2 + r() * 7; p.moveTo(Math.cos(h) * q + s, Math.sin(h) * q); p.arc(Math.cos(h) * q, Math.sin(h) * q, s, 0, 7); } } },
  kroon: { vul: true, evenodd: true, teken(p) { const a = []; rond(24, 1, (x, y, h, i) => { const q = i % 2 ? 58 : 92; a.push([x * q, y * q]); }); poly(p, a); p.moveTo(46, 0); p.arc(0, 0, 46, 0, 7); rond(12, 78, (x, y) => { p.moveTo(x + 3.4, y); p.arc(x, y, 3.4, 0, 7); }); } },
  raster: { dik: 3, teken(p, r) { for (let i = -4; i <= 4; i++) { p.moveTo(i * 26, -112); p.lineTo(i * 26, 112); p.moveTo(-112, i * 26); p.lineTo(112, i * 26); } rond(3, 58, (x, y) => { p.moveTo(x - 8, y - 8); p.lineTo(x + 8, y + 8); p.moveTo(x + 8, y - 8); p.lineTo(x - 8, y + 8); }, r() * 6); } },
  kringen: { dik: 5, teken(p, r) { for (let i = 0; i < 5; i++) { const q = 40 + i * 15, van = r() * 6; p.moveTo(Math.cos(van) * q, Math.sin(van) * q); p.arc(0, 0, q, van, van + 5 - i * 0.5); } } },
  schubben: { dik: 4, teken(p) { for (let j = 0; j < 12; j++) for (let i = 0; i < 9; i++) { const x = -120 + i * 30 + (j % 2) * 15, y = -110 + j * 20; p.moveTo(x - 15, y); p.quadraticCurveTo(x - 13, y + 18, x, y + 26); p.quadraticCurveTo(x + 13, y + 18, x + 15, y); } } },
  pijlen: { vul: true, teken(p, r) { rond(5, 38, (x, y, h) => { poly(p, zet(x, y, h, 1, [[0, -2.4], [48, -2.4], [48, -11], [70, 0], [48, 11], [48, 2.4], [0, 2.4]])); poly(p, zet(x, y, h, 1, [[0, 0], [-7, -9], [6, -9], [13, 0], [6, 9], [-7, 9]])); }, r() * 6); } },
  bloesem: { vul: true, teken(p, r) { rond(6, 64, (x, y, h, i) => { const s = i % 2 ? 0.75 : 1.15; rond(5, 1, (a, b, q) => blad(p, x, y, q, 19 * s, 12 * s), r() * 3); }, r() * 6); } },
  druppels: { vul: true, teken(p, r) { for (let i = 0; i < 15; i++) { const h = i * 2.4 + r() * 0.3, q = 40 + i * 4, x = Math.cos(h) * q, y = Math.sin(h) * q, s = 5 + r() * 7; p.moveTo(x, y - s * 2.1); p.bezierCurveTo(x + s * 0.4, y - s, x + s, y - s * 0.5, x + s, y); p.arc(x, y, s, 0, Math.PI); p.bezierCurveTo(x - s, y - s * 0.5, x - s * 0.4, y - s, x, y - s * 2.1); } } },
  barst: { dik: 5, teken(p, r) { rond(6, 30, (x, y, h) => { kras(p, x, y, h, 17, 6, r); kras(p, x * 1.9, y * 1.9, h + 0.9, 13, 3, r); }, r() * 6); } },
  doorns: { dik: 5, teken(p, r) { const f = r() * 6; for (const q of [48, 78]) { for (let i = 0; i <= 60; i++) { const h = i * TAU / 60, z = q + Math.sin(h * 5 + f) * 8; p[i ? 'lineTo' : 'moveTo'](Math.cos(h) * z, Math.sin(h) * z); } rond(q === 48 ? 9 : 14, q, (x, y, h, i) => { const u = i % 2 ? 1 : -1; p.moveTo(x, y); p.lineTo(x + Math.cos(h + 0.5) * 16 * u, y + Math.sin(h + 0.5) * 16 * u); }); } } },
  kristal: { dik: 4, teken(p, r) { rond(5, 66, (x, y, d) => rond(6, 1, (a, b) => { const l = 21; p.moveTo(x, y); p.lineTo(x + a * l, y + b * l); for (const z of [-0.8, 0.8]) { const h = Math.atan2(b, a) + z; p.moveTo(x + a * l * 0.55, y + b * l * 0.55); p.lineTo(x + a * l * 0.55 + Math.cos(h) * 8, y + b * l * 0.55 + Math.sin(h) * 8); } }, d), r() * 6); } },
  munten: { dik: 4, teken(p, r) { rond(7, 65, (x, y) => { const s = 13 + r() * 5; for (const q of [s, s * 0.68]) { p.moveTo(x + q, y); p.arc(x, y, q, 0, 7); } p.moveTo(x, y - s * 0.35); p.lineTo(x, y + s * 0.35); }, r() * 6); } },
  web: { dik: 3, teken(p) { rond(10, 118, (x, y) => { p.moveTo(x * 0.2, y * 0.2); p.lineTo(x, y); }); for (const q of [36, 54, 74, 98]) rond(10, q, (x, y, h) => { const v = h + TAU / 10, m = h + TAU / 20; p.moveTo(x, y); p.quadraticCurveTo(Math.cos(m) * q * 0.8, Math.sin(m) * q * 0.8, Math.cos(v) * q, Math.sin(v) * q); }); } },
  klok: { dik: 5, teken(p, r) { for (const q of [44, 86]) { p.moveTo(q, 0); p.arc(0, 0, q, 0, 7); } rond(12, 1, (x, y, h, i) => { const v = i % 3 ? 72 : 60; p.moveTo(x * v, y * v); p.lineTo(x * 86, y * 86); }); const h = r() * 6; p.moveTo(0, 0); p.lineTo(Math.cos(h) * 66, Math.sin(h) * 66); p.moveTo(0, 0); p.lineTo(Math.cos(h + 2) * 50, Math.sin(h + 2) * 50); } },
  tentakels: { dik: 8, teken(p, r) { rond(7, 112, (x, y, h) => { const u = r() > 0.5 ? 1 : -1; p.moveTo(x, y); p.bezierCurveTo(Math.cos(h + 0.4 * u) * 84, Math.sin(h + 0.4 * u) * 84, Math.cos(h - 0.35 * u) * 66, Math.sin(h - 0.35 * u) * 66, Math.cos(h) * 44, Math.sin(h) * 44); p.arc(Math.cos(h + 0.22 * u) * 46, Math.sin(h + 0.22 * u) * 46, 8, h, h + 4 * u, u < 0); }, r()); } },
  kubus: { dik: 4, teken(p) { const m = 34, dx = m * Math.sqrt(3); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = i * dx + (j % 2 ? dx / 2 : 0), y = j * m * 1.5; for (let k = 0; k < 3; k++) { const h = Math.PI / 6 + k * TAU / 3; p.moveTo(x, y); p.lineTo(x + Math.cos(h) * m, y + Math.sin(h) * m); } for (let k = 0; k < 6; k++) { const h = Math.PI / 6 + k * TAU / 6; p[k ? 'lineTo' : 'moveTo'](x + Math.cos(h) * m, y + Math.sin(h) * m); } p.closePath(); } } },
};

if (typeof globalThis !== 'undefined') globalThis._dobbelSub = { SUB, PATROON, zoekSub };
