// Fetch wrapper for all API calls
const BASE = '/api';

// ── Welke campagne kijken we? ───────────────────────────────────────────────
// Elke campagne heeft haar eigen pad (/grisburgh). Bij het inloggen moet de
// server weten wiens wachtwoord hij controleert, anders zou het wachtwoord van
// de ene DM toegang geven tot de campagne van de andere.
export const campagneUitUrl = () => location.pathname.split('/').filter(Boolean)[0] || '';
let _campagne = campagneUitUrl();
export function huidigeCampagne() { return _campagne; }
export function zetCampagne(naam) { if (naam) _campagne = naam; }

// Elk verzoek noemt zijn campagne. De server kiest sessie → ?campagne= →
// standaard, dus voor wie ingelogd is verandert dit niets; voor wie nog niet
// ingelogd is, is dit het enige dat verklapt dat hij op /prewett staat. Zonder
// deze regel kreeg de landing van Prewett de titel, ondertitel en portretten
// van Grisburgh: het pad staat in de adresbalk, niet in het API-verzoek.
export function metCampagne(pad) {
  if (!_campagne || pad.includes('campagne=')) return pad;
  return pad + (pad.includes('?') ? '&' : '?') + 'campagne=' + encodeURIComponent(_campagne);
}

// Handelt de DM namens een speler (zie `window._alsSpeler`), dan gaat dat als
// querystring mee. Alleen de schrijfroutes van de diensten doen er iets mee;
// de rest van de app merkt er niets van. Bewust in de URL en niet in de body:
// dan hoeft geen enkele bestaande aanroep zijn payload aan te passen.
function metAlsSpeler(pad) {
  const wie = (typeof window !== 'undefined') ? window._alsSpeler : null;
  if (!wie || pad.includes('alsSpeler=')) return pad;
  return pad + (pad.includes('?') ? '&' : '?') + 'alsSpeler=' + encodeURIComponent(wie);
}

// Wat er in een foutmelding komt als de server zelf niets zei. Dat waren de
// Engelse woorden van de browser of van de proxy ervoor: "Failed to fetch" bij
// wegvallende wifi, "Bad Gateway" tijdens een herstart, "Payload Too Large" bij
// een te groot bestand — en elke `alert('Fout: ' + e.message)` gaf dat door.
const _FOUT_BIJ_STATUS = {
  401: 'Je bent niet (meer) ingelogd. Ververs de pagina en log opnieuw in.',
  403: 'Dat mag hier niet met deze login.',
  404: 'Dat bestaat niet (meer).',
  413: 'Dat bestand is te groot.',
  429: 'Te veel pogingen achter elkaar. Wacht even en probeer het opnieuw.',
  502: 'De server start net opnieuw op. Probeer het over een paar seconden nog eens.',
  503: 'De server start net opnieuw op. Probeer het over een paar seconden nog eens.',
  504: 'De server reageert niet op tijd. Probeer het zo nog eens.',
};
const _GEEN_VERBINDING = 'Geen verbinding met de server. Kijk of je wifi het doet en probeer het zo nog eens.';

// **Een kijkstand schrijft nooit.** Het klassespel van een class is vanaf zijn
// kaartje in het Heldenboek te openen, ook als je die class niet speelt — dan
// draait hij op een verzonnen personage met het id `kijk`. Dat id wordt hier
// tegengehouden en niet in elk spel apart: er zijn er twaalf, met samen twintig
// plekken die iets versturen, en de dertiende die er morgen bij komt erft deze
// regel vanzelf. Zonder deze poort ging er een `POST /characters/kijk/…` de deur
// uit die met een 403 terugkwam — een foutmelding voor iets wat gewoon niet de
// bedoeling was.
export const KIJK_ID = 'kijk';
const _isKijk = (path) => /\/characters\/kijk(\/|$)/.test(path);

async function request(path, opts = {}) {
  if (_isKijk(path)) {
    // Schrijven zegt het hardop; lezen gebeurt stil. Een spel vraagt bij het
    // opengaan soms nog iets op over jóuw personage (zijn Rage-stand, zijn
    // spreuken), en dat personage bestaat hier niet. Een leeg antwoord is dan
    // het eerlijke antwoord — een 403 zou een foutmelding opleveren voor iets
    // wat gewoon niet van toepassing is, en in het foutenlogboek belanden.
    if ((opts.method || 'GET').toUpperCase() !== 'GET') {
      window._showToast?.('Dit is een kijkstand — hier wordt niets bewaard.');
      return null;
    }
    return {};
  }
  let res;
  try {
    res = await fetch(BASE + metAlsSpeler(metCampagne(path)), {
      headers: { 'Content-Type': 'application/json', ...opts.headers },
      ...opts,
    });
  } catch {
    const fout = new Error(_GEEN_VERBINDING);
    fout.status = 0;
    throw fout;
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: _FOUT_BIJ_STATUS[res.status] || `Er ging iets mis op de server (${res.status}).` }));
    // Meer dan de tekst alleen: routes sturen soms bruikbare cijfers mee (wat
    // een aankoop kost, hoeveel er tekort is). Die gingen hier verloren.
    const fout = new Error(err.error || res.statusText);
    fout.status = res.status;
    fout.data = err;
    throw fout;
  }
  return res.json().catch(() => {
    // Gebeurt vooral net na een uitrol: een browser met een oude app vraagt om
    // iets wat de server niet meer (of nog niet) kent, en krijgt een pagina
    // terug in plaats van gegevens. Voor de ontwikkelaar staat het pad in de
    // console; de gebruiker heeft daar niets aan.
    console.warn(`Geen JSON van ${path}`);
    throw new Error('De app en de server lopen niet gelijk. Ververs de pagina.');
  });
}

export const api = {
  // Auth
  login:             (password)     => request('/auth/login',          { method: 'POST', body: JSON.stringify({ campagne: _campagne, password }) }),
  // Publiek: welke campagne hoort bij dit pad (of bij mijn sessie)?
  campagneInfo:      ()             => request(`/campagne?pad=${encodeURIComponent(location.pathname)}`),
  // Eén wachtwoordveld: het antwoord vertelt of je DM bent of welke party het is.
  toegang:           (wachtwoord)   => request('/auth/toegang',        { method: 'POST', body: JSON.stringify({ campagne: _campagne, wachtwoord }) }),
  sandboxLogin:      (password)     => request('/auth/sandbox-login',  { method: 'POST', body: JSON.stringify({ password: password || '' }) }),
  tabletLogin:       (password)     => request('/auth/tablet-login',   { method: 'POST', body: JSON.stringify({ campagne: _campagne, password }) }),
  logout:            ()             => request('/auth/logout',         { method: 'POST' }),
  role:              ()             => request('/auth/role'),
  listPlayerChars:   ()             => request('/auth/players'),
  playerLogin:       (characterId, password) => request('/auth/player-login', { method: 'POST', body: JSON.stringify({ campagne: _campagne, characterId, password: password || '' }) }),
  playerLogout:      ()             => request('/auth/player-logout',  { method: 'POST' }),

  // Entities
  listEntities: (type) => request(`/entities/${type}`),
  getEntity: (type, id) => request(`/entities/${type}/${id}`),
  createEntity: (type, data) => request(`/entities/${type}`, { method: 'POST', body: JSON.stringify(data) }),
  updateEntity: (type, id, data) => request(`/entities/${type}/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  zetHoortBij: (type, id, rijen)   => request(`/entities/${type}/${id}/hoortbij`, { method: 'PUT', body: JSON.stringify({ rijen }) }),
  getKoppelingen: (type, id)       => request(`/entities/${type}/${id}/koppelingen`),
  zetKoppelingen: (type, id, body) => request(`/entities/${type}/${id}/koppelingen`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteEntity: (type, id) => request(`/entities/${type}/${id}`, { method: 'DELETE' }),
  toggleVisibility: (type, id, target) => request(`/entities/${type}/${id}/visibility`, { method: 'PUT', body: JSON.stringify(target ? { target } : {}) }),
  shopRevealItem:   (type, id)          => request(`/entities/${type}/${id}/shop-reveal`, { method: 'POST' }),
  toggleFlavour: (type, id, index = 0) => request(`/entities/${type}/${id}/flavour`, { method: 'PUT', body: JSON.stringify({ index }) }),
  // `gid` is het id van de geheimregel; index blijft meegaan als terugval.
  toggleSecret: (type, id, index = 0, gid = '') => request(`/entities/${type}/${id}/secret`, { method: 'PUT', body: JSON.stringify({ index, gid }) }),
  // Welke gedaante (tier) van dit kaartje kent deze party? 'basis' = het
  // statblok op het kaartje zelf.
  setTier: (type, id, tierId, gid = '') => request(`/entities/${type}/${id}/tier`, { method: 'PUT', body: JSON.stringify({ tierId, gid }) }),
  toggleDeceased: (type, id) => request(`/entities/${type}/${id}/deceased`, { method: 'PUT' }),

  // Groepen
  listGroups:        ()             => request('/groups'),
  createGroup:       (name)         => request('/groups',                 { method: 'POST',   body: JSON.stringify({ name }) }),
  switchGroup:       (groupId)      => request('/groups/active',          { method: 'PUT',    body: JSON.stringify({ groupId }) }),
  updateGroup:       (id, name)     => request(`/groups/${id}`,           { method: 'PUT',    body: JSON.stringify({ name }) }),
  groepStatus:       (id)           => request(`/groups/${id}/status`),
  setGroupPassword:  (id, password) => request(`/groups/${id}/password`,  { method: 'PUT',    body: JSON.stringify({ password }) }),
  // DM-wachtwoord van de eigen campagne (gehasht opgeslagen).
  dmWachtwoordStatus: ()            => request('/dm-wachtwoord'),
  dmWachtwoordZet:   (wachtwoord)   => request('/dm-wachtwoord',          { method: 'PUT',    body: JSON.stringify({ wachtwoord }) }),
  // Aanwezigheid voor deze sessie: we sturen wie er NIET is (zie server).
  setAanwezigheid:   (id, afwezig)  => request(`/groups/${id}/aanwezigheid`, { method: 'PUT',  body: JSON.stringify({ afwezig }) }),
  deleteGroup:       (id)           => request(`/groups/${id}`,           { method: 'DELETE' }),

  // DM Notes
  getNote:   (id)       => request(`/dm/notes/${id}`),
  saveNote:  (id, note) => request(`/dm/notes/${id}`, { method: 'PUT', body: JSON.stringify({ note }) }),

  // Spelersaantekeningen
  getPlayerNotes:  (entityId)       => request(`/player-notes/${entityId}`),
  savePlayerNote:  (entityId, note) => request(`/player-notes/${entityId}`, { method: 'PUT', body: JSON.stringify({ note }) }),

  // Archief
  listArchief: () => request('/archief'),

  // Files
  // Let op `metCampagne`: deze ging als kale fetch de deur uit, zonder te zeggen
  // in welke campagne hij hoort. De server viel dan terug op de sessie, terwijl
  // élke andere aanroep de campagne uit de adresbalk meestuurt. Wie in campagne
  // B werkte met een sessie van A uploadde zo naar A — de upload gaf keurig 200
  // en pas de vólgende stap zei dat het bestand niet bestond.
  uploadFile: async (id, file, naam) => {
    const form = new FormData();
    form.append('file', file);
    if (naam) form.append('naam', naam);
    const res = await fetch(BASE + metCampagne(`/files/${id}`), { method: 'POST', body: form });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `Upload mislukt (${res.status})`);
    }
    return res.json();
  },

  // Mediabibliotheek (DM-only)
  listMedia:   ()           => request('/media'),
  renameMedia: (id, naam)   => request(`/media/${id}`, { method: 'PATCH', body: JSON.stringify({ naam }) }),
  deleteMedia: async (id, force = false) => {
    const res = await fetch(`${BASE}/media/${id}${force ? '?force=1' : ''}`, { method: 'DELETE' });
    const body = await res.json().catch(() => ({}));
    if (res.status === 409) { const e = new Error('in-gebruik'); e.gebruik = body.gebruik || []; e.inUse = true; throw e; }
    if (!res.ok) throw new Error(body.error || 'Verwijderen mislukt');
    return body;
  },
  // Akte-importer (Obsidian → regie-script)
  importAktePreview: (payload) => request('/import/akte/preview', { method: 'POST', body: JSON.stringify(payload) }),
  importAkteApply: async (formData) => {
    const r = await fetch(`${BASE}/import/akte/apply`, { method: 'POST', body: formData, credentials: 'include' });
    if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || 'Import mislukt'); }
    return r.json();
  },
  fileUrl:  (id) => metCampagne(`${BASE}/files/${id}`),
  markt:          ()           => request('/markt'),
  zetMarktGebieden: (gebieden) => request('/meta/markt', { method: 'PUT', body: JSON.stringify({ gebieden }) }),
  thumbUrl: (id) => metCampagne(`${BASE}/thumb/${id}`),
  // Voor een beeld dat over de volle breedte van het scherm ligt (de aktebanner
  // in het logboek). Zie de whitelist in GET /thumb/:id.
  thumbUrlBreed: (id) => metCampagne(`${BASE}/thumb/${id}?w=1200`),
  // Portret-/afbeelding-URL voor een record (entiteit óf document): gebruikt het
  // losse imageId als dat gezet is (mediabibliotheek-hergebruik) — entiteiten
  // dragen het in data.imageId, documenten top-level imageId — anders het
  // record-id zelf (oude bestanden staan op /files/{id}). Fallback = backward-compat.
  entityImgId:   (e) => (e?.data?.imageId || e?.imageId || e?.id),
  fileForEntity: (e) => `${BASE}/files/${e?.data?.imageId || e?.imageId || e?.id}`,
  thumbForEntity:(e) => `${BASE}/thumb/${e?.data?.imageId || e?.imageId || e?.id}`,
  deleteFile: (id) => request(`/files/${id}`, { method: 'DELETE' }),
  // Kopie onder een vaste naam (bv. <entityId>_video): het bronbestand blijft in
  // de bibliotheek staan, de kopie is de afgeleide die de app opzoekt.
  copyFile:   (id, bronId) => request(`/files/${id}/copy-from/${bronId}`, { method: 'POST' }),

  // Sessie Log
  createSessieLog: (data) => request('/sessieLog', { method: 'POST', body: JSON.stringify(data) }),
  updateSessieLog: (id, data) => request(`/sessieLog/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSessieLog: (id) => request(`/sessieLog/${id}`, { method: 'DELETE' }),
  resetChapterImages: (key) => request(`/sessieLog/chapter/${encodeURIComponent(key)}/reset-images`, { method: 'PUT' }),

  // Klasse-progressie (skill trees)
  progression:        ()          => request('/progression'),
  saveProgression:    (data)      => request('/progression', { method: 'PUT', body: JSON.stringify(data) }),
  resetProgression:   ()          => request('/progression', { method: 'DELETE' }),
  // Help-teksten (DM-aanpasbaar)
  getHelpContent:  ()          => request('/help-content'),
  saveHelpContent: (key, data) => request(`/help-content/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteHelpContent:(key)      => request(`/help-content/${encodeURIComponent(key)}`, { method: 'DELETE' }),

  // Meta
  meta: () => request('/meta'),
  saveHoofdstuk:  (key, data)   => request(`/meta/hoofdstuk/${key}`, { method: 'PUT', body: JSON.stringify(data) }),
  saveAkteScript: (key, script) => request(`/meta/akte/${encodeURIComponent(key)}/script`, { method: 'PUT', body: JSON.stringify({ script }) }),
  getSounds:      ()            => request('/sounds'),
  revealSound:    (data)        => request('/sounds/reveal', { method: 'POST', body: JSON.stringify(data) }),
  saveAppMeta: (data) => request('/meta/app', { method: 'PUT', body: JSON.stringify(data) }),
  // Alleen de náám van een dienst zetten. Elk dienstpaneel heeft zijn eigen
  // wrapper met zijn eigen velden; de opstartwizard loopt ze alle acht langs en
  // wil er precies één ding in kwijt. De routes voegen per veld samen, dus dit
  // kan niets anders overschrijven. De whitelist staat hier zodat een typefout
  // geen PUT naar een pad doet dat we niet bedoelden.
  // Wat de DM van zijn eigen campagne niet gebruikt. Alleen uitzetten; wat er
  // vrijgegeven is bepaalt de beheerder.
  saveModulesUit: (uit, aan = []) => request('/meta/modules-uit', { method: 'PUT', body: JSON.stringify({ uit, aan }) }),
  oefenmateriaal:     ()  => request('/wizard/oefenen', { method: 'POST' }),
  oefenmateriaalWeg:  ()  => request('/wizard/oefenen', { method: 'DELETE' }),
  spreukbeeldenStand: ()  => request('/bron/spreukbeelden'),
  spreukbeeldenHalen: ()  => request('/bron/spreukbeelden', { method: 'POST' }),
  heldenboekbeeldenStand: () => request('/bron/heldenboekbeelden'),
  heldenboekbeeldenHalen: () => request('/bron/heldenboekbeelden', { method: 'POST' }),
  heldenboekTekstenStand: () => request('/bron/heldenboekteksten'),
  heldenboekTekstenHalen: () => request('/bron/heldenboekteksten', { method: 'POST' }),
  saveHeldenboek: (data) => request('/meta/heldenboek', { method: 'PUT', body: JSON.stringify(data) }),
  // De plaat op een deur van een voorpagina; sleutel is '<pagina>:<deur>'.
  saveDeurbeeld: (sleutel, fileId) =>
    request('/meta/deurbeelden', { method: 'PUT', body: JSON.stringify({ sleutel, fileId }) }),
  // Een plaat of eigen tekst bij een naslagkaartje dat niet uit de progressie
  // komt (een conditie, een beest, een metgezel, een maneuver). Alleen wat je
  // meestuurt verandert; een leeg veld haalt hem weg.
  // Een familiar die deze wereld zelf verzon. In de campagne, niet in de
  // broncode — zelfde afspraak als bij een eigen spreuk.
  saveNaslagkaart: (soort, naam, velden) =>
    request('/meta/naslagkaart', { method: 'PUT', body: JSON.stringify({ soort, naam, ...velden }) }),
  // Welke classes en subclasses spelers te zien krijgen. We bewaren wat er
  // **uit** staat, zodat nieuw materiaal vanzelf zichtbaar is.
  heldenboekVerborgen: (data) => request('/meta/heldenboek/verborgen', { method: 'PUT', body: JSON.stringify(data) }),
  // Een lege class, subclass, species of background — zonder dat je er eerst
  // een feature voor hoeft te verzinnen.
  nieuweHouder: (data) => request('/progression/houder', { method: 'POST', body: JSON.stringify(data) }),
  saveDienstNaam: (dienst, naam) => {
    const mag = ['herberg', 'tweespalt', 'gock', 'markt', 'tempel', 'ursula', 'magizoo', 'woekeraar'];
    if (!mag.includes(dienst)) return Promise.reject(new Error('Onbekende dienst: ' + dienst));
    return request(`/meta/${dienst}`, { method: 'PUT', body: JSON.stringify({ naam }) });
  },
  verhuisInfo: (charId) => request(`/characters/${charId}/verhuis-info`),
  setSpreukTekst: (index, desc) => request(`/bron/spreuk/${encodeURIComponent(index)}`, { method: 'PUT', body: JSON.stringify({ desc }) }),
  saveHerberg: (data) => request('/meta/herberg', { method: 'PUT', body: JSON.stringify(data) }),
  saveRust:    (data) => request('/meta/rust',    { method: 'PUT', body: JSON.stringify(data) }),

  // Kaart
  listMaps:     ()         => request('/map/maps'),
  createMap:    (data)     => request('/map/maps',      { method: 'POST',   body: JSON.stringify(data) }),
  updateMap:    (id, data) => request(`/map/maps/${id}`,{ method: 'PUT',    body: JSON.stringify(data) }),
  deleteMap:    (id)       => request(`/map/maps/${id}`,{ method: 'DELETE' }),
  // Zonder kaart-id beslist de server welke kaart hij bedoelt (de eerste van de
  // campagne). Hier stond `|| 'grisburgh'`, en dat is de naam van één kaart in
  // één campagne — elders wees dat naar iets dat niet bestaat.
  mapPins: (mapId) => request(`/map/pins${mapId ? `?mapId=${encodeURIComponent(mapId)}` : ''}`),
  availableLocations: (mapId) => request(`/map/pins/available-locations${mapId ? `?mapId=${encodeURIComponent(mapId)}` : ''}`),
  createMapPin: (data) => request('/map/pins', { method: 'POST', body: JSON.stringify(data) }),
  updateMapPin: (id, data) => request(`/map/pins/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMapPin: (id) => request(`/map/pins/${id}`, { method: 'DELETE' }),
  approveMapPin: (id) => request(`/map/pins/${id}/approve`, { method: 'PUT' }),

  // Dungeon maps
  listDungeons:         ()          => request('/dungeons'),
  createDungeon:        (data)      => request('/dungeons',                 { method: 'POST',   body: JSON.stringify(data) }),
  updateDungeon:        (id, data)  => request(`/dungeons/${id}`,           { method: 'PUT',    body: JSON.stringify(data) }),
  deleteDungeon:        (id)        => request(`/dungeons/${id}`,           { method: 'DELETE' }),
  saveDungeonRooms:     (id, rooms, connections=[]) => request(`/dungeons/${id}/rooms`, { method: 'PUT', body: JSON.stringify({ rooms, connections }) }),
  revealDungeonRoom:    (id, data)  => request(`/dungeons/${id}/reveal`,    { method: 'POST',   body: JSON.stringify(data) }),
  hideDungeonRoom:      (id, data)  => request(`/dungeons/${id}/reveal`,    { method: 'DELETE', body: JSON.stringify(data) }),
  setDungeonPartyAccess:(id, list, completed=[]) => request(`/dungeons/${id}/party-access`, { method: 'PUT', body: JSON.stringify({ partyAccess: list, partyCompleted: completed }) }),
  grantDungeonAccess:   (id, groupId) => request(`/dungeons/${id}/grant-access`, { method: 'POST', body: JSON.stringify({ groupId }) }),

  // Tunnel

  // Tafels
  listTables:    ()         => request('/tables'),
  itemTafel:     (itemId)   => request(`/items/${itemId}/tafel`),
  createTable:   (data)     => request('/tables',        { method: 'POST',   body: JSON.stringify(data) }),
  updateTable:   (id, data) => request(`/tables/${id}`,  { method: 'PUT',    body: JSON.stringify(data) }),
  deleteTable:   (id)       => request(`/tables/${id}`,  { method: 'DELETE' }),

  // Monsters
  listMonsters:   ()         => request('/monsters'),
  createMonster:  (data)     => request('/monsters',        { method: 'POST',   body: JSON.stringify(data) }),
  updateMonster:  (id, data) => request(`/monsters/${id}`,  { method: 'PUT',    body: JSON.stringify(data) }),
  deleteMonster:  (id)       => request(`/monsters/${id}`,  { method: 'DELETE' }),

  // Encounters (voorbereide gevechten)
  listEncounters:    ()         => request('/encounters'),
  createEncounter:   (data)     => request('/encounters',        { method: 'POST',   body: JSON.stringify(data) }),
  updateEncounter:   (id, data) => request(`/encounters/${id}`,  { method: 'PUT',    body: JSON.stringify(data) }),
  deleteEncounter:   (id)       => request(`/encounters/${id}`,  { method: 'DELETE' }),
  startEncounter:    (id)       => request(`/encounters/${id}/start`, { method: 'POST' }),
  uploadEncounterBackdrop: async (encId, file) => {
    const fileId = 'enc-backdrop-' + encId;
    const fd = new FormData();
    fd.append('file', file);
    const r = await fetch(`/api/files/${fileId}`, { method: 'POST', body: fd, credentials: 'include' });
    if (!r.ok) throw new Error('Upload mislukt');
    return fileId;
  },

  // SRD Monster Import

  // Quests
  listQuests:   (groepId)    => request(`/quests${groepId ? `?groepId=${encodeURIComponent(groepId)}` : ''}`),
  createQuest:  (data)       => request('/quests',       { method: 'POST',   body: JSON.stringify(data) }),
  updateQuest:  (id, data)   => request(`/quests/${id}`, { method: 'PUT',    body: JSON.stringify(data) }),
  deleteQuest:  (id)         => request(`/quests/${id}`, { method: 'DELETE' }),

  // Groepen
  listGroups:   ()           => request('/groups'),

  // Akte-zichtbaarheid per party
  setChapterVisibility: (groepId, chapterId, visible) =>
    request(`/chapter-visibility/${encodeURIComponent(groepId)}/${encodeURIComponent(chapterId)}`,
      { method: 'PUT', body: JSON.stringify({ visible }) }),

  // Winkel uitverkocht
  saveAantekeningen: (type, id, tekst) => request(`/entities/${type}/${id}/aantekeningen`, { method: 'PUT', body: JSON.stringify({ tekst }) }),
  getShopUitverkocht:    (shopId)           => request(`/shops/${shopId}/uitverkocht`),
  toggleShopUitverkocht: (shopId, itemNaam) => request(`/shops/${shopId}/uitverkocht`, { method: 'PUT', body: JSON.stringify({ itemNaam }) }),
  getShopBeschikbaar: (shopId)         => request(`/shops/${shopId}/beschikbaar`),
  koopShopItem:       (shopId, data)   => request(`/shops/${shopId}/koop`, { method: 'POST', body: JSON.stringify(data) }),
  getShopVerkoopbaar: (shopId)         => request(`/shops/${shopId}/verkoopbaar`),
  verkoopShopItem:    (shopId, data)   => request(`/shops/${shopId}/verkoop`, { method: 'POST', body: JSON.stringify(data) }),
  getShopLog:         (shopId)         => request(`/shops/${shopId}/log`),
  // DM rekent aan tafel af: verkopen met een zelf getypt bedrag, en inkopen
  // uit de boedel van de party.
  dmVerkoop:          (shopId, data)   => request(`/shops/${shopId}/dm-verkoop`, { method: 'POST', body: JSON.stringify(data) }),
  getPartyBoedel:     (shopId)         => request(`/shops/${shopId}/party-boedel`),
  dmInkoop:           (shopId, data)   => request(`/shops/${shopId}/dm-inkoop`, { method: 'POST', body: JSON.stringify(data) }),

  // Voorwerpen claimen & ruilen
  getItemOwnership:    ()              => request('/items/ownership'),
  requestItem:         (id, body)      => request(`/items/${id}/request`,              { method: 'POST',   body: JSON.stringify(body) }),
  // Direct aan een medespeler geven (geen goedkeuring van de DM nodig).
  geefItem:            (id, targetId)  => request(`/items/${id}/geef`,                 { method: 'POST',   body: JSON.stringify({ targetId }) }),
  approveItemRequest:  (reqId)         => request(`/items/request/${reqId}/approve`,   { method: 'POST' }),
  rejectItemRequest:   (reqId)         => request(`/items/request/${reqId}/reject`,    { method: 'POST' }),
  removeItemOwner:     (id, groupId)   => request(`/items/${id}/owner${groupId ? `?groupId=${encodeURIComponent(groupId)}` : ''}`, { method: 'DELETE' }),
  // groupId meesturen: eigendom staat per party, en de DM kijkt lang niet altijd
  // naar de party waar deze speler in zit.
  removeStackOwner:    (id, charId, groupId) => request(`/items/${id}/owner?characterId=${encodeURIComponent(charId)}${groupId ? `&groupId=${encodeURIComponent(groupId)}` : ''}`, { method: 'DELETE' }),
  patchItemOwnerQty:   (id, charId, delta, groupId) => request(`/items/${id}/owner/${charId}`, { method: 'PATCH', body: JSON.stringify({ delta, groupId: groupId || undefined }) }),
  // Wie heeft dit voorwerp, over alle party's heen (DM-only).
  getItemBezit:        (id)            => request(`/items/${id}/bezit`),
  patchItemCharges:    (itemId, charId, charges)    => request(`/items/${itemId}/owner/${charId}/charges`,    { method: 'PATCH', body: JSON.stringify({ charges }) }),
  patchItemMaxCharges: (itemId, charId, maxCharges) => request(`/items/${itemId}/owner/${charId}/maxCharges`, { method: 'PATCH', body: JSON.stringify({ maxCharges }) }),
  longRest:            (charId) => request(`/characters/${charId}/long-rest`, { method: 'POST' }),
  partyLongRest:       (data)   => request('/party/long-rest',  { method: 'POST', body: JSON.stringify(data || {}) }),
  partyShortRest:      (data)   => request('/party/short-rest', { method: 'POST', body: JSON.stringify(data || {}) }),
  spendHitDie:         (charId, die) => request(`/characters/${charId}/spend-hit-die`, { method: 'POST', body: JSON.stringify({ die }) }),
  getHitDice:          (charId) => request(`/characters/${charId}/hit-dice`),
  setTradeAllowed:     (allowed)       => request('/items/trade-allowed',              { method: 'PUT',    body: JSON.stringify({ allowed }) }),

  // Speler HP
  getPlayerHp:     (characterId)        => request(`/player-hp/${characterId}`),
  setPlayerHp:     (characterId, data)  => request(`/player-hp/${characterId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  combatPlayerHp:  (combatantId, hp)    => request(`/combat/player-hp/${combatantId}`, { method: 'PATCH', body: JSON.stringify({ hp }) }),

  // Speler losse voorwerpen
  getPlayerItems:   (characterId)          => request(`/player-items/${characterId}`),
  addPlayerItem:    (characterId, data)    => request(`/player-items/${characterId}`,          { method: 'POST',   body: JSON.stringify(data) }),
  removePlayerItem: (characterId, itemId)  => request(`/player-items/${characterId}/${itemId}`, { method: 'DELETE' }),

  // Speler valuta
  getPlayerCurrency:   (characterId)       => request(`/player-currency/${characterId}`),
  patchPlayerCurrency: (characterId, data) => request(`/player-currency/${characterId}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Gedeelde beurs
  getPartyCurrency:    ()       => request('/party-currency'),
  partyCurrencyAlle:   ()       => request('/party-currency/alle'),
  patchPartyCurrency:  (data)   => request('/party-currency', { method: 'PATCH', body: JSON.stringify(data) }),
  // Zonder groep gaat het over de actieve party — zoals voorheen.
  togglePartyCurrency: (groep)  => request('/party-currency/toggle', { method: 'PUT', body: JSON.stringify({ groep: groep || '' }) }),
  partyLidStand:       (gid, charId) => request(`/groups/${gid}/lid/${charId}/stand`),

  // Speler spreukenslots
  getPlayerSpellSlots: (characterId)       => request(`/player-spellslots/${characterId}`),
  setPlayerSpellSlots: (characterId, data) => request(`/player-spellslots/${characterId}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Speler profiel
  getPlayerProfile:   (characterId)       => request(`/player-profile/${characterId}`),
  patchPlayerProfile: (characterId, data) => request(`/player-profile/${characterId}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Party-leden
  getPartyMembers: () => request('/party'),

  // Medestanders
  getCompanions:       ()                   => request('/companions'),
  getGevallenen:       ()                   => request('/party/gevallenen'),
  getChecklist:        ()                   => request('/checklist'),
  getFouten:           ()                   => request('/fouten'),
  getUitnodigingen:    ()                   => request('/uitnodigingen'),
  maakUitnodiging:     (data)               => request('/uitnodigingen', { method: 'POST', body: JSON.stringify(data) }),
  trekUitnodigingIn:   (id)                 => request(`/uitnodigingen/${id}`, { method: 'DELETE' }),
  // Weghalen is archiveren; de naam moet woordelijk mee als bevestiging.
  verwijderCampagne:   (id, bevestig)       => request(`/campaigns/${encodeURIComponent(id)}`,
                                                { method: 'DELETE', body: JSON.stringify({ bevestig }) }),
  wisselUitnodigingIn: (data)               => request('/uitnodiging/inwisselen', { method: 'POST', body: JSON.stringify(data) }),
  wisFout:             (id)                 => request(`/fouten/${id}`, { method: 'DELETE' }),
  getCompanionStatus:  (npcId)              => request(`/companions/status/${npcId}`),
  linkCompanion:       (npcId, groupId)     => request(`/companions/${npcId}/${groupId}`, { method: 'POST' }),
  setPetBaasje:        (petId, perGroep)    => request(`/companions/${petId}/baasje`, { method: 'PUT', body: JSON.stringify({ perGroep }) }),
  getPetBaasje:        (petId)               => request(`/companions/${petId}/baasje`),
  unlinkCompanion:     (npcId, groupId)     => request(`/companions/${npcId}/${groupId}`, { method: 'DELETE' }),

  // Inspiratie
  // Alles wat er op de personages van deze party zit, in één vorm.
  getBadges:              ()             => request('/badges'),
  badgeWeg:     (charId, soort, id = '') => request(`/badges/${charId}/${soort}${id ? `?id=${encodeURIComponent(id)}` : ''}`, { method: 'DELETE' }),
  getAllInspiration:      ()             => request('/player-inspiration'),
  getInspiration:        (charId)       => request(`/player-inspiration/${charId}`),
  giveInspiration:       (charId)       => request(`/player-inspiration/${charId}`, { method: 'PUT' }),
  removeInspiration:     (charId)       => request(`/player-inspiration/${charId}`, { method: 'DELETE' }),

  // Trackers (klasse-/rasvaardig­heden)
  getPlayerTrackers:    (charId)            => request(`/player-trackers/${charId}`),
  addPlayerTracker:     (charId, data)      => request(`/player-trackers/${charId}`, { method: 'POST', body: JSON.stringify(data) }),
  patchPlayerTracker:   (charId, tid, data) => request(`/player-trackers/${charId}/${tid}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deletePlayerTracker:  (charId, tid)       => request(`/player-trackers/${charId}/${tid}`, { method: 'DELETE' }),

  // Vastgezette spreuken
  getPlayerSpells:    (charId)             => request(`/player-spells/${charId}`),
  spreukWie:          (index)              => request(`/spells/${encodeURIComponent(index)}/wie`),
  eigenSpreuken:      ()                   => request('/spreuken/eigen'),
  eigenSpreukNieuw:   (data)               => request('/spreuken/eigen', { method: 'POST', body: JSON.stringify(data) }),
  eigenSpreukOpslaan: (index, data)        => request(`/spreuken/eigen/${encodeURIComponent(index)}`, { method: 'PUT', body: JSON.stringify(data) }),
  eigenSpreukWeg:     (index)              => request(`/spreuken/eigen/${encodeURIComponent(index)}`, { method: 'DELETE' }),
  addPlayerSpell:     (charId, data)       => request(`/player-spells/${charId}`, { method: 'POST', body: JSON.stringify(data) }),
  removePlayerSpell:  (charId, spellIdx)   => request(`/player-spells/${charId}/${spellIdx}`, { method: 'DELETE' }),
  getSpellRequests:    ()       => request('/spell-requests'),
  gebruikItem: (itemId, characterId) => request(`/items/${itemId}/gebruik`, { method: 'POST', body: JSON.stringify({ characterId }) }),
  spotifyStatus:    ()            => request('/spotify/status'),
  spotifyMeta:      (data)        => request('/meta/spotify', { method: 'PUT', body: JSON.stringify(data) }),
  spotifyKoppel:    (data)        => request('/spotify/koppel', { method: 'POST', body: JSON.stringify(data) }),
  spotifyOntkoppel: ()            => request('/spotify/ontkoppel', { method: 'POST' }),
  spotifyApparaten: ()            => request('/spotify/apparaten'),
  spotifyZoek:      (q)           => request(`/spotify/zoek?q=${encodeURIComponent(q)}`),
  spotifySpeel:     (data)        => request('/spotify/speel', { method: 'POST', body: JSON.stringify(data) }),
  spotifyPauze:     ()            => request('/spotify/pauze', { method: 'POST' }),
  spotifyToken:     ()            => request('/spotify/token'),
  spotifyTafelApparaat: (deviceId) => request('/spotify/tafel-apparaat', { method: 'POST', body: JSON.stringify({ deviceId }) }),
  approveSpellRequest: (reqId)  => request(`/spells/request/${reqId}/approve`, { method: 'POST' }),
  rejectSpellRequest:  (reqId, reden) => request(`/spells/request/${reqId}/reject`,  { method: 'POST', body: JSON.stringify({ reden: reden || '' }) }),
  updatePlayerSpell:  (charId, spellIdx, data) => request(`/player-spells/${charId}/${spellIdx}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Vastgezette kenmerken
  ontdekkingen:       ()                   => request('/ontdekkingen'),
  bestiarium:         ()                   => request('/bestiarium'),
  setBestiarium:      (monsterId, niveau, groep) => request(`/bestiarium/${monsterId}`, { method: 'PUT', body: JSON.stringify({ niveau, groep }) }),
  getPlayerTraits:    (charId)             => request(`/player-traits/${charId}`),
  // Wie houdt deze feature bij? (DM) Zelfde vraag als itemBezit en spellWie.
  featureWie:         (naam)               => request(`/features/wie?naam=${encodeURIComponent(naam)}`),
  addPlayerTrait:     (charId, data)       => request(`/player-traits/${charId}`, { method: 'POST', body: JSON.stringify(data) }),
  patchPlayerTrait:   (charId, traitId, data) => request(`/player-traits/${charId}/${traitId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deletePlayerTrait:  (charId, traitId)    => request(`/player-traits/${charId}/${traitId}`, { method: 'DELETE' }),

  // Undo: herstel verwijderde entiteit
  restoreEntity: (id) => request(`/entities/restore/${id}`, { method: 'POST' }),

  // DM geeft voorwerp aan speler
  assignItemOwner: (itemId, data) => request(`/items/${itemId}/owner`, { method: 'PUT', body: JSON.stringify(data) }),
  getGroups: () => request('/groups'),

  // Campagnes
  getCampaigns:      ()          => request('/campaigns'),
  createCampaign:    (id, meta, dmPassword) => request('/campaigns', { method: 'POST', body: JSON.stringify({ id, meta, dmPassword }) }),
  switchCampaign:    (id)        => request('/campaigns/active', { method: 'PUT',  body: JSON.stringify({ id }) }),
  setCampaignDmPw:   (id, wachtwoord) => request(`/campaigns/${id}/dm-wachtwoord`, { method: 'PUT', body: JSON.stringify({ wachtwoord }) }),
  setCampaignModules:(id, modules) => request(`/campaigns/${id}/modules`, { method: 'PUT', body: JSON.stringify({ modules }) }),
  getCampaignMeta:   ()          => request('/campaigns/meta'),

  // Gevecht
  // Het tafelscherm krijgt de versie die de party mag zien (`?tafel=1`).
  getCombat:        ()        => request(window._isDisplayMode ? '/combat?tafel=1' : '/combat'),
  startCombat:      ()        => request('/combat/start',              { method: 'POST' }),
  endCombat:        ()        => request('/combat',                    { method: 'DELETE' }),
  // Gevechtsregie: de vraag na de laatste klap, het antwoord, en de Lair Action.
  hwywtdtVraag:     (doelId, characterId) => request('/combat/hwywtdt', { method: 'POST', body: JSON.stringify({ doelId, characterId }) }),
  hwywtdtAntwoord:  (data)    => request('/combat/hwywtdt/antwoord',   { method: 'POST', body: JSON.stringify(data || {}) }),
  hwywtdtVoorstelWeg: ()      => request('/combat/hwywtdt/voorstel',   { method: 'DELETE' }),
  lairKies:         (data)    => request('/combat/lair',               { method: 'POST', body: JSON.stringify(data || {}) }),
  // Omgevingseffecten (lib/omgeving.js): de catalogus, een los effect starten, en afhandelen.
  omgevingPresets:  ()        => request('/omgeving/presets'),
  omgevingEffect:   ()        => request('/omgeving/effect'),
  omgevingStart:    (data)    => request('/omgeving/effect',           { method: 'POST', body: JSON.stringify(data || {}) }),
  omgevingUitslag:  (data)    => request('/omgeving/effect/uitslag',   { method: 'POST', body: JSON.stringify(data || {}) }),
  // Sluit het rust-cinematic bij iedereen (DM-actie; de tablet kan zichzelf niet sluiten).
  closeRest:        ()        => request('/party/rest/close',          { method: 'POST', body: '{}' }),
  updateCombat:     (data)    => request('/combat',                    { method: 'PUT',    body: JSON.stringify(data) }),
  addCombatant:     (data)    => request('/combat/combatant',          { method: 'POST',   body: JSON.stringify(data) }),
  voegMetgezellen:  ()        => request('/combat/voeg-metgezellen',   { method: 'POST' }),
  updateCombatant:  (id, d)   => request(`/combat/combatant/${id}`,    { method: 'PUT',    body: JSON.stringify(d) }),
  removeCombatant:  (id)      => request(`/combat/combatant/${id}`,    { method: 'DELETE' }),
  setCombatWinner:  (winner)  => request('/combat/winner',             { method: 'PUT',    body: JSON.stringify({ winner }) }),
  lootStart:        (encounterId) => request('/combat/loot/start',      { method: 'POST',   body: JSON.stringify({ encounterId }) }),
  getLoot:          ()        => request('/combat/loot'),
  lootUpdate:       (data)    => request('/combat/loot',                { method: 'PUT',    body: JSON.stringify(data) }),
  lootReveal:       ()        => request('/combat/loot/reveal',         { method: 'POST' }),
  lootClaim:        (itemId)  => request('/combat/loot/claim',          { method: 'POST',   body: JSON.stringify({ itemId }) }),
  lootVerdeeld:     ()        => request('/combat/loot/verdeeld',       { method: 'POST' }),
  lootCancel:       ()        => request('/combat/loot',                { method: 'DELETE' }),
  // Loot-events: de bibliotheek van vondsten die een lootfase kan vullen.
  // Per akte: wat is er níét bereikbaar (diensten + winkels).
  // Verhaaltekst per akte + de namen die eruit volgen.
  saveAkteTekst:  (key, tekst) => request(`/meta/akte/${encodeURIComponent(key)}/tekst`, { method: 'PUT', body: JSON.stringify({ tekst }) }),
  akteNamen:      (key)        => request(`/meta/akte/${encodeURIComponent(key)}/namen`),
  // Tekst + script van één akte. Staat niet meer in GET /meta: dat ging naar
  // élke ingelogde speler, inclusief geheimen (docs/voorstel-akteregie.md).
  akteRegie:      (key)        => request(`/meta/akte/${encodeURIComponent(key)}/regie`),
  saveAkteDocumenten: (key, documenten) => request(`/meta/akte/${encodeURIComponent(key)}/documenten`, { method: 'PUT', body: JSON.stringify({ documenten }) }),
  saveAkteMonsters:   (key, monsters)   => request(`/meta/akte/${encodeURIComponent(key)}/monsters`,   { method: 'PUT', body: JSON.stringify({ monsters }) }),
  saveAkteBereikbaarheid: (key, data) => request(`/meta/akte/${encodeURIComponent(key)}/bereikbaarheid`, { method: 'PUT', body: JSON.stringify(data) }),
  lootEvents:       ()        => request('/loot/events'),

  // Een personage in wording. De eerste twee mogen zonder sessie: wie het
  // partywachtwoord typt mag er een beginnen, dat is de drempel.
  conceptStart:     (wachtwoord, naam) => request('/personage-concept', { method: 'POST', body: JSON.stringify({ wachtwoord, naam }) }),
  // De DM kiest een party in plaats van een wachtwoord te typen: hij ziet ze
  // allemaal, dus een drempel is daar geen drempel maar een omweg.
  conceptStartDm:   (groep, naam) => request('/personage-concept', { method: 'POST', body: JSON.stringify({ groep, naam }) }),
  conceptMijn:      ()        => request('/personage-concept'),
  conceptBewaar:    (id, data) => request(`/personage-concept/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  conceptIndienen:  (id)      => request(`/personage-concept/${id}/indienen`, { method: 'POST' }),
  conceptTrinket:   (id)      => request(`/personage-concept/${id}/trinket`, { method: 'POST' }),
  conceptenOpen:    ()        => request('/personage-concepten'),
  conceptWeg:       (id) => request(`/personage-concept/${id}`, { method: 'DELETE' }),
  progBoeken:       ()   => request('/progression/boeken'),
  conceptBesluit:   (id, besluit, reden) => request(`/personage-concept/${id}/${besluit}`, { method: 'POST', body: JSON.stringify({ reden: reden || '' }) }),
  savePersonageMaken: (data)  => request('/meta/personage-maken', { method: 'PUT', body: JSON.stringify(data) }),
  lootEventCreate:  (data)    => request('/loot/events',                { method: 'POST',   body: JSON.stringify(data) }),
  lootEventUpdate:  (id, d)   => request(`/loot/events/${id}`,          { method: 'PUT',    body: JSON.stringify(d) }),
  lootEventDelete:  (id)      => request(`/loot/events/${id}`,          { method: 'DELETE' }),
  lootEventKopie:   (id, d={})=> request(`/loot/events/${id}/kopie`,    { method: 'POST',   body: JSON.stringify(d) }),
  lootVerdeling:    (ids)     => request('/loot/verdeling',             { method: 'POST',   body: JSON.stringify({ eventIds: ids }) }),

  // Berichten
  getBerichten:        ()                   => request('/berichten'),
  sendBericht:         (data)               => request('/berichten',                         { method: 'POST',  body: JSON.stringify(data) }),
  markBerichtGelezen:  (characterId, msgId) => request(`/berichten/${characterId}/${msgId}/gelezen`, { method: 'PUT' }),
  deleteBericht:       (characterId, msgId) => request(`/berichten/${characterId}/${msgId}`,         { method: 'DELETE' }),
  getSjablonen:        ()                   => request('/berichten/sjablonen'),
  saveSjablonen:       (sjablonen)          => request('/berichten/sjablonen',                { method: 'PUT',   body: JSON.stringify({ sjablonen }) }),

  // Brieven (DM → speler/party, rijker format dan berichten)
  sendPost:   (data)               => request('/post',                              { method: 'POST',   body: JSON.stringify(data) }),
  deletePost: (characterId, postId) => request(`/post/${characterId}/${postId}`,   { method: 'DELETE' }),

  // Madame Ursula
  getUrsula:           ()             => request('/ursula'),
  ursulaVoorspel:      ()             => request('/ursula/voorspel', { method: 'POST' }),
  saveUrsulaConfig:    (data)         => request('/meta/ursula',     { method: 'PUT',  body: JSON.stringify(data) }),
  ursulaAktes:         ()             => request('/ursula/aktes'),
  saveUrsulaVoorspelling: (key, data) => request(`/ursula/voorspelling/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify(data) }),
  ursulaReset:         (akteKey)      => request('/ursula/reset',    { method: 'POST', body: JSON.stringify({ akteKey }) }),
  setActiveAkte:       (key, num, title, groupId) => request('/akte/actief',  { method: 'POST', body: JSON.stringify({ key, num, title, groupId }) }),
  // Regie-voortgang: welke script-stappen van deze akte zijn al gedaan (per groep).
  getAkteVoortgang:    (key, groupId) => request(`/akte/${encodeURIComponent(key)}/voortgang${groupId ? `?groupId=${encodeURIComponent(groupId)}` : ''}`),
  saveAkteVoortgang:   (key, stappen, groupId) => request(`/akte/${encodeURIComponent(key)}/voortgang`, { method: 'PUT', body: JSON.stringify({ stappen, groupId }) }),
  // Akte pauzeren (legt het moment vast) en hervatten (past per personage toe).
  pauzeerAkte:         (key, groupId) => request(`/akte/${encodeURIComponent(key)}/pauze`,  { method: 'POST', body: JSON.stringify({ groupId }) }),
  hervatAkte:          (key, toepassen, groupId) => request(`/akte/${encodeURIComponent(key)}/hervat`, { method: 'POST', body: JSON.stringify({ toepassen, groupId }) }),
  // Onthul één sessieLog-afbeelding voor één groep (i.p.v. de oude globale vlag).
  // Sfeer van het tafelscherm (bewaard bij de akte) en eenmalige effecten.
  setAkteSfeer:        (key, sfeer) => request(`/akte/${encodeURIComponent(key)}/sfeer`, { method: 'PUT', body: JSON.stringify({ sfeer }) }),
  displayEffect:       (effect) => request('/display/effect', { method: 'POST', body: JSON.stringify({ effect }) }),
  displayFxLijst:      ()       => request('/display/fx'),
  // Wat voorafging: welke verslagen de actieve party kan terugzien, en afspelen.
  terugblikLijst:      (groep)  => request(`/display/terugblik${groep ? `?groep=${encodeURIComponent(groep)}` : ''}`),
  terugblik:           (body)   => request('/display/terugblik', { method: 'POST', body: JSON.stringify(body || {}) }),
  // Aflossen: zonder bedrag is het alles.
  tsAflossen:          (bedrag)  => request('/tweespalt/aflossen', { method: 'POST', body: JSON.stringify(bedrag ? { bedrag } : {}) }),
  onthulAfbeelding:    (sessieId, fileId, caption, groupId) =>
    request(`/sessieLog/${encodeURIComponent(sessieId)}/onthul`, { method: 'POST', body: JSON.stringify({ fileId, caption, groupId }) }),
  // Onthullen terugdraaien — voor de ongedaan-maken-knop in de akte.
  verbergAfbeelding: (sessieId, fileId, groupId) =>
    request(`/sessieLog/${encodeURIComponent(sessieId)}/verberg`, { method: 'POST', body: JSON.stringify({ fileId, groupId }) }),
  setGockGeheim:     (type, id, tekst) => request(`/entities/${type}/${id}/gock-geheim`,   { method: 'PUT',  body: JSON.stringify({ tekst }) }),

  // De Gock
  getGock:         ()              => request('/gock'),
  gockOpdracht:    (data)          => request('/gock/opdracht',   { method: 'POST', body: JSON.stringify(data) }),
  gockGerucht:     (data)          => request('/gock/gerucht',    { method: 'POST', body: JSON.stringify(data) }),
  gockGeruchten:   ()              => request('/gock/geruchten'),
  gockGeruchtBesluit: (id, data)   => request(`/gock/gerucht/${id}/besluit`, { method: 'POST', body: JSON.stringify(data) }),
  gockOpgehaald:   ()              => request('/gock/opgehaald', { method: 'PUT' }),
  saveGockConfig:  (data)          => request('/meta/gock',      { method: 'PUT',  body: JSON.stringify(data) }),
  getMagizoo:        ()            => request('/magizoo'),
  magizooOnderzoek:  (data)        => request('/magizoo/onderzoek', { method: 'POST', body: JSON.stringify(data) }),
  adopteerPet:       (petId, naam) => request('/magizoo/adopteer', { method: 'POST', body: JSON.stringify({ petId, naam }) }),
  getPetStatblock:   (petId)       => request(`/companions/pet/${petId}/statblock`),
  saveMagizooConfig: (data)        => request('/meta/magizoo',    { method: 'PUT',  body: JSON.stringify(data) }),

// De Tempel
  getTempel:        ()              => request('/tempel'),
  tempelZegen:      (data)          => request('/tempel/zegen',  { method: 'POST', body: JSON.stringify(data) }),
  tempelVerbruik:   ()              => request('/tempel/verbruik', { method: 'POST' }),
  tempelEed:        (data)          => request('/tempel/eed',    { method: 'POST', body: JSON.stringify(data) }),
  tempelBoete:      ()              => request('/tempel/boete',  { method: 'POST' }),
  tempelEden:       ()              => request('/tempel/eden'),
  tempelEedVerbreek:(characterId)   => request('/tempel/eed/verbreek', { method: 'POST', body: JSON.stringify({ characterId }) }),
  tempelEedHef:     (characterId)   => request('/tempel/eed/hef',      { method: 'POST', body: JSON.stringify({ characterId }) }),
  saveTempelConfig: (data)          => request('/meta/tempel',   { method: 'PUT',  body: JSON.stringify(data) }),

  // Facties & Aanzien (organisaties met rangspoor)
  getFacties:         ()              => request('/facties'),
  factieSetRang:      (id, rang)      => request(`/facties/${id}/rang`,   { method: 'POST', body: JSON.stringify({ rang }) }),
  factieReveal:       (id)            => request(`/facties/${id}/reveal`,  { method: 'POST' }),
  factieUitnodiging:  (id)            => request(`/facties/${id}/uitnodiging`, { method: 'POST' }),
  factieRenown:       (id, delta)     => request(`/facties/${id}/renown`,  { method: 'POST', body: JSON.stringify({ delta }) }),
  // Hulp inroepen bij een factie — een gunst tot de volgende lange rust.
  factieHulp:         (id)            => request(`/facties/${id}/hulp`, { method: 'POST' }),
  factieHulpWeg:      (id)            => request(`/facties/${id}/hulp`, { method: 'DELETE' }),
  saveFactiesConfig:  (facties)       => request('/meta/facties',          { method: 'PUT',  body: JSON.stringify({ facties }) }),
  // Missies
  getMissies:           ()            => request('/missies'),
  createMissie:         (data)        => request('/missies',                 { method: 'POST',   body: JSON.stringify(data) }),
  updateMissie:         (id, data)    => request(`/missies/${id}`,           { method: 'PUT',    body: JSON.stringify(data) }),
  missieAccepteer:      (id)          => request(`/quests/${id}/accepteer`,  { method: 'POST' }),
  missieGoedkeuren:     (id)          => request(`/missies/${id}/goedkeuren`,{ method: 'POST' }),
  missieVoltooien:      (id)          => request(`/missies/${id}/voltooien`, { method: 'POST' }),
  missieFalen:          (id)          => request(`/missies/${id}/falen`,     { method: 'POST' }),

  // Locatie (Grisburgh verlaten)
  setLocatie:              (data)     => request('/locatie',          { method: 'PUT', body: JSON.stringify(data) }),
  toggleLocatieEntiteit:   (entityId) => request('/locatie/entiteit', { method: 'PUT', body: JSON.stringify({ entityId }) }),

  // Tweespalt / Gokkantoor
  saveTweespaltConfig:   (data)          => request('/meta/tweespalt',                        { method: 'PUT',    body: JSON.stringify(data) }),
  getDienstenToegang: ()                   => request('/diensten/toegang'),
  setDienstToegang:   (groepId, dienst, staat) => request('/diensten/toegang', { method: 'PUT', body: JSON.stringify({ groepId, dienst, staat }) }),
  dienstUitnodiging:  (dienst)        => request(`/diensten/${dienst}/uitnodiging`, { method: 'POST' }),
  getDienstUitnodiging:  (dienst)       => request(`/diensten/${dienst}/uitnodiging-tekst`),
  saveDienstUitnodiging: (dienst, data) => request(`/diensten/${dienst}/uitnodiging-tekst`, { method: 'PUT', body: JSON.stringify(data) }),
  getTweespalt:          ()              => request('/tweespalt'),
  createTweespaltEvent:  (data)          => request('/tweespalt/events',                    { method: 'POST',   body: JSON.stringify(data) }),
  updateTweespaltEvent:  (id, data)      => request(`/tweespalt/events/${id}`,              { method: 'PUT',    body: JSON.stringify(data) }),
  deleteTweespaltEvent:  (id)            => request(`/tweespalt/events/${id}`,              { method: 'DELETE' }),
  weddenTweespalt:       (id, data)      => request(`/tweespalt/events/${id}/wedden`,       { method: 'POST',   body: JSON.stringify(data) }),
  uitslagTweespalt:      (id, data)      => request(`/tweespalt/events/${id}/uitslag`,      { method: 'POST',   body: JSON.stringify(data || {}) }),
  leenTweespalt:         (bedrag)        => request('/tweespalt/leen',                      { method: 'POST',   body: JSON.stringify({ bedrag }) }),
  getTweespaltLog:       ()              => request('/tweespalt/log'),
  // Relations
  getRelations:          ()          => request('/relations'),
  addRelationEdge:       (data)      => request('/relations/edges',       { method: 'POST',   body: JSON.stringify(data) }),
  updateRelationEdge:    (id, data)  => request(`/relations/edges/${id}`, { method: 'PUT',    body: JSON.stringify(data) }),
  deleteRelationEdge:    (id)        => request(`/relations/edges/${id}`, { method: 'DELETE' }),
  saveRelationPositions: (positions) => request('/relations/positions',   { method: 'PUT',    body: JSON.stringify({ positions }) }),

  // Generieke helper-methoden
  get:    (path)        => request(path),
  post:   (path, body)  => request(path, { method: 'POST',   body: JSON.stringify(body) }),
  put:    (path, body)  => request(path, { method: 'PUT',    body: JSON.stringify(body) }),
  delete: (path)        => request(path, { method: 'DELETE' }),

  // Get all entity names grouped by type (for link autocomplete)
  async allNames() {
    const types = ['personages', 'locaties', 'organisaties', 'voorwerpen', 'documenten'];
    const result = {};
    await Promise.all(types.map(async t => {
      try {
        const list = await request(`/entities/${t}`);
        result[t] = list.map(e => e.name);
      } catch { result[t] = []; }
    }));
    return result;
  },
};
