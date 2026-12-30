// ════════════════════════════════════════════════════════════════════════════
//  SPELLCASTING OP DE KLASSEKAART — lezen en instellen
// ════════════════════════════════════════════════════════════════════════════
// De regels zelf staan op de server (lib/spellcasting.js); die stuurt met
// `GET /spellcasting` mee wat er per class en subclass geldt en met welke tabellen
// je kunt beginnen. Dit bestand tekent dat, en houdt bij wat de DM verandert.
// Het geeft alleen html terug en haalt niets op, dus een toets draait het echt.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n) => window.icon?.(n) ?? '';
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
const kopie = (x) => JSON.parse(JSON.stringify(x));

export const AB = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
export const RUST = { lang: 'een Long Rest', kort: 'een Short Rest' };
const WISSEL_C = { level: 'Eén per level', lang: 'Eén per Long Rest', nooit: 'Niet' };
const WISSEL_S = { level: 'Eén per level', 'lang-een': 'Eén per Long Rest', lang: 'Alle per Long Rest', nooit: 'Niet' };
const MULTI = { vol: 'Telt voluit', half: 'Telt voor de helft', derde: 'Telt voor een derde', los: 'Telt niet mee' };

const vanaf = (c) => Math.max(1, c.vanaf || 1);
const hoogste = (c) => Math.max(0, ...LEVELS.filter(l => l >= vanaf(c)).map(l => (c.slots[l] || []).reduce((n, v, i) => (v ? i + 1 : n), 0)));
const rijtje = (c, kolom) => { const a = c[kolom][vanaf(c)] || 0, b = c[kolom][20] || 0; return !a && !b ? '' : a === b ? `${a}` : `${a} → ${b}`; };
const en = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} en ${l.at(-1)}` : l[0] || '');

/** De kerngegevens als rijen, voor het kaartje en het venster. */
export function rijen(c, soorten = {}) {
  if (!c) return [];
  const n = hoogste(c);
  return [
    ['Soort', `${soorten[c.soort]?.label || 'Eigen tabel'}${vanaf(c) > 1 ? `, vanaf level ${vanaf(c)}` : ''}`],
    ['Spellcasting Ability', AB[c.ability]],
    c.lijst.length ? ['Spell List', c.lijst.join(', ')] : null,
    rijtje(c, 'cantrips') ? ['Cantrips', rijtje(c, 'cantrips')] : null,
    rijtje(c, 'voorbereid') ? ['Prepared Spells', rijtje(c, 'voorbereid')] : null,
    n ? ['Spell Slots', `tot en met level ${n}, terug na ${RUST[c.rust]}`] : null,
    rijtje(c, 'cantrips') ? ['Cantrips wisselen', WISSEL_C[c.wisselCantrip]] : null,
    rijtje(c, 'voorbereid') ? ['Spells wisselen', WISSEL_S[c.wisselSpell]] : null,
    c.focus ? ['Spellcasting Focus', c.focus] : null,
  ].filter(Boolean);
}

/** De tabel per level, met alleen de kolommen die er iets toe doen. */
export function tabelHtml(c) {
  const n = hoogste(c), kol = ['cantrips', 'voorbereid'].filter(k => rijtje(c, k)), cel = (v) => `<td>${v || '<i>–</i>'}</td>`;
  if (!n && kol.length < 2) return '';
  return `<div class="sc-schuif"><table class="akte-tabel sc-lees">
    <thead>${n ? `<tr><th colspan="${1 + kol.length}"></th><th colspan="${n}">Spell Slots per level</th></tr>` : ''}
      <tr><th>Level</th>${kol.map(k => `<th>${k === 'cantrips' ? 'Cantrips' : 'Prepared'}</th>`).join('')}${LEVELS.slice(0, n).map(i => `<th>${i}</th>`).join('')}</tr></thead>
    <tbody>${LEVELS.filter(l => l >= vanaf(c)).map(l => `<tr><th>${l}</th>${kol.map(k => cel(c[k][l])).join('')}${LEVELS.slice(0, n).map((_, i) => cel(c.slots[l]?.[i])).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

export const leesHtml = (c, soorten) => `<dl class="vk-training vd-kv-training">${rijen(c, soorten).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${tabelHtml(c)}`;

// ── Instellen ───────────────────────────────────────────────────────────────
/**
 * Waar het formulier mee begint. `data` is het antwoord van GET /spellcasting,
 * `sub` is leeg voor een class. `modus`: `volgt` (een subclass die doet wat zijn
 * class doet), `geen` of `cast`.
 */
export function begin(data, klasse, sub = '', subLevel = 3) {
  const sleutel = sub ? `${klasse}|${sub}` : klasse, nu = data.nu?.[sleutel], moeder = sub ? data.nu?.[klasse] : null;
  return {
    klasse, sub, subLevel, moeder: moeder || null, geraakt: false, boek: data.standaard?.[sleutel] || null, eigen: !!data.eigen?.includes(sleutel),
    modus: nu ? 'cast' : nu === undefined && moeder ? 'volgt' : 'geen', c: nu ? kopie(nu) : null,
  };
}

/** Een andere soort: zijn tabellen erin, en wat je al koos blijft staan. */
export function kies(S, soort, data) {
  S.geraakt = true;
  if (soort === 'volgt' || soort === 'geen') { S.modus = soort; return S; }
  const p = data.patronen[soort], b = data.begin[soort], was = S.c;
  S.modus = 'cast';
  S.c = kopie({
    ability: was?.ability || S.moeder?.ability || 'int',
    lijst: was?.lijst || S.moeder?.lijst || (!S.sub ? [S.klasse].filter(Boolean) : soort === 'derde' ? ['Wizard'] : soort === 'pact' ? ['Warlock'] : []),
    vanaf: was?.vanaf || (S.sub ? S.subLevel : 1), focus: was?.focus || '',
    wisselCantrip: was?.wisselCantrip || 'level', wisselSpell: was?.wisselSpell || 'level',
    soort, rust: p.rust, multi: p.multi, slots: p.slots, ...b,
  });
  // "Eigen tabel" is geen lege tabel als er al iets stond: dan werk je daarop verder.
  if (soort === 'eigen' && was) Object.assign(S.c, kopie({ slots: was.slots, cantrips: was.cantrips, voorbereid: was.voorbereid, rust: was.rust, multi: was.multi }));
  // Een subclass begint later, maar op dat level heb je wel meteen iets.
  if (soort === 'cantrips' && !was) S.c.wisselSpell = 'nooit';
  return S;
}

export function terugNaarBoek(S) { S.geraakt = true; S.modus = S.boek ? 'cast' : 'geen'; S.c = S.boek ? kopie(S.boek) : null; return S; }

/**
 * Eén cel. De levels erna die hetzelfde getal hadden lopen mee, want een tabel
 * verandert in treden: 2 cantrips op level 3 zijn er ook 2 op level 4. Geeft
 * terug welke levels er veranderden.
 */
export function zetCel(S, kolom, level, waarde) {
  const s = /^s(\d)$/.exec(kolom), lees = (l) => (s ? S.c.slots[l]?.[s[1] - 1] : S.c[kolom][l]) || 0;
  const nieuw = Math.max(0, Math.min(s ? 9 : 40, parseInt(waarde, 10) || 0)), was = lees(level), uit = [];
  for (let l = +level; l <= 20 && lees(l) === was; l++) {
    if (s) { const r = S.c.slots[l] = [...(S.c.slots[l] || [])]; while (r.length < s[1]) r.push(0); r[s[1] - 1] = nieuw; } else S.c[kolom][l] = nieuw;
    uit.push(l);
  }
  S.geraakt = true;
  return { levels: uit, waarde: nieuw };
}

export function zetVeld(S, veld, waarde) {
  S.geraakt = true;
  if (veld === 'lijst') { const l = S.c.lijst, i = l.indexOf(waarde); if (i < 0) l.push(waarde); else l.splice(i, 1); } else S.c[veld] = veld === 'vanaf' ? parseInt(waarde, 10) || 1 : waarde;
  return S;
}

/** Wat er naar de server gaat; `undefined` als er niets veranderde. */
export const uitvoer = (S) => (!S?.geraakt ? undefined : S.modus === 'volgt' ? null : S.modus === 'geen' ? { geen: true } : S.c);

const W = 'window.vaardigheden';
const keuze = (veld, label, opties, nu) => `<div class="vd-basis-veld"><label class="dm-form-label" for="sc-${veld}">${esc(label)}</label>
  <select class="dm-input" id="sc-${veld}" onchange="${W}.castVeld('${veld}',this.value)">${Object.entries(opties).map(([v, l]) => `<option value="${v}"${String(nu) === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;

export function editorHtml(S, data) {
  const c = S.c, cast = S.modus === 'cast' && c;
  const soorten = {
    ...(S.moeder ? { volgt: `Zoals ${S.klasse} (${data.patronen[S.moeder.soort]?.label || 'eigen tabel'})` } : {}),
    geen: 'Geen spellcasting', ...Object.fromEntries(Object.entries(data.patronen).map(([k, p]) => [k, p.label])),
  };
  const kop = `<div class="dm-form-row sc-soort"><label class="dm-form-label" for="sc-soort">Soort</label>
    <select class="dm-input" id="sc-soort" onchange="${W}.castSoort(this.value)">${Object.entries(soorten).map(([v, l]) => `<option value="${v}"${(cast ? c.soort : S.modus) === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
    ${S.boek && (S.eigen || S.geraakt) ? `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="${W}.castBoek()">${ic('refresh-cw')} Terug naar het boek</button>` : ''}</div>`;
  if (!cast) return kop;
  const lijsten = [...new Set([...(data.lijsten || []), ...c.lijst, ...(S.sub || !S.klasse ? [] : [S.klasse])])].sort();
  const inv = (kolom, l, v) => `<td><input inputmode="numeric" maxlength="2" value="${v || ''}" data-cel="${kolom}:${l}" aria-label="${kolom === 'cantrips' ? 'Cantrips' : kolom === 'voorbereid' ? 'Prepared Spells' : `Slots van level ${kolom.slice(1)}`} op level ${l}" onfocus="this.select()" onchange="${W}.castCel(this)"></td>`;
  const metSlots = c.soort !== 'cantrips';
  return `${kop}
    <div class="vd-basis-raster">
      ${keuze('ability', 'Spellcasting Ability', AB, c.ability)}
      ${keuze('vanaf', 'Begint op level', Object.fromEntries(LEVELS.map(l => [l, l])), vanaf(c))}
      ${metSlots ? keuze('rust', 'Slots terug na', { lang: 'Long Rest', kort: 'Short Rest' }, c.rust) : ''}
      ${keuze('wisselCantrip', 'Cantrips wisselen', WISSEL_C, c.wisselCantrip)}
      ${metSlots ? keuze('wisselSpell', 'Prepared Spells wisselen', WISSEL_S, c.wisselSpell) : ''}
      ${metSlots ? keuze('multi', 'Bij multiclassing', MULTI, c.multi) : ''}
      <div class="vd-basis-veld"><label class="dm-form-label" for="sc-focus">Spellcasting Focus</label>
        <input class="dm-input" id="sc-focus" maxlength="120" value="${esc(c.focus)}" onchange="${W}.castVeld('focus',this.value)"></div>
    </div>
    <div class="dm-form-label sc-kop">Spell List</div>
    <div class="sc-lijsten">${lijsten.map(l => `<button type="button" class="sc-lijst${c.lijst.includes(l) ? ' is-aan' : ''}" aria-pressed="${c.lijst.includes(l)}" data-lijst="${esc(l)}" onclick="${W}.castLijst(this)">${esc(l)}</button>`).join('')}</div>
    <div class="dm-form-label sc-kop">Per level in ${esc(S.klasse || 'deze class')}</div>
    <div class="sc-schuif"><table class="sc-tabel">
      <thead>${metSlots ? '<tr><th colspan="3"></th><th colspan="9">Spell Slots per level</th></tr>' : ''}
        <tr><th>Level</th><th>Cantrips</th><th>Prepared</th>${metSlots ? LEVELS.slice(0, 9).map(i => `<th>${i}</th>`).join('') : ''}</tr></thead>
      <tbody>${LEVELS.filter(l => l >= vanaf(c)).map(l => `<tr><th>${l}</th>${inv('cantrips', l, c.cantrips[l])}${inv('voorbereid', l, c.voorbereid[l])}${metSlots ? LEVELS.slice(0, 9).map(i => inv(`s${i}`, l, c.slots[l]?.[i - 1])).join('') : ''}</tr>`).join('')}</tbody>
    </table></div>`;
}

// ── Op het blad van een speler ──────────────────────────────────────────────
/** "Bij elk Fighter-level mag je één cantrip en één voorbereide spell wisselen." */
export function wisselZin(b) {
  const bij = (w) => [b.cantrips && b.wisselCantrip === w ? 'één cantrip' : '', b.voorbereid && (b.wisselSpell === w || (w === 'lang' && b.wisselSpell === 'lang-een')) ? (b.wisselSpell === 'lang' ? 'al je voorbereide spells' : 'één voorbereide spell') : ''].filter(Boolean);
  const l = bij('level'), r = bij('lang');
  return [l.length ? `Bij elk ${b.klasse}-level mag je ${en(l)} wisselen.` : '', r.length ? `Na een Long Rest mag je ${en(r)} wisselen.` : ''].filter(Boolean).join(' ');
}

/** Waar je magie vandaan komt. `heeft` telt je hele boek, dus dat staat er alleen bij als er één bron is. */
export function bronnenHtml(bronnen, heeft = {}) {
  if (!bronnen?.length) return '';
  const een = bronnen.length === 1, tel = (label, max, nu) => (max ? `<span class="sc-tel${een && nu > max ? ' is-over' : ''}"><b>${een ? `${nu || 0} / ${max}` : max}</b> ${label}</span>` : '');
  return `<div class="sc-bronnen">${bronnen.map(b => `<div class="sc-bron">
    <div class="sc-bron-naam">${esc([b.klasse, b.sub].filter(Boolean).join(' · '))}</div>
    <div class="sc-bron-feiten">${esc(AB[b.ability])}${b.lijst.length ? ` · ${esc(en(b.lijst))}-spells` : ''}${een ? '' : ` · DC ${b.dc} · ${b.atk >= 0 ? '+' : ''}${b.atk}`}</div>
    <div class="sc-tellers">${tel('Cantrips', b.cantrips, heeft.cantrips)}${tel('Prepared', b.voorbereid, heeft.voorbereid)}</div>
    <p>${esc([b.slots ? `Je spell slots komen terug na ${RUST[b.rust]}${b.rust === 'kort' ? ' of een Long Rest' : ''}.` : '', wisselZin(b)].filter(Boolean).join(' '))}</p>
  </div>`).join('')}</div>`;
}
