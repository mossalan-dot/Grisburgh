// **Een helper gebruiken die je niet geïmporteerd hebt, faalt stil.**
//
// `_variantNaamHint` in render-vaardigheden.js riep `keuzeWoord()` aan — een
// export van geeft.js die daar niet in de importregel stond. `node --check`
// ziet dat niet (het is geldige syntaxis), `scripts/modules-nakijken.sh` ook
// niet (het bestand párst prima), en de toetsen niet, want die lezen de
// broncode met een regex. Pas in de browser gooit hij een ReferenceError —
// midden in het tekenen van het formulier, dus **het venster ging gewoon niet
// open**. Zo gemeld: "de bewerkknop voor Ability Score Improvement lijkt niet
// meer in bewerkingsmodus te openen."
//
// Dit is dezelfde soort fout als de vergeten `window._x = _x` die in CLAUDE.md
// staat, maar dan aan de importkant. Deze toets neemt de **echte exports** van
// de gedeelde modules en kijkt per bestand of elke aanroep ervan ook binnen
// bereik is: geïmporteerd, of zelf gedeclareerd.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const JS = path.join(__dirname, '..', 'public', 'js');
const lees = (f) => fs.readFileSync(path.join(JS, f), 'utf8');

// De modules waar andere bestanden hun vocabulaire vandaan halen.
const GEDEELD = ['geeft.js', 'eisen.js', 'conditions.js'];

// Commentaar en strings eruit: een naam in een toelichting is geen aanroep, en
// precies dat liet een eerdere bewaker groen blijven.
function kaal(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')
    .replace(/'(?:[^'\\\n]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
}

function exportsVan(f) {
  const s = kaal(lees(f));
  const uit = new Set();
  for (const m of s.matchAll(/export\s+(?:const|let|function|class)\s+([A-Za-z_$][\w$]*)/g)) uit.add(m[1]);
  for (const m of s.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const deel of m[1].split(',')) {
      const naam = deel.trim().split(/\s+as\s+/).pop().trim();
      if (naam) uit.add(naam);
    }
  }
  return uit;
}

// Wat dit bestand binnen bereik heeft: zijn imports (ook hernoemd) plus alles
// wat het zelf bovenaan declareert.
function bereik(src) {
  const s = kaal(src);
  const uit = new Set();
  for (const m of s.matchAll(/import\s*\{([^}]*)\}\s*from/g)) {
    for (const deel of m[1].split(',')) {
      const naam = deel.trim().split(/\s+as\s+/).pop().trim();
      if (naam) uit.add(naam);
    }
  }
  for (const m of s.matchAll(/import\s+([A-Za-z_$][\w$]*)\s*,?\s*(?:\{|from)/g)) uit.add(m[1]);
  for (const m of s.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/g)) uit.add(m[1]);
  return uit;
}

describe('Gedeelde helpers zijn ook geïmporteerd', () => {
  const namen = new Map();   // export → uit welk bestand
  for (const g of GEDEELD) for (const n of exportsVan(g)) if (!namen.has(n)) namen.set(n, g);

  it('kent de exports van de gedeelde modules', () => {
    assert.ok(namen.size > 20, `maar ${namen.size} exports gevonden — de lezer werkt niet`);
    assert.equal(namen.get('keuzeWoord'), 'geeft.js');
    // `AB_NAAM` staat in geeft.js én in eisen.js; welke van de twee deze lezer
    // als eerste tegenkomt doet er niet toe — het gaat erom dát de naam bekend
    // is, want dan wordt een aanroep ervan nagekeken.
    assert.ok(namen.has('AB_NAAM'));
    assert.ok(namen.has('voorstelVoorBlad'));
  });

  it('roept er geen aan die buiten bereik staat', () => {
    const gaten = [];
    for (const f of fs.readdirSync(JS).filter(x => x.endsWith('.js'))) {
      if (GEDEELD.includes(f)) continue;
      const src = lees(f);
      const s = kaal(src);
      const binnen = bereik(src);
      for (const [naam, van] of namen) {
        // Alleen een kale aanroep telt: `x.keuzeWoord(` is een eigenschap van
        // iets anders, en `window.keuzeWoord(` net zo goed.
        const re = new RegExp(`(^|[^\\w$.])${naam}\\s*\\(`);
        if (re.test(s) && !binnen.has(naam)) gaten.push(`${f} roept ${naam}() aan (uit ${van})`);
      }
    }
    assert.deepEqual(gaten, [], `\n  ${gaten.join('\n  ')}\n`);
  });
});
