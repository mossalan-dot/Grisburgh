// Waaruit een class of een subclass je laat kiezen: Blood Curses, Metamagic,
// de Arcane Shots van een Arcane Archer. Dit bestand weet niets van een scherm:
// het krijgt de lijsten en de progressie, en geeft de kaartjes terug. Daardoor
// kan een toets het echt draaien op de meegeleverde bronnen.
//
// Een lijst zonder `subklasse` hoort bij de class. Mét hoort hij bij die ene
// subclass, en ligt hij pas in het raster als je die aanvinkt.

const klein = (s) => String(s ?? '').trim().toLowerCase();
const veilig = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]");

// De naam zoals hij in de progressie staat, ongeacht hoofdletters.
const vindSleutel = (bak, naam) => Object.keys(bak || {}).find(k => klein(k) === klein(naam)) || '';

// Een optie staat in de tekst van zijn feature als een vet begin van een
// alinea: `***Banishing Shot.*** Your…`, `***Hill Rune (7th Level or Higher)***. …`
// of `**Careful Spell**` met de tekst eronder.
const kopRegex = (naam) => new RegExp(`(^|\\n)[ \\t]*\\*{2,3}${veilig(naam)}(?: \\([^)\\n]*\\))?[.:]?\\*{2,3}[.:]?[ \\t]*`, 'i');

/**
 * De tekst van een optie, uit de feature die hem al draagt. Hij loopt tot de
 * eerstvolgende optie uit dezelfde lijst. Staat hij er niet in: een lege string.
 */
export function optieTekst(desc, naam, namen = []) {
  const s = String(desc || '');
  const m = kopRegex(naam).exec(s);
  if (!m) return '';
  const rest = s.slice(m.index + m[0].length);
  let eind = rest.length;
  for (const ander of namen) {
    if (klein(ander) === klein(naam)) continue;
    const n = kopRegex(ander).exec(rest);
    if (n && n.index < eind) eind = n.index;
  }
  return rest.slice(0, eind).trim();
}

/**
 * Alle optiekaartjes, op volgorde van de lijsten.
 *
 * `lijsten` levert de app mee, `eigen` staat in `meta.klassekeuzes`, `teksten`
 * is naam → SRD-tekst. Een class of subclass die niet in de progressie staat
 * levert niets op: die heeft de DM weggehaald of voor zijn spelers verborgen.
 */
export function optieKaarten({ lijsten = [], eigen = [], prog = {}, teksten = {} } = {}) {
  const uit = [];
  const plek = (o) => {
    const bron = vindSleutel(prog.classes, o.klasse);
    if (!bron) return null;
    const klasse = prog.classes[bron];
    if (!o.subklasse) return { bron, sub: '', houder: klasse };
    const sub = vindSleutel(klasse.subclasses, o.subklasse);
    return sub ? { bron, sub, houder: klasse.subclasses[sub] } : null;
  };
  const uitFeature = (houder, naam, namen) => {
    for (const f of Object.values(houder?.levels || {}).flat()) {
      const t = optieTekst(f?.desc, naam, namen);
      if (t) return t;
    }
    return '';
  };
  const id = (p, naam) => `${p.bron}|${p.sub}|${klein(naam)}`;

  // Wat de campagne zelf schreef wint van een gelijknamige uit de lijst.
  const eigenIds = new Set();
  for (const o of eigen) {
    const p = o?.naam && plek(o);
    if (p) eigenIds.add(id(p, o.naam));
  }

  for (const l of lijsten) {
    const p = plek(l);
    if (!p) continue;
    const namen = (l.opties || []).map(o => o.naam);
    for (const o of (l.opties || [])) {
      if (eigenIds.has(id(p, o.naam))) continue;
      const desc = teksten[o.naam] || uitFeature(p.houder, o.naam, namen);
      uit.push({ bron: p.bron, sub: p.sub, level: o.level || 0, naam: o.naam, desc,
        sectie: l.label, bijFeature: l.bij, uitleg: l.uitleg || '', bronTekst: l.boek || '', elders: !desc });
    }
  }
  for (const o of eigen) {
    const p = o?.naam && plek(o);
    if (!p) continue;
    const namen = eigen.filter(x => klein(x?.klasse) === klein(o.klasse) && klein(x?.subklasse) === klein(o.subklasse)).map(x => x.naam);
    const desc = String(o.desc || '').trim() || teksten[o.naam] || uitFeature(p.houder, o.naam, namen);
    uit.push({ bron: p.bron, sub: p.sub, level: o.level || 0, naam: o.naam, desc,
      sectie: o.label || 'Options', bijFeature: o.bij || '', uitleg: '', bronTekst: '', elders: !desc, eigenKeuze: true });
  }
  return uit;
}
