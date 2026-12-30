// **Het klassespel vanaf het kaartje**, gevraagd op 30 dec 2026: elke class
// krijgt een knop naar zijn eigen spel, ook voor wie die class niet speelt.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

describe('Een kijkstand', () => {
  it('bouwt geen tweede stand maar draait de echte op een verzonnen personage', () => {
    const api = lees('routes/api.js');
    const blok = api.slice(api.indexOf("router.get('/klassekracht/kijk/:klasse'"),
      api.indexOf("router.get('/characters/:characterId/klassekracht'"));
    assert.match(blok, /_kkStand\(kopie, _KIJK, storage\.readJSON\('entities\.json'\)\)/,
      'de route rekent zijn eigen stand uit in plaats van _kkStand te gebruiken');
    // Op level 20, anders mist een spel dat pas laat opengaat zijn inhoud.
    assert.match(blok, /level: 20/, 'de verzonnen speler staat niet op level 20');
    // **Hij mag niets wegschrijven.** De kopie gaat nergens heen.
    assert.ok(!/storage\.writeJSON|writeDmState/.test(blok), 'de kijkroute schrijft');
  });

  it('houdt elke schrijfactie tegen vóór het verzoek de deur uit gaat', () => {
    // Twaalf spellen met samen twintig plekken die iets versturen: dit hoort
    // op één plek te staan, niet twintig keer.
    const api = lees('public/js/api.js');
    assert.match(api, /export const KIJK_ID = 'kijk';/, 'er is geen sleutel voor een kijkstand');
    const poort = api.slice(api.indexOf('async function request'), api.indexOf('  let res;'));
    assert.match(poort, /if \(_isKijk\(path\)\) \{/, 'de poort staat niet in `request`');
    // Schrijven wordt tegengehouden en gezegd; lezen krijgt stil een leeg antwoord
    // (een 403 zou een foutmelding zijn voor iets wat niet van toepassing is).
    assert.match(poort, /\(opts\.method \|\| 'GET'\)\.toUpperCase\(\) !== 'GET'/, 'een GET wordt net zo behandeld als een schrijfactie');
    assert.match(poort, /return null;/, 'de poort stuurt het verzoek alsnog');
    assert.match(poort, /return \{\};/, 'een leesverzoek krijgt geen leeg antwoord');
  });

  it('wordt vastgehouden en niet later opgezocht', () => {
    // Een spel houdt zijn `bij`-object zijn hele leven vast. Las `kracht()`
    // uit een module-variabele, dan keek je even later naar je eigen
    // personage — met een knop die wél zou schrijven.
    const kk = lees('public/js/klassekracht.js');
    assert.match(kk, /const _bij = \(naar, kijk\) => \(\{ id: kijk \? KIJK_ID : window\._lastCharId/,
      '_bij kent geen kijkstand');
    assert.match(kk, /kracht: \(\) => kijk \|\| _stand/, 'de stand wordt niet vastgehouden');
    assert.match(kk, /ververs: \(\) => \{ if \(!kijk\) krachtBlok\(\); \}/,
      'een kijkstand hertekent het blad van iemand anders');
    for (const f of ['_boekOpen', '_pactOpen', '_werkbankOpen']) {
      assert.ok(kk.includes(`function ${f}(naar, kijk)`) || kk.includes(`function ${f}(naam, kijk)`), `${f} kent geen kijkstand`);
    }
    assert.match(lees('public/js/rage.js'), /function _wand\(naar = '', kijk\)/,
      'de rotswand kent geen kijkstand');
  });

  it('leidt de spellen af uit dezelfde DEUR-regels als je eigen blad', () => {
    // Geen tweede lijst "welk spel hoort bij welke class": een kracht die er
    // morgen bij komt verschijnt dan vanzelf ook op het kaartje.
    const kk = lees('public/js/klassekracht.js');
    assert.match(kk, /for \(const \[spel, naam, icoon, test\] of \[\.\.\.DEUR, \.\.\.KAART_DEUR\]\)/,
      'de deuren worden ergens anders vandaan gehaald');
    // Elke deur moet een module hebben om te laden, anders gaat er niets open.
    const deur = kk.slice(kk.indexOf('const DEUR = ['), kk.indexOf('const krachtDeuren'));
    const mod = kk.slice(kk.indexOf('const MODULE = {'), kk.indexOf('const KAART_DEUR'));
    const ids = [...deur.matchAll(/\['([a-z]+)',/g)].map(m => m[1])
      .concat([...kk.slice(kk.indexOf('const KAART_DEUR'), kk.indexOf('const _kijkCache')).matchAll(/\['([a-z]+)',/g)].map(m => m[1]));
    assert.ok(ids.length >= 12, `te weinig deuren gevonden (${ids.length})`);
    for (const id of ids) assert.ok(new RegExp(`\\b${id}:`).test(mod), `${id} heeft geen module om te laden`);
    // En elke deur moet ook écht open kunnen.
    const opent = kk.slice(kk.indexOf('const OPENT = {'), kk.indexOf('// Het spel van een class'));
    for (const id of ids) assert.ok(new RegExp(`\\b${id}:`).test(opent), `${id} staat niet in OPENT`);
  });

  it('zet de knop op het klassekaartje, en laat een class zonder spel leeg', () => {
    const vd = lees('public/js/render-vaardigheden.js');
    assert.match(vd, /<span class="vk-spel" data-klasse="\$\{esc\(klasse\)\}"><\/span>/,
      'er is geen plek voor de knop op het kaartje');
    assert.match(vd, /setTimeout\(_spelKnoppenVullen, 0\);/, 'de plek wordt nooit gevuld');
    // Niet dubbel vullen, en niet in een kaartje dat intussen weg is.
    const vul = vd.slice(vd.indexOf('function _spelKnoppenVullen'), vd.indexOf('function _klasseKaartHtml'));
    assert.match(vul, /if \(plek\.dataset\.klaar === klasse\) continue;/, 'hij vult dubbel');
    assert.match(vul, /if \(plek\.dataset\.klasse !== klasse \|\| !plek\.isConnected\) return;/,
      'hij schrijft in een kaartje dat er niet meer is');
    // Een class zonder spel houdt een lege plek: géén knop die zegt dat er niets is.
    assert.ok(!/geen spel|Geen spel/.test(vul), 'er komt een knop voor een class zonder spel');
    const css = lees('public/css/theme.css');
    assert.match(css, /\.vk-spel \{ display: contents; \}/, 'de lege plek neemt ruimte in');
  });
});
