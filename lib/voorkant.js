// ── Welke code mag een browser bewaren? ─────────────────────────────────────
//
// Tot eind 2026 stond op elk js- en css-bestand `no-store`: elke keer openen
// haalde ruim 2 MB opnieuw op, terwijl elk bestand al een `?v=`-nummer draagt.
//
// Alles met een nummer blind laten bewaren is te grof. Midden in een uitrol
// staat het nieuwe `app.js` er al en een bestand waar het naar wijst nog niet;
// wie dan net binnenkomt zou de oude inhoud onder het nieuwe nummer bewaren, en
// daar dertig dagen aan vastzitten. Daarom kijkt de server bij het opstarten één
// keer welke nummers er rondgaan en hoe de bestanden er dan uitzien. Alleen wat
// daar nog precies mee klopt mag bewaard worden. Een uitrol eindigt met een
// herstart, dus daarna klopt alles weer.
//
// Dat hetzelfde nummer nooit een tweede inhoud krijgt, bewaakt
// `scripts/versieboek.js` tijdens het uitrollen.
const fs = require('fs');
const path = require('path');

/** Alle `/naam.js?v=N` in een tekst. */
const nummersIn = (tekst) => [...tekst.matchAll(/([\w-]+\.(?:js|css))\?v=(\d+)/g)].map(m => [m[1], m[2]]);

/** Bestandsnaam → versienummer, zoals index.html en de modules ernaar vragen. */
function versies(publiek) {
  const js = path.join(publiek, 'js'), uit = {};
  for (const f of [path.join(publiek, 'index.html'), ...fs.readdirSync(js).filter(f => f.endsWith('.js')).map(f => path.join(js, f))]) {
    for (const [naam, v] of nummersIn(fs.readFileSync(f, 'utf8'))) uit[naam] = v;
  }
  return uit;
}

/** Wat `begin` met een gewone `import` binnenhaalt, en wat dat weer binnenhaalt. */
function keten(publiek, begin) {
  const gezien = new Set();
  const loop = (naam) => {
    if (gezien.has(naam)) return;
    gezien.add(naam);
    const tekst = fs.readFileSync(path.join(publiek, 'js', naam), 'utf8');
    for (const m of tekst.matchAll(/^import\s[^;]*?['"]\.\/([\w-]+\.js)/gm)) loop(m[1]);
  };
  loop(begin);
  return [...gezien];
}

module.exports = function voorkant(publiek, { bewaren = true } = {}) {
  const nummer = versies(publiek), toen = {};
  const pad = (naam) => path.join(publiek, path.extname(naam).slice(1), naam);
  for (const naam of Object.keys(nummer)) {
    try { const s = fs.statSync(pad(naam)); toen[pad(naam)] = `${s.mtimeMs}|${s.size}`; } catch { /* bestaat niet: een toets vangt dat */ }
  }
  // De browser ontdekt een import pas als hij het bestand erboven binnen heeft, laag voor
  // laag. Met deze regels weet hij het meteen en haalt hij alles naast elkaar op.
  const regels = keten(publiek, 'app.js').filter(n => nummer[n])
    .map(n => `<link rel="modulepreload" href="/js/${n}?v=${nummer[n]}">`).join('');
  return {
    magBewaren: (bestand, v, stat) => bewaren && !!v && nummer[path.basename(bestand)] === String(v) && toen[bestand] === `${stat.mtimeMs}|${stat.size}`,
    vooraf: () => regels,
  };
};
Object.assign(module.exports, { versies, keten });
