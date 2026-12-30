// Tekst in een tekstvak zetten zodat Ctrl+Z hem ook weer weghaalt.
//
// `ta.value = …` en `setRangeText` gooien de geschiedenis van het vak weg. `insertText` doet wat
// een toetsaanslag ook doet: de browser onthoudt hem, en er komt gewoon een `input` achteraan.
// Alles wat een knop in een tekst zet hoort hierlangs te gaan.

// Het kleinste stuk dat veranderde. Zo blijft de cursor waar hij was en is ongedaan maken één stap.
export function verschil(oud, nieuw) {
  oud = String(oud ?? ''); nieuw = String(nieuw ?? '');
  const kort = Math.min(oud.length, nieuw.length);
  let v = 0;
  while (v < kort && oud[v] === nieuw[v]) v++;
  let a = 0;
  while (a < kort - v && oud[oud.length - 1 - a] === nieuw[nieuw.length - 1 - a]) a++;
  // Nooit midden in een teken dat uit twee helften bestaat.
  const hoog = (s, i) => { const c = s.charCodeAt(i); return c >= 0xD800 && c < 0xDC00; };
  const laag = (s, i) => { const c = s.charCodeAt(i); return c >= 0xDC00 && c < 0xE000; };
  if (v && hoog(oud, v - 1)) v--;
  if (a && laag(oud, oud.length - a)) a--;
  return { van: v, tot: oud.length - a, tekst: nieuw.slice(v, nieuw.length - a) };
}

// Twee mensen (of jij op twee schermen) begonnen bij dezelfde tekst. Zaten jullie op een andere
// regel, dan passen allebei de wijzigingen erin. Op dezelfde regel geeft hij `null`: dan is het
// een vraag en geen som.
export function samenvoegen(basis, mijn, hun) {
  basis = String(basis ?? '');
  if (mijn === hun || hun === basis) return mijn;
  if (mijn === basis) return hun;
  const m = verschil(basis, mijn), h = verschil(basis, hun);
  const [een, twee] = m.van <= h.van ? [m, h] : [h, m];
  if (een.tot > twee.van || !basis.slice(een.tot, twee.van).includes('\n')) return null;
  return basis.slice(0, een.van) + een.tekst + basis.slice(een.tot, twee.van) + twee.tekst + basis.slice(twee.tot);
}

export function zet(ta, van, tot, tekst, selVan = van + tekst.length, selTot = selVan) {
  if (!ta) return;
  // Een verborgen vak neemt geen invoer aan. Heel even tonen; er wordt tussendoor niets getekend.
  const verborgen = [];
  for (let el = ta; el && el !== document.body; el = el.parentElement) {
    if (getComputedStyle(el).display === 'none') { verborgen.push([el, el.style.cssText]); el.style.setProperty('display', 'block', 'important'); }
  }
  const had = document.activeElement;
  ta.focus({ preventScroll: true });
  ta.setSelectionRange(van, tot);
  let ok = van === tot && !tekst;
  if (!ok) { try { ok = document.execCommand(tekst ? 'insertText' : 'delete', false, tekst); } catch { ok = false; } }
  if (!ok) {
    ta.setRangeText(tekst, van, tot, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  ta.setSelectionRange(selVan, selTot);
  for (const [el, css] of verborgen) el.style.cssText = css;
  if (verborgen.length) { ta.blur(); if (had !== ta) had?.focus?.({ preventScroll: true }); }
}

// De hele tekst vervangen, maar alleen het stuk aanraken dat anders is.
export function zetAlles(ta, nieuw) {
  if (!ta || ta.value === nieuw) return;
  const d = verschil(ta.value, nieuw), schuif = d.tekst.length - (d.tot - d.van);
  const mee = (p) => p <= d.van ? p : p >= d.tot ? p + schuif : d.van + d.tekst.length;
  const s = mee(ta.selectionStart), e = mee(ta.selectionEnd);
  zet(ta, d.van, d.tot, d.tekst, s, e);
}
