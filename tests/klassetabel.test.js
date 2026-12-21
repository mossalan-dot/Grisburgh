// **De tabel die in elk klassehoofdstuk vooraan staat.**
//
// Een class verandert per level op meer manieren dan features alleen: een
// Barbarian krijgt Rages, Rage Damage en Weapon Mastery, een Artificer Plans
// Known en Magic Items, een Monk Martial Arts en Unarmored Movement. Die
// kolommen stonden nergens; `bronnen/klassetabel.json` haalt ze uit de
// 5etools-spiegel (`scripts/srd-2024/klassetabel.js`) — **alleen kolomnamen
// en getallen**, dezelfde grens als bij de rest van de meegeleverde bron.
//
// De twee controles hieronder zijn er niet voor de sier: het naast elkaar
// leggen van deze tabel en wat de app al rekende bracht meteen een fout aan
// het licht in `srd-spreukentellers.json` (zie onderaan).
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const tabel = JSON.parse(fs.readFileSync(path.join(W, 'bronnen/klassetabel.json'), 'utf8'));
const tellers = JSON.parse(fs.readFileSync(path.join(W, 'bronnen/srd-spreukentellers.json'), 'utf8'));

describe('De bron zelf', () => {
  it('dekt de dertien van 5etools plus wat met de hand kwam', () => {
    // **Blood Hunter hoorde hier eerst niet in**, en dat klopte zolang dit
    // bestand puur een 5etools-oogst was. Maar de app levert hem wel mee, en
    // dan las zijn kaartje "geen class table" terwijl elke andere class er een
    // had — zo werd het ook gemeld. Hij staat er nu bij, met zijn getallen van
    // dnd5e.wikidot.com.
    //
    // **Niet alleen in het bestand maar ook in het script**: dat bouwt
    // `uit.klassen` vanaf nul en schrijft het bestand over, dus handwerk dat
    // alleen hier staat verdwijnt bij de volgende generatie.
    assert.equal(Object.keys(tabel.klassen).length, 14);
    assert.ok(tabel.klassen['Blood Hunter'], 'Blood Hunter heeft geen tabel');
    assert.equal(tabel.klassen['Blood Hunter'].druk, 'BH');
    const script = fs.readFileSync(path.join(W, 'scripts/srd-2024/klassetabel.js'), 'utf8');
    assert.match(script, /const MET_DE_HAND = \{/, 'het script kent geen handmatige aanvulling');
    assert.match(script, /'Blood Hunter': \{/, 'een regeneratie gooit Blood Hunter eruit');
    // En de getallen in het script zijn dezelfde als in het bestand — anders
    // zet de volgende generatie er stilzwijgend andere neer.
    const m = script.match(/const MET_DE_HAND = \{[\s\S]*?\n\};/);
    const vm = require('node:vm');
    const c = {};
    vm.runInNewContext(`${m[0]};out = MET_DE_HAND;`, c);
    assert.deepEqual(c.out['Blood Hunter'].groepen[0].rijen['11'],
      tabel.klassen['Blood Hunter'].groepen[0].rijen['11'],
      'script en bestand zijn uit elkaar gelopen');
  });

  it('neemt per class de nieuwste druk', () => {
    assert.equal(tabel.klassen.Artificer.druk, 'EFA', 'de Artificer van Tasha in plaats van Eberron');
    assert.equal(tabel.klassen.Barbarian.druk, 'XPHB', 'de Barbarian van 2014');
    // En dát is wat de kolommen bepaalt: Weapon Mastery bestaat alleen in 2024.
    assert.deepEqual(tabel.klassen.Barbarian.groepen[0].kolommen,
      ['Rages', 'Rage Damage', 'Weapon Mastery']);
    assert.deepEqual(tabel.klassen.Artificer.groepen[0].kolommen.slice(0, 2),
      ['Plans Known', 'Magic Items']);
  });

  it('bevat geen tekst, alleen namen en getallen', () => {
    // De grens van dit project: een kolomnaam en een getal mogen mee, een
    // beschrijving niet. Een cel is hier nooit een zin.
    for (const [klasse, d] of Object.entries(tabel.klassen)) {
      for (const g of d.groepen) {
        for (const [lvl, rij] of Object.entries(g.rijen)) {
          assert.equal(rij.length, g.kolommen.length,
            `${klasse} lv${lvl} heeft ${rij.length} cellen bij ${g.kolommen.length} kolommen`);
          for (const cel of rij) {
            assert.ok(/^(|—|\+?\d+( ft\.)?|\d+d\d+)$/.test(cel),
              `${klasse} lv${lvl}: "${cel}" is geen getal`);
          }
        }
      }
      assert.ok(d.groepen.every(g => Object.keys(g.rijen).length === 20),
        `${klasse} heeft geen twintig levels`);
    }
  });

  it('laat de filterlinks van hun eigen site weg', () => {
    const alles = JSON.stringify(tabel);
    assert.ok(!/\{@/.test(alles), 'er staat nog 5etools-opmaak in de kolomnamen');
  });
});

describe('Hij is het eens met wat de app al rekende', () => {
  it('heeft dezelfde spell slots als SLOT_VOL', () => {
    // Die tabel staat in routes/api.js en is de enige die de sheets vullen.
    // Twee tabellen die hetzelfde moeten zeggen lopen uiteen; deze toets is
    // de enige plek waar ze naast elkaar liggen.
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    const m = api.match(/const SLOT_VOL = \{([\s\S]*?)\n\};/);
    assert.ok(m, 'SLOT_VOL staat niet meer waar het stond');
    const slots = {};
    for (const r of m[1].matchAll(/(\d+):\s*\[([^\]]*)\]/g)) {
      slots[Number(r[1])] = r[2].split(',').map(x => x.trim()).filter(Boolean);
    }
    const g = tabel.klassen.Wizard.groepen.find(x => x.titel);
    assert.ok(g, 'de slotgroep ontbreekt bij de Wizard');
    for (let l = 1; l <= 20; l++) {
      assert.deepEqual(g.rijen[l].filter(x => x !== ''), slots[l],
        `de slots van level ${l} lopen uiteen`);
    }
  });

  // **Hier kwam een echte fout boven.** `srd-spreukentellers.json` komt uit
  // 5e-bits/5e-database, en daar stond de Wizard-kolom *Prepared Spells*
  // vanaf level 14 te laag: 17/18/18/19/20/21/22 in plaats van
  // 18/19/21/22/23/24/25. Je zag het aan de vorm — die reeks stond drie keer
  // stil (12, 14 en 16) waar de echte tabel maar één plateau heeft. Een
  // Wizard van level 20 bereidde er 22 voor in plaats van 25.
  it('heeft dezelfde cantrips en prepared spells als de spreukentellers', () => {
    const fouten = [];
    for (const [klasse, per] of Object.entries(tellers)) {
      const groepen = tabel.klassen[klasse]?.groepen || [];
      const g = groepen.find(x => x.kolommen.some(k => /Prepared Spells|Spells Known/.test(k)));
      if (!g) continue;
      const iP = g.kolommen.findIndex(k => /Prepared Spells|Spells Known/.test(k));
      const iC = g.kolommen.indexOf('Cantrips');
      for (let l = 1; l <= 20; l++) {
        if (!per[l] || !g.rijen[l]) continue;
        if (String(per[l].voorbereid) !== String(g.rijen[l][iP])) {
          fouten.push(`${klasse} lv${l}: ${per[l].voorbereid} tegen ${g.rijen[l][iP]}`);
        }
        if (iC >= 0 && String(per[l].cantrips) !== String(g.rijen[l][iC])) {
          fouten.push(`${klasse} lv${l} cantrips: ${per[l].cantrips} tegen ${g.rijen[l][iC]}`);
        }
      }
    }
    assert.deepEqual(fouten, [], `\n  ${fouten.join('\n  ')}\n`);
  });

  it('laat een tellerkolom nooit teruglopen', () => {
    // Dezelfde vorm als de fout hierboven, maar dan als regel: je verleert
    // geen cantrip door een level omhoog te gaan. Staat in CLAUDE.md.
    for (const [klasse, d] of Object.entries(tabel.klassen)) {
      for (const g of d.groepen) {
        g.kolommen.forEach((kop, i) => {
          if (!/Cantrips|Prepared|Known|Rages|Sneak/.test(kop)) return;
          let vorige = -1;
          for (let l = 1; l <= 20; l++) {
            const n = parseInt(String(g.rijen[l][i]).replace(/\D/g, ''), 10);
            if (!Number.isFinite(n)) continue;
            assert.ok(n >= vorige, `${klasse} · ${kop} daalt op level ${l} (${vorige} → ${n})`);
            vorige = n;
          }
        });
      }
    }
  });
});

describe('En hij staat op het klassekaartje', () => {
  const rv = () => fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');

  it('is op te halen en wordt met de rest meegeladen', () => {
    assert.match(fs.readFileSync(path.join(W, 'lib/bronnen.js'), 'utf8'), /'klassetabel'/,
      'de route geeft hem niet vrij — dan blijft de tabel leeg');
    // Lui laden zou betekenen dat de tabel er pas ná een hertekening in
    // springt; hij hoort er te staan zodra je het eerste kaartje opent.
    // Niet meer op "laatste in de rij" toetsen: sinds de klassekeuzes erbij
    // kwamen staat er iets ná hem, en dan zou deze bewering omvallen op een
    // wijziging die niets met de tabel te maken heeft. Waar het om gaat is dat
    // hij **in** die `Promise.all` staat en niet in een losse `.then`.
    const promise = rv().slice(rv().indexOf('await Promise.all(['), rv().indexOf('_klasseTabel = tabel'));
    assert.match(promise, /haal\('klassetabel'\)/, 'hij gaat niet mee met de andere bronnen');
    assert.match(rv(), /_klasseTabel = tabel\?\.klassen \? tabel : \{ klassen: \{\} \};/);
  });

  // **Achter een knop, niet op de kaart zelf.** Twintig rijen maakten de
  // klassekaart twee schermen lang — ook mét een schuifbak, want die neemt
  // zijn hoogte gewoon in. De kaart houdt zijn formaat; de tabel sla je erbij
  // op het moment dat je hem nodig hebt.
  it('zit achter een knop op de klassekaart', () => {
    assert.match(rv(), /function _klasseTabelHtml\(klasse, venster = false\)/);
    assert.match(rv(), /window\.vaardigheden\.klasseTabel\('\$\{escArg\(klasse\)\}'\)/,
      'de knop staat er niet');
    assert.match(rv(), /klasseTabel\(klasse\) \{[\s\S]{0,260}window\.app\.openModal/,
      'de knop opent niets');
    // Niet meer inline: dan is de kaart weer lang.
    assert.ok(!/\$\{_klasseTabelHtml\(klasse\)\}/.test(rv()),
      'de tabel staat nog op de kaart zelf');
    // En geen knop bij een class zonder tabel (Blood Hunter).
    assert.match(rv(), /\$\{_tabelVan\(klasse\) \? `/);
    assert.match(rv(), /if \(!t\?\.groepen\?\.length\) return '';/);
  });

  it('zet een kop boven een groep die er een heeft', () => {
    // De slotkolommen heten "1" tot "9"; zonder "Spell Slots per Spell Level"
    // erboven leest die rij als onzin.
    assert.match(rv(), /const heeftGroepkop = t\.groepen\.some\(g => g\.titel\);/);
    assert.match(rv(), /const bovenrij = heeftGroepkop \? `<tr class="vk-tabel-groepkop">/);
    assert.match(rv(), /colspan="\$\{g\.kolommen\.length\}"/);
  });

  it('laat de tabel schuiven in plaats van de pagina', () => {
    // Twintig rijen en tot twaalf kolommen; de pagina zelf hoort nooit opzij
    // te schuiven, en de kaart hoort niet twee schermen lang te worden — die
    // werd hij wel, en zo werd het gemeld.
    const css = fs.readFileSync(path.join(W, 'public/css/theme.css'), 'utf8');
    const blok = css.match(/\.vk-tabel-schuif \{([\s\S]*?)\}/);
    assert.ok(blok, '.vk-tabel-schuif staat er niet');
    assert.match(blok[1], /overflow: auto/, 'hij schuift maar één kant op');
    assert.match(blok[1], /max-height:/, 'de kaart groeit mee met twintig rijen');
    assert.match(css, /\.vk-tabel-schuif \.akte-tabel tbody th\s*\{[^}]*position: sticky/,
      'de levelkolom schuift mee weg — dan weet je niet meer welke rij je leest');
  });

  it('zet twee knoppen netjes onder elkaar', () => {
    // `.vk-naar-spreuken` duwt zichzelf met `margin-top: auto` naar de
    // onderrand. Met twee knoppen deed de tweede dat ook, en dan blijft er
    // een lege strook tussen.
    const css = fs.readFileSync(path.join(W, 'public/css/theme.css'), 'utf8');
    assert.match(css, /\.vk-naar-spreuken \+ \.vk-naar-spreuken\s*\{[^}]*margin-top: 0/,
      'de tweede knop duwt zichzelf ook omlaag');
  });

  it('zet ook de koptekst vast, en de hoek allebei de kanten op', () => {
    // De eerste kolom stond vast en de kop niet; bij het scrollen wist je dan
    // niet meer welke kolom je las.
    const css = fs.readFileSync(path.join(W, 'public/css/theme.css'), 'utf8');
    assert.match(css, /\.vk-tabel-schuif \.akte-tabel thead th\s*\{[^}]*position: sticky;\s*top: 0/,
      'de koprij blijft niet staan');
    assert.match(css, /\.vk-tabel-schuif\.heeft-groepkop \.akte-tabel thead tr:last-child th\s*\{[^}]*top: var\(--vk-kop-h\)/,
      'de tweede koprij valt onder de eerste');
    assert.match(css, /\.vk-tabel-schuif \.akte-tabel thead th:first-child\s*\{[^}]*left: 0/,
      'de hoek schuift weg onder de levelkolom');
    // Die tweede rij hangt aan een vaste hoogte; zonder dat valt niet uit te
    // rekenen waar hij moet beginnen.
    assert.match(css, /--vk-kop-h: \d+px;/);
    assert.match(css, /height: var\(--vk-kop-h\)/);
    // En de klasse die de twee gevallen uit elkaar houdt moet gezet worden.
    assert.match(rv(), /heeftGroepkop \? ' heeft-groepkop' : ''/,
      'de CSS kan een tabel met en zonder groepskop niet uit elkaar houden');
  });
});
