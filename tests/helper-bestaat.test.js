const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');

// **Een helper die je aanroept maar niet meer bestaat, valt pas om op het
// moment dat iemand erop klikt.** Op 29 nov 2026 haalde de opruiming van de
// deur *Summons & Animal Forms* de functie `_statblokElders()` weg en liet één
// aanroep staan. Gevolg: het bewerkvenster van elk **naslagkaartje** (een
// conditie, een situatie, een lopend effect) gooide `_statblokElders is not
// defined` en bleef leeg. Twee weken lang, want `node --check` ziet het niet —
// een onbekende naam is pas bij het uitvoeren een fout — en er klikte niemand.
//
// Gevonden op 14 dec door in de browser op het potlood te drukken en naar de
// **afgewezen belofte** te luisteren: de fout kwam uit een `async` functie en
// stond dus niet in `window.onerror`.
describe('Elke _helper die wordt aangeroepen bestaat ook', () => {
  // Alleen dit bestand: het is het grootste en het veranderde het meest, en de
  // scan is hier nagelopen op valse treffers. Breder trekken kan, maar niet
  // met een regex die commentaar strijpt — zie de valkuil hieronder.
  const BESTAND = 'public/js/render-vaardigheden.js';

  it('in render-vaardigheden.js', () => {
    // **Niet eerst het commentaar strippen.** Dat klinkt netjes en is hier
    // juist fout: een `/*` in een string of een regex-literal laat zo'n
    // stripper doorlopen tot de volgende `*/`, en dan verdwijnen er échte
    // regels. Op combat-canvas.js slikt hij op die manier de definitie van
    // `_cameraTransform` op en meldt de scan een fout die er niet is.
    // Commentaar dat een naam mét haakje noemt levert dus hooguit een extra
    // "gedefinieerd", en dat is de veilige kant.
    const s = fs.readFileSync(path.join(W, BESTAND), 'utf8');
    const gebruikt = new Set([...s.matchAll(/(?<![.\w$])(_[A-Za-z][\w$]*)\s*\(/g)].map(m => m[1]));
    const def = new Set();
    const voeg = (re) => { for (const m of s.matchAll(re)) def.add(m[1]); };
    voeg(/(?:async\s+)?function\s*\*?\s*(_[\w$]+)/g);        // function _x(…)
    voeg(/(?:const|let|var)\s+(_[\w$]+)/g);                   // const _x = …
    voeg(/^\s*(?:async\s+)?\*?\s*(_[\w$]+)\s*\([^()]*\)\s*\{/gm); // _x(…) { … } in een object
    voeg(/window\.(_[\w$]+)\s*=/g);                           // window._x = …
    voeg(/\(\s*(_[\w$]+)\s*[,)]/g);                           // als parameter
    voeg(/,\s*(_[\w$]+)\s*[,)]/g);
    for (const m of s.matchAll(/import\s*\{([^}]*)\}/g)) {
      for (const d of m[1].split(',')) def.add(d.trim().split(/\s+as\s+/).pop());
    }
    const mist = [...gebruikt].filter(n => !def.has(n));
    assert.deepStrictEqual(mist, [],
      'deze helpers worden aangeroepen maar nergens gedefinieerd — dat is een ReferenceError zodra iemand erop klikt');
  });
});
