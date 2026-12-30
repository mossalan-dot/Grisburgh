// Het gevechtsscherm om het canvas heen: de rij beurten, de voet met de knoppen, het
// paneel van een deelnemer en het hele tafelscherm. Dit bestand tekent alleen: elke
// functie krijgt een stand en geeft een string terug. De handelingen staan in dm-panel.js.

import { beurtgroep, naarBeurt } from './beurt-regels.js?v=4';

const ic = (naam, o) => window.icon(naam, o);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arg = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
const TEKEN = { player: 'user', ally: 'shield', summon: 'sparkles', monster: 'skull' };

/** Ligt iemand eruit? Een vage deelnemer heeft geen getal: "geen getal" is iets anders dan nul. */
export const isUit = (c) => (c.hp === undefined ? c.hpPct !== undefined && c.hpPct <= 0 : c.hp <= 0);
export const kort = (c) => (c.type === 'player' ? String(c.name || '').split(' ')[0] : c.name) || 'Naamloos';

const kop = (c, src) => {
  const id = c.vorm?.beeldId || c.imageId || c.entityId;
  return `<span class="vt-kop">${ic(TEKEN[c.type] || 'skull')}${id ? `<img src="${esc(src(id))}" alt="" onerror="this.remove()">` : ''}</span>`;
};
const pion = (c, i, s) => {
  const nu = s.groep.includes(i), klas = ['vt-pion', `vt-pion--${esc(c.type || 'monster')}`, nu && 'is-nu', s.straks.includes(i) && 'is-straks', s.gekozen === c.id && 'is-gekozen', isUit(c) && 'is-uit'].filter(Boolean).join(' ');
  const staat = s.staat?.(c) || '', naam = `<b>${esc(kort(c))}</b>${staat ? `<small>${esc(staat)}</small>` : ''}`;
  return s.kies ? `<button type="button" class="${klas}" title="${esc(c.name)}"${nu ? ' aria-current="true"' : ''} onclick="window.dmPanel.combatSelectCombatant('${arg(c.id)}')">${kop(c, s.src)}${naam}</button>`
    : `<div class="${klas}" title="${esc(c.name)}">${kop(c, s.src)}${naam}</div>`;
};

/** Wie samen aan zet is, en wie daarna. */
export function beurten(combat) {
  const cs = combat.combatants || [], nu = combat.currentTurn || 0, groep = beurtgroep(cs, nu), straks = naarBeurt(cs, nu);
  return { cs, groep, straks: straks && !groep.includes(straks.i) ? beurtgroep(cs, straks.i) : [] };
}

/** De rij in volgorde van Initiative. Met `kies` zijn het knoppen. */
export const rij = (combat, o) => { const b = beurten(combat); return `<div class="vt-rij" role="list" aria-label="Beurtvolgorde">${b.cs.map((c, i) => pion(c, i, { ...o, ...b })).join('')}</div>`; };

/** De voet voor de DM: wie nu, wie straks, en de knoppen. Na de beslissing gaat het over wat erna komt. */
export function voet(combat, titel) {
  const b = beurten(combat), namen = (l) => esc(titel(l.map(i => kort(b.cs[i]))));
  if (combat.winner) return `<div class="vt-voet vt-voet--klaar"><span class="vt-uitslag">${ic(combat.winner === 'players' ? 'trophy' : 'skull')} ${combat.winner === 'players' ? 'Gewonnen' : 'Verloren'}</span>
    <span class="vt-knoppen"><button type="button" class="vt-knop" onclick="window.dmPanel.combatSetWinner(null)">Toch verder vechten</button>
    ${combat.winner === 'players' ? `<button type="button" class="vt-knop vt-knop--goud" onclick="window.dmPanel.lootOpen()">${ic('coins')} Buit verdelen</button>` : ''}
    <button type="button" class="vt-knop vt-knop--rood" onclick="window.dmPanel.combatEnd()">Gevecht sluiten</button></span></div>`;
  return `<div class="vt-voet"><button type="button" class="vt-knop vt-knop--terug" onclick="window.dmPanel.combatPrevTurn()" title="Vorige beurt" aria-label="Vorige beurt">${ic('chevron-left')}</button>
    <span class="vt-nu"><span><i>Nu</i> <b>${b.groep.length ? namen(b.groep) : 'Niemand'}</b></span>${b.straks.length ? `<span class="vt-daarna"><i>Daarna</i> ${namen(b.straks)}</span>` : ''}</span>
    <button type="button" class="vt-knop vt-knop--goud vt-knop--verder" onclick="window.dmPanel.combatNextTurn()">Volgende beurt ${ic('chevron-right')}</button></div>`;
}

/** Wat je af en toe nodig hebt: iemand erbij, en de beslissing. */
export const balkje = (combat) => (combat.winner ? '' : `<button type="button" class="vt-knop vt-knop--stil" onclick="window.dmPanel.combatAddForm()">${ic('plus')} Deelnemer</button>
  <span class="vt-beslis"><button type="button" class="vt-knop vt-knop--stil" onclick="window.dmPanel.combatSetWinner('players')">${ic('trophy')} Gewonnen</button>
  <button type="button" class="vt-knop vt-knop--stil" onclick="window.dmPanel.combatSetWinner('monsters')">${ic('skull')} Verloren</button></span>`);

/** Drie bolletjes per kant, en de knoppen voor de worp. */
const deathSaves = (c) => {
  const ds = c.deathSaves || {}, id = arg(c.id), bol = (n, k) => [0, 1, 2].map(i => `<i class="vt-ds-bol${i < (n || 0) ? ` ${k}` : ''}"></i>`).join('');
  const knop = (wat, tekst, t) => `<button type="button" class="vt-knop vt-knop--klein" title="${t}" onclick="window.dmPanel.combatDeathSave('${id}','${wat}')">${tekst}</button>`;
  return `<div class="vt-ds"><b>Death Saving Throws</b><span class="vt-ds-rij">${bol(ds.successes, 'is-goed')}</span><span class="vt-ds-rij">${bol(ds.failures, 'is-fout')}</span>
    <span class="vt-ds-knoppen">${knop('success', 'Gehaald', 'Tien of hoger')}${knop('failure', 'Mislukt', 'Lager dan tien')}${knop('nat20', '20 gegooid', 'Staat op met 1 HP')}${knop('nat1', '1 gegooid', 'Telt als twee keer mislukt')}${knop('reset', 'Opnieuw', 'Alle bolletjes weer leeg')}</span></div>`;
};

/** Het paneel van een deelnemer, voor de DM. Staat er altijd, dus niets verspringt als je iemand aantikt. */
export function paneel(c, { src, staat, ac, statblok, condities }) {
  if (!c) return '<p class="vt-leeg">Tik iemand aan.</p>';
  const id = arg(c.id), pct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0;
  return `<header class="vt-p-kop">${kop(c, src)}<span><b>${esc(c.name)}</b><small>${esc(staat)}</small></span>
      ${statblok ? `<button type="button" class="vt-knop vt-knop--klein" onclick="window.dmPanel.combatStatblock('${id}')">${ic('clipboard-list')} Statblok</button>` : ''}</header>
    <div class="vt-p-hp"><div class="co-hp-slider-wrap"><div class="co-hp-bar-wrap"><div class="co-hp-bar ${esc(c.hpKlas || '')}" id="co-hp-fill-${esc(c.id)}" style="width:${pct}%"></div></div>
        <input class="co-hp-slider" type="range" min="0" max="${+c.maxHp || 0}" value="${Math.max(0, Math.min(c.maxHp, c.hp))}" aria-label="HP" title="Sleep om HP te zetten"
          oninput="window.dmPanel.combatHpSlide('${id}',this.value,false)" onchange="window.dmPanel.combatHpSlide('${id}',this.value,true)"></div>
      <span class="vt-p-getal"><input id="co-hp-num-${esc(c.id)}" type="number" value="${esc(c.hp)}" aria-label="HP van ${esc(c.name)}" onchange="window.dmPanel.combatHpInput('${id}',this.value)"> / ${esc(c.maxHp)}${c.tempHp ? ` <em>+${esc(c.tempHp)}</em>` : ''}</span></div>
    <div class="vt-p-klap"><input id="co-dmg-input-${esc(c.id)}" class="vt-schade" type="number" inputmode="numeric" min="0" placeholder="Hoeveel" aria-label="Hoeveel HP" onkeydown="if(event.key==='Enter')window.dmPanel.combatApplyDamage('${id}')">
      <button type="button" class="vt-knop vt-knop--rood" onclick="window.dmPanel.combatApplyDamage('${id}')">${ic('sword')} Schade</button>
      <button type="button" class="vt-knop vt-knop--groen" onclick="window.dmPanel.combatApplyHeal('${id}')">${ic('heart')} Genezen</button>
      <button type="button" class="vt-knop vt-knop--blauw" title="Temporary HP telt niet op: het hoogste bedrag geldt" onclick="window.dmPanel.combatApplyThp('${id}')">${ic('shield')} Temporary</button></div>
    ${c.type === 'player' && c.hp <= 0 ? deathSaves(c) : ''}
    <div class="vt-p-cond">${condities}</div>
    <footer class="vt-p-voet"><label>AC <input type="number" value="${esc(ac)}" title="Aanpasbaar, want Haste, Shield en Mage Armor veranderen hem" onchange="window.dmPanel.combatAcChange('${id}',this.value)"></label>
      <label>Initiative <input type="number" value="${esc(c.initiative)}" onchange="window.dmPanel.combatInitChange('${id}',this.value)"></label>
      <button type="button" class="vt-knop vt-knop--klein vt-knop--stil" onclick="window.dmPanel.combatRemove('${id}')">${ic('trash')} Weghalen</button></footer>`;
}

/** Het tafelscherm: bovenaan wie aan zet is, dan het veld, en eronder iedereen op volgorde. */
export function tafel(combat, { src, staat, titel }) {
  const b = beurten(combat), namen = (l) => esc(titel(l.map(i => kort(b.cs[i]))));
  return `<div class="vt-tafel"><header class="vt-t-kop"><span class="vt-t-ronde">Ronde <b>${+combat.round || 1}</b></span>
      <span class="vt-t-nu"><span class="vt-t-koppen">${b.groep.slice(0, 5).map(i => kop(b.cs[i], src)).join('')}</span><b>${b.groep.length ? namen(b.groep) : ''}</b></span>
      <span class="vt-t-daarna">${b.straks.length ? `<i>Daarna</i> ${namen(b.straks)}` : ''}</span></header>
    <canvas id="combat-canvas" class="co-canvas"></canvas>${rij(combat, { src, staat })}</div>`;
}
