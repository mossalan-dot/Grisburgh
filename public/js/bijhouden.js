// Wat een speler zelf bijhoudt bij een feature: ingesteld, uses, een herinnering en een
// aantekening. Alleen strings; opslaan doet app.js via `window._bijZet(naam, meta, …)`.
// Eén formulier voor twee plekken: de rij in Beheer en het venster van de feature.
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escArg = (t) => esc(String(t ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
const ic = (n) => globalThis.window?.icon?.(n) || '';

// Lang in de keuzelijst, kort naast de uses in de regel zelf.
export const MOMENTEN = [['', 'Niet vanzelf'], ['lang', 'Long Rest', 'Long Rest'], ['kort', 'Short of Long Rest', 'Short Rest'],
  ['kort-een', 'Eén per Short Rest, alles na een Long Rest', '1 per Short Rest'], ['dag', 'Elke dag', 'elke dag'], ['level', 'Bij een nieuw level', 'nieuw level']];
/** Wanneer de uses terugkomen, gelezen uit de tekst zelf. Staat het er niet, dan ''. */
export function rechargeUit(tekst) {
  const t = String(tekst || '').replace(/(\w)- (?=[a-z])/g, '$1').replace(/\s+/g, ' ');
  if (/regain one (?:of its |of your )?expended uses?[^.]*Short Rest/i.test(t)) return 'kort-een';
  // Alleen een zin over terugkrijgen telt. "Whenever you finish a Long Rest, you can change…" gaat over ruilen.
  const zin = t.split(/\.(?:\s|$)/).find(z => /\b(?:regain|replenish\w*|again|unavailable)\b/i.test(z) && /(?:Short|Long) Rest/.test(z));
  return !zin ? '' : /Short or Long Rest|Short Rest or (?:a )?Long Rest/.test(zin) ? 'kort' : /Long Rest/.test(zin) ? 'lang' : 'kort';
}

/** De stand in het kort: `{ingesteld, max, over, note, bel, open}`. */
export function stand(t) {
  const max = parseInt(t?.maxUses, 10) || 0;
  return { ingesteld: !!t?.verwerkt, max, over: Math.max(0, max - (parseInt(t?.currentUses, 10) || 0)), note: String(t?.note || '').trim(), bel: t?.herinner || '', open: parseInt(t?.herinnerOpen, 10) || 0 };
}
/** De tekens naast een naam: wat je hier bijhoudt, zonder het open te klappen. */
export function tekens(t) {
  const s = stand(t);
  return `${s.max ? `<span title="Uses">${s.over}/${s.max}${t.terug ? ` · ${MOMENTEN.find(m => m[0] === t.terug)?.[2] || ''}` : ''}</span>` : ''}${s.note ? `<span title="Er staat een aantekening bij">${ic('feather')}</span>` : ''}${s.open ? `<span class="is-nu" title="Herinnering sinds level ${s.open}">${ic('bell-ring')} nu</span>`
    : s.bel ? `<span title="${s.bel === 'elk' ? 'Herinnering bij elk nieuw level' : `Herinnering op level ${s.bel}`}">${ic('bell-ring')} ${s.bel === 'elk' ? 'elk level' : `level ${s.bel}`}</span>` : ''}`;
}

/** Het formulier. `level` is je level nu, `erbij` wat er bovenaan nog bij hoort (een keuze). */
export function formulier(naam, meta, t, { level = 1, erbij = '', dots = '' } = {}) {
  const s = stand(t), wie = `'${escArg(naam)}','${escArg(meta || '')}'`, zet = (veld, waarde) => `window._bijZet(${wie},{${veld}:${waarde}})`;
  const opties = Array.isArray(t?.opties) ? t.opties : [], gekozen = [].concat(t?.gekozen || []);
  const keus = (lijst, nu) => lijst.map(([v, l]) => `<option value="${esc(v)}"${String(nu) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const opLevel = s.bel && s.bel !== 'elk', straks = Math.min(20, level + 1);
  return `<div class="bh-form" data-naam="${esc(naam)}" data-meta="${esc(meta || '')}" onclick="event.stopPropagation()">${erbij ? `<div class="bh-rij bh-rij--hoog"><span>Jouw keuze</span><div class="bh-vak">${erbij}</div></div>` : ''}
    <div class="bh-rij"><span>Uses</span><div class="bh-stap"><button type="button" aria-label="Eén minder" ${s.max ? '' : 'disabled'} onclick="window._bijUses(${wie},-1)">−</button><b>${s.max}</b><button type="button" aria-label="Eén meer" onclick="window._bijUses(${wie},1)">+</button></div>${s.max ? `<div class="bh-dots">${dots}</div>` : ''}</div>
    <label class="bh-rij"><span>Recharge</span><select onchange="window._bijZet(${wie},{terug:this.value${s.max || opties.length ? '' : ',...(this.value?{maxUses:1}:{})'}})">${keus(MOMENTEN, t?.terug || '')}</select></label>
    ${level < 20 || s.bel ? `<div class="bh-rij"><span>Herinner me</span><select aria-label="Herinner me" onchange="${zet('herinner', `this.value==='op'?${straks}:this.value`)}">${keus([['', 'Niet'], ['elk', 'Bij elk nieuw level'], ['op', 'Op een bepaald level']], opLevel ? 'op' : s.bel)}</select>
</div>` : ''}
    ${opLevel ? `<label class="bh-rij"><span>Level</span><input type="number" inputmode="numeric" min="${straks}" max="20" value="${esc(s.bel)}" onchange="${zet('herinner', 'this.value')}"></label>` : ''}
    ${s.bel || s.open ? `<label class="bh-rij"><span>Waaraan?</span><input type="text" maxlength="120" data-bh="herinnerTekst" value="${esc(t?.herinnerTekst || '')}"></label>` : ''}
    <label class="bh-rij bh-rij--hoog"><span>Aantekening</span><textarea rows="2" maxlength="2000" data-bh="note">${esc(t?.note || '')}</textarea></label>
    <details class="bh-keuzes"${opties.length ? ' open' : ''}><summary>Eigen keuzelijst</summary>
      ${opties.length ? `<div class="bijhouden-opties">${opties.map(o => `<button type="button" class="vd-lijst-chip${gekozen.includes(o) ? ' is-aan' : ''}" aria-pressed="${gekozen.includes(o)}" onclick="window._traitKies('${escArg(t.id)}','${escArg(o)}')">${esc(o)}</button>`).join('')}</div>
      <label class="bh-lvl">Kies er <input type="number" min="1" max="20" value="${Math.max(1, parseInt(t.kiesAantal, 10) || 1)}" onchange="${zet('kiesAantal', 'this.value')}"></label>
      <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._traitOptiesWeg('${escArg(t.id)}')">${ic('trash')} Lijst weg</button>` : ''}
      <div class="bh-optie"><input type="text" maxlength="60" aria-label="Nieuwe optie" data-bh="optie" onkeydown="if(event.key==='Enter'){event.preventDefault();window._bijOptie(${wie},this)}"><button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._bijOptie(${wie},this.previousElementSibling)">${ic('plus')} Optie</button></div>
    </details></div>`;
}

export const vink = (naam, meta, t) => `<label class="bh-vink"><input type="checkbox" ${t?.verwerkt ? 'checked' : ''} aria-label="${esc(naam)} is ingesteld" onchange="window._bijZet('${escArg(naam)}','${escArg(meta || '')}',{verwerkt:this.checked})"></label>`;

/** Eén regel in Beheer: vinkje, naam, wat je bijhoudt, en opengeklapt het formulier. */
export function rij({ sleutel, naam, toon, meta, level, sub, t, open, plek = '' }, form, tekst = '') {
  return `<div class="bh${open ? ' is-open' : ''}${t?.verwerkt ? ' is-ingesteld' : ''}" data-sleutel="${esc(sleutel)}"${plek}>
    <div class="bh-kop">${vink(naam, meta, t)}<button type="button" class="bh-naam" aria-expanded="${!!open}" onclick="window.progressie.beheerOpen('${escArg(naam)}')">
      ${level ? `<span class="prog-tegel-niv">${level}</span>` : ''}<span><b>${esc(toon)}</b>${sub ? `<em>${esc(sub)}</em>` : ''}</span><span class="bh-tekens">${tekens(t)}</span></button></div>${open ? `<div class="bh-in">${tekst}<div>${form()}</div></div>` : ''}</div>`;
}

// ── Wat je nog aan het tikken bent ──
// Je blad hertekent zich bij elke melding, en dan is het veld onder je vingers een nieuw veld.
// Daarom bewaart een tekst zich pas als je hem verlaat, en ligt hij tot die tijd hier.
let _half = null;
const _veld = (el) => (el?.dataset?.bh === 'note' || el?.dataset?.bh === 'herinnerTekst' ? el : null);
export function onthoud(el) { if (_veld(el)) _half = { naam: el.closest('.bh-form').dataset.naam, veld: el.dataset.bh, waarde: el.value, plek: el.selectionStart }; }
export function bewaar(el) {
  if (!_half || !_veld(el) || !el.isConnected) return;   // een veld dat onder je vandaan hertekend werd, is niet verlaten
  const f = el.closest('.bh-form').dataset, h = _half; if (f.naam !== h.naam || el.dataset.bh !== h.veld) return;
  _half = null; globalThis.window._bijZet(f.naam, f.meta, { [h.veld]: el.value });
}
export function zetTerug(wortel) {
  const h = _half, f = h && [...wortel.querySelectorAll('.bh-form')].find(x => x.dataset.naam === h.naam), v = f?.querySelector(`[data-bh="${h.veld}"]`); if (!v) return;
  v.value = h.waarde; v.focus({ preventScroll: true }); v.setSelectionRange(h.plek, h.plek);
}
if (globalThis.document?.addEventListener) {
  document.addEventListener('input', (e) => onthoud(e.target));
  // Een tel later: de browser meldt "verlaten" ook als het veld wordt weggehaald, en dan staat het er nog.
  document.addEventListener('focusout', (e) => setTimeout(() => bewaar(e.target), 0));
}
