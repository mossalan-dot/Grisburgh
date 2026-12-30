// Sprite-namen, geen emoji: een onthulling is gerenderde HTML, en daar horen
// de iconen van de app in (zie de afspraak in CLAUDE.md).
const ENTITY_ICONS = { personages: 'user', locaties: 'castle', organisaties: 'landmark', voorwerpen: 'sword', documenten: 'scroll-text' };

export function initSocket() {
  const socket = io();
  window._socket = socket;  // Exposed so players can emit sound:emote events

  // ── Na inloggen opnieuw verbinden ──────────────────────────────────────────
  // Een socket kiest zijn campagne-kamer bij het **verbinden**, uit de sessie
  // van dat moment (`server.js`: `socket.request.session?.campaignId || 'main'`).
  // Een bezoeker die nog niet is ingelogd heeft die niet, dus belandt hij in
  // `main` — en daar blijft hij, want de landingspagina logt in zónder de
  // pagina te herladen. Gevolg: wie net inlogt hoort de hele avond niets meer
  // van de server (onthullingen, gevecht, gedeelde beurs) tot hij ververst.
  // Eén nieuwe handshake leest de verse sessie en zet hem in de goede kamer.
  window._socketHerverbind = () => {
    try { socket.disconnect(); socket.connect(); } catch { /* dan blijft het zoals het was */ }
  };

  const ENTITY_SECTIONS = ['personages', 'locaties', 'organisaties', 'voorwerpen', 'documenten'];

  // #30: debounce volledige sectie-renders per sectie. Snel opeenvolgende
  // socket-events (combat-ticks, item-acties die meerdere emits geven) leiden
  // anders tot meerdere volledige refreshSection-calls — merkbaar op tablets.
  const _refreshTimers = new Map();
  function _refreshSectionDebounced(section, delay = 100) {
    if (!section) return;
    if (_refreshTimers.has(section)) clearTimeout(_refreshTimers.get(section));
    _refreshTimers.set(section, setTimeout(() => {
      _refreshTimers.delete(section);
      window.app?.refreshSection?.(section);
    }, delay));
  }

  // Helper: herlaad de actieve entiteitsectie via window.app (zelfde module-instantie als app.js,
  // zodat searchQueries/subtypeFilters behouden blijven)
  function _refreshEntitySection(section) {
    if (ENTITY_SECTIONS.includes(section)) {
      _refreshSectionDebounced(section);
    }
  }

// Staat het kaartje open terwijl de DM er iets aan verandert (een geheim
// onthullen, een roddel vertellen, zichtbaarheid), dan hoort het venster mee te
// gaan. Anders zag een speler zijn eigen scherm niet veranderen en moest hij
// het kaartje sluiten en opnieuw openen.
function _ververOpenKaartje(id) {
  if (!id || window._currentDetailId !== id) return;
  if (!document.getElementById('modal-overlay')?.classList.contains('active')) return;
  // Blijf op het tabblad waar de kijker stond; opnieuw openen valt anders terug
  // op Info, en dat is midden in een sessie irritant.
  const actief = document.querySelector('.detail-tab--active')?.dataset.dtab || null;
  window._openDetail?.(window._currentDetailTab, id, false, actief);
}

  socket.on('entity:updated', ({ id } = {}) => {
    window._planEntityIndexHerbouw?.();   // naam kan gewijzigd zijn
    _ververOpenKaartje(id);
    // Een dier-kaartje kan het statblok van een familiar zijn (zie *Statblok
    // van* in de editor van een metgezel); dan hoort dat kaartje in Naslag
    // mee te veranderen.
    window.vaardigheden?.herlaad?.();
    const section = window.app.state.activeSection;
    if (ENTITY_SECTIONS.includes(section)) {
      _refreshEntitySection(section);
    } else if (section === 'dashboard') {
      import('./render-dashboard.js?v=28').then(m => m.renderDashboard());
    } else if (section === 'mijn-karakter') {
      _refreshSectionDebounced('mijn-karakter'); // #5: ontdekkings-teller bijwerken
    } else if (section === 'logboek') {
      // Het logboek stond hier niet bij, en dus bleef een akte op "deels
      // verborgen" staan nadat je er zelf een kaartje in onthuld had. Pas na
      // herladen klopte het. De ontdekkingsmeters hangen aan dezelfde stand,
      // dus die liepen even hard achter.
      import('./render-archief.js?v=177').then(m => m.renderLogboek());
    }
    window._updateDiscoveryChip?.(true); // #5: header-meter verversen
  });

  socket.on('entity:visibility', ({ id, type, name, visibility } = {}) => {
    // De naamindex draagt de zichtbaarheid mee; zonder herbouw blijft een
    // zojuist verborgen kaartje klikbaar in de tekst van een ander kaartje.
    window._planEntityIndexHerbouw?.();
    _ververOpenKaartje(id);
    const section = window.app.state.activeSection;
    if (ENTITY_SECTIONS.includes(section)) {
      _refreshEntitySection(section);
    } else if (section === 'dashboard') {
      import('./render-dashboard.js?v=28').then(m => m.renderDashboard());
    } else if (section === 'mijn-karakter') {
      _refreshSectionDebounced('mijn-karakter'); // #5: ontdekkings-teller bijwerken
    }
    window._updateDiscoveryChip?.(true); // #5: header-meter verversen
    // Kaartoverlay voor spelers bij onthulling. Een volledig onthuld document
    // krijgt zijn eigen, rijkere onthulling (`archief:dramaticReveal`) — twee
    // overlays over elkaar heen is er één te veel.
    const _docVol = type === 'documenten' && visibility === 'visible';
    if (!window.app.isDM() && visibility && visibility !== 'hidden' && name && !_docVol) {
      const icon  = window.icon?.(ENTITY_ICONS[type] || 'scroll-text') || '';
      const label = visibility === 'vague' ? 'ontdekt' : 'onthuld';
      if (window._isDisplayMode) {
        // iPad: alleen een toast, geen kaartje
        _showToast(`${icon} <strong>${name.replace(/</g,'&lt;')}</strong> — ${label}`);
      } else {
        _showEntityReveal({ id, type, name, icon, label });
      }
    }
  });

  socket.on('entity:secret', ({ id, type, name, secretReveal } = {}) => {
    const section = window.app.state.activeSection;
    if (ENTITY_SECTIONS.includes(section)) {
      _refreshEntitySection(section);
    }
    _ververOpenKaartje(id);
    // Melding voor spelers bij onthulling van een geheimenis
    if (!window.app?.isDM?.() && secretReveal && name) {
      _showToast(`${window.icon('lock-open')} Geheim van <strong>${name}</strong> onthuld`, () => {
        if (type && id) window._openDetail?.(type, id);
      });
    }
  });

  // De beurs is veranderd: de DM gaf of nam geld, een lening werd goedgekeurd,
  // iemand kocht iets uit de gedeelde beurs. De server riep dit al om, maar er
  // luisterde niemand — en dus bleef het bedrag bovenin een dienstscherm staan
  // op wat het was toen je binnenkwam.
  //
  // Alleen als het over jóú gaat, of over een gedeelde beurs (dan is er geen
  // characterId en raakt het iedereen).
  socket.on('player:currency-updated', ({ characterId } = {}) => {
    const ik = window._lastCharId || null;
    if (characterId && ik && characterId !== ik) return;
    // Wie als DM een aantal munten overtypt, wordt niet uit dat veld gegooid. Een bedrag dat je
    // wilt betalen overleeft een hertekening vanzelf (zie _halfGetypt in app.js).
    if (/^dash-cur-(fl|kn|cl)$/.test(document.activeElement?.id || '')) return;
    const nu = window.app?.state?.activeSection;
    if (nu && (window.DIENST_VOLGORDE || []).includes(nu)) _refreshSectionDebounced(nu, 150);
    _refreshSectionDebounced('mijn-karakter', 200);
  });

  socket.on('party-board:updated', () => {
    const section = window.app.state.activeSection;
    if (section === 'logboek' && window._logboekActiveTab === 'prikbord') {
      // Herlaad alleen de relatiemap, niet het hele logboek
      import('./render-relatiemap.js?v=59').then(m => {
        const el = document.getElementById('pb-relatiemap-container');
        if (el) m.renderRelatiemap(el);
      });
    }
  });

  // Documenten zijn kaartjes; hun eigen events zijn vervallen. Wat overblijft is
  // het logboek — daar landt de regel die bij een onthulling geschreven wordt.
  socket.on('archief:updated', () => {
    if (window.app.state.activeSection === 'logboek') {
      import('./render-archief.js?v=177').then(m => m.renderLogboek());
    }
  });

  socket.on('logboek:updated', () => {
    if (window.app.state.activeSection === 'logboek') {
      import('./render-archief.js?v=177').then(m => m.renderLogboek());
    }
  });

  socket.on('quests:updated', () => {
    const section = window.app?.state?.activeSection;
    if (section === 'logboek') {
      import('./render-archief.js?v=177').then(m => m.renderLogboek());
    }
    // Factie-interieur herlaadt ook (missies zijn quests met factieId)
    if (section === 'facties') _refreshSectionDebounced('facties');
    // DM: toon badge als er aangevraagde missies zijn
    window.dmPanel?.checkMissieAanvragen?.();
  });


  socket.on('facties:updated', () => {
    const section = window.app?.state?.activeSection;
    if (section === 'facties') _refreshSectionDebounced('facties');
    if (section === 'mijn-karakter') _refreshSectionDebounced('mijn-karakter');
    if (section === 'logboek' && window._logboekActiveTab === 'prikbord') {
      import('./render-archief.js?v=177').then(m => m.renderLogboek());
    }
    window._updateDienstenMenuFromSocket?.();
  });

  // Een rang gehaald. Wat eraan hing kan van alles zijn en meer dan één ding
  // tegelijk; de toast noemt het, zodat een speler niet zelf hoeft te ontdekken
  // dat er een winkel is opengegaan.
  socket.on('factie:rang', ({ groupId, factie, embleem, rang, voorwerpen, winkelsOpen, afspraken } = {}) => {
    if (window.app?.isDM?.()) return;
    const mijn = window._myGroupId;
    if (groupId && mijn && mijn !== groupId) return;
    const esc = window.app?.esc || (x => x);
    const delen = [];
    if (winkelsOpen?.length) delen.push(`${esc(winkelsOpen.join(', '))} ${winkelsOpen.length > 1 ? 'staan' : 'staat'} voor jullie open`);
    if (voorwerpen?.length)  delen.push(esc(voorwerpen.join(', ')));
    if (afspraken > 0)       delen.push(`${afspraken} nieuwe afspra${afspraken > 1 ? 'ken' : 'ak'}`);
    window._showToast?.(
      `${window.icon(embleem || 'landmark')} <strong>${esc(rang || 'Een nieuwe rang')}</strong> bij ${esc(factie || 'een factie')}`
      + (delen.length ? `<br><span class="toast-sub">${delen.join(' · ')}</span>` : ''),
      () => window.app?.switchSection?.('facties'),
    );
  });

  socket.on('missies:updated', () => {
    if (window.app?.state?.activeSection === 'facties') _refreshSectionDebounced('facties');
    window.dmPanel?.refreshMissieAanvragen?.();
  });

  socket.on('missie:aanvraag', (data) => {
    // DM: toon toast + badge
    if (window.app?.isDM?.()) {
      window.app?.showMissieAanvraagToast?.(data);
    }
  });

  socket.on('missie:geactiveerd', (data) => {
    if (!window.app?.isDM?.()) {
      window.app?._tsToast?.(`${window.icon?.('check-circle') || ''} Missie <strong>${data.titel}</strong> is goedgekeurd en actief.`);
      if (window.app?.state?.activeSection === 'facties') _refreshSectionDebounced('facties');
    }
  });

  socket.on('missie:voltooid', (data) => {
    window.soundManager?.groep?.('', 'voltooid');
    const msg = data.nieuweRang
      ? `${window.icon?.('sparkles') || ''} Missie voltooid! Nieuwe rang: <strong>${data.nieuweRang}</strong>`
      : `${window.icon?.('check') || ''} Missie <strong>${data.titel}</strong> voltooid. +${data.renownBeloning} renown.`;
    window.app?._tsToast?.(msg);
    if (window.app?.state?.activeSection === 'facties') _refreshSectionDebounced('facties');
  });

  socket.on('missie:gefaald', (data) => {
    window.soundManager?.groep?.('', 'mislukt');
    if (!window.app?.isDM?.()) {
      window.app?._tsToast?.(`${window.icon?.('skull') || ''} Missie <strong>${data.titel}</strong> is gefaald.`);
      if (window.app?.state?.activeSection === 'facties') _refreshSectionDebounced('facties');
    }
  });

  socket.on('chapter-visibility:updated', () => {
    if (window.app.state.activeSection === 'logboek') {
      import('./render-archief.js?v=177').then(m => m.renderLogboek());
    }
  });

  socket.on('archief:dramaticReveal', (doc) => {
    if (!window.app.isDM()) {
      // Toon dramatische onthulling alleen aan spelers van de juiste groep
      const myGroup = window._myGroupId;
      if (!doc.groupId || !myGroup || myGroup === doc.groupId) {
        _showDramaticReveal(doc);
      }
    }
  });

  // Een tik op de schouder: geen onthulling, alleen een verwijzing naar iets
  // wat de party al kent. Dus een toast en geen cinematic.
  socket.on('entity:herinnering', ({ id, type, name, thumb, groupId } = {}) => {
    if (window.app?.isDM?.()) return;
    const mijn = window._myGroupId;
    if (groupId && mijn && mijn !== groupId) return;
    const naam = window.app.esc(name || 'dit kaartje');
    window._showToast?.(
      `<span class="herinner-toast">`
      + (thumb ? `<img src="/api/thumb/${thumb}" alt="" class="herinner-toast-beeld">` : '')
      + `<span class="herinner-toast-tekst">`
      +   `<span class="herinner-toast-kop">Weet je nog?</span>`
      +   `<span class="herinner-toast-naam">${naam}</span>`
      + `</span></span>`,
      () => window._openDetail?.(type, id),
      12000);
  });

  socket.on('logboek:imageRevealed', ({ imageId, caption, samenvatting, groupId } = {}) => {
    // Onthullingen zijn per groep. Het tafelscherm toont altijd (dat staat bij
    // de groep die op dat moment speelt); een speler alleen als het zijn groep
    // betreft. Zonder groupId (oudere events) tonen we het aan iedereen.
    if (groupId && !window._isDisplayMode && window._myGroupId && window._myGroupId !== groupId) return;
    if (window.app.state.activeSection === 'logboek') {
      import('./render-archief.js?v=177').then(m => m.renderLogboek());
    }
    if (!window.app.isDM()) {
      if (window._isDisplayMode) {
        // iPad: afbeelding vol scherm tonen
        window._hoor?.('onthul');
        if (imageId) window._displayShowImage?.(`/api/files/${imageId}`, caption || samenvatting || '');
      } else {
        // Telefoon: alleen toast, geen lightbox
        const label = caption || samenvatting || 'Logboek';
        _showToast(`${window.icon('image')} <strong>${label}</strong> — nieuwe afbeelding onthuld`, () => {
          window.app.switchSection('logboek');
        });
      }
    }
  });

  // DM zet de tablet terug naar het sfeerscherm (leegt het gepresenteerde beeld)
  // Sfeer en eenmalige effecten voor het tafelscherm. Alleen daar uitvoeren:
  // op een telefoon of het DM-scherm bestaat het sfeerscherm niet.
  socket.on('display:sfeer', ({ sfeer } = {}) => {
    if (window._isDisplayMode) window._setDisplaySfeer?.(sfeer || 'haard');
  });
  socket.on('display:effect', (data = {}) => {
    // Het hele bericht doorgeven: de server vertelt soort, duur, kleur en
    // klank, zodat de client de catalogus niet hoeft te kennen.
    if (window._isDisplayMode) window._displayEffect?.(data);
  });

  socket.on('display:idle', () => {
    if (!window._isDisplayMode) return;
    window._terugblikSluit?.();
    window._displayIdle?.();
  });

  // Wat voorafging: de terugblik op het vorige verslag. Alleen het tafelscherm
  // (de server stuurt hem ook alleen naar die room); de DM kijkt zijn eigen
  // voorbeeld via het antwoord van de route.
  // Rage: wie raast is geen geheim, dus het gaat naar de hele campagne. Het
  // tafelscherm krijgt daarnaast zijn eigen bericht met naam en portret.
  socket.on('rage:updated', (data = {}) => { window._rageOntvang?.(data); });
  // Klassekrachten van de andere klassen: zelfde verdeling als bij Rage.
  socket.on('klasse:updated', (data = {}) => { window._krachtOntvang?.(data); });
  socket.on('bastion:updated', (data = {}) => { window._bastionOntvang?.(data); });
  socket.on('bastion:turn', (data = {}) => { window._bastionTurnKlaar?.(data); });
  socket.on('klasse:display', (data = {}) => {
    if (window._isDisplayMode) window._krachtDisplay?.(data);
  });
  socket.on('rage:display', (data = {}) => {
    if (window._isDisplayMode) window._rageDisplay?.(data);
  });

  // Gevechtsregie (gevecht-regie.js). Opening, Lair Action, death saves, de
  // genadeslag en de afloop gaan alleen naar het tafelscherm; de vraag "How do
  // you want to do this?" alleen naar de speler die de klap gaf.
  socket.on('gevecht:opening',          (d = {}) => { if (window._isDisplayMode) window._gevechtRegie?.opening(d); });
  socket.on('gevecht:lair',             (d = {}) => { if (window._isDisplayMode) window._gevechtRegie?.lair(d); });
  socket.on('gevecht:doodsstrijd',      (d = {}) => { if (window._isDisplayMode) window._gevechtRegie?.doodsstrijd(d); });
  socket.on('gevecht:hwywtdt:display',  (d = {}) => { if (window._isDisplayMode) window._gevechtRegie?.genade(d); });
  socket.on('gevecht:afloop',           (d = {}) => { if (window._isDisplayMode) window._gevechtRegie?.afloop(d); });
  socket.on('omgeving:aftellen',        (d = {}) => { if (window._isDisplayMode) window._gevechtRegie?.aftellen(d); });
  socket.on('omgeving:uitslag',         (d = {}) => { if (window._isDisplayMode) window._gevechtRegie?.uitslag(d); });
  // Alleen de DM krijgt dit (de server stuurt het naar DM-sessies): het effect
  // dat nog afgehandeld moet worden, of null als het klaar is.
  socket.on('omgeving:effect',          (e) => { if (!window._isDisplayMode) window._gevechtRegie?.effect(e); });
  socket.on('gevecht:hwywtdt',          (d = {}) => { window._gevechtRegie?.vraag(d); });
  socket.on('gevecht:hwywtdt:klaar',    (d = {}) => { window._gevechtRegie?.vraagKlaar(d); });

  socket.on('terugblik:display', (data = {}) => {
    if (window._isDisplayMode) window._terugblikCinematic?.(data);
  });

  // Voorleestekst uit een akte. Alleen het tafelscherm toont hem: de spelers
  // horen hem, ze hoeven hem niet op hun telefoon mee te lezen.
  socket.on('display:tekst', ({ tekst, kop } = {}) => {
    if (window._isDisplayMode) window._displayTekst?.(tekst, kop);
  });

  // Een voorval bij een Bastion Turn. Alleen het tafelscherm: de spelers horen
  // het van hun DM, net als een voorleestekst of een brief. Het leent dezelfde
  // perkamentweergave — het ís een stuk voorlezen.
  socket.on('bastion:voorval', ({ naam, tekst } = {}) => {
    if (window._isDisplayMode) window._displayTekst?.(tekst, naam || 'Het bastion');
  });

  socket.on('map:updated', () => {
    window._kaartCacheLeeg?.();   // de uitsnede op een kaartje leest hieruit
    window._kaartVerversen?.();   // weet zelf of de kaart fullscreen of in de galerij staat
  });

  // Dungeon: kamer onthuld → iPad toont kaart; spelers herladen als ze er al zijn
  socket.on('dungeon:revealed', (data) => {
    window._leven?.mistMelding(data);
    window.soundManager?.groep?.('', 'steen');
    if (window._isDisplayMode) {
      window._displayShowDungeon?.();
      return;
    }
    if (window.app.state.activeSection !== 'kaart') return;
    if (window.app.state.role === 'dm') return; // DM al bijgewerkt via _renderSvg()
    import('./render-dungeon.js?v=99').then(m => {
      const content = document.getElementById('kaart-mode-content');
      if (content) m.renderDungeon(content);
    });
  });
  // Dungeon meta bijgewerkt (nieuwe map, party-access) → iedereen herlaadt
  socket.on('dungeon:updated', () => {
    if (window.app.state.activeSection !== 'kaart') return;
    import('./render-dungeon.js?v=99').then(m => {
      const content = document.getElementById('kaart-mode-content');
      if (content) m.renderDungeon(content);
    });
  });

  socket.on('map:pinRevealed', () => {
    // Herlaad kaart als de speler daar is (toast wordt al getoond via entity:visibility)
    window._kaartVerversen?.();   // de enige ingang: anders staat er een tweede kaart in de pagina
  });

  // ── Kaartpinnen spelers ──
  socket.on('pin:pending', ({ id, locName, placedByName } = {}) => {
    if (!window.app?.isDM?.()) return;
    _showToast(
      `${window.icon?.('map-pin') || ''} <strong>${placedByName || 'Speler'}</strong> stelt ${locName ? `<em>${locName}</em>` : 'een locatie'} voor op de kaart`,
      () => { window.app.switchSection('kaart'); },
      8000
    );
    window._kaartVerversen?.();   // de enige ingang: anders staat er een tweede kaart in de pagina
  });

  socket.on('pin:approved', ({ locName } = {}) => {
    _showToast(
      `${window.icon?.('check') || ''} Je pin voor <strong>${locName || 'de locatie'}</strong> is goedgekeurd`,
      () => { window.app.switchSection('kaart'); },
      6000
    );
    window._kaartVerversen?.();   // de enige ingang: anders staat er een tweede kaart in de pagina
  });

  socket.on('pin:rejected', ({ locName } = {}) => {
    _showToast(
      `${window.icon?.('x') || ''} Je pin voor <strong>${locName || 'de locatie'}</strong> is niet goedgekeurd`,
      null,
      5000
    );
    window._kaartVerversen?.();   // de enige ingang: anders staat er een tweede kaart in de pagina
  });

  socket.on('meta:updated', () => {
    import('./api.js?v=334').then(({ api }) => api.meta().then(m => {
      const prev = window.app?.state?.meta;
      const buitenChanged = prev?.buitenGrisburgh !== m.buitenGrisburgh;
      if (window.app?.state) window.app.state.meta = m;
      window.app?.applyAppMeta(m);
      // Re-render active dienst tab when locatie-flag changes
      if (buitenChanged) {
        const sec = window.app?.state?.activeSection;
        if (['herberg','tweespalt','ursula','gock','tempel'].includes(sec)) {
          window.app?.navigateTo?.(sec);
        }
      }
    }));
  });

  socket.on('ursula:updated', () => {
    if (window.app?.state?.activeSection === 'ursula') window.app?.refreshSection?.('ursula');
  });

  socket.on('diensten:toegang:updated', () => {
    window.app?._loadDienstenToegang?.();
  });

  // Gevangen genomen of vrijgelaten: alleen de rij in het partytabblad. Het
  // kaartje zelf ververst al via entity:updated.
  socket.on('party:gevangenen', () => { window._partyGevangenen?.(); });

  // Een medestander erbij, eraf, of zijn loon veranderde: het partytabblad
  // tekent dat uit /companions. Werd al overal uitgestuurd, alleen luisterde
  // niemand ernaar.
  socket.on('companions:updated', () => {
    if (window.app?.state?.activeSection === 'mijn-karakter') _refreshSectionDebounced('mijn-karakter');
  });

  // Loon na een lange rust. De DM hoort wie er niet betaald werd; de party
  // zelf ook — zij hebben hem in dienst.
  socket.on('huurlingen:loon', ({ groep, regels = [] } = {}) => {
    const mijn = window.app?.isDM?.() || groep === window._myGroupId;
    if (!mijn || window._isDisplayMode) return;
    for (const r of regels.filter(x => !x.betaald)) {
      // De naam kan van een speler komen (een dier dat hij bij de Magizoöloog
      // een naam gaf), dus escapen: de toast is HTML.
      const naam = String(r.naam ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      _showToast(`${window.icon(r.wilWeg ? 'door-open' : 'coins')} <strong>${naam}</strong> ${r.wilWeg
        ? `wil vertrekken — al ${r.achterstand} dagen geen loon`
        : 'kreeg vannacht geen loon'}`, null, 7000);
    }
  });

  // Het mooiste moment van de avond — de module zelf weet wat ermee moet.
  socket.on('stemronde:open',    d => window.stemronde?.opSocket('open', d));
  socket.on('stemronde:stand',   d => window.stemronde?.opSocket('stand', d));
  socket.on('stemronde:dicht',   d => window.stemronde?.opSocket('dicht', d));
  socket.on('stemronde:uitslag', d => window.stemronde?.opSocket('uitslag', d));
  socket.on('stemronde:display', d => window.stemronde?.opSocket('display', d));

  socket.on('entity:deceased', ({ id, type, name } = {}) => {
    // Herlaad de huidige sectie zodat het kaartje meteen grijs wordt
    const section = window.app.state.activeSection;
    _refreshEntitySection(section);
    // Toast voor spelers
    if (!window.app.isDM() && name) {
      _showToast(`${window.icon('flame')} <strong>${name}</strong> is overleden`, () => {
        if (type && id) window._openDetail?.(type, id);
      }, 8000);
    }
  });

  // ── Groepswisseling ──
  socket.on('groups:updated', ({ groups, activeGroup } = {}) => {
    // Update groepswisselaar UI (DM) en actieve groep state (iedereen)
    window.renderGroupSwitcher?.(groups, activeGroup);
    // (de oude party-bar is vervangen door de header-dropdown; renderGroupSwitcher
    //  toont nu de spelers per groep — geen aparte party-bar-render meer nodig)
    // Herlaad huidige sectie zodat zichtbaarheidsstatus klopt na groepswisseling
    const activeSection = window.app.state.activeSection;
    _refreshEntitySection(activeSection);
    // Logboek/quests ook verversen (quest-statussen zijn per party)
    if (activeSection === 'logboek') {
      window.renderLogboek?.();
    }
    // De ontdekkingsmeter telt per party; zonder 'force' bleef de stand van de
    // vórige party staan (4/4 bij een party die nog niets ontdekt heeft).
    window._updateDiscoveryChip?.(true);
  });

  // ── Gevecht ──
  socket.on('combat:updated', (combat) => {
    if (window.dmPanel) window.dmPanel.onCombatUpdated(combat);
    window.soundManager?.onCombatUpdated(combat);
    window._gevechtRegie?.onCombat(combat);
    // #1: Concentration-save-waarschuwing voor de betrokken speler.
    // Recency-guard zodat een oude prompt niet popt bij herladen mid-combat.
    const cp = combat?.concentratiePrompt;
    if (cp && cp.ts > _lastConcTs && (Date.now() - cp.ts) < 15000 && !window.app?.isDM?.()) {
      const myId = window.app?.state?.characterId;
      const mine = (combat.combatants || []).find(c => c.entityId === myId);
      if (mine && mine.id === cp.combatantId) { _lastConcTs = cp.ts; _showConcentrationPrompt(cp); }
    }
    // Herlaad spelersdashboard als dat actief is (HP-balk bijwerken)
    if (window.app?.state?.activeSection === 'mijn-karakter') {
      window.app?.refreshSection('mijn-karakter');
    } else if (window._beurt?.isOpen()) window._bladLaden?.();
    window._beurt?.gevecht(combat);
    // iPad: zorg dat de overlay nooit geminimaliseerd is; bij einde gevecht terug naar idle
    if (window._isDisplayMode) {
      const overlay = document.getElementById('combat-overlay');
      if (overlay) {
        if (combat?.active) {
          overlay.classList.remove('minimized');
        } else {
          window._displayIdle?.();
        }
      }
    }
  });

  // ── Geluiden ──
  // Sound-config gewijzigd door de DM → herladen + huidige loop opnieuw toepassen
  socket.on('sounds:updated', () => {
    window.soundManager?.refreshConfig?.();
  });

  // Ligt er een tafelscherm? Dan klinkt wat voor de hele groep is alleen daar.
  socket.on('tafel:stand', ({ aan } = {}) => { window.soundManager?.tafel?.(aan); });

  socket.on('sound:emote', (data) => {
    window.soundManager?.playEmote(data);
  });

  // #3: bestiarium-kennis gewijzigd → her-render als de speler/DM daar is
  socket.on('bestiarium:updated', () => {
    window.bestiarium?.refresh?.();
    window._updateDiscoveryChip?.(true); // onthul-teller verversen
    // De deur Familiars in Naslag leest dezelfde statblokken; die hield de
    // oude versie vast, en dan lijkt bewerken niets op te leveren.
    window.vaardigheden?.herlaad?.();
  });

  // #2: ambiance-scène starten/stoppen bij iedereen
  socket.on('sound:ambiance', (data) => {
    window.soundManager?.setAmbiance(data);
    window.dmPanel?.syncAmbiance?.(); // DM: regie-balk-snelknop bijwerken
  });

  // Geluid bij een reveal (regie-balk): loop → ambiance, anders one-shot sting.
  socket.on('sound:reveal', (data) => {
    window.soundManager?.playReveal?.(data);
    if (data?.loop) window.dmPanel?.syncAmbiance?.();
  });

  socket.on('player:hp-updated', ({ characterId } = {}) => {
    window._vanavondVers?.();
    // Herlaad dashboard als dit de eigen speler is
    if (window.app?.state?.characterId === characterId &&
        (window.app?.state?.activeSection === 'mijn-karakter' || window._beurt?.isOpen())) {
      _refreshSectionDebounced('mijn-karakter');
    }
  });

  // ── Wat er op een personage zit is veranderd ──
  // Eén signaal voor alle vijf de badges; de balk laadt ze opnieuw en tekent
  // ze op de portretten die in beeld staan.
  socket.on('badges:updated', () => { window._badgesLaden?.(); window._vanavondVers?.(); });

  // ── De DM gunt een level ──
  // De server riep dit al om, maar er luisterde niemand: de speler zag de balk
  // pas als hij zijn scherm ververste. Nu meteen, met een melding die het
  // venster opent — aan tafel zegt de DM "jullie gaan omhoog", en dan wil je
  // niet eerst gaan zoeken.
  socket.on('party:level-up-tegoed', ({ tegoed } = {}) => {
    if (window.app?.isDM?.()) return;
    const ik = window.app?.state?.characterId;
    if (!ik || !tegoed?.[ik]) return;
    window._levelUpBalkVers?.();
    window._hoor?.('post');
    _showToast(`${window.icon?.('sparkles') || ''} Je mag een level omhoog — tik om te beginnen.`,
      () => window._levelUpOpen?.(), 9000);
  });

  // ── Herberg-buffs ("Aan de tap") gewijzigd of vervallen ──
  socket.on('player:buffs-updated', ({ characterId } = {}) => {
    if (window.app?.state?.characterId === characterId &&
        window.app?.state?.activeSection === 'mijn-karakter') {
      _refreshSectionDebounced('mijn-karakter');
    }
  });

  // ── Een keuze die maar één dag geldt, is opnieuw open ──
  // Gaat uit bij het kiezen én bij de lange rust, want dan haalt de server ze
  // er juist af. Alleen het blok hertekenen: de rest van het tabblad verandert
  // niet, en een volledige verversing zou je uit je scrollpositie tillen.
  socket.on('player:keuzes', ({ characterId } = {}) => {
    if (window.app?.state?.characterId !== characterId) return;
    window._dagkeuzeBlok?.();
  });

  // Een opgeroepen wezen is geen geheim: de hele tafel ziet hem in de rij
  // medestanders staan. Je eigen blok hertekent alleen als het over jou gaat;
  // de party-rij hertekent bij iedereen, want daar staat hij voor iedereen.
  socket.on('summons:updated', ({ characterId } = {}) => {
    if (window.app?.state?.characterId === characterId) window._summonBlok?.();
    // De party-rij komt uit `/companions`, en die ververst met de sectie —
    // zelfde weg als `companions:updated` hierboven.
    if (window.app?.state?.activeSection === 'mijn-karakter') _refreshSectionDebounced('mijn-karakter');
  });

  // ── Profiel gewijzigd (level, klasse, etc.) ──
  socket.on('player:profile-updated', ({ characterId, profile } = {}) => {
    const myId = window.app?.state?.characterId;
    if (myId !== characterId) return; // niet onze speler

    // Werk _lastProgCtx direct bij zodat de progressie-tab de juiste data heeft
    // zodra de speler ernaartoe navigeert — ook als de sectie nu niet actief is
    if (window._lastProgCtx && profile) {
      window._lastProgCtx = {
        ...window._lastProgCtx,
        klasse:           profile.klasse           ?? window._lastProgCtx.klasse,
        klasseLevel:      parseInt(profile.klasseLevel) || window._lastProgCtx.klasseLevel,
        level:            parseInt(profile.level)       || window._lastProgCtx.level,
        subclass:         profile.subclass         ?? window._lastProgCtx.subclass,
        species:          profile.origin           ?? window._lastProgCtx.species, // #3: origin → progressie
        multiclass:       profile.multiclass === 'true' || profile.multiclass === true,
        multiKlasse:      profile.multiKlasse      ?? window._lastProgCtx.multiKlasse,
        multiKlasseLevel: parseInt(profile.multiKlasseLevel) || window._lastProgCtx.multiKlasseLevel,
      };
    }

    // Herlaad de volledige sectie als die nu actief is — maar NIET terwijl de
    // speler een profielveld bewerkt (eigen echo): dan zou de re-render hem uit
    // het invoerveld gooien. Markeer in dat geval een pending refresh.
    const ae = document.activeElement;
    const bewerktProfiel = ae && (ae.classList?.contains('ppf-input') || ae.closest?.('.player-profile-fields'));
    if (window.app?.state?.activeSection === 'mijn-karakter' && !bewerktProfiel) {
      _refreshSectionDebounced('mijn-karakter');
    } else {
      // Sectie niet actief óf speler is aan het typen: herlaad bij volgende bezoek.
      window._pendingKarakterRefresh = true;
    }
  });

  // ── Klasse-progressie (skill trees) door de DM aangepast ──
  socket.on('progression:updated', () => {
    window.dispatchEvent(new Event('progression:reload'));
    if (window.app?.state?.activeSection === 'mijn-karakter') {
      _refreshSectionDebounced('mijn-karakter');
    }
  });

  // ── Voorwerpen eigendom ──
  // Antwoord van de DM op een claim of ruilverzoek. De speler zag alleen zijn
  // verzoek verdwijnen en moest raden of hij het voorwerp nu had.
  socket.on('item:verzoek-antwoord', ({ itemName, type, targetName, akkoord } = {}) => {
    const wat = type === 'trade'
      ? `<em>${itemName}</em> ruilen met ${targetName || 'een medespeler'}`
      : type === 'spreuk'
        ? `<em>${itemName}</em> in je spreukenboek`
        : `<em>${itemName}</em>`;
    _showToast(akkoord
      ? `${window.icon('check-circle')} De DM keurde ${wat} goed`
      : `${window.icon('x')} De DM wees ${wat} af`, null, 6000);
  });

  // ── Spreukverzoeken ──
  // Zelfde patroon als bij een voorwerp: de DM krijgt een toast die naar het
  // spreukentabblad springt, en beide kanten werken hun lijst bij.
  // ── Er wacht iets op de DM ──
  // Eén event voor alle vier de verzoeksoorten (zie `_meldVerzoek` in
  // routes/api.js). De toast is het duwtje op het moment zelf; de penning op de
  // Vragen-tab is het geheugen — die blijft staan tot het afgehandeld is, want
  // een toast die je mist is een verzoek dat blijft liggen.
  const _VERZOEK_TEKST = {
    multiclass: (wie, wat) => `<strong>${wie}</strong> wil een level in <em>${wat}</em>`,
    beurs:      (wie, wat) => `<strong>${wie}</strong> wil <em>${wat}</em>`,
    dossier:    (wie, wat) => `<strong>${wie}</strong> liet ${wat} natrekken — kies wat de detective vindt`,
  };
  const _esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // Je DM besloot over je beurs, of een speler trok zijn verzoek in.
  socket.on('beurs:besluit', ({ characterId } = {}) => {
    if (window.app?.isDM?.()) return void window._verzoekenTeller?.();
    if (characterId === window._lastCharId) _refreshSectionDebounced('mijn-karakter', 200);
  });

  socket.on('verzoek:nieuw', ({ soort, wie, wat } = {}) => {
    if (!window.app?.isDM?.()) return;
    window._verzoekenTeller?.();
    window._hoor?.('klop');
    const maak = _VERZOEK_TEKST[soort];
    if (!maak) return;
    _showToast(
      `${window.icon('mail')} ${maak(_esc(wie), _esc(wat))}`,
      () => { window.app.switchSection('meesterkamer'); window.dmPanel?.switchTab?.('verzoeken'); },
      7000
    );
  });

  socket.on('spells:request', (data = {}) => {
    window.spreuken?.setVerzoeken?.(data.requests || []);
    window._verzoekenTeller?.();
    if (window.app.isDM() && data.requesterName) {
      window._hoor?.('klop');
      _showToast(
        `${window.icon('mail')} <strong>${data.requesterName}</strong> wil <em>${data.spellName || 'een spreuk'}</em> in zijn spreukenboek`,
        () => { window.app.switchSection('spreuken'); },
        6000
      );
    }
  });

  socket.on('spells:requests-updated', (data = {}) => {
    window.spreuken?.setVerzoeken?.(data.requests || []);
    window._verzoekenTeller?.();
    _refreshSectionDebounced('mijn-karakter');
  });

  socket.on('items:ownership-updated', (data) => {
    if (data) window._setOwnership?.(data);
    window._verzoekenTeller?.();
    if (window.app?.state?.activeSection === 'voorwerpen') {
      window.app.refreshSection('voorwerpen');
    }
    // Altijd de knapzak bijwerken (ook als de tab niet actief is)
    _refreshSectionDebounced('mijn-karakter');
    // Toast voor de speler wiens item is teruggenomen
    if (!window.app.isDM() && data?.takenBack) {
      const myCharId = window.app?.state?.characterId;
      if (myCharId && data.takenBack.characterId === myCharId) {
        _showToast(`${window.icon('package')} <strong>${data.takenBack.itemName}</strong> is teruggenomen door de DM`);
      }
    }
  });

  // ── Speler voorwerpen bijgewerkt (tekst-items, geen entityId) ──
  socket.on('player:items-updated', ({ characterId } = {}) => {
    const myCharId = window.app?.state?.characterId;
    if (!characterId || characterId === myCharId) {
      _refreshSectionDebounced('mijn-karakter');
    }
  });

  socket.on('player:vloek', ({ characterId, godNaam, vloekEffect } = {}) => {
    const myCharId = window.app?.state?.characterId;
    if (characterId && characterId !== myCharId) return;
    window._tempelVloekCinema?.(godNaam, vloekEffect);
  });

  // ── Party-rust cinematic (DM-getriggerd, party-breed) ──
  socket.on('party:rest', (payload) => {
    window._rustCinematic?.(payload);
  });

  // De DM sluit het rustscherm voor iedereen. Nodig omdat elke client zijn eigen
  // overlay én geluidsloop draait: sloot de DM alleen zijn eigen scherm, dan
  // bleef de tablet staan en speelde die de rustloop door.
  socket.on('party:rest-close', () => {
    window._rustSluit?.();
  });

  socket.on('items:request', (data) => {
    if (data) window._setOwnership?.(data);
    window._verzoekenTeller?.();
    // DM: toast met het verzoek
    if (window.app.isDM() && data.requesterName) {
      window._hoor?.('klop');
      _showToast(
        `${window.icon('mail')} <strong>${data.requesterName}</strong> wil <em>${data.itemName || 'een voorwerp'}</em> claimen`,
        () => { window.app.switchSection('voorwerpen'); },
        6000
      );
    }
    if (window.app?.state?.activeSection === 'voorwerpen') {
      window.app.refreshSection('voorwerpen');
    }
  });

  // ── Winkel uitverkocht ──
  socket.on('shop:uitverkocht-updated', ({ shopId } = {}) => {
    // Als het detail-venster van deze winkel open is, herlaad het
    if (shopId && window._currentDetailId === shopId) {
      window._openDetail(window._currentDetailTab, shopId);
    }
  });

  // ── Spelersaantekeningen ──
  socket.on('notes:created', ({ playerName, entityId, entityName } = {}) => {
    if (window.app.isDM() && playerName && entityName) {
      _showToast(
        `${window.icon?.('feather') || ''} <strong>${playerName}</strong> heeft een opmerking gemaakt over <strong>${entityName}</strong>`,
        () => { /* optioneel: open kaartje */ },
        5000
      );
    }
  });

  // ── Speler-aanwezigheid ──
  socket.on('player:joined', ({ playerName } = {}) => {
    if (window.app.isDM() && playerName) {
      _showToast(`${window.icon('user')} <strong>${playerName}</strong> is verbonden`, null, 4000);
    }
  });

  socket.on('player:left', ({ playerName } = {}) => {
    if (window.app.isDM() && playerName) {
      _showToast(`${window.icon('user')} <strong>${playerName}</strong> heeft de sessie verlaten`, null, 3500);
    }
  });

  // ── Medestanders ──
  socket.on('companion:link', ({ npcId, name, groupId, van } = {}) => {
    // Wie hem net adopteerde ziet het hok al opengaan.
    if (!window.app?.isDM?.() && name && groupId === window._myGroupId && !(van && van === window.app?.state?.characterId)) {
      _showToast(`${window.icon('swords')} <strong>${name}</strong> vergezelt nu de groep`);
    }
    if (window.app?.state?.activeSection === 'mijn-karakter') {
      _refreshSectionDebounced('mijn-karakter');
    }
  });

  // Alleen het tafelscherm: wie adopteert speelt het moment zelf af.
  socket.on('adoptie:display', (d = {}) => {
    if (window._isDisplayMode) window._adoptieMoment?.(d);
  });

  socket.on('companion:unlink', ({ npcId, name, groupId } = {}) => {
    if (!window.app?.isDM?.() && name && groupId === window._myGroupId) {
      _showToast(`${window.icon('chevron-left')} <strong>${name}</strong> heeft de groep verlaten`);
    }
    if (window.app?.state?.activeSection === 'mijn-karakter') {
      _refreshSectionDebounced('mijn-karakter');
    }
  });

  // ── Lootverdeler ──
  socket.on('loot:aangeboden', () => {
    if (window.app?.isDM?.()) { window.dmPanel?.refreshLoot?.(); return; }
    window._renderPlayerLoot?.();
    window.soundManager?.groep?.('lootReveal', 'post');
    // Een klik op de melding brengt je er meteen heen; "open je Boedel" was een
    // opdracht die je zelf moest uitvoeren, terwijl de melding wegging.
    _showToast(`${window.icon?.('coins') || ''} Er is buit te verdelen — tik om je Boedel te openen.`, () => {
      window.app?.switchSection?.('mijn-karakter');
      setTimeout(() => window._setPlayerSubTab?.('knapzak'), 300);
    }, 9000);
  });
  // Het tafelscherm is geen speler: die krijgt zijn eigen payload met namen en
  // portretten, zodat de tafel ziet wie wat claimt.
  socket.on('loot:display', (data = {}) => {
    if (window._isDisplayMode) window._lootCinematic?.(data);
  });
  // Alleen het tafelscherm: de speler ziet zijn eigen omslag al in zijn browser.
  socket.on('levelup:display', (data = {}) => {
    if (window._isDisplayMode) window._levelUpDisplay?.(data);
  });
  // Twee kaartjes die samenvallen: *X is eigenlijk Y!* De server stuurt dit
  // alleen naar de display-room, dus deze vlag is een tweede slot en niet het
  // enige — zoals bij de brief en de kist.
  socket.on('alias:display', (data = {}) => {
    if (window._isDisplayMode) window._aliasDisplay?.(data);
  });
  socket.on('loot:claim-update', ({ itemId, claimCount } = {}) => {
    if (window.app?.isDM?.()) { window.dmPanel?.refreshLoot?.(); return; }
    window._renderPlayerLoot?.();
  });
  socket.on('loot:verdeeld', ({ uitslag, geannuleerd } = {}) => {
    if (window.app?.isDM?.()) { window.dmPanel?.onLootVerdeeld?.(uitslag, geannuleerd); return; }
    window._renderPlayerLoot?.();
    if (geannuleerd) return;
    // Toon wat ík ontving (items naar mij + mijn goudaandeel)
    const myId = window.app?.state?.characterId;
    if ((uitslag?.items || []).some(i => i.winnaar === myId)) window._hoor?.('leer');
    (uitslag?.items || []).filter(i => i.winnaar === myId).forEach(i => _showToast(`${window.icon?.('sparkles') || ''} Je ontvangt: <strong>${i.naam}</strong>`));
    if (uitslag?.goud && !uitslag.goud.gedeeld && uitslag.goud[myId]) {
      const g = uitslag.goud[myId];
      // Stond als "0 fl 4 kn": de koperen munten vielen weg (je kreeg er 42,
      // je las er 40) en de sleutels zijn geen muntnamen.
      const cl = (g.fl || 0) * 100 + (g.kn || 0) * 10 + (g.cl || 0);
      _showToast(`${window.icon?.('coins') || ''} ${window.formatCl ? window.formatCl(cl) : cl + ' cl'} bijgeschreven`);
    }
  });

  // ── Inspiratie ──
  socket.on('player:inspiration', ({ characterId, inspired, name } = {}) => {
    const isMe = characterId && characterId === window.app?.state?.characterId;
    if (inspired && isMe) {
      window._hoor?.('inspiratie');
      _showToast(`${window.icon('sparkles')} Je hebt inspiratie gekregen!`, null, 6000);
    } else if (!inspired && isMe) {
      // geen toast bij verbruiken, dat doet de speler zelf
    }
    // DM: herrender party bar
    if (window.app?.isDM?.()) window.renderParty?.();
    // Speler: herrender dashboard als actief
    if (isMe && window.app?.state?.activeSection === 'mijn-karakter') {
      _refreshSectionDebounced('mijn-karakter');
    }
  });

  // Verwijdering wordt al afgehandeld via 'entity:updated' (view-refresh) + de
  // lokale undo-toast (_showUndoToast in render-campagne.js) op de client die
  // verwijdert. Géén aparte 'entity:trashed'-toast meer — die dupliceerde de
  // melding op de verwijderende DM (en gebruikte een emoji).

  // ── Campagnewisseling ──
  socket.on('campaign:switched', ({ id, meta } = {}) => {
    const isDM = window.app?.isDM?.();
    if (isDM) {
      // DM: korte melding en dan pagina herladen zodat alle data (header, spelers, kaarten) ververst
      _showToast(`${window.icon('folder-open')} Gewisseld naar <strong>${meta?.appTitle || id}</strong>. Pagina wordt herladen…`, null, 2500);
      setTimeout(() => location.reload(), 2500);
    } else {
      // Spelers: automatisch uitloggen en herladen
      _showToast(`${window.icon('folder-open')} De DM heeft de campagne gewisseld. Je wordt uitgelogd…`, null, 2500);
      setTimeout(async () => {
        try { await fetch('/api/auth/player-logout', { method: 'POST' }); } catch {}
        location.reload();
      }, 2500);
    }
  });

  // ── Geheime berichten ──
  socket.on('bericht:nieuw', ({ msg } = {}) => {
    if (!msg?.tekst) return;
    const isBrief = msg.type === 'brief';
    // Verzegelde factie-uitnodiging → cinematische aankomst i.p.v. een toast
    if (msg.cinematic && window._briefCinematic) {
      window._briefCinematic(msg);
    } else {
      window._hoor?.('post');
      const toastLabel = isBrief
        ? `${window.icon?.('mail') || ''} <strong>${msg.titel ? `Brief: ${msg.titel}` : 'Nieuwe brief ontvangen'}</strong>`
        : `${window.icon?.('message-circle') || ''} <strong>Geheim bericht van de DM</strong>`;
      _showToast(
        toastLabel,
        () => { window.app.switchSection('mijn-karakter'); window._setPlayerSubTab?.('berichten'); },
        8000
      );
    }
    // Als de spelerspagina open is, herrender direct
    if (window.app?.state?.activeSection === 'mijn-karakter') {
      _refreshSectionDebounced('mijn-karakter');
    }
    // Unread badge bijwerken
    window._berichtenUnread = (window._berichtenUnread || 0) + 1;
    window._updateBerichtenBadge?.();
  });

  // ── Brief-reveal op het gedeelde tablet-scherm ──
  // Room-broadcast; alleen display-mode reageert (spelers kregen 'm al via hun socket).
  socket.on('brief:display', (msg = {}) => {
    if (window._isDisplayMode && window._briefCinematic) window._briefCinematic(msg);
  });

  // ── Een gecodeerde brief is gekraakt ──
  // Komt alleen aan bij de spelers van de party die hem gekraakt heeft, en bij
  // het tafelscherm. Daar gaat het trager: zes seconden, te volgen vanaf de
  // andere kant van de tafel.
  socket.on('brief:ontcijferd', (msg = {}) => {
    window._briefOntcijferd?.({ ...msg, tafel: !!msg.tafel && !!window._isDisplayMode });
  });

  // ── Gedeelde beurs ──
  socket.on('party-currency:updated', ({ groupId, currency, actor } = {}) => {
    // Alleen relevant als dit mijn groep is
    const myGroupId = window._myGroupId;
    if (groupId && myGroupId && groupId !== myGroupId) return;
    if (window.app?.state?.activeSection === 'mijn-karakter') {
      _refreshSectionDebounced('mijn-karakter');
    }
    if (actor && actor !== 'DM' && currency) {
      _showToast(`${window.icon('coins')} <strong>${actor}</strong> heeft de gedeelde beurs bijgewerkt`);
    }
  });

  // ── Gock rapport klaar ──
  socket.on('gock:rapport-klaar', ({ entityName } = {}) => {
    _showToast(
      `${window.icon?.('folder-open') || ''} <strong>${String(window.app?.state?.meta?.gock?.naam || 'De detective').replace(/</g, '&lt;')}</strong> heeft zijn rapport over <em>${entityName}</em> klaargelegd`,
      () => { window.app.switchSection('gock'); },
      8000
    );
    if (window.app?.state?.activeSection === 'gock') {
      window.app.refreshSection('gock');
    }
  });

  // ── Tweespalt ──
  socket.on('tweespalt:updated', () => {
    if (window.app?.state?.activeSection === 'tweespalt') {
      window.app.refreshSection('tweespalt');
    }
  });

  socket.on('tweespalt:uitslag', ({ eventNaam, winnaarNaam, uitbetalingen } = {}) => {
    const myCharId = window.app?.state?.characterId;
    const mijnUitbetaling = myCharId && uitbetalingen?.[myCharId];
    if (mijnUitbetaling) {
      if (mijnUitbetaling.gewonnen) {
        _showToast(
          `${window.icon?.('award') || ''} <strong>${eventNaam}</strong> — ${winnaarNaam} wint! Jij hebt gewonnen!`,
          () => { window.app.switchSection('tweespalt'); },
          7000
        );
      } else {
        _showToast(
          `${window.icon?.('dices') || ''} <strong>${eventNaam}</strong> — ${winnaarNaam} wint. Jij had pech.`,
          () => { window.app.switchSection('tweespalt'); },
          6000
        );
      }
    } else if (myCharId) {
      _showToast(
        `${window.icon?.('dices') || ''} <strong>${eventNaam}</strong> afgerond — winnaar: ${winnaarNaam}`,
        () => { window.app.switchSection('tweespalt'); },
        5000
      );
    }
    if (window.app?.state?.activeSection === 'tweespalt') {
      window.app.refreshSection('tweespalt');
    }
  });

  socket.on('relations:updated', () => {
    if (window.app.state.activeSection === 'relatiemap') {
      import('./render-relatiemap.js?v=59').then(m => m.renderRelatiemap());
    }
  });

  socket.on('relations:revealed', ({ id } = {}) => {
    if (window.app.state.activeSection === 'relatiemap') {
      import('./render-relatiemap.js?v=59').then(m => m.renderRelatiemap());
    }
    if (!window.app.isDM()) {
      _showToast(`${window.icon('link')} <strong>Nieuwe verbinding onthuld!</strong>`, () => {
        window.app.switchSection('relatiemap');
      }, 6000);
    }
  });

  let _eerderVerbonden = false;
  socket.on('connect', () => {
    console.log('Socket connected');
    // **Na een onderbreking inhalen.** Een telefoon die even geen wifi had (of
    // in de broekzak sliep) meldde zich netjes opnieuw aan, maar wat er in die
    // tussentijd gebeurde — een onthulling, een beurt, een kist, een gegund
    // level — kwam nooit meer: socket.io speelt gemiste events niet na. Dus bij
    // een herverbinding (niet bij de eerste) halen we de stand zelf op.
    if (_eerderVerbonden) setTimeout(_inhalenNaOnderbreking, 400);
    _eerderVerbonden = true;
    // Herregistreer characterId na reconnect
    const cid = window.app?.state?.characterId;
    if (cid) socket.emit('player:register', cid);
    // En meld je als tafelscherm. Dit moet bij **elke** connect gebeuren, niet
    // één keer bij het opstarten: een socket-room overleeft geen reconnect, en
    // een tafelscherm dat na een haperende wifi stil zijn room kwijt is, mist
    // de rest van de avond elke brief en elke kist.
    if (window._isDisplayMode) socket.emit('display:register');
  });
  socket.on('disconnect', () => console.log('Socket disconnected'));
}

function _inhalenNaOnderbreking() {
  const app = window.app;
  if (!app) return;
  // Het scherm waar je naar kijkt, opnieuw getekend met de verse stand.
  app.refreshSection?.(app.state?.activeSection);
  // Het gevecht staat los van de sectie (de overlay en het tafelscherm).
  const camp = encodeURIComponent(location.pathname.split('/').filter(Boolean)[0] || '');
  fetch(`/api/combat?${window._isDisplayMode ? 'tafel=1&' : ''}campagne=${camp}`)
    .then(r => r.ok ? r.json() : null)
    .then(c => { if (c) window.dmPanel?.onCombatUpdated?.(c); })
    .catch(() => {});
  // En wat bovenop elk scherm hangt: de kist, de level-up, de badges.
  window._renderPlayerLoot?.();
  window._levelUpBalkVers?.();
  window._badgesLaden?.();
  window._updateDiscoveryChip?.(true);
}

function _showDramaticReveal(doc) {
  window.soundManager?.groep?.('', 'onthul');
  document.getElementById('dramatic-reveal-overlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'dramatic-reveal-overlay';
  overlay.className = 'dramatic-reveal-overlay';
  overlay.innerHTML = `
    <div class="dramatic-reveal-backdrop" onclick="this.closest('.dramatic-reveal-overlay').remove()"></div>
    <div class="dramatic-reveal-card">
      <button class="dramatic-reveal-close" onclick="document.getElementById('dramatic-reveal-overlay').remove()" title="Sluiten">✕</button>
      <div class="dramatic-reveal-label">${window.icon('scroll-text')} Nieuw document onthuld</div>
      <div class="dramatic-reveal-title">${(doc.name || '').replace(/</g,'&lt;')}</div>
      ${doc.type ? `<div class="dramatic-reveal-type">${doc.type.replace(/</g,'&lt;')}</div>` : ''}
      <!-- Vangnet: een bestand kan later weggehaald zijn. Beter niets tonen dan
           een gebroken icoontje midden in een onthulling. -->
      ${doc.imageId ? `<img class="dramatic-reveal-img" src="/api/files/${doc.imageId}" alt="${(doc.name||'').replace(/"/g,'&quot;')}" onerror="this.remove()">` : ''}
      ${doc.flavour ? `<p class="dramatic-reveal-flavour">"${doc.flavour.replace(/</g,'&lt;')}"</p>` : ''}
      <!-- "Bekijken" sloot alleen het venster; nu brengt hij je naar het
           document, wat de knop ook belooft. -->
      <button class="dramatic-reveal-btn" onclick="document.getElementById('dramatic-reveal-overlay').remove();window._openDetail?.('documenten','${(doc.id || '').replace(/'/g, '')}')">Bekijken</button>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add('dramatic-reveal-overlay--in')));
  setTimeout(() => {
    if (document.getElementById('dramatic-reveal-overlay') === overlay) {
      overlay.classList.remove('dramatic-reveal-overlay--in');
      setTimeout(() => overlay.remove(), 600);
    }
  }, 300000);
}

function _showEntityReveal({ id, type, name, icon, label }) {
  window.soundManager?.groep?.('', 'onthul');
  document.getElementById('entity-reveal-overlay')?.remove();

  const eName = (name || '').replace(/</g, '&lt;');
  const eType = (type || '');
  const eId   = (id   || '');

  const overlay = document.createElement('div');
  overlay.id = 'entity-reveal-overlay';
  overlay.className = 'dramatic-reveal-overlay';
  overlay.innerHTML = `
    <div class="dramatic-reveal-backdrop" onclick="this.closest('#entity-reveal-overlay, .dramatic-reveal-overlay').remove()"></div>
    <div class="dramatic-reveal-card">
      <button class="dramatic-reveal-close" onclick="document.getElementById('entity-reveal-overlay').remove()" title="Sluiten">✕</button>
      <div class="dramatic-reveal-label">${icon} ${label.charAt(0).toUpperCase() + label.slice(1)}</div>
      <div class="dramatic-reveal-title">${eName}</div>
      <button class="dramatic-reveal-btn" onclick="document.getElementById('entity-reveal-overlay').remove(); window._openDetail?.('${eType}','${eId}')">Bekijken</button>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add('dramatic-reveal-overlay--in')));
  setTimeout(() => {
    if (document.getElementById('entity-reveal-overlay') === overlay) {
      overlay.classList.remove('dramatic-reveal-overlay--in');
      setTimeout(() => overlay.remove(), 600);
    }
  }, 300000);
}

// #1: waarschuwing dat de speler een Concentration Saving Throw moet maken.
let _lastConcTs = 0;
function _showConcentrationPrompt(p) {
  const ic = window.icon ? window.icon('sparkles') : '';
  const spreuk = String(p.spreuk || '').replace(/</g, '&lt;');
  _showToast(
    `${ic} <strong>Concentration Saving Throw — DC ${p.dc}</strong><br>` +
    `<span style="opacity:.8">${spreuk} · tik om te rollen</span>`,
    () => { window.dice?.toggle?.(); },
    9000
  );
}

// De toast leefde alleen hier, terwijl andere modules dezelfde melding willen
// tonen (een spreukverzoek bijvoorbeeld). Eén implementatie, globaal bereikbaar
// — beter dan een tweede die er net iets anders uitziet.
function _showToast(html, onClick, duration = 4500) {
  const toast = document.createElement('div');
  toast.className = 'map-toast' + (onClick ? ' map-toast--clickable' : '');
  toast.innerHTML = html;
  document.body.appendChild(toast);

  const dismiss = () => {
    toast.classList.remove('map-toast--show');
    toast.addEventListener('transitionend', () => toast.remove(), { once: true });
  };

  if (onClick) {
    toast.addEventListener('click', () => { dismiss(); onClick(); });
  }

  // Géén requestAnimationFrame: die staat stil in een tabblad dat niet op de
  // voorgrond staat, en dat is precies waar een speler zijn app heeft. De
  // toast verscheen dan pas als hij terugklikte — of helemaal niet, want de
  // timer eronder tikt wél gewoon door. Een geforceerde reflow doet hetzelfde
  // werk en gebeurt altijd.
  void toast.offsetWidth;
  toast.classList.add('map-toast--show');
  const timer = setTimeout(dismiss, duration);
  if (onClick) toast.addEventListener('click', () => clearTimeout(timer), { once: true });
}

window._showToast = _showToast;
