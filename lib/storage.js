const fs   = require('fs');
const path = require('path');
const { AsyncLocalStorage } = require('async_hooks');

// BASE_DIR is overschrijfbaar via GRISBURGH_DATA_DIR zodat tests in een
// geïsoleerde tmpdir kunnen draaien i.p.v. de echte ./data te raken (#47).
const BASE_DIR       = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const CAMPAIGNS_DIR  = path.join(BASE_DIR, 'campaigns');
const ACTIVE_FILE    = path.join(BASE_DIR, 'active-campaign.json');

// ── Per-request campaign scoping via AsyncLocalStorage ──
// Middleware can call runInCampaign(id, next) to make all storage calls in
// that request use a different campaign directory automatically.
const _als = new AsyncLocalStorage();

// ── Actieve campagne ──
let _activeCampaignId = 'grisburgh';
let _DATA_DIR  = path.join(CAMPAIGNS_DIR, _activeCampaignId);
let _FILES_DIR = path.join(_DATA_DIR, 'files');

function getActiveCampaignId() { return _activeCampaignId; }

function setCampaign(id) {
  _activeCampaignId = id;
  _DATA_DIR  = path.join(CAMPAIGNS_DIR, id);
  _FILES_DIR = path.join(_DATA_DIR, 'files');
  fs.mkdirSync(_DATA_DIR,  { recursive: true });
  fs.mkdirSync(_FILES_DIR, { recursive: true });
  // Persist active campaign
  fs.writeFileSync(ACTIVE_FILE, JSON.stringify({ id }, null, 2));
}

function loadActiveCampaign() {
  try {
    const { id } = JSON.parse(fs.readFileSync(ACTIVE_FILE, 'utf8'));
    setCampaign(id);
  } catch {
    setCampaign('grisburgh');
  }
}

// ── Beschikbare campagnes ──
// Bestaat deze campagne? Gebruikt om een campagne-id uit een URL of body te
// controleren voordat er iets mee gedaan wordt — zo kan niemand met een
// verzonnen naam buiten de campagnemappen komen.
function campagneBestaat(id) {
  if (!id || !/^[a-z0-9_-]+$/i.test(id)) return false;
  try { return fs.statSync(path.join(CAMPAIGNS_DIR, id)).isDirectory(); } catch { return false; }
}

// **Een campagne weghalen is verplaatsen, niet wissen.**
//
// Dit is het meest destructieve dat de app kan: een hele wereld, zijn spelers,
// hun bezit en al hun beelden. De huisregel is de minst destructieve optie die
// het werk doet, en die is hier een archiefmap — de campagne verdwijnt uit de
// lijst en uit elke route, en de bestanden staan nog op schijf. Terugzetten is
// één `mv` voor wie bij de server kan.
//
// De map heet `data/verwijderd/<id>-<datum>`, zodat twee keer dezelfde naam
// weghalen de eerste niet overschrijft.
function archiveerCampagne(id) {
  if (!campagneBestaat(id)) return null;
  const naar = path.join(BASE_DIR, 'verwijderd');
  fs.mkdirSync(naar, { recursive: true });
  const stempel = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '').slice(0, 14);
  const doel = path.join(naar, `${id}-${stempel}`);
  fs.renameSync(path.join(CAMPAIGNS_DIR, id), doel);
  return doel;
}

function listCampaigns() {
  fs.mkdirSync(CAMPAIGNS_DIR, { recursive: true });
  return fs.readdirSync(CAMPAIGNS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => {
      let meta = { appTitle: d.name, theme: 'default' };
      try { meta = { ...meta, ...JSON.parse(fs.readFileSync(path.join(CAMPAIGNS_DIR, d.name, 'meta.json'), 'utf8')) }; } catch {}
      return { id: d.name, ...meta };
    });
}

function createCampaign(id, meta = {}) {
  const dir = path.join(CAMPAIGNS_DIR, id);
  fs.mkdirSync(path.join(dir, 'files'), { recursive: true });
  const defaults = {
    'entities.json':    { personages: [], locaties: [], organisaties: [], voorwerpen: [], documenten: [] },
    'archief.json':     { logEntries: [], sessieLog: [] },
    'dm-state.json':    { activeGroup: 'groep1', groups: { groep1: { name: 'Groep 1', visibility: {}, secretReveals: {}, deceased: {}, itemOwners: {}, itemRequests: [], tradeAllowed: true } }, dmNotes: {}, playerCurrency: {}, playerSpellSlots: {}, playerItems: {}, playerProfiles: {}, playerTrackers: {}, playerSpells: {}, playerInspiration: {}, trash: [] },
    'combat.json':      { active: false, round: 1, currentTurn: 0, combatants: [] },
    'map.json':         { pins: [] },
    // `{ monsters: [] }`, niet `[]`: elke lezer doet
    // `readJSON('monsters.json').monsters || []` en elke schrijver schrijft de
    // objectvorm terug. Een verse campagne begon dus met een vorm die niemand
    // las — onschuldig zolang hij leeg is, maar wie er met een script een
    // monster in duwt zet een eigenschap op een array, en die gooit
    // JSON.stringify stilzwijgend weg. Dat is precies één keer gebeurd.
    // **En de oproepbare wezens staan er meteen in.** Een verse campagne
    // begon leeg, en daarmee zei het oproepvenster van elke spirit en elke
    // companion dat zijn statblok onbekend was — terwijl die groep volledig
    // af te leiden is uit wat de app al meelevert. 52 wezens, 49 met cijfers.
    // Lui geladen: dit bestand wordt vroeg ingeladen en hoeft die drie bronnen
    // niet te lezen zolang er geen campagne bijkomt.
    'monsters.json':    { monsters: require('./oproepbestiarium').oproepbareWezens() },
    'encounters.json':  { encounters: [] },
    'player-notes.json':{},
    'sounds.json':      { library: [], emotes: {} },
    'tables.json':      { tables: [] },
    'meta.json':        { appTitle: naamUitId(id), appSubtitle: '', theme: 'default', currency: { ...MUNT_STANDAARD }, spellSource: 'dnd5e', hoofdstukken: {}, ...meta },
  };
  for (const [file, content] of Object.entries(defaults)) {
    const fp = path.join(dir, file);
    if (!fs.existsSync(fp)) fs.writeFileSync(fp, JSON.stringify(content, null, 2));
  }
}

// Hoe een campagne heet als niemand hem een naam gaf: zijn eigen id, met een
// hoofdletter. Eén helper voor de twee kanten — `createCampaign` schrijft hem
// in een vers `meta.json`, `DEFAULTS` geeft hem terug als dat bestand er niet
// is. Die twee stonden los van elkaar en waren het al niet meer eens: de ene
// zei `id`, de andere 'Grisburgh'.
const naamUitId = (id) => {
  const s = String(id || '').trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Een campagne';
};

// De standaardmunt is D&D-generiek; de eigen munt van een campagne staat in
// haar meta.json. De verhouding blijft 1:10:100, dus de sleutels fl/kn/cl zijn
// gewoon de gouden, zilveren en koperen plek — alleen de naam erboven verschilt.
const MUNT_STANDAARD = { fl: 'Gold', kn: 'Silver', cl: 'Copper' };

const DEFAULTS = {
  'entities.json':    { personages: [], locaties: [], organisaties: [], voorwerpen: [], documenten: [] },
  'archief.json':     { logEntries: [], sessieLog: [] },
  'dm-state.json':    { visibility: {}, secretReveals: {}, dmNotes: {}, deceased: {} },
  'map.json':         { pins: [] },
  'tables.json':      { tables: [] },
  'combat.json':      { active: false, round: 1, currentTurn: 0, combatants: [] },
  'player-notes.json':{},
  // **Geen eigennaam hier.** `appTitle` stond op 'Grisburgh', en dit is de
  // terugval bij het *lezen*: een campagne zonder (of met een leeg)
  // `meta.json` heette daarmee Grisburgh — op de landingspagina, in de
  // paginatitel en in het PWA-manifest. Het is een **getter**, want DEFAULTS
  // wordt één keer opgebouwd en de campagne verschilt per verzoek.
  'meta.json':        { get appTitle() { return naamUitId(huidigeCampagne()); }, appSubtitle: '', theme: 'default', currency: { ...MUNT_STANDAARD }, spellSource: 'dnd5e', hoofdstukken: {} },
  'relations.json':   { edges: [], positions: {} },
  'dungeon-maps.json': { maps: [] },
  'encounters.json':   { encounters: [] },
  'media.json':        { files: {} },
  'loot.json':         { events: [] },
};

function init() {
  fs.mkdirSync(CAMPAIGNS_DIR, { recursive: true });
  loadActiveCampaign();
  fs.mkdirSync(_DATA_DIR,  { recursive: true });
  fs.mkdirSync(_FILES_DIR, { recursive: true });
  for (const [file, defaults] of Object.entries(DEFAULTS)) {
    const fp = path.join(_DATA_DIR, file);
    if (!fs.existsSync(fp)) fs.writeFileSync(fp, JSON.stringify(defaults, null, 2));
  }
}

// Returns the data-dir for the current async context (request), or the global one
function _curDataDir()  { return _als.getStore() ?? _DATA_DIR; }

// In welke campagne draait dit verzoek? Nodig om te controleren of een sessie
// hier iets te zoeken heeft: een DM van campagne A is op /B gewoon een bezoeker.
function huidigeCampagne() { return path.basename(_curDataDir()); }
function _curFilesDir() { return path.join(_curDataDir(), 'files'); }

// Runs fn() (e.g. express next()) inside a context that uses campaignId's directory.
// All readJSON / writeJSON / file operations inside fn automatically use that campaign.
function runInCampaign(campaignId, fn) {
  const dir = path.join(CAMPAIGNS_DIR, campaignId);
  fs.mkdirSync(path.join(dir, 'files'), { recursive: true });
  return _als.run(dir, fn);
}

// Ensures the sandbox campaign files exist (called on server start)
function initSandbox() {
  createCampaign('sandbox', {
    appTitle:    'Sandbox',
    appSubtitle: 'Demo omgeving',
    theme:       'default',
  });
}

// Kritieke bestanden waarvan we vóór elke overschrijving een roterende backup
// bewaren (laatste _BACKUP_KEEP versies). Beschermt spelers-/campagnedata tegen
// per-ongeluk wissen. combat/map e.d. churnen te vaak en staan er bewust niet bij.
const _BACKUP_FILES = new Set(['archief.json', 'meta.json', 'dm-state.json', 'entities.json']);
const _BACKUP_KEEP  = 10;
function _ts() { return new Date().toISOString().replace(/[:.]/g, '-'); }

// **Een terugval is een kopie, geen verwijzing.** `readJSON` gaf het object
// uit DEFAULTS zélf terug: wie daar iets in zette — en dat doet de helft van de
// routes, die `data.x = …` schrijven — veranderde de standaard voor elke
// campagne die daarna leest. En de getter op `appTitle` moet híér uitgelezen
// worden: buiten `runInCampaign` valt `huidigeCampagne()` terug op de
// standaardcampagne, dus een lui uitgelezen getter geeft de verkeerde naam.
// Een spread doet allebei: hij kopieert, en hij roept de getters aan op het
// moment dat we nog in de goede campagne zitten.
const _terugval = (filename) => (DEFAULTS[filename] ? { ...DEFAULTS[filename] } : {});

function readJSON(filename) {
  const fp = path.join(_curDataDir(), filename);
  let raw;
  try {
    raw = fs.readFileSync(fp, 'utf8');
  } catch (err) {
    // Bestand bestaat niet → legitieme first-run: geef de default terug.
    if (err.code === 'ENOENT') return _terugval(filename);
    throw err;
  }
  // Een leeg bestand bevat geen data om te verliezen → veilig defaulten.
  if (!raw.trim()) return _terugval(filename);
  try {
    return JSON.parse(raw);
  } catch {
    // Bestand bestaat WÉL maar is corrupt. Stil de default teruggeven zou de
    // eerstvolgende write de echte data laten overschrijven (= dataverlies).
    // Bewaar het corrupte bestand en gooi door, zodat het endpoint faalt
    // i.p.v. stilletjes te wissen.
    try {
      const bak = `${fp}.corrupt.${_ts()}`;
      fs.copyFileSync(fp, bak);
      console.error(`[storage] Corrupt JSON in ${filename} — bewaard als ${path.basename(bak)}; lees-actie afgebroken (geen overschrijving).`);
    } catch (e2) { console.error('[storage] Kon corrupt bestand niet bewaren:', e2.message); }
    throw new Error(`Corrupt JSON-bestand: ${filename}`);
  }
}

function writeJSON(filename, data) {
  const fp = path.join(_curDataDir(), filename);
  // Roterende backup vóór overschrijven (alleen kritieke, reeds bestaande bestanden).
  if (_BACKUP_FILES.has(filename) && fs.existsSync(fp)) {
    try {
      const bdir = path.join(_curDataDir(), 'backups');
      fs.mkdirSync(bdir, { recursive: true });
      fs.copyFileSync(fp, path.join(bdir, `${filename}.${_ts()}.json`));
      const prefix = `${filename}.`;
      const olds = fs.readdirSync(bdir).filter(f => f.startsWith(prefix) && f.endsWith('.json')).sort();
      for (const f of olds.slice(0, Math.max(0, olds.length - _BACKUP_KEEP))) {
        try { fs.unlinkSync(path.join(bdir, f)); } catch { /* ok */ }
      }
    } catch (e) { console.error('[storage] backup mislukt voor', filename, e.message); }
  }
  const tmp = fp + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, fp);
}

// File handling (images, PDFs, audio)
// Serveer-map: extensie op schijf → Content-Type. Bevat óók de "rauwe" extensies waarmee
// oudere audio-uploads per ongeluk zijn opgeslagen (x-m4a, x-wav) door de split-fallback in
// saveFile — zo krijgen bestaande bestanden alsnog een geldige audio-MIME i.p.v. octet-stream,
// wat de browser nodig heeft om ze af te spelen.
const EXT_TO_MIME = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml', pdf: 'application/pdf',
  mp3: 'audio/mpeg', ogg: 'audio/ogg', oga: 'audio/ogg',
  wav: 'audio/wav', 'x-wav': 'audio/wav', wave: 'audio/wav',
  m4a: 'audio/mp4', 'x-m4a': 'audio/mp4', aac: 'audio/aac',
  flac: 'audio/flac', 'x-flac': 'audio/flac',
  mp4: 'video/mp4', webm: 'video/webm',
};
const MIME_TO_EXT = {
  'application/pdf': 'pdf',
  'audio/mpeg': 'mp3', 'audio/mp3': 'mp3',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav',
  'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a',
  'audio/aac': 'aac', 'audio/flac': 'flac', 'audio/x-flac': 'flac',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'audio/webm': 'webm',
};

function saveFile(id, buffer, mimetype) {
  deleteFile(id);
  const ext = MIME_TO_EXT[mimetype] || (mimetype.split('/')[1] || 'bin');
  const filename = `${id}.${ext}`;
  fs.writeFileSync(path.join(_curFilesDir(), filename), buffer);
  return filename;
}

function getFile(id) {
  try {
    const files = fs.readdirSync(_curFilesDir());
    const match = files.find(f => f.startsWith(id + '.'));
    if (!match) return null;
    const ext = match.split('.').pop();
    return { path: path.join(_curFilesDir(), match), filename: match, mimetype: EXT_TO_MIME[ext] || 'application/octet-stream' };
  } catch { return null; }
}

// Bestaat er een bestand voor dit id? Alleen de vraag, niet het bestand — de
// kaartjes willen vóór het renderen weten of er een afbeelding is, anders
// reserveren ze ruimte voor een plaatje dat er nooit komt. De mappenlijst wordt
// per map gecachet op mtime, zodat honderd kaartjes niet honderd readdirs zijn.
const _bestandenCache = new Map();   // dir → { mtimeMs, exts:Map<id, ext> }
function _bestandenIndex() {
  const dir = _curFilesDir();
  const mtimeMs = fs.statSync(dir).mtimeMs;
  let c = _bestandenCache.get(dir);
  if (!c || c.mtimeMs !== mtimeMs) {
    const exts = new Map();
    for (const f of fs.readdirSync(dir)) {
      const punt = f.lastIndexOf('.');
      exts.set(punt > 0 ? f.slice(0, punt) : f, punt > 0 ? f.slice(punt + 1).toLowerCase() : '');
    }
    c = { mtimeMs, exts };
    _bestandenCache.set(dir, c);
  }
  return c.exts;
}
function bestandBestaat(id) {
  if (!id) return false;
  try { return _bestandenIndex().has(String(id)); } catch { return false; }
}

// Niet élk bestand onder een kaartje-id is een afbeelding: bij een document
// hangt er vaak een pdf-scan of een geluidsfragment onder datzelfde id. Wie wil
// weten of er een *plaatje* is, moet dat apart vragen — anders reserveert een
// kaartje ruimte voor beeld dat nooit komt, en probeert een onthulling een pdf
// als <img> te laden (gebroken icoon).
const _BEELD_EXT = new Set(['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'svg']);
function bestandIsBeeld(id) {
  if (!id) return false;
  try { return _BEELD_EXT.has(_bestandenIndex().get(String(id)) || ''); } catch { return false; }
}

function deleteFile(id) {
  const file = getFile(id);
  if (file) try { fs.unlinkSync(file.path); } catch {}
  deleteThumb(id);
}

// Verwijder de gecachte WebP-thumbnail van een bestand (data/campaigns/<id>/thumbs/).
// Ook de vervaagde variant (`.waas.webp`) die een vaag kaartje of document
// krijgt — anders blijft de waas van een vervangen afbeelding hangen.
function deleteThumb(id) {
  // .w1200 is de brede variant (aktebanners); die hoort net zo goed weg te
  // vallen als het beeld eronder vervangen wordt.
  for (const naam of [`${id}.webp`, `${id}.w1200.webp`, `${id}.waas.webp`]) {
    try { fs.unlinkSync(path.join(_curDataDir(), 'thumbs', naam)); } catch {}
  }
  // Een plattegrond met de mist erin (`_mistBestand`): na een nieuwe plaat zou de oude blijven staan.
  try { const map = path.join(_curDataDir(), 'thumbs'); for (const f of fs.readdirSync(map)) if (f.startsWith(`${id}.mist-`)) fs.unlinkSync(path.join(map, f)); } catch {}
}

// DATA_DIR / FILES_DIR getters: respect async-local-storage context so code that
// reads `storage.DATA_DIR` (e.g. thumbnail paths) automatically uses the right dir.
module.exports = {
  huidigeCampagne,
  MUNT_STANDAARD,
  init, readJSON, writeJSON, saveFile, getFile, bestandBestaat, bestandIsBeeld, deleteFile, deleteThumb, campagneBestaat,
  getActiveCampaignId, setCampaign, loadActiveCampaign, listCampaigns, createCampaign, archiveerCampagne,
  runInCampaign, initSandbox, CAMPAIGNS_DIR,
  get DATA_DIR()  { return _curDataDir(); },
  get FILES_DIR() { return _curFilesDir(); },
};
