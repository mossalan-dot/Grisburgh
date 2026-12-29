// Vanavond: het beginscherm van de meesterkamer. Alleen tekenen: dm-panel.js haalt alles op
// en hangt de knoppen aan `window._va`.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const escArg = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n'));
const icon = (...a) => window.icon(...a);
const thumb = (id) => `/api/thumb/${encodeURIComponent(id)}`;

const knop = (klik, inhoud, { goud = false, titel = '' } = {}) =>
  `<button type="button" class="dm-btn ${goud ? 'dm-btn-primary' : 'dm-btn-ghost'}" onclick="${klik}"${titel ? ` title="${esc(titel)}"` : ''}>${inhoud}</button>`;
const vak = (kl, kop, inhoud, rechts = '') => `
  <section class="va-vak va-${kl}">
    <h3 class="va-kop">${esc(kop)}${rechts ? `<span class="va-kop-rechts">${rechts}</span>` : ''}</h3>
    ${inhoud}
  </section>`;

// De kleur van de ring zegt hoe het gaat; het getal staat eronder.
export const hpStand = (hp, max) => {
  if (!max) return { deel: 0, soort: 'leeg' };
  const deel = Math.max(0, Math.min(1, (hp ?? max) / max));
  return { deel, soort: deel <= 0 ? 'neer' : deel <= .25 ? 'slecht' : deel <= .5 ? 'half' : 'goed' };
};

function akte(d) {
  const a = d.akte, v = d.volgende;
  const volgende = v ? `
    <div class="va-volgende"><span class="va-volgende-lbl">Daarna</span>
      <span class="va-volgende-naam">Akte ${esc(v.num ?? '?')}: ${esc(v.titel)}</span>
      ${knop(`window._akteSchrijf('${escArg(v.key)}')`, `${icon('feather')} Schrijven`)}
      ${knop(`window._va.akteSpeel('${escArg(v.key)}')`, `${icon('play')} Beginnen`)}</div>` : '';
  if (!a) {
    return `<section class="va-akte va-akte--geen"><div class="va-akte-in">
      <h2 class="va-akte-titel">${v ? 'Er loopt nog geen akte' : 'Nog geen aktes'}</h2>
      ${v ? '' : `<div class="va-knoppen">${knop('window.dmPanel.akteNieuw()', `${icon('plus')} Nieuwe akte`, { goud: true })}</div>`}
      ${volgende}</div></section>`;
  }
  return `
    <section class="va-akte">
      ${a.banner ? `<div class="va-akte-plaat" style="background-image:url('${thumb(a.banner)}?w=1200');background-position:${esc(a.focus || 'center')}"></div>` : ''}
      <div class="va-akte-in">
        <span class="va-akte-nr">Akte ${esc(a.num ?? '?')}${a.dag ? ` · ${esc(a.dag)}` : ''}${d.loopt ? ' <em class="va-loopt">loopt nu</em>' : ''}</span>
        <h2 class="va-akte-titel">${esc(a.titel)}</h2>
        <div class="va-knoppen">
          ${d.loopt
            ? knop('window._va.verhaal()', `${icon('book-open')} Verhaal`, { goud: true })
            : knop(`window._va.akteSpeel('${escArg(a.key)}')`, `${icon('play')} Spelen`, { goud: true, titel: 'Laadt deze akte in de regie-balk' })}
          ${knop(`window._akteSchrijf('${escArg(a.key)}')`, `${icon('feather')} Schrijven`)}
        </div>
        ${volgende}
      </div>
    </section>`;
}

function lid(p) {
  const { deel, soort } = hpStand(p.hp, p.max);
  return `
    <div class="va-lid va-hp--${soort}${p.aanwezig ? '' : ' is-weg'}">
      <button type="button" class="va-gezicht" style="--hp:${(deel * 100).toFixed(1)}%" onclick="window._va.speler('${escArg(p.id)}')" title="Het blad van ${esc(p.naam)} openen">
        <span class="va-gezicht-rond"><b>${esc((p.naam || '?')[0])}</b><img src="${thumb(p.id)}" alt="" loading="lazy" style="object-position:${esc(p.focus || 'center 20%')}" onerror="this.remove()"></span>
      </button>
      <span class="va-lid-naam">${esc((p.naam || '').split(' ')[0])}</span>
      ${p.aanwezig ? `
        <span class="va-lid-hp">${p.max ? `${esc(p.hp ?? p.max)} / ${esc(p.max)}` : 'geen HP'}${p.temp ? ` <i>+${esc(p.temp)}</i>` : ''}</span>
        <span class="va-lid-merk">
          <button type="button" class="va-ster${p.inspiratie ? ' is-aan' : ''}" aria-pressed="${!!p.inspiratie}" onclick="window._va.inspiratie('${escArg(p.id)}',${!p.inspiratie})"
            title="${p.inspiratie ? 'Heeft Heroic Inspiration; tik om weg te halen' : 'Heroic Inspiration geven'}">${icon('sparkles')}</button>
          ${p.levelup ? `<span class="va-merk" title="Mag een level omhoog">${icon('star')}</span>` : ''}
          ${p.exhaustion ? `<span class="va-merk va-merk--moe" title="Exhaustion ${esc(p.exhaustion)}">${icon('battery-low')}${esc(p.exhaustion)}</span>` : ''}
        </span>` : '<span class="va-lid-hp">niet bij</span>'}
    </div>`;
}

const party = (d) => vak('party', d.party?.naam || 'De party',
  d.party?.leden?.length ? `<div class="va-leden">${d.party.leden.map(lid).join('')}</div>`
    : '<p class="va-leeg">Deze party heeft nog geen personages.</p>',
  `${knop(`window.dmPanel.partyOpen('${escArg(d.party?.id)}')`, `${icon('users')} Wie is er?`)}
   ${knop('window._va.gunnen()', `${icon('hand')} Gunnen`)}`);

function wacht(d) {
  const w = d.wacht || [], n = w.reduce((t, x) => t + x.n, 0);
  return vak('wacht', 'Wacht op jou', n ? `
    <button type="button" class="va-wachtknop" onclick="window._va.vragen()" title="Naar de verzoeken">
      <span class="va-wacht-n">${n}</span>
      <span class="va-wacht-lijst">${w.map(x => `<span>${icon(x.icoon)} ${esc(x.label)}${x.n > 1 ? ` ×${x.n}` : ''}</span>`).join('')}</span>
      ${icon('chevron-right')}
    </button>` : `<p class="va-leeg">${icon('check')} Niets, je bent bij.</p>`);
}

function klaar(d) {
  const rij = (ic, naam, onder, k) => `<li class="va-rij">${icon(ic)}<span class="va-rij-naam">${esc(naam)}<small>${esc(onder)}</small></span>${k}</li>`;
  const g = (d.gevechten || []).map(e => rij('crossed-swords', e.naam, `${e.aantal} ${e.aantal === 1 ? 'tegenstander' : 'tegenstanders'}`,
    knop(`window.dmPanel.encStart('${escArg(e.id)}')`, 'Vechten')));
  const v = (d.vondsten || []).map(e => rij('vault', e.naam, e.dc ? `DC ${e.dc}${e.vaardigheid ? ` ${e.vaardigheid}` : ''}` : 'vondst',
    knop(`window._va.buit('${escArg(e.id)}')`, 'Verdelen')));
  const elders = d.vondstenElders ? `<button type="button" class="va-link" onclick="window.dmPanel.switchTab('loot')">Nog ${d.vondstenElders} ${d.vondstenElders === 1 ? 'vondst' : 'vondsten'} zonder akte</button>` : '';
  return vak('klaar', 'Klaar voor deze akte',
    (g.length + v.length ? `<ul class="va-rijen">${g.join('')}${v.join('')}</ul>` : '<p class="va-leeg">Er hangt nog geen gevecht of vondst aan deze akte.</p>') + elders);
}

function rust(d) {
  const kies = (s, ic, t) => `<button type="button" class="dm-btn ${d.rust === s ? 'dm-btn-primary' : 'dm-btn-ghost'}" aria-expanded="${d.rust === s}" onclick="window._va.rust('${s}')">${icon(ic)} ${t}</button>`;
  return vak('rust', 'Rusten', `
    <div class="va-knoppen">${kies('long', 'moon', 'Long Rest')}${kies('short', 'flame-kindling', 'Short Rest')}</div>
    ${d.rust ? `<div class="va-waar">
      ${knop("window._va.rustNu('veld')", `${icon('tree-pine')} In het veld`)}
      ${knop("window._va.rustNu('herberg')", `${icon('beer')} In ${esc(d.herberg)}`)}</div>` : ''}`);
}

function gooien(d) {
  const b = d.briefje;
  const t = (klik, naam) => `<button type="button" class="va-tafel" onclick="${klik}">${esc(naam)}</button>`;
  return vak('gooi', 'Snel iets gooien', `
    <div class="va-briefje${b ? ' heeft-uitslag' : ''}" aria-live="polite">
      ${b ? `<div class="va-briefje-in ${b.vers ? 'is-vers' : ''}"><small>${esc(b.kop)}</small><p>${esc(b.tekst)}</p></div>`
        : '<div class="va-briefje-in"><small>Tik op een tafel</small></div>'}
    </div>
    <div class="va-tafels">
      ${t("window._va.naam('m')", 'Mannennaam')}${t("window._va.naam('v')", 'Vrouwennaam')}${t('window._va.weer()', 'Weer')}
      ${[...(d.tafels || [])].sort((x, y) => (x.name || '').localeCompare(y.name || '', 'nl')).map(x => t(`window._va.tafel('${escArg(x.id)}')`, x.name)).join('')}
    </div>`);
}

function checks(d) {
  const c = d.check;
  if (!c) return '';
  const r = (ok, t) => `<span class="va-check${ok ? ' is-goed' : ''}">${icon(ok ? 'check' : 'x')} ${esc(t)}</span>`;
  return `<div class="va-checks">
    ${r(c.tafelschermen, c.tafelschermen ? 'Tafelscherm kijkt mee' : 'Geen tafelscherm')}
    ${r(c.muziek?.gekoppeld && c.muziek?.apparaatNaam, c.muziek?.gekoppeld ? (c.muziek.apparaatNaam ? `Muziek op ${c.muziek.apparaatNaam}` : 'Muziek zonder apparaat') : 'Geen muziek gekoppeld')}
    <button type="button" class="va-link" onclick="window.dmPanel.checklist()">Klaar om te spelen?</button></div>`;
}

export function vanavondHtml(d) {
  return `<div class="va">
    ${akte(d)}
    ${party(d)}
    <div class="va-kolommen">
      <div class="va-kolom">${wacht(d)}${klaar(d)}${rust(d)}</div>
      <div class="va-kolom">${gooien(d)}</div>
    </div>
    ${checks(d)}
  </div>`;
}
