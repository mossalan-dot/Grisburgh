// ── Het spelersblad: lezen en gooien, en apart daarvan beheren ──
//
// Het blad was een formulier waarmee je ook kon spelen: elk getal een invulveld,
// en het bolletje dat je proficiency omzet een halve centimeter naast de naam
// waarmee je gooit. Nu zijn het twee standen. **Spelen** is tekst en knoppen: wat
// een rode rand heeft, kun je gooien. **Beheer** is hetzelfde blad met de
// invulvelden van altijd.
//
// Alles hier krijgt een kant-en-klaar getal binnen (`b`, uit `renderMijnKarakter`)
// en geeft een string terug. Er wordt dus niets opgehaald en niets uitgerekend.
import { stijl, meng, patroonPad } from './subklasse.js?v=1';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const ic  = (n, o) => globalThis.window?.icon?.(n, o) || '';
/** Een bonus zoals je hem opschrijft: +4, +0, -1. */
export const plus = (n) => (n >= 0 ? `+${n}` : String(n));

// ── De stand ── niet bewaard: open je de app opnieuw, dan speel je.
let _beheer = false;
export const beheert = () => _beheer;
export function zetBeheer(aan) { _beheer = !!aan; }

// Alles wat je kunt gooien ziet er hetzelfde uit: `sv-gooi`. De worp staat in een
// attribuut en niet in een onclick, dan kan er ook niets misgaan met een aanhalingsteken.
const gooi = (worp, wat, binnen, klas = '', kleur = '') =>
  `<button type="button" class="sv-gooi${klas ? ` ${klas}` : ''}"${kleur ? ` style="--ab-c:${kleur}"` : ''} data-sv-gooi="${esc(worp)}" aria-label="${esc(wat)}" title="${esc(wat)}">${binnen}</button>`;

// ── De kop: de kleur van je subclass ────────────────────────────────────────
// Zelfde lijst als je dobbelstenen en je klassespel. Alles gaat naar donker toe,
// ook een Life Domain dat van zichzelf perkament is: dan blijft de naam altijd
// dezelfde lichte letter en is er één contrast om te bewaken.
const _licht = (h) => { const k = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * k[0] + .7152 * k[1] + .0722 * k[2]; };
export const helder = _licht;
const _hex = (rgb) => `#${rgb.map(v => v.toString(16).padStart(2, '0')).join('')}`;
export function kopStijl(klasse, sub) {
  const k = String(klasse || '').trim().toLowerCase(), steen = globalThis.window?._dobbel3d?.STIJLEN?.[k];
  const s = stijl(k, sub) || (steen && k !== 'gewoon' && k !== 'been' ? { kleur: _hex(steen.rgb), inkt: _hex(steen.inkt), patroon: steen.patroon, sleutel: k } : { kleur: '#6b4a24', inkt: '#f6dfa8', patroon: 'nerf', sleutel: 'gewoon' });
  let vel = s.kleur; for (let i = 0; i < 24 && _licht(vel) > .07; i++) vel = meng(vel, '#1c0f04', .12);
  let lijn = s.lijn || s.inkt; for (let i = 0; i < 24 && _licht(lijn) < .4; i++) lijn = meng(lijn, '#fff3d6', .14);
  return { vel, diep: meng(vel, '#120802', .5), lijn, patroon: s.patroon, sleutel: s.sleutel };
}
/** Het doek achter je naam: twee keer het patroon, links groot en rechts klein. */
export function kopDoek(k) {
  const p = patroonPad(k.patroon, k.sleutel); if (!p) return '';
  return `<svg class="sv-doek" viewBox="0 0 600 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="translate(92 84) scale(1.05)">${p}</g><g transform="translate(508 76) scale(1.05) rotate(24)">${p}</g><g transform="translate(300 80) scale(.8) rotate(-14)" opacity=".4">${p}</g></svg>`;
}

// ── Wat je altijd nodig hebt ────────────────────────────────────────────────
const _veld = (naam, waarde, soort = 'text', extra = '') =>
  `<input class="pcs-input" type="${soort}" value="${esc(waarde ?? '')}" placeholder="—" ${extra} onblur="window._saveProfileField('${naam}', this.value)${naam === 'profBonus' ? '; window._reRenderKarakter()' : ''}">`;

/** De initiative die er staat, als worp. "+4" en "4" zijn hetzelfde; tekst gooi je niet. */
export function initWorp(v) { const m = /^\s*([+\-−–]?)\s*(\d+)\s*$/.exec(String(v ?? '')); return m ? plus((/[-−–]/.test(m[1]) ? -1 : 1) * Number(m[2])) : null; }

export function waarden(b) {
  const w = initWorp(b.initiative), speed = [b.speed, ...b.extraSpeeds.map(s => (s.value ? `${s.label || ''} ${s.value}`.trim() : ''))].filter(Boolean);
  const vak = (naam, binnen, klas = '') => `<div class="sv-waarde${klas ? ` ${klas}` : ''}"><span class="sv-waarde-kop">${naam}</span>${binnen}</div>`;
  return `<div class="sv-waarden">
    ${vak('AC', `<span class="sv-schild"><svg viewBox="0 0 48 54" aria-hidden="true"><path d="M24 2C31 7 38 8 46 8C46 30 40 45 24 52C8 45 2 30 2 8C10 8 17 7 24 2Z"/></svg><b>${esc(b.ac || '—')}</b></span>`)}
    ${vak('Initiative', w ? gooi(`1d20${w} Initiative`, 'Gooi Initiative', w) : `<b>${esc(b.initiative || '—')}</b>`)}
    ${vak('Speed', `<b class="is-tekst">${esc(speed[0] || '—')}</b>${speed.slice(1).map(s => `<small>${esc(s)}</small>`).join('')}`)}
    ${vak('Passive Perception', `<b>${esc(b.passief)}</b>`)}
  </div>`;
}
const SNELHEID = ['Fly', 'Swim', 'Climb', 'Burrow', 'Hover'];
function waardenBeheer(b) {
  return `<div class="player-combat-strip">
    <div class="pcs-item"><span class="pcs-label">AC</span>${_veld('ac', b.ac, 'number', 'min="1" max="30" aria-label="AC"')}
      <button type="button" class="pcs-extra-speed-btn" onclick="window._acUitHarnas()" title="Reken je AC uit wat je draagt">${ic('shield')}</button></div>
    <div class="pcs-item"><span class="pcs-label">Initiative</span>${_veld('initiative', b.initiative, 'text', 'aria-label="Initiative"')}</div>
    <div class="pcs-item"><span class="pcs-label">Speed</span>${_veld('speed', b.speed, 'text', 'aria-label="Speed"')}
      <button type="button" class="pcs-extra-speed-btn${b.extraSpeeds.length ? ' pcs-extra-speed-btn--on' : ''}" onclick="window._addExtraSpeed()" title="Een snelheid erbij (vliegen, zwemmen, klimmen…)">+</button></div>
    ${b.extraSpeeds.map((sp, i) => `<div class="pcs-item pcs-extra-speed-item">
      <select class="pcs-speed-label-select" aria-label="Soort snelheid" onchange="window._saveExtraSpeedFull()">${[...SNELHEID, ...(SNELHEID.includes(sp.label || '') ? [] : [sp.label || ''])].map(l => `<option value="${esc(l)}"${(sp.label || '') === l ? ' selected' : ''}>${esc(l || '—')}</option>`).join('')}</select>
      <input class="pcs-input" type="text" value="${esc(sp.value ?? '')}" placeholder="—" onblur="window._saveExtraSpeedFull()">
      <button type="button" class="pcs-extra-speed-del" onclick="window._removeExtraSpeed(${i})" title="Deze snelheid weghalen">${ic('x')}</button></div>`).join('')}
    <div class="pcs-item"><span class="pcs-label">Prof. Bonus</span>${_veld('profBonus', b.profBonus, 'text', 'aria-label="Proficiency Bonus"')}</div>
  </div>`;
}

/** HP, Temporary HP en de vier getallen. Je HP mag je altijd intikken; je maximum alleen in Beheer. */
export function leven(b) {
  return `<section class="player-dash-section sv-leven" aria-label="Hit Points">
    <div class="player-hp-hero">
      <div class="player-hp-hero-row">
        <button type="button" class="player-hp-btn-big" onclick="window._dashHpChange(-1)" title="Eén HP eraf" aria-label="Eén HP eraf">−</button>
        <div class="player-hp-nums">
          <input id="dash-hp-current" type="number" class="player-hp-current" aria-label="HP" value="${b.hp ?? ''}" placeholder="?" onchange="window._dashHpSave()" onfocus="this.select()">
          <span class="player-hp-sep">/</span>
          <input id="dash-hp-max" type="number" class="player-hp-max" aria-label="Maximum HP" value="${b.max ?? ''}" placeholder="max" ${_beheer || b.max == null ? 'onchange="window._dashHpSave()"' : 'readonly tabindex="-1"'}>
        </div>
        <button type="button" class="player-hp-btn-big" onclick="window._dashHpChange(1)" title="Eén HP erbij" aria-label="Eén HP erbij">+</button>
      </div>
      <div class="player-dash-hp-bar-wrap"><div class="player-dash-hp-bar ${esc(b.hpCls)}" style="width:${b.pct}%"></div></div>
      <div class="sv-temp${b.temp ? ' is-aan' : ''}">
        <span class="player-hp-temp-label">Temporary HP</span>
        <button type="button" class="player-hp-temp-btn" onclick="window._dashTempHpChange(-1)" title="Eén eraf" aria-label="Eén Temporary HP eraf">−</button>
        <input id="dash-hp-temp" type="number" class="player-hp-temp-inp" min="0" aria-label="Temporary HP" value="${b.temp}" onchange="window._dashTempHpSave()" onfocus="this.select()">
        <button type="button" class="player-hp-temp-btn" onclick="window._dashTempHpChange(1)" title="Eén erbij" aria-label="Eén Temporary HP erbij">+</button>
      </div>
    </div>
    ${_beheer ? waardenBeheer(b) : waarden(b)}
    ${b.beurt || ''}
    ${b.inspiratie ? `<div class="sv-inspiratie">${ic('sparkles')}<span><b>Heroic Inspiration</b></span><button type="button" onclick="window._dashUseInspiration()">Gebruiken</button></div>` : ''}
    ${b.exhaustion || ''}
    ${b.hitDice ? `<div class="player-hd-row"><span class="player-hd-label">Hit Dice</span>${b.hitDice}</div>` : ''}
  </section>`;
}

// ── Abilities, saves en skills ──────────────────────────────────────────────
export function abilities(b) {
  const kaart = _beheer ? (a) => `<div class="player-ability-card" style="--ab-c:${a.kleur}">
      <div class="player-ability-label">${a.label}${a.merk || ''}</div>
      <input class="player-ability-score" type="number" min="1" max="30" aria-label="${a.label}" value="${a.score}" onblur="window._saveAbilityScore('${a.ab}', this.value)">
      <div class="player-ability-save"><span class="player-ability-save-kop">Save</span>
        <button type="button" class="player-save-dot${a.prof ? ' active' : ''}" aria-label="${a.label} Saving Throw: ${a.prof ? 'proficient' : 'niet proficient'}" aria-pressed="${a.prof}" onclick="window._toggleSaveProf('${a.ab}', ${!a.prof})" title="${a.prof ? 'Proficient; tik om uit te zetten' : 'Tik om proficiency aan te zetten'}"></button>
        <span class="player-save-val">${plus(a.save)}</span></div></div>`
    : (a) => `<div class="sv-ab" style="--ab-c:${a.kleur}">
      <span class="sv-ab-kop"><b>${a.label}</b> ${a.score}${a.merk || ''}</span>
      ${gooi(`1d20${plus(a.mod)} ${a.label} check`, `Gooi een ${a.label} check`, plus(a.mod), 'sv-gooi--groot')}
      ${gooi(`1d20${plus(a.save)} ${a.label} save`, `Gooi een ${a.label} saving throw${a.prof ? ' (proficient)' : ''}`, `<span>Save</span> ${plus(a.save)}`, `sv-gooi--save${a.prof ? ' is-prof' : ''}`)}</div>`;
  return `<section class="player-dash-section">
    <div class="player-dash-section-title">${ic('dice', { cls: 'icon-gi' })} Ability Scores${b.profBonus && !_beheer ? `<span class="sv-kop-rechts">Proficiency ${esc(plus(parseInt(b.profBonus) || 0))}</span>` : ''}</div>
    <div class="${_beheer ? 'player-ability-grid' : 'sv-abs'}">${b.abilities.map(kaart).join('')}</div>
  </section>`;
}

export function skills(b) {
  const staat = (s) => (s.prof === 'expert' ? 'expertise' : s.prof === 'prof' ? 'proficient' : 'geen proficiency');
  const rij = _beheer ? (s) => `<div class="player-skill-row" style="--ab-c:${s.kleur}">
      <button type="button" class="player-skill-prof-btn${s.prof ? ` ${s.prof}` : ''}" aria-label="${esc(s.label)}: ${staat(s)}" onclick="window._cycleSkillProf('${s.key}')" title="${s.prof === 'expert' ? 'Expertise; tik voor geen proficiency' : s.prof === 'prof' ? 'Proficient; tik voor expertise' : 'Tik voor proficient'}"></button>
      <span class="player-skill-bonus${s.adj > 0 ? ' skill-bonus--buff' : s.adj < 0 ? ' skill-bonus--nerf' : ''}">${plus(s.bonus)}</span>
      <span class="player-skill-name">${esc(s.label)}</span><span class="player-skill-ab">${s.ab.toUpperCase()}</span>
      <span class="skill-adj-ctrl"><button type="button" class="skill-adj-arrow" aria-label="${esc(s.label)} één lager" onclick="window._adjSkill('${s.key}', -1)" title="Eén lager">−</button>
        <span class="skill-adj-val${s.adj > 0 ? ' buff' : s.adj < 0 ? ' nerf' : ''}">${s.adj ? plus(s.adj) : ''}</span>
        <button type="button" class="skill-adj-arrow" aria-label="${esc(s.label)} één hoger" onclick="window._adjSkill('${s.key}', 1)" title="Eén hoger, voor een bonus die niet uit je proficiency komt">+</button></span></div>`
    : (s) => gooi(`1d20${plus(s.bonus)} ${s.label}`, `Gooi ${s.label} (${s.ab.toUpperCase()}, ${staat(s)})`,
      `<i class="sv-stip${s.prof ? ` is-${s.prof}` : ''}"></i><span>${esc(s.label)}</span><b>${plus(s.bonus)}</b>`, `sv-skill${s.prof ? ' is-prof' : ''}`, s.kleur);
  return `<section class="player-dash-section">
    <div class="player-dash-section-title">${ic('target')} Skills</div>
    <div class="${_beheer ? 'player-skills-list' : 'sv-skills'}">${b.skills.map(rij).join('')}</div>
  </section>`;
}

// ── Hit Dice ── een steen in zijn eigen vorm: de omtrek, en de randen erin.
// Vol is nog te gebruiken, alleen een omtrek is op.
const STEEN = {
  6: ['M12 2 20.7 7v10L12 22 3.3 17V7z', 'M3.3 7 12 12 20.7 7M12 12V22'],
  8: ['M12 1.5 21 12 12 22.5 3 12z', 'M3 12 12 15.5 21 12M12 15.5V22.5'],
  10: ['M12 1.5 22 11.5 12 22.5 2 11.5z', 'M12 1.5 7 13 12 16 17 13zM2 11.5 7 13M22 11.5 17 13M12 16V22.5'],
  12: ['M12 1.5 22.2 9 18.3 21.5H5.7L1.8 9z', 'M12 6.8 17 10.5 15.1 16.4H8.9L7 10.5zM12 1.5V6.8M22.2 9 17 10.5M18.3 21.5 15.1 16.4M5.7 21.5 8.9 16.4M1.8 9 7 10.5'],
};
export function hitDie(zijden, vrij) {
  const [om, rand] = STEEN[zijden] || STEEN[8];
  return `<svg class="hd-steen ${vrij ? 'is-vrij' : 'is-op'}" viewBox="0 0 24 24" aria-hidden="true"><path class="hd-om" d="${om}"/><path class="hd-rand" d="${rand}"/></svg>`;
}
export const hitDice = (zijden, totaal, vrij) =>
  `<span class="hd-stenen" role="img" aria-label="${vrij} van ${totaal} d${zijden} over">${Array.from({ length: totaal }, (_, i) => hitDie(zijden, i < vrij)).join('')}</span>`;

// ── Naslag ── wat leeg is, zie je alleen in Beheer.
export function naslag(b) {
  const vol = b.naslag.filter(r => String(r.waarde || '').trim());
  if (!_beheer && !vol.length) return '';
  return `<section class="player-dash-section">
    <div class="player-dash-section-title">${ic('globe')} Proficiencies, Senses &amp; Languages</div>
    ${_beheer ? `<div class="player-profs-grid">${b.naslag.map(r => r.veldHtml).join('')}</div>`
      : `<dl class="sv-naslag">${vol.map(r => `<div><dt>${esc(r.label)}${r.merk || ''}</dt><dd>${esc(r.waarde)}</dd></div>`).join('')}</dl>`}
  </section>`;
}

// ── De kleine kop ── zodra je HP uit beeld schuift, staat hij bovenin.
export function miniHtml(b) {
  return `<div class="sv-mini" id="sv-mini" hidden>
    <img src="${esc(b.beeld)}" alt="" onerror="this.remove()">
    <span class="sv-mini-hp ${esc(b.hpCls)}"><button type="button" onclick="window._dashHpChange(-1)" aria-label="Eén HP eraf">−</button><b><span data-spiegel="dash-hp-current">${b.hp ?? '?'}</span><small>/${b.max ?? '?'}</small></b><button type="button" onclick="window._dashHpChange(1)" aria-label="Eén HP erbij">+</button></span>
    <span class="sv-mini-w"><small>AC</small><b>${esc(b.ac || '—')}</b></span>
    ${_beheer ? `<button type="button" class="sv-mini-klaar" onclick="window._blad.beheer(false)">${ic('check')} Klaar</button>` : `<span class="sv-mini-w"><small>Init</small><b>${esc(b.initiative || '—')}</b></span>`}
  </div>`;
}
let _kijk = null, _miniAan = false;
function mini(el) {
  _kijk?.disconnect(); _kijk = null;
  const m = el.querySelector('#sv-mini'), doel = el.querySelector('.sv-leven .player-hp-hero-row'); if (!m || !doel) return;
  const kop = document.getElementById('app-header')?.getBoundingClientRect().bottom || 0;
  m.style.setProperty('--sv-top', `${Math.max(0, Math.round(kop))}px`);
  m.hidden = !_miniAan; if (!globalThis.IntersectionObserver) return;
  // Je getal is niet meer te lezen zodra het voor meer dan de helft achter de kop zit; dan komt deze.
  // Verborgen (een ander subtabblad) telt niet als weggeschoven: dan is er niets om naar terug te wijzen.
  _kijk = new IntersectionObserver(([e]) => { _miniAan = e.intersectionRatio < .5 && !!doel.offsetParent && e.boundingClientRect.top < kop + 10; m.hidden = !_miniAan; }, { threshold: [0, .5], rootMargin: `-${Math.round(kop) + 6}px 0px 0px` });
  _kijk.observe(doel);
}

// ── De knopjes in de kop ── je blad afdrukken, Beheer, en één boekje dat meegaat met het tabblad.
const BOEK = ['party', 'personage', 'progressie', 'knapzak', 'spreukenboek', 'facties', 'berichten'];
const MET_BEHEER = ['personage', 'progressie', 'knapzak'];
function knoppen(tab) {
  const el = document.getElementById('sv-knoppen'); if (!el) return;
  // Een andere tint papier zolang je bewerkt, en alleen op een tabblad waar Beheer iets doet.
  el.closest('.player-dashboard')?.classList.toggle('is-beheer', _beheer && MET_BEHEER.includes(tab));
  el.innerHTML = `${MET_BEHEER.includes(tab) ? `<button type="button" class="sv-beheer" aria-pressed="${_beheer}" onclick="window._blad.beheer(${!_beheer})">${ic(_beheer ? 'check' : 'pencil')} ${_beheer ? 'Klaar' : 'Beheer'}</button>` : ''}${el.dataset.print ? `<a class="sv-knopje" href="${esc(el.dataset.print)}" target="_blank" rel="noopener" title="Je blad afdrukken" aria-label="Je blad afdrukken">${ic('scroll-text')}</a>` : ''}${BOEK.includes(tab) ? globalThis.window?._helpBtn?.(tab) || '' : ''}`;
}
function beheer(aan) { zetBeheer(aan); globalThis.window?._reRenderKarakter?.(); }

if (globalThis.window) {
  window._blad = { beheert, beheer, zetBeheer, mini, knoppen };
  document.addEventListener('click', (ev) => {
    const k = ev.target.closest?.('[data-sv-gooi]'); if (!k) return;
    window.dice?.rollFormula(k.dataset.svGooi);
  });
}
