# Grisburgh — CLAUDE.md

D&D-campagne-manager: Node/Express backend, vanilla JS frontend (ES-modules),
Socket.io voor realtime updates. Geen framework, geen bundler.

> **Wachtwoorden** staan in `CLAUDE.local.md` (gitignored, niet op GitHub).

---

## Werkwijze: leg het uit ("teach as you go")

De gebruiker wil al doende leren — niet alleen een werkend resultaat. **Leg per
onderdeel dat je bouwt kort uit** (2–4 zinnen, luchtig, geen college): welke
techniek of term je gebruikt en waaróm. Voorbeelden: "`object-position` om het
focuspunt van een afbeelding te sturen", "negatieve lookbehind in de regex zodat
'non-instantaneous' niet matcht", "event-delegation: één handler op `document`
i.p.v. één per element", "ES-module met `?v=`-cachebusting". Doel: de gebruiker
snapt de codebase gaandeweg steeds beter. Hou het bij de onderdelen die je
daadwerkelijk aanraakt; overdrijf niet.

---

## Nieuw gebouwd? Schrijf meteen op hoe je het test

Bij elke feature die erbij komt hoort **dezelfde dag een regel in
`docs/testronde.md`** — in het blok waar hij thuishoort, ook als dat blok pas
later aan de beurt is. Eén regel, in de vorm van een handeling met een
verwachting: *wat doe je, en wat hoort er te gebeuren.* Niet "controleer de
missiegever" maar "koppel een gever aan een missie; zijn naam staat op het
missiekaartje en de missie staat op zijn eigen kaartje".

Waarom dit een afspraak is en geen goede gewoonte: de app groeit sneller dan de
lijst, en wat je niet opschrijft op het moment dat je het bouwt, schrijf je
nooit meer op — je weet dan niet meer wat de randgevallen waren. De lijst is
ook de plek waar staat wat een feature *hoort* te doen; dat is bij een
werkdocument als dit vaak de enige specificatie die er is.

Bevindingen komen in dezelfde file, in de tabel onderaan, met wat je gedaan
hebt. De gepubliceerde versie van de lijst leeft op claude.ai (zie de
projectgeschiedenis voor de link) en wordt bijgewerkt door `docs/testronde.md`
opnieuw om te zetten.

---

## UI & campagne-afspraken

- **Taal: altijd Nederlands.** Labels, knopteksten, toastberichten, foutmeldingen — alles NL.
- **D&D-terminologie altijd in het Engels — nooit vertalen.** Spellnamen, feats, abilities,
  class features, conditions, categorielabels in progressie — altijd de Engelse PHB-term gebruiken,
  ook in beschrijvingen, chips, badges en knoppen die D&D-inhoud beschrijven.
  Voorbeelden: "Spell Slots", "Cunning Action", "Channel Divinity", "Saving Throw",
  "Ability Score Improvement" (niet "Versterking"), "Epic Boon" (niet "Epische gave"),
  "Combat" (niet "Aanval"), "Defense" (niet "Verdediging"), "Movement" (niet "Beweging"),
  "Healing" (niet "Genezing"), "Knowledge" (niet "Kennis"), "Senses" (niet "Zintuig"),
  "Magic" (niet "Magie"), "Social" (niet "Sociaal"), "General" (niet "Algemeen"),
  "Class" (niet "Klasse" als D&D-term), "Subclass" (niet "Subklasse").
  **Vuistregel:** als de term in de PHB voorkomt, staat hij in het Engels.
- **Geen destructieve DM-acties zonder expliciete bevestiging.** Verwijderen, resetten en
  overschrijven altijd via `confirm()` of een zichtbare knop die de actie beschrijft.
  Nooit stilletjes iets wissen op basis van een impliciet pad.
- **Perkament/middeleeuws thema bewaken.** Geen moderne UI-patronen die het thema doorbreken.
  Fonts: Cinzel (koppen), Crimson Text (broodtekst), IM Fell English (cursieve notities).
  Kleuren: warme okertinten (`#c4a87a`, `#f2e8d2`, `#2a1a08`). Geen vlakke Material/Bootstrap-look.
  Icoontjes via `icon()`, nooit emoji in gerenderde HTML.
- **Archief-tabbladen leven in meerdere bestanden — pas wijzigingen overal toe.** Een UI-/styling-
  aanpassing aan "de archief-tabbladen" raakt niet één bestand:
  - `render-campagne.js` — personages, locaties, organisaties, voorwerpen (kaarten, detailvenster, editor)
  - `render-archief.js` — logboek + sessieverslagen + aktes (documenten zijn sinds 8 sep 2026 gewone kaartjes en leven in `render-campagne.js`)
  - `render-bestiarium.js` + `render-statblock.js` — **bestiarium** (eigen kaart + statblock-modal, eigen editor in `dm-panel.js`)
  Het bestiarium deelt wél de `.entity-card`-kaartstijl, maar heeft een **eigen** detail-/editorvenster.
  Doe je iets aan labels/kaarten/vensters van de archief-tabs, check dan al deze bestanden.
- **Uitleg hoort in het boekje, niet in het formulier.** Een nieuw veld krijgt een **label** en
  hooguit een `title`. Wat het veld dóét, wanneer je het aanzet en wat de gevolgen zijn, schrijf je
  in de helptekst van dat paneel (`HELP_CONFIG` in `app.js`, knop via `_helpBtn`/`helpBtn`/
  `_dienstSectieKop`). Dus géén grijze cursieve alinea's onder een vinkje, géén uitleg in een
  placeholder, géén tweede zin in een `title`. Voeg je een veld toe en is er nog geen boekje bij dat
  paneel, dan maak je de sleutel aan — dat hoort bij het werk, niet bij een opruimronde erna.
- **Een schakelaar die uitstaat, laat niets achter.** Zet een DM een functie uit, dan verdwijnt bij
  de speler het hele blok: geen lijst, geen knop, geen grijze regel die vertelt wat hij mist.
  Zichtbaarheid is een antwoord op "bestaat dit hier?", en dat antwoord is dan nee. Toets het aan
  beide kanten: de UI toont niets, én de route weigert (409) als iemand er langs de UI om heen gaat.
- **Een percentage of formule is een uitgangspunt, geen eindoordeel.** Alles wat de app uitrekent en
  wat aan tafel anders kan lopen (een bod van een winkel, een prijs, een beloning) geef je aan de DM
  als een **voorgevuld veld dat hij mag overtypen**, niet als vaststaand bedrag. De DM tekent af; de
  app rekent alleen voor.
- **Backup vóór elke wijziging aan spelersdata.** Voordat code of data op de server aangepast
  wordt die het spelerstabblad raakt (playerProfiles, playerItems, playerSpells, berichten, boedel),
  eerst een backup maken:
  ```bash
  ssh root@46.224.156.154 "cd /var/www/grisburgh/data/campaigns/grisburgh && \
    cp dm-state.json dm-state.bak.$(date +%Y%m%d_%H%M%S).json && \
    cp archief.json  archief.bak.$(date +%Y%m%d_%H%M%S).json"
  ```
  Backupbestanden zijn gitignored (staan in `data/`). Verwijder ze handmatig na succesvolle test.

---

## Testomgeving

> **Er zijn twee testplekken; verwar ze niet.** De campagne **`Test`**
> ("Een testomgeving", te bereiken op `/Test`) is de plek om vrij te spelen:
> eigen spelers (Wilmer Vlasbaard, Rozemarijn Doorn, Johannes Kanonnen), eigen
> voorwerpen, twee party's. Dáár horen nieuwe testkaartjes. De **Testgroep**
> hieronder is een party *binnen Grisburgh* en dient om te kijken hoe echte
> campagnedata zich gedraagt. Zegt de gebruiker "de testomgeving" of "de
> testruimte", dan bedoelt hij de campagne. Let op: het DM-wachtwoord van `Test`
> is gehasht, dus via de API inloggen kan niet zonder dat wachtwoord; een
> gegevenswijziging daar gaat met een node-script op de server (backup eerst).

> **De campagne `Test` is gevuld om weergaven te kunnen beoordelen** (11 sep 2026).
> Alle proefkaartjes hebben een herkenbaar id (`t_seed_doc_*`, `e_test_seed_*`,
> `loc_test_seed_*`, `gv_test_seed_*`) en zijn dus in één greep terug te vinden
> of weg te gooien. Er staat één document per **briefstijl** (hand, hand2,
> machine, drukwerk, knipsel, oud), één waarbij `briefstijl` het type
> overschrijft, één op **vaag** (waas-test), één met een **pdf-scan** en één met
> een **geluidsfragment**, plus een personage met portret én startscherm-filmpje,
> een locatie met gevel en een Armor met AC, Stealth-nadeel, Strength-eis en
> attunement. De media zijn **kopieën uit Grisburgh** met een eigen id; daar
> raakt dus niets zoek als je hier opruimt.

> **De campagne `Test` heeft nu één speler per klasse** (17 sep 2026). Dertien
> spelers, dertien klassen, dertien volken, verdeeld over de twee party's —
> aangemaakt met `node scripts/test-pcs-vullen.js Test --schrijf`. De ids zijn
> `t_pc_<klasse>`, dus in één greep terug te vinden of weg te gooien; het script
> slaat over wat er al is, dus opnieuw draaien kan geen kwaad.
> Bewust gevarieerd, want dat is juist wat je wil kunnen zien: **levels 1 t/m
> 11** (vergrendelde niveaus in de tijdlijn), **twee zonder subklasse** — de
> Warlock is level 2 en kiest pas op 3, de Artificer heeft er in de seed geen —
> en één volk uit `volkenOverig` (Tabaxi). Nagekeken: alle dertien sheets
> renderen (martials 4 bladen zonder spellcasting, casters 5 mét slots), een lege
> subklasse valt weg in plaats van "Warlock ()" te worden, en de progressie van
> een klasse zonder seed loopt niet stuk.
> Let op: het DM-wachtwoord van `Test` is gehasht en `DEV_AUTO_DM` geldt alleen
> de standaardcampagne — om daar lokaal als DM in te komen zet je in een
> **wegwerpkopie** even een leesbaar `dmPassword` in `dm-state.json`.

**Testgroep:** Groep 3 (ID: `groep_1777039899017_94g1`)

| Karakter | ID | Klasse |
|---|---|---|
| Test McTestface | `e_1778689148089_pypw` | Wizard L7, subklasse Evoker |
| Dummy Drakenbaard | `e_test_1779133509945_f2rbc` | — |
| Proto Toverstaf | `e_test_1779133509946_yzhly` | — |

> **Testen doe je in de testgroep — ook in een wegwerpkopie.** Voor een speelronde
> draai ik vaak een tweede server op een eigen poort met `GRISBURGH_DATA_DIR` naar
> een kopie van de productiedata; productie blijft dan gegarandeerd ongemoeid.
> Dat is niet genoeg: gebruik binnen die kopie ook **Groep 3** en zijn karakters,
> niet een party die echt gespeeld wordt. Twee redenen. Wie meekijkt ziet anders
> de naam van een echte speler in de uitvoer langskomen en kan niet zien of het
> nu een kopie was of niet. En één verkeerde poort of een vergeten env-var, en je
> schrijft in de boedel van iemand die volgende week verder speelt. Nieuwe
> testgegevens maak je in de testgroep aan; laat de bestaande party's met rust.

**Browser-testlogin** (als speler): `window.app.testLogin()` → wachtwoord + karakterkeuze.
Wachtwoord groep 3: zie `CLAUDE.local.md`.

**Aandachtspunt sessie-cookies:** DM en speler kunnen niet tegelijk in dezelfde browser ingelogd zijn.
Gebruik tab 1 voor DM, open een incognito-venster of ander apparaat voor de spelerstestlogin.

---

## Server & Deploy

**Productie-server:** `root@46.224.156.154`  
**Pad:** `/var/www/grisburgh/`  
**Proces:** PM2, naam `grisburgh`, poort 3000 (Caddy reverse proxy → grisburgh.nl)

> **Sessies overleven een herstart.** `server.js` gebruikt een bestandsstore
> (`session-file-store`) met de sessies in `data/sessions/`. Voorheen hield
> express-session alles in het procesgeheugen en logde elke `pm2 restart`
> iedereen uit — DM, spelers én de tablet. Bewust géén reaper-interval: die
> timer houdt het testproces open waardoor `npm test` niet afsluit; verlopen
> bestanden worden eenmalig bij het opstarten opgeruimd (TTL 30 dagen).
> Bij een deploy van `package.json` hoort een `npm install --omit=dev` op de server.

### Werken vanaf een iPad of telefoon

Er staat een **tweede werkkopie op de server zelf**: `/root/grisburgh-dev`, een
gewone clone van GitHub. Daar draait Claude Code als Alan onderweg is en zijn
laptop niet bij zich heeft. Vanaf een SSH-app (Blink, Termius) is het:

```bash
ssh root@46.224.156.154
tmux new -s grisburgh      # of: tmux a     — zodat de sessie een wegvallende
cd ~/grisburgh-dev         #                  verbinding overleeft
claude
```

Alles werkt daar hetzelfde als op de laptop: `npm test`, `scripts/uitrollen.sh`,
`scripts/terugdraaien.sh` en `scripts/kijkfout.js`. Twee dingen zijn geregeld
zodat dat kan:

- **`uitrollen.sh` en `terugdraaien.sh` merken zelf waar ze draaien.** Ligt
  `/var/www/grisburgh` gewoon op schijf, dan is kopiëren `cp` en draait een
  commando in een lokale shell; anders gaat alles over `ssh`. Zonder dat liep
  een uitrol vanaf de server stuk op `ssh root@<eigen ip>` — een host key die
  er niet is.
- **Chromium staat erop**, dus `scripts/kijkfout.js` kan ook daar de echte
  pagina openen en nakijken of het scherm klopt.

Let op: `/root/grisburgh-dev` is de werkkopie en `/var/www/grisburgh` is de
live map. Nooit in die tweede zitten typen — daar kopieert de uitrol naartoe,
en hij is een vervuilde checkout (de uitrol legt er bestanden overheen).
Na het werk: committen en pushen, zodat de laptop het later gewoon ophaalt.

### Deploy-workflow (standaard)

```bash
scripts/uitrollen.sh            # tests → versiecheck → momentopname → kopiëren → herstarten → nakijken
scripts/uitrollen.sh --droog    # zeg wat er zou gebeuren
scripts/uitrollen.sh --snel     # sla de tests over (alleen bij een herhaling)

scripts/terugdraaien.sh         # terug naar de stand vóór de laatste uitrol
scripts/terugdraaien.sh --lijst # welke momentopnamen er zijn
scripts/modules-nakijken.sh     # haal elk js-bestand op bij de server en parseer het als ES-module
```

> **Waarom een script en geen rijtje `scp`.** Met de hand deployen werkt zolang
> jij de enige bent die speelt. Zodra er een tweede DM op zit is "ik heb iets
> kapotgemaakt" iemands avond, en dan is de terugweg "opnieuw scp'en vanuit git
> en hopen dat je de juiste commit pakt". Het script zet vóór elke uitrol een
> momentopname van de code weg in `/var/www/grisburgh/releases/` (±8,5 MB, de
> laatste tien blijven staan) en draait zichzelf terug zodra het nakijken faalt.
>
> **De volgorde zit erin:** eerst JS, CSS en bronnen, dán `index.html`.
> Andersom haalt een browser een halve versie op — het nieuwe `?v=`-nummer wijst
> dan naar een bestand dat er nog niet is.
>
> **Een HTTP 200 is geen bewijs.** De server serveert een kapot `app.js` net zo
> braaf als een heel bestand; het is de **browser** die erop stukloopt, en dan
> valt de hele module-graaf stil zónder foutmelding. `scripts/modules-nakijken.sh`
> haalt daarom elk bestand terug op bij de server en parseert het als ES-module
> — dezelfde strengheid als de browser. Dat is de enige controle die de
> backtick-in-commentaar vangt die `node --check` doorlaat.
>
> **Twee dingen kwamen pas boven door het één keer echt te oefenen** (productie
> opzettelijk slopen en terugdraaien, 2 okt 2026):
> - `ssh` leest standaard **stdin** leeg. Zonder `-n` slikte hij het antwoord op
>   de bevestigingsvraag op, kreeg `read` een EOF, en stopte het script onder
>   `set -e` zónder iets te zeggen — je dénkt dat je teruggedraaid hebt.
> - Een terugdraai bewaart eerst de huidige stand als `…-voor-terugdraai`. Die
>   mag **nooit** het standaarddoel van een volgende terugdraai zijn: hij bevat
>   per definitie de storing die je wilde ontvluchten. Twee keer achter elkaar
>   terugdraaien zette daardoor de eerste storing terug, en de app gaf gewoon 200.
>
> Terugdraaien raakt **alleen code**. Data, bestanden en sessies blijven staan;
> een gegevenswijziging draai je terug uit de nachtelijke backup.

Wat er meegaat: `public/js`, `public/css`, `public/index.html`,
`public/img/icons.svg`, `routes/`, `lib/`, `bronnen/`, `server.js`, `config.js`,
`package.json`. Data, `files/` en `node_modules` blijven waar ze zijn.

<details><summary>Met de hand, als het script niet kan</summary>

```bash
# JS bestanden
scp "public/js/app.js" "public/js/dm-panel.js" root@46.224.156.154:/var/www/grisburgh/public/js/

# CSS
scp "public/css/theme.css" root@46.224.156.154:/var/www/grisburgh/public/css/

# HTML — altijd als laatste
scp "public/index.html" root@46.224.156.154:/var/www/grisburgh/public/

# Server-side (routes/api.js, lib/, server.js, config.js)
scp "routes/api.js" root@46.224.156.154:/var/www/grisburgh/routes/

# Herstart (altijd na server-side wijzigingen)
ssh root@46.224.156.154 "pm2 restart grisburgh"
```
</details>

Bij nieuwe JS-bestanden ook het `public/data/`-mapje deployen als daar bestanden bij zitten.

---

### Backups draaien vanzelf

Elke nacht om **05:15** draait op de server `/usr/local/bin/grisburgh-backup`
(bron: `scripts/backup-campagnes.sh`, via cron van root). Die maakt in
`/var/backups/grisburgh/<datum>/` een snapshot van **alle campagnes**: alle JSON
plus de `thumbs/`. Bewust níét mee: `files/` (2,2 GB originelen — die blijven
alleen op de server) en `campaigns/*/backups/` (de per-schrijfactie-kopieën die
`lib/storage.js` zelf al bijhoudt).

Dertig dagen historie kost geen dertig keer de ruimte: `rsync --link-dest`
hardlinkt ongewijzigde bestanden aan de vorige dag, dus twee snapshots van 58 MB
staan samen voor 59 MB op schijf. Een oude dag weggooien blijft daardoor veilig
— pas als de laatste link weg is, verdwijnt het bestand echt. Let bij het lezen
van `/var/log/grisburgh-backup.log` op: de maat van één dag zegt niets, `du`
telt een hardlink vol mee. Het totaal is wat er echt staat.

> **De volgorde van de rsync-filters telt.** rsync neemt de eerste regel die
> past, dus `--exclude='files/'` en `--exclude='backups/'` staan vóór
> `--include='*/'`. Andersom haalt die include eerst álle mappen binnen en komen
> de JSON-bestanden ín `backups/` alsnog mee.

Naast de data schrijft de backup ook de **character sheets** per party weg als
HTML (`scripts/sheets-bewaren.js` → `<datum>/<campagne>/sheets/<party>.html`).
De JSON is de echte kopie; dit is de leesbare — een blad dat je kunt printen
zonder dat er een app draait. Mislukt dat, dan zegt de log het en gaat de
datakopie gewoon door.

**Op de laptop** haalt een launchd-agent (`nl.grisburgh.backup`, elke dag 19:00,
script `~/bin/grisburgh-backup-ophalen` uit `scripts/backup-ophalen.sh`) de boel
op naar `~/Grisburgh-backups/`: `laatste/` is de huidige stand mét thumbnails
(58 MB), `json/<datum>/` is dertig dagen JSON-historie (~2,4 MB per dag). Staat
de laptop om 19:00 uit, dan draait launchd de gemiste beurt zodra hij weer aan
gaat. De historie is daar JSON-only omdat macOS `openrsync` levert, dat geen
hardlinks kopieert — dertig volle dagen zouden dan 1,7 GB kosten.

Handmatig draaien of terugzetten:

```bash
ssh root@46.224.156.154 "/usr/local/bin/grisburgh-backup"     # nu een snapshot
~/bin/grisburgh-backup-ophalen                                 # nu ophalen

# Eén bestand terug (voorbeeld):
ssh root@46.224.156.154 "cp /var/backups/grisburgh/2026-09-04/grisburgh/archief.json \
  /var/www/grisburgh/data/campaigns/grisburgh/ && pm2 restart grisburgh"
```

De handmatige backup vóór een wijziging aan spelersdata (zie boven) blijft
staan: de nachtelijke is van vannacht, niet van vijf minuten geleden.

---

## Versienummers — ALTIJD bumpen bij deploy

De app gebruikt querystring cache-busting (`?v=N`). **Vergeten = browser haalt oud bestand op.**

### Waar staat wat

| Bestand | Versie staat in |
|---|---|
| `public/css/theme.css` | `public/index.html` → `theme.css?v=N` |
| `public/js/app.js` | `public/index.html` → `app.js?v=N` |
| `public/js/dm-panel.js` | `public/js/app.js` → `import … dm-panel.js?v=N` |
| `public/js/render-progressie.js` | `public/js/app.js` → `import … render-progressie.js?v=N` |
| `public/js/render-campagne.js` | `public/js/app.js` → `import … render-campagne.js?v=N` |
| `public/js/render-archief.js` | `public/js/app.js` → `import … render-archief.js?v=N` |
| `public/js/api.js` | `public/js/app.js` → `import … api.js?v=N` |
| `public/js/render-spreuken.js` | `public/js/app.js` → `import … render-spreuken.js?v=N` |
| `public/js/media-picker.js` | `public/js/app.js` → `import './media-picker.js?v=N'` (side-effect import) |
| overige render-*.js, socket-client.js | idem in app.js |

**Huidige versies (bij te houden):**

```
index.html  : app.js?v=1686  sound-manager.js?v=21  theme.css?v=1190
app.js      : ac-rekenen.js?v=1  adoptie.js?v=1  api.js?v=334  bastion.js?v=19  beurt.js?v=9
              bijhouden.js?v=2  blad.js?v=5  bladtabs.js?v=5  bord.js?v=3  conditions.js?v=8  dagkeuze.js?v=16  diensten.js?v=2  dm-panel.js?v=481
              dobbel-effect.js?v=2  dobbel-subklassen.js?v=2  dobbel3d.js?v=4
              geeft.js?v=62  geluidpaneel.js?v=5
              gevecht-regie.js?v=20  kaartsfeer.js?v=6
              klanken.js?v=5  klassekracht.js?v=67  leven.js?v=6  lint.js?v=2
              media-picker.js?v=29  omslaan.js?v=7  overgang.js?v=4  rage.js?v=23
              render-archief.js?v=181  render-bestiarium.js?v=61
              render-campagne.js?v=681  render-dungeon.js?v=101
              render-handleiding.js?v=2  render-kaart.js?v=53
              render-melding.js?v=4  render-progressie.js?v=176
              render-relatiemap.js?v=62  render-spreuken.js?v=86
              render-statblock.js?v=10  render-vaardigheden.js?v=416
              schetsen.js?v=14  schuif.js?v=2  sigil.js?v=4  socket-client.js?v=146  spellcasting.js?v=1
              stemronde.js?v=16  summons.js?v=18  tafels.js?v=2
              tekstvak.js?v=1  terugblik.js?v=18  wizard.js?v=26
render-archief.js : avontuur.js?v=1
render-relatiemap.js : doek.js?v=1  prikbord.js?v=2   (doek.js ook in render-kaart.js en render-dungeon.js)
render-kaart.js : plekken.js?v=1
render-campagne.js : kaartenbak.js?v=2   (ook in render-bestiarium.js en render-vaardigheden.js)
render-vaardigheden.js : naslag.js?v=1
dm-panel.js : akte-schrijven.js?v=58  api.js?v=334  bewaren.js?v=1  combat-canvas.js?v=60
              conditions.js?v=8  render-statblock.js?v=10  vanavond.js?v=1  vinden.js?v=1
gevecht : gevecht-scherm.js?v=2  buit.js?v=2  kist.js?v=2  beurt-regels.js?v=4
```

> **Een importeur moet zelf ook opschuiven.** `index.html` vraagt om `app.js?v=N`.
> Verander je alleen een import *binnenin* (`render-vaardigheden.js?v=M`), dan haalt een
> browser die `app.js?v=N` al in zijn cache heeft hem niet opnieuw op — en importeert hij
> eeuwig de oude M. Je ziet er niets van: de server levert het nieuwe bestand netjes,
> alleen vraagt niemand erom. **Dit ging op 19 okt 2026 echt mis**: vier ronden werk
> stonden op productie terwijl de DM naar de stand van ervoor keek, en meldde als bug wat
> al gerepareerd was. Bewaakt door `scripts/uitrollen.sh` (*elke importeur schoof mee op*):
> die vergelijkt de importlijst van `app.js` en `dm-panel.js` met wat er op de server
> staat, en weigert als die veranderd is zonder dat hun eigen nummer omhoog ging.

> **Browsers bewaren js en css nu dertig dagen** (28 dec 2026). Daarvoor stond er `no-store` op en
> haalde elke keer openen ruim 2 MB opnieuw op.
> - **`lib/voorkant.js` beslist**: alleen als het gevraagde nummer het nummer van nu is én het bestand niet
>   veranderde sinds het opstarten. Midden in een uitrol wordt er dus niets bewaard. Met `DEV_AUTO_DM` nooit.
> - **Een nummer krijgt nooit een tweede inhoud.** Verander je iets, hoog dan op, ook bij één letter.
>   `scripts/versieboek.js` houdt in `releases/VERSIES` op de server bij wat er onder welk nummer stond, ook
>   wat is teruggedraaid, en de uitrol weigert bij hergebruik.
> - **Klassespellen en schetsen komen pas als ze nodig zijn.** Een nieuw spel hoort in `SPEL`, `_spellenVan`
>   en `VAN_BERICHT` in `klassekracht.js`, niet als gewone `import` bovenaan. `window.schetsen` bestaat dus
>   pas even na het opstarten: vraag er altijd om met `?.`.
> - De server zet `modulepreload`-regels in de pagina voor alles wat `app.js` gewoon importeert.
> Bewaakt door `tests/voorkant.test.js`.

> **Eén bestand = één URL.** ES-modules met verschillende `?v=`-nummers zijn aparte
> module-instanties (eigen state!) én omzeilen de cache-busting. Bij een versiebump dus
> **alle** importerende bestanden meenemen — ook de dynamische `import(...)`-aanroepen in
> `socket-client.js` en `render-archief.js`. Controle:
> `grep -ohE "\./[a-z-]+\.js(\?v=[0-9]+)?" public/js/*.js | sort | uniq -c`
> — elk bestand mag maar mét één versie voorkomen.
>
> **Dit ging op 2 okt 2026 echt mis, en het is onzichtbaar.** Dertien bestanden
> op productie vroegen `api.js?v=328`, één `v=302` en drie `v=303`: de browser
> laadde dezelfde module drie keer, elk met eigen state. Oorzaak: een versiebump
> waarbij maar een deel van de importeurs meegedeployd werd. Je ziet er niets
> van — alle drie de verzoeken geven hetzelfde bestand terug, er is geen
> foutmelding, en de app werkt grotendeels gewoon.
> **Bij een versiebump dus altijd `scp public/js/*.js`, niet een handvol.**
> Bewaakt door `tests/frontend-imports.test.js` (*Versies van frontend-modules*),
> die nu ook controleert dat elke import naar een bestaand bestand wijst.

> **Verzegelde uitnodigingsbrieven (reveal-by-letter).** Een factie of dienst kan zich per
> brief voorstellen aan de actieve groep — dat onthult het doel én bezorgt elke speler een
> cinematische, verzegelde brief. Hergebruikt het brief-systeem (`_bezorgBrief`, thema `factie`
> met `kop`/`embleem`/`kleur`). Endpoints: `POST /facties/:id/uitnodiging`, `POST /diensten/:dienst/uitnodiging`.
> DM-triggers: knop in het Facties-paneel, mail-icoon per dienst in "Toegang per groep", én een
> mail-snelknop in de **regie-balk** (akteplay) met een factie/dienst-picker. Cinematic +
> lakzegel-styling: `_briefCinematic()` + `.brief-cinematic-*` / `.speler-brief-card--factie` (CSS).

> **Het Pact van de Warlock: `public/js/contract.js`** (26 dec 2026). De Eldritch
> Invocations als contract: elke invocation een artikel met een lakzegel, bovenaan
> het oog van de patron.
> - **Drie bronnen, één lijst** (`_invocatieLijst()` op de server): de 28 van 2024
>   mét tekst uit `bronnen/srd-invocaties.json` (SRD 5.2, CC BY 4.0, dus altijd met
>   bronvermelding), oudere boeken alleen bij naam uit `klassekeuzes.json` (een lijst
>   met `boek`), en wat de campagne zelf verzon in `meta.klassekeuzes`. Een eigen
>   invocation wint van een gelijknamige uit een boek.
> - Opslag: `playerKracht[c].invocaties = [{naam, keuze?}]`; het maximum is ook hier
>   een verschil (`meer.invocaties`). Route `PUT …/klassekracht/pact`.
> - **Een prerequisite is een opmerking, geen weigering.** Wat de server wél weigert:
>   een onbekende naam, twee keer dezelfde (tenzij *Repeatable*) en meer dan je er kent.
> - **Agonizing Blast, Eldritch Spear en Repelling Blast tellen mee in de knop
>   Eldritch Blast** (`blast()` in `lib/klassekrachten.js`), via `profiel._invocaties`.
> - **`patron.js`** tekent de patron uit één vorm: een lijn die krult en dunner wordt.
>   Een nieuwe patron is een regel in `PATRONEN`; een onbekende krijgt het oog in rook.
> Bewaakt door `tests/pact.test.js` en `tests/klassekracht.test.js`.

> **De kleine lettertjes van de Warlock: `public/js/lettertjes.js`** (27 dec 2026). Wat je
> patron je geeft vraag je op papier: een rol die alleen verder valt als je invult waar hij
> bij stilhoudt, met onderaan je handtekening.
> - **Drie lagen.** `clausules.js` is de tekst en de volgorde (een contract volgt uit zijn zaad),
>   `ganzenveer.js` de pen (een brede punt in een vaste stand, dus dun mee en dik ertegenin) en
>   `lettertjes.js` het scherm. Vel en stokken zijn die van Het Pact (`.pc-`), het eigen deel is `.vz-`.
> - **Een nieuw soort veld** is een functie in `VELD` die zichzelf tekent, `af()` roept en een
>   `el._vul` heeft (voor *Teken voor me* en het toetsenbord), plus zijn naam in `SOORTEN`.
>   Een patron is een regel in `EIGEN`: drie artikelen, drie keer onderpand, drie zinnetjes.
> - **Acties met `contract: true`** krijgen geen knop op het blad. Hoeveel plekken ze vragen staat
>   in `STAPPEN` in `lib/lettertjes.js`; wat midden in een beurt valt vraagt er twee. Eldritch Blast
>   en Dark One's Blessing bleven bewust een knop. Nieuw in de catalogus: Contact Patron, Mystic
>   Arcanum per level, Eldritch Master, de Fiend, en vijf patrons uit oudere boeken.
> - **De handtekening** staat als strepen van hele getallen in `playerKracht[c].hand` (vak van 300
>   bij 100, `LT.hand()` keurt hem) en staat ook onder Het Pact. Tekende je nooit zelf, dan maakt
>   `krabbel(naam)` er een, die niet bewaard wordt.
> - Gebruik geen kale `is-af`: de werkbank geeft daar overal een lijn aan. Hier heet het `vz-af`.
> Bewaakt door `tests/lettertjes.test.js`.

> **De aanloop van de Druid: `public/js/aanloop.js`** (27 dec 2026). Vóór Wild Shape loop je mee in
> de pas van het dier, en worden je voetafdrukken de zijne.
> - `looppas.js` is de maat en weet niets van een scherm: `GANG` heeft per afdruk uit `sporen.js` een
>   rij stappen (links, rechts, of met alles tegelijk). Komt er een afdruk bij, dan hoort daar een
>   gang bij. Naast de maat telt half, dus je komt er altijd.
> - `GROND` heeft per omgeving een vloer. Een nieuw soort versiering wordt eerst los getekend en dan
>   neergelegd, anders zie je een naad waar het stuk zich herhaalt.
> - `loopMee()` geeft `true` of `false`; pas daarna gaat de gewone `/klassekracht` de deur uit.
>   Met *minder beweging* slaat het veldboek het lopen over.
> Bewaakt door `tests/looppas.test.js`.

> **Het liedboek van de Bard: `public/js/liedboek.js`** (26 dec 2026). Bardic Inspiration
> geef je door iemands lied te spelen op je instrument.
> - **De server maakt de noten** (`lib/liedboek.js`): `KLASSELIED` geeft elke class
>   een eigen melodie, toonladder en titel; de vingerzetting volgt uit de naam. Een sfeer zet
>   diezelfde melodie in een andere ladder, een `nr` maakt een andere melodie, en een class
>   die we niet kennen krijgt er een uit de naam. De Bard en het tafelscherm spelen dus
>   precies hetzelfde, elke avond. `playerKracht[c].liedboek` bewaart alleen wat de Bard zelf koos
>   (`instrument`, `liederen[doelId] = { sfeer, nr, noten? }`), route
>   `PUT …/klassekracht/liedboek`. Een noot is `[snaar 0-7, tellen 1-3, plek 0-2]`:
>   een plek lager is twee treden hoger (`graad()`, op de server en in `instrument.js`).
> - **Geven gaat langs de gewone actie `inspireer`**, pas na de laatste noot. Die actie draagt
>   `lied: true` en krijgt daarom geen eigen knop meer op het blad. Het bericht draagt `lied`,
>   en `inspiratieDie` onthoudt het, zodat het bij het gebruiken nog eens klinkt.
> - **De toegift** (`_toegift()`): tikte je het lied zelf uit, dan klinkt het nog een keer
>   achter elkaar vóór het slotakkoord. Niet na *Speel het voor me*.
> - **`instrument.js`** heeft per instrument een tekening en een klank, altijd met acht banen
>   (`BAAN`) en drie plekken per baan (`PLEK`). Een snaar is Karplus-Strong: ruis die rondloopt en elke ronde doffer wordt.
>   Een nieuw instrument is een regel in `INSTRUMENT`, een tekening in `TEKEN` en zijn id in
>   `INSTRUMENTEN` op de server.
> - `bijvullen` kan sindsdien ook een spell slot vragen (`slot: true`): Font of Inspiration.
> Bewaakt door `tests/liedboek.test.js`.

> **De inktrol van de Monk: `public/js/inktrol.js`** (26 dec 2026). Een techniek is een
> penseelstreek die je zelf trekt; een figuur van inkt voert hem daarna uit.
> - **`penseel.js` is de verf.** `haal()` trekt een streek als een bosje haren die elk op hun
>   eigen moment leegraken (`droog`), en dat geeft het "vliegend wit". `figuur()` bouwt de
>   Monk uit diezelfde halen, uit een houding in `STAND` (knieën en ellebogen volgen).
>   Dezelfde `zaad` geeft dezelfde haren, anders krioelt de inkt bij elk beeld.
> - **`TECHNIEK` in `inktrol.js` is de lijst**: per techniek de `halen` op een vel van 560 bij
>   360, en `film(t, i, n)` die zegt waar de figuur is. Alles volgt uit de tijd. Een nieuwe
>   techniek is een regel daar, een actie met `inkt: true` in `lib/klassekrachten.js` en een
>   tekst in `lib/inktrol.js`. Zo'n actie krijgt geen eigen knop meer op het blad.
> - **`maakVel(canvas)`** is het vel zelf; het tafelscherm gebruikt hetzelfde en trekt de halen
>   vanzelf (`vanzelf()`).
> - **Pas na de laatste haal gaat de gewone klassekracht-actie de deur uit.** Volgen is genoeg
>   (veertig eenheden naast de lijn mag); loslaten kost niets. *Oefenen* verstuurt nooit iets.
> - Een eigen naam per techniek staat in `playerKracht[c].inktrol[actie]`, route
>   `PUT …/klassekracht/inktrol`. Nieuw in de catalogus: Deflect Attacks, Redirect Attack,
>   Disciplined Survivor, Superior Defense en `tempHp` op een flits (Patient Defense vanaf 10).
> Bewaakt door `tests/inktrol.test.js`.

> **Je subclass kleurt je klassespel: `public/js/subklasse.js`** (27 dec 2026). Kleur,
> inkt en patroon komen uit `dobbel-subklassen.js`, dezelfde lijst als de dobbelstenen;
> daarbovenop heeft elk spel zijn eigen tekeningen.
> - **Waar wat staat.** Monk: `paden.js` (het landschap op de rol en de tweede kleur).
>   Druid: `cirkels.js` (vier plaatjes, op de maat van `natuur.js`, want ze steken over de
>   rand van het boek). Rogue: `sluiers.js` (mantel, hoofd, wapen, spoor). Bard en Artificer:
>   `COLLEGE` en `ATELIER` in `subklasse.js`. De martials krijgen een `vaandel()`, dat zich
>   uit het patroon van hun dobbelsteen tekent en dus nergens een eigen regel vraagt.
> - **Een nieuwe subclass** is een regel met `re` in de goede lijst. Zonder regel krijgt hij
>   de kleur van zijn dobbelsteen, en een zelfverzonnen subclass het gewone spel.
> - **Lees `pad`, niet `sub`.** `klassen[].sub` is er alleen als de subclass eigen krachten
>   heeft; `pad` is altijd wat er op het blad staat. Op het contactvel zag alles er goed uit,
>   op het echte scherm had alleen de Druid zijn stijl.
> - Een lied draagt `college`, want het tafelscherm speelt het ook af als een ander het gebruikt.
> - Geen `ctx.filter` om iets te kleuren: dat kent Safari niet. `was()` legt er een kleur over.
> Bewaakt door `tests/subklassen.test.js`.

> **De Eed van de Paladin: `public/js/eed.js`** (27 dec 2026). Een glas-in-loodraam per
> eed: licht vangen (Divine Smite), licht geven (Lay on Hands), de figuur wekken (Channel
> Divinity).
> - **Vier lagen.** `raam.js` is het glas (een eed is een regel in `EDEN`: kleuren, veld,
>   hoofd, wat hij vasthoudt), `licht.js` weet wat een gebaar is en niets van een scherm,
>   `kapel.js` tekent en klinkt, `eed.js` is het scherm eromheen en het tafelscherm.
> - **De figuur is een ledenpop**: per arm twee hoeken, en `G(rust, gebaar)` ertussen. Een
>   gebaar van je vinger is dus letterlijk zijn arm die omhoog gaat.
> - **Het licht is het raam zelf**, heel klein getekend en steeds groter en doorzichtiger
>   teruggelegd: gloed, bundels en vloer hebben zo altijd de kleuren van het glas.
> - Lay on Hands verstuurt pas bij *Geef*; `condities` in de body kosten 5 HP per stuk en
>   genezen niet (`lib/eed.js`). `mist` per partylid is waar het gebaar vanzelf stopt.
> - Opslag: `playerKracht[c].eed = { raam, wapen, woorden }`, route
>   `PUT …/klassekracht/eed`. Een leeg raam volgt de subclass (`eedVan()`).
> - **Een id mag maar één keer voorkomen per class, subclass meegeteld.** *Inspiring Smite*
>   heette ook `smite`, en `find()` gaf dan Divine Smite. Een toets loopt nu alles na.
> Bewaakt door `tests/eed.test.js`.

> **De Bron van de Sorcerer: `public/js/oerbron.js`** (27 dec 2026). Metamagic als
> gebaar: een bol vloeibare magie die je in tweeën trekt, wegschiet of laat zwellen.
> - **Drie lagen.** `gebaren.js` weet wat een gebaar is en niets van een scherm: het krijgt
>   punten en geeft voortgang en een *vorm* terug, dus een toets speelt het echt. `druppels.js`
>   tekent (metaballs in WebGL, met een gewoon canvas als terugval). `oerbron.js` is het
>   scherm. Een nieuw gebaar is een regel in `GEBAREN` met zijn `doe` erbij: dat is hoe de app
>   het voordoet, en waarmee *Doe het voor me* en het tafelscherm het uitvoeren.
> - **Je vinger maakt een gebaar tussen twee beelden in af**, dus `maakVeld` onthoudt zelf
>   (`gemeld`) of hij het al doorgaf. Vergelijken met het vorige beeld miste het altijd.
> - **`lib/oerbron.js` leest wat een optie met een spreuk doet** (`gevolg()`: 150 feet → 300
>   feet). Past het niet, dan is dat een opmerking. De tekst is SRD 5.2
>   (`bronnen/srd-metamagic.json`, `scripts/srd-2024/srd-metamagic.js`).
> - Opslag: `playerKracht[c].metamagic` (namen), extra in `meer.metamagic`, route
>   `PUT …/klassekracht/metamagic`. De server weigert wel wat je niet kent. Acties met
>   `oer: true` krijgen geen knop op het blad: Metamagic, Font of Magic en de Wild Magic Surge.
> - **De subclass is een patroon** (`AFKOMST` in `druppels.js`): schubben, wild, raderwerk,
>   aderen met tentakels. De kleur is die van de damage van de gekozen spreuk.
> - In de shader nooit `smoothstep` met de grenzen omgekeerd: dat mag een videokaart zelf
>   invullen. Gebruik `af()`.
> Bewaakt door `tests/oerbron.test.js`.

> **De jacht van de Ranger: `public/js/jacht.js`** (27 dec 2026). Hunter's Mark als
> jacht: kijk rond in een landschap, volg het spoor, houd je blik stil en brand je teken erin.
> - **Vier lagen.** `jachtveld.js` zijn de regels en weet niets van een scherm (een toets
>   speelt het echt: wie het spoor volgt vindt hem altijd, wie wild zwaait nooit).
>   `landschap.js` heeft de plekken en de silhouetten, `jagers.js` wat elke subclass aan zijn
>   boog hangt, `jacht.js` de camera en het scherm. De opmaak leunt op `.sd-` van het schaduwpad.
> - **Alles op de x-as is in "beelden"**: 1 is wat je tegelijk ziet. Diepte is niets meer dan
>   lagen die elk op hun eigen snelheid schuiven (`GANG`). Een nieuwe plek is een regel in `PLEK`
>   en zijn id in `PLEKKEN` op de server; een nieuw dier vaak alleen een rij maten in `VIER`.
> - **De naam kiest het silhouet** (`lijfVan()`, bovenop de woorden van `sporen.js`). Een dier
>   gaat voor "giant": een Giant Spider is een spin. Wat niets zegt loopt op twee benen.
> - **Drie acties in de catalogus** met `jacht: true`, dus zonder eigen knop: `mark`, `raak` en
>   `volg`. `nodig: 'mark'` zegt dat er een doelwit moet zijn, `ofSlot: true` dat het ook met een
>   spell slot mag als Favored Enemy op is (de duur volgt uit het slot, `lib/jacht.js`).
> - De plek en het zaad staan bij `actief['ranger.mark']`, dus het tafelscherm en een heropend
>   scherm tekenen hetzelfde landschap.
> - **Een doelwit ontwijkt je** (`S.streken`, twee of drie spanningen van je boog, en `prooi.sprong`): `sprong`, `duik`
>   of `schijn`, met als voorkeur wat bij het lijf past (`aardVan`). Na zijn laatste streek is hij buiten adem, en daarom
>   blijft hij altijd te vangen. Een nieuw lijf zonder regel in `AARD` springt.
> - **De boog zelf is een regel `boog` in `jagers.js`**: vorm (`w`, `b`, `m`, `krul`, `knik`), dikte (`d`), `nerf`, `pees` en
>   een `punt` uit `PUNT`; wat ontbreekt komt uit `VORM`. Alles wat aan de boog hangt volgt `boogPunt()`. Houd `w` onder .4.
> - Een `lijn` uit de dobbellijst mag donker zijn; wat moet gloeien neemt dan de `inkt`.
> Bewaakt door `tests/jacht.test.js`.

> **De rotswand van de Barbarian: `public/js/rots.js`** (27 dec 2026). In Rage gaan is een
> rotswand met de tekening van je pad stukslaan; raas je al, dan breek je er losse stenen mee.
> - **Drie lagen.** `rotsspel.js` zijn de scherven (een Voronoi-verdeling) en de woede, en weet
>   niets van een scherm: een toets slaat de wand echt om. `grot.js` heeft het gesteente en per
>   pad een `schilder`, `rots.js` het beeld, de klank en het scherm (opmaak: `.sd-` en `.kl-`).
> - **Eén tekening, twee keer gebruikt**: `schilder(c, t, l)` met `l` 0 is oker op steen, met 1
>   dezelfde figuur levend achter de wand. Een nieuw pad is een regel in `PADEN`.
> - **De grote Rage-knop opent de wand** (`window._rotsOpen`). Rage zelf houdt zijn eigen route;
>   de stand komt dus uit `/rage` en de klappen uit `/klassekracht`.
> - **In de catalogus**: `rots: true` (geen eigen knop), `bijRage` (gaat vanzelf mee als je in
>   Rage gaat), `metRage` (dooft met de Rage, in `_rageUit`), `buiten` (kan ook zonder Rage) en
>   `ofRage` (op? dan voor een use van Rage). Nieuw: Brutal Strike met zijn effecten
>   (`lib/rots.js`), en zeven paden uit oudere boeken. Een `flits` kent nu `perKeuze`.
> - Op tafel komen Rage en wat erbij hoort als losse berichten; `moment()` laat het tweede
>   aanschuiven bij het eerste.
> Bewaakt door `tests/rots.test.js`.

> **De klokkentoren van de Cleric: `public/js/klok.js`** (27 dec 2026). Elke Channel
> Divinity is een klok die je zelf luidt, met uitzicht op een kerkhof vol ondoden.
> - **Drie lagen.** `klokspel.js` is een echte slinger en weet niets van een scherm: een ruk
>   op het goede moment telt op, een ruk ertegenin remt, en pas hoog genoeg slaat hij aan (een
>   toets luidt hem echt). `toren.js` heeft de klok, de boog, het kerkhof en de ondoden,
>   `klok.js` het beeld, de klank en het scherm. De opmaak leunt op `.sd-` van het schaduwpad.
> - **Een domein is een regel in `TORENS`**: metaal, lucht, toon, teken en `weer` (wat de laatste
>   slag met de lucht doet; de beweging staat in `GANG`). Een onbekend domein krijgt de kleuren
>   van zijn dobbelsteen.
> - **Acties met `klok: true`** krijgen geen knop op het blad. Hoeveel slagen ze vragen staat in
>   `SLAGEN` in `lib/klok.js`; een domein vraagt er twee. Nieuw in de catalogus: Divine
>   Intervention (eigen bron), tien domeinen, en op een `flits` `rolt` voor een worp erbij.
> - **`soort: 'verdeel'`** geneest meer mensen voor één use: met `totaal` verdeel je een bedrag
>   (Preserve Life, `body.mensen = {id: hp}`), met `formule` krijgt elk een eigen worp.
> - De klank is een rij boventonen die niet netjes op elkaar passen (`DELEN`), met een kleine
>   terts erin: dat hoort je oor als "klok".
> Bewaakt door `tests/klok.test.js`.

> **Het schaduwpad van de Rogue: `public/js/schaduwpad.js`** (27 dec 2026). Sneak Attack
> als sluipspel: vind je doelwit in een donker doolhof, blijf uit zijn licht, sla toe van
> achteren.
> - **`sluipspel.js` zijn de regels en weet niets van een scherm.** Daardoor speelt een
>   toets het echt: een sluiper moet elk doolhof kunnen halen, en wie recht op de wacht
>   afrent moet meestal gezien worden. Dat laatste vond bij het bouwen een blinde wacht
>   (zijn kijkrichting was NaN) die er op het oog prima uitzag.
> - **Een doolhof met lussen** (`maakDoolhof`): met maar één weg kom je nooit achter
>   iemand. Een plek is `[x, y]` in vakjes, en `muur(x, y)` zegt of daar steen is. Kijken en
>   licht gebruiken allebei `straal()`, dus wat verlicht is, is precies wat hij ziet.
> - **Licht is een masker over een dagplaat**: `dagPlaat()` tekent de plek één keer
>   overdag, een donkere kopie ligt eronder. Een nieuwe plek is een regel in `PLEK`
>   (vloer, muur, schuilplek, eventueel een kamer) en zijn id in `PLEKKEN` op de server.
> - **Cunning Strike staat in `lib/schaduwpad.js`**: prijs, level, save, met de tekst uit de
>   SRD. De server trekt de d6'en van de worp af (`trucs` in de body) en weigert wat je
>   niet kent of kunt betalen; het effect zelf houdt de tafel bij.
> - *Meteen toeslaan* geeft dezelfde worp: een Rogue doet dit elke beurt. Pas bij het
>   toeslaan gaat er een verzoek de deur uit. Het tafelscherm speelt hetzelfde doolhof na.
> Bewaakt door `tests/schaduwpad.test.js`.

> **Het gevechtsscherm: `public/js/gevecht-scherm.js`** (30 dec 2026). De rij, de voet, het paneel van een deelnemer en het hele
> tafelscherm (`.vt-`). Het tekent alleen; de handelingen staan in `dm-panel.js`, het veld in `combat-canvas.js`.
> - **Wie samen aan zet is en wie daarna komt staat op één plek**: `beurtgroep()` en `naarBeurt()` in `beurt-regels.js`. Een groep
>   monsters op 0 wordt overgeslagen, een speler op 0 niet. Bij gelijke Initiative gaat de party voor (`_opVolgorde` op de server);
>   zonder die regel stonden twee kanten door elkaar en sloeg *Volgende beurt* iemand over.
> - **Conditions op het veld zijn penningen op de onderrand van het portret** (`_drawCondIcon`), dus de plaat met de naam wordt nooit hoger.
> - **Een vage deelnemer heeft geen `hp`.** Vraag altijd `isUit()`: geen getal is iets anders dan nul.
> - Het paneel staat er altijd, dus niets verspringt als je iemand aantikt. Wat de DM typt overleeft een hertekening (`oudPaneel`).
> **De kist: `public/js/buit.js`** (30 dec 2026). Eén soort kaart op drie plekken: tafel, telefoon en het venster van de DM
> (`.bu-`, het venster `.bv-`).
> - `_lootOpenbaar()` op de server geeft namen, portretten, claims en worpen aan alle drie. Een speler krijgt de voorwerpen pas als de
>   kist er staat, en de Boedel noemt niets zolang hij dicht is.
> - De kist gaat open met `POST /combat/loot/open` (tafelscherm); de telefoons volgen via `loot:open`. `lp.open` onthoudt het voor wie herlaadt.
> - **Iedereen gooit één d20**, en bij een gelijke hoogste worp kiest het lot. Opnieuw gooien overschreef de eerste worp, en dan stond de winnaar er met het laagste getal.
> - **`kist.js` tekent de kist zelf**, op een canvas en in echt 3D: `P()` brengt een punt naar het vlak en `draai()` klapt het deksel om zijn
>   scharnier. `stand(t, mimic)` is de hele beweging, `teken()` houdt niets bij. Een mimic is dezelfde kist met tanden, ogen en een tong, en
>   dicht mag je er niets aan zien. Verschuif je een moment in `stand()`, doe dat dan ook in `kistslot` en `kist` in `klanken.js`.
>   De sleutel, de tong en het gif volgen ook uit de tijd (`slot`, `gif`); de tong ligt in een gat in het gebit.
>   De oude foto en film (`public/assets/loot-kist*`) worden niet meer gebruikt.
> - Zonder afbeelding tekent `blauwdruk.js` het voorwerp; `WOORD` vertaalt Nederlandse namen. Een nieuw woord is daar een regel.
> Bewaakt door `tests/gevecht-en-buit.test.js`, `tests/loot-events.test.js` en `tests/combat.test.js`.

> **Een feature kan meer dan één wezen oproepen** (30 dec 2026). De benefit `{soort:'oproep', naam, vormen?}`: met `vormen` heet het
> aanbod naar de feature en kiest de speler in het oproepvenster. `naam` is altijd de eerste van de lijst, voor lezers die `vormen` niet
> kennen. Een meegeleverde feature (`soort: 'feature'` in `metgezellen.json`) krijgt zijn knop via `summons.vanFeature(naam)`.
> Elke gedaante draagt zijn eigen `statblok`; alleen een *variant* (Air, Land, Water) houdt dat van zijn wezen.
> Bewaakt door `tests/wezen-kiezen.test.js`.

> **Stijlen per campagne: `lib/stijlen.js`** (30 dec 2026). `meta.theme` is `default` (perkament), `noir` of `scifi`.
> Een stijl is geen tweede stylesheet maar een **vertaling** van `theme.css`: elke kleur gaat om op wat hij dóét.
> - **Schrijf gewoon perkament.** Nieuwe opmaak doet in elke stijl vanzelf mee, want `color` is tekst, `background` een vlak en
>   `border` een rand. Bruin wordt de grondkleur, goud het accent, rood, groen en blauw houden hun betekenis. Schrijf geen `[data-theme]`-regels.
> - **De server vertaalt** (`/stijl/<naam>/<vingerafdruk>/theme.css`) en bewaart het. `stijl-scherm.js` doet in de browser alleen wat
>   JavaScript zelf inkleurt: canvas, `style=""` en svg. Een campagne op perkament krijgt van dit alles geen regel.
> - **Wat echt papier is blijft licht**: zet zo'n klasse in `isPapier` (en in `PAPIER` als er een `style` in staat).
> - Een kleur in een eigen `--variabele`: de naam zegt de rol (`--…-vlak`, `--…-rand`, `--…-inkt`). Zonder zo'n naam telt hij als letter.
> - Een stijl ruilt ook iconen (`iconen`). Dat gaat via `icon()`; een kaal `#icon-…` in `public/js` doet niet mee.
> - **Een nieuwe stijl** is een regel in `STIJL`, een `.stijl-staal--<naam>` in `theme.css` en een ronde langs alle schermen.
> - Kiezen: Instellingen → Campagne, en de stap *stijl* in de wizard. Het blad en het campagneboek volgen (`drukwerk()`), altijd licht.
> Bewaakt door `tests/stijlen.test.js`, dat het contrast van de hele stylesheet narekent.

> **Het klassespel vanaf een klassekaartje: de kijkstand** (30 dec 2026). In het
> Heldenboek staat op elk class-kaartje een knop naar zijn eigen spel, en die
> werkt ook als je die class niet speelt — dat boek wordt vooral door de DM
> opengeslagen.
> - **Geen tweede stand.** `GET /klassekracht/kijk/:klasse` draait dezelfde
>   `_kkStand` op een wegwerpkopie van de dm-state met één verzonnen profiel
>   (deze class, level 20, niets verbruikt). Een kracht die er morgen bij komt
>   doet vanzelf mee. De Rage-stand gaat apart mee, want de rotswand leest die
>   uit `/rage` en gaat er zonder niet open.
> - **Welk spel bij welke class hoort wordt niet opgeschreven**: dezelfde
>   `DEUR`-regels van je eigen blad, losgelaten op die verzonnen stand, plus
>   `KAART_DEUR` voor de twee die je elders opent (Het Pact, de medaillekast).
> - **Een kijkstand schrijft nooit, en dat staat op één plek.** `api.js` houdt
>   alles tegen wat naar `characters/kijk` gaat: schrijven zegt het hardop,
>   lezen krijgt stil `{}`. Twaalf spellen hebben samen twintig plekken die
>   iets versturen; die poort per spel regelen vergeet je bij de dertiende.
> - **De stand wordt vastgehouden in het `bij`-object**, niet uit een
>   module-variabele gelezen: een spel houdt dat object zijn hele leven vast,
>   en anders keek je even later alsnog naar je eigen personage — met knoppen
>   die wél zouden schrijven.
> - De knoppen komen ná de tekening binnen (`_spelKnoppenVullen` in
>   render-vaardigheden.js vult `.vk-spel[data-klasse]`). Een class zonder spel
>   houdt een lege plek; géén knop die zegt dat er niets is.
> Bewaakt door `tests/klassespel-kijk.test.js`.

> **Jouw beurt: `public/js/beurt.js`** (28 dec 2026). In een gevecht staat alles wat een speler kan op één
> scherm: per Action, Bonus Action en Reaction zijn wapens, spells, krachten, features en drankjes.
> - **`beurt-regels.js` zijn de regels** en weet niets van een scherm (`beurtStand`, `spellsPerVak`,
>   `vakVanVoorwerp`, `klap`, en `ALTIJD` met wat iedereen kan).
> - **Wat een speler kiest is een daad** (`lib/daden.js`, `combat.daden`): `meld()` stuurt hem, krachten, voorwerpen en
>   Inspiration schrijft de server zelf bij. Een attack roll en de damage erna zijn samen één daad. In het verslag
>   (`gevecht.daden`) staat per speler wat en hoe vaak, zonder optelsom: de helft van de tafel gooit met echte stenen.
>   De worpen staan alleen in het log van de DM. Een speler krijgt zijn eigen daden, en `log` helemaal niet.
> - **De token is `portret()` in `combat-canvas.js`**: dezelfde `_drawCombatant`, dus een nieuw conditie-effect komt hier vanzelf.
> - **De wapens op het blad zijn dezelfde lijst** (`wapenLijst()`): daar beheer je ze met het potlood, gooien kan op beide plekken.
> - **Het scherm haalt niets op.** `renderMijnKarakter` legt klaar wat het binnenkreeg (`window._beurtBron`),
>   klassekracht.js en rage.js hun stand. Wil je er iets bij tonen, zet het dan in die bron.
> - **Een nieuwe klassekracht hoort in `TIJD`** onderaan `lib/klassekrachten.js`: wat hij van je beurt vraagt
>   (`kost` is iets anders, dat is de voorraad). Zonder regel valt een toets. Een nieuw spel hoort in `OPENT` en
>   `DEUR` in klassekracht.js; `_krachtInzet` opent het vanaf elk scherm.
> - Een vak gaat op slot door wat je koos (`dezeBeurt()`). Wat je zelf omzet wint en staat in `localStorage` bij het
>   nummer van je beurt, dus het vervalt vanzelf.
> - Een feature komt erin via `beurtFeatures()` in render-progressie.js: de tekens die de DM aantikte, anders de tekst.
> Bewaakt door `tests/beurt.test.js`.

> **De medaillekast van de martials: `public/js/medaillekast.js`** (26 dec 2026). Weapon
> Mastery als vitrine: per gekozen wapen een medaille, per class feature een gouden orde,
> en ernaast een oorkonde.
> - **`medaille.js` tekent de medaille.** `MASTERY` geeft elke property een lint (kleur en
>   streeppatroon), `MODEL` geeft elk wapen zijn eigen model: hoe hij hangt (`HANG`), welke
>   rand (`VORM`) en wat eromheen zit (`TOOI`). `ORDEN` doet dat voor de gouden orden, op
>   volgorde. Een nieuw wapen vraagt dus een regel in `MODEL`.
> - **`schets.js` tekent de slag uit met poppetjes.** (Voor class features: zie `schetsen.js`.) Alles volgt uit de tijd: `beeld(s, t)`
>   geeft de streken op moment `t`, `speelSchets()` zet ze op papier. Een houding is een regel
>   in `HOUDING` (knieën en ellebogen rekent `buig()` uit), het wapen is de omtrek van de
>   blauwdruk (`omtrek()`), en `wiebel()` is de onvaste hand. `manier()` zegt of een wapen
>   zwaait, steekt, vliegt of schiet.
> - **`wapens.js` heeft elk SRD-wapen als eigen tekening** in de vorm van `BOUW`, en
>   `blauwdruk.js` neemt ze over. `vormVan()` kijkt eerst naar de wapennaam, de langste
>   eerst. Een nieuw wapen is een regel daar, en werkbank en medaille kennen het allebei.
> - **De regels staan in `lib/medaillekast.js`**: hoeveel wapens per class (opgeteld bij
>   multiclass) en welke erbij passen. Buiten je class is een opmerking, geen weigering.
>   Opslag: `playerKracht[c].mastery` (namen), extra in `meer.mastery`, route
>   `PUT …/klassekracht/mastery`. `stand.medailles` hangt aan het personage, niet aan een class.
> - De teksten zijn SRD 5.2 (`bronnen/srd-masteries.json`, `scripts/srd-2024/srd-masteries.js`).
>   De orden komen uit `window.progressie.onderscheidingen()`, dus met de regels voor
>   bronteksten die daar al gelden.
> - **`kast-klank.js`** gebruikt de gereedschappen van `werkbank-klank.js` (`speel(recept)`),
>   en dus ook dezelfde geluidsschakelaar.
> Bewaakt door `tests/medaillekast.test.js`.

> **De schetsen van class features: `public/js/schetsen.js`** (27 dec 2026). Dezelfde
> tekenaar als bij de masteries, maar voor elke feature van alle 14 classes en alle 135
> subclasses, op een ondergrond van waterverf. Ze hangen in het venster van een feature (Heldenboek en
> Progressie) en op de gouden orden van de medaillekast.
> - **`schets.js` is de hand** (`speelVel()` weet niet wát hij tekent), **`schetspapier.js`
>   het gereedschap** (`papier(t)`: poppetje, zwaard, vlam, dobbelsteen, plus houdingen in
>   `H`), en `schetsen-vecht.js` / `schetsen-magie.js` zijn de lijst. Wat op elkaar lijkt
>   deelt een hele tekening: `hervul`, `boek`, `lijst`, `keuze`, `weerstand`, `worp`.
> - **Een nieuwe schets is een regel in die lijst**: van wie, hoeveel seconden, welke
>   klanken op welke tijd, en een functie. De opzet moet klaar zijn vóór 1,62 s: daar
>   begint de herhaling. Een `#` in de naam is een tweede feature met dezelfde naam.
> - **`vind(naam, ...wie)` kijkt naar naam én class of subclass**, want een zelfbedachte
>   class mag ook een "Evasion" hebben. Geen schets is geen blaadje.
> - Een venster speelt hem zonder geluid; pas een tik klinkt.
> - **De subclasses staan in `schetsen-sub.js`**: per subclass een blok in `ALLES`, per
>   feature een regel die een toneeltje uit `schetstoneel.js` kiest (`slaan`, `schenk`,
>   `spring`, `roep`, …). Een toneeltje regelt zelf zijn tijden en klanken; jij geeft de
>   uitleg en wat erin voorkomt (`DINGEN`, `WEZEN`, `STOF`). Uitleg hooguit 29 tekens.
> - **De uitleg staat onder de plaat** (`uitleg()`, op `ONDER`), nooit erop: daar tekent niets, dus daar
>   loopt niets doorheen. In de plaat alleen een roep of een getal. Schrijf *d6* of *dobbelsteen* en niet
>   "je die": dat leest als Nederlands. Wie vlucht (`bang`) rent het beeld uit.
> - **In het Heldenboek is de schets een eigen blad** van de opengeklapte tegel (`tegelHtml`, soort
>   `schets`). Boven de tekst zou hij de helft ervan kosten, want dat blad vervaagt onderaan.
> - **`waterverf.js` is de kleur**, op een canvas onder de lijntjes. `plaat()` schildert de
>   plek één keer (veel doorzichtige lagen van dezelfde, telkens anders ingedeukte vlek) en
>   bewaart hem; `kleur()` laat hem uitlopen en legt de kleren en gloed erop. Een plek is
>   een regel in `PLEK`, een subclass een regel in `DECOR`: plek, drie kleuren, kleding.
> - **Een nieuwe subclass** is dus een blok in `ALLES` en een regel in `DECOR`. Zonder die
>   regels krijgt hij geen schets, en een class feature de plek van de class.
> - **Species traits staan in `schetsen-species.js`**, en `schetsvolk.js` weet hoe een species
>   eruitziet: `huid`, `tak` (kleur per variant), `maat` en twee functies die `kop` en `lijf` bijtekenen. Het poppetje is dus zelf een Tabaxi of een Tortle; alleen de
>   held, een ander blijft een mens. Een trait die veel species delen (`DEEL`: Darkvision, Trance, …) is één
>   schets die in ieders gedaante speelt. **Een nieuwe species** is een regel in `VOLK`, een in `DECOR` en
>   een blok in `ALLES`. `vind` kiest eerst op de exacte naam, anders kreeg een Goblin iets van de Hobgoblin.
> - **Feats, Epic Boons en keuzes staan in `schetsen-feats.js`, spells in `schetsen-spells.js`** (28 dec 2026). Ze
>   horen bij geen class, dus de sleutel van een groepje is hun plek met drie kleuren (`decorBij()`). `van: ['*']`
>   is van elke class, ook een zelfverzonnen (ASI, Epic Boon, je subclass kiezen); die speelt op de plek van die class.
>   Een spell draagt de kleren van zijn school (`KLEED`). Een nieuwe feat of spell is een regel in een groepje.
> - **Een spell die er niet in staat krijgt er toch een**: `uitSpell()` leest damage, range en een paar woorden.
>   Vraag er daarom om met `schetsen.spellHtml(spell)` en niet met `bladHtml`.
> - In het spreukenboek kiest één knop wat er links ligt: afbeelding, cirkel of schets (`_sbBeeld()`). Een
>   gekloond canvas is leeg, dus `kopie()` in `omslaan.js` neemt de verf zelf mee als het blad omslaat.
> - Gloed ligt achter de figuren en wit onder hun kleren, anders verdwijnen ze in de plaat.
> - De masteries in `schets.js` gebruiken dezelfde verf, met de plek van je eigen subclass.
>   Je hoed komt uit dezelfde `HOED`-tabel; `medaillekast.js` geeft hem mee in `decor.hoed`, want
>   `schetspapier.js` leest `schets.js` en andersom zou een kring zijn.
> - **`schetsleven.js` geeft elke schets er vanzelf bij wat leven is** (28 dec 2026): ademen, knipperen, een jas die
>   naijlt, een aanloop en doorzwaai per houding (`doorschiet`, in `baan`), een camera die schudt bij `P.raak` en `P.knal`,
>   en per plek iets in de lucht (`LUCHT`, `WEER`). Een schets hoeft daar niets voor te doen. Alles volgt uit de tijd; na
>   afloop staat het verhaal stil en loopt alleen `leef` nog twaalf seconden door. Een nieuwe plek is ook een regel in `LUCHT`.
> - **De uitleg staat in een tekstbubbel** (`bel()`), met een staartje naar de held. Eindigt de zin op `?` dan is het een
>   wolkje, op `!` een ster.
> - **Elke vijand is iemand: `schetsvijand.js`** (28 dec 2026). Een schets zegt alleen "hier staat een vijand"; `tegenVan(naam, plek)`
>   kiest wie dat is, uit `WAAR` (per plek een paar) of uit `VAST` als de naam het al zegt (Undead, Person, Beast). De keuze hangt aan de
>   naam en blijft dus gelijk. Een vijand heeft dezelfde vorm als een species in `VOLK` en houdt altijd zijn rode tuniek. Eén vast
>   wezen tekenen kan met `als: 'skelet'` in `P.pop`. `geel` en `blauw` zijn potloden, geen verf: in `vlak()` heet geel `goud`.
> - **Teksten pas je aan in Excel.** `python3 scripts/schets-teksten.py maak` speelt elke schets af en schrijft op wat er
>   verschijnt; `lees <bestand> --schrijf` zet *Jouw tekst* in `schetsteksten.js`. Die wint van de tekst in de schets en hangt
>   aan de oorspronkelijke zin: verander je die in de code, dan vervalt de eigen tekst.
> Bewaakt door `tests/schetsen.test.js` en `tests/medaillekast.test.js`.

> **Kanon en harnas op de werkbank: `public/js/geschut.js`** (27 dec 2026). De Eldritch
> Cannon van een Artillerist en de Arcane Armor van een Armorer. Geen Magic Item Plan: ze
> tellen niet mee, liggen niet in de Boedel en staan in `playerKracht[c].werkbank.eigen`.
> - **De regels staan in `EIGEN` in `lib/werkbank.js`**: vormen, HP, hoeveel er mogen staan,
>   en per actie een formule plus de naam van zijn film. Iets nieuws is daar
>   een regel bij, een tekening in `geschutBouw` en een film in `VUUR`.
> - **`maaksels.js`** heeft wat leeft of drupt: Steel Defender, Reanimated Companion en
>   Experimental Elixir. De companion is een bouwdoos (`vorm` is `gaunt+moist`), de d6 van
>   een gratis elixer valt op de server. `rust` in `EIGEN` zegt welke rust iets opruimt,
>   `max` hoe vaak per Long Rest (`eenmalig['artificer.<id>.<actie>']`), `heelt` wie er HP
>   krijgt en `bijNul` wat er vanzelf volgt.
> - **Een route voor alles** (`POST …/werkbank/eigen`, `doe`: bouw, vuur, hp, weg). De server
>   gooit, zodat tafel en speler hetzelfde getal zien.
> - **Op de client is zo'n ding een plek, geen naam**: `_plan` is dan `~0`, `~1` of `~nieuw`.
> - Een kanon houdt het een uur vol, dus ook een Short Rest haalt hem weg (`eigenRust`).
> - `VUUR` tekent op de maat van de blauwdruk: verzet je de loop, verzet dan ook de monding
>   (98, -30). Elke film heeft een klank met dezelfde naam in `werkbank-klank.js`.
> Bewaakt door `tests/werkbank.test.js`.

> **De werkbank van de Artificer: `public/js/werkbank.js`** (26 dec 2026). Replicate
> Magic Item als tekentafel: plannen in een rek, een blauwdruk, manometers eronder.
> - **`blauwdruk.js` tekent elk voorwerp uit losse onderdelen.** `VORM` kiest op woorden
>   in de naam (de volgorde telt: "Robe of Eyes" is een mantel), `BOUW` geeft de
>   onderdelen met hun materiaal en de kant waar ze vandaan komen. Zonder `is-af` is het
>   lijnwerk, mét `is-af` heeft het kleur, met `is-los` ligt het ernaast. De drie films
>   (bouwen, leegtrekken, ombouwen) zijn alleen die klassen in een andere volgorde, en het
>   tafelscherm speelt dezelfde. Een nieuwe vorm is een regel in `VORM` en in `BOUW`.
> - **Een gebouwd voorwerp is een gewoon kaartje** (`wb_<charId>_<plan>`) in de Boedel, dus
>   charges, attunement en weggeven werken vanzelf. `playerKracht[c].werkbank` houdt alleen
>   bij welke plannen je kent en wat je bouwde. Wat nergens meer ligt telt niet mee
>   (`_wbStand`), dus terugnemen door de DM hoeft niemand te melden.
> - **Weg is van de party, niet uit de kast.** Verdwijnt een voorwerp, dan gaan eigenaar,
>   charges en attunement weg en wordt het kaartje verborgen; bouw je het opnieuw, dan
>   staan de afbeelding en tekst van de DM er nog.
> - **Wat iets laat verdwijnen vraagt eerst**: de server geeft 409 met `verdwijnt`, de
>   client vraagt het en stuurt `toch: true`. Hoeveel je er per Long Rest bouwt telt de
>   app wel, maar houdt hij niet tegen.
> - `bronnen/artificer-plannen.json` heeft alleen namen en getallen
>   (`scripts/srd-2024/artificer-plannen.js`); de tekst komt uit `srd-magic-items.json`.
>   `PAST` in `lib/werkbank.js` zegt welke wapens bij een plan horen.
> - **Bouwen doet de speler zelf** (`_zelf()`): `/bouw` met `proef: true` loopt alles na
>   zonder iets te bewaren, de onderdelen worden op hun plek getikt of gesleept, en pas
>   daarna gaat de echte `/bouw` de deur uit. Halverwege stoppen kost dus niets, en het
>   tafelscherm weet nog van niets. Een tik pakt het dichtstbijzijnde onderdeel; de
>   luisteraars hangen aan het vel en niet aan de `<svg>`, want een onderdeel dat buiten
>   het kader zweeft vangt daar geen tik.
> - **`rang()` in `blauwdruk.js` is de zeldzaamheid als trede** (0 Common, 4 Legendary):
>   de gloed, het goud vanaf Rare, de sterretjes en de lengte van het slotakkoord volgen
>   er allemaal uit. De css toont de gloed pas als élk onderdeel `is-af` heeft.
> - **`_hussel()` legt de onderdelen bij elke bouw ergens anders neer** (`--dx`, `--dy`,
>   `--draai`): het toeval mag hier, want de tekening zelf verandert niet. `_passend()`
>   krimpt daarna tot alles binnen het vel ligt.
> - **De stempel** is de naam van de maker plus het model (Alpha, Beta, Gamma…): de
>   hoeveelste keer je dit plan bouwt, geteld in `werkbank.modellen`. Hij is gewone tekst over het
>   vel heen (`stempelHtml`), want svg-tekst wordt op een telefoon te klein.
> - **`werkbank-klank.js` maakt het geluid** zonder bestanden. `MAT` zegt per materiaal
>   welke tonen er klinken en hoe lang; komt er een materiaal bij, dan hoort daar een regel
>   bij. `klank()` vervalt als de browser nog geen geluid toelaat (hij komt nooit later
>   alsnog). Een vak met `data-stil` beweegt zonder te klinken. Meet een nieuwe klank met
>   een `OfflineAudioContext`: de eerste versie was op een telefoon nauwelijks te horen.
> Bewaakt door `tests/werkbank.test.js`.

> **Het veldboek van de Druid: `public/js/veldboek.js`** (25 dec 2026). Dé plek voor
> Wild Shape: kiezen, ruilen, vergeten en veranderen. De aanvinklijst en het
> keuzepaneel in `klassekracht.js` zijn weg, en een actie met `vormen: true` krijgt
> geen eigen knop meer naast *Veldboek* (twee knoppen voor hetzelfde).
> - Kaft, bladzijden en omslaan zijn van het spreukenboek (`sb-`), `vb-` is wat hier
>   anders is. Namen staan in Kalam: dit boek schrijf je zelf.
> - **De server beslist, het boek toont.** `_beesten()` levert `beeldId` en `focus` mee
>   (Heldenboek wint van bestiarium, zelfde volgorde als `_beestBeeld()`);
>   het statblok komt uit `GET /bron/beesten`; bewaren gaat via `klassekracht/vormen`.
> - **`inkt(canvas, {van, naar})`** laat één beeld uitlopen in een ander: een klein
>   veld met per punt het moment waarop de inkt er is (`inktVeld`).
> - **`wisselMoment()`** is het moment op je eigen scherm én op tafel (daar met `wie`):
>   één wervel, één klap op `--knal`, en alles erna heeft dat als vertraging.
> - **Het maximum is een verschil, geen getal** (`playerKracht[c].meer = {bekend, cr}`),
>   zodat het meestijgt met het level. `wildshape.regel` zegt wat de PHB geeft. Wat je
>   al kent blijft staan als het maximum eronder zakt.
> - **`waarden()`** zegt per getal van wie het is (`van: 'dier'|'jij'`), voor het boek én
>   voor de strook op je blad. Groen is het dier, blauw ben jij.
> - **`natuur.js`** schildert mos, modder en de aquarelrand één keer op een canvas en
>   zet ze als `--n-…` op `<html>`; een bladzijde die omslaat kost dus niets extra.
> - **`lint.js`** is de boekenlegger van beide boeken; elk boek geeft een eigen naam mee,
>   want een `url(#…)` wijst naar het eerste element met dat id.
> - **`sporen.js`** kiest de afdruk op woorden in de naam (Engels en Nederlands), en
>   anders op Speed. Geef de breedte van de strook mee, dan wordt er niets afgesneden. De volgorde van `WOORDEN` telt: "Wolf Spider" is een spin.
> Bewaakt door `tests/veldboek.test.js` en `tests/klassekracht.test.js`.

> **Lange & korte rust (party-breed, cinematisch).** DM triggert via het rust-paneel (`dm-panel.js`,
> rond de oude maanknop): **Lange rust** / **Korte rust** + locatie-toggle **Veld / herberg**. Endpoints:
> `POST /party/long-rest` (HP→max, slots, item-charges, Hit Dice allemaal terug; bij herberg `overnachtingPrijs` p.p.
> afschrijven + `2×spelers` entiteit-roddels onthullen via `flavourUitgesproken`), `POST /party/short-rest`
> (shortRest-items + Warlock pact-slots; Hit Dice interactief), `POST /characters/:id/spend-hit-die`,
> `GET /characters/:id/hit-dice`. Server emit `party:rest` → `socket-client.js` → `window._rustCinematic`
> (fullscreen overlay, nacht/maan vs. kampvuur). **Hit Dice afgeleid** uit klasse+level (incl. multiklasse) via
> `CLASS_HIT_DIE`/`_hitDicePool` (server) + `_clientHitDicePool` (app.js); verbruik per dobbeltype in
> `dmState.playerHitDice[charId].spent`. Het oude handmatige `hitDie`-tekstveld op de sheet is vervangen door
> een afgeleide dots-weergave (alleen fallback voor onbekende klassen). Herberg-config kreeg `overnachtingPrijs`.
> **Sfeer-uitbreidingen:** (1) lange-rust-overlay toont de **actuele maanfase** (`_moonPhase`/`_moonSvg` in app.js,
> SVG-terminator uit de datum). (2) **Backdrops** per scenario via `meta.rust` (`veldBackdropId`,
> `korteRustBackdropId`; herberg hergebruikt `meta.herberg.backdropId`) — `_rustBackdrop()` server-side, overlay toont
> ze via `.rust-cinematic--has-bg` + `--rust-bg`. Ingesteld in de Rust-sectie van het herberg-paneel (`PUT /meta/rust`).
> (3) **d100-rustgebeurtenis** bij lange rust: `_rolRustGebeurtenis()` rolt de in `meta.rust.eventTableId` gekozen
> **weighted** tabel; een regel kan een valuta-token bevatten dat automatisch verrekend wordt — formaat
> `1-5: tekst {+3kn}` (of `{-1fl}`, optioneel `{+2kn @party}`); standaard treft het een willekeurige speler,
> `@party` iedereen. **Per speler**: bij een lange rust rolt elke speler een eigen voorval (eigen tekst + eigen
> valuta op zichzelf); de speler ziet in de overlay alleen zijn eigen regel, het tafelscherm (display) een lijst van
> allen. Payload: `perPlayer[charId].gebeurtenis` + platte `gebeurtenissen[]` voor display/DM. **Aparte tabel per locatie**: `meta.rust.veldEventTableId` (buiten) en `herbergEventTableId`
> (binnen); `eventTableId` is een fallback. De campagne heeft twee md-bronnen omgezet naar tabellen
> `tbl_rust_wildernis` + `tbl_rust_herberg` (conversiescript-patroon: md-rij `| 01-02 | **Naam** | Beschrijving | \`+6 knakers\` |`
> → `1-2: Naam — Beschrijving {+6kn}`; munt-namen florinde/knaker/centeling → fl/kn/cl). (4) **Tabletmodus**: op het gedeelde scherm (`_isDisplayMode`, geen `characterId`) toont de overlay
> een party-brede variant zonder per-speler-knoppen.

> **Gevechtsregie: een begin, een midden en een einde** (1 nov 2026). Vijf
> momenten op het tafelscherm, getekend door **`public/js/gevecht-regie.js`**
> (side-effect import) en bepaald door de server (`routes/api.js`, zoek op
> *Gevechtsregie*). Alles wat bijgehouden moet worden staat in `combat.regie`
> (`start`, `momenten`, `doodsstrijd`, `voorstel`, `vraag`, `lairNu`,
> `lairVorige`) — en `_combatVoorSpeler` haalt `regie` en `lair` eraf, want daar
> staan Lair Actions in die de DM nog niet koos. Een speler krijgt alleen
> `lairAan: true`.
> - **Opening** — `POST /combat/start` stuurt `gevecht:opening` naar de
>   display-room (`_openingVoor`: party, vijanden gegroepeerd op naam zonder
>   volgnummer, nooit de encounternaam — dat is een werktitel).
> - **Lair Actions** — `encounter.lair.regels` (één per regel, `_lairUit`),
>   meegenomen bij het laden van de encounter. `_lairCheck(combat, vorige)` zet
>   `regie.lairNu` op initiative 20 *verliest gelijke stand*: een beurtwissel
>   van ≥20 naar <20, of het begin van een ronde waarin niemand 20 haalde; één
>   keer per ronde. De DM kiest (`POST /combat/lair` `{index|tekst|overslaan}`),
>   pas dan gaat `gevecht:lair` naar tafel. Dezelfde regel twee rondes achter
>   elkaar wordt gemarkeerd, niet geweigerd.
>   **Een lair leest in vier vormen** — `{regels}`, een kale array, een platte
>   string met een regel per regel, en strings bínnen `regels`. `_lairUit()`
>   doet dat op de server, `_lairBron()` in `dm-panel.js` sinds 24 nov 2026 ook
>   in de editor: die las alleen `regels`, en toonde dus nul regels bij een
>   encounter waar het gevecht er twee afvuurde — waarna de eerste opslagbeurt
>   ze stil wiste.
> - **Death saves** — `_doodsstrijdUit(prev, cur, body)` leidt uit het verschil
>   af: `neer`, `succes`, `faal`, `stabiel` (2 successen → 0/0 mét Unconscious,
>   zo schrijft het DM-paneel het weg), `dood`, `op`. Dat gaat als
>   `gevecht:doodsstrijd` naar tafel; `stabiel` zet `c.stabiel` (weg bij `op`,
>   `neer` of `faal`). De DM-knoppen **20** (1 HP, `nat20: true` — een vlag voor
>   dat ene moment, de server gooit hem er meteen af) en **1** (twee failures).
>   Het tafelscherm leidt de blijvende rode rand + hartslag af uit het gevecht
>   zelf (`_stervenden`), dus ook na een herladen.
> - **How do you want to do this?** — valt een monster op 0 terwijl een speler
>   aan zet is, dan zet de server `regie.voorstel`; de DM drukt *Vraag het*
>   (`POST /combat/hwywtdt` `{doelId, characterId}`), en `gevecht:hwywtdt` gaat
>   via `_naarSpeler()` naar **alleen de sockets van dat personage** (alle
>   tabbladen, niet `playerSockets`). Antwoorden: `POST
>   /combat/hwywtdt/antwoord` `{id, tekst}` door die speler of door de DM (die
>   typt wat er hardop gezegd werd); leeg = zonder woorden, `annuleer` = intrekken.
>   Tafel krijgt `gevecht:hwywtdt:display` met `fase` vraag/antwoord/stil/weg.
>   **Een tafelscherm dat midden in een gevecht opstart haalt de stand in.**
>   `combat:updated` voedt twee consumenten — `dmPanel.onCombatUpdated` én
>   `_gevechtRegie.onCombat` — maar bij het **opstarten** ging alleen de eerste
>   mee, en dus kwam de rode rand met de hartslag van iemand op 0 HP er niet op
>   (gemeten 25 nov 2026). `window._displayGevechtInhalen()` in `app.js` is nu
>   de enige plek die hem ophaalt en levert aan allebei. Let op de **twee
>   ingangen**: `?display=1` loopt via `_displayModeAan`, maar een scherm dat al
>   op tafel lag en gewoon herlaadt leest zijn stand uit `localStorage` en komt
>   alleen langs `_initDisplayMode`. Bewaakt door
>   `tests/tafelscherm-gevecht.test.js`.
> - **Afloop** — `DELETE /combat` stuurt eerst `gevecht:afloop` (`_afloopVan`)
>   en dan pas het lege gevecht. Alleen wat de app weet: rondes, minuten, wie er
>   tegenover stond, wie viel of opstond, de beschrijvingen en het aantal Lair
>   Actions. **Geen schadetotalen of crits**: er wordt aan tafel gedobbeld. Het
>   verslag in het Logboek (`_gevechtVerslag`) krijgt `duurMin`, `momenten` en
>   `doodsstrijd` erbij.
> - **Canvas** (`combat-canvas.js`): bij een nieuwe ronde dimt het beeld en zegt
>   `_verteller()` hoe het ervoor staat, afgeleid uit `_hpFrac` (dus ook met vage
>   HP); en `_cameraTransform()` zoomt bij een beurtwissel 2,5 s in op de actieve
>   token — **alleen op het tafelscherm**, want bij DM en speler wordt er op het
>   canvas geklikt. Niet naar het midden trekken: dan schuift de kale rand in beeld.
> Klanken: `soundManager.regieKlank(soort)`; eigen bestanden via Momenten →
> `gevechtOpening` en `genadeslag`. Bewaakt door `tests/gevecht-regie.test.js`.
> **Ronde 2 (2 nov 2026): overgang, omgevingseffecten, genadeslagen.**
> - **Overgang** vóór de opening: drie witte flitsen en een raster tegels
>   (16×9) dat in een patroon zwart wordt. Elk patroon is alleen een
>   volgorde (`_PATRONEN` in `gevecht-regie.js`: spiraal, balken, cirkel,
>   scherven, vegen) die per tegel een `--d` oplevert. Per encounter
>   `overgang` (`_OVERGANGEN` op de server; leeg = willekeurig, `geen` = uit).
> - **Omgevingseffecten** — **`lib/omgeving.js`** is de catalogus: elf vijandige
>   presets (aardbeving, storm, stijgend water, aftellen, vlammen, giftige nevel,
>   vallende stenen, ijzige wind, fluisterstemmen, duisternis) en vier gunstige
>   (heilig licht, helende bron, beschermend altaar, zegen) plus `eigen`. Een
>   regel = `{preset, tekst, soort, save:{ab,dc}, schade:{worp,type,half},
>   conditie}` of bij gunstig `{gunst:{thp,heal,conditie,resistance}}`, en
>   `rondes` bij een aftelling. `regelUit()` normaliseert (een kale tekst wordt
>   `eigen`, dus oude Lair Actions blijven werken); de editor vult bij het
>   kiezen van een preset alles in, dus wat opgeslagen staat is volledig.
>   Een Lair Action of het regieblok **`[!omgeving]`** in een akte gaat via
>   `_omgevingStart()`: tafel krijgt `gevecht:lair` (met `samenvatting` en een
>   `fx` uit `lib/display-fx.js`), en heeft de regel mechaniek dan staat er een
>   **effect** in `dmState.omgevingEffect` met vooraf gerolde getallen en de
>   doelen. Dat gaat alleen naar DM-sessies (`_naarDM`, event
>   `omgeving:effect`). De DM tikt per doel aan wat er gebeurde en
>   `POST /omgeving/effect/uitslag` past het toe: in een gevecht op de tokens
>   (Temporary HP eerst, death saves bij 0, conditie bij mislukt, een
>   Concentration-prompt), daarbuiten op `playerHp` (condities niet: die hebben
>   daar geen token). De uitslag gaat als `omgeving:uitslag` naar tafel.
>   **Aftellen**: `combat.regie.aftellen` gaat elke nieuwe ronde één omlaag
>   (`_aftellenTik` in `PUT /combat`), tafel krijgt `omgeving:aftellen`, en op
>   nul start het effect alsnog. Routes: `GET /omgeving/presets`,
>   `GET|POST /omgeving/effect`, `POST /omgeving/effect/uitslag` (alle DM).
>   Nieuwe conditie **`resistance`** (icoon `shield-check`).
> - **Genadeslagen** bovenin het Logboek (`_genadeslagenHtml` in
>   `render-archief.js`): afgeleid uit `gevecht.momenten` van de zichtbare
>   verslagen, geen tweede opslag. Momenten dragen sindsdien `spelerBeeld` en
>   `doelBeeld`.
> Bewaakt door het tweede `describe`-blok in `tests/gevecht-regie.test.js`.
> **Valkuil:** een laag die met `_laag(id)` hergebruikt wordt mag bij het
> weghalen zijn id niet houden — anders pakt het volgende moment het stervende
> element en haalt de verwijdertimer het nieuwe weg (`_weg` haalt het id er
> meteen af; flitsen zijn altijd een nieuw element).

> **Klassekrachten — de andere klassen** (31 okt 2026). Na Rage kreeg elke klasse
> zijn eigen kracht, maar niet als twaalf losse systemen: **`lib/klassekrachten.js`**
> is één catalogus waarin elke klasse zijn **bronnen** (`max(lvl, profiel)`,
> `kort(lvl)` → wat een Short Rest teruggeeft) en **acties** beschrijft. Een actie
> heeft een `soort`, en die soort bepaalt wat de server doet: `flits` (verbruiken
> en tonen), `genees` (rollen of een bedrag, afgetopt op het maximum, op de token
> én het blad), `worp` (schade die vaststaat zodra je hem aankondigt: Sneak
> Attack, Eldritch Blast per straal, Divine Smite op een gekozen slot), `actief`
> (een toestand met conditie op je token of die van het doelwit: Wild Shape,
> Hunter's Mark, Innate Sorcery), `inspiratie` (Bardic Inspiration bij een
> ander), `slots` (Arcane Recovery binnen een budget, Magical Cunning de helft
> van je pact-slots), `herstel` (Uncanny Metabolism, één keer per lange rust) en
> Font of Magic (`slot-maken`/`slot-smelten`). **Een nieuwe klassekracht is een
> regel in de catalogus**, geen route.
> Server: `GET/POST /characters/:id/klassekracht` (`{klasse, actie, doel, bedrag,
> tekst, keuze, slot, slots}`), `/klassekracht/einde`, `/inspiratie/gebruik`;
> opslag in `dmState.playerKracht[charId]` (`bronnen`, `eenmalig`, `actief`) en
> `dmState.inspiratieDie[charId]`. Slots gaan via `_slotsVoorSpeler` en alleen
> `used` wordt geschreven. Rusten: `_kkRust()`. Einde gevecht beëindigt wat aan
> het gevecht hing (`eindeBijGevecht`, of een doel dat een vijand was); Wild Shape
> blijft.
> Client: **`public/js/klassekracht.js`** tekent het blok (`#kracht-blok`) puur uit
> wat de server stuurt — welke knoppen, wat het kost, waarom iets grijs staat — en
> opent een klein paneel onder de knoppen voor wat een kracht nodig heeft.
> Tafelscherm: `klasse:display` (alleen de display-room) → een moment per thema,
> met `THEMA` (twee kleuren, een deeltje uit de sprite, een figuur:
> stralen/golven/snelheid/cirkel/haal/penseel/vizier/bundels) en een klank per
> thema (`soundManager.klasseKlank`). Merktekens delen de hoek met Rage
> (`#rage-merken`). Drie nieuwe condities: `wild-shape`, `hunters-mark`,
> `innate-sorcery`. Bewaakt door `tests/klassekracht.test.js`.
> **Bastion fase 2 — voorvallen en verdediging** (15 nov 2026). Twee dingen
> erbij, en allebei met dezelfde grens: wat in de Dungeon Master's Guide staat
> leveren we niet mee, dus de app bouwt de machinerie en de DM vult hem.
> - **Een voorval bij een turn.** Stond een special facility op `maintain` of
>   bleef er een zonder order, dan is er die week niemand die oplet en rolt er
>   één voorval uit `meta.bastion.eventTableId` — een tafel van de campagne
>   zelf, zoals bij de rust. Het komt in `log[].voorval` en gaat als
>   `bastion:voorval` naar de **display-room** (niet naar de spelers), waar het
>   dezelfde perkamentweergave krijgt als een voorleestekst.
> - **Verdedigers en een aanval.** `bastion.defenders` houdt de DM zelf bij —
>   hoeveel een Barrack geeft staat in de DMG en dat getal hebben we niet;
>   `bastionRegels.defenderBronnen()` wijst wél aan wélke facilities er volgens
>   hun eigen werking geven. `POST /bastion/aanval` rolt
>   `instellingen.aanvalStenen` d6 (vier met `bastion.muren`, een vinkje en
>   géén facility — de catalogus kent geen Defensive Walls) en bewaart ze als
>   `log[] {soort:'aanval'}`; `PUT /bastion/aanval` schrijft er de uitslag bij.
> Bewaakt door het derde `describe`-blok in `tests/bastion.test.js`.

> **Bastion fase 3 — wat een turn oplevert** (15 nov 2026). Eén mechaniek in
> plaats van drie uitzonderingen: bij het afronden van een turn draagt elke
> order een `opbrengst` met **geld, een voorwerp, verdedigers en naar wie**.
> - Geld gaat langs `_deductCurrency` met een **negatief** bedrag, dus de
>   gedeelde beurs wint vanzelf als die aanstaat. Een minteken in de invoer
>   (`-5 fl`) betekent dat het kóst — dat is Recruit. Let op: `parsePrijs()`
>   leest alleen cijfers, dus dat teken wordt er vóór het parsen afgehaald.
> - Een voorwerp belandt via `_eigendomErbij` echt in de boedel; de client
>   stuurt alleen een `itemId` dat hij in `entities.voorwerpen` terugvond, dus
>   er komt nooit een regel in de boedel die nergens naar wijst.
> - Verdedigers tellen op bij `bastion.defenders`.
> **Bastion, de restpunten uit het plan** (19 nov 2026). Drie dingen die
> `docs/voorstel-bastion.md` noemde maar die nog niet gebouwd waren:
> - **Een eigen plaat per facility** (`f.beeldId`, via de gewone mediakiezer).
>   De rest van de app is beeld; een bastion van alleen tekstkaartjes was de
>   uitzondering. De plaat ligt áchter het kaartje met een sluier erover.
> - **Bouwen kost geld en tijd.** `POST /bastion/facilities` neemt `kost`,
>   `nachten` en `betaler`; het geld gaat langs `_deductCurrency` en de
>   facility draagt `bouwKlaarOp` (in lange rusten, net als de turn). Het
>   antwoord rekent `inAanbouw` en `nachtenTeGaan` uit. Allebei leeg = het
>   gedrag van ervoor.
> - **Empower** rolt **twee** voorvallen in plaats van één; de DM kiest met
>   `PUT /bastion/voorval`. Wat Empower in de DMG doet leveren we niet mee —
>   dit is de vorm die bij deze app past: de app biedt aan, de DM beslist.
>
> Hoevéél een Trade of Craft opbrengt staat in de DMG en vult de DM in; de app
> doet het rekenwerk en de administratie. `dm-state.json` wordt in de
> turn-route apart weggeschreven — geld en bezit staan daar, niet in
> `bastion.json`.

> **Nagerekend tegen SRD 5.2** (24 nov 2026). De hele catalogus is naast
> `bronnen/srd-features.json` gelegd — dat ís de 2024-tekst, dus dat kan zonder
> te gokken. Klopten: alle bronnen (Channel Divinity 2/3/4 op 2/6/18 bij de
> Cleric en 2/3 op 3/11 bij de Paladin, Wild Shape 2/3/4 op 2/6/17, Second Wind
> 2/3/4 op 1/4/10, Focus Points = level met een korte rust die alles teruggeeft,
> Lay on Hands 5×level op een lange rust, Favored Enemy 2/3/4/5/6 — in 2024 heet
> de Ranger-feature zo en niet "Hunter's Mark"), de dobbeltrappen (Bardic
> Inspiration d6/d8/d10/d12 op 1/5/10/15, Martial Arts op 1/5/11/17), Divine
> Spark 1/2/3/4 d8 op 1/7/13/18 plus je Wisdom, Arcane Recovery ceil(level/2)
> tot niveau 5, en Flurry die op 10 drie slagen wordt.
> **Twee dingen waren 2014 gebleven, allebei bij de Paladin:**
> - Divine Smite had een plafond van **5d8**. Dat stond zo in 2014 ("to a
>   maximum of 5d8"); in 2024 is het een spreuk van level 1 die 2d8 doet plus
>   1d8 per slotniveau erboven, zónder bovengrens.
> - **Paladin's Smite** ontbrak: vanaf level 1 mag je Divine Smite één keer per
>   lange rust casten **zonder slot**. Dat is nu een eigen bron met een eigen
>   knop, zodat je ziet of je hem nog hebt.
> Bewaakt door het blok *Paladin — smite volgens 2024* in
> `tests/klassekracht.test.js`.

> **Dobbelstenen die echt rollen: `public/js/dobbel3d.js`** (25 dec 2026). De app
> bepaalt de uitslag, zoals altijd; dit bestand laat hem zien. De worp wordt vooraf
> uitgerekend met echte zwaartekracht, we kijken welke kant boven komt, en leggen
> dan het gerolde getal op die kant (`draaiingen()`: de vorm is symmetrisch, dus
> alleen de cijfers verhuizen). Zo is de beweging echt en liegt het beeld nooit.
> Eén ingang, `gooi({worp, bak, kleur, soort, klaar})`, voor het paneel, de grote
> worpkaart en het spreukenboek. Geeft hij `false` (een d3, meer dan twintig
> stenen, "minder beweging"), dan valt de aanroeper terug op zijn eigen weergave:
> **nooit een halve worp tonen**. De uitslag hangt aan een timer en niet aan het
> tekenen, want een tabblad op de achtergrond tekent niet. Een nieuwe worp maakt de
> vorige eerst af; schrijf je iets op het scherm, doe dat dus ná `gooi()`.
> - **Een steen per class en subclass.** `STIJLEN` in `dobbel3d.js` heeft de
>   classes, `SUB` in `dobbel-subklassen.js` één regel per subclass (materiaal,
>   inkt, patroon, lijn). De **rand is van de class, de binnenkant van de
>   subclass**. Een zelfverzonnen subclass krijgt de steen van zijn class. Komt er
>   een subclass bij in `bronnen/`, dan valt de toets om tot hij een regel heeft.
>   `dobbel-subklassen.js` staat in `app.js` vóór `dobbel3d.js`: die leest hem bij
>   het laden. Je keuze staat in `localStorage` (`dobbelStijl:<charId>`).
> - **Het schadetype verandert de ondergrond** (`dobbel-effect.js`, `EFFECT`): een
>   *vlek* die één keer getekend wordt en vanaf elke inslag onthuld, *deeltjes*
>   zonder geheugen (de plek volgt uit de tijd), en een *spoor* voor wapenschade.
>   Kleurt schade de steen, dan worden de cijfers goud: donkere inkt op een groene
>   steen lees je niet. Bliksem slaat hooguit drie keer per seconde in, bewust.
> Bewaakt door `tests/dobbel3d.test.js`.

> **Leven op de gewone schermen: `public/js/leven.js`** (25 dec 2026). De grote
> momenten hadden regie, de alledaagse schermen stonden stil: gemeten in een
> proefkopie bewoog er op 19 van de 20 secties niets. Nu lopen HP (balk en
> portretring) en beurs naar hun nieuwe stand, loopt een spell
> slot leeg of weer vol, trekt de mist in een dungeonkamer open vanuit het midden en
> heeft de herberg vonken en haardlicht (`DIENST_LUCHT`, een regel per dienst,
> met de deeltjes van het tafelscherm).
> - **Een beweging moet een hertekening overleven.** Het spelersblad wordt met
>   `innerHTML` herbouwd, bij je eigen klik twee keer. `verloop(sleutel, waarde)`
>   onthoudt daarom buiten de DOM wat er veranderde en wanneer, en elke
>   hertekening pakt de animatie op waar hij was. Een CSS-`transition` op zo'n
>   element speelt nooit: het is telkens een nieuw element.
> - **Nooit een teller in een invoerveld laten lopen** — de plus- en minknop
>   lezen dat veld uit. Vandaar een zwevend "−7" en geen aftellend getal.
> - **Snel klikken verloor schade.** Zes keer − vanaf 40 gaf 36 tot 38: elke klik
>   las het veld uit terwijl een hertekening er een oud getal in zette.
>   `_hpVerzet()` in `app.js` telt nu zelf zolang er klikken onderweg zijn, en
>   `_hpStempel` laat een hertekening die eerder begon opnieuw kijken.
> - Drie dingen die al stuk waren en hierbij bovenkwamen: de HP-balk was 0 px
>   breed, `.herberg-scene:not([style])` dekte de plaat van de herberg af, en
>   `PATCH /player-currency` meldde zich niet bij de speler.
> - **Tweede ronde.** `DIENST_LUCHT` dekt elke dienst behalve Facties (licht
>   perkament). Alleen de herberg hangt zijn plaat aan `body`; bij de rest ligt de
>   laag ín `.herberg-scene`, en legt een MutationObserver hem na elke hertekening
>   terug. Zeldzame tegels kantelen (`kantel()`) en dragen folie
>   (`.kaart-glans--altijd::after`), zonder muis bij het scrollen (`_folie()`).
>   Ongelezen brieven hebben een lakzegel, weinig HP geeft een hartslag
>   (`.gewond--*`), en nieuwe spelden vallen (`speldenNieuw`, onthouden in
>   `localStorage` zodat het ook werkt als je de kaart dicht had).
> - **`renderKaart()` nooit zonder container vanuit een socketmelding.** Vier
>   meldingen deden dat nog, dus een onthulde speld verscheen op een tweede,
>   onzichtbare kaart. Altijd `window._kaartVerversen()`.
> Bewaakt door `tests/leven.test.js`.

> **Klappen en omslaan: `public/js/klap.js` en `public/js/omslaan.js`** (25 dec
> 2026). Op het gevechtscanvas zweefde al een getal; de token zelf reageerde niet
> en een verslagen monster verdween op slag, dus de laatste klap zag je nooit.
> - **`gebeurtenissen()` zegt wát er gebeurde, `teken()` tekent het.** De tijd is
>   de enige toestand (`t0`), dus er valt niets bij te houden. `_positions` blijft
>   de rustplek: daar klikt de DM op, dus alleen de figuur deinst.
> - **Wie de cijfers niet mag zien, krijgt alleen "nu".** Een speler en het
>   tafelscherm hebben van een vijand de HP op tienden, dus 8 op 200 verzet niets.
>   `_metGeraakt()` in `_zendCombat` hangt daarom een volgnummer aan wie iets
>   verloor (`geraakt: {nr, type?}`), zonder bedrag, en niet in `combat.json`.
>   Het `type` is alleen bekend bij een omgevingseffect: bij gewone schade typt de
>   DM een getal en weet de app de soort niet.
> - **Er stond een verzonnen getal.** Bij een vage deelnemer werd de verhouding
>   maal twintig getoond als schade. Nu geen getal waar we het niet weten.
> - **Een blad bestaat uit kopieën** (voorop de oude bladzijde, achterop de
>   nieuwe) in een toneel náást `.sb-book`, want het boek knipt af op zijn rand.
>   `slaOm()` geeft een functie terug die het blad meteen laat landen: doortikken
>   hoeft dus niet te wachten. De bladzijden dragen z-index 2; zonder
>   `isolation: isolate` kruipt de oude over het landende blad heen. Het toneel
>   zelf staat daarom op 3. Op 1 lag het blad áchter het boek en zag je alleen wat
>   er boven en onder uitstak, zonder dat iets stukging.
> - **Een blad is een rij stroken** (`vel()`), elk vast aan de vorige en elk met zijn
>   eigen reep van de kopie. `hoek(t, u)` is de hele beweging: de buitenrand gaat
>   voorop en komt als laatste neer. Knip op **hele pixels**, anders verspringt de
>   tekst op elke naad.
> - **De hoekjes met de pijl zijn van het boek, maar krullen mee**: `kopie()` hangt ze
>   aan de bladzijde waar ze op liggen (`hoekjesVan()`). Wat je op het papier legt en
>   buiten de bladzijde-elementen staat, draait dus alleen mee als je dat regelt.
> - **De richting volgt uit de plek in het boek**, niet uit de pijl: na de laatste
>   spreuk bladert het hele boek terug (`vellen()`, hooguit negen bladen).
> Bewaakt door `tests/klap.test.js` en `tests/omslaan.test.js`.

> **Bladeren, tabs en filteren: `public/js/schuif.js`** (28 dec 2026). Het gewone navigeren
> zegt nu welke kant je op ging. Onder een kwart seconde, en niets wacht op een beweging.
> - **Een bron geeft `false` als er geen buur is** (`window._bladerBron`, `_detailBuur`,
>   `_spreukNaar`): dan veert het blad terug. Vergeet je dat bij een nieuwe bron, dan zie je aan het
>   eind alleen een knippering. Opent de bron async, geef dan zijn belofte terug.
> - **Het oude blad gaat meteen weg, een kopie maakt zijn beweging af** (`wissel()`, aangeroepen door
>   `openModal` en `spreuken.open` vlak vóór het vullen). Komt er niets binnen, dan zet `_herstel` het
>   terug: er mag nooit een leeg venster achterblijven. Een kopie draagt geen ids en geen `onerror`.
> - **Eén streepje**: het `::after` van de actieve tab begint waar het vorige ophield
>   (`animate(…, { pseudoElement })`). Een nieuwe tabbalk is een regel in `BALKEN`.
> - **`_flip(…, { zacht: true })` is voor zoeken en filteren**: wat wegvalt blijft 160 ms als schim
>   zonder `data-sleutel` in het raster. Bij honderden tegels en snel doortypen slaat hij zichzelf over.
> Bewaakt door `tests/schuif.test.js`.

> **Diensten, vensters en wachten: `public/js/overgang.js`** (28 dec 2026). Het vervolg op `schuif.js`,
> met dezelfde regel: niets wacht op een beweging.
> - **`binnen(sectie)` luistert naar het scherm, niet naar een functie.** Een dienst tekent zich pas na de
>   server, soms twee keer. Een nieuwe dienst in `DIENST_VOLGORDE` krijgt de deur dus vanzelf, zolang zijn
>   scherm `.herberg-scene` en `.herberg-content` gebruikt. De deuren wachten op de plaat, het paneel niet.
> - **`_dienstLaden()` laat staan wat er staat** en zet het op `inert` tot het nieuwe er is; alleen bij
>   binnenkomst zie je de lege ruimte (`data-wacht`).
> - **`dicht(overlay)` is opmaak**: `active` gaat er meteen af, en `.gaat-dicht:not(.active)` tekent de rest.
>   Leegmaken doe je in het tweede argument, want dat gebeurt alleen als er niets nieuws openging.
> - **Schrijf geen "Laden…" meer.** `skelet.tegels()`, `.deuren()`, `.regels()` of `_dmLoading()`. De maten per
>   tabblad staan bij `.sk-raster--…`; verandert een kop of filterbalk van hoogte, dan daar ook.
>   `wacht(el, html, sel)` slaat ze over als er al iets staat, maar wist het als er een ander kijkt.
> - `ster()` en `oog()` krijgen een **functie die de knop vindt**, want een klik hertekent het kaartje. Roep
>   aan wat ze teruggeven, ook als bewaren mislukt.
> - **Het tempo staat bovenin `theme.css`**: `--duur-tik`, `--duur-paneel`, `--duur-groot` en `--vaart`. Een nieuwe
>   `transition` gebruikt die, geen eigen getal; alleen de klassespellen, de dobbelstenen, de landingspagina en het
>   tafelscherm houden hun eigen maat. In js staan dezelfde getallen nog eens, bewaakt door `tests/ritme.test.js`.
> - **Een venster trek je op een aanraakscherm omlaag dicht** (`magTrekken`, `trek`, `trekLos` in `schuif.js`,
>   `_vensterTrekken` in `app.js`). Nooit in `#entity-form`, en niet als je ergens iets typte. Vegen kijkt ook naar
>   snelheid (`veeg()`), en keer je een beweging halverwege om, dan gaat hij verder vanaf waar hij was.
> Bewaakt door `tests/overgang.test.js`.

> **Geluid: `klankbord.js`, `klanken.js`, `sound-manager.js`, `geluidpaneel.js`** (28 dec 2026). Er waren vier
> systemen naast elkaar, elk met een eigen sterkte. Nu gaat alles door één mengpaneel met drie kranen: `spel`
> (momenten, klassespellen, emotes, eigen bestanden), `klein` (wat je zelf aanraakt) en `sfeer`. De stand hoort bij het toestel.
> - **Een nieuwe klank is een regel in `KLANK`** en je vraagt hem met `window._hoor?.('naam')`. Drie afspraken: alles is
>   van een materiaal gemaakt (papier, hout, metaal, glas), **navigeren is stil**, en een moment voor de groep klinkt op één plek.
> - **Eén luidspreker**: het tafelscherm als dat er ligt (`tafel:stand` van de server), anders de DM. Voor een moment dat
>   ook iemand thuis moet horen is er `soundManager.groep(key, soort)`: op tafel, en zonder tafel op elk toestel.
> - **Overal waar een bestand kan staan zijn er drie standen**: leeg (de klank van de app), een bestand-id, of `'stil'`. Speel zoiets
>   met `eigen(id, anders)`; een verdwenen bestand valt dan vanzelf terug op de klank van de app. Nooit `new Audio` of een
>   eigen `AudioContext`: die luisteren niet naar de schuiven.
> - **`LUCHT` is de sfeer van een dienst of rust zonder bestand**: ruis die ademt plus losse geluidjes op een
>   willekeurig moment. Een nieuwe dienst vraagt daar een regel.
> - De tikken van een dobbelsteen zijn de botsingen uit `simuleer()` in `dobbel3d.js`.
> - Meet een nieuwe klank met een `OfflineAudioContext`: piek onder 1, en op een telefoon hoor je onder de 200 Hz bijna niets.
> Bewaakt door `tests/klank.test.js`.

> **Het logboek en het missiebord: `public/js/avontuur.js`** (30 dec 2026). Alleen renderers: ze geven een string terug en
> halen niets op. `render-archief.js` levert de gegevens en houdt bij wat er openstaat.
> - **Het logboek is een boek**: links de aktes met de laatste voorop, rechts één akte die je achter elkaar leest. Er is geen venster per
>   verslag meer. `_logboekHerteken()` tekent bij het typen nooit de zoekbalk, anders ben je je cursor kwijt.
> - `#logboek-tab-content` is wat er scrolt, niet de sectie. `dataset.tab` zet hem bovenaan als je van tabblad wisselt.
> - **`GET /player-notes/:id` geeft een speler `note` en de DM `notes`.** Het logboek las het verkeerde veld, dus je aantekening kwam nooit terug.
> - **Het missiebord**: `KOLOMMEN` en `STAP` zeggen wat er is en welke knop er op een briefje staat. Mislukt zit daar bewust niet in.
>   `.quest-card[data-qid]` in `.prikbord-col[data-status]` moet zo blijven: daar leest `bord.js` de vlucht uit.
> - **De voorpagina** (`_avontuurStand` in `render-campagne.js`) zegt wat er te doen is. Kijkt er een ander of een andere party, dan begint hij schoon.
> Bewaakt door `tests/avontuur.test.js`.

> **Schuiven en zoomen staat op één plek: `public/js/doek.js`** (30 dec 2026). Het prikbord, de wereldkaart en de
> dungeonkaart hadden elk hun eigen gebaren, en op een telefoon werkten er twee niet. `maakDoek(venster, {…})` doet het
> voor alle drie met pointer events: muis, vinger, pen, twee vingers, wiel, dubbeltik en pijltjes.
> - Een stand is `{x, y, z}`; het scherm tekent hem zelf in `zet`. `pak(e)` geeft `true` als het scherm de aanraking zelf
>   doet (tekenen), of `{houd, op, beweeg, los}` om iets te slepen. Met een vinger pak je pas iets op als je het vasthoudt.
> - **Zet nergens meer een eigen wiel- of muisluisteraar op zo'n scherm**, en controleer na slepen niet zelf of een klik telt.
> - **Het prikbord**: `prikbord.js` tekent, `render-relatiemap.js` haalt op en bewaart. Elk veld wordt bewaard onder het id
>   waar je het typte; vroeger kwam je aantekening bij het kaartje waar je daarna op tikte. Wie sleept stuurt alleen dat kaartje, en de rest krijgt `party-board:plek`.
> - **De kaart**: `plekken.js` heeft de lijst en `namenPassen()`: een naam staat er alleen als hij nergens overheen valt.
> - **De mist zit in de plaat** (`_mistBestand`): een speler krijgt een geüploade plattegrond waarin dichte kamers zwart
>   zijn. Tekenen in de browser alleen is geen verstoppen, dat geldt voor elk nieuw beeld.
> - `--dz` op de dungeon is het omgekeerde van de zoom: wat even groot moet blijven rekent daarmee.
> - Een melding voor de kaart gaat altijd via `window._kaartVerversen()`, ook voor een dungeon. Twee meldingen zochten een
>   element dat niet meer bestond, dus een speler zag een kamer nooit opengaan.
> Bewaakt door `tests/prikbord-kaarten.test.js`.

> **Missiebord en trillen: `public/js/bord.js`** (28 dec 2026).
> - **`hang(bord)` na elke tekening van het missiebord** onthoudt buiten de pagina waar elk briefje hing, dus een tweede
>   hertekening (de melding van de server) pakt de vlucht op waar hij was. Een ander formaat of een andere kolom op een
>   telefoon telt niet als verhuizing.
> - **`window._overgang.tril(soort)`** staat in `TRIL`: alleen grote momenten, alleen Android.
> - **Meet eerst voordat je animaties stilzet.** De honderd eindeloze animaties bleken in rust niets te kosten. Alleen de glans
>   wel, want die verschoof `left`; met `translate` ging hij van 54 naar 2 ms per seconde.
> Bewaakt door `tests/bord.test.js`.

> **Het archief: `public/js/kaartenbak.js`** (30 dec 2026). De kop met tabbladen, de indeling en wat er nieuw is. Hij tekent en
> rekent alleen; `render-campagne.js` (`window._kb`) en `render-bestiarium.js` hangen hem op.
> - **Een nieuwe indeling** is een regel in `INDELING` en een tak in `groepVan`. `filterEntities` legt de lijst in die volgorde, want
>   bladeren in het venster loopt langs dezelfde lijst. Tijdens het zoeken wint de treffer en zijn er geen koppen.
> - **`_basis(type)` is hoeveel er op een tabblad ligt.** Gebruik die ook voor een deur: vroeger telde de deur zegeningen mee en het tabblad niet.
> - **Nieuw** staat per speler in `localStorage` (`kaartenGezien:<charId>`): `merk(e)` is wat je ervan zag. De eerste keer is alles bekend,
>   ook een leeg tabblad. Wie een kaartje opent roept `_gezien()?.zag()` aan; dat staat op twee plekken, de tegel en het venster.
> - **Het venster is `.ds`**: `.ds-plaat`, `.ds-tekst` en `.ds-zij` (knoppen en aantekeningen). Iets nieuws komt in `infoHtml` of `zijHtml`.
>   Of de plaat links of boven staat volgt uit zijn verhouding, bij het laden. Zet een groep met een kop nooit op `grid-auto-flow: dense`.
> - **Een ster verhuist een open kaartje niet**: `_tegelPlek` onthoudt aan welke kant het ligt tot het dichtgaat (`_plekVrij`).
> - Het tellertje in de bovenbalk (20/22) en *Ontdekt* in het logboek zijn er alleen voor de DM, en `GET /ontdekkingen` ook.
> Bewaakt door `tests/kaartenbak.test.js`.

> **De naslag (het Heldenboek): `public/js/naslag.js`** (30 dec 2026). Dezelfde kop als het archief: `kaartenbak.js`
> tekent hem met een eigen `lijst` en `haak` (`window._nb`). `naslag.js` tekent en deelt in, `render-vaardigheden.js` levert.
> - **Een tabblad is een deur uit `_DEUREN`**; `spreuken` is een eigen sectie met dezelfde kop. Je zoekterm gaat mee. Op een
>   tabblad zoek je daar, op *Overzicht* in alles; bij nul treffers staan de tabbladen genoemd waar het wel ligt.
> - **Binnen een class** staat in de strook het kompas (`kompas`: alle, vorige, keuzelijst, volgende). De subclasses staan
>   allemaal in één rij (`subrij`) **boven** de kaarten, zodat de knop blijft liggen als je hem aantikt. Er wordt daar niet gebladerd.
> - **Een indeling** is een regel in `INDELING` en een tak in `groepVan`. De volgorde wordt in `_filtered` gelegd, want bladeren loopt langs dezelfde lijst.
> - Toon een subclasskleur altijd via `zichtbaar()`: een White dragonborn is echt wit. Vul er geen knop mee; de rand draagt de kleur.
> - Het zoekveld vindt ook wie zelf zo heet (`_houderTreffers`): "Battle Master" is geen kaartje in het raster.
> Bewaakt door `tests/naslag.test.js`.

> **Hoe een class cast: `lib/spellcasting.js`** (30 dec 2026). Negen namen in de code bepaalden wie slots had. Nu is er
> één plek, en die kent elke class én subclass.
> - **Wat het boek zegt staat in `KLASSEN` en `SUBKLASSEN`**, wat de campagne ervan maakt op de class of subclass zelf
>   (`progression.json`, veld `spellcasting`), en alleen als het afwijkt. Een subclass wint van zijn class;
>   `{geen:true}` is "cast niet", geen veld is "volgt zijn class".
> - **Vraag nooit aan een naam of iemand cast.** Server: `_castVoor(profile)` en `_slotsVoorSpeler`. Client:
>   `GET /player-casting/:id` (wat een personage nu heeft) en `GET /spellcasting` (alles, voor het Heldenboek).
> - `SC.slots(bronnen)` telt multiclass op en zegt per slotniveau hoeveel er na een Short Rest terugkomt (`kort`).
> - **`public/js/spellcasting.js`** tekent het tabblad *Spellcasting* (lezen en instellen) en het blokje op het spelersblad.
>   Een cel trekt door tot het volgende getal (`zetCel`), rechtstreeks in de pagina, zodat de cursor blijft staan.
> - De DC en attack bonus op het blad zijn uitgerekend; wat een speler zelf invult wint.
> Bewaakt door `tests/spellcasting.test.js`.

> **Een teller loopt nooit terug** (26 nov 2026). `bronnen/srd-spreukentellers.json`
> zei dat een Druid op level 7 vier cantrips kent en op level 8 nog maar drie —
> en hetzelfde op 16/17. Je verleert geen cantrip door een level omhoog te gaan,
> en élke andere caster in die bron groeit alleen op 4 en 10: het waren twee
> losse cellen, fout **bovenstrooms** bij 5e-bits/5e-database en niet in ons
> script. `scripts/srd-2024/srd-spreukentellers.js` zet het nu recht — van
> achter naar voren elke waarde afknijpen op zijn opvolger, wat precies de
> uitschieter weghaalt en een reeks die al klopt ongemoeid laat — en meldt wat
> hij verandert. Zelfde soort correctie als `srd-monsters.js` bij Open5e doet.
> Niemand speelde op dat moment een Druid, dus het heeft nooit aan tafel gebeten.
> Bewaakt door `tests/klassekaart-bronnen.test.js`, dat ook de getallen op het
> klassekaartje vastlegt: hit die, saves en featlevels per klasse (Fighter
> 4/6/8/12/14/16/19, Rogue ook 10), Wizard 355 spreuken met cantrips 3→5 en
> voorbereid 4→22, Paladin 56 en 2→15 zonder cantrips, en de twee afleidingen
> waar niemand een klasse voor aanwijst — *Heavily Armored* via Medium armor
> training, *Telekinetic* via Mage Hand.

> **Niet gedaan:** de Blood Hunter (eigen materiaal, geen SRD) en de subklassen —
> een Battle Master of Psi Warrior heeft zijn eigen voorraad die nog op de
> signatuurkaart-catalogus in `app.js` staat. Die passen in dezelfde catalogus.
> **Tweede ronde** (31 okt 2026). **Bardic Inspiration is een badge** op het
> partyportret (`_badgesVoor` → soort `bardic`), met *Gebruiken* in het
> badgekaartje (`window._bardicGebruik`) dat de die écht gooit;
> `badges:updated` gaat uit bij geven en gebruiken.
> **Wild Shape volgt de PHB 2024**: bekende gedaantes (`playerKracht[c].vormen`,
> `PUT /characters/:id/klassekracht/vormen`) — 4/6/8 op level 2/4/8, max CR
> 1/4·1/2·1, vliegers pas op 8, Circle of the Moon tot level÷3 (`_wildShapeRegels`).
> Het aanbod is `_beesten()`: de SRD-beesten plus wat de campagne zelf als Beast in
> `monsters.json` heeft. De **omgeving** per beest komt uit
> `bronnen/beest-omgevingen.json` (`scripts/srd-2024/beest-omgevingen.js`, de elf
> omgevingen van de Monster Manual, nieuwste druk wint — labels, geen tekst). Bij het
> veranderen kies je de omgeving zelf (standaard waar het dier leeft); die gaat mee
> naar het tafelscherm, dat er kleur en deeltje van overneemt (`OMGEVING` in
> `klassekracht.js`).
> **Een emote bij een kracht**: `playerKracht[c].klank['<klasse>.<actie>']` (ook
> `barbarian.rage`), `PUT /characters/:id/klassekracht/klank`; de display-payload
> draagt dan `emote` (een fileId) en het tafelscherm speelt hem na de flits. Emotes
> zijn wat er in `sounds.json → emotes[charId].library` staat.
> **Personage maken kreeg *Hoe klink je?***: tot vier geluiden (alleen audio, 3 MB),
> `POST|DELETE /personage-concept/:id/emote`, namen via de gewone PATCH; bij het gunnen
> worden ze `sounds.json → emotes[entityId]`. `_magBestandZien` laat een conceptsessie
> haar eigen portret en emotes ophalen (`<conceptId>` en `<conceptId>_emote_*`).
> **Derde ronde: de subclasses uit de PHB 2024** (31 okt 2026). `SUBKLASSEN` in
> `lib/klassekrachten.js`: 39 van de 48, elk herkend op een regex over
> `profiel.subclass` (of `multiSubclass` bij de tweede class). De maat is dezelfde als
> bij de oude subklassekaarten: een getal, stand of worp die aan tafel telt. Negen
> hebben niets (Dance, Valor, Champion, Eldritch Knight, Beast Master, Thief, Arcane
> Trickster, Aberrant, en Moon — die zit al in de CR van Wild Shape). Een subclass
> mag de bronnen van zijn class gebruiken; `definitie(id, profiel, tweede)` voegt
> class en subclass samen en elke subclass-actie draagt `sub`, zodat het blad ze onder
> een eigen kopje zet. `actieOp()` vindt een actie zonder het profiel (bij het
> opruimen na een gevecht). De Barbarian staat nu ook in `KLASSEN`, zonder eigen
> bronnen: alleen om zijn subclasses een plek te geven — Rage blijft op zijn eigen route.
> Nieuwe vormen: `soort: 'temp'` (Temporary HP), `dobbels` (genezen uit een pool,
> je kiest het aantal), `limiet` (Preserve Life), `opties` (keuze zonder prijs:
> maneuvers, Bear/Eagle/Wolf, Starry Form), `soort: 'portent'`/`'portent-gebruik'`
> (opgeslagen in `playerKracht[c].portent`, weg na een lange rust), `soort: 'bijvullen'`
> met een negatieve kost (Arcane Ward laden), `conditie` op een flits (Tides of Chaos)
> en `thema` per actie voor de kleur op tafel. Bewaakt door het tweede `describe`-blok
> in `tests/klassekracht.test.js`.

> **Een toets die op de kapotte versie óók slaagt, toetst niets.** Dit is nu
> **drie keer** gebeurd, steeds anders vermomd: een toets die `GET
> /api/dm-state` las (die route bestaat niet, dus elke bewering erover klopte),
> een scan op `prof.ras` (het veld heet `origin`), en op 25 nov 2026 een toets
> op de verteller met een **vage** deelnemer. Die laatste: haal je de
> `hpPct`-tak uit `_hpFrac`, dan wordt zo'n deelnemer 0 en zegt het scherm *De
> party wankelt* — precies wat de toets verwachtte. Hij sloeg dus aan op het
> kapotte gedrag en bleef groen.
> **Wacht op een feit, niet op een klok.** Een socket-toets van het
> tafelscherm viel in de volle suite om op "duurt te lang" (30 dec 2026). Twee
> keer verkeerd gegokt: eerst de wachttijd van 3 naar 12 seconden (faalde nog
> steeds), daarna het commando elke 15 ms opnieuw sturen (hielp niet). De
> oorzaak was geen traagheid: **een socket leest zijn sessie één keer, bij de
> handshake**, en `session-file-store` schrijft asynchroon. Verbindt hij vóór
> dat de sessie op schijf staat, dan houdt hij voorgoed een lege sessie en
> weigert `display:register` hem — opnieuw sturen verandert daar niets aan.
> De toets wacht nu tot `data/sessions/<sid>.json` bestáát; acht rondes op
> acht groen. Les: als een toets wacht, wacht dan op iets dat je kunt
> wáárnemen. Een getal in een timeout is een gok, en een gok die soms klopt
> levert een toets op die soms rood is — net zo onbruikbaar als een toets die
> altijd groen is.
>
> **Een assertie die een stuk code zoekt, moet zeggen wáár.** Drie keer in één
> sessie (21 dec 2026) zweeg een kanarie om dezelfde reden: de bewering zocht
> met `assert.match(bestand, /…/)` naar een regel die **op twee plekken** staat
> — de tekenkiezer in twee vensters, het opslaan langs twee takken, een lus
> naast een bewaarregel — en het weghalen van de ene werd door de andere
> gedekt. Twee manieren om dat te voorkomen, allebei goedkoop: knip eerst de
> functie of het blok uit het bestand waar de regel hóórt te staan en toets
> dáárin, of **tel** ze (`(s.match(/…/g) || []).length === 2`). Zoek je op het
> hele bestand, dan toets je of het woord ergens voorkomt — en dat is bijna
> nooit wat je bedoelt.
>
> **Daarom hoort bij elke nieuwe toets een kanarie**, en bij een kanarie die
> niét afgaat hoort de toets herschreven te worden naar een geval waarin goed en
> fout **onmiskenbaar** verschillen — hier: een vage party op 90%, die een
> rustige zin hoort te krijgen in plaats van "wankelt".
>
> **En de kanarie zelf kan óók vacuüs zijn.** Op 20 dec 2026 meldden vijf
> kanaries achter elkaar "gaat af" terwijl het script
> `node --test … | grep -q '^# fail 0'` deed — deze runner schrijft `ℹ fail 0`,
> dus die grep matchte **nooit** en de `else`-tak vuurde altijd. Vijf groene
> vinkjes die niets gemeten hadden. Twee regels daartegen, allebei goedkoop:
> **laat de exit-code het zeggen** (`node --test <file> >/dev/null 2>&1`, 0 is
> groen) in plaats van een tekst uit de uitvoer te vissen, en **begin met een
> nulmeting** — de ongeschonden toets moet aantoonbaar slagen voordat je gaat
> saboteren. Gaat de nulmeting al "af", dan meet je je eigen script.
>
> **Wat je op een canvas tekent, kun je niet opzoeken.** De regel van de
> verteller onder *RONDE N* staat in geen enkele DOM en is drie seconden
> zichtbaar, terwijl een browser zeventien seconden nodig heeft om op te starten
> en in te loggen. Zo'n moment vang je niet betrouwbaar met een foto; toets de
> **regel** (`tests/verteller.test.js` knipt `_verteller` uit
> `combat-canvas.js` en draait hem in een `vm`) en gebruik het beeld voor wat er
> blíjft staan.
>
> **Twee schermen tegelijk hoeft meestal niet.** Voor alles wat het tafelscherm
> toont is er één browser nodig — dat scherm is wat je toetst — en de
> DM-handeling is gewoon een API-aanroep. Draai dat in een **wegwerpkopie**
> (nachtelijke backup → eigen map → `GRISBURGH_DATA_DIR` → eigen poort) met een
> leesbaar `dmPassword` erin: een gevecht starten in de echte campagne stuurt
> naar álle spelers. En meet **ná** de animatie — op de eerste foto van de
> opening leken de namen te overlappen, maar dat was de gestaffelde instap.
>
> **Valkuil, nog een keer:** ook `ps aux | grep "[s]erver.js" | xargs kill` in een
> opdracht die zelf "server.js" bevat, raakt de eigen shell. Stop de testserver in
> een aparte opdracht.

> **Valkuil bij lokaal testen:** `pkill -f "node server.js"` in dezelfde
> shell-opdracht als de rest doodt die shell zelf — de tekst staat ook in zijn
> eigen opdrachtregel.

> **Rage — de Barbarian** (31 okt 2026). Er stond al een signatuurkaart met
> bolletjes; die is eerder van het blad gehaald omdat een kenmerk met een teller
> hetzelfde deed. Rage verdient meer dan een teller, want hij *doet* iets: de app
> houdt nu de uses bij volgens de PHB 2024 (`RAGE_USES` 2/3/4/5/6 op 1/3/6/12/17,
> `RAGE_SCHADE` +2/+3/+4 op 1/9/16 — let op, de oude `_SIGNATURE` had 5 uses al op
> level 10), zet **Raging** op de token en haalt een Concentration eraf (dat is
> regel), en een **korte rust geeft één use terug, een lange alles**. Het
> einde van een gevecht dooft een lopende Rage: wie niet meer vecht verlengt hem
> niet. De duur loopt verder níét op een klok en Rage Damage wordt nergens
> opgeteld — de tafel rekent, de app laat zien.
> Vanaf 11 verschijnt **Relentless Rage** als iemand in Rage op 0 HP ligt (een DC
> die per poging 5 oploopt, een rust zet hem op 10), vanaf 15 **Persistent Rage**
> (alles terug, één keer per lange rust, alleen in een gevecht).
> Server: `_rageStand()` (afgeleid uit het profiel, ook bij multiclass via
> `_barbarianLevel`), `dmState.playerRage[charId]`, routes
> `GET/POST /characters/:id/rage` en `/rage/einde`, `/rage/relentless`,
> `/rage/persistent` (speler zelf of DM). Rusten via `_rageRust()`.
> Client: **`public/js/rage.js`** (side-effect import). Het blok `#rage-blok` staat
> bovenaan Personage naast de Wild Magic van de Sorcerer en verdwijnt helemaal voor
> wie geen Barbarian is. De speler flitst op zijn eigen telefoon bij de klik; de
> klank komt van de socket-echo, want alleen die weet of de DM er een eigen bestand
> aan hing (`momenten.rage`, anders `soundManager.rageKlank('brul')`: ruis door een
> zwaaiend bandfilter met een 32 Hz-grom). `rage:updated` gaat naar de hele
> campagne (wie raast is geen geheim, de rest krijgt een melding); `rage:display`
> alleen naar het tafelscherm, dat brult en daarna linksonder een merkteken
> houdt (`#rage-merken`). Bewaakt door `tests/rage.test.js`.
> **Valkuil bij de klauwsporen:** `pathLength="1"` plus
> `vector-effect: non-scaling-stroke` breekt elke haal in stukjes — de browser
> rekent de streepjes dan in schermpixels.

> **Wat voorafging — de terugblik op het tafelscherm** (31 okt 2026). Aan het begin
> van een avond speelt het tafelscherm het vorige sessieverslag af als trailer:
> letterbox, filmkorrel, stof in het licht, *Wat voorafging* letter voor letter,
> de akte met haar banner, de samenvatting **woord voor woord** als ondertitels over
> Ken Burns-beelden, het citaat, *Wie u ontmoette* (portretten in gouden ringen,
> "Nieuw" erbij) en tot slot de spelers en "gaat het verder". Knop **Terugblik**
> in de regie-balk (`_terugblikMenu` in `dm-panel.js`: kies een verslag, speel af
> of bekijk zelf), en een knop in elk verslag in het Logboek.
> **De server stelt hem samen, uit alleen wat de actieve party kent**
> (`_terugblikVoor()` in `routes/api.js`): het verslag moet voor die groep
> zichtbaar zijn (dezelfde drie eisen als `GET /archief`), beelden moeten voor die
> groep onthuld zijn (die van het verslag plus de beelddrager van die akte), en
> een personage of plek komt er alleen in als zijn kaartje op `visible` staat — een
> naam in de tekst krijgt dus geen gezicht als de party hem niet kent.
> Spelerspersonages staan niet bij *Wie u ontmoette* maar komen in het slotshot.
> Routes: `GET /display/terugblik` (de kiezer) en `POST /display/terugblik`
> (`{sessieId?, voorbeeld?}` — zonder `voorbeeld` gaat hij naar de **display-room**,
> nooit naar de spelers). Socket `terugblik:display`; `display:idle` breekt hem af.
> De regie zit in **`public/js/terugblik.js`** (side-effect import, net als
> `tafels.js`): eerst een lijst shots, dan één lus; tikken springt, Escape sluit,
> en elke wacht hangt aan een run-nummer zodat sluiten midden in een shot geen
> achtergebleven timer laat tekenen. Geluid: `sounds.json → momenten.terugblik`
> wint; anders synthetiseert `soundManager.terugblikKlank()` een drone en een
> trailerdreun. CSS onderaan `theme.css` (`.tb-*`), z-index 10040 — boven de
> wizard en het detailvenster, onder de effectlaag zodat een bliksem er nog
> overheen mag. Bewaakt door `tests/terugblik.test.js`.

> **Brief vanuit de akteregie (regie-stap, cinematisch).** Naast image/entity/encounter/dungeon/rust
> kent het regie-script een **6e staptype `brief`**. De DM stelt 'm op via het mail-icoon in de
> picker (`render-archief.js` → `_scriptBriefCompose` compose-modal: ontvanger party/speler, afzender +
> NPC-koppeling, in-world datum, briefstijl/thema, onderwerp, tekst) → `_scriptBriefSave` bewaart de stap
> in `meta.hoofdstukken[ch].script`. Tijdens het spelen verstuurt de DM 'm vanuit de **regie-balk**
> (mail-knop, `dm-panel.js` → `_regieBalkBrief` → `api.sendPost({…, cinematic:true})`). Server (`POST /post`)
> zet `cinematic` op het bericht (speler krijgt de reveal) én broadcast **`brief:display`** met de volledige
> briefdata naar de campagne-room voor de **tablet** (die geen speler-socket is). `socket-client.js` toont
> die alleen in `_isDisplayMode`. De **reveal** (`_briefCinematic` in app.js) is twee-traps: verzegelde
> envelop → klik op het **zegel** (nu een `<button>`) → de volledige brief vouwt open (`.brief-cinematic-open`
> / `.brief-cinematic-letter`). Hergebruikt door de bestaande factie-uitnodiging (ook twee-traps geworden).

> **Akte-afbeeldingen uploaden vanuit de Meesterkamer.** De regie-script beeld-picker
> (`render-archief.js` → `_renderAkteScriptInner`, `pickerState.mode==='image'`) heeft een
> **"Upload afbeelding"**-knop (`_scriptUploadImages`). Voorheen moest je afbeeldingen eerst
> in het Logboek uploaden (in een sessielog-entry) en pas daarna in de picker selecteren —
> want `allImages` wordt afgeleid uit `sessieLog[].images` van die akte, en reveal draait op
> `updateSessieLog(sessieId,{images})` (flipt `visible`). De uploadknop houdt dat datamodel
> intact: hij maakt/hergebruikt een **verborgen** `korteSamenvatting:'Scène-afbeeldingen'`-
> sessielog-entry (zelfde patroon als de akte-importer), uploadt elk bestand via
> `api.uploadFile` en zet ze als `{id,caption,visible:false}` op die entry. Zo werken picker,
> bannerkeuze (`_editAkte`), reveal én logboek-carousel meteen — géén server-wijziging nodig.
> Uploads verschijnen als thumbnails; klikken voegt ze als beeld-stap aan het script toe.
> Óók vanuit de **"Nieuwe akte"-modal** (`dm-panel.js` → `_akteNieuw`): een optioneel
> afbeelding-veld (`#dm-akte-n-imgs`) hangt na het aanmaken dezelfde `_scriptUploadImages`
> aan de nieuwe akte, zodat je bij het aanmaken al beeldmateriaal meegeeft.

> **Loot-events.** Een *vondst* is één ding dat de party kan vinden: de geldzak in
> de haard, het zwaard onder de plavuizen. Eén kamer kan er meerdere hebben, elk
> met een eigen **DC — en die DC is een aantekening, geen mechaniek**: de spelers
> gooien aan tafel, de DM ziet het getal staan en beslist. Onthullen is dus altijd
> een klik; er wordt nergens een worp ingevoerd of per speler bijgehouden.
> Opslag: `loot.json` (`{ events: [] }`), beheerd in het **Loot-tabblad** van de
> Meesterkamer. Endpoints: `GET/POST /loot/events`, `PUT/DELETE /loot/events/:id`,
> `POST /loot/events/:id/kopie` en `POST /loot/verdeling` (`{eventIds}`).
> Die laatste bundelt één of meer vondsten tot de bestaande `dmState.lootPhase` —
> claimen, afrollen en uitdelen blijven dus ongewijzigd. Elk item krijgt een
> `bron`-veld met de naam van zijn vondst, zodat "uit de haard" en "onder de
> plavuizen" gescheiden blijven als je ze samen onthult. De fase komt **niet**
> meteen actief te staan: de DM stelt eerst bij en drukt daarna op onthullen.
> **Electrum en platinum** hebben geen eigen plek in de beurs: `ep` (5 zilver)
> en `pp` (10 goud) worden bij het invoeren omgerekend, zowel in prijzen
> (`parsePrijs`) als in de loot-editor (`_tekstNaarCl`) en de valuta-tokens van
> tabellen (`{+2pp}`). Een vondst mág dus een platinum stuk bevatten; het staat
> daarna gewoon als 10 goud in de beurs, en de kommanotatie blijft ongemoeid.
> **Maar in een vondst worden ze wél bij naam genoemd**: het is oud geld dat je
> víndt, dus `loot.json` onthoudt per vondst welke relikwiemunten erin zaten
> (`relicten: {ep,pp}`) en het scherm zet er "waaronder 3 Lion d'or" bij. Puur
> om te tonen — het bedrag staat al omgerekend in `goud`, dus claimen en
> verdelen weten hier niets van en bij het afsluiten verdwijnen ze stilzwijgend
> in de beurs. De naam komt uit `meta.currency.ep/pp`; zonder naam staat er
> niets extra's. Helpers: `_relictenUit`/`_relictTekst` (dm-panel.js),
> `_relictenOf` (routes/api.js), `window._relictRegel` (app.js).
> **De beurs op het printbare blad toont alleen fl/kn/cl** (`BEURS_MUNTEN` in
> `lib/character-sheet.js`). Dat liep over álle sleutels in `meta.currency`, dus
> zodra een DM electrum een naam gaf stond er "0 Lion d'or" op elk uitgedeeld
> blad — twee vakjes die per definitie altijd nul zijn.
> **Een kaal getal in een prijsveld is florindes.** `parsePrijs()` kende twee
> vormen — de kommanotatie en een bedrag met een munt erachter — en gaf op
> `"2"` **null** terug; de aanroeper schrijft dan niets af. De client las
> datzelfde veld allang wél als hele munten (`_prijsNaarCl` in
> render-campagne.js, `_tekstNaarCl` in dm-panel.js), dus de DM zag 2,00 in
> zijn editor terwijl de server 0 rekende: in Grisburgh sliep de party zo
> gratis in de herberg. Sinds 24 nov 2026 leest de server hem hetzelfde.
> Een munt die we **niet** kennen (`"5 kp."`) blijft bewust null — wat daar
> bedoeld werd mag de app niet raden. Bewaakt door *Een prijs zonder munt
> erachter* in `tests/winkel-en-rust.test.js`.
>
> **Munten met een komma:** in de editor vul je één bedrag in — `1,34` is
> 1 florinde, 3 knakers en 4 centelingen (de knaker is een tiende florinde, de
> centeling een honderdste, dus het leest als gewoon geld; zelfde idee als bij de
> Tweespalt). Intern telt de server alles in **centelingen** op en rekent pas op
> het eind terug met `fromCl()`, anders krijg je 13 knakers in plaats van
> 1 florinde en 3 knakers. Helpers client-side: `_tekstNaarCl` / `_clNaarTekst`.
> **Geluid bij het onthullen:** één generieke keuze per campagne, in te stellen in
> de **Geluiden-tab** onder *Momenten* (`sounds.json` → `momenten.lootReveal`,
> whitelist `_MOMENT_SOUND_KEYS`). Klinkt bij `POST /combat/loot/reveal` — dus op
> het moment dat de spelers de buit zien — via het bestaande `sound:reveal`-event.
> Bewust géén sfeerloop en dus niet in `serviceAmbiance`: dit is een korte klank
> die één keer speelt.
> **Toeval wordt bij het onthullen gerold**, niet bij het aanmaken: een bedrag
> tussen twee grenzen (`goudRandom`) of een `willekeurig`-item dat een voorwerp-
> kaartje van de gevraagde rarity uitkiest. Zo ziet de DM wat het geworden is
> voordat het scherm opengaat. Een **sjabloon** wordt bij gebruik gekopieerd, dus
> later sleutelen aan het sjabloon verandert niets aan wat al ergens ligt.
> Deelnemers komen uit het lopende gevecht, of anders uit de spelers die
> onder *Waarvan actief* staan (zie aanwezigheid).
> **Koppeling aan een dungeonkamer werkt van twee kanten**: in de kamerzijbalk
> (`render-dungeon.js`, sectie *Vondsten*) maak of koppel je er een, en in de
> loot-editor kies je een dungeon + kamer. De vondsten leven in `loot.json`, niet
> in de dungeonkaart — zo kun je ze ook los onthullen en blijft de kaart over
> vorm en fog-of-war gaan. Loskoppelen (`dungeonId/roomId → null`) gooit niets
> weg. Het muntje-knopje in de kamer roept `window.dmPanel.lootVerdelingOpenen()`
> aan: er is één plek waar loot echt wordt uitgedeeld, namelijk het lootvenster.
> **Op de tablet** (`_isDisplayMode`) is er een eigen onthulling, in dezelfde
> twee traps als de verzegelde brief: er staat een **gesloten kist**, iemand tikt erop, hij gaat open
> en daarna komen de kaarten eruit. Code: `public/js/buit.js`. Het tafelscherm is **geen speler** en kan claims dus niet uit een
> sessie afleiden; daarom stuurt de server een eigen payload `loot:display`
> (`_lootDisplay()`) mét namen en portret-ids — zelfde patroon als
> `brief:display`. Die gaat uit bij het onthullen, bij elke claim en bij de
> uitslag; `zet()` werkt dan alleen de portretten en de knop bij, anders
> gaat de kist telkens weer dicht.
> **Akte-stap:** het regie-script kent een 7e staptype **`loot`**
> (`{type:'loot', lootId, name}`), toe te voegen via het muntje in de picker en
> tijdens het spelen te onthullen met de muntknop in de regie-balk
> (`_regieBalkLoot` → `_lootVerdelingOpenen`). Sjablonen komen niet in de picker:
> die liggen nergens.
> **Mimic:** een vondst met `mimicEncounterId` levert géén verdeling op. De
> server geeft `{ mimic: {...} }` terug, het tafelscherm krijgt dezelfde kist te
> zien met een andere ontknoping ("Het is geen kist."), en de DM krijgt de vraag
> of het gevecht meteen moet starten (`_encStart`). De kist blijft dus tot het
> laatste moment een kist — dat is de hele grap.

> **Tijdelijke HP hoort op het voorwerpkaartje.** Een kaartje kon alleen
> `healing` (echte HP, afgetopt op het maximum); temp HP bestond alleen als
> veld op een menuregel van de herberg. Nu draagt het kaartje onder de werking
> *healing* ook `tempHp` (getal of worp) en een `buffLabel`/`buffDesc`. Hangt
> een menuregel aan een kaartje, dan bepaalt **het kaartje** de werking en de
> regel alleen de prijs en de sfeertekst; een regel zonder koppeling houdt zijn
> eigen velden. Zo doet hetzelfde drankje hetzelfde aan de bar en uit de
> knapzak — één definitie, twee ingangen.
> **De regel staat op één plek:** `_tempHpGeven(dmState, characterId, spec)` in
> `routes/api.js` — temp HP telt niet op, de hoogste wint. Die stond ingebakken
> in `POST /herberg/bestel`; nu gebruiken zowel die route als
> `POST /items/:id/gebruik` hem, net zoals geld altijd via `_deductCurrency`
> loopt. `POST /items/:id/gebruik` accepteert daardoor ook een voorwerp zónder
> genezingsformule, zolang er tijdelijke HP op staat; het antwoord draagt
> `tempHp` en `tempWorp` apart, want het is geen genezing.
> `_werkingUit()` (client) telt `tempHp` mee als *healing*-werking — anders
> bleef het veld verborgen zodra er geen genezingsformule stond.

> **Buit: een tafel in plaats van een loterij, en de mimic is een vinkje.**
> De knop *willekeurig, van deze zeldzaamheid* op een loot-regel trok uit álle
> voorwerpkaartjes van dat niveau — ook het zwaard van de antagonist of een
> questvoorwerp dat nooit in een kist hoort te liggen. Een regel wijst nu naar
> een **tafel** (`item.tafelId`, uit `tables.json`): die rolt pas bij het
> onthullen, valuta-tokens (`{+2kn}`) worden uit de naam geknipt, en komt de
> uitkomst overeen met een voorwerpkaartje dan koppelt hij zichzelf. Server:
> `_rolTafelRegel()` + de tak in `_eventNaarItems()`; `willekeurig` blijft
> gelezen worden voor regels die er al liggen. Een kaartje en een tafel sluiten
> elkaar uit — twee bronnen voor één voorwerp betekent dat de worp het kaartje
> overschrijft.
> De **mimic** is een vinkje geworden. De client stuurt `mimic: true`, de server
> zoekt of maakt het vaste mimic-gevecht (`_mimicEncounterId()`, met het
> Mimic-statblok uit `bronnen/srd-monsters.json`, `inBestiarium: false` want het
> is een verrassing) en hergebruikt dat daarna. Zo hoeft een nieuwe DM niet
> eerst een monster op te zoeken. Een eigen `mimicEncounterId` meesturen mag nog.
> **Sjablonen zijn vervallen**: dat was een tweede sóórt vondst die nergens lag
> en niet onthuld kon worden, terwijl je in de praktijk "zoiets als die vorige
> kist" wilde. Bij *Nieuwe vondst* kopieer je er nu een (zonder zijn plek — twee
> kisten liggen zelden in dezelfde kamer). Bestaande sjablonen staan er nog,
> onder een kop die zegt dat ze weg mogen.

> **Aanwezigheid per sessie.** `groups[gid].afwezig` is de lijst met spelers die
> **niet** meedoen (afwezigen bewaren, niet aanwezigen: dan doet een nieuw
> personage automatisch mee). In te stellen bij Instellingen → Party's
> (**Waarvan actief** — bewust niet "momenteel actief", dat las als de
> actieve *party*; de naam is op 25 nov 2026 vastgelegd nadat hij vier keer
> verschoven was). Server-helper `_aanwezigeSpelers()`; client houdt
> `window._groepAfwezig` bij in `renderGroupSwitcher`. Van kracht bij lange/korte
> rust, lootdeelnemers en het automatisch vullen van een gevecht — **niet** bij
> wat de hele party betreft (character sheets, berichten, factieboons).
> Endpoint: `PUT /groups/:id/aanwezigheid`.

> **Bereikbaarheid per akte.** Wat een party kan bereiken hangt af van wáár ze
> zijn, en dat volgt uit de akte die ze spelen. Per akte staat in
> `meta.hoofdstukken[key].onbereikbaar` wat er **niet** bereikbaar is
> (`{diensten:[], entiteiten:[]}`) — uitvinken dus, zodat een nieuwe dienst
> overal automatisch bereikbaar is. In te stellen op het blad
> *Instellingen* van een akte (`akte-blad.js`), endpoint `PUT /meta/akte/:key/bereikbaarheid`.
> `GET /meta` levert een **afgeleid** `bereikbaarheid`-blok voor de aanvrager
> (`_bereikbaarheidVoor()`): de client hoeft niet zelf te weten welke akte loopt.
> Let op: `groups[gid].activeAkte` is een **object** `{key,num,title}`, niet de
> sleutel. Twee lagen die allebei waar moeten zijn: de groep bepaalt wát een
> party kent (`dienstenToegang`), de akte bepaalt waar ze zijn. De knop
> **"Grisburgh verlaten"** (`meta.buitenGrisburgh`) blijft als overschrijving:
> dan is alles dicht behalve `buitenGrisburgEntiteiten`. Zonder lopende akte
> geldt de instelling van de laatst gespeelde akte — `activeAkte` wordt nooit
> leeggemaakt. Client: `window._dienstDicht(key)` en `window._entiteitDicht(id)`;
> de DM ziet altijd alles.

> **Een akte schrijf je in de app.** `public/js/akte-schrijven.js` — het
> ganzenveer-knopje bij *Verhaal* in de Aktes-tab — is een schrijfscherm over de
> volle hoogte: secties (`##`) als overzicht ernaast, opslaan tijdens het typen
> (gebundeld, 1,2 s), een voorbeeldstand, `.md` inlezen en de markdown
> kopiëren. Het verschil met Obsidian zit in de **invoegbalk**: die kent de
> campagne, dus `[[Naam]]`, `![[fileId]]` en een regieblok wijzen altijd naar
> iets dat bestáát. De regieblokken zijn **Obsidian-callouts**
> (`> [!voorlezen]`, `[!dm]`, `[!gevecht]`, `[!tabel]`, `[!buit]`, `[!kaart]`,
> `[!rust]`, `[!check]`) zodat de tekst heen en weer te kopiëren blijft;
> `REGIE_BLOKKEN` en `regieNaarHtml()` in dat bestand zijn de enige plek waar
> staat welke er zijn en hoe ze eruitzien. Plan: `docs/voorstel-akteregie.md`.
> **Drie ingrepen in plaats van een blokeditor.** (1) **Secties verslepen** in
> de zijbalk van het schrijfscherm: `_sectieBereik()` pakt de regels van die kop
> tot de volgende kop van hetzelfde niveau — inclusief zijn subkoppen — en
> `_sectieVerplaats()` schuift ze. Er wordt niets geparseerd en niets
> herschreven, dus dit kan je hoofdstuk niet stil veranderen. (2) Een
> **potlood op elk regieblok** (`blokBewerk`): dezelfde kiezer als bij het
> invoegen, of het blok weghalen. `_blokRegelVervang()` vervangt precies één
> regel en doet níéts als die regel er niet meer zo staat. In de lade is er geen
> tekstvak: daar bewaart hij meteen en roept `window._ladeHerlaad()`. (3)
> **Naast elkaar schrijven** (`split`): tekst links, perkament rechts, dat
> meeloopt met een korte vertraging. Geen blokeditor dus — die zou het
> ongedaan-maken van het tekstvak kosten en een lossless parse vragen; de
> afweging staat in `docs/voorstel-akteregie.md`.
>
> **Toetsen staan in `tests/akte-importer.test.js`** (sinds 25 nov 2026): de
> `##`-koppen worden sectiekoppen op volgorde, `[[naam]]` wordt een
> kaartje-stap en `![[bestand]]` een beeld-stap die níét als naam meetelt, een
> naam zonder kaartje wordt gemeld, de markdown blijft bewaard en aanvullen
> overschrijft niets. Let op bij het schrijven van zo'n toets:
> `/import/akte/apply` draait achter de upload-middleware en leest dus
> **multipart**, ook zonder bestanden — een gewone JSON-POST komt er niet door.
>
> **De importer bewaart de `.md` nu wél.** Hij las het bestand, haalde de
> tokens eruit en gooide de tekst weg — precies waarom Obsidian tijdens het
> spelen nog openstond. `POST /import/akte/apply` neemt `md` mee en vult
> `meta.hoofdstukken[key].tekst`; bij *aanvullen* blijft bestaande tekst staan.
> De kop van het schrijfscherm: *Namen* (met het aantal namen zonder kaartje als
> badge), *Tekst en beeld*, *Spelen*, **⋯** met importeren/exporteren, en de
> hulpknop — uitleg staat in `hulp_akte_schrijven`, niet onder de knoppen.
>
> **Invoegen is één lijst** (`INVOEG_MENU` in `akte-tafel.js`): de knop, de sneltoets en een `/` in de tekst komen er alle drie
> uit. Enter in een lijst maakt het volgende
> streepje of nummer; een lege regel sluit hem.
>
> **`regieNaarHtml()` doet meer dan `mdToHtml()`**, want een hoofdstuk bevat
> dingen die een kaartje-tekst niet heeft: koppen tot **zes** niveaus (`######`
> draagt in een akte de scènes), `|`-tabellen (een dobbeltabel krijgt
> `data-dobbel` mee voor de speel-kant), `- `-lijsten, en `![[bestand]]`. Dat
> laatste is het verschil tussen een vault en een campagne: een id dat wij
> kennen wordt een beeld, een bestandsnaam uit Obsidian wordt een **slot** met
> een knop die hem aan een bestand uit de bibliotheek koppelt — en dan meteen
> overal waar diezelfde naam staat. Een `DC12 Religion check` in de lopende
> tekst wordt een chip; een aantekening, zoals de loot-DC.
> **Elf regieblokken, en ze doen wat de regie-balk doet.** `REGIE_BLOKKEN`:
> `voorlezen` (naar het tafelscherm), `dm` (alleen jij), `gevecht` (start de
> encounter), `tabel` (rolt, uitslag onder het blok), `buit` (opent de
> verdeling), `kaart` (opent de dungeon), `kamer` (geeft toegang én onthult één
> kamer — schrijfwijze `[!kamer] Kaart · Kamer`), `rust` (het rustmenu),
> `muziek` (Spotify: een `spotify:`-uri of een naam die we opzoeken), `brief`
> (verstuurt de inhoud van het blok cinematisch aan de actieve party) en
> `check` (een DC als aantekening). Getest met een proefakte die ze alle elf
> bevat.
>
> **Voorleestekst op het tafelscherm.** `POST /display/tekst` → socket
> `display:tekst` → `window._displayTekst()` toont één vel perkament groot
> gezet, met de sectiekop erboven. Alleen het tafelscherm (`_isDisplayMode`),
> zoals `brief:display` en `loot:display`: de spelers hóren het, ze hoeven het
> niet op hun telefoon mee te lezen. Terug naar sfeer gaat met de
> monitor-knop in de regie-balk (`display:idle`).

> **Geheimen onthul je ook vanuit de tekst.** Een `[[naam]]` van een kaartje met
> geheimen die deze party nog niet kent draagt een **slotje**; dat opent de
> regels met per regel een knop (`geheimen`/`geheimToggle` → `PUT
> /entities/:type/:id/secret`). Een kaartje heeft er zelden één, dus geen blinde
> "onthul de eerste". De teller komt uit de naamindex, die daarvoor
> `_geheimTotaal`/`_geheimOnthuld` meedraagt (`_buildEntityIndex` in `app.js`);
> welke régel open staat leest de server uit (`_onthuld`), zodat de client geen
> posities telt.
>
> **Plaatshouders dragen `data.concept`.** Een kaartje dat vanuit een akte (of
> straks een dungeon) als plaatshouder is aangemaakt krijgt die vlag; de
> kaartjes-editor haalt hem er bij het opslaan af — dat ís invullen. In het
> archief filtert de chip **Onaf (N)** erop en draagt het kaartje een gestippelde
> rand; bij een akte staat er in de samenvatting **N na te kijken**, met een
> lijst van namen zonder kaartje, lege kaartjes en beelden zonder bestand.
> Bewust bij de akte en niet als belletje: dit hoort bij het voorbereiden van de
> akte die je gaat spelen. `GET /meta/akte/:key/namen` geeft per naam
> `concept` mee.
>
> **Een naam zonder kaartje krijgt een plus.** Schrijf je `[[Vrouwe Kwartel]]`
> en bestaat die niet, dan maak je hem ter plekke aan als leeg kaartje
> (`maakPlaceholder`): kies de soort, en de rest vul je later in. De
> kaartjes-kiezer heeft dezelfde uitweg (*Nieuw kaartje met de getypte naam*).
> De plus hangt aan `_potloden` (voorbereiden), de oogjes aan `_acties` (spelen).
>
> **De Markt — alle winkels op één plek.** Module `markt`, sectie `markt`,
> route `GET /markt`. Een winkel was een tabblad **op een kaartje**: de
> machinerie was compleet (rotatie, onderhandelen, humeur, uitverkocht), maar er
> was nergens een scherm waar je zag dát er negen winkels zijn. Dit is een
> **weergave**, geen tweede opslag: de voorraad blijft op het kaartje en klikken
> opent dat kaartje op zijn winkeltabblad (`_openDetail(soort, id, false,
> 'voorraad')`). Zoeken gaat over alle winkels tegelijk en zet de prijzen naast
> elkaar — in Grisburgh liggen zestien voorwerpen bij meer dan één winkel, en een
> Potion of Healing kost bij Bobo 40 fl waar hij elders 20 is.
>
> **Eigen leesroute, met opzet.** `GET /shops/:id/beschikbaar` *máákt* de rotatie
> van een roterende winkel als die er nog niet is, en schrijft `dm-state.json`.
> Een markt die alle winkels opvraagt zou dus in één klap ieders schappen rollen,
> op een moment dat niemand die winkel bezocht. `GET /markt` leest de rotatie
> alleen; is er nog geen, dan gaan er **nul items** mee (`rotatieOnbekend`) —
> de hele pool meesturen zou de verrassing wegnemen, en dat is niet in de
> weergave op te lossen want dan staat het alsnog in de netwerktab.
>
> **Twee onafhankelijke assen voor zichtbaarheid**, allebei bewaakt:
>  - de **winkel** bepaalt of zijn regels er zijn — `g.visibility[shopId]` plus
>    de bereikbaarheid van de lopende akte (`_bereikbaarheidVoor`);
>  - het **voorwerp-kaartje** bepaalt of je kunt doorklikken. Naam, prijs en
>    beeld gaan mee (dat ligt in de etalage, de DM heeft het daar neergezet),
>    maar `entityId` alleen als de party het kaartje kent — anders krijgt de
>    speler een knop naar iets wat hij niet mag zien. In Grisburgh gold dat voor
>    **59 van de 59** gekoppelde regels.
>    Nagemeten geval: een kaartje dat de party kent houdt zijn doorklik in élke
>    winkel die ze kunnen zien, en een verborgen winkel verdwijnt compleet —
>    inclusief zijn regel voor datzelfde voorwerp.
>
> **Filteren op gebied: de DM kiest, de app leidt af.** Waar een winkel ligt
> volgt uit het veld *Gebied* (`data.wijk`) op zijn locatiekaartje, dat naar een
> **ándere locatie** wijst — dus er zit een keten in: Boekenwyrm › Luimpoort ›
> Grisburgh › Continent (`_gebiedKeten()`, met lusbeveiliging). Een winkel valt
> onder élk lid van die keten, dus "Grisburgh" vangt ook alles in Luimpoort.
> **Welke laag van die keten betekenis heeft, weet alleen de DM**: alle wijken
> van de stad als losse knop is zelden wat je wilt. Hij vinkt ze daarom aan in
> **Meesterkamer → Diensten → Markt** (`meta.markt.gebieden`, `PUT /meta/markt`);
> zijn volgorde is de volgorde op het scherm, want dat is een redactionele keuze.
> Staat er niets, dan leidt de client ze af uit de ketens en sorteert op aantal
> winkels — zo werkt het meteen in een campagne waar niemand er nog naar keek.
> Datzelfde scherm toont onderaan de keten per winkel, en dáármee zie je je eigen
> data: in Grisburgh hebben *Oosterkwartier* en *Het Oude Glasblazershuis*
> **zichzelf** als Gebied, dus die twee komen nooit onder Grisburgh uit.
>
> **Klikken op een winkel opent een scène, geen tabblad.** Zelfde vorm als elke
> andere dienst: de gevel als achtergrond, een rond portret van de winkelier, de
> sfeertekst als groet, en een weg terug naar de markt. Daaronder staat
> **dezelfde voorraadtabel** als op het kaartje — letterlijk dezelfde, want die
> is uit `_openDetail` gelicht naar `window._winkelVoorraadHtml({e, tab,
> beschikbaarData, uitverkochtSet, shopCurrencyData, heeftVoorraad})` in
> `render-campagne.js`, en beide ingangen roepen hem aan. Twee tabellen die
> hetzelfde moeten zeggen lopen vroeg of laat uit elkaar — zelfde reden waarom
> er maar één monster-editor is. `window._winkelSceneData(soort, id)` haalt de
> drie dingen op die de renderer nodig heeft.
> **Het kaartje-tabblad blijft bestaan**: dat is de toonbank van de DM
> (uitverkocht zetten, afrekenen, inkopen van de party), en dat wil je tijdens
> een sessie vanuit het kaartje kunnen, niet via de Markt.
>
> **Op het kaartje in het overzicht staat de wínkelier**, niet de gevel — die
> hangt al als achtergrond achter het hele scherm. Wie dat is komt uit
> `winkelLocatieId` (alle negen winkels in Grisburgh hebben er een), anders uit
> een betrokkene met een rol die daarop lijkt (`_MARKT_ROL`). Kent de party die
> persoon niet, dan komt er geen portret: dat zou verklappen dát er iemand is.

> **De Markt leent een achtergrond.** Er staat geen gebouw — de Markt ís de
> optelsom van de winkels die je kent. Dus kiest hij bij elk **bezoek** de gevel
> van een willekeurige winkel die deze party open ziet (`_marktKiesGevel`), met
> een bijschrift eronder. Bewust één keuze per bezoek en niet per hertekening:
> anders wisselt de achtergrond onder je handen terwijl je in het zoekveld typt.
> Het inline `background-image` zet via de bestaande regel
> `.herberg-scene[style]` vanzelf de tint-overlay en het leesbaarheidspaneel aan
> — dezelfde machinerie als bij de andere diensten, dus er hoefde daar niets bij.

> **Nog open (stap 3 en 4 uit `docs/voorstel-markt.md`):** een boodschappenlijst
> over winkels heen, en één DM-tabel om voorraad en prijzen bij te stellen.

> **De mediakiezer viel om als je hem sloot terwijl hij laadde.** `close()` zet
> `_state = null`, en `open()` schreef ná het wachten in `_state.files` — dus
> wie het venster dichtdeed voordat de lijst binnen was, kreeg
> `null is not an object`. Drie keer gebeurd (laatst 14 nov 2026, in de
> vaardigheden-editor), en je ziet er niets van: de kiezer valt in stilte om en
> laat een knop achter die niets meer doet. Sinds 25 nov 2026 schrijft `open()`
> in zijn **eigen** standobject en tekent alleen nog als dat object nog steeds
> het huidige is; `_doUpload` neemt `pendingFile` en `onSelect` om dezelfde
> reden over vóór het uploaden. Algemener: **lees na een `await` niets meer uit
> een module-variabele die intussen vervangen kan zijn.**
>
> **Beelden worden bij binnenkomst WebP.** Gemeten op 15 sep 2026: de
> bestanden van Grisburgh waren samen **2.053 MB**, gemiddeld 1.853 kB per
> beeld. Dat zat **niet in de afmetingen** — 843 van de 1.135 beelden zijn maar
> 600–1199 px breed — maar in het formaat: **907 PNG's namen 1.869 MB** in,
> gemiddeld 2.110 kB per stuk, terwijl dezelfde plaat in WebP ongeveer een
> tiende is (proef op tien willekeurige PNG's: 16,9 MB → 1,7 MB).
> `_beeldVerkleinen()` in `routes/api.js` zet daarom elk binnenkomend beeld om
> (q82, bovengrens 2560 px op de langste zijde) vóór `storage.saveFile`. Beide
> uploadpaden gebruiken hem: `POST /files/:id` en de akte-importer.
>  - **GIF en SVG blijven met rust** — een gif verliest zijn animatie, een svg is
>    een tekening en geen foto (sharp rastert hem).
>  - **Wordt het niet kleiner, dan blijft het origineel.** Een kleine,
>    al geoptimaliseerde jpeg kan in WebP juist groeien.
>  - `.rotate()` legt de EXIF-draaiing vast; zonder dat staat een telefoonfoto
>    die de browser goed toonde na de conversie op zijn kant.
>  - 2560 px is ruim: een 1440p-scherm op ware grootte, een 4K-tafelscherm op
>    tweederde. Dertien bestanden waren breder.
> Bewaakt door `tests/upload.test.js` (omzetting, bovengrens, en dat een gif
> ongemoeid blijft).
>
> **Bestaande bestanden:** `node scripts/beelden-naar-webp.js <campagne>` rekent
> voor, `--schrijf` doet het. Het **id blijft gelijk**, alleen de extensie
> verandert — `storage.getFile()` zoekt op het id-deel, dus er hoeft nergens een
> verwijzing mee. De originelen gaan naar `files-origineel-<datum>/` naast de
> campagnemap en worden niet weggegooid.
> Let op: `storage.deleteThumb()` ruimt sinds vandaag ook `<id>.w1200.webp` op
> (de brede variant voor aktebanners), anders blijft na een nieuwe upload de
> oude banner staan.

> **Condities staan op één plek: `public/js/conditions.js`.** Er waren er drie,
> en ze waren uit elkaar gelopen: de picker van de DM had er 38 in het Engels,
> het spelerstabblad 18 in het Nederlands (`PLAYER_COND_INFO`) en het dashboard
> nog eens 16 losse labels (`COND_LBL_MAP`). Dezelfde conditie heette dus
> *Restrained* bij de DM en *Vastgehouden* bij de speler — tegen de afspraak in
> dat een PHB-term Engels blijft, en een speler die op zijn token iets anders
> leest dan de DM zegt kan het niet opzoeken. Bijvangst: een conditie die
> alleen de DM-lijst kende (*Dodging*, *Half Cover*, *Raging*) kwam bij de
> speler als het kale id in beeld.
> Exports: `CONDITIONS` (de lijst), `COND_INFO` (id → {label, desc}),
> `COND_LABEL` (een Proxy die terugvalt op het id zelf, zodat iets eigens
> leesbaar blijft) en `COND_MET_PLAATJE` — bewust een **eigen** set, want die
> 18 PNG's in `public/img/conditions/` dekken niet alle 36 condities en
> afleiden gaf een `<img>` naar een bestand dat er niet is.
> De **iconen** stonden op een andere as in `combat-canvas.js`, maar zijn op
> 17 sep 2026 alsnog naar `conditions.js` verhuisd (`COND_ICON`, sprite +
> kleur). Reden: alleen het canvas kon erbij, dus het spelerstabblad hield een
> vierde lijstje van zestien met ronduit verkeerde keuzes — `lock` voor
> restrained én paralyzed, `minus` voor prone. Precies de versnippering die dit
> bestand moest opruimen. `combat-canvas.js` importeert hem nu.

> **De toegangsschakelaar per party geldt nu ook op de server.** De DM zet per
> groep in welke diensten open zijn (Diensten → Toegang per groep):
> `beschikbaar`, `zichtbaar` (je ziet hem, je kunt er niets) of `verborgen`. Dat
> werd **alleen in de client** afgedwongen — `switchSection` verbergt de sectie,
> maar de routes vroegen er niet naar. Een speler bij wie de herberg op
> verborgen stond kon dus gewoon `POST /herberg/bestel` doen: eten kopen, een
> zegen kopen, een eed zweren, geld lenen. Geen datalek, wél een gat: die
> schakelaar is precies de manier waarop de DM zegt "dit bestaat nog niet voor
> jullie", en een tabblad dat al openstond toen hij hem omzette bleef werken.
> `vereistDienst('<naam>')` zit nu als middleware op de **veertien**
> speler-schrijfroutes van de diensten. De DM komt er altijd langs — hij test,
> en hij handelt namens de tafel. Bewaakt door `tests/diensten-toegang.test.js`
> (zonder de poort vallen er twee om).

> **Wie het menu tekent, tekent ook de standen** (26 nov 2026). Het
> dienstenmenu werd door **twee** functies bijgehouden: `_zetDienstLabels`
> **tekende** het (uit `DIENST_VOLGORDE`, met de naam die de DM aan elke dienst
> gaf), en `_updateDienstenMenu` zette daarna de toegangsstand van de party —
> door de negen knoppen op hun **id** uit `index.html` op te zoeken. Alleen:
> getekende knoppen dragen geen id. Gemeten op productie: nul elementen met zo'n
> id, dus die hele functie liep leeg. `getElementById` geeft `null`, de
> `if (!btn) continue;` slaat de regel over, en er komt geen foutmelding.
> Wat er daardoor weg was: een dienst op **verborgen** stond gewoon in het menu
> (klikken deed niets — geen lek, wel een menu dat liegt), een dienst op
> **zichtbaar** kreeg zijn grijze stand met slotje en tooltip niet, en Facties
> verscheen ook zonder onthulde factie. Alle drie zitten nu in de tekenfunctie;
> `_updateDienstenMenu`, `_updateDienstenMenuDM` en de negen dode knoppen in
> `index.html` zijn weg. Let op de twee **onafhankelijke** assen die daar
> samenkomen: `_dienstDicht` is de lopende akte, `_getDienstToegang` de
> schakelaar per party — het hertekende menu filterde alleen op de eerste.
> Nagemeten vóór en ná in een wegwerpkopie, op dezelfde data. Bewaakt door
> `tests/dode-ids.test.js`; `node scripts/dode-ids.js` zoekt dezelfde vorm
> elders (52 kandidaten, met vals alarm — zie de kop van dat script).

> **De poort op de diensten wordt nu ook geteld** (26 nov 2026).
> `vereistDienst('<naam>')` zit als middleware op de spelers-schrijfroutes van
> de acht diensten, en `tests/diensten-toegang.test.js` toetst dat hij wérkt.
> Wat ontbrak was de **telling**: een middleware die je per route moet
> onthouden, vergeet je bij de volgende. `tests/diensten-poort.test.js` leest
> de routetabel en eist dat elke schrijfroute onder een dienstpad die een
> speler mag aanroepen hem draagt, dat hij de **júiste** dienst noemt
> (`vereistDienst('tempel')` op een herbergroute leest de verkeerde schakelaar
> en dat merk je pas als een DM er een omzet), en dat elke dienst met
> spelersroutes er minstens één heeft. Gemeten: zestien dragen hem — het waren
> er veertien toen dat opgeschreven werd.
> De ene uitzondering staat in die toets **bij naam met de reden**:
> `POST /tweespalt/aflossen` draagt bewust geen poort, want een bestaande
> schuld moet je kunnen afbetalen ook als de DM het gokhuis uitzet. Wie er een
> toevoegt, schrijft daarmee op waarom — en een uitzondering die intussen wél
> een poort kreeg, valt er juist uit.

> **De arena-uitslag valt niet meer stil terug op een nederlaag.** Er stond
> `req.body?.uitkomst === 'overwinning' ? 'overwinning' : 'nederlaag'`, en die
> route is onomkeerbaar: de inschrijving verdwijnt, de speler krijgt een brief
> dat hij verloren heeft en zijn inzet is weg. Eén typefout of een client die
> een ander veld stuurt en de speler verliest een kamp die hij won — precies het
> impliciete destructieve pad dat we niet willen. Nu een 400 bij alles wat niet
> letterlijk `overwinning` of `nederlaag` is. Het DM-paneel stuurt allebei die
> waarden al expliciet (met een `confirm()` ervoor), dus er breekt niets.

> **De rente van de Tweespalt loopt per lange rust, niet op de kalender.**
> Taevin rekende 30% per dag, samengesteld, op échte dagen: de ene lening in
> Grisburgh (2.880 cl, aangegaan 26 april) stond in september op
> **4,5 × 10¹⁹ centeling**. Onbetaalbaar is het punt van een woekeraar, maar een
> getal dat niemand kan uitspreken is geen verhaallijn. Nu telt hij per nacht
> dat de party rust (`g.rustTellers.long`, zelfde bron als het verversen van een
> winkel) — de party bepaalt het tempo, niet de klok.
> Er zit ook een **plafond** op (`TS_MAX_FACTOR`, vijf keer de hoofdsom): zonder
> dat komt dezelfde fout terug, alleen langzamer — 1,3^50 is nog altijd een half
> miljoen keer de hoofdsom. Daarna stopt Taevin met tellen en komt hij het
> halen; dat is een scène, geen som. Eén plek rekent het uit: `_tsSchuld()`, dat
> ook `rusten` en `afgetopt` teruggeeft zodat de banner het kan navertellen.
> Een lening van vóór deze wijziging heeft geen `rustStand` en begint bij de
> hoofdsom — hoeveel nachten er sinds april voorbij zijn valt niet te
> achterhalen, en een verzonnen getal is erger dan opnieuw beginnen.
> **Nog open:** er is geen route om een lening áf te lossen. De enige uitweg is
> dat de DM het schuldbewijs uit de boedel haalt (dat wist de lening mee, zie
> `DELETE /player-items`). Hoort bij `docs/voorstel-op-de-pof.md`.
> De verweesde lening van 26 april (2.880 cl) is er op 22 sep 2026 uit gehaald
> met `scripts/wezen-opruimen.js grisburgh --schrijf`: de lener was een
> testpersonage waarvan het kaartje al weg was, dus hij viel nooit af te lossen
> en zag niemand hem. Die opruiming raakt **alleen** bakken op een personage-id
> (beurs, boedel, profiel, HP, lening) van een kaartje dat niet meer bestaat;
> de groepsvelden blijven met rust. Draai hem altijd eerst zonder `--schrijf`.

> **Een kaartje verwijderen laat niets achter.** De verwijderroute ruimde
> `visibility`, `secretReveals`, `deceased`, `gevangenen` en `huurlingen` al op,
> maar **niet het bezit**: gemeten op 25 nov 2026 stonden er in Grisburgh tien
> regels waarin een speler een voorwerp bezat dat niet meer bestond, plus zes
> zichtbaarheidsregels over verdwenen kaartjes. Niemand zag ze, en precies
> daarom bleven ze staan — een relatie waarvan één kant weg is, is geen relatie
> meer. Sindsdien gaan ook `itemOwners`, `itemCharges`, `itemMaxCharges`,
> `flavourReveals` en `tierStand` mee, **en** de prullenbak bewaart ze: een undo
> die het kaartje teruggeeft maar niet wie het had, is een halve undo. Bewaakt
> door *Een verwijderd kaartje laat niets achter* in `tests/bezit.test.js`.
> Wat er vóór die datum is blijven liggen ruimt
> `node scripts/wezen-opruimen.js <campagne> --schrijf` op: die kent nu naast de
> bakken op een personage-id ook de groepsvelden, want met de volledige
> kaartjeslijst erbij valt er niets te raden.
>
> **Een party verwijderen laat ook niets achter** (25 nov 2026). Dezelfde regel
> als bij een kaartje, en hij gold hier nog niet: `DELETE /groups/:id` deed
> alleen `delete dmState.groups[id]`. Niet alles van een party staat daarin —
> de **akte-zichtbaarheid** heeft een eigen bestand (`chapter-visibility.json`)
> en een **dungeon** houdt zijn mist (`reveals`), zijn `partyAccess` en zijn
> `partyCompleted` per party bij. In Grisburgh stond er nog een akte-instelling
> van een party die allang weg was; niemand zag hem, en precies daarom bleef hij
> staan. `_partyResten(gid)` in `routes/api.js` is nu de enige plek die weet
> waar een party nog meer woont, en `scripts/wezen-opruimen.js` kent dezelfde
> lijst voor wat er al ligt.
> **De prullenbak blijft met rust.** Die verwijst óók naar party's die niet meer
> bestaan (`trash[].groupsState`), maar dat is een bevroren verleden: een undo
> die de party-stand niet meer kent is een halve undo. Een scan op verweesde
> party-ids moet die bak dus overslaan — anders meldt hij vier "fouten" die
> precies goed staan.
> Bewaakt door `tests/party-verwijderen.test.js`.
>
> **Wat je uitdeelt gaat langs de échte spelersfilter.** Er is nog één export:
> `GET /api/export/campagneboek` (DM-only) — een leesbaar boek, geen tweede app.
> Hij gebruikt `filterEntityForPlayer` en `hoofdstukkenVoorSpeler` uit
> `routes/api.js`, en doet er zelf alleen `_deceased` bovenop, want die staat
> bij de groep. Bewaakt door `tests/export-geheimen.test.js` (6 tests, met
> kanaries).
>
> **De snapshot is op 14 okt 2026 verwijderd**, met `lib/snapshot.js` erbij. Dat
> was dezelfde export als klikbare mini-app, uit de tijd dat de app niet altijd
> draaide — en hij plakte zijn hele datamodel als JSON in het bestand
> (`const S = ${JSON.stringify(S)}`), dus alles wat de filter liet staan stond
> letterlijk in een bestand dat je aan je spelers gaf. Zijn eigen filter liep
> bovendien jaren achter: hij kende alleen het oude enkelvoudige `data.geheim`,
> waardoor in Grisburgh **40 van de 41** geheimregels meegingen terwijl er één
> onthuld was, plus `geheimenAntagonist`, `persoonlijkheid` en de **619
> stappen** van het regie-script. Die kwetsbaarheid is met de route zelf
> verdwenen; de geschiedenis staat hier omdat het patroon terug kan komen bij
> elke nieuwe export.

> **Het Logboek, doorgelopen (15 sep 2026).** Vier dingen rechtgezet:
>
> 1. **`GET /archief` stuurde `logEntries` ongefilterd naar iedereen.** Daar
>    staan de onthul-gebeurtenissen in — mét de náám van het document — en
>    straks de **missies**, die via `GET /missies` juist zorgvuldig per party op
>    factie, renown en status worden gefilterd. In Grisburgh las een speler er 58
>    regels, waarvan drie een document noemden dat zijn party niet kent. De
>    client leest het veld nergens; het gaat nu alleen nog naar de DM.
> 2. **Beelden gingen als origineel de deur uit.** De kaartjes in de tijdlijn en
>    de aktebanners gebruikten `api.fileUrl` in plaats van `api.thumbUrl`, en de
>    kaartjes hadden geen `loading="lazy"` — ook een dichtgeklapte akte haalde
>    dus alles op. Samen 62 MB om 34 postzegels te tekenen; nu 3 MB. Voor de
>    banner (een strook van ~1100 px) is 600 px te klein, dus `GET /thumb/:id`
>    kent één extra maat: `?w=1200`, gecachet als `<id>.w1200.webp`. Bewust een
>    whitelist van één waarde — een vrij getal schrijft de schijf vol met maten.
>    Client: `api.thumbUrlBreed(id)`.
> 3. **De beelddrager stond als verslag in de tijdlijn.** De akte-importer en de
>    uploadknop bewaren de beelden van een akte in een verborgen sessielog-entry
>    ("Scène-afbeeldingen"). Dat is een bergplaats, geen verslag, maar hij stond
>    er als leeg kaartje bij — en één ervan stond op zichtbaar, dus de spelers
>    keken ernaar. `_isBeelddrager()` houdt hem uit de tijdlijn en uit de
>    zoekresultaten; zijn beelden blijven in de strip bovenaan de akte. De
>    importer maakte er bovendien elke keer een nieuwe bij, met een eigen naam
>    ("Geïmporteerde scène-afbeeldingen"); hij hergebruikt nu dezelfde drager.
> 4. **Zoeken was diakriet-gevoelig.** `Ursun` gaf nul, `Ursûn` acht. De
>    kaartjes-tabs, de spreuken en het bestiarium gebruiken al
>    `window._normSearch`/`_searchTokens`; het logboek deed een kale `includes`.
>    Nu hetzelfde: diakriet weg, elk woord moet érgens matchen, en de **titel van
>    de akte** telt mee in de hooiberg. De vier plekken die de lijst opnieuw
>    tekenden hadden elk hun eigen kopie van dezelfde drie regels — één ervan
>    vergat de zoekterm, zodat een verslag zichtbaar maken je resultaat wegveegde.
>    Dat is nu `_logboekHerteken()`.
>
> **De dichtgeklapte akte is een balk geworden** (68 px in plaats van 110): met
> veertien aktes was je bijna twee schermen aan het scrollen voordat je bij het
> eerste verslag kwam; nu staan er negen op één scherm. De akte die je leest
> houdt zijn volle hoogte — daar is het beeld de kop van wat eronder staat. Twee
> dingen die daarbij hoorden: de **verduistering** liep van onder naar boven,
> prima onder een hoge banner maar in een lage balk staat de titel dan in het
> lichte deel (Op zee!, Een onverwachte toren waren onleesbaar) — dicht loopt hij
> van links naar rechts, een sluier achter de tekst met het beeld vrij rechts. En
> het **uitklapteken** was een goudkleurig driehoekje van 11 px dat wegviel op een
> lichte foto; nu een chevron in een donkere penning die een kwartslag draait.
> Alle regels staan onderaan `theme.css`, want `.logboek-chapter-banner--img`
> staat op regel 11239 en wint anders op volgorde.
>
> Daarnaast de emoji eruit: de chips in het sessievenster droegen 👤🏰🏛️⚔️📜 als
> sectiekopje en ✨/↩ per naam. Nu `icon()`, met een tooltip die zegt wat het
> merkteken betekent — dat stond nergens.

> **Een naam zonder kaartje krijgt óók in de dungeon een plus.** De aantekening
> van de DM in de kamerzijbalk (`room.dmNotes`) ging als platte tekst door
> `esc()`; hij gaat nu door `mdToHtml()` (`_notitieHtml` in
> `render-dungeon.js`) en een `[[naam]]` die nog geen kaartje heeft krijgt
> dezelfde plus als in een akte — `window._dngMaakKaartje` leent
> `akteSchrijven.maakPlaceholder()`. Eén weg naar een plaatshouder, twee plekken
> waar je hem nodig hebt.
>
> **De regie-balk zegt wat er nog ligt.** Bij het openen van een akte telt
> `_loadRegieBalk` namen zonder kaartje + lege kaartjes + beelden zonder bestand
> en zet dat als één knop in de kop (`.dm-rb-nakijken`, "31 na te kijken") die
> `window._akteNakijken(ch)` opent. Bewust een regel in de balk en geen venster
> dat opengaat: je ziet het op het moment dat je de akte opent, en je klikt
> erop wanneer jij dat wil. Let op dat `_akteNakijken` zijn tekst **vers**
> ophaalt (`api.akteRegie`): vanuit de balk is de module-`meta` van
> `render-archief.js` nog nooit gevuld, en dan telde het venster nul beelden
> terwijl de balk er zevenentwintig zag.

> **Voorbereiden en spelen zijn twee dingen.** In het schrijfscherm staan géén
> onthulknoppen (wel de potloden om een blok bij te stellen): daar kijk je. De
> échte knoppen — onthullen, beeld tonen, gevecht starten — zitten in de lade.
> `regieNaarHtml(md, { acties })` schakelt dat: `_acties` alleen in de lade,
> `_potloden` in allebei.
> **Onthullen kan terug**: na een klik verschijnt twaalf seconden een
> ongedaan-maken-knop (`onthulTerug`), en een getoond beeld (`beeldTerug`,
> `POST /sessieLog/:id/verberg`) of een onthulde kamer (`kamerTerug`) houdt zijn
> knop als "weer verbergen". Een gestart gevecht of een gerolde tabel niet: dat
> is dan gebeurd.
> **De lade heeft drie standen** (dicht/half/heel scherm) en de balk geeft zijn
> stappenstrook op zodra de lade openstaat — samen namen die ruim de helft van
> het scherm.
> **Een akte mét tekst toont de oude stappenlijst dichtgeklapt** ("79 stappen
> uit de oude import — tonen"): de stappen blijven bestaan (daar hangt
> onthulgeschiedenis aan), maar het is geen tweede lijst meer die hetzelfde zegt.
>
> **De knoppen zitten in de lade** (tot 30 dec 2026 ook in een stand *Spelen* van het schrijfscherm): een
> `[[naam]]` die de party nog niet kent krijgt een oogje (en een half oogje voor
> vaag) áchter de naam in de zin; kent de party hem al, dan staat er niets —
> anders staan er in een hoofdstuk veertig vinkjes en zie je de twee die ertoe
> doen niet meer. Een beeld krijgt *Toon aan spelers* (via dezelfde verborgen
> `Scène-afbeeldingen`-sessielogentry als de regie-balk), een regieblok krijgt
> zijn eigen knop (`_blokActie`), en een compendiumlink wordt een chip met een
> statblok-knop als het wezen in `monsters.json` staat (`_vindOpNaam` probeert
> ook het enkelvoud: "twig blights" → *Twig Blight*).
> **Let op de volgorde in `_prozaHtml`:** `mdToHtml` escapet `<` en `>` in zijn
> invoer, dus HTML die je er vóóraf in zet komt er als zichtbare tekst weer uit.
> De externe links worden daarom ná `mdToHtml` omgezet — die laat
> `[label](url)` ongemoeid staan.
>
> **`_wikilinkNamen()` telt `![[…]]` niet meer mee**: een hoofdstuk staat vol
> ingesloten plaatjes, en die stonden als "naam zonder kaartje" in de lijst.
>
> **De verhaaltekst en het script gaan niet meer naar de speler.** `GET /meta`
> stuurde het hele meta-object naar iedereen met een sessie — inclusief
> `hoofdstukken[*].tekst`, `[*].script` en `[*].monsters`. Zolang er nergens
> tekst stond viel er niets te halen, maar de eerste akte die je erin plakt zou
> compleet met geheimen in de browser van je spelers staan. `GET /meta` knipt
> die drie velden er nu af voor wie geen DM is (`_hoofdstukkenVoorSpeler`); de
> kop (num/title/short) blijft, want daarop groepeert het logboek. De DM haalt
> één akte op met `GET /meta/akte/:key/regie`. Bewaakt door
> `tests/akte-regie.test.js`.

> **De schrijftafel van een akte** (30 dec 2026). Vier bestanden, en alleen het laatste kent een scherm:
> - **`tekstvak.js`** zet tekst in een tekstvak zoals een toetsaanslag dat doet (`zet`, `zetAlles`), dus Ctrl+Z werkt.
>   Schrijf nergens meer `ta.value = …`: dat wist de geschiedenis van het vak, en bij `_fmt` werd vet daardoor niet eens
>   bewaard. `samenvoegen(basis, mijn, hun)` geeft `null` als het dezelfde regel is: dan is het een vraag.
> - **`akte-bewaren.js`** houdt bij elke aanslag een kladje in de browser en probeert zelf opnieuw. De tekst heeft een `versie`
>   (`GET …/regie`), die als `basis` meegaat in `PUT /meta/akte/:key/tekst`; klopt hij niet, dan een 409 met de andere tekst.
>   Zonder `basis` schrijft de route gewoon (de importer).
> - **`akte-tafel.js`** is het lezen: `kleurRegels`, `draad` (wat zit er in een sectie, wat is niet af), `zoekIn`, en
>   `INVOEG_MENU` met `slashBij`/`slashRijen`. Een nieuw soort blok is een regel in `INVOEG_MENU` en in `REGIE_BLOKKEN`;
>   met `bron: true` ook een lijst in `_bronnenLaden`.
> - **`akte-schrijven.js`**: het tekstvak is doorzichtig en ligt op een laag met dezelfde tekst in kleur. **Een kleurregel mag
>   nooit iets aan de maat van een letter doen** (font, padding, rand), anders staat de cursor naast de tekst. Breekt een browser
>   toch anders af, dan zet `_pastLaag` gewone inkt aan. `_teken()` draait één keer per keer openen; van stand wisselen is een klasse.
> - Op een Mac maken Alt+E, U, I, N en C letters met een accent, dus daar zijn het geen sneltoetsen (`altLetter`).
> - Een vak dat zo hoog is als zijn tekst krijgt `_cursorVak`, dan opent de lijst bij `[[` onder de cursor.
> - **`akte-blad.js`** is het tweede blad, *Instellingen*: titel, dag, banner, samenvatting, documenten, monsters en wat er
>   bereikbaar is. Er is geen ander formulier meer (`_editAkte` opent dit). Het bewaart zichzelf met `bewaren.js` in vier delen;
>   een lijst gaat altijd door `lijstSamen()`, zodat een tweede scherm niets kwijtraakt. `PUT /meta/hoofdstuk/:key` verandert
>   alleen de velden die in het verzoek staan. Een nieuw veld: in `S`, in `lees` van *kop*, en in die route.
> Bewaakt door `tests/akte-schrijftafel.test.js`, `tests/akte-blad.test.js` en `tests/akte-regie.test.js`.

> **De lade: de tekst ís de regie tijdens het spelen.** De knop *Verhaal* in de
> regie-balk opent geen zijpaneel meer maar een **lade** die omhoog schuift uit
> de balk (`_ladeToggle` in `dm-panel.js`, `.regie-lade`): sectiestrook, zoeken
> in de akte, twee hoogtes, en de tekst met **dezelfde knoppen als in de
> speelstand van het schrijfscherm** — want het is dezelfde renderer
> (`regieNaarHtml(md, { acties: true })` uit `akte-schrijven.js`; `zetAkte()`
> vertelt die module welke akte er loopt). Bewust onderin en niet ernaast: een
> zijpaneel duwde de app in zijn smalle indeling, en je kijkt tijdens het spelen
> afwisselend naar de tekst en naar de kaartjes erboven.
> **Waar je gebleven was** staat per akte in `localStorage` (`akteLade:<key>`):
> volgende week open je de akte en sta je op dezelfde sectie.
> De lade meet de balk (`--rb-hoogte`) in plaats van een hoogte te gokken — die
> balk is nu eens één regel en dan weer twee.
> **Sheets staat achter ⋯ in het schrijfscherm**; rust start je in de regie-balk, want dat is spelen.

> **Verhaal naast de regie + secties.** Het regie-script kent een staptype
> **`kop`** (`{type:'kop', titel}`): een sectiekop die niets onthult maar de
> strook opdeelt — geen tweede niveau in de data, dus niets aan bestaande aktes
> hoeft te veranderen. De **`##`-koppen uit de verhaaltekst worden bij het
> importeren vanzelf sectiekoppen** (`_parseAkteMarkdown` hield de sectie al bij
> per token), waardoor tekst en script dezelfde indeling en dezelfde namen delen.
> Naast de regie-balk schuift een **verhaalpaneel** open (knop *Verhaal*), dat de
> helft van het scherm inneemt — de plek waar tijdens het spelen Obsidian stond.
> Het **duwt de app opzij** (`body.verhaal-open`) in plaats van eroverheen te
> vallen, zodat de andere helft blijft werken. Let op: de app schakelt naar zijn
> compacte indeling op **vensterbreedte**, en het venster wordt niet smaller —
> daarom herhaalt `body.verhaal-open` een handvol smal-scherm-regels, anders
> lopen de titel en de navigatie over elkaar.
> Klikken werkt **beide kanten op**: een sectie in het paneel schuift de balk
> naar de bijbehorende kop (die kort oplicht), en een kop in de balk springt naar
> die sectie in de tekst — gekoppeld op genormaliseerde titel.

> **Verhaaltekst per akte.** De lopende tekst van een hoofdstuk staat in
> `meta.hoofdstukken[key].tekst` en verschijnt als sectie **Verhaal** boven het
> regie-script in de Aktes-tab. Twee wegen naar binnen: een `.md` inlezen (de
> **browser** leest het bestand en stuurt de tekst, dus geen aparte upload-route)
> of plakken met het potlood. Endpoint: `PUT /meta/akte/:key/tekst`.
> **De `[[ ]]` zijn niet alleen opmaak.** `GET /meta/akte/:key/namen` haalt de
> wikilinks uit de tekst en zegt per naam: heeft hij een **kaartje**
> (`entities.json` + documenten, genormaliseerd via `_impNorm`), en is hij
> **nieuw** of **terugkerend** — dat laatste door te vergelijken met de teksten
> van alle aktes met een lager `num`. Een alias (`[[Naam|zoals getoond]]`) en een
> dubbele vermelding tellen als één naam. Namen zonder kaartje krijgen in de
> namenrij een keuzelijstje om er meteen een aan te maken.
> Dit is ook de opstap naar het afleiden van `entity.links` uit de teksten (nog
> te doen; zie de valkuil bij de Verbindingen-tab hieronder).

> **Wat een tegel laat zien is een eigen keuze — kijk wat de kaart had.**
> Dit is nu **drie keer** misgegaan, steeds hetzelfde: een signaal dat op de
> oude `.entity-card` stond bleef bij de overstap in die renderer achter,
> zonder dat iets stuk leek. De schadepil van een wapen (de AC-pil van een
> harnas ging wél mee), de pil *Geheim onthuld* waarmee een speler ziet bij
> wélk kaartje iets nieuws staat, en de herkomsttag van een eigen spreuk
> (*Eigen* / *Zelf verzonnen* / *Aangepast* / *Overgenomen*) — die laatste op
> 25 nov 2026 hersteld als `_herkomstMerk()` in `render-spreuken.js`. Ritual,
> Concentration en de wegwijzer naar buiten bleken wél bereikbaar, één tik
> dieper op de bladen van de open tegel; de herkomst nergens, en juist die
> heeft gevolgen (hij zegt wat uit andermans boek komt).
> Hersteld als `_tegelWorpPillen()`, `_tegelGeheimMerk()` en `_herkomstMerk()`.
> **Nagelopen op 25 nov 2026 met `node scripts/css-nalopen.js --sinds <commit>`:
> er is geen vierde.** Die stand vergelijkt wat de renderers vóór een verbouwing
> uitstuurden met nu; alles wat eruit kwam bleek hernoemd (`houding-*` →
> `tegel-houding-*`) of bewust vervangen (het lint van een favoriet werd een
> ster, de level-upbalk werd een penning met een XP-ring). Dat is de vraag die
> je na élke verbouwing stelt — niet "wat is dode CSS" (dat zijn er twaalfhonderd
> en het is opruimschuld), maar "wat stuurde deze renderer eerst uit en nu niet
> meer".
> Komt er weer zo'n overstap, loop dan de oude renderer regel voor regel na:
> wat daar op het beeld lag hoort ergens op de tegel terug — of bewust niet,
> en dan hoort dát opgeschreven te staan.
>
> **Zichtbaarheid zit op het kaartje en geldt voor de actieve party.** Dat is de
> regel in de hele app, en een dungeon week ervan af: die had een venster met
> een tabel van álle party's, achter een knop tussen de tekengereedschappen. Nu
> staat er een oogje op het dungeonkaartje in de galerij dat drie standen
> doorloopt voor de **actieve** groep — verborgen → zichtbaar met fog-of-war →
> uitgespeeld (`_dngToegangStand` / `window._dngToegangCycle`, bovenop
> `partyAccess`/`partyCompleted`). De andere party's houden hun eigen stand.
>
> **Kaart bewerken is een echt formulier geworden.** Een hoofdkaart had alleen
> naam en beschrijving; er is een **Soort** bij (`_KAART_SOORTEN`, ook
> server-side bewaakt — Wereld, Continent, Streek, Stad, …) die op het kaartje
> in de galerij als badge staat in plaats van het generieke "Hoofdkaart", en een
> **focuspunt** (`thumbFocus`), want dat kaartje snijdt de afbeelding bij. Beide
> kaartsoorten gebruiken daarvoor de gedeelde kiezer `window._fpBlokHtml`.
> De uitleg onder *Verdieping* is weg en zit nu in de hulptekst
> (`hulp_kaart_wereld` / `hulp_kaart_dungeon`), zoals afgesproken.
>
> **De sluitknop hoort in de balk.** De zwarte ronde knop zweefde over het beeld
> (en lag over de werkbalk van de dungeon). Beide weergaven tekenen hem nu zelf
> in hun eigen balk, in perkamentstijl, wanneer `body.kaart-fs-active` staat.

> **De dungeonkaart hangt in dezelfde fullscreen-overlay, met dezelfde
> valkuilen.** `.dng-overlay` (elk dungeonvenster, inclusief *Nieuwe dungeon*)
> stond op z-index 500 onder die overlay van 1200: de knop leek kapot terwijl
> het venster onzichtbaar eronder opende. Ook de werkbalk liep onder de ronde
> sluitknop door. Beide opgelost met `body.kaart-fs-active`-regels — check dat
> bij elk nieuw venster dat vanaf een kaart opent.
>
> **Dubbelklikken zoomt, overal.** Ook hier, maar alleen met het
> selecteergereedschap: bij de polygoon sluit een dubbelklik de vorm die je
> tekent.
>
> **De naam van een onthulde kamer is het geheim, niet de vorm.** `GET /dungeons`
> stuurde een speler álle kamers mét naam; de mist verborg ze alleen in beeld.
> Wie in de netwerktab keek las "Schatkelder" voordat zijn personage er ooit
> geweest was. De **vorm** moet wel mee (daar tekent de client de mist mee), dus
> nu gaat de naam pas mee zodra de kamer voor díé party onthuld is — en de
> conditie-iconen ook. Zelfde soort lek als destijds bij een vaag document.
>
> **`_activeGroupId()` viel terug op de naam `'groep1'`.** Die groep bestaat in
> geen enkele campagne meer: een onthulling belandde dan bij een partij die
> niemand heeft, en de spelers zagen niets. Nu de eerste échte groep.
>
> **De kamerzijbalk, op één plek herzien.** De naam draagt de verdieping (twee
> lagen hebben vaak dezelfde kamernaam), onthullen is een **oogje** naast de
> titel in plaats van een groene balk over de volle breedte, en onder de naam
> staat de **aantekening van de DM** — niet de vorm van het vlak, die je zelf
> getekend hebt. *Bewerken* en *Verwijderen* staan naast elkaar. De
> symboolknoppen dragen hun eigen kleur, zodat de schedel niet wegvalt tussen
> drie andere lijntekeningen. Wegklikken op een leeg stuk kaart sluit de
> bewerkstand: selectie los, handvatten weg, zijbalk leeg.
>
> **Gevechten koppel je net als vondsten.** Sectie *Tegenstand* in de
> kamerzijbalk: een nieuw gevecht maken, een bestaand koppelen, starten (via
> `dmPanel.encStart`, die ook waarschuwt als er al een gevecht loopt) of
> loskoppelen. De koppeling staat op de **encounter** (`dungeonId`/`roomId` in
> `encounters.json`), niet in de dungeonkaart — zelfde reden als bij loot: de
> kaart gaat over vorm en mist, en hetzelfde gevecht moet ook los te starten
> zijn. De schedel op de kaart volgt die koppeling, zoals het muntje de vondst
> volgt.
>
> **Het afgeleide muntje is de knop.** Klikken op het muntje van een kamer met
> een gekoppelde vondst bouwt de verdeling en opent het lootvenster — anders zie
> je het icoon liggen en moet je de vondst alsnog in de zijbalk opzoeken. De
> schedel blijft bewust een markering: een gevecht start je niet met een klik op
> een icoontje van een halve centimeter.
>
> **Kamers zijn te verslepen en bij te stellen.** Met het selecteergereedschap
> verschuif je een kamer door hem te slepen; de geselecteerde kamer krijgt
> **handvatten** op elk opgeslagen punt (twee bij een rechthoek of ovaal, één per
> hoek bij een polygoon) waarmee je hem bijstelt. Alles werkt op dezelfde
> `points` in procenten, dus vorm en opslag blijven hetzelfde; opslaan gebeurt
> bij het loslaten. Slepen op een leeg stuk kaart pant nog steeds.
>
> **Wat je aanwijst, pak je.** Kamers overlappen elkaar vaak (elke kamer tekent
> zijn eigen buitenmuur); het slepen gebruikt het SVG-element waarop je drukt, en
> dat is de bovenste — precies wat je ziet liggen. De selectie was daarnaast een
> dun goudlijntje op een drukke plattegrond: nu een vollere lijn met een lichte
> vulling, zodat je ziet wélke kamer je beet hebt.
>
> **Het verbindingsgereedschap is eruit.** Een verbinding was een stippellijn
> tussen twee kamers die de speler te zien kreeg zodra één ervan onthuld was —
> een hint dat er verderop meer is. Mechanisch deed hij niets, en naast de kamers
> zelf voegde hij in de praktijk niets toe. Wat al getekend is blijft staan en
> blijft te verwijderen in de kamerzijbalk; alleen bijtekenen kan niet meer.
>
> **Eén vakje is vijf voet, en dat is geen instelling.** Er stond een invulveld
> *Hoeveel voet is één vakje?* met een getal dat niemand ooit wil veranderen en
> dat wél overal in de berekening meeliep. Weg; `VOET_PER_VAK` bovenin
> `render-dungeon.js` is de enige plek waar het nog staat.
> **De stijlnamen zeggen wat je ziet, niet waar het ligt.** "Grafkelder", "Grot"
> en "Riool" beloofden een plek, en dan past een blauwe zaal er niet meer onder:
> nu Donkersteen, Perkament, Leisteen, Blauwdruk en Mosgroen. De `id`'s blijven
> zoals ze waren (`steen`, `grot`, `riool`) — hernoemen zou elke bestaande kaart
> raken.
> **Labels zijn zelfstandige naamwoorden, geen vragen** (*Herkomst*, *Grootte*),
> en de uitleg eronder is naar de hulpknop verhuisd — `hulp_dungeon_nieuw`, die
> er helemaal niet was.
> Twee opmaakdingen die uit de donkere-ondergrond-tijd kwamen: de stijlnaam
> onder het staaltje stond in lichtbeige op perkament (contrast 1,6, dus
> onleesbaar), en de maat-uitrekening stond in het handschriftlettertype en
> cursief alsof het een aantekening was. En *Plattegrond uploaden* en *Zelf
> tekenen* waren twee verschillend gevormde knoppen terwijl het twee kanten van
> dezelfde keuze zijn; nu één strook met twee gelijke helften.

> **Een trap heet een doorgang.** In beeld dan: het kan net zo goed een lift, een
> luik of een teleportcirkel zijn. De sleutel in de data heet nog `trapNaar` —
> hernoemen kost een migratie en levert niets op.
>
> **Ronde kamers.** Naast rechthoek en polygoon is er een **ovaal**
> (`shape: 'ovaal'`). Hij bewaart precies hetzelfde als een rechthoek — twee
> punten, het omhullende vak — en tekent daar een `<ellipse>` uit. Zo hoefde er
> niets te veranderen aan de opslag, de mist-maskers of het slepen: alleen de
> vorm die eruit komt en de raakvlaktoets (`_pointInRoom` doet de
> ellipsvergelijking). Bewust een ovaal en geen strakke cirkel: dezelfde
> sleepbeweging, en een langwerpige zaal kan ook.
>
> **De werkbalk is alleen nog gereedschap.** De kaartkiezer, *+ Nieuw* en de
> prullenbak zijn eruit: aanmaken, verwijderen en kiezen doe je in de galerij,
> waar de kaartjes staan. Wat je nu bekijkt staat als naam in de kop
> (`.dng-kaart-naam`, met de verdieping erachter), en wisselen gaat met de
> verdiepingsstrook. Die loopt van **kelder naar zolder** (−1 · BG · 1), zoals je
> een gebouw leest; hij stond omgekeerd. De balk breekt niet meer af zodra de
> gereedschapshint verschijnt: één regel, en de hint krimpt mee met zijn tekst in
> de tooltip.
>
> **Party-toegang is geen gereedschap.** Die knop stond tussen rechthoek,
> polygoon en verbinding; wie een dungeon mag zien is een eigenschap van de
> kaart en staat nu in *Kaart bewerken* (galerij), naast naam, beschrijving en
> verdieping. Het oude venster is verwijderd, niet gedupliceerd.
>
> **Conditie-iconen kwamen uit twee bronnen.** `COND_TYPES` had naast `svgName`
> ook een emoji, en juist die werd op de kaart getekend (als `<text>`) terwijl de
> zijbalk de sprite gebruikte. Nu één bron: een genest `<svg>` met een `<use>`
> (`_condSpriteSvg`), met kleur per soort en een donkere gloed zodat een
> lijnicoon niet wegvalt in een drukke plattegrond.
>
> **Het muntje volgt de vondst.** Een kamer met een gekoppelde vondst
> (`loot.json`) krijgt het Buit-icoon vanzelf, **alleen op het scherm van de
> DM** en met een stippellijn. Anders leg je "hier ligt iets" twee keer vast —
> als vondst én als handmatig icoontje — en lopen die uit elkaar. Wat de speler
> ziet blijft een bewuste keuze van de DM.

> **Eén kaartje, meerdere plattegronden.** Bij het aanmaken geef je meteen alle
> verdiepingen op (*Verdieping erbij*), elk met een eigen nummer en afbeelding,
> plus een **omslagafbeelding** voor op het kaartje. De app maakt er één kaart per
> verdieping van met een gedeeld **`gebouwId`**; de galerij toont ze als één
> kaartje met knopjes (−1 · BG · 1) en het oogje zet de zichtbaarheid van het
> **hele gebouw** — anders bleef de kelder dicht omdat je de begane grond had
> onthuld. `_verdiepingenVan()` kijkt nu eerst naar dat `gebouwId` en daarna pas
> naar de trappen: trappen teken je later, maar bij elkaar horen ze meteen.
>
> **Verdiepingen in een dungeon.** (In beeld heet een trap een *doorgang*.) Een kaart kan een `verdieping` hebben
> (0 = begane grond, negatief = kelder; leeg = hoort niet bij een gebouw met
> verdiepingen), in te stellen bij *Kaart bewerken* in de kaartengalerij. Welke
> kaarten samen één gebouw vormen is **afgeleid uit de trappen ertussen** — geen
> apart `gebouwId`, dus de DM vult alleen het nummer in en tekent de trap.
> Een **trap is een kamer met `trapNaar: {mapId, roomId}`**: op de kaart een pijl
> (omlaag, of 180° gedraaid als het omhoog gaat) die je naar die verdieping
> brengt met de doelkamer geselecteerd — daardoor zweeft een kleine kelderkaart
> niet meer gecentreerd in het niets. Trappen worden **tweezijdig** gelegd: de
> tegenhanger wordt automatisch aangemaakt en bij verwijderen ook weer opgeruimd.
> Een trap **telt niet mee** in de onthul-teller (het is doorgang, geen kamer om
> te ontdekken). Bovenin staan de verdiepingen als knopjes (BG · 1 · −1);
> `_verdiepingStripHtml()` bouwt ze, `_verversVerdiepingen()` houdt ze bij.
> Let op: `_renderMapView()` tekende de kamerlijst pas ná het laden van de
> afbeelding — bij een kaart zonder afbeelding bleef de lijst van de vórige kaart
> staan. Dat luistert nu ook naar `error`.

> **De focuspunt-kiezer staat op één plek.** `window._fpBlokHtml({src, value,
> previews, naam})` in `render-campagne.js` bouwt het blok; `_fpDown/_fpMove/
> _fpTouch/_fpApply/_fpTeken` bedienen het en `_fpZetBron(fileId)` verzet de
> bron. Gebruikt door de kaartjes-editor (previews *Kaartje* + *Portret*), de
> **aktebanner** (`render-archief.js`, preview *Banner*) en het **spreukdetail**
> (`render-spreuken.js`, in een uitklapper; bewaart meteen via de hook
> `window._fpOnChange`). Er waren drie eigen versies, en twee ervan toonden de
> afbeelding **cover** terwijl `_fpApply` contain-wiskunde doet — je klik landde
> daar dus ergens anders dan waar je wees. De kiezer toont altijd de héle
> afbeelding; de previews laten de echte uitsnede zien.
> Let op: de id's binnenin (`fp-wrap`, `fp-input`…) zijn vast en er kan meer dan
> één kiezer in de DOM staan (een spreukvenster bovenop een editor). Daarom zoekt
> `_fpBlok()` het laatste **zichtbare** `.fp-blok` en worden de velden dáárbinnen
> gezocht — vandaar ook dat `.fp-blok` een echte box moet houden
> (`display:contents` zou `offsetParent` op null zetten).

> **Illrigger wordt niet meer meegeleverd** (20 okt 2026). Hij kwam op verzoek mee als
> canon, maar de campagne heeft hem zelf weggehaald en wil hem ook niet in de seed. Vijf
> bestanden noemden hem: `class-progression.json` (met vijf subclasses),
> `features-elders.json` (de class én die vijf), `volken-klassen.json`,
> `klasse-basis.json` en `KLASSE_ICOON` in `render-vaardigheden.js`. De app levert nu
> veertien classes mee.

> **Standaard-statblokken (SRD 5.2) worden meegeleverd.** `bronnen/srd-monsters.json`
> (331 wezens, 466 kB) komt uit `node scripts/srd-2024/srd-monsters.js --schrijf`
> — Open5e, document `srd-2024`. Die tekst staat onder CC BY 4.0 en gaat dus bij
> **elke** campagne compleet de deur uit; `bronVoor()` kent er geen kale variant
> van, want dat onderscheid bestaat alleen voor bestanden met PHB-tekst.
> Vervangt de oude live-import bij `dnd5eapi.co`: dat was een externe host in het
> pad van een DM midden in een sessie, én de editie van 2014.
>
> **Waar je ze gebruikt:** de regel *Standaard statblok* boven het statblok in de
> personage-editor én boven elke tier (`window._presetRijHtml(tier)` /
> `_presetVullen` in `render-campagne.js`; `_PRESET_VELD` is de enige plek waar
> de sleutels van de bron en die van ons blad elkaar raken), en de uitklapper in
> de monster-editor (`_srdSearch`/`_srdImport` in `dm-panel.js`, nu lokaal en dus
> per toetsaanslag). 26 generieke NPC's (`npc: true`) staan vooraan — een
> herbergier die zich verweert is een *Guard*, geen Aboleth.
>
> **Drie dingen zet het script recht** (systematisch fout bij Open5e, zie de
> commentaren daar): `armor_detail` staat op "natural armor" bij 330 van de 331,
> `speed_all` vult de afgeleide kruip-/klim-/zwemsnelheden in die in 2024 voor
> iedereen gelden, en `size` is "Small" bij álle humanoids. Dat laatste klopt
> niet — de SRD schrijft daar "Small or Medium" — maar zó zetten we het er ook
> niet in: een preset vult het blad van één personage, en op dat blad is de
> keuze gemaakt (deze wachtpost is een mens, geen gnoom). Een NPC-preset krijgt
> dus **Medium**; "Small or Medium" hoort bij een sjabloon, niet bij een
> exemplaar, en staat daarom ook niet in `_SB_SIZES`.

> **Bij een standaard-statblok hoort een roddel.** `bronnen/srd-monsters.json`
> draagt per wezen een `roddel` — het gerucht dat de Magizoöloog op *deels*
> onthult — voor 200 van de 331. Gegenereerd met
> `node scripts/srd-2024/srd-roddels.js --schrijf`, **afgeleid uit het statblok**
> en nooit verzonnen: elke regel hangt aan een trait met een vaste naam, een
> immunity of een zintuig, en vuurt er niets, dan komt er geen roddel (131
> wezens, bijna allemaal gewone dieren en humanoids zonder traits — een kat
> heeft niets te verbergen). Het kwaliteitsfilter is *alleen wat je niet ziet*:
> "hij vliegt" is geen gerucht, "breng hem in de zon en hij mist" wel. Vandaar
> ook dat gif uit de lijst schadesoorten is gelaten — dat zou op 120 undead en
> constructs komen te staan, en wat overal geldt is geen nieuws. Per wezen gaan
> de twee best scorende regels mee, in de volgorde van `REGELS` in dat script.
> `_srdImport` vult het veld alleen als het leeg is, dus wat de DM zelf schreef
> blijft staan. Bewaakt door `tests/bronnen.test.js` (samengestelde zinnen heel,
> en er wordt niets verzonnen voor wie niets te verbergen heeft).

> **Aanmaken en bewerken namen niet hetzelfde aan** (26 nov 2026).
> `PUT /entities/:type/:id` doet `{ ...bestaand, ...req.body, id }` en neemt dus
> élk veld over; `POST /entities/:type` bouwt het kaartje uit een **vaste lijst
> van zeven** (`id, name, icon, subtype, data, links, stats`) en liet
> `statblockTiers` stilzwijgend vallen. In de app viel dat niet op — de editor
> maakt eerst een leeg kaartje aan en bewaart daarna — maar een script of een
> import die een kaartje mét gedaantes aanmaakt raakte ze kwijt zonder
> foutmelding. `_tiersMetId()` is nu de ene plek die de ids stempelt, voor
> allebei de routes. Komt er een nieuw veld op een kaartje bovenáán (niet in
> `data`), kijk dan of POST het ook aanneemt.
> Bewaakt door `tests/kaartje-per-party.test.js`, dat ook de **stand per party**
> vastlegt: `groups[gid].tierStand` stond nergens in een toets, terwijl daar al
> eens het hele statblok door lekte.

> **Meerdere statblokken op één kaartje (tiers).** Dezelfde man is niet elke akte
> dezelfde tegenstander. `statblockTiers` op een personage-kaartje bewaart de
> extra versies; `stats` blijft de **basis** en ligt onder elke tier, dus een tier
> zegt alleen wát er anders is. Twee smaken, één datamodel:
> een **dier** schaalt op het level van het baasje (`minLevel`, `_activeTier()`),
> een **NPC** heeft gedaantes waarvan de DM **per party** kiest welke geldt —
> `groups[gid].tierStand[entityId]`, endpoint `PUT /entities/:type/:id/tier`
> (`{gid, tierId}`; `'basis'` zet hem terug). Server-helpers: `_tierRegels()`
> (geeft elke tier een id, terugval `t0`, `t1`… zoals bij de geheimregels),
> `_tierStand(g, entity)` en `_tierToegepast(entity, tier)`.
> **Wat de speler ziet: niets.** `filterEntityForPlayer` gooit `stats` er al af
> (een statblok gaat nooit naar een speler; wat hij van een wezen weet loopt via
> het bestiarium, dat per kennisniveau afknipt) en sinds 9 sep ook
> `statblockTiers` — dat verklapt de gedaantes die hij nog niet ontmoet heeft.
> Let op de volgorde: een eerste versie zette de tier van de eigen party terug
> ín `stats`, ná die delete, en dáármee lekte juist elk kaartje mét tiers zijn
> hele statblok. `tests/filter.test.js` bewaakt het nu. **In een gevecht:** `_syncMonsterVanKaartje()`
> spiegelt het kaartje zoals de **actieve** party het kent (een gevecht gaat over
> één groep, en de combatant bevriest zijn cijfers bij het opstellen), en de
> tier-route hersynchroniseert. De keuzestrook staat boven het statblok in het
> detailvenster (`.tier-strook`, DM-only, en `geenprint` — in een afdruk valt er
> niets te kiezen; de gekozen gedaante komt daar in de **titel** te staan, zodat
> twee uitdraaien van dezelfde man uit elkaar te houden zijn); de editor toont dezelfde tier-velden
> als bij een dier, maar zonder "vanaf level" (`_tierVoorDier` in
> `render-campagne.js`).
>
> **HP uitrollen of het gemiddelde nemen — per monsterregel.** Het hp-veld van
> een statblok schrijft allebei op: `"65 (10d8+20)"`. Het getal vooraan is het
> gemiddelde en blijft de standaard; `row.hpRoll` op een encounterregel zegt dat
> er gerold moet worden. Dat gebeurt **server-side bij het opstellen**
> (`_hpUitrollen` in `POST /encounters/:id/start`) en **per exemplaar**: vier
> goblins krijgen vier totalen. Dat kan niet in de editor, want een regel bewaart
> één getal. Wat er gerold is komt in de gevechtslog te staan.
> De keuze staat naast het Max HP-veld waar hij over gaat, met één balk erboven
> (*Gemiddelde / Uitrollen*) die alle regels ineens omzet. Bewust **geen**
> campagne-instelling (te bot, en je vergeet dat hij aanstaat) en **geen** vraag
> bij het starten (elke keer een klik voor iets dat je per encounter één keer
> beslist). Een monster zónder worp in zijn statblok krijgt de knop niet — 13 van
> de 57 in Grisburgh hebben alleen een kaal getal, en een knop die niets kan doen
> is erger dan geen knop.

> **Bij het bouwen van een encounter** staat onder een monsterregel die van een
> kaartje komt de regel *"Deze party kent hem als"* met een keuzelijst
> (`_encTierRegel` / `encTierChange` in `dm-panel.js`); `GET /monsters` levert
> daarvoor `_tiers` en `_tierActief` mee. Omzetten verzet de **party**-stand —
> niet iets in de encounter zelf, want dan zou het gevecht iets anders zeggen dan
> het kaartje dat de spelers zien. De Max HP van de regel loopt mee.

> **De 19 losse NPC-statblokken zijn samengevoegd** met hun kaartje
> (`scripts/npc-statblok-naar-kaartje.js`, 8 sep 2026): 11 hadden een kaartje en
> kregen `entityId` + de ontbrekende velden uit de bibliotheek; het monster-id
> bleef staan want 11 encounters wijzen ernaar. Bewust **geen** automatische
> tiers — een tier maak je zelf. De 38 gemelde verschillen (kaartje wint) staan
> in de kopie `.voor-npcstatblok.<datum>.json` naast de datafiles.

> **Filmpje bij een personage.** Het bestand heet `<entityId>_video`; daar kijkt
> `routes/auth.js` rechtstreeks naar (het veld `data.portraitVideoId` bleek ooit
> onbetrouwbaar). Het speelt op de **landingspagina** tijdens het inzoomen op een
> portret, en in het spelersdashboard bij een klik op het portret. Uploaden gaat
> nu via de personage-editor (sectie *Filmpje*, alleen bij een bestaand kaartje).
> **Er is geen ffmpeg** — niet lokaal en niet op de server — dus knippen of
> hercoderen kan niet: te groot (>8 MB) weigeren we vóór het uploaden, en te lang
> laten we toe maar het **afspelen** stopt na 6 seconden
> (`LANDING_VIDEO_MAX_SEC` in `app.js`). De duur wordt vóór het uploaden in de
> browser gemeten met een `<video>`-element, dus er gaat niets onnodig over de
> lijn. In het dashboard speelt het filmpje wél helemaal uit: daar klikt de
> speler er zelf op.

> **Spelers geven elkaar voorwerpen.** `POST /items/:itemId/geef` met
> `{targetId}` — **direct**, zonder tussenkomst van de DM: aan tafel schuif je een
> ding over de tafel en dan is het van de ander. Knop *"Geven aan…"* onder een
> voorwerp in de Boedel, met een klein menu van je medespelers (portret + naam).
> Werkt voor voorwerp-kaartjes (`itemOwners`, ook stapelbaar — de hele stapel
> verhuist en telt op bij de ontvanger) én losse boedelregels (`playerItems`).
> Grenzen: alleen je eigen spullen, alleen binnen je eigen party, niet aan
> jezelf, en de DM kan het per party uitzetten met `tradeAllowed`. **Geld gaat
> niet zo** — dat heeft zijn eigen wegen (gedeelde beurs, losse munten).
> Het oudere verzoek-met-goedkeuring (`/items/:itemId/request`, `type:'trade'`)
> blijft bestaan maar wordt door de frontend niet gebruikt.

> **Printbare character sheets (DM).** `lib/character-sheet.js` rendert een print-pagina
> met een blad per personage; `GET /api/characters/:id/sheet` (één) en `GET /api/party/sheets?groep=`
> (hele groep) zijn **DM-only**. De DM opent 'm en drukt op print — of bewaart als pdf via het
> printdialoog. Bewust **geen fillable WotC-pdf**: dat formulier heeft geen vakjes voor boedel,
> de eigen munt (Florinde/Knaker/Centeling) of factie-titels, knijpt de spreukenlijst dicht op
> 28 regels en zou een template van 15,5 MB buiten git op de server vragen. De browser is al een
> prima pdf-generator, dus dit kost géén extra dependency.
> Bladen: 1 = abilities/saves/skills (met passive Perception/Insight/Investigation als
> eigen reeks kadertjes), stats, HP, attacks & cantrips, proficiencies, **Class Resources &
> Traits** (`playerTraits` + `playerTrackers`, gevuld bolletje = verbruikt, met een
> "blad N"-verwijzing naar de uitleg) en een gelinieerd **Notes**-veld dat met `flex:1` de
> restruimte pakt. **Inventory** (voorwerp-kaartjes uit `groups[gid].itemOwners` + losse
> `playerItems`, plus de beurs) krijgt **altijd** een eigen blad — inline onderaan blad 1
> paste het in de praktijk nooit, en de schatting die dat moest beslissen liet de browser er
> soms een pagina bij breken; de voorwerp-uitleg vult de rest van dat blad. Daarna
> spellcasting + spreukentabel, spell descriptions (volledige teksten) en features & traits
> uit `progression.json`. Elk blad heeft een voettekst met naam + campagne/groep +
> "blad X van Y" — per personage genummerd, zodat een uitgedeelde stapel te sorteren is.
> Rechtsboven op blad 1 staan de **party-portretten** (`/api/thumb/<imageId|entityId>` +
> `imgFocus`, initialen als vangnet).
> **Zelf pagineren:** `mdBlok()` schat per tekstblok de hoogte (±140 tekens per regel,
> gekalibreerd op een geprinte pdf) en `pakInBladen()` verdeelt de blokken over bladen, zodat
> "blad X van Y" niet liegt. Controle: print naar pdf en vergelijk het aantal fysieke
> pagina's met het laatste "blad X van Y" — die moeten gelijk zijn.
> Dat doet **`node scripts/afdruk.js <url> <uit.pdf>`** (met `DM_WW`): hij logt in, drukt af
> via Chrome, telt de `/Type /Page`-objecten in de pdf en legt dat naast de voetteksten.
> Gemeten op 25 nov 2026: Testgroep 26 = 26, en de drie zwaarste bladen (8/8/9) kloppen.
> Let op: de campagne haalt hij uit `?campagne=` en níét uit het pad — een sheet-url begint
> met `/api/…`, dus het eerste padstuk is "api".
> **Markdown in bronteksten:** `mdInline()` doet `**vet**`, `*cursief*` en `_cursief_`;
> `mdBlok()` doet daarnaast `|`-tabellen (Nathair's Mischief) en `###`-kopjes. **Beurs:** zelfde regel als `_effectiveCurrency()` — staat de
> gedeelde beurs aan, dan is dát de partybeurs en telt `playerCurrency` niet mee.
> **Tekstopschoning:** SRD-teksten dragen markdown (`**_Sound._**`) en afbreekstreepjes uit
> de bron-pdf ("repre- sented") mee; `schoon()` + `mdInline()` in `lib/character-sheet.js`
> halen die eruit. Triggers: knop **Sheets** in de Aktes-tabkop,
> een scroll-icoon in de **regie-balk**, en een herinnering direct na `_regieBalkPauze()`
> (einde sessie = definitieve stand van level, HP en boedel).
> Let op bij CSS-wijzigingen: het `@media print`-blok staat **onderaan** de stylesheet — bij
> gelijke specificiteit wint de laatste regel, en `.balk { display:flex }` overrulde anders
> `.geenprint { display:none }`.

> **Het spreukenboek: gedrukt is van het boek, geschreven is van jou** (25 dec
> 2026). Het hele boek is opnieuw opgemaakt. De opmaak van het boek zelf staat in
> **één** blok onderaan `theme.css` (*HET SPREUKENBOEK*); badges, material, de
> worpkaart en *Spreuken toevoegen* houden hun eigen regels hogerop.
> - **De spreuk staat in Crimson Text, alleen de incantatie in Kalam.** Zo zie je
>   zonder label wat van jou is.
> - **Kleur komt van twee kanten.** De school zet `--diep`, `--verf` en `--inkt` op
>   de **bladzijden** en niet op het boek: een omslaand blad is een kopie en houdt zo
>   de kleur van zijn eigen spreuk. De class zet `--sb-leer` op de kaft, uit
>   dezelfde `STIJLEN` als de dobbelstenen.
> - **`public/js/sigil.js` tekent de cirkel** van een spreuk zonder plaat: naam
>   rondom, een figuur per school (`FIGUUR` met passer en liniaal, `GETEKEND`
>   met een penseelstreek: `streek()`; `HART` is het embleem in het midden, `TEKENWIJZE` hoe de lijnen verschijnen; het toeval van de spreuk kiest), elk met een eigen opkomst en ontlading
>   in de css, level + 3 punten, penningen voor V/S/M, een draaiende ring bij
>   Concentration, stippen bij een Ritual. Wat er te kiezen overblijft komt uit het
>   `index` (`reeks()`), nooit uit `Math.random()`. Letters staan los gedraaid en niet
>   op een `<textPath>`: die wijst naar een id, en kopieën verliezen hun id's.
> - **Cirkel, afbeelding of schets kiest de speler** (één knop bovenin, `localStorage`
>   `sbCirkels:<charId>`). De plaat blijft op het spreukkaartje in het Heldenboek.
> - **Wat buiten het boek steekt hoort in `.sb-bak`**, niet in `.sb-book`: dat knipt
>   af. Daar hangen de level-tabjes en het toneel van `omslaan.js` (`slaOm`, `slaOpen`).
> - **Het lint** ligt in de bladzijde (dus het draait mee) en zijn eind hangt in
>   `.sb-bak` (dus het steekt eruit); `sb-bak--lint` houdt die twee gelijk.
> - **De tekst gaat voor.** Material is één regel, Duration laat *Concentration* weg (dat staat
>   al op de knop) en op een telefoon klapt de plaat in zodra je doorleest (`_sbLezen()`, alleen
>   als er daarna nog te schuiven valt, anders klappert hij).
> - **Een spell slot is een bolletje**, geen kaars: dat was te veel beeld voor een
>   teller die je in één oogopslag wilt lezen.
> - De Boedelinventaris leent `.sb-balk-knop` voor zijn sluitknop.
> - **Wat je aan een spreuk omzet staat in één rij onder de naam**: Paraat, Concentration en Materiaal, even groot
>   (`.sb-badge--knop` en `.sb-prepared-zone`). Wat het materiaal is en kost staat bij de gegevens.
> Bewaakt door `tests/spreukenboek-opmaak.test.js` (ids, klassen en contrast) en
> `tests/omslaan.test.js`.

> **De deur Familiars groepeert op *wat roept het op*** (26 nov 2026). Hij
> stopte twee vragen in één la: hij heette Familiars — "wat loopt er met me
> mee" — maar zijn ruggengraat was **CR**, en dat is de Wild Shape-vraag. De
> filterchip las daardoor als een willekeurig onderscheid (Beasts tegenover
> Metgezellen) terwijl die metgezellen zélf familiars zijn. De tweede laag is
> nu `OPROEP` in `render-vaardigheden.js`: *Spreuk · Class feature · Feat ·
> Voorwerp · Van deze wereld · Beest*, met de CR-ladder binnen die laatste.
> `GET /bron/metgezellen` levert er twee groepen bij die er nog niet waren: een
> **voorwerp** dat oproept (`data.metgezel` op een voorwerpkaartje, tien
> figurines in de SRD-presets) en de **dier-kaartjes** van de campagne zelf.
> Die laatste dragen géén `herkomst: overgenomen` — ze komen niet uit een boek,
> en dat is precies het verschil dat die groep maakt.
> **En de richting is omgedraaid.** *Laad in het bestiarium* is de
> hoofdhandeling geworden in plaats van een voorwaarde: er stond *"wil je hem
> aanpassen, dan hoort hij eerst in je bestiarium te staan"*, en dat leest als
> een hindernis terwijl het precies is wat je hier komt doen. Bij een
> **gedaante** van een metgezel staat nu een **+** naast elke vorm die we
> kennen (`laadInBestiarium`): dat was twee sprongen — eerst naar de deur
> Beasts, daar zoeken, dán overnemen — voor iets wat je hier al wist. Staat
> het wezen er al, dan springt hij erheen in plaats van een tweede kopie te
> maken.
> **En je kunt er sleutelen.** Een metgezel heeft *Naam in jouw wereld* en
> *Gedaantes*: leeg = hou wat het boek zegt (de bronwaarde staat als
> placeholder, zodat je ziet wát je overschrijft). Opslag in
> `meta.naslagkaarten['metgezel:<bronnaam>']` als `eigenNaam` en `vormen` —
> zelfde patroon als `spells.json → eigen[index]`: de bron blijft de bron en
> dit wint bij het tónen.
> **Let op twee botsingen, allebei om dezelfde reden.** In `PUT
> /meta/naslagkaart` is `naam` al de **sleutel**; een overschrijving van de
> naam heet daarom `eigenNaam`. Stuur je `naam`, dan schrijft hij onder een
> nieuwe sleutel, geeft 200 en slaat niets op. En `_bakSleutel` hangt aan
> `bronNaam || naam`, niet aan `naam`: anders zoekt de editor na een
> hernoeming onder de nieuwe naam en is het kaartje zijn eigen bewerking
> kwijt.
> **En je kunt er een toevoegen die in geen enkel boek staat.** De **+** achter
> Familiars; opslag in `meta.eigenMetgezellen`, in exact de vorm van
> `bronnen/metgezellen.json` — in de campagne en niet in de broncode, zelfde
> afspraak als bij een eigen spreuk. Vier velden bepalen hem (naam, wat hem
> oproept, de groep, zijn gedaantes); de rest loopt langs dezelfde weg als bij
> een familiar uit een boek. Bij hem opent het potlood de **hele** editor en
> niet de overschrijflaag: er is geen bron om naast te zetten. Verwijderen
> neemt zijn naslagkaartje mee — een plaat of aantekening van iets dat niet
> meer bestaat is een wees die nergens meer opduikt.
> Bewaakt door `tests/familiar-eigen.test.js` (13).
> **Valkuil bij het verbouwen van de filterbalk:** `_filterBar` gebruikt
> `soorten`/`_filters.soort` op vier plekken, niet één. Twee ervan stonden
> dertig regels verderop (de controle *valt de bron samen met de soort* en
> `binnenEenSoort`), en een gemiste hernoeming laat het hele Heldenboek hangen
> op "Naslag laden…" — zonder foutmelding in beeld, want de afwijzing komt uit
> een `await` in `renderVaardigheden`. Zoek op het kale woord, niet op de
> eerste treffer. Plan en openstaande stappen: `docs/voorstel-familiars.md`.

> **Een eigen beest stond nergens** (26 nov 2026). Achter de deur *Familiars*
> horen de SRD-beesten én wat de campagne zelf als Beast in haar bestiarium
> heeft; datzelfde lijstje voedt de gedaantes van Wild Shape. De twee plekken
> die ze uitzochten (`_beesten()` en `GET /bron/beesten`) lazen `m.type` —
> maar `monsters.json` bewaart het statblok **genest**: naam, id en beeld
> bovenaan, de rest onder `statblock`. Gemeten over alle campagnes: nul
> monsters met een plat `type`, tachtig met een geneste. Die filters matchten
> dus structureel niets. Gevolg: Grisburghs eigen Wolf ontbrak terwijl de
> SRD-Wolf er stond, je kon er geen Wild Shape in, en het kaartje kreeg geen
> `monsterId` — dus ook geen knop naar het bestiarium, de enige plek waar zijn
> statblok te bewerken is. Zo werd het ook gemeld: *"ik kan alleen de
> beschrijving en een afbeelding wijzigen"*. `_monsterStatblok()` en
> `_isBeest()` zijn nu de ene plek die weet hoe een monster is opgeslagen; de
> platte vorm blijft meegelezen voor oudere data. Na de reparatie: 94 beesten
> in Grisburgh, 8 met een knop naar het bestiarium.
> **En de editor zei niet wat hij níét bewerkt.** Het statblok hoort bij het
> bestiarium — goede regel, slecht scherm: je klikt op bewerken, ziet twee
> velden en denkt dat de app stuk is. `_statblokElders()` in
> `render-vaardigheden.js` zet er nu een regel boven mét de weg erheen,
> dezelfde twee knoppen als op de tegel. Bewaakt door `tests/eigen-beest.test.js`.

> **Het venster achter een feat heeft tabbladen** (30 nov 2026). Wat hij
> vraagt en wat hij oplevert stonden onder de beschrijving, en dat venster werd
> te lang: gemeten op productie stond het eisblok op **744 px** — onder de vouw
> van elke telefoon — en met negen benefits erbij gaat het over de 1200. Nu
> drie panelen met **dezelfde woorden als de editor**: *Beschrijving ·
> Vereisten · Abilities*. Een paneel zonder inhoud krijgt geen tabblad, zelfde
> regel als bij de bladen van een tegel; gemeten over alle 247 feats: 45 houden
> één lap tekst zonder tabbalk, 169 krijgen twee tabbladen, 33 drie.
> De lus die een tabblad omzet staat nu één keer (`_tabsBinden`), en het
> houder-venster gebruikt hem ook.
> **Twee dingen die daarbij hoorden.** Het eis- en benefitblok hingen achter een
> vroege uitstap op `_klassenVoorFeat`, en die gaat over iets anders: *welke
> class voldoet hieraan*. Is dat antwoord leeg, dan viel het hele blok weg —
> dus een feat wiens eis geen enkele class haalt (species Elf) én elke feat die
> niets vraagt maar wel iets geeft. Dat laatste is **101 van de 247** (elke
> Origin feat, Alert, Crafter) en het bleef onzichtbaar omdat er op dit moment
> precies één feat benefits draagt. En het kruisje moest op het tabblad
> (`.detail-tab--let`): het eisblok stond eerst altíjd in beeld, en achter een
> klik kan een speler het venster sluiten zonder te weten dát hij de feat niet
> haalt. Alleen als hij knelt — "je voldoet hieraan" is geen nieuws — en nooit
> bij de DM, die naar de bibliotheek kijkt en niet naar één blad. Nagemeten als
> speler op productie: 92 van de 247 dragen het kruisje.
> Bewaakt door `tests/feat-venster-tabs.test.js` (12, twaalf kanaries nagelopen).

> **Wat een spreuk je aan voorwerp geeft** (30 nov 2026). Dertien spreuken
> laten iets achter met een **AC, HP of een telbaar aantal uses** — en dat is
> de zeef: zonder zo'n getal vertelt een kaartje je niets wat je niet al in de
> spreuktekst leest. `bronnen/spreukvoorwerpen.json` is de enige bron van die
> koppeling (met de hand samengesteld, zoals `metgezellen.json`) en
> `lib/bronnen.js` hangt hem aan de spreuk als `_voorwerp`, op dezelfde plek
> waar `_metgezel` al werd aangehaakt. In het spreukdetail staat *Wat je krijgt*
> met de velden die er zijn en de duur eronder.
> **Wat het kost staat er bewust niet in**: dat staat al in de Components-regel
> erboven, mét bedrag en of de spreuk het verbruikt. Twee plekken die hetzelfde
> zeggen lopen uiteen.
> **De duur komt uit `lib/spreukduur.js`**, dat het veld `duration` leest: 36
> schrijfwijzen over 544 spreuken, en gerekend in **rondes** van zes seconden.
> Niet in turns — een turn is de beurt van één deelnemer, dus turns tellen maakt
> elke duur een factor zes tot acht te kort; `combat.round` is de juiste teller
> en `_aftellenTik()` het bestaande voorbeeld. Twee dingen doet hij met opzet
> niet: "Instantaneous" krijgt een **eigen uitkomst** in plaats van nul rondes
> (Find Familiar staat daarop en die familiar blijft — anders ruimt de app na
> één ronde iedereens familiar op), en `overleeftRust()` zegt alleen *zeker
> weg*, nooit *zeker nog er*: buiten een gevecht heeft de app geen klok, alleen
> de wetenschap dat een korte rust een uur is en een lange acht.
> **De duur gaat bij élke spreuk mee** — hij is afgeleid uit een veld dat er al
> staat, en de metgezellen hebben hem net zo hard nodig: hun `verdwijnt` op de
> naslagkaart is in Grisburgh **nul keer van de 25** ingevuld terwijl de
> opruiming er aan beide momenten op wacht.
> **Valkuil die eruit kwam:** een **eigen** spreuk komt uit `spells.json` en
> gaat niet langs `bronVoor`, dus die kreeg geen `_duur` — Grisburghs *Virtue*
> ("1 round") was op productie de enige van de 524 zonder, en een speler kent
> hem. `bronnen.duurVoor()` is nu de ene plek die de vorm kent, en `GET
> /spreuken/eigen` gebruikt hem ook. Les, voor de derde keer: **toets een regel
> én zijn bedrading** — een helper die klopt zegt niets over wie hem aanroept.
> Plan en de hele inventarisatie: `docs/voorstel-spreukvoorwerpen.md`.
> Bewaakt door `tests/spreukduur.test.js` (11) en
> `tests/spreukvoorwerpen.test.js` (18).

> **Wat verdwijnt er? De app rekent voor, de DM tekent af** (30 nov 2026).
> Een opgeroepen voorwerp en een summon stellen dezelfde vraag — *hoe lang
> blijf je?* — dus lopen ze door **één** functie: `_oproepVervallen(dmState,
> wanneer)` met `wanneer` uit `_OPROEP_MOMENT` (`gevecht`, `rust-kort`,
> `rust-lang`). Die **wist niets**: hij geeft per regel de reden en of de app
> het **zeker** weet. `_oproepWeghalen` voert door wat is aangetikt — met het
> bezit, de charges, en bij een stapel de hele stapel.
> **Dit verving `_summonsOpruimen`, dat stil opruimde.** Dat veld (`verdwijnt`
> op een naslagkaart) is in Grisburgh nul keer van de 25 ingevuld, dus er
> gebeurde niets; zodra het wél ingevuld was verdween er iets zonder dat iemand
> het zag. De oude functie is eraf: een duplicaat van deze lijst gaat uiteen
> lopen.
> **De teller.** `_oproepTik` hangt aan `PUT /combat` naast `_aftellenTik`: bij
> een **nieuwe ronde** één omlaag (een ronde is zes seconden, dus "1 minuut" =
> tien tikken), nooit onder nul, en buiten een gevecht niet — daar heeft de app
> geen klok, alleen de wetenschap dat een korte rust een uur is en een lange
> acht. Daarom is "zeker" buiten een gevecht alleen *zeker weg*: Goodberry houdt
> 24 uur, en hoeveel tijd er omging weet de tafel.
> **De vraag** staat in `window._vervalVraag` (dm-panel.js): één venster voor de
> drie momenten, voorgevinkt wat zeker is, en geen venster als er niets op de
> lijst staat. Elk van de drie momenten geeft zijn lijst mee in zijn eigen
> antwoord (`DELETE /combat`, `/party/long-rest`, `/party/short-rest` — die
> laatste had eerder helemaal geen opruimmoment); erna nog eens opvragen gaat
> met `GET /oproep/verval?wanneer=…` en doorvoeren met `POST /oproep/verval`.
> De stand per voorwerp staat in `groups[gid].itemVervalt[charId][itemId]`,
> zusje van `itemCharges` — en hij gaat dus mee in de prullenbak, de undo, de
> verwijderroute en `scripts/wezen-opruimen.js`.
> Bewaakt door `tests/oproep-verval.test.js` en `tests/verval-vraag.test.js`.

> **Een titel krijgt geen lexicon-uitleg** — nu drie keer dezelfde fout op een
> andere plek: *Fire Bolt* kreeg een stippellijn onder "Fire" (ook een
> schadesoort), "SAVE DC" onder "SAVE", en de feat *Ember of the Fire Giant*
> onder "Giant" (ook een creature type). Die laatste op de **tegel**, want
> `glossary.applyDom(grid)` loopt over het hele raster. `_GLOSS_SKIP` in
> `app.js` kent daarom nu ook `card-name`, `tegel-ondertitel`, `tegel-vel-naam`
> en `vd-tegel-naam`. In een naam lees je wát je voor je hebt, niet wat een
> woord betekent. Bewaakt door `tests/lexicon.test.js`.

> **Glossary/hover-uitleg:** geen los `glossary.js`-bestand (die revert staat hieronder). De
> hover-uitleg van D&D-termen leeft **inline in app.js**: `_SB_GLOSSARY` (termen + tips),
> `_sbApplyGlossary_DOM()` (wrapt termen in `.sb-gloss`-spans) en een globale tooltip-handler
> (`_initGlobalGlossary`, geactiveerd in `init()`). Publieke API: `window.glossary.applyDom(el)`.
> Gebruikt door het spreukenboek, het progressie-detailmodal, de
> voorwerp-beschrijving in het detailvenster én het voorwerpblad in de Boedel
> (die laatste twee via `window.glossary.annotate(html)`; die geeft een string
> terug in plaats van een DOM-node te bewerken).
>
> **De lijst dekt ook de voorwerptaal.** Het mechaniek werkte al voor items, maar
> juist hún woorden ontbraken: de fysieke en elementaire schadesoorten
> (bludgeoning, piercing, slashing, fire, cold, lightning, acid, poison),
> resistance/vulnerability/immunity, attunement, charges, cursed en critical hit.
> Zonder die regels bleef een tekst als "resistance tegen bludgeoning damage"
> onaangeraakt terwijl "Bonus Action" ernaast wél een tip kreeg. Een term wordt
> **één keer per blok** uitgelegd (`seen` in `_sbGlossWalk`), en bij gelijke
> startpositie wint de langste match — vandaar dat "Requires Attunement" naast
> "Attunement" kan staan.

> **Muziek uit Spotify (akteregie).** Grisburgh speelt zelf niets af; het drukt
> op play bij Spotify. `lib/spotify.js` doet de OAuth (PKCE — er is géén client
> secret) en de player-endpoints; het regie-script kent een **9e staptype
> `muziek`** (`{type:'muziek', uri, name, herhaal}`), toe te voegen met de
> muzieknoot in de picker en tijdens het spelen te starten met de muzieknoot in
> de regie-balk (`_regieBalkMuziek`).
>
> **Waar het geluid uitkomt kiest de DM**: `meta.spotify.doel` is `'dm'` (het
> apparaat waarop hij Spotify al heeft draaien — de server stuurt een play zonder
> device-id, of naar een vast gekozen apparaat) of `'tafel'` (het tafelscherm
> laadt de Web Playback SDK, meldt zich als apparaat en geeft zijn device-id door
> via `POST /spotify/tafel-apparaat`). Eén keer of in herhaling staat per stap
> (`herhaal` → `PUT /me/player/repeat`, `track` bij een nummer en `context` bij
> een album of afspeellijst).
>
> **De client-id vult de DM zelf in** (Instellingen → Muziek), want die hoort bij
> zíjn Spotify-app; hij is niet geheim. De **redirect-URI moet letterlijk het
> campagne-adres zijn** (`https://grisburgh.nl/grisburgh`) — dat adres staat in
> het instellingenblok klaar om te kopiëren. Een tweede campagne heeft dus een
> eigen redirect-URI in het Spotify-dashboard.
>
> **Premium is verplicht** (de player-endpoints geven 403 op een gratis account),
> en er speelt maar **één stream per account**: luistert de DM elders mee, dan
> kapen ze elkaar. Een app in development mode mag 25 gebruikers hebben — voor
> één DM ruim genoeg, dus geen quota-aanvraag nodig.
>
> **De tokens staan buiten `data/campaigns/`** (in `data/spotify/<campagne>.json`,
> 0600). De nachtelijke backup kopieert álle JSON uit de campagnemap, en een
> refresh-token is een sleutel tot iemands account — die hoort niet dertig dagen
> aan snapshots te staan.
>
> **Een privésessie kan de app niet aanzetten.** Spotify heeft daar geen
> endpoint voor — het is een schakelaar in hun eigen app en er bestaat geen
> scope voor. Wat een speelavond met je aanbevelingen doet, doet hij dus gewoon.
> In de instellingen staat daarom het advies dat wél werkt: zet de sfeermuziek
> in een **eigen afspeellijst** en vink daar in Spotify *Uitsluiten van je
> smaakprofiel* aan — dat vergeet je niet elke sessie opnieuw, een privésessie
> wel.
>
> De bestaande geluidenbibliotheek blijft wat hij is: korte klanken en sfeerloops
> horen lokaal, want die moeten precies op het juiste moment klinken en werken
> zonder account of internet. Spotify is voor de lange muziek eronder.

> **Vegen en pijltjes: één hulpje.** `window._veegNavigatie(el, {vorige,
> volgende, toetsen})` in `app.js` bindt een horizontale veeg (≥ 60 px opzij,
> < 45 px op of neer) en standaard ← / → op `document`. Het negeert gebaren die
> beginnen in iets dat zélf horizontaal schuift (een carrousel, een kaart die je
> pant) of in een invoerveld — daar hoort de beweging al ergens bij. Wie het
> gebruikt, doet dat **lui**: dit bestand wordt geïmporteerd door `app.js`, dus
> tijdens het laden bestaat de helper nog niet (`_detailVegen()` hangt hem aan bij
> het eerste kaartje dat opengaat).
>
> Waar het aan hangt: het **gedeelde venster** (`openModal` bindt het één keer;
> wie het venster vult zegt via `window._bladerBron` wat "de volgende" is —
> zonder die haak is het een kaartje uit het archief, mét is het bijvoorbeeld het
> **bestiarium**), het **spreukdetail**, het **bladeren door een brief**, de
> **subtabbladen van de speler**, de **beeldcarrousel** in het logboek, de
> **lightbox** (behalve ingezoomd: dan is slepen pannen), het **missiebord** op
> een smal scherm en het **hulpvenster** met meerdere stappen (dat zichzelf per
> stap opnieuw tekent, dus de binding gaat er telkens af — anders stapelen de
> keydown-luisteraars zich op en springt één pijltje drie stappen).
>
> **Het missiebord op een telefoon** toont één kolom tegelijk met de statusnamen
> als strip erboven (`.prikbord[data-kolom]`, media-query op 760 px); op een breed
> scherm staat de strip uit en verandert er niets.
>
> **Wat "de volgende" betekent:** de volgende in de lijst **zoals je hem nu
> gefilterd ziet**. Anders spring je naar iets wat nergens op het scherm ligt.
>
> **Bladeren en de terugknop sluiten elkaar uit.** Kom je via een `[[link]]` in
> een kaartje, dan staat er linksboven een terugknop naar het kaartje waar je
> vandaan komt — en die wijst net zo goed naar rechts in de rij. Twee betekenissen
> voor één pijl naar links is er één te veel, dus zolang `_modalHistory` gevuld is
> bladert er niets; na een terugsprong mag het weer. En opzij bladeren **bouwt
> zelf geen terugweg op** (`_openDetail(..., true)`): het is geen stap dieper,
> en anders wees de terugknop straks naar een kaartje dat je alleen passeerde.

> **Een ontbrekend bestand geeft nu 404, geen HTML.** De SPA-fallback
> (`app.get('*')` in server.js) serveerde index.html voor élk onbekend pad, dus
> een verdwenen `.js` kwam terug als **200 met `text/html`**. De browser weigert
> dat als module, er is geen netwerkfout, en de hele module-graaf van `app.js`
> valt stil om — precies hoe de gerevertte `glossary.js` in juni 2026
> onopgemerkt bleef. Elk pad dat op een extensie eindigt (`_BESTANDSPAD`) geeft
> nu een kale 404; een campagnepad heeft geen extensie en gaat er dus langs.
> Bewaakt door `tests/frontend-imports.test.js`, dat daarmee beide helften van
> die valkuil dekt: de dangling import in de code én het ontbrekende bestand op
> de server.
>
> **Het app-icoon is per campagne.** `meta.appIcon` (Instellingen → App-icoon,
> dezelfde mediakiezer als het embleem) plus `GET /app-icon-<maat>.png`, die hem
> met sharp op 180/192/512 zet — `fit: 'contain'` met een doorzichtige rand,
> want bijsnijden haalt juist het wapen eraf. Bewust een **publieke** route en
> geen `/api`-route: het besturingssysteem haalt de iconen op tijdens het
> installeren, en dat is geen ingelogde browser. Zonder eigen icoon komt het
> meegeleverde wapen eruit.
> **De querystring moet `campagne` heten.** `_campagneVan()` kent alleen die
> naam; met iets anders (ik had eerst `?c=`) valt hij terug op de **actieve**
> campagne en krijgt elke campagne hetzelfde icoon — stil, want er komt gewoon
> een plaatje uit. De manifest-iconen en de `<link rel="icon">` in de shell
> dragen hem allebei, en een test controleert dat.
>
> **De naam van de factie-sectie staat in `meta.factiesLabel`.** Losse facties
> heetten al wat de DM wilde, de sectie eromheen stond hardcoded op "Facties &
> Aanzien". Lezen met `window._factiesLabel()` — zijbalk, sectiekop, DM-tab,
> opslagknop en hulptekst gebruiken allemaal die ene bron; instellen in de
> Facties-tab. Let op: `meta.facties` is een **lijst facties**, geen
> dienst-object, dus de generieke `_dienstNaam()`-lookup naar `.naam` vond daar
> nooit iets — de zijbalk zei "Facties" terwijl de kop erboven "Facties &
> Aanzien" zei.

> **Tafels rollen staat op één plek: `public/js/tafels.js`.** De worp stond twee
> keer in de codebase — `_tabelRoll` in dm-panel.js (de Tafels-tab) en
> `_rolTabel` in akte-schrijven.js (het regieblok) — en ze waren al uit elkaar
> gelopen: de een trok `rolls` regels zonder herhaling, de ander altijd één met
> een nummer ervoor. Exports: `rol(tabel)` → `{regels, worp, zijden}`,
> `alsTekst(r)`, `uitMarkdown(regels)` en `dobbelUitKop(kop)`; `window.tafels`
> voor wie niet importeert. Side-effect import in `app.js`, zoals
> `media-picker.js`.
>
> **Een gewogen tafel rolt niet meer altijd d100.** `dobbel` op de tafel
> ('d20', 'd6', …) zegt welke steen; leeg blijft d100, dus alle bestaande
> tafels rollen onveranderd. Een bereik van één getal (`7: tekst`) telt nu mee
> — de oude regex kende alleen `1-5:` en gaf daarbuiten stilzwijgend "(geen
> treffer)". `00` betekent 100, maar alleen op een d100.
> `POST /tables` gooide `rolls` bovendien stil weg: een nieuwe tafel kon nooit
> meer dan één regel trekken, ook niet als de aanroeper erom vroeg.
>
> **Een voorwerp kan een tafel hebben.** `data.tafelId` op een voorwerp-kaartje
> (veld *Gekoppelde tafel*, een zoekbaar `input list=` zoals de entiteit-kiezers
> in de Meesterkamer); in de Boedel staat er dan een pil **Rollen**
> (`window._itemTafelRol`, pil uit `window._itemWorpPillen` — dus meteen op
> beide schermen die hem gebruiken). Alleen de **verwijzing** staat op het
> kaartje: de tafel blijft in `tables.json`, zodat hij ook los te rollen is en
> op één plek bij te stellen.
> **De bibliotheek blijft DM-only** — daar staat in wat de spelers nog moeten
> tegenkomen — maar een Wand of Wonder is van de speler. `GET
> /items/:itemId/tafel` geeft daarom precies de ene gekoppelde tafel, aan de DM
> of aan wie het voorwerp bezit; dezelfde grens als `POST
> /items/:itemId/gebruik`. Bewaakt door `tests/tafels.test.js`.
>
> **Een `|`-tabel in een akte is een tafel in wording.** `_tabelHtml` zette al
> `data-dobbel` op een tabel met een dobbelkop, "zodat de speel-kant er straks
> een worpknop aan kan hangen" — dat haakje hing er ongebruikt. Nu krijgt zo'n
> tabel een balk: **Rollen** bij `_acties` (spelen) en **Bewaren als tafel** bij
> `_potloden` (voorbereiden) — dezelfde verdeling als de plus bij een naam
> zonder kaartje en het oogje bij een geheim. Bewaren is een **kopie**: de tabel
> in de tekst blijft staan, anders verandert het opslaan stilzwijgend je
> hoofdstuk.
> **Alleen een dobbeltabel** kan een tafel worden (`uitMarkdown` geeft anders
> `null`): zonder die kop weten we niet dát het een worptabel is, en een
> prijslijst hoort niet als "rol maar" in de bibliotheek te belanden.
>
> **Er is geen SRD-tafelbibliotheek om mee te leveren** (nagekeken 23 sep 2026).
> Open5e heeft geen tafel-endpoint en 5e-bits/5e-database geen tafelbestand. Wat
> de SRD 5.2 aan dobbeltabellen heeft zit ín de teksten van magische voorwerpen
> — **50 stuks, nul in de monsters en nul in de uitrusting** — en **31** daarvan
> zijn *"welke variant is dit voorwerp"* (twaalf keer Armor of Resistance,
> veertien keer Ammunition of X Slaying). Echte speeltafels zijn er een handvol:
> Wand of Wonder, Deck of Illusions, Robe of Useful Items, Bag of Beans,
> Efreeti Bottle, Sphere of Annihilation. Wild Magic Surge en de trinkets
> ontbreken. Geruchten, nachtelijke voorvallen en encounters — waar een
> tafellijst juist voor dient — zijn DMG-materiaal en staan niet onder CC BY;
> vandaar dat Grisburghs twee rusttabellen zelf geschreven zijn.

---

## Spreuken

De bibliotheek is **alles wat er in deze wereld bestaat** — het meegeleverde
materiaal én wat de campagne zelf verzon — niet wat de speler kent. Zijn eigen
boek staat in het spelerstabblad. Ze heette hier "naslagwerk", maar sinds de DM
er zelf spreuken in zet is dat woord te smal geworden. Drie bronnen lopen samen
in `_load()` (`render-spreuken.js`), ontdubbeld op `index`:

1. `bronnen/spells-2024.json` (539 regels, waarvan 22 zonder school — dat zijn
   magische voorwerpen en die vallen weg), of `hp-spells.json` in een
   Wands & Wizards-campagne;
2. `bronnen/extra-spells.json` — meegeleverde aanvullingen (Psychic Lance, en 45 uit de nieuwere boeken);
3. `GET /spreuken/eigen` — wat **deze campagne** zelf verzon.

> **Een spell uit een nieuw boek krijgt `kort` in plaats van tekst** (30 dec 2026). `scripts/srd-2024/spells-nieuwe-boeken.js`
> haalt de speelgegevens op; de samenvattingen staan daar met de hand in, in eigen woorden en in het Nederlands.
> `kortHtml()` in `render-spreuken.js` toont ze op de tegel, in het venster en in het spreukenboek, zolang er geen tekst is.
> Een nieuwe spell vraagt ook een schets in `schetsen-spells.js`, en roept hij iets op, een regel in `metgezellen.json` en `oproep-wezens.json`.
> Het script kent Arcana Unleashed (26), Heroes of Faerûn (18) en Forge of the Artificer (1). Zeven uit het eerste en
> *Blade of Disaster* uit het tweede stonden er al en houden de tekst van de oudere druk (Catnap, Enervation, Illusory Dragon,
> Invulnerability, Negative Energy Flood, Power Word Pain, Wither and Bloom).
> Bewaakt door `tests/spells-nieuwe-boeken.test.js`.

> **Een eigen spreuk hoort in de campagne, niet in de broncode.** Homebrew ging
> via het met de hand bijwerken van `bronnen/extra-spells.json` op de server, en
> dat is gedeelde broncode: wat de ene campagne verzint kregen alle andere erbij.
> Nu staat hij in `spells.json` → `eigenSpreuken[]`, in **exact het formaat van
> de bron** (`index`, `name`, `level`, `school`, `classes[{name}]`,
> `casting_time`, `range`, `components[V/S/M]`, `material`, `duration`,
> `ritual`, `concentration`, `damage`, `desc[]`, `higher_level[]`, `source`).
> Daardoor hoeven kaartje, detailvenster, spreukenboek en zoeken er niets van te
> weten. Alleen de naam is verplicht; wat leeg blijft laat `_spreukUitBody()`
> weg. Het id is `eigen-<slug>`, met een teller bij een dubbele naam.
> Routes: `GET /spreuken/eigen` (elke ingelogde), `POST`/`PUT`/`DELETE`
> (DM-only). Een eigen spreuk krijgt een tag op zijn kaartje en heeft
> geen overschrijf-tekstvak — die is er voor bróntekst.
>
> **Herkomst staat erbij, want niet alles mag mee.** `herkomst` is
> `zelfbedacht`, `aangepast` of `overgenomen` (whitelist `_SPREUK_HERKOMST` in
> `routes/api.js`; leeg mag ook). De tag op het kaartje toont die keuze — *Eigen*
> zolang er niets gekozen is, anders *Zelf verzonnen* / *Aangepast* /
> *Overgenomen*, die laatste in rood (`.spreuk-tag--overgenomen`). Het is
> bewust een **aantekening van de DM** en geen mechaniek: er wordt nergens iets
> op geblokkeerd. Maar zodra campagnes materiaal met elkaar gaan delen is dit de
> enige plek waar staat wat overgeschreven is uit andermans boek en dus niet mee
> de deur uit mag.
>
> **De klassenlijst komt van de server**, niet uit een lijstje in de frontend:
> `_spreukKlassen()` telt de eigen klassen van de campagne mee
> (`progression.json`) bovenop de negen PHB-casters, en valideert de invoer
> tegen diezelfde lijst. Homebrew-klassen kunnen dus gewoon spreuken hebben.
>
> **De school-zeef geldt alleen voor de bron.** `_load()` gooit bronregels
> zonder school weg (dat zijn de 22 magische voorwerpen die in `spells-2024.json`
> staan). Op een eigen spreuk mag die zeef niet: alleen de naam is verplicht, en
> een eigen spreuk zonder school verdween er stilzwijgend door uit de
> bibliotheek.
>
> **Let op de schoolnamen.** De tien spreuken in `extra-spells.json` stonden in
> het Nederlands (*Betovering*, *Bezwering*, *Evoking*), tegen de
> terminologie-afspraak in — en het schoolfilter kreeg er daardoor zes verzonnen
> scholen bij. Een school is een van de acht PHB-termen; de server bewaakt dat
> voor eigen spreuken (`_SPREUK_SCHOLEN`).

> **Een spreuk in je boek gaat langs de DM.** Een speler schreef vanuit de
> bibliotheek rechtstreeks in zijn eigen boek, terwijl een **voorwerp** juist wél
> langs de DM ging (`itemRequests`). Dat verschil was niet bedoeld. Nu komt er
> een verzoek in `groups[gid].spellRequests` (`POST /player-spells/:id` door een
> speler geeft `{ok:true, verzoek:true}`; de **DM** schrijft nog steeds direct
> door). Routes: `GET /spell-requests` (speler: zijn eigen openstaande; DM: die
> van álle party's), `POST /spells/request/:reqId/approve|reject`. De weg terug
> hergebruikt `_meldVerzoekAntwoord` met `type:'spreuk'`. Eén plek waar een
> spreuk echt in een boek belandt: `_spreukInBoek()`.
>
> **Automatisch afwijzen doen we niet — voorrekenen wel.** Toetsen op class en
> level klinkt logisch, maar de uitzonderingen zijn in 5e eerder regel dan
> uitzondering: multiclass, Magic Initiate, Fey Touched, Ritual Caster,
> uitgebreide subklasselijsten, een Wizard die uit een scroll overschrijft, en de
> eigen klassen van de campagne. Een weigering die vaak genoeg fout zit ga je
> wantrouwen, en dan is hij erger dan niets. Dus staat er naast het verzoek een
> regel als *"Wizard 8 · Level 1 · staat niet op die lijst — wel te verklaren via
> Magic Initiate, een feat of een scroll"* (`_spreukVoorrekenen()`, berekend op
> het moment van vragen, want dát was de stand waar de speler het over had).
> Zelfde regel als bij de loot-DC: een aantekening, geen mechaniek.
> De knop in de bibliotheek kent daardoor drie standen — vragen, aangevraagd
> (zandloper) en in je boek.
>
> **De toast woont nu op `window._showToast`.** Die zat opgesloten in
> `socket-client.js` terwijl andere modules dezelfde melding willen tonen. Eén
> implementatie is beter dan een tweede die er net iets anders uitziet.

> **Dezelfde regel voor class features, species traits en feats.** De SRD 5.2
> dekt daar zelfs **80%** van de seed (133 van 148 class features, 27 van 53
> species traits). `bronnen/srd-features.json` is de koppeling, gegenereerd met
> `node scripts/srd-2024/srd-featureteksten.js --schrijf` uit
> `5e-bits/5e-database` (Features, Traits, Feats). Sleutels zijn dezelfde als in
> `feature-descriptions.json` — `"Klasse|Naam"`, `"Subklasse|Naam"`,
> `"Soort|Naam"`, `"feat|Naam"` en de kale `"Naam"` — zodat `_srdDesc()` in
> `render-progressie.js` er zonder aanpassing mee overweg kan. `kaleProgressie()`
> zet de tekst terug waar de SRD hem heeft (`_srd`) en laat de rest leeg
> (`_geenTekst`), en `GET /bron/feature-descriptions` geeft aan een kale campagne
> dat SRD-deel in plaats van `{}`.
> **Backgrounds blijven kaal**: de SRD geeft daar alleen structuur
> (ability scores, proficiencies), geen beschrijvingen.

> **Ook het spreukenboek van de speler wijst naar buiten.** Dat was de enige
> plek die het niet deed: een spreuk die niet in de bibliotheek staat — een
> cantrip uit een ouder boek, of een regel die ooit onder een eigen index is
> weggeschreven — gaf een lege bladzijde met "Geen beschrijving beschikbaar."
> en verder niets. Sinds 25 nov 2026 staat er wat er aan de hand is plus
> *Lees hem elders* (`_sbGeenTekstHtml`), op allebei de paden: de lazy fetch
> die niets vindt én een eigen spreuk zonder tekst.
>
> **Waar wijst de app naartoe als een tekst er niet mag staan?** Eén sjabloon
> voor de hele app: `meta.bronLink` met `{naam}` en `{soort}`, in te stellen bij
> Instellingen → *Naslag elders*. Leeg = de standaard (de zoekpagina van
> D&D Beyond). Client-helper: `window.app.bronLink(naam, soort)`. Gebruikt door
> het spreukdetail en het progressie-detailvenster, allebei alleen waar de server
> `_geenTekst: true` meestuurde — nooit naast tekst die er wél staat. Op het
> spreukkaartje in het overzicht staat daarnaast een chip **Naslag**, zodat je de
> spreuk niet eerst hoeft te openen; die opent in een nieuw tabblad.
>
> **Bewust een zoek-URL en geen diepe link.** Het adres van een spreuk op
> D&D Beyond bevat een nummer dat nergens uit af te leiden is; een diepe link zou
> een koppeltabel vragen die geschraapt en eeuwig bijgehouden moet worden, en die
> stil 404't zodra zij hun adressen wijzigen. Een zoekpagina verlept niet.

> **Material components: altijd bij de hand, of een voorraad** (5 nov 2026).
> Wat de M-component kost en of de spreuk hem verbruikt staat in de tekst ("a
> diamond worth 300+ GP, which the spell consumes"); **`lib/materiaal.js`**
> leidt dat af (`materiaalUit`: `waardeCl`, `verbruikt` — bij "all of which"
> alles samen, anders het eerste bedrag, zodat bij Clone alleen de diamant
> telt) en `GET /player-spells` stuurt het mee als `_materiaal`, samen met de
> stand van de speler. Die stand is `spell.materiaal = {modus, aantal}`:
> `altijd` (pouch, focus, of je bezit het ding) of `voorraad`. Zonder eigen
> keuze telt verbruikt materiaal met een prijs af vanaf nul en is de rest
> altijd bij de hand — de PHB-regel. Bewaren via de gewone `PATCH
> /player-spells/:c/:idx` (`materiaal: null` zet hem terug).
> **Een slot afvinken ís casten**: `_sbToggleSlot` vraagt eerst
> `POST /player-spells/:c/:idx/materiaal`. Voorraad > 0 → één omlaag. Op → 409
> met `op`, en het boek houdt de cast vast in een paneeltje: *toch casten*
> (de app weigert geen spreuk), *niet casten*, of — alleen als de DM
> **`meta.materiaal.kasboek`** aanzette (Instellingen → Campagne, `PUT
> /meta/materiaal`, standaard uit) — *afrekenen*: een voorgevuld bedrag dat de
> speler mag overtypen (een spreuk per target), `{betaalCl}`, via
> `_deductCurrency` en nooit onder nul. Staat de schakelaar uit, dan weigert
> de route het ook (409). Een slot loslaten geeft niets terug: dat gebeurt ook
> bij een rust. Cantrips en rituals gaan niet langs een slot en dus niet
> langs deze telling. Bewaakt door `tests/materiaal.test.js`.
> De client roept `api.post(...)` aan in plaats van een nieuwe methode in
> `api.js`: dat bestand heeft twintig importeurs die allemaal mee hadden
> gemoeten in versie.

> **Wie kent deze spreuk?** `GET /spells/:index/wie` (DM-only) loopt
> `dmState.playerSpells` langs en geeft per speler naam, party, prepared en of
> er nú op geconcentreerd wordt. Zelfde vraag en zelfde reden als
> `GET /items/:id/bezit` bij een voorwerp: de administratie staat per speler, dus
> zonder deze route moet de DM elk spelersboek los openen. Kijkt over álle
> party's heen — een spreuk hoort bij een personage, niet bij een groep.

> **Zoeken werkt hier net als op de kaartjes-tabbladen** (`_score` in
> `render-spreuken.js`): dezelfde drie bakken (naam / korte velden / tekst) en
> dezelfde scores, met de relevantie als volgorde zolang je zoekt. Filteren gaat
> op niveau, school, klasse (of "alleen mijn klasse" voor een speler), ritual en
> concentration. De filterbalk staat hier **bewust permanent open** in plaats van
> achter een trechterknop: zoeken en filteren is in een bibliotheek van 500+
> spreuken de normale handeling, niet de uitzondering. Eén uitzondering: de acht
> **scholen** zitten wél achter een trechterknop — dat is een brede rij die je
> minder vaak nodig hebt. Hij klapt vanzelf open zodra er een school gekozen is,
> zodat een actief filter nooit onzichtbaar is.

---

> **Het Heldenboek: vijf deuren, dan één laag.** (De banner, de bladerende kolom en het kruimelpad hieronder zijn op 30 dec 2026 vervangen; zie `naslag.js`.) (Sinds 19 nov 2026 is
> **Spells** de vijfde — zie onderaan dit blok.) (Heette *Vaardigheden*; de
> module-sleutel is nog `vaardigheden`, want hernoemen kost een migratie van elke
> campagne die hem in `meta.modules` heeft staan.) Het tabblad gaat niet over
> vaardigheden maar over **waar een personage uit bestaat**, en dat was ook het
> probleem met de oude band: élke class, elk species en elke background stond er
> als knop, veertig naast elkaar, plus een filterbalk, plus vijfhonderd
> kaartjes. Alles stond er en daarom zag je niets.
> Nu `_DEUREN`: **Classes · Species · Backgrounds · Feats & Epic Boons**, als
> vier **staande kaarten** met alleen een icoon, een aantal en een naam — geen
> ondertitel, want wat erachter ligt zie je sneller door te klikken dan te lezen.
> Elke kaart kan een eigen beeld krijgen (`meta.heldenboek.beelden[deurId]`,
> `PUT /meta/heldenboek`), met een knopje dat bij hover verschijnt.
> **Klikken opent de kaart zelf**: dezelfde kaart wordt een banner over de volle
> breedte (`_bannerHtml`), en wat erachter ligt waaiert eronder uit. Geen ander
> scherm dus. Het uitwaaieren staat in CSS (`--vd-i` per tegel, 30 ms per stap,
> afgetopt op twaalf); `_cinematisch()` forceert alleen een reflow zodat de
> animatie opnieuw speelt.
> **Op level of per sectie** (25 nov 2026). Vink je er twee of drie aan, dan
> liggen hun features door de hele lijst verspreid — alles staat op level, en
> juist het verschil tussen die subclasses verdwijnt in de bulk. Onder de kolom
> staat daarom *Sorteer: op level · per sectie*; de tweede zet eerst de class
> met zijn eigen features neer, dan elke subclass alfabetisch onder zijn naam
> met het aantal erachter, en binnen een sectie gewoon op level. De keuze is van
> de kijker, niet van de campagne: `localStorage` (`vdVolgorde`), zoals de
> uitgewaaierde favorietenstapel. De knop verschijnt alleen waar hij iets doet —
> binnen een class, met minstens één subclass aan, en niet tijdens het zoeken
> (daar is relevantie de volgorde).
> **Valkuil:** het raster staat op `grid-auto-flow: row dense` om de gaten van
> een opengeklapte tegel (2×2) te vullen. Een kop over de volle breedte laat óók
> gaten achter, en dan trekt de browser de kaartjes die eróńder horen omhoog —
> ze stonden boven het kopje dat ze aankondigde. In de sectie-stand krijgt het
> raster daarom `.vd-secties`, dat `dense` uitzet. Bewaakt door *Het Heldenboek
> per sectie* in `tests/frontend-imports.test.js`.
>
> **Subclasses zijn een kolom links van het raster, en je vinkt ze aan.**
> `_subAan` is een **Set**: aan tafel vergelijk je ze (wat krijgt een Berserker
> dat een Zealot niet krijgt?), en dat kan alleen als er meer dan één tegelijk
> aan kan. Het classkaartje blijft staan — een Battle Master is een Fighter die
> iets extra's heeft — en elke aangevinkte subclass legt zijn features bovenop
> die van de class. Niets aangevinkt betekent alléén de class, niet "alle
> subclasses door elkaar": dat is precies de brij waar dit tabblad vanaf moest.
> Het oogje op een subclasskaartje opent hem, het vinkje telt hem op.
> Feats en Epic Boons hebben geen tweede laag: daar is de lijst het antwoord.
> **En wat er nog meer bestaat.** Onder de kolom staat *Nog N elders*:
> `bronnen/subclasses-elders.json` noemt 63 subclasses uit andere boeken
> (PHB 2014, Xanathar's, Tasha's, Sword Coast, Van Richten's, Fizban's,
> Wildemount, DMG) **bij naam en met hun vindplaats, en verder niets**. Een naam
> is geen beschermd werk; een beschrijving wél, en die staat er dan ook niet in
> — klikken opent de naslagzoekopdracht (`window.app.bronLink`). Ze zijn niet
> aanvinkbaar: er valt niets op te tellen, en dat is precies het eerlijke
> signaal. De client ontdubbelt op naam tegen wat de campagne zelf heeft, dus
> een campagne die ze wél heeft ziet ze niet twee keer.
> Bewaakt door `tests/bronnen.test.js`: elk item draagt **alleen** `naam` en
> `boek`, elke boekcode bestaat, en er zit niets in dat de app zélf meebrengt —
> dat wil zeggen: niets dat in de seed features draagt. Een naam die er leeg in
> staat mag hier wél, want dat is dezelfde soort naam. Knowledge, Nature en
> Tempest Domain stonden zo in de seed en vielen daardoor tussen wal en schip:
> een campagne die ze niet had kon er niet bij, want ze werden hier geweerd.
> Komt er ooit tekst in dat bestand, dan valt die test om.
> **En wát ze geven.** Neemt de DM er een over, dan stond er daarna een leeg
> kaartje: je zag dát de Hexblade bestaat, niet wát hij geeft.
> `bronnen/features-elders.json` noemt daarom de **namen** van hun features —
> 111 subclasses, 40 species uit `volkenOverig` en de drie classes die de app
> zonder tekst meebrengt (Artificer, Blood Hunter, Illrigger), samen 698
> namen — en verder niets: geen tekst, geen regels. Een naam mág een level
> dragen (`{naam, level}`) — 578 van de 588 bij classes en subclasses hebben er
> een (de species niet: een trait hoort bij wie je bent), opgehaald met
> `scripts/srd-2024/elders-niveaus.js` van dnd5e.wikidot.com. Alleen waar de
> naam exact overeenkomt (een kop die wij niet kennen hoort bij een andere
> druk), en bij 2024-subclasses alleen een level dat die class zijn subclasses
> ook echt geeft — wikidot beschrijft 2014, en daar begint een Cleric-domein op
> level 1. Wat in het oude boek vóór level 3 kwam staat hier op 3: je kiest je
> subclass nu eenmaal op 3. Classfeatures blijven staan waar ze staan. Raden uit de volgorde kan niet: twee features op hetzelfde level is
> eerder regel dan uitzondering. Dat zijn niet alleen de
> boeken van buiten: ook de 2024-subclasses die de app zelf meebrengt maar
> waarvan de tekst buiten de SRD valt (Battle Master, Assassin, Gloom Stalker…)
> staan erin, zodat een verse campagne daar geen kaartje zonder wegwijzer
> heeft. Nagerekend: elke houder die in de seed leeg staat, heeft zijn namen. Het venster achter een kaartje valt daarop terug zodra de houder zelf
> geen features heeft (`_eldersFeaturesHtml`), met per naam de naslagzoekopdracht
> ernaast. Wat de campagne zelf heeft wint altijd. Dezelfde test bewaakt de
> grens: alles korter dan 60 tekens en niets dat als een zin leest.
> Met de hand samengesteld, dus **kijk een lijst na voor je erop bouwt**;
> Genasi, Giff, Leonin, Verdan en Yuan-ti staan er bewust niet in.
> **Het raster staat er alleen als het een antwoord is** (`_toontRaster()`): op de
> deurenlaag en de tegellaag niet, want dat is precies de waslijst die we kwijt
> wilden. De filterchips tellen bovendien wat er in dát gezichtsveld ligt —
> binnen Wizard stond eerst "Species 53", en daar kun je niet eens heen.
> **Zoeken gaat er dwars doorheen**: typ iets en je krijgt treffers uit alles,
> ongeacht de open deur. `search()` moet daarom de band hertekenen zodra het veld
> van leeg naar gevuld gaat (of andersom) — anders blijft de oude laag onder de
> resultaten staan.
> **Een background hangt aan zijn naam, niet aan zijn bron**: alle zestien staan
> onder bron `Backgrounds`. Op `bron` filteren gaf nul regels terwijl het kaartje
> er wel stond.
> **Een tegel leent zijn portret** van de eerste afbeelding die de DM aan iets uit
> die groep hing (`_tegelBeeld`). Er is geen apart "beeld per class"-veld; hoe
> meer de DM er plaatst, hoe rijker dit scherm vanzelf wordt.

> **De benefits gaan de ijskast in; er komen tags voor terug** (20 dec 2026).
> Gemeten: **1048 benefits over 583 van de 2085 features — 28%**, en de staart
> is dun (zeven soorten dragen 941, de overige twaalf samen 107, waarvan
> `immunity` 1 en `oproep` 1). Elke soort kost een tak in de editor, in de
> sanitiser en in de renderer, en 100% dekking was een illusie. De conclusie
> van de DM: hiermee bouwden we onbewust D&D Beyond na.
> **Bevriezen is niet verwijderen.** Niets is weggegooid: de 1048 benefits
> staan er nog, de renderers lezen ze nog, de editor werkt nog. Wat stopt is
> het *uitbreiden* ervan.
> **De editor bewerkt ze niet meer** (20 dec 2026). De benefitrijen, *+
> Benefit*, *+ Spell* en de twee *uit de tekst*-knoppen zijn uit het formulier;
> wat blijft is de **Option** (ASI, Epic Boon, en de personagemaker draait
> erop) en de **oproepkoppeling**, die een eigen veld kreeg omdat hij als enige
> een echte knop oplevert. `_edit.geeft` gaat nog gewoon mee in de payload, dus
> er gaat niets verloren.
> **Wat ervoor in de plaats komt: `tags`.** **Vijfendertig** tekens op een
> feature (`TAGS` in `public/js/geeft.js`), aan te klikken in de editor onder
> *Wat het geeft*. **De lijst staat op alfabet, op label** (20 dec 2026): hij
> stond op aantal, en met tweeëndertig knoppen onder elkaar zoek je een teken
> op zijn naam, niet op zijn frequentie — die staat nu in `n`. Dat is geen
> opmaak: dezelfde volgorde bestuurt de knoppenrij in de editor, wat
> `_edit.tags` wegschrijft, én de pillen op het kaartje. Een migratie was niet
> nodig omdat `tagsVan()` al bij het **tónen** sorteert
> (`TAGS.filter(t => rauw.includes(t.v))`), dus de 969 features die al tags
> dragen schoven vanzelf mee. Drie groepsverhalen (Roll in vieren, beweging
> los van Speed, de veertien die alleen uit de tekst komen) stonden boven hun
> groepje en zijn naar een kopblok verhuisd — op alfabet liggen die groepjes
> uit elkaar. Bewaakt door *staat op alfabet, op label*. Een tag hoeft niets te kloppen — hij zegt "hier zit een Sense in" en
> de speler leest zelf welke. Daarmee is volledige dekking geen illusie meer
> maar een kwestie van aantikken.
> - **Eén teken, één betekenis.** Drie zijn daarvoor verruild: advantage
>   `dices` → `chevrons-up` (stond naast de `dice` van schade, op 5 kaartjes
>   naast elkaar), speed `fast-forward` → `wind` (dat ís Bonus Action), en
>   attunement `link` → `gem` (dat betekent hier al *koppeling*).
> - **De benefits zijn de zaailing, geen verlies.**
>   `node scripts/feature-tags.js <campagne> --schrijf` oogst ze één keer via
>   `SOORT_NAAR_TAG`; gedraaid op grisburgh (581 features, 699 tekens). Hij is
>   **idempotent**: wat al tags draagt blijft met rust, dus handwerk wint.
>   Hij leest ook de benefits *binnen een vorm* — bij 19 features hangen ze
>   daar (Totem Spirit geeft zijn resistance via *Bear*). Let op: `keuze` staat
>   als **object** én als lijst in de data; `arr()` erop geeft bij een object
>   zijn waarden en dus nul varianten.
> - **Zeventien van de vijfendertig komen alléén uit de tekst** en hebben geen
>   benefitsoort: Class Resource, Initiative, Heroic Inspiration, Fly, Swim,
>   Climb, Jump, Sleep, en de laatste zeven uit de rondgang van 20 dec —
>   **Reroll** (24), **Opportunity Attack** (18), **Teleport** (41),
>   **Concentration** (19), **Cover** (7), **Critical Hit** (14) en
>   **Armor Class** (11), en sinds 21 dec **Size** (31), **Give Disadvantage**
>   (47) en **Grapple and Push** (25). Prone en Stealth/Hide zijn bewust
>   overgeslagen.
>   **Grapple en Push zijn één teken**: 7 features grappelen en 18 duwen, maar
>   aan tafel is het één mededeling ("hij pakt of verplaatst je"). Het draagt
>   `grab`, in deze app al de conditie *Grappled* — zelfde betekenis, dus
>   herkenning en geen botsing, net als `brain` bij Concentration.
>   **En het label van Resistance noemt nu Immunity**, want de soort `immunity`
>   vertaalt al naar dat teken: op een kaartje is "resistance tegen Fire" en
>   "immune voor Fire" dezelfde mededeling.
>   **Size laat drie kwart van zijn treffers liggen, met reden.** Op het kale
>   woord zijn het er 79: 25 daarvan beperken alleen een **doelwit** ("a Large
>   or smaller creature"), en dat is een routinevoorwaarde die niets zegt —
>   dezelfde afweging waarmee *Uses* (157 features) verviel. De rest noemt de
>   maat van een voorwerp dat je máákt ("a Tiny quill"), een dobbelsteen ("die
>   size") of, zes keer, gewoon **Medium armor**. Blijft over: 31 features die
>   jouw maat (of die van je metgezel) veranderen of vergelijken. Die ruis
>   wordt **niet** met een uitsluitlijst geweerd maar door de zeef zelf smal te
>   houden — nagemeten geeft hij mét en zónder zo'n lijst exact 31, dus de
>   lijst zou dode code zijn die suggereert dat ze nodig is.
>   **Bij *Give Disadvantage* ligt dat precies andersom**, en dat verschil is
>   gemeten: het woord staat in 69 features in drie betekenissen — jij geeft het
>   (48), jij hébt het zelf (5: Shell Defense, Pull of the Grave — een prijs,
>   geen wapen) en jij hebt het juist **niet** (3: Sneak Attack, Rakish
>   Audacity — winst). Zonder uitsluiting vangt de zeef er 57 in plaats van 48,
>   en die negen zeggen stuk voor stuk het tegendeel ("dim light **doesn't
>   impose** disadvantage"). Dit is daarom de **enige** zeef in twee stappen:
>   `UIT_TEKST` neemt naast een kale regex ook `{niet, re}`, waarbij `niet`
>   eerst uit de tekst geknipt wordt. Houd dat de uitzondering — een zeef die
>   smal genoeg is, heeft hem niet nodig.
>   **Een zeef op het kale woord pakt net zo vaak het tegenovergestelde**, en
>   dat zie je er niet aan af: *Rage* noemt Concentration omdat hij hem
>   **verbreekt**, *Storm Aura* noemt total cover als uitzondering, en *Circle
>   Forms* draagt "Armor Class" als kopregel van een statblok dat het meelevert.
>   De zeef moet dus zien dat de feature het ding **geeft of doet**. Het
>   aanscherpen scheelde 29→24, 34→18, 57→41, 33→19, 24→7 en 15→14; elke zeef
>   is nagelopen op een steekproef van acht mét hun zinsdeel. Dezelfde les als
>   bij de vier eerdere valse zeven (proficiency op "if you have proficiency",
>   healing op "Temporary Hit Points").
> - **Twee tekens moesten erbij** (`waypoints`, `fence`, sprite v=33), want wat
>   voor de hand lag was bezet met een ándere betekenis: `orbit` is een species
>   (Plasmoid), `columns-4` zijn de tralies van een gevangene, en `shield-half`
>   is de Dodge-action — die staat als pil op hetzelfde kaartje.
> - **Body en Sleep liepen na de splitsing nog door elkaar** (21 dec 2026).
>   *Sleep* kreeg een eigen maan, maar de body-zeef bleef slaaptermen bevatten:
>   gemeten droegen **9 van de 10** Sleep-features óók Body, en dan staan er
>   twee tekens op één kaart die hetzelfde zeggen. Zo werd het ook gemeld — het
>   bed viel op. Body gaat nu alleen over **levensbehoeften** (niet hoeven eten,
>   drinken of ademen, onder water ademen, geen Exhaustion van ontbering) en
>   draagt `person-standing`. Twee van de negen houden hem terecht: *Everlasting*
>   en *Grave Touched* gaan wél over voeding en lucht, alleen anders gezegd
>   ("dehydration, malnutrition, or suffocation" — die formulering moest juist
>   aan de zeef worden toegevoegd). De zeven onterechte zijn uit de data gehaald
>   met een gerichte opruiming (kopie ernaast). Bewaakt door *houdt Body en
>   Sleep uit elkaar*.
>   **De eerste reparatie was onvolledig, en de scriptronde erna draaide hem
>   terug.** Ik had alleen de tekstzeef versmald, maar `body` komt óók uit de
>   **benefitsoort** `lichaam` — en die vertaalde platweg. Gemeten: van de 32
>   standen op 16 features gaan er **22 over slaap** (slaap 10, slaapmagie 9,
>   rust 3) en maar 10 over levensbehoeften. Een Trance kreeg `body` dus uit
>   zijn benefits, hoe smal de zeef ook stond. Nu hangt de vertaling aan de
>   **stand**, net als bij `worp`: `LICHAAM_NAAR_TAG` in `geeft.js`, en
>   `lichaam` staat daarom niet meer in `SOORT_NAAR_TAG`. `rust` ("Long Rest in
>   4 hours") telt als slaap — dat is een kortere nachtrust.
>   **En de opruiming moest kleiner dan ik eerst dacht.** Een proefronde haalde
>   `body` ook weg bij *Hold Breath* en *Unending Breath* (die gáán over ademen,
>   maar hebben hun benefit als vrije `tekst` staan) en bij *Appearance*,
>   *Secondary Arms* en *Aberrant Anatomy* — features over je lichaam in bredere
>   zin. Die dragen geen Sleep en zijn dus geen dubbeling: wat daar staat blijft
>   staan. Alleen wie **beide** droeg en zijn Body nergens anders aan ontleent
>   raakte hem kwijt: acht features (Trance ×4, Sentry's Rest ×2, Sleepless,
>   Astral Trance), plus één die juist Sleep miste (*Undying Nature*). Eind:
>   body 25, sleep 11, en drie die terecht beide dragen. Les, voor de zoveelste
>   keer: **een tag heeft twee bronnen — de tekst én de benefits — en een
>   reparatie aan één kant wordt door de andere teruggedraaid.**
> - **`tekst` en `bron` leveren geen tag op.** Een vrije zin vang je niet in
>   een teken; en *Uses* was met 157 features de grootste van allemaal en zei
>   juist daarom niets — zoveel features hebben een teller. Sinds de speler
>   zijn eigen bolletjes op de kaart zet, staat het er bovendien al.
> - **`resource` komt uit de tekst, niet uit een benefit.** Features die aan de
>   eigen motor van hun class haken (Rage, Bardic Inspiration, Channel
>   Divinity, Focus Points) zijn iets anders dan features met een eigen teller.
>   `KLASSE_BRONNEN` in `geeft.js` zegt welke woorden dat zijn; een subclass
>   erft ze van zijn class, en de feature die de bron zélf ís telt niet mee.
>   Gemeten: 234 features.
> - De tags en de actiepillen delen één strook (`_merkenStrookHtml`), en díé
>   draagt het anker. Zonder dat stonden de tags `static` onder een plaat die
>   absoluut staat met z-index 3 — in de DOM wél aanwezig, op het scherm niet.
>   Precies de fout die `tests/spreuk-voorwaarden.test.js` al voor de actiepil
>   bewaakte.
> - Wat blijft werken: de **prerequisites** op een feat (195 features), de
>   Options voor **ASI en Epic Boon**, en de **oproepknop** met zijn koppeling
>   naar het bestiarium.
> Bewaakt door `tests/feature-tags.test.js` (8, met een echte route-rondgang).
>
> **De actiepil toont nog één ding per pil** (20 dec 2026). Er stonden er twee:
> de kost ("Action") én wélke action het is ("Dodge") — dubbelop, want Dodge
> *is* een Action. Nu één pil per soort, in de **kleur** van de kost, met de
> kost in de tooltip; koos de DM geen soort, dan blijft de kale kostpil staan.
> Gemeten: 56 acties zonder soort, 91 met precies één (dat was de dubbeling),
> 20 met meer. Dit is de derde vorm — de eerste propte alles in één pil met één
> teken en strandde op Cunning Action (Dash *of* Disengage *of* Hide); dat staat
> als waarschuwing in `tests/actie-pil.test.js`.

> **De tekens zijn ook een filter** (21 dec 2026). Gevraagd, met de vorm erbij:
> geen knoppenrij maar een uitklapper met vinkjes. **Waar**: binnen een class,
> species of background **onder *Sorteer* in de subclass-kolom** — daar staan
> de bedieningen voor "wat zie ik", en de sorteerknop stond er al met precies
> die redenering ("daar ontstaat de vraag"). Is er geen kolom (achter Feats &
> Epic Boons, bij een species zonder varianten, of tijdens zoeken), dan staat
> hij in de filterbalk naast de leveltrechter. Eén renderer
> (`_tekensKiezerHtml()`), twee ingangen, en `_heeftSubKolom()` beslist welke —
> twee knoppen tegelijk is er één te veel. Vijfendertig tekens is te breed voor
> een rij; de twintig levels zitten daarom al achter een trechter.
> - **Hij sluit bij een klik ernaast en met Escape.** Een `<details>` doet dat
>   niet uit zichzelf, en dan hangt er een paneel van vijfendertig regels over
>   het raster waar je doorheen wilt klikken. Eén luisteraar op het document en
>   niet één per hertekening: de kolom wordt bij elk vinkje opnieuw getekend,
>   en dan stapelen ze zich op.
> Gemeten per deur wat er te filteren valt: **Feats & Epic Boons 231/241
> (96%)**, **Species 346/372 (93%)**, **Classes 573/957 (60%)**, **Backgrounds
> 1/609 (0%)** — achter die laatste verschijnt de kiezer dus niet, en dat regelt
> de telling vanzelf (minder dan twee tekens in beeld = een mededeling, geen
> keuze; zelfde regel als bij de soortenrij).
> - **Meerdere aangevinkt betekent *of*.** Gemeten: 681 van de 1148 getagde
>   features dragen er precies één, en Fly+Swim+Climb+Jump — precies de
>   combinatie die je wílt maken — geeft met *of* 61 features en met *en* nul.
> - **De tellingen lopen over `zichtbaar`, dus vóór het tagfilter zelf**, anders
>   verdwijnen de opties door hun eigen keuze en kun je het filter niet meer
>   uitzetten. Dezelfde fout stond al eens bij de bronchips.
> - `_tekensOpen` houdt de open-stand, want `_filterBar()` wordt bij elk vinkje
>   opnieuw getekend — een kale `<details>` klapt dan dicht. Zelfde reden als
>   `_levelsOpen`.
>
> **En een aangevinkte subclass blijft staan** (21 dec 2026). `_subAan` werd bij
> elke `kies()` leeggemaakt: je vinkte twee paden aan om ze te vergelijken,
> klikte door naar een feature en kwam terug bij de kale class. Het is een keuze
> van de **kijker**, niet van de campagne — dus `localStorage` (`vdSub:<class>`,
> `_subLaad`/`_subBewaar`), net als de volgorde op level of per sectie. **Per
> class**, want wat je bij een Barbarian aanvinkt zegt niets over een Bard, en
> op **allebei** de ingangen naar een class (`kies` én `bandKies`) — twee
> ingangen die iets anders doen lopen uit elkaar. Niets aangevinkt verwijdert de
> sleutel in plaats van een lege lijst achter te laten.
> Bewaakt door `tests/feature-tags.test.js`.

> **En je kunt er zelf een toevoegen** (21 dec 2026). *Iets toevoegen aan de
> naslag* → **Verwijzing naar elders**: naam, bij welke class, bij welke
> feature, een prerequisite-level (of "geen eis") en een eigen tekst — want wat
> jij schrijft is van jou. Hij komt in **`meta.klassekeuzes`**, in exact de vorm
> van `bronnen/klassekeuzes.json`, zodat de client de meegeleverde en de eigen
> opties bij elkaar gooit zonder van het verschil te weten. Zelfde afspraak als
> bij `meta.condities`: de app levert een lijst mee die van álle campagnes is,
> wat jij erbij verzint hoort in de campagne. Route `PUT /meta/klassekeuzes`
> (`_keuzeOptieUit` snoeit: alleen naam, class, feature, label, een level van
> 1-20 en een tekst; één regel per naam binnen een class, want de naslagkaart
> met zijn plaat en tekens hangt aan die naam).
>
> **Het naslagvenster bewerkt als elk ander veld** (21 dec 2026). Het miste de
> opmaakbalk (vet, cursief, Ctrl+B) die elk ander tekstveld in de app wél
> heeft, en de tekenrij. Allebei **hergebruikt, niet nagebouwd**: het is
> letterlijk `window._fmtToolbarHtml()` en `_actieVelden()`, zodat er één blok
> *Icoon* in de app staat en niet twee die uit elkaar gaan lopen.
> - Daarvoor moest het venster zichzelf kunnen **hertekenen** — het droeg zijn
>   HTML eerst één keer aan `openModal` en kon daarna niets meer. Nu
>   `_naslagBodyHtml()` plus een `naslag`-vlag op `_edit`, zodat
>   `_editorHerteken()` weet welk van de twee vensters het moet tekenen; zonder
>   die tak tekende een klik op een teken de féature-editor eroverheen.
> - `_edit` draagt de tekens en de kost, dus `tagToggle`, `actieKost` en
>   `tagRij` werken daar ongewijzigd. Wat je typt overleeft een hertekening
>   doordat `_editorLees()` ook `cond-desc` leest.
> - Opslaan gaat langs `meta.naslagkaarten` (`tags`, `acties`); de route deelt
>   zijn snoeier met de feature-route (`_actiesSchoon`) — twee kopieën van
>   dezelfde controle lopen uit elkaar.
>
> **Waaruit een class laat kiezen: eigen kaartjes, eigen rij** (21 dec 2026).
> Gevraagd: kaartjes bij de class features, met een visueel onderscheid. Dat
> onderscheid is de **kop boven hun eigen rij** ("Blood Curses") en níét een
> andere vorm — er moet een plaat aan kunnen hangen, dus het zijn gewone
> kaartjes. Ze staan altijd ónder de features, ongeacht hun prerequisite-level.
> - **Soort `keuzeoptie`, en met opzet niet `keuze`.** Die naam is verbrand:
>   er was een laag die van elke optie van een bestaande feature een kaartje
>   maakte (totems, maneuvers, Starry Forms) en die is verworpen — zulke opties
>   staan in de tekst van hun eigen feature. Hier gaat het om een lijst die
>   **nergens** staat. `tests/heldenboek-deuren.test.js` bewaakt dat verschil.
> - **Plaat en eigen tekst via `meta.naslagkaarten`**, precies zoals bij een
>   conditie of een metgezel: de bron levert de naam, de campagne legt er haar
>   eigen beeld en omschrijving overheen. Daarvoor staat `keuzeoptie` in
>   `_EIGEN_BAK` (client) én in `_NASLAGSOORTEN` (route) — allebei, anders
>   geeft de route een 400 en verdwijnt de plaat stil.
> - **Valkuil die twee keer toesloeg: wáár je de bron ophaalt.** De lus die er
>   kaartjes van maakt staat in `_load()`. Een eerste versie laadde de bron lui
>   met een losse `.then`, een tweede in `_klasseExtra()` — een ándere functie
>   die los draait. Allebei leverden ze een bron die netjes binnenkwam (gemeten
>   in de browser: 12 opties) en **nul** kaartjes op het scherm, zonder
>   foutmelding: een lege lijst is een geldige lijst. Hij wordt nu in `_load()`
>   zelf opgehaald, vóór de lus die hem leest.
>
> **Waaruit een class laat kiezen** (21 dec 2026). Een class heeft soms een
> lijst die niet aan een level hangt — Blood Curses, en straks Eldritch
> Invocations, Metamagic, Maneuvers, Infusions. Die stonden nergens: *Blood
> Maledict* zegt dat je een curse kiest, maar welke er zijn stond er niet bij.
> Zo werd het ook gemeld.
> `bronnen/klassekeuzes.json` draagt per lijst de **namen** en hun
> prerequisite-level, en verder niets — Blood Hunter is materiaal van Matt
> Mercer en geen SRD, dus hier geldt dezelfde grens als bij
> `features-elders.json`: een naam is geen beschermd werk, een beschrijving
> wél. Het venster hangt ze onder een knop naast *Class table*, met dezelfde
> rij als een feature die we alleen bij naam kennen en een wegwijzer naar
> buiten per naam.
> **Let op de naam van het bestand.** Er was eerder een `keuzelijsten`-bron die
> van elke optie een **kaartje** maakte (maneuvers, totems, Starry Forms); die
> is verworpen — "een optie van een feature is geen kaartje" — en
> `tests/heldenboek-deuren.test.js` bewaakt dat hij niet terugkomt, op de
> string `bron/keuzelijsten`. Deze bron heet daarom `klassekeuzes` en maakt
> geen kaartjes maar een lijst namen achter een knop.
>
> **Ook een subclass laat kiezen** (27 dec 2026): Arcane Shots, Maneuvers, Runes, Mutagens.
> - **`public/js/klassekeuzes.js` maakt de kaartjes** en weet niets van een scherm, dus een
>   toets draait het echt. Een lijst met `subklasse` hoort bij die ene subclass en ligt er pas
>   als je die aanvinkt; zonder is hij van de class. Hetzelfde veld kent `meta.klassekeuzes`.
> - **Een optie leent haar tekst van de feature** (`optieTekst()`): staat ze daar als
>   `***Naam.***`, dan is dat de tekst. De bron houdt dus alleen namen, en een kale campagne
>   krijgt vanzelf alleen de naam. Totems en Starry Forms krijgen nog steeds géén kaartjes:
>   dit is voor lijsten waar je er een aantal uit leert.
> - Een eigen optie wint van een gelijknamige op dezelfde plek. Een class of subclass die niet
>   in de progressie staat (weg of verborgen) levert niets op, en `GET /meta` knipt haar eruit.
> - Koppen per subclass staan er alleen in de sectie-stand (`kopVan`); op level zou er anders
>   bij elke wissel een kop tussen komen.
> Bewaakt door `tests/subklassekeuzes.test.js` en `tests/eigen-class.test.js`.

> **En Blood Hunter heeft nu een class table.** Die ontbrak omdat
> `bronnen/klassetabel.json` een oogst van 5etools is en dat alleen de core
> classes kent — maar de app levert hem wel mee, en dan las zijn kaartje "geen
> class table" terwijl elke andere class er een had. Zijn getallen (Hemocraft
> Die, Blood Curses Known, Blood Maledict) komen van dnd5e.wikidot.com.
> **Ze staan in het script en niet alleen in het bestand**:
> `scripts/srd-2024/klassetabel.js` bouwt `uit.klassen` vanaf nul en schrijft
> het bestand over, dus handwerk dat alleen in de JSON staat verdwijnt bij de
> volgende generatie. Vandaar `MET_DE_HAND` daar, en een toets die controleert
> dat script en bestand niet uit elkaar lopen.

> **Vaardigheden: de bibliotheek naast de tijdlijn.** De Progressie-tab toont class
> features, traits en feats langs de tijdlijn van één personage — je ziet er dus
> pas iets als jouw level het ontsluit. De archieftab **Vaardigheden**
> (`render-vaardigheden.js`, sectie `vaardigheden`, module `vaardigheden`) zet dezelfde dingen
> naast elkaar als doorzoekbare bibliotheek: 148 class features, 73 subclass
> features, 53 species traits, 51 feats, 12 Epic Boons en 16 backgrounds in
> Grisburgh. Zelfde machinerie als de spreukenbibliotheek (drie zoekbakken in
> `_score`, permanent open filterbalk, `.entity-card`).
> **Eén plek weet waar een tekst vandaan komt:** `naslagBron()` in
> `render-progressie.js` levert `prog`, `backgrounds`, `feats`, `srdDesc`,
> `geenTekstBlok` en `md`. Dus geen tweede route en geen tweede regel over wie
> welke tekst mag zien — `GET /api/progression` knipt buiten de beheercampagne
> de `desc` er al af, en waar niets overblijft staat de verwijzing naar buiten
> (`window.app.bronLink`), op het kaartje én in het venster.
> Een **background** is één kaartje met zijn vijf onderdelen in het detail; als
> losse regels stond "Ability Scores" zestien keer in de lijst.
> De SRD-teksten dragen de afbreekstreepjes van de bron-pdf mee ("Ar- mor
> Class"); `_schoonTekst` in `render-progressie.js` haalt ze weg in `_md`, dus
> ook de tijdlijn profiteert — zelfde opschoning als `schoon()` in
> `lib/character-sheet.js`.
> **Een icoon per class en per species** (`KLASSE_ICOON` / `SPECIES_ICOON`): de
> soort bepaalt de kleur van het kaartje — dat is waar het filter op staat — en
> het icoon zegt wáárvan het is. Alles uit de bestaande sprite.
> De **twintig levels** zitten achter de trechter, net als de scholen bij de
> spreuken: je zoekt op naam of op soort, niet op "wat krijg ik op 14?".

> **Wat er niet in mag staan, mag er wel náár verwijzen.** `scripts/srd-2024/import-structuur.js`
> haalt de ontbrekende **subklassen en feats** binnen — alleen de **namen en de
> levels**, met een lege `desc`. Dezelfde afweging als bij de spreuken: de
> bibliotheek kent ze allemaal, de SRD-tekst gaat mee, de rest krijgt
> `_geenTekst` en een verwijzing (`window.app.bronLink`). Grisburgh had 15 van
> de 48 subklassen; een speler die op level 3 koos kon dus niet eens opzoeken
> wat de andere drie deden. Nu 50 (271 subclass-features, waarvan 198 zonder
> tekst). De featlijst staat sindsdien in `bronnen/feats-2024.json` (67 + 12
> Epic Boons) in plaats van als array in `render-progressie.js`; die arrays
> blijven als vangnet staan. Draaien: eerst de 5etools-bestanden naar `/tmp`
> (zie de kop van het script), dan `node scripts/srd-2024/import-structuur.js
> <campagne> --schrijf` — een campagne mét eigen `progression.json` krijgt de
> seed namelijk niet vanzelf. Het script vult alleen aan en zet een kopie
> ernaast; een subklasse die bij ons anders heet ("Wild Magic (Chaos)" tegenover
> "Wild Magic Sorcery") wordt herkend op het kenmerkende woord, anders stond hij
> er straks twee keer.
>
> **De verwijzing gaat naar een zoekmachine, niet naar D&D Beyond.** Hun
> zoekpagina weigert een bezoeker die er koud binnenkomt (Cloudflare), dus dan
> opent er niets. `BRON_LINK_STANDAARD` is nu `https://duckduckgo.com/?q={zoek}`,
> waarbij `{zoek}` de hele opdracht is inclusief context ("D&D 2024 feature
> Sentinel") — "Sentinel" alleen levert een bewakingscamera op. `{naam}` en
> `{soort}` blijven werken voor wie zijn eigen sjabloon invult
> (Instellingen → *Naslag elders*).
>
> **Een background noemt een feat, en die staat hier gewoon.** De onderdelen van
> een background worden als `[[Magic Initiate]]` weggeschreven en het
> detailvenster maakt daar een knop van (`_verwijzingen()` in
> `render-vaardigheden.js`) — zelfde truc als bij de spreuken, want de gewone
> wikilink-resolver kent alleen kaartjes uit het archief.

> **De editor vraagt eerst wát je maakt.** Twee heel verschillende dingen zaten
> door elkaar: een **houder** (een class, een species) is een ding op zichzelf,
> een **feature** is een regel daarbinnen. Het formulier vroeg altijd om een
> level en een beschrijving — ook als je een class wilde beginnen, en dat kon
> pas als je er meteen een feature bij verzon. `_MAAKSELS` is nu de enige lijst:
> zes "regel binnen iets" en vier "iets nieuws beginnen", en de velden, de
> naamhint en de route volgen daaruit (`POST /progression/houder` voor een
> houder, `/progression/feature` voor een regel).
> **Een lege houder is meteen zichtbaar:** `_bandBronnen` leidde de tegels af
> uit de **features**, dus een class die je net begon bestond niet tot je er
> iets in zette. Nu komen de houders uit de progressie zelf en staat er "nog
> leeg" bij.
> **`herkomst` en `bron` zijn twee dingen.** Het eerste zegt óf het overgenomen
> is (dat bepaalt wat je mag delen), het tweede waaruit — en dat is de helft die
> ontbrak: bij "overgenomen" wil je over een jaar nog kunnen nagaan uit welk
> boek. Let op de naamgeving in de payload: `bron` is daar al de class, dus de
> vindplaats heet `bronTekst`.

> **Een eigen class, species of background beginnen kan ook.** `_vaardigLijst`
> legde met `maken: true` alleen een leeg *level* aan; bestond de class zelf
> niet, dan kwam er een 400. Je kon dus features hangen aan wat er al was en
> nooit een eigen orde of volk beginnen. Nu legt hij de houder ook aan — maar
> alleen als de aanroeper erom vraagt: lezen mag nooit stilletjes iets
> aanmaken, anders promoveert een typefout in een filter zich tot class.
> In de editor zijn *Class* en *Subclass* daarom **zoekbare invoervelden met een
> datalist** in plaats van keuzelijsten: uit een lijst kun je alleen kiezen wat
> er al is. Zelfde patroon als de entiteit-kiezers in de Meesterkamer.
> Bewaakt door `tests/eigen-class.test.js`.

> **Een eigen vaardigheid hoort in de campagne, niet in de broncode** — zelfde
> regel als bij de spreuken. `POST /progression/feature` (DM) schrijft één regel
> weg en `POST /progression/feature/verwijderen` haalt hem eruit; bewust niet
> het hele blok via `PUT /progression`, want dan overschrijft de laatste
> opslagbeurt alles wat er tussendoor veranderde — en die tab staat open terwijl
> je speelt. De eerste bewerking legt de meegeleverde seed vast in
> `progression.json`; daarna is het campagnedata. Velden op de regel:
> `herkomst` (zelfde drie waarden als een spreuk, `_SPREUK_HERKOMST`) en `img`
> (een eigen id `feat-img-<random>`, via `POST /files/:id/copy-from/:srcId`, dus
> een hernoeming raakt de afbeelding niet).
> **Valkuil:** de featbibliotheek (51 general feats + 12 Epic Boons) zit **niet**
> in de progressie-seed maar in `render-progressie.js`. Schreef de DM zijn eerste
> eigen feat, dan stond er ineens `feats: { general: [dat ene], epic: [] }` en
> waren de rest verdwenen — ook uit de keuzelijst op de tijdlijn. Daarom stuurt
> de client bij een feat of boon `seedFeats` mee (de server legt die één keer
> vast) én telt een **lege** lijst in `naslagBron()` als "nog niets eigens".

> **Een missie verplaats je door te slepen.** De statussen zijn de kolommen van
> het bord, dus verschuiven is een `status`-wijziging en verder niets —
> `_prikbordSlepen()` in `render-archief.js` gebruikt dezelfde route als de
> →-knop. Bewust HTML5-drag: de browser regelt het sleepbeeld, het scrollen van
> een volle kolom en de cursor. Eén ding kan die niet — een `touchstart` wordt
> nooit een drag — en dáárom blijft de →-knop staan: op een telefoon staat er
> één kolom in beeld. **Aangevraagd** neemt niets aan: daar zet een spéler iets
> neer (`POST /quests/:id/aanvragen`); eruit slepen mag wel, dat is hem gunnen.

---

## Bestiarium

Het bestiarium is **wat de party ontdekt heeft**, niet de monsterbibliotheek:
`groups[gid].bestiarium[monsterId]` houdt per party een kennisniveau bij
(`naam` → `deels` → `volledig`) en `_bestiariumForTier()` in `routes/api.js`
knipt het statblock daarop af vóór het de deur uit gaat. De DM ziet alles, met
de niet-ontdekte kaartjes gedimd en een letterknop (O/N/D/V) om het niveau te
wisselen. Beheren (aanmaken, bewerken, verwijderen) gebeurt in de Meesterkamer →
Monsters; het tabblad linkt erheen.

> **Aanmaken en bewerken gebeurt in het tabblad zelf.** *Nieuw wezen* en het
> potlood op een kaartje openen de **editor uit de Meesterkamer als venster**
> (`dmPanel.monsterModal(id?)`): `_renderMonsters()` tekent in `_monsterEditorHost`
> zodra die gezet is, en `_monsterModalKlaar()` sluit het venster en ververst het
> bestiarium. Bewust één formulier op twee plekken — een tweede editor gaat uit de
> pas lopen. De knop *Monsterbibliotheek* blijft voor het overzicht (aktes,
> paginering, SRD-import). Onder het raster staat een **voetnoot** die uitlegt
> waarom personen (NPC's, antagonisten) hier niet staan, met een link naar
> Personages: hun statblok hoort bij hun kaartje.

> **Het lexicon leest mee in een statblok, en spreuknamen zijn klikbaar.**
> Beide gebeuren in `_sbMdBlock()` in `render-statblock.js`, de enige plek waar
> proza van een statblok door de renderer gaat — dus meteen in het bestiarium,
> op een personage-kaartje én in de Meesterkamer. Het lexicon draait via
> `window.glossary.annotate()` (string → string); statblokken stonden er vol mee
> (advantage, saving throw, difficult terrain, bludgeoning) en kregen als enige
> nooit uitleg.
> Spreuknamen gaan in twee stappen omdat de spreukenbibliotheek lui laadt:
> `_sbMarkeerSpells()` markeert bij het renderen alleen de **lijstjes**
> (`Cantrips: …`, `1st (3): …`, `2/day each: …`) als `.sb-spellijst`, en
> `window.spreuken.linkInDom(el)` maakt daarbinnen van elke naam die in de
> bibliotheek bestaat een `.sb-spell`-knop. Bewust alleen bínnen die lijstjes:
> buiten een spreuklijst is "Shield" een schild en "Light" gewoon licht. De
> drie aanroepers roepen `linkInDom` aan na het openen van hun venster.

> **`renderStatblock(m, { niveau, kop })`.** Het statblock tekent zijn eigen
> naamregel, want in het DM-paneel staat het zonder venstertitel. Het Bestiarium
> zet het in een modal die de naam al toont, en gaf dus twee keer
> "Wolf / Medium Beast Unaligned" onder elkaar — vandaar `kop: false`.

> **De sporen van de oude importer zijn opgeruimd.** `node scripts/monster-opschonen.js
> <campagne> --schrijf` haalt vier dingen weg die de live SRD-import (2014)
> achterliet en die nergens anders in de app voorkomen: `speed: "walk 30 ft."`
> (de sleutel voor de waarde geplakt), `ac: "12 (armor)"` (een invulwoord),
> `cr: "0.125"` in plaats van `1/8`, en een `hp`-veld met alleen de worp of
> helemaal leeg terwijl het gemiddelde in `maxHp` staat. Gedraaid 8 sep 2026:
> grisburgh 48 velden, Test 4; kopie ernaast als
> `monsters.voor-opschonen.<datum>.json`.
> Het script raakt **geen** namen, beschrijvingen, traits, actions of HP-totalen
> aan en gooit nooit iets weg. Twee wezens met hetzelfde statblok onder een
> andere naam (Maenfortmatroos = Wervelingpiraat) worden gemeld, niet
> samengevoegd — dat zijn twee facties, geen fout. En past `maxHp` niet bij de
> worp (Xerxes en Sarabi: 4 tegen gemiddeld 26), dan blijft het hp-veld met rust
> en komt er een melding: anders zet je het vermoedelijk foute getal juist vast.

> **Creature types en alignments zijn D&D-termen.** In `monsters.json` stonden
> zestien schrijfwijzen voor tien types ("Beest" naast "beast" en "Beast",
> "ongebonden" naast "unaligned"), waardoor filteren onmogelijk was én de
> terminologie-afspraak werd geschonden. `node scripts/monster-termen.js
> <campagne> --schrijf` trekt ze recht (kopie ernaast). Twee regels die het
> script bewust aanhoudt: alleen aanraken als er een **herkend** creature type
> in staat — anders is het tekst van de DM — en alles **na de eerste komma**
> blijft woordelijk staan ("Humanoid (half-orc), Circle of Spores Druid (4)").
> Namen worden nooit aangeraakt; dubbele namen (2× Wolf, 2× Goblin in Grisburgh)
> worden gemeld maar niet samengevoegd, want dat is een keuze van de DM.

---

## Voorwerpen

> **Een vleugje beweging als een voorwerpkaartje opengaat** (26 nov 2026).
> Per soort voorwerp één klein gebaar: muzieknoten die opblinken bij een luit,
> belletjes bij een drankje, een glans die over een zwaard trekt, een schild
> dat oplicht, gouden motjes bij een Blessing. Koppeling type → effect in
> `ITEM_FX` (render-campagne.js), tekeningen onder `.tegel-fx` in `theme.css`.
> Acht effecten dekken 272 van de 286 kaartjes in Grisburgh; wat geen eigen
> gebaar heeft (Tools, Gaming Set) krijgt er bewust geen.
> **Drie regels houden het een vleugje en geen kermis**, en ze staan alle drie
> in CSS zodat er geen timer in JS loopt: het speelt **één keer** en stopt, het
> ligt **achter** de tekst en vangt geen klikken, en met *minder beweging* aan
> staat het helemaal uit (niet trager — het is versiering, er valt niets te
> missen). De deeltjes beginnen op ~40% hoogte en niet onderaan: daar staat de
> naamband, en deeltjes die dwars door de titel drijven lezen als vuil op het
> scherm. Bewaakt door `tests/voorwerp-fx.test.js`: elk effect hangt aan een
> bestaand itemType, elk deeltje aan een icoon uit de sprite, elk effect heeft
> opmaak (en andersom geen dode opmaak), en de drie regels hierboven staan er.

> **De Boedel is een raster van archiefkaartjes** (4 nov 2026). De carrousel
> (één groot kaartje, pijltjes, bolletjes) is weg: `_boedelKaartHtml()` in
> `app.js` tekent kleine `.entity-card`s (zeldzaamheidsring, glans, ×N, AC,
> ⚡ charges) in `.boedel-raster` (2 kolommen, 3 vanaf 560 px), en een klik
> opent `window._boedelOpen(id)`, een venster met beschrijving, charges, aantal,
> gebruiken en geven — bladeren via `window._bladerBron`. De namen
> `_knapzakCarouselItems` en `_knapzakCarouselRender` zijn bewust gebleven:
> elke handler die een charge of aantal bijstelt roept ze al aan, en de render
> ververst nu raster én open venster (`_boedelVensterVernieuw`, dat het venster
> sluit als het voorwerp weg is). Zegeningen & Vloeken staan in hetzelfde
> raster (`_goddelijkOpen`).

- **Types staan in groepen** (`ITEM_TYPE_GROEPEN` in `render-campagne.js`), zelfde
  vorm als bij locaties en organisaties: waarden blijven exact zoals ze
  opgeslagen zijn, alleen de indeling verandert. `ITEM_TYPE_MELDINGEN` zegt onder
  de keuzelijst wat een type extra oplevert (Weapon → schade, Armor → Base AC,
  Scroll → spellkiezer, Blessing → Tempel-velden) — anders is na het kiezen niet
  meer te zien dát dit een type met extra's was.
- **`_optiesHtml` verliest geen waarde meer.** Ook een platte `options`-lijst
  krijgt een extra regel "(oude waarde)" voor een opgeslagen waarde die niet meer
  in de lijst staat. Zonder dat stond zo'n veld op "—" en was de waarde na één
  keer opslaan stil verdwenen — precies wat er bij het schrappen van `dawn`
  gebeurd zou zijn.
- **`showWhen: { key, values }`** hangt een veld aan de waarde van een ánder veld
  op hetzelfde blad (keuzelijst óf vinkje); `showFor` kan alleen op `itemType`.
  Eén gedelegeerde `change`-luisteraar op `#m-body` houdt ze bij
  (`window._showWhenBijwerken`). Gebruikt door *Hoeveel komt er terug* (alleen bij
  `rechargeOn === 'longRestRoll'`) en *Attunement alleen door*.
- **Charges.** `maxCharges` is een getal (`type: 'getal'`), `rechargeOn` kent nog
  drie standen: `longRest` en `shortRest` zetten hem weer vol, `longRestRoll`
  rolt `rechargeRoll` en telt dat erbij tot het maximum. De vierde stand `dawn`
  is uit de keuzelijst gehaald — de server deed er precies hetzelfde mee als bij
  een lange rust en een dageraad-mechaniek bestaat niet. De terugval in
  `routes/api.js` blijft staan voor campagnes die de waarde nog hebben; Grisburgh
  is omgezet. `playerMaxAdjustable` geeft de speler ±-knopjes bij de bolletjes in
  zijn boedel (`groups[gid].itemMaxCharges[charId][itemId]`), voor als het
  maximum per exemplaar verschilt.
- **`gebruik` heet in beeld *Exemplaren*** — uniek (één speler), gedeeld
  (meerdere spelers, ieder één) of stapelbaar (ieder een aantal, met teller). De
  sleutel blijft `gebruik`; oude kaartjes met losse vinkjes `stapelbaar`/`gedeeld`
  tellen mee via `_gebruikVan()` (server) / `_getGebruik()` (client).
- **Wie het heeft staat per party.** `groups[gid].itemOwners` — dus de DM zag
  alleen de party waar hij toevallig naar keek. `GET /items/:id/bezit` (DM-only)
  loopt alle party's langs en geeft per groep de eigenaren met aantal en charges,
  plus de losse boedelregels (`playerItems`) die dezelfde naam dragen. Het
  tabblad **Bezit** in het detailvenster leeft daarop, en de geef-picker gebruikt
  het voor zijn tellers. `PATCH /items/:id/owner/:charId` zoekt de groep nu op bij
  het karakter (of `body.groupId`) in plaats van bij de actieve DM-groep; dat gaf
  een 404 zodra de speler in een andere party zat.
- **Waar het te koop is, is afgeleid.** Geen veld op het voorwerp: de voorraad
  van de winkel is de enige plek waar dat staat. `_betrokkenIndex()` in
  `routes/api.js` neemt `data.voorraad` van locaties en personages mee en levert
  het als `_hoortBij`-regel met rol *Te koop* en `tab: 'voorraad'`. Zelfde regel
  als bij de betrokkenen: één plek, twee kanten.
- **Het detailvenster heeft één kenmerkenstrook** (`.item-kenmerken`) in plaats
  van vier rijen losse pillen. Rariteit en type staan al in de ondertitel onder de
  naam (de rariteit daar in zijn kleur), dus die worden niet herhaald. De
  schadeknop is het enige aanklikbare in de strook en houdt daarom als enige zijn
  accent.
- **Geen knop *Verloren* meer bij een voorwerp.** Een kaartje dat "verloren" heet
  maar nog in de boedel staat leest als een misverstand; weg is weg. Alleen een
  kaartje dat de markering al draagt houdt de knop, anders viel hij niet terug te
  draaien.
- **Geen verzonnen categorie in de filterbalk.** De chip *Zegeningen & Gunsten*
  (Blessing + Boon samen, en die twee standaard uit de lijst gehouden) was een
  Grisburgh-indeling. Het zijn gewone PHB-termen en dus gewone chips.

> **Een voorwerp gebruiken om te genezen.** `POST /items/:id/gebruik` rolt de
> formule, telt de HP op (gemaximeerd op het maximum), schrijft één charge af en
> laat een eenmalig drankje verdwijnen. Alles server-side, net als bij de Hit
> Dice: een speler rekent zijn eigen HP niet uit. De knop in de boedel gooide
> alleen de formule in het dobbelpaneel — een knop die genezing belooft en niets
> doet.
> - De formule komt uit `data.healing`, met de oude vorm (`damage: "2d4+2
>   healing"`) als terugval; `_healingVan()` staat zowel op de server als in
>   `app.js` (`window._itemHealFormule`), en de twee pillen in de boedel komen
>   uit één functie (`window._itemWorpPillen`) — die stonden in tweevoud en de
>   ene kende `data.healing` niet, dus daar verscheen helemaal geen knop.
> - **Verdwijnt bij gebruik** (`data.verbruikt`, vinkje bij de werking *healing*)
>   haalt er één van de stapel af. Alleen als het voorwerp géén charges heeft: een
>   Staff of Healing raakt een charge kwijt, geen exemplaar. Een **Potion** krijgt
>   dat vinkje vanzelf bij het kiezen van het type — een drankje is na één slok op
>   en heeft geen charges; je hebt er simpelweg meerdere. Zelfde regel als bij de
>   werking: de suggestie blijft weg zodra de DM het vinkje zelf aanraakt.
> - **Eerst vragen.** De knop is klein en zit tussen de andere pillen, dus er komt
>   een bevestiging die zegt wat het kost: "Dat kost één charge; je hebt er nog 3
>   van de 5" bij een staf, "Je hebt er 3; daarna nog 2" bij een stapel drankjes.
> - Een speler moet het voorwerp ook echt bezitten (403), de DM mag het namens
>   iedereen doen.

---

## Verbindingen tussen kaartjes: één plek, twee kanten

Wie bij een locatie of organisatie hoort staat in **één** lijst:
`data.betrokkenen` op dát kaartje — een array van `{naam, rol, id, chef}`,
opgeslagen als JSON-string. Alles eromheen is afgeleid:

- **`Wie hoort hier bij?`** (locaties, organisaties) bewerkt die lijst direct.
- **`Waar hoort dit … bij?`** (personages, organisaties) is dezelfde verbinding
  van de andere kant. De kop noemt het soort kaartje ("Waar hoort dit personage
  bij?", "Waar hoort deze organisatie bij?") en staat voluit per type in
  `TYPE_META[...].hoortbij` — niet in elkaar gezet uit "Waar hoort " plus een
  woord, want het Nederlands wil *dit* personage maar *deze* locatie. Lezen gaat
  via `_hoortBijKop(tab)`. De **rol beschrijft altijd de persoon**, aan beide zijden:
  op de herberg staat `Eigenaar — Bram Kruik`, op Bram `Eigenaar — De Gouden
  Gans`. Vandaar deze vraagstelling en niet "Wat hoort hier bij?" — dat kaderde
  de rij als bezit, en dan zou er *Eigendom* moeten staan. Lezen gaat via `_betrokkenIndex()` in `routes/api.js`
  (omgekeerde index, gecachet op de mtime van `entities.json`) en komt mee als
  `_hoortBij`; schrijven gaat via `PUT /entities/:type/:id/hoortbij`, dat in de
  **doelkaartjes** schrijft. Bewust geen tweede lijst: twee lijsten die
  hetzelfde moeten zeggen lopen vroeg of laat uit elkaar.
- **`Verkoopt bij`** is `data.winkelLocatieId` op de verkoper en verschijnt in
  beide weergaven als een regel met rol *Verkoper*.
- Het **organogram** tekent zich uit dezelfde lijst; `chef` verwijst naar een
  **naam** uit die lijst (niet naar een id), zodat het ook leest als het kaartje
  erachter nog niet bestaat.

> **Een verbinding kan geheim zijn.** Een regel in `betrokkenen` mag
> `geheim: { id, gid }` dragen: een verwijzing naar geheimregel `gid` op
> kaartje `id` (de oude vorm `{ id, i }` wees naar regel *i* en wordt nog
> gelezen). Zolang die regel voor een party dicht staat bestaat de verbinding
> voor die party niet — niet op het kaartje, niet op de afgeleide andere kant, en
> er komt ook géén "onbekend"-regel voor in de plaats (anders verklap je dát er
> iemand is, en dat is nou juist de clou). Server-kant: `_geheimOpen()` in
> `routes/api.js`, toegepast in `filterEntityForPlayer` en op `_hoortBij`.
> Hangt er iemand onder een verborgen persoon, dan schuift die een plek omhoog
> in de chef-keten. Zelfde patroon als `geheimenAntagonist`: een geheimregel die
> een gevolg draagt. Zie `docs/voorstel-geheime-verbindingen.md`.

> **De onthulstand kent vier vormen, en één plek schrijft hem.** Welke roddels
> een party gehoord heeft en welke geheimen open staan is door de jaren heen
> weggeschreven als een lijst ja/nee op positie (`[true,false,true]`), als een
> object op regel-id (`{i0:true}`), als een lijst mét de ids erin (`['i0','i2']`)
> en als een kale `true`. `_onthuldeIds()` leest ze alle vier — let op de derde:
> een array van **strings** is iets anders dan een array van **booleans**, en
> zonder dat onderscheid werd `['i2']` gelezen als "de eerste staat open". Dat
> was geen opmaakfoutje maar de verkeerde regel die openging voor de spelers.
> Schrijven gaat via `_standVoorOpslag(open, regels)`, voor roddels én geheimen:
> echte ids → object (dan schuift er niets bij een bewerking), noodids (`i0`,
> `i1`…) → de lijst ja/nee die met de regels meeschuift. Bewaakt door
> `tests/onthulstand.test.js`.

> **Een geheimregel heeft een eigen id.** `data.geheimen` is een lijst
> `{ id, tekst, antagonist? }`; de onthulstand per party
> (`groups[gid].secretReveals[id]` = `{ <regel-id>: true }`) en een geheime
> verbinding (`geheim.gid`) wijzen naar dát id. Verslepen, bijschaven of er een
> tussenuit halen raakt de administratie dus niet meer. Lezen gaat **altijd** via
> `_geheimRegels(data)` (server) of `_geheimRegelsUit(data)` (client) — schrijf
> nergens zelf een `JSON.parse(data.geheimen)`, want die helper vouwt vier oudere
> vormen in één: een lijst kale teksten, het enkelvoudige `data.geheim`, de
> losse vlaggenlijst `geheimenAntagonist` en het kaartjesbrede
> `geheimeAntagonist`. `_onthuldeIds(stand, regels)` doet hetzelfde voor de
> onthulstand (array booleans, id-object, of een kale `true`).
>
> Een kaartje dat nog niet om is krijgt `i0`, `i1`… als noodid — precies de
> positie waar zijn bestaande stand al naar wees. Zolang dat zo is blijft de
> stand een **array** (`_echteIds()` beslist dat in `PUT .../secret`) en schuift
> `_geheimKaart(oud, nieuw)` + `_geheimVerwijzingenBij()` de verwijzingen mee bij
> een bewerking, zoals vroeger. Omzetten doe je met
> `node scripts/geheim-ids.js <campagne> --schrijf`: dat geeft elke regel een id,
> zet de standen om naar id-vorm en `{id,i}` naar `{id,gid}`.

> **Eén kaartje, meerdere rollen.** Dezelfde persoon kan op dezelfde plek
> eigenaar én verkoper zijn: `PUT .../hoortbij` houdt een **lijst** rollen per
> doelkaartje bij, niet één. Alleen een exacte herhaling (zelfde kaartje,
> zelfde rol) valt weg — dat is dezelfde verbinding, twee keer ingetikt.

> **Een naam die meeverhuist.** Een regel bewaart een id én de naam zoals hij
> tóén was. Bij hernoemen loopt de naam mee (`betrokkenen[].naam`, `chef`,
> `eigenaar` en het gebiedslabel `wijk`) in de entity-PUT; bij verwijderen gaat
> alleen het id eraf en blijft de naam leesbaar staan.

> **Wat een speler ziet.** Een regel die naar een kaartje wijst dat zijn party
> nog niet kent verliest zijn **naam** en krijgt `onbekend: true` — de rol
> blijft staan. Een organisatie ontmantelen is het spel, dus de ledenlijst is
> niet gratis. Een naam die nooit aan een kaartje gekoppeld was blijft wél
> leesbaar: dat is tekst die de DM daar bewust neerzette. Omdat `chef` naar een
> naam wijst, krijgt een verborgen regel een vaste schuilnaam die ook in de
> chef-velden wordt teruggeschreven — anders valt de tak eronder van de boom.

> **Vaag is vaag, ook in het bestand.** Een vaag kaartje (`visibility: 'vague'`)
> en een vaag document (`docVisibility: 'blurred'`) werden alleen met opmaak
> verstopt: een donkere laag met `backdrop-filter: blur(3px)` over het portret,
> een `blur-sm` over de documentbeschrijving. Het origineel stond gewoon op
> `/api/thumb/<id>` en de beschrijving in de netwerktab — en de documentzoeker
> vond een document op een woord dat de speler niet mocht lezen. Nu beslist de
> server: `_waasVoor(req, id)` in `routes/api.js` kijkt of dit bestand bij een
> vaag kaartje of document van *deze party* hoort, `_waasBestand()` maakt met
> sharp een onomkeerbare waas (eerst naar 40px, dan blurren en weer opschalen —
> een CSS-blur is terug te draaien, dit niet) en cachet die als
> `thumbs/<id>.waas.webp`. Een pdf of geluidsfragment valt niet te vervagen en
> gaat er dus helemaal niet uit (403). `filterDocForPlayer` haalt `desc` eraf.
> De set bestanden per party wordt gecachet op de mtime van entities.json,
> archief.json en dm-state.json samen (`_waasStand()`), inclusief de geparste
> dm-state — anders parseert één kaartjespagina die 250 kB veertig keer.

> **Formulieren blijven schoon.** Uitleg hoort in de hulptekst (het boekje
> rechts in de tabbalk, sleutels `hulp_kijk_*` en `hulp_bewerk_*`), niet als
> grijze regel onder een veld.

> **Instellingen heeft drie tabjes: Campagne, Party's, Beheer.** Het was één
> kolom van acht secties waarin die drie dingen door elkaar liepen.
> `_INST_SUBTABS` is de enige lijst; `_instSubtabKies()` wisselt. Indeling:
> *Campagne* (titel/embleem/app-icoon, openingspagina, naslag, munten, level
> omhoog, campagnes en modules), *Party's* (party's + gedeelde beurs),
> *Beheer* (jouw DM-wachtwoord, Spotify, export).
> **Alle drie de panelen worden getekend; de inactieve staan op `hidden`.**
> Dat is geen luiheid maar noodzaak: `_instOpslaan()` leest de velden van het
> hele paneel in één keer en valt voor `embleem`, `appIcon` en `bronLink`
> terug op een lege string. Een paneel dat niet in de DOM staat, wist die drie
> dus bij de eerstvolgende opslagbeurt. Wisselen hertekent ook níét — half het
> paneel bewaart zichzelf pas als je een veld verlaat.
> **Valkuil bij het verplaatsen van blokken in een template:** een meerregelig
> `<!-- … -->` mag je niet halverwege doorknippen. Gebeurt dat toch, dan slikt
> de browser alles tot het volgende `-->` op en verdwijnt er een heel paneel
> uit beeld zonder dat de JS klaagt. Controle:
> `grep -c '<!--'` en `grep -c -- '-->'` horen gelijk te zijn.
> En: **geen backticks in commentaar binnen een template literal** — die sluit
> de literal. Dit is nu **vijf keer** gebeurd, steeds in een HTML-commentaar
> (`<!-- … `oefen_` … -->`), en `node --check` ziet het niet: als CommonJS-script
> parseert het bestand gewoon. `tests/frontend-imports.test.js` parseert elk
> **Tien keer** inmiddels (de laatste op 21 dec 2026, in het naslagvenster:
> een commentaar dat de naam van een functie tussen backticks zette). Steeds
> dezelfde vorm: een `<!-- … -->` in een
> template literal waarin je een klasse of variabele tussen backticks noemt.
> Sinds 6 okt 2026 wijst `tests/frontend-imports.test.js` het bestand én de
> regel aan (*Commentaar in template literals*) in plaats van alleen te melden
> dat het bestand niet parseert — die foutmelding ("Unexpected identifier
> 'herberg'") wijst namelijk nergens naartoe. Backticks bínnen een `${…}` zijn
> wél geldig: dat is een geneste literal, en zo staat er in render-campagne.js
> een stuk uitgecommentarieerde code dat prima werkt.
> `public/js/*.js` als ES-module en vángt het wél — draai die test dus vóór een
> deploy, niet alleen `node --check`.

> **Een party is één kaartje, geen uitgeklapte lijst.** Alles van een party
> stond verspreid over drie secties van Instellingen: naam en leden bij
> *Party's*, het wachtwoord bij *Beheer*, de beurs weer een sectie verder — en
> bij drie party's was dat een halve pagina waarin je moest zoeken welke regel
> bij welke tafel hoorde. Nu staat er **één regel per party**
> (`_partyRegelHtml`) en opent een klik het kaartje met alles erin
> (`_partyOpen` → `_partyKaartVul` → `_partyKaartHtml`).
> **Koppelen en losmaken is niet hetzelfde als aanwezigheid.** `data.groep` op
> het personagekaartje is blijvend; `groups[gid].afwezig` is wie er vanavond
> niet is. Die twee stonden onder elkaar zonder kop en lazen als één ding —
> vandaar nu *Personages* en *Waarvan actief* als aparte kopjes.
> De bevestiging bij losmaken haalt eerst
> `GET /groups/:gid/lid/:charId/stand` op: hoeveel voorwerpkaartjes er op zijn
> naam staan (en hoeveel stuks), plus wat er **bij de party** blijft staan
> (onthulde geheimen, zichtbare kaartjes). Dat laatste hangt aan de party en
> gaat dus nooit mee, ook niet bij een verhuizing.
> **De gedeelde beurs toont alle party's.** `GET /party-currency/alle`
> (DM-only) levert ze naast elkaar; `PATCH /party-currency` en
> `PUT /party-currency/toggle` nemen nu een `groep` mee — ze werkten altijd op
> de *actieve* groep, dus je verzette ongezien de beurs van een andere tafel.
> Bewust een eigen route en **geen** veld in `groupInfoList()`: die lijst gaat
> via `groups:updated` naar de hele campagne-room, en dan leest elke speler het
> saldo van elke party mee. Eén renderer voor beide plekken
> (`_beursRegelHtml`), want twee weergaven van hetzelfde saldo lopen uit elkaar.

> **Uitleg in Instellingen hoort in het boekje.** Elke sectie heeft een eigen
> hulptekst (`inst_campagne`, `inst_partys`, `inst_beurs`, `inst_beheer`,
> `inst_levelup`, plus het bestaande `hulp_muziek`); `_instSectie(key, kop,
> inhoud, acties)` zet de knop rechts in de sectiekop. Wat eerder als grijze
> `dm-hint` onder een veld stond is daarheen verhuisd — zelfde afspraak als bij
> de kaartjes-editor. Het verschil tussen **embleem** (het wapen ín de app:
> landingspagina en kop) en **app-icoon** (`meta.appIcon` → `GET
> /app-icon-<maat>.png`, wat het besturingssysteem op het beginscherm zet) stond
> nergens uitgelegd en staat nu in `inst_campagne`.
> **Wat er misging had negen klassen en nul regels.** Het foutenlogboek in
> Instellingen → Campagne (alleen de beheerder) verzamelt browserfouten,
> serverfouten en wat een DM zelf meldt — en stond als kale tekst op de pagina:
> `.dm-fout-kop` is een `div` en dus een blok, dus soort, teller, tijd en de
> wegknop stonden ónder elkaar, en zes meldingen liepen in elkaar over. Geen
> foutmelding, want een klasse die niet bestaat zwijgt. Gevonden met
> `scripts/css-nalopen.js` (zie *Veelgemaakte fouten*), opgemaakt op 25 nov 2026:
> een kaartje per fout met een streep in zijn eigen kleur (goud = een mens die
> iets meldde, roodbruin = de browser, staalblauw = de server), de teller als
> pil, de tijd en de knop rechts, en de stack in een uitklapper die mag schuiven.
> De wegknop is een **vinkje**, geen kruis: hij betekent *afgehandeld*, en er
> stonden al twee kruisjes per regel.
>
> **Wat erin stond was het nakijken waard.** Zes regels, waarvan vier echte
> fouten — waaronder de `beursToggle`-fout die een DM vier keer raakte en de
> race in de mediakiezer hieronder — en twee die helemaal geen fout van ons
> waren.
>
> **Ruis van het internet blijft er nu buiten.** `fouten.isRuis(err, ingelogd)`
> weigert naast een onleesbaar pad (`/%c0/`) ook een **kapot verzoeklichaam van
> iemand zonder sessie**: een bot die `POST /.env` doet met `0x%5B%5D=DTAB`
> erin, of een `Content-Encoding: br` die body-parser niet kent. Dat was 11 van
> de 20 tellingen. De grens is de sessie en niet de route — onze eigen client
> stuurt geldige JSON én is ingelogd, dus een kapot lichaam van een ingelogde
> blijft wél staan.
>
> **Valkuil, en hij kostte een uitrol:** `express.json()` staat bovenin
> `server.js` en dus **vóór** de sessie-middleware. Struikelt body-parser, dan
> bestaat `req.session` nog niet — de eerste versie las daaruit, zag altijd
> "niet ingelogd" en filterde dus élke kapotte JSON weg, ook die van ons.
> De unittoets op `isRuis` bleef groen: die toetst de **regel**, niet wie hem
> aanroept. Gevonden door het op productie te meten, en sindsdien bewaakt door
> `tests/fouten-bedrading.test.js`, dat een écht verzoek naar een échte server
> stuurt. Les: **toets een regel én zijn bedrading** — een helper die een vlag
> binnenkrijgt zegt niets over wat de aanroeper erin stopt.
>
> **De woorden bij Level omhoog:** *XP* en *Milestone* (niet "ervaringspunten"
> of "mijlpaal"), en de drie HP-manieren heten **Gemiddelde**, **Gooien in de
> app** en **Zelf gooien** — in Instellingen, in het formulier voor een nieuwe
> campagne én in `_LU_METHODE_LABEL` (app.js), dat de speler te zien krijgt.

> **Eén boekje per scherm, maar een stap mag een rol hebben.** Op veel schermen
> staan DM en speler naast elkaar: hetzelfde tabblad, andere knoppen. Eén tekst
> voor allebei wordt dan of een handleiding die een speler niet kan uitvoeren
> ("teken een kamer"), of een tekst die de DM de helft niet vertelt. Daarom kan
> een stap `rol: 'dm'` of `rol: 'speler'` krijgen; laat je het weg, dan leest
> iedereen hem — en dat is verreweg het meeste. Géén tweede sleutel aanmaken
> voor dezelfde knop: dan heb je twee plekken om te bewerken, twee plekken in de
> export, en gaan ze uit elkaar lopen.
> `_resolveHelp` filtert op de rol van wie kijkt; blijft er niets over, dan
> verdwijnt ook de knop (`_helpBtn` geeft dan een lege string). De DM bewerkt
> altijd het **hele** boekje, ook de stappen die alleen zijn spelers lezen —
> anders gooit de eerste keer opslaan die tekst weg. In `docs/helpteksten.md`
> staat de rol achter de kop als `{alleen jij}` of `{alleen spelers}`, en dat
> leest ook weer terug.
>
> **De helpteksten zijn als markdown te lezen en te schrijven.**
> `node scripts/helpteksten.js <campagne>` zet ze naast elkaar in
> `docs/helpteksten.md`; `--lees <pad.md>` toont wat er zou veranderen en
> `--lees … --schrijf` voert het door (kopie ernaast als
> `dm-state.voor-help.<datum>.json`). Uitleg leeft op twee plekken —
> `HELP_CONFIG` in `app.js` is de standaard die elke campagne meekrijgt,
> `dmState.helpContent[sleutel]` is wat déze campagne er zelf van maakte — en om
> één toon te kunnen schrijven moet je ze naast elkaar kunnen lezen. Bij
> `--schrijf` wordt alleen het **afwijkende** vastgelegd; een tekst die weer
> gelijk is aan de code verdwijnt juist uit `dm-state.json`, zodat de campagne
> latere verbeteringen vanzelf meekrijgt.
> Het document is ingedeeld om in te **lezen en te redigeren**, niet om in op te
> zoeken: vijf hoofdstukken (spelerskant, gedeelde schermen, meesterpaneel,
> kaartjes, instellingen), een inhoudsopgave met per boekje het aantal stappen en
> woorden, en bovenaan *Waar je aan zou beginnen* — afgeleide signalen, geen
> oordeel: boekjes van één stap, stappen van meer dan 90 woorden, en sleutels
> zonder knop. In welk hoofdstuk iets belandt volgt uit de sleutel, uit een
> rolverdeling (dan is het per definitie gedeeld) en uit het bestand waar de knop
> staat; `DM_SCHERMEN` vangt de schermen die alleen de DM opent zonder dat hun
> sleutel met `dm_` begint.
> **Elke `#`- of `##`-kop die geen sleutel is, sluit het lopende boekje af.**
> Zonder die regel belandt een hoofdstukkop als tekstregel onder de laatste stap
> van het boekje erboven — dezelfde val als de `---` hieronder, en je merkt het
> pas als `--lees` meldt dat er honderd teksten gewijzigd zijn. Controleer na elke
> wijziging aan het formaat dat `--lees` "aan te passen: 0" zegt.
> Het blok wordt **uitgevoerd, niet met een regex gelezen**: het zijn
> template literals met `${window._campagneNaam()}` erin, dus het script knipt
> `HELP_CONFIG` eruit (`blokEinde()` telt accolades en slaat commentaar, strings
> en `${…}` over) en draait het in een `vm`-sandbox met die helpers gestubd.
> Twee valkuilen zitten in het heen-en-terug: de `---` die twee sleutels
> scheidt staat ná de laatste `###`-stap en hoort dus niet bij die tekst, en
> niet elke sleutel staat letterlijk in zijn aanroep (de kaartjes-tabs doen
> `window._helpBtn?.(type)`) — die staan in `DYNAMISCH`, anders meldt het script
> een tekst die wél in beeld komt als ongebruikt. Controle dat de twee vormen
> gelijk zijn: exporteren en meteen weer inlezen hoort *niets* te willen
> veranderen.

---

## De opstartwizard

> **Een verse campagne begroet zijn DM één keer.** `public/js/wizard.js` loopt
> zes stappen langs: naam en ondertitel → munten → de namen van je diensten →
> je eerste party met wachtwoord → je eerste personage → een samenvatting.
> Overslaan mag bij elke stap; wat je overslaat staat bij Instellingen, en de
> wizard zelf ook (*Opstartwizard doorlopen*).
>
> **Hij draait in de campagne zelf, als de DM van die campagne** — niet in het
> beheerpaneel. Daardoor gebruikt hij **alleen endpoints die er al waren** en
> voegt hij niets toe aan de server behalve `meta.wizardKlaar`. Dat is ook de
> reden dat **modules er niet in zitten**: `PUT /campaigns/:id/modules` staat op
> `requireBeheerder`, dus een nieuwe DM mag ze niet zetten. Die stap hoort bij
> wie de campagne aanmaakt; zie `docs/beheerder.md`.
>
> Hij opent vanzelf als: rol is DM, geen tafelscherm, `meta.wizardKlaar`
> ontbreekt, én er is nog geen enkel personage. Dat laatste is de echte zeef —
> een bestaande campagne mist de vlag ook (hij is nieuw) en hoort geen wizard te
> krijgen; die krijgt hem stilzwijgend afgevinkt.
>
> **Valkuil bij het uitbreiden:** een stap mag een `async voor()` hebben om iets
> op te halen vóór hij zich tekent (de party-stap heeft de groepen nodig).
> `_teken()` is daarom async, en elke aanroeper moet hem awaiten — vergeet je
> dat, dan slaat die stap stilzwijgend niets op. Precies dát ging mis bij het
> bouwen, en je ziet het alleen door de wizard écht te doorlopen en daarna in
> `dm-state.json` te kijken. Bewaakt door `tests/wizard.test.js`.
>
> **Het profielveld heet `klasse`, niet `class`** (`PATCH /player-profile/:id`).
> Met `class` slaat hij het level wél op en de klasse niet, zonder foutmelding.
>
> **Tien stappen, en twee die iets ophalen.** Naam → munten → dienstnamen →
> **onderdelen** → **gevecht** → **spreukbeelden** → party → personage →
> **blanco of oefenen** → samenvatting.
>
> **Modules: twee sloten, één draairichting.** `meta.modules` is van de
> beheerder (wat een campagne *mag* hebben), `meta.modulesUit` van de DM (wat hij
> ervan *gebruikt*). `modulesVoor()` trekt het tweede van het eerste af, dus een
> DM kan wél iets wegdoen en nooit iets erbij nemen. `GET /meta` stuurt voor de
> DM ook `modulesVrij` en `moduleCatalogus` mee — zonder dat eerste kan hij niet
> zien dát hij iets uitzette, en de catalogus zit in `GET /campaigns`, dat van de
> beheerder is.
>
> **Spreukbeelden meeleveren** (`GET|POST /bron/spreukbeelden`): kopieert
> `spell-img-*` uit `config.beheerCampagne` plus de focuspunten. Vult alleen aan,
> overschrijft nooit, en twee keer drukken levert nul op. Let op de
> **routevolgorde**: dit moet vóór `GET /bron/:naam` geregistreerd staan, anders
> vangt die parameterroute het pad af.
>
> **Oefenmateriaal** (`POST|DELETE /wizard/oefenen`): vijf kaartjes die samen één
> avond beschrijven, allemaal met id `oefen_`, meteen zichtbaar voor elke party.
> Weggooien kan bij Instellingen → Campagne.
>
> **Valkuil bij een nieuwe stap:** `beschikbaar()` wordt gevraagd om de
> stappenlijst te bouwen, dus vóórdat welke `voor()` dan ook gedraaid heeft. Data
> die `beschikbaar()` nodig heeft moet in `_open()` opgehaald worden — anders
> staat de stap op "niet beschikbaar" en komt hij nooit aan de beurt om zichzelf
> te laden. Dat ging mis bij de spreukbeeldenstap.

---

## Een personage scheppen

> **De maker van de speler** (`public/js/personage-maken.js`, opmaak onder `.ps-`
> onderaan `theme.css`) is op 2 nov 2026 herontworpen naar het prototype uit
> `docs/voorstel-personage-scheppen.md`: drempel → werkbank (blad links, één
> keuze rechts) → onthulling met lakzegel. **De server rekent, de maker toont**:
> elke regel staat in `lib/personage-concept.js` (`profielVan`, `nakijken`,
> `groeiSlots`, `backgroundDelen`, `featLijst`, `rolSet`), en wat een keuze
> zinloos maakt ruimt `_conceptOpruimen` in `routes/api.js` op.
> Valkuilen die bij het bouwen boven kwamen staan onderaan dat voorstel; de
> belangrijkste: backgrounds komen uit de **campagne** en staan in vier vormen
> in de data, **groei** volgt de sleutels van de Progressie-tijdlijn, **rollen**
> gebeurt op de server (herkansingen in `meta.personageMaken.rerolls`), en de
> overlay moet `#pm-overlay` heten — `body.landing-open` verbergt alles behalve
> die id.

---

## Bastion

> **Een thuisbasis per party, fase 1** (2 nov 2026). Module `bastion`
> (`startset: false`), sectie in het menu *Avontuur*. Facilities en de Bastion
> Turn met orders; events, defenders en goud zijn fase 2 en 3. Catalogus in
> `bronnen/bastion-facilities.json` (namen en getallen, eigen samenvatting —
> geen DMG-tekst), rekenregels in `lib/bastion.js`, routes onder `/bastion` in
> `routes/api.js`, opslag in `bastion.json` per groep, client
> `public/js/bastion.js`. **Voorrekenen, niet blokkeren**: level, slots en
> prerequisites geven een opmerking. De turn telt **lange rusten**
> (`g.rustTellers.long` − `turnStand`), zoals de woekeraar. Een speler stelt een
> order voor, de DM legt vast. Alles staat in `docs/voorstel-bastion.md`.
> **Valkuil:** `requireDM` zet `req.role` niet — alleen `attachRole` doet dat.

---

## Projectstructuur

```
server.js              Express + Socket.io entry point
config.js              PORT, sessionSecret, dmPassword (uit env)
lib/storage.js         Lees/schrijf JSON-bestanden, per-campagne via AsyncLocalStorage
routes/api.js          Alle REST-endpoints (~3000 regels)
routes/auth.js         Login (DM + speler), session
bronnen/               Meegeleverde brondata (spreuken, class features, backgrounds).
                       Stond in public/data/ — nu buiten public/, dus alleen via
                       GET /api/bron/:naam (achter een sessie, kaal buiten de
                       beheercampagne). Zie lib/bronnen.js.
public/
  index.html           SPA shell, Tailwind CDN, alle <script> imports
  css/theme.css        ~17k regels custom CSS (geen Tailwind in CSS)
  js/
    app.js             ~8k regels: spelerstabblad, dice, tempel, diensten, state
    dm-panel.js        DM-configuratiepaneel
    render-campagne.js Entiteitskaartjes, detail-modals, zoeken
    render-progressie.js Skill trees / klasse-progressie
    render-archief.js  Logboek, sessieverslagen, aktes + regie-script
    render-kaart.js    Leaflet-kaart met pins
    render-dungeon.js  Dungeon-kaarten
    render-relatiemap.js Cytoscape relatienetwerk
    api.js             Client-side API wrapper (fetch)
    socket-client.js   Socket.io client
    dm-panel.js        DM-configuratiepaneel
  img/
    icons.svg          Lucide SVG-sprite (zie iconlijst hieronder)
data/
  campaigns/
    grisburgh/         Actieve campagne (entities.json, dm-state.json, …)
    prewett/           Tweede campagne
    sandbox/           Demo-omgeving (reset bij opstart)
```

### Data-bestanden per campagne

| Bestand | Inhoud |
|---|---|
| `entities.json` | personages, locaties, organisaties, voorwerpen, **documenten** |
| `dm-state.json` | groepen, zichtbaarheid, playerProfiles, playerItems, combat, tempel-config, … |
| `archief.json` | logEntries, sessieLog (documenten zijn kaartjes geworden) |
| `combat.json` | actief gevecht, combatants |
| `map.json` | kaartpins |
| `monsters.json` | monster-statblokken |
| `encounters.json` | vooraf gebouwde encounters |
| `sounds.json` | geluidsbibliotheek + emotes |
| `tables.json` | willekeurige tabellen |
| `meta.json` | campagnenaam, thema, valuta, spellSource |
| `relations.json` | relatienetwerk (edges, posities) |
| `dungeon-maps.json` | dungeon-kaarten |
| `player-notes.json` | per-speler notities |
| `loot.json` | loot-events: de bibliotheek van vondsten (naam, DC, items, goud, sjablonen) |
| `media.json` | mediabibliotheek: per fileId weergavenaam + auto-info (type, MIME, afmetingen, upload-datum). Gebruik wordt NIET opgeslagen maar live berekend via `lib/media-usage.js` |

> **De gebruiksscan leest de hele campagnemap.** Hij had een lijst van elf
> bestanden terwijl een campagne er zesentwintig heeft — en wat er niet in stond
> telde niet als gebruik, dus `_deleteFileIfUnused()` mocht het weggooien. Een
> plaat die alléén aan een bastion-facility hing (`f.beeldId` in `bastion.json`)
> was zo'n geval. Sinds 25 nov 2026 scant hij elk `*.json` in de map, met twee
> uitzonderingen: `media.json` zelf (daar staat een id per definitie in, dat is
> geen gebruik) en de kopieën (`*.bak.*`, `*.voor-*`, `*.backup.*` — bevroren
> verleden). Gemeten: 1.798 bestanden, 1.581 met gebruik, in 892 ms.
> Bewaakt door twee toetsen in `tests/media.test.js`.
>
> **Twee bestanden hangen aan hun naam, niet aan een veld**, en die moet de scan
> apart kennen: de portretvideo `{entityId}_video` (auth.js leidt hem af uit het
> bestaan van het bestand) en de **plaat van een spreuk**, `spell-img-<index>`.
> Die tweede ontbrak: op 25 nov 2026 meldde de scan in Grisburgh **390**
> ongebruikte bestanden, waarvan **165 spreukplaten** — de hele spreukkunst van
> de campagne. Na de reparatie zijn het er 225 (42 MB), en dat is een normale
> staart: 188 uploads die nooit ergens aan gehangen zijn en 22 losgekoppelde
> geluiden. Komt er een derde soort bij die op zijn naam gevonden wordt, dan
> hoort hij in dezelfde lus onderaan `scanUsage()`.

> **Twee lijsten met standaardwaarden, en ze waren het niet eens** (26 nov
> 2026). In `lib/storage.js` **schrijft** `createCampaign` de bestanden van een
> nieuwe campagne en is `DEFAULTS` wat `readJSON` **teruggeeft** als een bestand
> er niet is of leeg is. Twee lijsten van hetzelfde lopen uit elkaar, en dat
> was hier ook gebeurd:
> - `DEFAULTS['meta.json'].appTitle` stond op `'Grisburgh'`. Een campagne
>   zonder `meta.json` heette daarmee Grisburgh — op de landingspagina, in de
>   paginatitel én in het PWA-manifest. `createCampaign` deed het wél goed
>   (`appTitle: id`). Nu haalt één helper (`naamUitId`) de naam uit het id, aan
>   allebei de kanten.
> - **`readJSON` gaf het object uit `DEFAULTS` zélf terug**, niet een kopie.
>   Wie daar iets in schreef — en dat doet de helft van de routes, die
>   `data.x = …` doen — veranderde de standaard voor elke campagne die daarna
>   las. Eén spread in `_terugval()` lost dat op.
> - Die spread is ook nodig voor de **getter**: `huidigeCampagne()` leest het
>   pad uit de AsyncLocalStorage, en buiten `runInCampaign` valt dat terug op de
>   standaardcampagne. Een lui uitgelezen getter gaf dus de verkeerde naam —
>   gevonden doordat de eigen toets erop omviel. **Lees een getter uit zolang je
>   nog in de goede context zit.**
> Bewaakt door `tests/verse-campagne.test.js`, dat ook de vórm van elk
> aangemaakt bestand toetst: `monsters.json` was ooit een platte lijst `[]`
> terwijl elke lezer `.monsters || []` doet.

---

## Icon-systeem

```javascript
// Helper beschikbaar als window.icon() overal in de frontend
icon('sword')                         // → <svg><use href="/img/icons.svg?v=13#icon-sword"/></svg>
icon('heart', { cls: 'icon-lg' })     // met extra CSS-klasse
icon('shield', { title: 'Verdediging' }) // met tooltip
```

**Beschikbare iconen** (icons.svg, v=13):
`beer` `book-open` `building` `camera` `castle` `check` `check-circle`
`chevron-left` `chevron-right` `church` `clipboard-list` `coins` `crossed-swords`
`dice` `download` `eye` `eye-off` `flask-conical` `folder-open` `globe`
`heart` `hexagon` `house` `image` `landmark` `link` `lock` `lock-open`
`mail` `map` `map-pin` `maximize-2` `message-circle` `minus` `monitor`
`moon` `mountain` `mouse-pointer-2` `open-book` `package` `paw-print`
`pencil` `pin` `play` `plus` `potion` `refresh-cw` `save` `scroll-text`
`search` `settings` `shield` `skull` `sparkles` `square` `star` `stiletto`
`sword` `swords` `target` `trash` `tree-pine` `user` `users` `volume-2`
`x` `zap`

**Toegevoegd voor conditie-weergave** (Lucide, ISC): `angry` `arrow-down` `ban`
`battery-low` `bed` `brick-wall` `circle-dashed` `droplet` `ear-off` `flame` `ghost`
`fast-forward` `grab` `hand` `hourglass` `music` `pause` `rabbit` `shield-half` `shield-plus` `sparkle` `venetian-mask`
`waves` `wind`

**Toegevoegd voor locatietypes** (Lucide, ISC): `anchor` `door-open` `fish`
`graduation-cap` `hammer` `pickaxe` `store` `tent` `trees` `warehouse` `wheat`
**Toegevoegd voor de navigatie** (Lucide, ISC): `compass`
**Toegevoegd voor de klasse-iconen** (Lucide, ISC): `hand-fist` `bow-arrow`
**Toegevoegd voor de conditie-iconen** (Lucide, ISC, 15 sep 2026): `shell` (stunned — een
spiraal), `weight` (restrained), `biohazard` (poisoned), `chess-knight` (mounted), `brain`
(concentration), `arrow-down-to-line` (prone)
**Toegevoegd om een verkeerd signaal weg te halen** (Lucide, ISC): `sprout` (moeras — er
stond een vis), `tree-palm` (eiland — er stond een dennenboom), `anvil` (werkplaats — die
deelde de hamer met niets), `heart-pulse` (ziekenhuis), `feather` (aantekeningen: een
ganzenveer in plaats van een grafietpotlood), `crown` (factie-titel en de leiding van een
factie — `star` betekent in de app al *favoriet*), `award` (factie-boon), `backpack`
(spelerstab Boedel — dat deelde `package` met het archieftabblad Voorwerpen), `vault`
(de Loot-tab), `dices`, `quote` (het voorleesblok in een akte)

**Toegevoegd voor de zes species uit Spelljammer en Lorwyn** (Lucide, ISC, 20 okt 2026,
sprite v=22): `orbit` `cog` `squirrel` `bug` `puzzle` `droplets`

**Toegevoegd voor de personagemaker** (Lucide, ISC, 2 nov 2026, sprite v=28): `mic`
(opnemen), `film` (portretfilmpje), `circle-stop` (opname stoppen)

**Toegevoegd voor de omgevingseffecten** (Lucide, ISC, 2 nov 2026, sprite v=27):
`shield-check` (Resistance) `cloud-lightning` (storm)

**Toegevoegd voor de tegels** (Lucide, ISC, 4 nov 2026, sprite v=28): `minimize-2`
**Toegevoegd voor de spreuktegels** (Lucide, ISC, 5 nov 2026, sprite v=29): `chevrons-up` (At Higher Levels)
**Toegevoegd voor de gevangenen** (Lucide, ISC, 6 nov 2026, sprite v=30): `columns-4` (tralies)
**Toegevoegd voor de stemronde** (Lucide, ISC, 6 nov 2026, sprite v=31): `vote` `trophy`
**Toegevoegd voor de stijlen** (Lucide, ISC, 30 dec 2026, sprite v=38): Noir `keyboard` `file-text` `building-2`
`briefcase` `martini` `banknote` `fingerprint`, Sci-fi `square-terminal` `file-code` `satellite` `hard-drive`
`cup-soda` `credit-card` `radar` `podcast`
**Toegevoegd voor Damage** (Lucide, ISC, 21 dec 2026, sprite v=36): `bomb` — de dobbelsteen was
logisch toen dat teken nog *Roll* heette, maar zegt sinds de splitsing in vier alleen nog "er wordt
gegooid" en niet wát. Bewust géén tweede zwaard (`crossed-swords` is Opportunity Attack) en géén
derde hart (`heart` is Healing, `heart-pulse` het maximum): damage en healing staan op elf kaartjes
samen, en twee bijna gelijke harten is precies de `dice`/`dices`-fout. `heart-crack` is dezelfde
ronde opgehaald en om die reden weer verwijderd.
**Toegevoegd voor Body** (Lucide, ISC, 21 dec 2026, sprite v=35): `person-standing` — het bed
dat Body droeg was het teken van vóór de splitsing met *Sleep*, en beloofde daarna iets wat het
niet meer was.
**Toegevoegd voor Give Disadvantage** (Lucide, ISC, 21 dec 2026, sprite v=35):
`chevrons-down` — het exacte spiegelbeeld van de `chevrons-up` van *Advantage*: één betekenis,
twee richtingen.
**Toegevoegd voor de Size-tag** (Lucide, ISC, 21 dec 2026, sprite v=34):
`proportions` (één vlak met een deellijn: een grote maat en een kleine; niet `maximize`, dat ligt
te dicht bij de vergrootknop van een tegel). `ruler` is dezelfde ronde opgehaald en weer verwijderd
— vijf diagonale paden lezen niet op 16 px, en hij zegt eerder *afstand* dan *size category*.
**Toegevoegd voor de laatste twee feature-tags** (Lucide, ISC, 20 dec 2026, sprite v=33):
`waypoints` (Teleport — punt naar punt; `orbit` is al een species) `fence` (Cover — wat Half
Cover in de praktijk ís; `columns-4` zijn tralies en `shield-half` is de Dodge-action)

**Toegevoegd voor de species-iconen** (Lucide, ISC, 18 okt 2026, sprite v=20): `clover`
`axe` `footprints` `scan-face` `gem` `hard-hat` `sunset` `leaf` `flower` `flower-2`
`wand-sparkles` `wand` `flame-kindling` `tornado` `crosshair` `atom` `infinity` `rat`
`rabbit` `flag` `brain-circuit` `megaphone` `users-round` `egg` `cat` `bone` `shapes`
`ear` `dog` `beef` `bird` `bandage` `snowflake` `wine` `fish-symbol` `cloud-moon`
`moon-star` `dna` `turtle` `waves-vertical` `glasses` `bot` `worm`

> **Midjourney-prompts voor wat nog geen plaat heeft.**
> `node scripts/midjourney-prompts.js <campagne>` schrijft `docs/midjourney-prompts.md`:
> per class, subclass, species, background, feat, Epic Boon en spreuk zonder afbeelding
> één prompt in een codeblok, allemaal met dezelfde stijlstaart (`STIJL`, staand 2:3,
> perkamentpalet, geen tekst in beeld) zodat de platen één reeks vormen. Wat "heeft een
> plaat" betekent: `files/spell-img-<index>.*` bij een spreuk, `img` op de regel bij een
> feat of boon, `meta.heldenboek.{klassen,subclassen,species,backgrounds}` bij een kaart;
> verborgen classes en subclasses slaat hij over. `--alles` werkt zonder campagnedata (alles
> uit `bronnen/`, ongefilterd). Onderwerpen staan met de hand in
> `scripts/midjourney/onderwerpen.js`; een spreuk krijgt het zijne uit zijn eigen tekst — de
> zin met de meeste beeldwoorden en zonder regeltaal (`_score`), met "you" omgezet naar een
> beschrijving ("a spellcaster hurling…") plus een beeldtaal per school en een kleur per
> schadesoort. Op de server tegen de live data:
> `GRISBURGH_DATA_DIR=/var/www/grisburgh/data node scripts/midjourney-prompts.js grisburgh`.

> **Iconen bijzetten gaat met een script.** `node scripts/sprite-aanvullen.js <naam…>
> --schrijf` haalt ze bij lucide-static en zet ze in dezelfde vorm als de rest; wat er al
> in staat wordt overgeslagen, dus twee keer draaien kan geen kwaad. Met de hand paden
> plakken werkt voor drie iconen en niet voor drieënveertig. **Vergeet de versie niet:**
> `icons.svg?v=N` staat in `app.js`, `index.html`, `render-dungeon.js`,
> `render-relatiemap.js` én `combat-canvas.js` — één bestand, één versie.

> **Een nagelopen campagne mag de voorraadlijst bijwerken.**
> `scripts/srd-2024/voorraad-uit-campagne.js <progression.json> <class…> --schrijf` neemt de
> **namen en levels** over uit een campagne waar een class helemaal is nagelopen. Alleen
> namen en levels: de beschrijvingen blijven waar ze zijn, want dat is tekst uit een boek —
> precies waarom deze lijst bestaat. Wat de app zelf mét tekst meebrengt (Life Domain,
> College of Lore) wordt overgeslagen, anders dubbelt het met de seed.
> Gedraaid op 19-20 okt 2026 voor **alle veertien classes** uit Grisburgh, één voor één
> nagelopen door de DM: zeventien lijsten bijgewerkt en drie nieuwe (Path of the Giant, College of
> Spirits, College of the Moon). **Het vervangt, het vult niet aan** — dat is het punt (zo
> verdween Divine Strike), maar het betekent ook dat een naam die de campagne níét heeft
> uit de lijst valt; bij Blood Hunter gold dat voor *Blood Hunter Order*.

> **De nieuwste druk wint — ook voor de boeken van 2025/26.**
> `scripts/srd-2024/subclasses-2024.js` haalde zijn levels van dnd2024.wikidot.com, en die
> wiki stopt bij de Player's Handbook: Arcana Unleashed, Heroes of Faerûn, Forge of the
> Artificer en The Horrors Within staan er niet in. `scripts/srd-2024/subclasses-nieuwste.js`
> doet dat deel via de 5etools-spiegel, en hoeft niets te raden: elke oude subclass draagt
> daar een **`reprintedAs`** die naar de nieuwe wijst (`"Conjurer|Wizard|XPHB|AU"`), en het
> script volgt die keten tot het eind — PHB → XPHB → AU is één keten. De levels staan er als
> eigen veld, dus er hoeft niets uit een kop gevist te worden.
> Twee dingen die het script met opzet doet: de regel die net zo heet als de subclass zelf
> is de **inleiding** van de spiegel en geen feature (onze seed heeft hem ook nergens), en
> **de oude naam blijft in `features-elders.json` staan** — de lijst "bestaat elders" wijst
> alleen nog naar de nieuwste, maar een campagne die *School of Conjuration* al had
> overgenomen houdt zo zijn featurenamen in plaats van terug te vallen op "geen tekst".
> Die alias vervalt zodra niemand hem meer draagt: *Purple Dragon Knight (Banneret)* is er
> op 19 okt 2026 uit gehaald nadat de houder in Grisburgh **Banneret** ging heten, want
> dan beschrijft hij een naam die nergens meer bestaat — en zijn vier features (Rallying
> Cry, Royal Envoy, Inspiring Surge, Bulwark) zijn die van de druk van 2014.
> Zes hernoemd op 18 okt 2026: Conjurer, Enchanter, Necromancer, Transmuter (AU),
> Bladesinger en Banneret (HoF).
> **Hetzelfde geldt een laag hoger, voor de classes in die lijst.** De Artificer stond er
> met zijn features uit Tasha's terwijl Eberron: Forge of the Artificer hem opnieuw heeft
> uitgegeven. In een campagne die al op die nieuwe druk draait kwamen de vijf oude namen er
> sinds de per-naam-aanvulling als losse wegwijzers bíj te staan — zichtbaar als kaartjes
> zonder tekst tussen features die er wél een hebben. De generieke rijen (Ability Score
> Improvement, Epic Boon, de plaatshouder "Subclass feature") blijven uit de lijst: die
> deelt de tijdlijn al uit.
> **Een algehele verversing van de subclasses doen we bewust níét.** Nagemeten: 53 van de
> 117 zouden "verschillen", maar dat zijn bijna allemaal twee dingen die we expres anders
> doen — de spiegel zet de keuze-opties als losse features in de lijst (Totem Warrior krijgt
> Bear, Eagle, Elk, Tiger en Wolf drie keer) en zet 2014-features terug op hun oude level,
> terwijl hier de regel geldt dat wat vóór level 3 kwam op 3 staat. Overnemen zou die twee
> afspraken stilzwijgend terugdraaien.

> **Een tabel in een vaardigheidstekst is platgeslagen binnengekomen.** Elf teksten in
> `bronnen/srd-features.json` dragen er een (de domeinspreuken, Draconic/Fiend Spells, het
> omrekenen van spell slots), en ze stonden er als een alinea met pijpjes: geen streepjesrij,
> geen pijp aan de rand, de titel vastgeplakt aan de eerste kolomkop ("Draconic Spells
> Sorcerer Level | Spells"), en soms twee rijen op één regel ("5 | Fear, Fly 7 | Arcane
> Eye"). `_tabellenUit()` in `render-vaardigheden.js` herkent ze aan wat er wél staat —
> opeenvolgende regels met een pijp — en zet een merkteken `@@tafelN@@` in de tekst, want
> `mdToHtml()` kent deze vorm niet en zou hem opeten.
> **Het uit elkaar halen van een doorgelopen regel gaat op het kolomaantal van de kop**,
> niet op een regex: een kale "getal met een pijp"-regel knipt `1 | 2 | 2` middendoor.
> De titel komt uit de tekst erboven, maar **telt pas als hij ergens op slaat** — hij moet
> het begin van de kolomkop zijn of de losse regel er direct boven. Font of Magic noemt
> namelijk "the Sorcerer Features table", en die staat daar helemaal niet.
> De tabel leent `.akte-tabel`: dat is de enige tabelstijl die de app heeft.
> **Spreuknamen in zo'n tabel zijn knoppen naar het spreukenboek.** Hergebruikt de twee
> stappen van het statblok: de weergave markeert welke stukken een spreukenlijst zijn
> (`.sb-spellijst`) en `window.spreuken.linkInDom()` maakt daarbinnen van elke naam die de
> bibliotheek kent een knop — die laadt lui, vandaar twee stappen. Welke kolom dat is zegt
> de **kolomkop** (`_SPREUKKOLOM`: "Spells", "Prepared Spells", "Spreuken"), niet de inhoud:
> buiten een spreukenlijst is *Shield* een schild en *Light* gewoon licht, en dat oordeel
> staat al zo in `render-statblock.js`. Ook wat een feat geeft (`geeftSpreuk`) is zo'n
> lijst. Het venster van een houder krijgt dezelfde behandeling, en zijn uitleg loopt sinds
> dezelfde ronde door `window._vaardigTekstHtml` — één renderer voor een vaardigheidstekst.

> **De eenwoordsnamen koppel je met de hand — of met een script dat zich inhoudt.**
> `scripts/spreuken-koppelen.js <campagne> --schrijf` zet `[[Naam]]` om een eenwoordsspreuk
> die in de tekst écht als spreuk genoemd wordt, en laat de rest met rust. Vier regels
> houden het eerlijk, en ze zijn alle vier uit een misser geboren: **de langste naam wint**
> ("Commune" zit in *Commune with Nature*, "Heal" in *Power Word Heal*), er moet een
> **patroon** staan en niet alleen een spreukwoord in de buurt ("you have Resistance to
> that damage type, and when you cast a spell…" haalde het anders), een naam met een
> **hoofdletterwoord ernaast** is deel van een langere eigennaam (*Sending Stones*, *Rite
> of the Dawn*), en een **kleine letter** vraagt om het woord *spell* of *cantrip* vlak
> erna — anders glipt "others heal you as well" erdoor.
> **Epic Boons gaan in dezelfde ronde mee** en zijn eenvoudig: ze heten allemaal "Boon of
> …". Anders dan een spreuk linkt de weergave ze nergens vanzelf, dus daar is `[[ ]]` de
> enige manier. **Gewone feats bewust niet**: 130 treffers, waarvan "Ability Score
> Improvement" 56× (de naam van de feature zelf), "Protection" 26× en "Defense" 12× — dat
> zijn fighting styles en gewone woorden.
> En acht spreuknamen zijn ook een **school**: "when you cast a Divination spell" gaat over
> de school, niet over de spreuk.
> Gedraaid 19 okt 2026 (22 koppelingen in 17 features) en 20 okt (16 meer, waarvan 13
> boons). Het schrijft een kopie ernaast, met het tijdstip erin — twee rondes op één dag
> zouden elkaars kopie overschrijven, en juist de eerste is degene waar je naar terug wil.

> **In lopende tekst alleen namen van twee woorden of meer.**
> `window.spreuken.linkInProza(el)` maakt ook buiten een tabel knoppen van spreuknamen,
> maar met die ene harde regel. Nagemeten op de Druid-features: van de 32 spreuknamen die
> daar in proza voorkomen zijn er **12 helemaal geen spreuk** — "you have Resistance to a
> damage type", "you teleport up to 30 feet", "sheds Bright Light", "a primal being of
> creation". Stuk voor stuk één gewoon Engels woord. Elke naam van twee woorden die er
> stond (Find Familiar, Chill Touch, Teleportation Circle, Speak with Animals) was wél de
> spreuk. Wat we daarmee laten liggen is een handvol eenwoordsnamen (Druidcraft,
> Thunderwave); die blijven tekst, en `[[Druidcraft]]` werkt al.

> **Zelf een tabel invoegen** gaat met een knop in de opmaakbalk:
> `fmtToolbar(id, { tabel: true })` zet hem erbij en `window._fmtTabel(id)` (app.js)
> plaatst een gewone markdown-tabel met de titelregel geselecteerd. Die knop staat
> **alleen** in de vaardigheden-editors — een knop die een tabel belooft in een veld dat
> hem als losse regels toont, is erger dan geen knop. De parser leest daarom twee vormen:
> de platgeslagen SRD-regel én echte markdown (pijpen aan de rand, streepjesregel eronder).
> De kop komt uit de regel direct erboven als die kort is en niet op een leesteken eindigt
> — een titel wel, een aanloopzin niet. Het **oogje** rendert via `window._vaardigTekstHtml`
> hetzelfde als het kaartje; anders zie je daar nog pijpen staan en vertrouw je die knop
> niet meer. Uitleg staat in `hulp_heldenboek_editor`, niet onder het veld.
> **Bewaren als tafel kan alleen bij een worptabel** (de eerste kolomkop noemt een steen),
> precies zoals bij een `|`-tabel in een akte — een spreukenlijst per level hoort niet als
> "rol maar" in de tafelbibliotheek. Het is een **kopie**: de tekst van de feature blijft
> staan. Bewaakt door `tests/vaardigheden-tabellen.test.js`, die het blok uit de module
> knipt en in een `vm` draait (zelfde truc als `scripts/helpteksten.js` met HELP_CONFIG) —
> de toets hoort op de échte code en de échte bronteksten te staan.

> **Het detailvenster van het Heldenboek is gelijkgetrokken met een kaartje uit het
> archief.** Vier verschillen zaten erin: het sneed zijn plaat bij tot een strook van
> 220px waar een kaartje hem *passend* toont met een onscherpe vergroting erachter
> (`.detail-hero`), een klik deed niets waar een kaartje de lightbox opent, het hele
> beeldblok zat achter `isDM()` zodat een speler niets zag, en het miste de
> terugvalketen (`_beeldKeten`) die het kaartje wél heeft — Rage draagt een id van een
> bestand dat niet meer bestaat, en toonde daardoor in het venster niets terwijl het
> kaartje ernaast de Barbarian-plaat liet zien. Ook het bladeren met de pijltjes
> (`window._bladerBron`) ontbrak; dat werkt nu zoals bij het bestiarium, over de lijst
> **zoals hij nu gefilterd is**.

> **Een tabel mag ook met tabs.** Zo plakt een tabel uit een boek-website
> ("Cleric Level\tSpells"), en zo kwamen de oudere spreukenlijsten de campagne in: de
> Peace Domain-spreuken lagen er als losse regels bij terwijl de nieuwere domeinen een
> echte tabel hadden. `_scheider()` kiest per blok de pijp of de tab, en een rij hoort
> alleen bij de tabel erboven als hij hetzelfde teken gebruikt.

> **Een houder hernoemen neemt zijn verwijzingen mee.**
> `POST /progression/houder/hernoemen` — een naam is hier geen sleutel maar wél een
> verwijzing: spelers dragen hem op hun blad (`playerProfiles.klasse`, `.subclass`,
> `.origin`, `.background`, …), een personagekaartje draagt hem in `data.klasse`/`data.ras`,
> en de afbeelding hangt eraan in `meta.heldenboek`. Welke velden dat zijn staat in
> `_HOUDER_VELDEN`, op één plek — dezelfde die de verwijderroute afzoekt om te melden
> "in gebruik bij", zodat die twee niet uit de pas lopen. De houder blijft **op zijn plek
> in de lijst**: een sleutel weghalen en opnieuw toevoegen zet hem onderaan, en die
> volgorde is redactioneel. Het venster toont nu een veld *Naam*; verandert die, dan
> hernoemt de client eerst en schrijft de rest daarna onder de nieuwe naam weg.

> **Wat spelers in het Heldenboek zien, is een instelling.** `meta.heldenboek.verborgen`
> = `{ classes: [], subclasses: [] }` — we bewaren wat er **uit** staat, zodat nieuw
> materiaal vanzelf zichtbaar is (dezelfde afspraak als bij de bereikbaarheid van een
> dienst). Campagnebreed en niet per party: het Heldenboek is een naslagwerk, geen
> onthulling. `GET /progression` knipt het eruit voor wie geen DM is, en `GET /meta`
> stuurt de lijst met námen alleen naar de DM — anders verklapt hij precies wat er bestaat.
> **De route weigert te verbergen wat iemand speelt** (409 met de namen): zijn tijdlijn
> haalt zijn features daar vandaan en zou leeg worden, en dat is geen waarschuwing waard
> maar een weigering. Wie draagt wat, komt uit `_HOUDER_VELDEN` — dezelfde lijst die het
> verwijderen en het hernoemen gebruiken. Instellen: Instellingen → Campagne; uitleg in
> `inst_heldenboek`.

> **`[[Naam]]` kent ook het Heldenboek.** Een feat, een Epic Boon, een class feature: die
> zijn geen kaartje uit het archief en stonden dus niet in de naam-index, terwijl
> `[[Magic Initiate]]` er wél heen hoort. `window.vaardigheden.namen()` en `.openOpNaam()`
> zijn de twee haken naar buiten; de lijst laadt lui, net als de spreukenbibliotheek.

> **`[[Naam]]` kent ook spreuken.** De naam-index achter de wikilinks bevat alleen
> kaartjes; een spreuk is er geen. `_resolveWikilink` valt daarom terug op de
> spreukenbibliotheek voordat hij "onbekend" zegt, en de suggestielijst bij `[[` biedt ze
> aan (kaartjes eerst — die zijn van deze wereld, een spreuk is naslag). Die bibliotheek
> laadt lui, dus de eerste keer dat je `[[` typt staan de spreuken er nog niet bij en één
> toetsaanslag later wel; een naam die intussen al gerenderd was wordt opgelost zodra de
> lijst binnen is, via dezelfde `wikilink-wacht`-haak die de kaartjes-index gebruikt.

> **Rechtsonder op een kaartje staat waar het vandaan komt.** Het veld *Uit welk boek?*
> draagt de volle titel en die past daar niet; `_boekKort()` maakt er de code van die
> 5e.tools ook gebruikt (`bronnen/boeken.json`), met twee aanpassingen: de X die een
> herdruk markeert wordt een jaartal (XPHB → **PHB'24**, PHB → **PHB'14**), en wat in geen
> enkel boek staat krijgt zijn merk (`MCDM`, `DDB`, `UA`). Vergelijken gaat zonder
> leestekens — in de campagne staat "Bigby Presents - Glory of the Giants" en in de lijst
> "Bigby Presents: Glory of the Giants". Een onbekende titel valt terug op zijn eerste
> woord; leest dat raar, dan hoort dat boek in de lijst.
> Een feature zonder eigen bron erft die van zijn houder (`_boekVan`), dezelfde keten als
> bij de afbeelding — de meegeleverde features dragen er zelf geen.

> **De sleutel van een kaartje noemt ook de subclass.** `soort|bron|sub|level|naam` —
> zonder dat stuk droegen de Bonus Proficiency van het Death Domain en die van het Nature
> Domain allebei `subclass|Cleric|3|Bonus Proficiency`, en de ontdubbeling in
> `_vaardigLijst` gooide de tweede weg. Dat las als "die feature laadt niet", terwijl hij
> gewoon in de campagne stond. Raakte elke gelijknamige feature van twee subclasses van
> dezelfde class: Extra Attack en Bonus Proficiencies bij de Bard-colleges, Domain Spells
> bij elk domein.

> **Creature Type, Size en Speed horen bij een species.** `bronnen/species-basis.json`
> (gemaakt met `scripts/srd-2024/species-basis.js` uit de 5etools-spiegel, nieuwste druk
> wint) is de bron; `species.<naam>.basis` in de campagne gaat eroverheen. Exact dezelfde
> afspraak als bij `klasse-basis.json`: een leeg veld betekent "neem wat de app weet", en
> zo profiteer je van latere verbeteringen zolang je niets eigens zette. Het veld toont de
> bronwaarde als grijze hint, zodat je ziet wát je overneemt. 55 van de 59 species hebben
> maat en snelheid; het creature type staat alleen in de nieuwere drukken (28), en raden
> doen we niet — een Warforged is een Construct en een Satyr een Fey.
> Op het kaartje staan ze **altijd**, ook naast een omschrijving: anders dan "Traits 3 · op
> level 1" zijn dit geen getallen óver de lijst eronder maar inhoud.

> **Elk species heeft een eigen icoon.** `SPECIES_ICOON` in `render-vaardigheden.js` dekt
> alle achtenvijftig; eerder stonden er dertien en viel de rest terug op `user`, waardoor
> de tegelrij vijfenveertig identieke poppetjes toonde. Het icoon is daar het enige
> onderscheid: de kleur zegt overal "species" en de naam staat klein eronder. Gekozen op
> wat het volk ís, en bewust niet uit de set die in deze app al iets anders betekent —
> `sword` is *class*, `star` is *favoriet*, `link` is *koppeling*, `potion` is een
> itemtype. Bewaakt door `tests/frontend-imports.test.js` (*geeft elk species een eigen
> icoon*): compleet, uniek, en elk icoon bestaat in de sprite.

> **Eén icoon per soort plek.** `LOC_TYPE_ICOON` in `render-campagne.js` koppelt
> elk `data.locType` aan een sprite-naam; lezen doe je met
> `window._locIcoon(type)` (of `_locIcoonNaam`). De kaartpins toonden allemaal
> hetzelfde kasteeltje terwijl het type al op het kaartje stond — een haven, een
> woud en een gevangenis zien er nu uit als wat ze zijn. Onbekend of leeg type
> geeft `map-pin`, niet `castle`: een speld liegt niet. Een eigen `data.icon` op
> het kaartje wint nog, en een **vaag** kaartje toont een `?` — het type is ook
> informatie.

> **Zeven conditie-iconen vervangen (15 sep 2026).** Drie ervan botsten met een
> betekenis die de app elders al aan datzelfde icoon geeft, en dat is erger dan
> een matig icoon: `star` betekent hier **favoriet** (12 plekken), `link` een
> **koppeling** (9) en `refresh-cw` **opnieuw** (13). De andere vier gaven een
> verkeerd signaal. Wat het werd: stunned `star` → **shell** (een spiraal —
> `tornado` en `galaxy` waren kandidaat, maar op 16 px valt tornado uiteen in
> drie streepjes), restrained `link` → **weight** (`lasso` werd op tokenformaat
> een vlekje; `anchor` was al de haven), tides-of-chaos `refresh-cw` → **dices**
> (het is letterlijk een d20-mechaniek), poisoned `potion` → **biohazard** (een
> drankje is een vóórwerp, en `potion` is het icoon van itemtype Potion),
> mounted `rabbit` → **chess-knight**, concentration `sparkles` → **brain** (dat
> stond naast `sparkle` voor blessed — twee bijna gelijke tekeningen), en prone
> `arrow-down` → **arrow-down-to-line**.
> Beoordeeld op **twee maten**: een icoon dat op 34 px werkt kan op 16 px — de
> maat op een token — alsnog onleesbaar zijn. De hele Lucide-catalogus met
> trefwoorden staat op `https://unpkg.com/lucide-static@latest/tags.json`; dat
> is de snelste weg naar "wat hebben ze voor X".

> **Een conditie zonder icoon is onzichtbaar, én staat in de verkeerde groep.**
> Het canvas tekent zijn merkteken alleen als `COND_ICON[id]` bestaat (de `if
> (m)` slaat hem anders over), en `condGroep()` leidt de **groep** af uit de
> kleur in diezelfde regel — zonder regel valt hij terug op 'conditie'. Op
> 25 nov 2026 was `flying` de enige van de veertig zonder icoon: geen teken op
> de token, en ingedeeld bij de gewone condities terwijl hij situationeel is —
> precies de indeling die het commentaar in `dm-panel.js` zegt te hebben
> rechtgezet. Nu `['bird', _SIT_STEEL]`; `bird` betekent in deze app al "dit
> beest vliegt" (de beestenlijst in het Heldenboek), dus dezelfde betekenis.
> Bewaakt door *Condities* in `tests/frontend-imports.test.js`: elke conditie
> heeft een icoon, elk icoon hoort bij een bestaande conditie, en elk symbool
> staat in de sprite.
>
> **Conditie-iconen** leven in `COND_ICON` (`combat-canvas.js`): per conditie een
> `[sprite-icoon, kleur]`. Drie kleurgroepen — gekleurd = PHB-condition, goud
> (`_CLASS_GOLD`) = klassefeature, staalblauw (`_SIT_STEEL`) = situationeel
> (Dodging, Cover, Hidden, Flying…). De picker in `dm-panel.js` groepeert met
> `_CC` en `_SIT`. `USE_SPRITE_COND_ICONS = false` zet de oude geschilderde
> PNG-set (`public/img/conditions/`) weer aan.

> **Eén gebaar voor "bekijk het kaartje".** Dat was drie dingen tegelijk: een
> los `↗`-teken (6×), het `open-book`-icoon (dat óók "spreukenboek" betekent) en
> een kale klikbare naam. Nu overal `icon('arrow-up-right')`. Zoek je er een:
> `grep "Bekijk kaartje"`.

**Nooit emoji gebruiken in HTML-output.** Altijd `icon()` of Unicode-tekens die een functionele staat hebben (★/☆ voor favorieten).

---

## Authenticatie & rollen

> **"Actieve campagne" is niet waar jij bent.** Sinds elke campagne haar eigen
> pad heeft (`/grisburgh`), bepaalt `PUT /campaigns/active` alleen nog waar het
> **kale domein** en een verzoek **zonder sessie** landen — de terugval, verder
> niets. Je eigen scherm verhuist er niet door mee: daarvoor ga je naar `/naam`
> (knop *Openen* in het campagneoverzicht) en log je in met het DM-wachtwoord van
> díé campagne. Het oude `campaign:switched`-event, dat iedereen uitlogde, is weg;
> dat hoorde bij de tijd dat er één campagne tegelijk kon draaien. Een nieuwe
> campagne krijgt bij het aanmaken meteen een eigen DM-wachtwoord mee
> (`POST /campaigns` met `dmPassword`), anders kan niemand erin — alleen de
> standaardcampagne valt terug op `DM_PASSWORD`.

> **Elke login noemt zijn campagne.** Sinds stap 1 van het multi-DM-plan hoort
> bij elk inlogverzoek een `campagne`; zonder die naam weet de server niet wiens
> wachtwoord hij controleert. Een campagne heeft haar eigen DM-wachtwoord in
> `dm-state.json` (`dmPassword`), **gehasht met scrypt** (`scrypt$zout$sleutel`)
> — die bestanden gaan mee in de backups, en daar hoort andermans wachtwoord
> niet leesbaar in te staan. Een met de hand ingevuld, nog leesbaar wachtwoord
> werkt gewoon en wordt bij de **eerste geslaagde login** omgezet
> (`_dmLoginKlopt`). Instellen kan de DM zelf: Instellingen → *Jouw
> DM-wachtwoord* (`PUT /api/dm-wachtwoord`, minstens 8 tekens). Leegmaken mag
> alleen in de standaardcampagne — anders zou er niemand meer in kunnen.
> Alleen de **standaardcampagne** valt terug op `DM_PASSWORD` uit de omgeving,
> zodat de bestaande login blijft werken tot daar een eigen wachtwoord staat;
> zodra die campagne een eigen `dmPassword` heeft, telt de env-waarde niet meer.
> **Groepswachtwoorden blijven bewust leesbaar**: die deel je per appje en moet
> je kunnen opzoeken. Wachtwoorden worden vergeleken met
> `crypto.timingSafeEqual` (`_zelfdeGeheim`), zodat de reactietijd niet verklapt
> hoe ver je kwam. Ook de **tabletlogin** krijgt een campagne mee — zonder
> campagne-id belandt zijn socket in de algemene kamer en mist hij alles.

- **Eén wachtwoordveld:** POST `/api/auth/toegang` met `{ campagne, wachtwoord }` →
  `{rol:'dm'}` (meteen ingelogd) of `{rol:'groep', groep, personages}` (de kiezer
  toont dan alleen díé party; het wachtwoord wordt onthouden zodat de speler het
  niet twee keer intikt). Dat veld staat op de landingspagina in plaats van de
  knoppen *Dungeon Master* en *Tablet*.
- **Tabletmodus** heeft geen eigen wachtwoord meer: je logt in als DM en zet dít
  scherm om via Instellingen → Tafelscherm. **`?display=1` doet dat alleen voor
  wie is ingelogd** (DM of speler): zonder sessie werd elk bezoekend scherm
  anders meteen een kiosk, en omdat de vlag in `localStorage` belandt bleef het
  dat ook. Een scherm dat al is omgezet houdt tabletmodus; `?display=0` haalt
  het eraf. De inlossing gebeurt in `_displayModeInlossen()` in `init()`, dus
  ná het ophalen van de rol. Zo hoeft er niets getypt te worden op
  een scherm dat op tafel ligt. `/api/auth/tablet-login` bestaat nog (en zet nu
  wél een `campaignId`), maar de knop ernaartoe is weg.
- **DM:** POST `/api/auth/login` met `{ campagne, password }` → sessie krijgt `role: 'dm'` + `campaignId`
- **Speler:** POST `/api/auth/player-login` met `{ campagne, characterId, password }` → sessie krijgt `characterId` + `campaignId`
- **Testlogin (browser):** `window.app.testLogin()` → overlay met wachtwoord + karakterkeuze
- **DM-wachtwoord productie:** staat in PM2-env als `DM_PASSWORD` (niet in code)
- **Groepswachtwoord:** staat in `dm-state.json` → `groups[groepId].password`

Sessies worden gedeeld per browsertab (één cookie). DM en speler kunnen **niet** tegelijk in dezelfde browser ingelogd zijn.

> **Landing-knoppen Showcase + Testomgeving verwijderd (27 jun 2026).** De entry-knoppen
> én hun modals zijn uit `public/index.html` gehaald — alleen **Dungeon Master + Tablet**
> resten in de `.landing-footer`. Reden: testen gaat nu via local/prod (als DM zie je
> sowieso alles wat spelers zien), en de showcase/sandbox liet echte speeldata (aktes)
> doorschemeren. **De JS-handlers blijven bewust staan als dode code** — `testLogin`,
> `testLoginSubmit`, `closeTestLoginModal`, `sandboxLoginSubmit`, `closeSandboxModal`,
> `_landingTestLogin`, `_landingSandboxLogin` (in `app.js` + het `window.app`-object) plus
> de server-side **sandbox-campagne** — onbereikbaar vanuit de UI, maar bewaard voor
> mogelijke heropleving. `window.app.testLogin()` werkt nog vanaf de console. Wil je het
> ooit écht weghalen: knoppen+modals zijn al weg, dus dan rest het opruimen van die
> handlers + de sandbox-routing.

---

## Bronteksten: structuur naar buiten, tekst binnen

De 539 spreuken, de class features en de backgrounds stonden in `public/data/`
en waren dus **zonder inloggen** op te halen — 760 kB volledige PHB-tekst voor
wie het pad raadde. Ze staan nu in `bronnen/` (buiten `public/`) en gaan via
`GET /api/bron/:naam`, met een whitelist van vijf namen.

- **Wie krijgt wat?** `meta.bronTeksten` bepaalt het; ontbreekt die, dan geldt
  "alleen de beheercampagne" (`config.beheerCampagne`). Een andere campagne
  krijgt **structuur zonder tekst**: naam, niveau, school, casting time, range,
  components, duration en klassen blijven staan — genoeg om een spreuk te
  herkennen en te kiezen — maar `desc` en `higher_level` komen leeg binnen.
  Hetzelfde geldt voor `/api/progression` (features houden naam en level,
  verliezen hun `desc`) en voor de backgrounds.
- **De SRD 5.2 mág wél mee.** "Geen teksten naar buiten" was te streng: de
  **System Reference Document 5.2** staat onder **CC BY 4.0**, en die dekt
  **331 van onze 517 spreuken**. Een campagne zonder `bronTeksten` krijgt voor
  die spreuken dus de volledige SRD-tekst (`_srd: true`, waarop de app de
  verplichte bronvermelding toont) in plaats van een lege huls. Wat er níét in
  staat blijft leeg (`_geenTekst: true`) en de app zet er een verwijzing naar
  buiten bij — **linken mag, overnemen niet**. Het koppelbestand is
  `bronnen/srd-spells.json`, gegenereerd met
  `node scripts/srd-2024/srd-spelteksten.js --schrijf` (haalt document
  `srd-2024` bij Open5e op). Matchen gaat op naam, met één correctie: de SRD
  laat de ontwerpersnaam weg ("Tiny Hut" waar de PHB "Leomund's Tiny Hut"
  schrijft). De link is instelbaar met `meta.spreukLink` (sjabloon met
  `{naam}`); standaard de zoekpagina van D&D Beyond.
  Vijf SRD-spreuken die in onze lijst ontbraken zijn erbij gezet met
  `node scripts/srd-2024/srd-ontbrekende-spreuken.js --schrijf` (Confusion,
  Disintegrate, Flame Blade, Greater Restoration, Vitriolic Sphere). **Let op de
  hernoemde drie**: de SRD haalt de ontwerpersnaam weg, dus "Arcane Hand" is
  onze *Bigby's Hand*, "Arcane Sword" die van Mordenkainen en "Arcanist's Magic
  Aura" die van Nystul. Die staan er dus al — zonder `scripts/srd-2024/srd-namen.js`
  waren ze als nieuw toegevoegd (dubbel) én hadden ze hun SRD-tekst niet gekregen.
  Na het toevoegen van spreuken moet `srd-spelteksten.js --schrijf` opnieuw.
- **De grens loopt langs het pad, niet langs de sessie.** `_magBronTeksten()`
  las `req.session?.campaignId`, en daarmee hing het antwoord af van wíé er keek
  in plaats van wáár hij keek: de DM van de beheercampagne die een andere
  campagne opende kreeg daar de volledige PHB-tekst (gemeten 25 nov 2026 —
  Fireball kwam in `prewett` binnen met 972 tekens). Nu `storage.huidigeCampagne()`.
  `meta.bronTeksten` blijft leidend waar een campagne het zelf zet. Bewaakt door
  `tests/bronteksten-kaal.test.js`.
- **Wat de DM zelf schrijft is van hem** en gaat altijd mee, ook in een kale
  campagne: `spells.json` per campagne (`{ eigen: { <index>: { desc, higher_level } } }`),
  te bewerken in het spreukdetail (`PUT /bron/spreuk/:index`). Leeg opslaan wist
  het weer. Een campagne met een **eigen** `progression.json` (zoals Grisburgh)
  krijgt die ongemoeid terug — kaal maken geldt alleen voor de meegeleverde seed.
- **`attachRole` is geen inlogcontrole.** Die zet de rol standaard op `'player'`,
  dus `if (!req.role)` gaat nooit af. De bron-route kijkt daarom expliciet naar
  `session.role === 'dm' || session.characterId` — dezelfde valkuil als eerder
  bij `/api/files/:id`.

Regenereren van de bronbestanden: zie `scripts/srd-2024/` (paden wijzen nu naar
`bronnen/`).

---

## Subtype, rollen en kant in gevecht

Een personage-kaartje beantwoordt drie verschillende vragen, en die zaten door
elkaar in één veld:

- **`subtype` — wat voor kaartje is dit?** Vier waarden: `NPC` (de standaard),
  `speler` (ontsluit party, boedel, progressie, sheet, login), `dier` (statblock
  dat meeschaalt met het baasje via `statblockTiers`, adoptie, meelopen — hier
  vallen ook summon, rijdier en familiar onder; tiers zijn optioneel) en `god`
  (de Tempel).
- **`data.tags` — welke rol speelt hij?** JSON-array, meerdere tegelijk:
  `verkoper` (zet de voorraad aan) en `antagonist` (kleur en badge). Zo kan een
  verkoper óók antagonist zijn.
- **`data.kant` — aan welke kant staat hij in een gevecht?** `bondgenoot`,
  `vijand` of `neutraal`. De kaart zegt wat iemand ís; `dmState.activeAllies`
  blijft zeggen wie er *nu* meeloopt.

> **Oude subtypes blijven meetellen.** `_heeftRol(e, 'verkoper')` (client:
> `window._heeftRol`, server: `_heeftRol` in `routes/api.js`) kijkt naar de tags
> én naar het oude subtype. Code die iets van een rol wil weten hoort die helper
> te gebruiken en niet zelf `subtype === 'verkoper'` te schrijven — anders valt
> een kaartje dat nog niet gemigreerd is buiten de boot.
> Opschonen kan met `scripts/migreer-rollen.js <campagne> --schrijf` (zet
> verkoper/antagonist om, geeft antagonisten `kant: vijand`, maakt een kopie).

De "geheime antagonist"-schakelaar zet nu de **rol** in plaats van het subtype
om te gooien bij het onthullen van een geheim.

> **Twee kaartjes die iemand anders blijken te zijn** (26 nov 2026). Harmen
> Jonker ís in het geheim Hugo Grisburgh II. De DM heeft daar twee kaartjes
> voor — het pseudoniem dat de party kent en het echte dat ze nog niet kennen —
> en op een onthulling vallen ze samen. Plan: `docs/voorstel-alias.md`.
> - **`data.aliasVan` staat op het pseudoniem** en wijst naar het echte
>   kaartje. Eén kant, want twee kanten die hetzelfde moeten zeggen lopen uit
>   elkaar (zelfde afspraak als bij `betrokkenen`); de server leidt de andere
>   kant af als `_ookBekendAls` (`_aliassenVan`). Niet alleen voor personen: een
>   herberg kan een dekmantel zijn — `ALIAS_TYPES` is personages, locaties en
>   organisaties.
> - **Samenvallen is een stand per party**: `groups[gid].aliasOnthuld[aliasId]`.
>   Onthullen gaat per party, en een kaartje weggooien zou de waard ook weghalen
>   bij de tafel die hem nog gewoon kent.
> - **Twee momenten, per kaartje te kiezen** (`data.aliasMoment`, helper
>   `_aliasMoment`): een geheimregel met de vlag `alias` die opengaat
>   (`_aliasUitGeheim`; staat er op geen enkele regel een vlag, dan telt elke
>   onthulde regel — één alias per kaartje), of het échte kaartje dat zichtbaar
>   wordt. Gaat dat kaartje weer dicht, dan ook de verwijzing: anders blijft er
>   een knop staan naar iets wat ze niet mogen zien.
> - **Wat een speler krijgt**: `_alias` ({id, type, naam, kent}) en
>   `_ookBekendAls`, en alleen als zijn eigen party het weet. `aliasVan` en
>   `aliasMoment` gaan er voor iedereen af — **dát die velden er staan verklapt
>   al dat dit een pseudoniem is**. Zelfde redenering als bij een geheime
>   verbinding, waar ook geen "onbekend"-regel in de plaats komt.
> - **De editor** heeft een zoekbare kiezer die alleen het **id** bewaart
>   (`type: 'alias-picker'`). Bewust niet `type: 'entiteit'`, dat een
>   leesbare naam náást het id zet: bij een pseudoniem ís die naam het geheim.
>   Het moment hangt eronder met `showWhen`, en per geheimregel staat er een
>   vinkje *Onthullen verklapt wie dit werkelijk is* dat alleen verschijnt als
>   het iets kán doen (er is een pseudoniem én het moment is het geheim) —
>   twee voorwaarden, dus die ene regel staat in `_showWhenBijwerken` zelf.
> - **Het moment aan tafel**: `alias:display` naar de **display-room**, getekend
>   door `window._aliasDisplay` in `app.js` (`.alias-cin` onderaan `theme.css`).
>   Eén ronde lijst met twee platen erin: het masker licht weg, het echte
>   gezicht komt scherp, en de zin komt in drie stappen. Alleen bij de
>   **overgang** van dicht naar open — een volgend geheim op datzelfde kaartje
>   mag de onthulling niet nog eens afspelen. Klank: `momenten.aliasOnthuld`.
> Bewaakt door `tests/alias.test.js` (de regel per party),
> `tests/alias-editor.test.js` (de twee lezers van de vlag, en de velden) en
> `tests/alias-tafelscherm.test.js` (de grens met de spelers, en één keer
> spelen). Zeventien kanaries nagelopen; die op *de secret-trigger negeert het
> moment* ging eerst níét af, waarna de toets erbij geschreven is.

> **En het verraad is per party** (26 nov 2026). Die schakelaar schrijft rol,
> kant en alignment in het **kaartje**, en dat is van de hele campagne —
> terwijl onthullen per party gaat. Onthulde party A het verraad, dan zag party
> B de rode badge staan zonder te weten waarom. De reparatie zit in
> `filterEntityForPlayer` en niet in de schrijfkant: de DM moet wél zien wie
> hij geworden is. Draagt een kaartje antagonist-vlaggen, dan leidt de filter
> de rol af uit wat **deze** party onthuld heeft, en zet hij `kant` en
> `alignment` terug uit `kantVoorVerraad`/`alignmentVoorVerraad`. Die twee
> velden gaan nooit naar een speler: dát ze bestaan verklapt al dat er iets te
> ontmaskeren valt. Een antagonist die de DM zélf aanzette (geen vlag op een
> regel) blijft gewoon staan — dat is een keuze, geen gevolg. Bewaakt door
> `tests/verraad-per-party.test.js`.

---

## Geheimen en flavour zijn lijsten

Een NPC heeft zelden één geheim. `data.geheimen` en `data.flavours` zijn
JSON-arrays; de oude velden `geheim` en `flavour` blijven bestaan als **eerste
regel**, zodat alles wat al geschreven was blijft staan. Server-helpers:
`_tekstLijst(data, meervoud, enkelvoud)` en `_onthuld(waarde, aantal)` in
`routes/api.js`, client-kant `_tekstLijstUit()` in `render-campagne.js`.

- **Onthullen gaat per regel en per party.** `groups[gid].secretReveals[id]` is
  `{ <regel-id>: true }`; een oude array booleans of een kale `true` (= "de
  eerste regel is uit") wordt nog gelezen. `PUT /entities/:type/:id/secret`
  neemt bij voorkeur een `gid` mee, anders een `index` (zonder allebei: de
  eerste, dus oude aanroepen blijven werken).
- **Flavour houdt zijn stand op de entiteit** (`data.flavoursUitgesproken`),
  want dat is campagne-breed: de waard heeft die roddel verteld of niet. De
  herberg pikt bij een lange rust een régel die nog niet verteld is, niet een
  personage — iemand met drie roddels levert er dus drie op, over drie avonden.
- **In beeld:** de kaart toont "1/3" bij meerdere geheimen, het detailvenster
  geeft de DM een oogje per regel, en de speler ziet alleen wat onthuld is.

---

> **De Heeren van de Nacht zijn opgeheven** (21 sep 2026). Het was een halve
> dienst: negen routes, een DM-tab, een `#section-heeren` — en nergens een menu
> of een `switchSection` die erheen ging, dus onbereikbaar voor speler én DM.
> Wat hij deed doet een **factie** al, alleen generiek: rangen, titels,
> zichtbaarheid, uitnodigingen, quest givers. Zijn twee eigen mechanieken zijn
> bewust laten vallen — het klussenbord (een missie schrijf je zelf) en de
> boetes met de advocaat (dat hoort bij een stadsgezag, niet bij een gilde; het
> idee staat als *gerechtshof* in `docs/todo.md`). De factie *Heeren van de
> Nacht* stond al in `meta.facties`, en Grisburgh had nul boetes en geen
> `meta.heeren`, dus er ging geen data verloren.
> **Wat bleef:** de **briefstijl** `heeren` (de schaduwbrief) in de
> themalijst en in `theme.css` — brieven die er al liggen dragen dat thema en
> horen hun opmaak te houden. Die sleutel is dus opmaak, geen dienst.
> Achtergrond en afweging: `docs/voorstel-facties.md`.

## Modules per campagne

Niet elke campagne heeft alles nodig, en niet alles is klaar om buiten Grisburgh
gebruikt te worden. `lib/modules.js` is de **enige** plek waar staat welke module
welke knoppen dekt: `secties` (zijbalk, `data-section`), `logtabs` (Logboek-menu),
`dmTabs` (Meesterkamer) en `spelerTabs` (subtabs van het spelerstabblad).

- **Stand per campagne:** `meta.modules` (`{ id: true|false }`). Ontbreekt een
  sleutel, dan geldt `startset` uit de catalogus — zo krijgt een bestaande
  campagne een nieuwe module vanzelf. Grisburgh staat expliciet op alles `true`.
- **De client rekent niets uit.** `GET /meta` levert `modules` (id → bool) én
  `verborgen` (de vier lijstjes hierboven). `_pasModulesToe()` in `app.js` zet
  `.module-uit` (`display:none !important`) op wat weg moet en veegt eerst schoon,
  zodat aanzetten ook zonder herladen werkt. Client-helpers: `window._moduleAan`,
  `window._dmTabAan`, `window._spelerTabAan`.
- **Uit is weg**, geen grijze "binnenkort"-knop. Een menuknop waarvan alle items
  uit staan verdwijnt zelf ook (Archief, Logboek, Diensten).
- **Alleen de beheerder zet modules aan**: Instellingen → Campagnes, per campagne
  een uitklap met vinkjes (`PUT /campaigns/:id/modules`).

> **Beheer is niet hetzelfde als DM zijn.** `requireBeheerder` (in `routes/auth.js`)
> laat alleen de DM van `config.beheerCampagne` (env `BEHEER_CAMPAGNE`, standaard
> `grisburgh`) bij `/campaigns` (lijst, aanmaken, actieve campagne wisselen) en bij
> de modules. Dat was eerder `requireDM`, en daarmee kon de DM van campagne B de
> **actieve** campagne verzetten — de campagne waar het kale domein naartoe
> stuurt en waar een verzoek zonder sessie in landt. Bewust een vaste naam uit de
> config en niet "de actieve campagne": die kan wisselen, en dan zou iemand
> zichzelf het beheer in kunnen schuiven.

**Een nieuwe module toevoegen:** regel erbij in `MODULES` (id, label, groep,
`startset`, en de UI-sleutels die hij dekt) — verder niets. De filtering,
de catalogus in het beheerscherm en de `verborgen`-lijstjes volgen daaruit.

---

## Wat betekent deze functie voor een andere DM?

Stel die vraag bij elke functie die een **speelstijl** vastlegt, niet alleen bij
namen en plaatsen (dat staat hieronder). Grisburgh is één campagne; wat hier
vanzelfsprekend voelt, is elders een keuze. Drie vragen, in deze volgorde:

1. **Is dit een regel of een smaak?** Dat een dode vijand uit de beurtvolgorde
   verdwijnt is een regel. Hoeveel een speler van de HP van die vijand ziet is
   smaak: de ene DM houdt alles verborgen, de andere legt het statblock op tafel.
   Een regel hardcodeer je; een smaak wordt een instelling.
2. **Wat is de verstandige standaard?** Nieuwe campagnes krijgen die zonder iets
   te kiezen, en bestaande campagnes mogen er niet door veranderen — kies dus de
   waarde die het huidige gedrag beschrijft en schrijf hem nergens weg. Een
   ontbrekende sleutel *is* de standaard; een migratie die hem overal invult is
   verloren werk dat later in de weg zit.
3. **Waar komt de keuze te staan?** Campagnebreed en door de DM gekozen hoort in
   `meta.json` en krijgt een plek bij **Instellingen**. Zet hem daar meteen neer,
   ook als jij hem zelf nooit omzet — een instelling die alleen in het JSON-
   bestand bestaat, bestaat voor een andere DM niet. Noteer hem ook als stap voor
   de **setup-wizard**: dat is de plek waar een nieuwe DM deze keuzes één keer
   langsloopt in plaats van ze te moeten vinden.

En kijk wat de keuze raakt vóór je hem bouwt. Een schakelaar die informatie
verbergt, botst met alles wat informatie juist geeft — het bestiarium, een
adoptiedier met een eigen statblock, het tafelscherm. Die botsingen beslis je
bewust (wint de instelling, of wint wat de party verdiend heeft?) en je schrijft
het antwoord in het boekje, want het is precies wat de volgende DM zich afvraagt.

---

## Niets van Grisburgh in gedeelde code

De app draait meerdere campagnes; wat van Grisburgh is, hoort in Grisburghs
**data** te staan, niet in de code. Drie plekken waar dat mis kan gaan:

- **Munten.** `meta.currency` bepaalt de namen; de sleutels `fl`/`kn`/`cl`
  blijven de gouden, zilveren en koperen plek in de verhouding 1:10:100 (daar
  hangt te veel opgeslagen bezit aan). Vangnet is `storage.MUNT_STANDAARD`
  (`Gold`/`Silver`/`Copper`), client-side `window._muntNamen()` — **nooit** een
  eigen `|| { fl: 'Florinde', … }` in nieuwe code. De DM hernoemt ze bij
  Instellingen → *Munten* (`PUT /meta/app` met `currency`). Grisburgh heeft zijn
  Florinde/Knaker/Centeling nu expliciet in `meta.json` staan; daarvóór kwam die
  uit een fallback in de code, waardoor een tweede campagne ze ook kreeg.
- **Plaatsnamen in teksten.** `window._campagneNaam()` (= `meta.appTitle`) voor
  regels als "In {naam} — klik om te verlaten" of "Ontdekt in {naam}". De
  datasleutels blijven zoals ze zijn (`meta.buitenGrisburgh`,
  `buitenGrisburgEntiteiten`) — die hernoemen kost een migratie en levert niets.
- **Facties.** `FACTIES_DEFAULT` bevatte De Coöperatie, De Eendragt en De
  Roodzwaarden, met beschrijvingen die "rond Grisburgh" zeggen; die is leeg.
  Wat er generiek aan was — de **ladder** van zes treden op 0/1/3/10/25/50 —
  staat nu waar hij hoort: `_FACTIE_LADDER()` in `dm-panel.js` geeft een nieuwe
  factie meteen zes lege treden. Alleen trede 0 heeft een naam
  (*Buitenstaander*), want die beschrijft de mechaniek en niet de campagne.
- **Goden.** Er is géén ingebouwd pantheon meer. `TEMPEL_GODEN_DEFAULT` bevatte
  de twaalf goden van Grisburgh, compleet met eedteksten en `locatieEntityId`'s
  die alleen daar bestaan; elke campagne die de Tempel opende kreeg ze erbij.
  Een god ontstaat uit **Blessing-kaartjes met een `godNaam`** (zegen/eed/vloek),
  en `meta.tempel.goden` voegt daar volgorde, domein, symbool, prijs en
  portretten aan toe. Een campagne zonder goden toont een lege tempel, met voor
  de DM de uitleg hoe hij er een maakt. Grisburghs domeinen zijn met
  `scripts/tempel-goden-domein.js` naar zijn eigen `meta.json` verhuisd — ze
  waren daar al onzichtbaar geworden zodra die config gevuld raakte.
- **Kaartspelden.** `p.mapId || 'grisburgh'` stond op tien plekken (acht in
  `routes/api.js`, twee in `public/js/api.js`). Dat las als een standaardwaarde
  maar was een migratie: toen een campagne één kaart had droeg een speld geen
  id. In een campagne waar de kaarten anders heten (Test: `demo_stad`,
  `demo_wereld`) hoorde zo'n speld bij een kaart die niet bestaat en verdween
  hij. `_eersteKaartId(mapData)` is nu het vangnet en
  `scripts/kaartspelden-mapid.js` heeft de zes spelden in Grisburgh hun id
  gegeven. Bewaakt door `tests/campagne-generiek.test.js`.
- **Kaarten.** Er is géén ingebouwd vangnet meer: Grisburgh heeft zijn stadskaart
  en Isfār gewoon in `map.json`. Een campagne zonder kaarten toont een lege staat
  (`_legeStaat()` in `render-kaart.js`) in plaats van andermans stadskaart.

**Titel en PWA-manifest komen van de server.** `index.html` is één bestand voor
alle campagnes, dus staat er in de shell geen naam meer. De SPA-fallback in
`server.js` vult `<title>` en `apple-mobile-web-app-title` in en hangt
`?campagne=<id>` aan de manifest-link; `GET /manifest.webmanifest` serveert daarop
naam, `start_url` en `scope` van díé campagne. Welke campagne dat is bepaalt
`_campagneVan(req)`: **eerst het pad**, dan `?campagne=`, dan de sessie — een
bezoeker zonder sessie op `/prewett` hoort niet Grisburghs titel te zien. De
app-iconen zijn nog van Grisburgh; eigen beeld per campagne is werk voor later.

> **De kaart: knoppenbalk erover, perkamenten pins.** De zoombalk stond boven de
> kaart in de flow en at hoogte op, waardoor een grote kaart onderaan afbrak; hij
> zweeft nu erover (`.wk-balk`, naast het venster en niet erin). *Passend maken*
> kijkt naar breedte **én** hoogte (`past()` in `doek.js`), anders is "passend"
> een belofte die het knopje niet waarmaakt. Pins en de locatiekiezer stonden in bijna-zwart;
> dat las als een moderne app-marker op een licht vel en is nu perkament met
> inkt.
>
> **Dubbelklikken zoomt — overal.** In de kaartkiezer op een locatiekaartje zet
> één klik de speld en zoomt een dubbelklik in; op de wereldkaart maakte een
> dubbelklik juist een nieuwe speld. Twee schermen die dezelfde kaart tonen
> horen niet het tegenovergestelde te doen. De wereldkaart zoomt nu ook op
> dubbelklik (telkens twee keer zo groot, na de grootste stap weer passend;
> `omPunt` in `doek.js` houdt de aangewezen plek onder de muis), en neerzetten gaat
> via de **speldknop in de balk**: hij zet de kaart in speldmodus (kruisdraad,
> Esc stopt) en de eerstvolgende klik opent de kiezer daar. Op de grote kaart is
> klikken ook slepen, en een losse klik mag geen locatie aanmaken.
>
> **De kiezer opent bij je eigen speld.** Het doek in de editor toonde altijd de
> linkerbovenhoek; bij een stadskaart keek je dus naar een willekeurige wijk.
> `_pinNaarMidden()` scrollt ernaartoe, met een paar herkansingen omdat het
> Kaart-paneel nog verborgen (en dus 0 px breed) kan zijn als het tekent.
>
> **De speld is overal dezelfde speld.** Op de wereldkaart, in de kaartkiezer en
> in het Kaart-tabblad van het detailvenster: een perkamenten penning met het
> icoon van het locatietype. De laatste twee waren een rode stip.
>
> **Zichtbaarheid hangt aan de locatie, niet aan de speld** (zie `GET
> /map/pins`: `g.visibility[loc.id]`). De plaatser op de wereldkaart zette
> lokaal `visibility: 'hidden'` op een verse speld, die daardoor gedimd stond
> terwijl de spelers hem gewoon zagen.
>
> **De tweede knop heet Avontuur.** Hij dekt logboek, kaarten, missies en
> prikbord, maar heette zelf "Logboek" — net als zijn eerste menu-item, met
> hetzelfde boekicoon. Nu een kompas (`icon-compass`) met de groepsnaam; zodra je
> in een subtabblad zit toont hij dát (`LOGBOEK_LABELS`). Prikbord en Missies
> hadden ook al het kaart-icoon; dat zijn nu `pin` en `target`, en de groep
> *Hoofdkaarten* in de galerij kreeg `globe` omdat de sectiekop zelf `map` is.
>
> **Eén plek kan op meerdere kaarten staan** — Het Leemland ligt op de streekkaart
> én op de continentkaart. Welke toonde het kaartje dan? De eerste kaart in
> `map.json`, dus de volgorde waarin ze ooit zijn aangemaakt; daar valt niets aan
> af te lezen. Nu beslist de **soort**: hoe kleiner het gebied, hoe dichterbij je
> kijkt, dus die wint (`_KAART_SCHAAL` in `render-campagne.js`; een kaart zonder
> soort valt tussen de bekende in). De andere kaarten staan eronder als knop, dus
> je kunt er alsnog heen. Geldt ook voor het speldknopje op het kaartje zelf.
>
> **Verwijderen kon nergens meer.** De knop voor een hoofdkaart zat in de oude
> werkbalk boven de kaart en verdween met de galerij; nu staat hij in *Kaart
> bewerken*, met een `confirm()` die zegt wat er meegaat (spelden, respectievelijk
> kamers en onthullingen). De uitlegknop staat daar nu rechtsboven in plaats van
> onderaan tussen de knoppen.
>
> **Eén soort venster voor alle kaartformulieren.** *Nieuwe kaart* opende in het
> kleine zwevende bakje van de locatiekiezer (`.pin-placer-popup`, geen
> achtergrond), *Nieuwe dungeonkaart* in een eigen overlay en *Kaart bewerken* in
> het modal van de app — drie vensters voor hetzelfde soort formulier. Alle drie
> gebruiken nu `window.app.openModal()`. Het zwevende bakje blijft waar het bij
> hoort: de locatiekiezer, die je op een plek op de kaart aanwijst.
>
> **Aanmaken is een eigen formulier, geen halve.** Bij een hoofdkaart én een
> dungeon kon je alleen een naam en een afbeelding kwijt; de beschrijving stond
> pas in de bewerkmodus (en bij een dungeon gooide `POST /dungeons` hem zelfs
> stil weg). Beide vensters hebben nu naam, beschrijving en een afbeelding **uit
> de mediabibliotheek** — dat laatste scheelt een tweede weg voor hetzelfde ding:
> het dungeonvenster had als enige nog een kaal `<input type=file>`, met de
> systeemtypografie die daarbij hoort.
>
> **Een nieuwe kaart was pas na herladen te zien.** Allebei de vensters eindigden
> in een render die er niet meer is (`renderKaart()` zonder container /
> `#kaart-mode-content`). Nu `window._kaartVerversen()`.
>
> **Het kaartje van een nieuwe kaart bleef leeg.** De galerij zocht het beeld op
> `api.fileUrl(m.id)`, maar een kaart uit de mediabibliotheek staat onder
> `imageId` — alleen de meegeleverde kaarten en oude uploads staan onder het
> kaart-id. De kaart zelf opende wél (die gebruikt `_mapImgSrc`).
>
> **Een verborgen speld was een spook.** `.map-pin-hidden` dimde de hele speld
> (0.45) én het icoon kreeg er later nog eens 0.55 bovenop: samen 0.25, en je zag
> pas iets als je er met de muis overheen ging. Eén stand per soort, onderaan de
> stylesheet: een verborgen locatie is voor de DM gewoon leesbaar, met een
> gestippelde rand in plaats van halfdoorzichtig.
>
> **De +-knop maakt iets nieuws.** Hij riep `_openKaartFullscreen(type, null)`
> aan, en zonder id valt die terug op de **eerste bestaande kaart**: je drukte op
> + en keek naar Dreghaven. Nu opent hij het juiste venster
> (`window._kaartNieuw` → `nieuweKaart()` / `nieuweDungeon()`, allebei geëxporteerd).
> De kaart-toevoegen-popup eindigde bovendien in `renderKaart()` **zonder**
> container — precies de duplicaat-DOM hieronder. Nu `window._kaartVerversen()`.
>
> **Een `<select size=4>` begint zonder selectie.** In de locatiekiezer op de
> wereldkaart betekende dat: je ziet de lijst, je drukt op *Plaatsen*, en er
> gebeurt niets — zonder melding. De bovenste staat nu voorgeselecteerd (ook na
> filteren), dubbelklikken op een naam plaatst 'm, en is er tóch niets gekozen
> dan knippert het lijstje rood. Gold voor de DM-kiezer én de spelersvariant,
> die ook nog in de oude donkere opmaak stond.
>
> **Eén kaartweergave tegelijk.** `renderKaart()` zonder container valt terug op
> `#section-kaart`, en zo riep de socket-handler van `map:updated` hem aan —
> terwijl de kaart sinds de galerij in de **fullscreen-overlay** staat. Resultaat:
> twee weergaven in de DOM met dezelfde id's, en omdat `getElementById` de
> eerste pakt werkten zoomen, passend maken en het hertekenen van spelden daarna
> op de onzichtbare kopie. Er is nu één ingang: `window._kaartVerversen()` in
> `app.js` kiest zelf tussen de fullscreen-kaart en de galerij.

> **Eén klik heen is één klik terug.** Vanaf een kaartje ga je naar de kaart met
> *Toon op de hele kaart*, en die onthoudt de terugweg (`_kaartTerugNaar`).
> Andersom sloot een klik op een pin de hele kaart en zette je in de
> kaartenlijst. Het detailvenster komt nu **over** de fullscreen-kaart te liggen
> (`body.kaart-fs-active .modal-overlay`, z-index 1300) en sluiten brengt je
> terug op dezelfde plek. Zelfde valkuil trof de locatiekiezer (z-index 200
> onder een overlay van 1200): de DM dubbelklikte en zag niets gebeuren.

---

## Campagnes & scoping

> **Elke campagne heeft haar eigen pad:** `/grisburgh`, `/prewett`. Het kale
> domein stuurt door naar de standaardcampagne (mét querystring, dus `?display=1`
> blijft werken), zodat bestaande bladwijzers blijven werken. De client leest de
> campagne uit `location.pathname` (`campagneUitUrl()` in `api.js`) en stuurt 'm
> mee bij elke login; komt iemand via een oud adres binnen, dan vertelt
> `GET /api/campagne` welke campagne erbij hoort. De scoping-middleware in
> `server.js` kiest in deze volgorde: **sessie → `?campagne=` → standaard**.
> Die querystring is nodig voor wat vóór het inloggen moet werken (de
> personagekiezer op de landingspagina).
>
> **Het pad bepaalt de campagne, de sessie bepaalt je rol.** De client hangt
> `?campagne=` aan elk verzoek (uit het pad in de adresbalk) en die wint van de
> sessie — anders zag een DM van A die `/B` opent nog steeds A. Dat maakt de
> querystring géén sleutel: `sessieHoortHier()` in `routes/auth.js` telt een
> sessie alleen mee als haar `campaignId` gelijk is aan de campagne waarin het
> verzoek draait (`storage.huidigeCampagne()`). `attachRole`, `requireDM`,
> `requireBeheerder` én `GET /auth/role` gebruiken die controle, dus in een
> vreemde campagne ben je een bezoeker: je krijgt de landingspagina en logt in
> met háár wachtwoord. `tests/campagne-isolatie.test.js` bewaakt precies dat.

> **Bestanden zitten achter die scope.** `/api/files/:id` en `/api/thumb/:id`
> vragen een sessie; de enige uitzondering is het portret (en portretfilmpje) van
> een personage dat de landingspagina toch al opsomt — zie `_magBestandZien()`.
> Vóór stap 1 was élk bestand publiek: `attachRole` zet `req.role` standaard op
> `'player'`, waardoor de controle `if (!req.role)` nooit afging.
>
> **`tests/campagne-isolatie.test.js` bewaakt dit** (14 tests, geen todo meer):
> logins kruislings, lezen en schrijven in andermans campagne, bestanden, de
> socketkamers en een veegtest over alle GET-routes met een kanarie.

Storage gebruikt `AsyncLocalStorage` voor per-request campagne-scoping:
- Actieve campagne: `storage.getActiveCampaignId()` (standaard `'grisburgh'`)
- Sandbox: sessie heeft `campaignId: 'sandbox'` → alle opslag gaat naar `data/campaigns/sandbox/`
- Per-request override: `storage.runInCampaign(id, next)` in de Express middleware

---

## Socket.io rooms

> **Het gevechtsscherm neemt de telefoon van een speler niet meer over.** Nu er
> een tafelvenster is, kijkt de speler dáár naar het gevecht en houdt hij zijn
> eigen scherm vrij. Voor een speler staat de overlay standaard geminimaliseerd
> — ook als het gevecht net begint of de beurt verzet wordt — tenzij hij hem
> zelf openklapte; `_coSpelerOpen` in `dm-panel.js` onthoudt die keuze over
> elke hertekening heen (vóórdien klapte hij open bij elke socket-update).
> Is het zijn beurt, dan licht het balkje op (`co-mijn-beurt`) en staat er
> **"Jij bent aan zet"** in plaats van de beurtgroep — je eigen naam uit een
> rij vissen is werk. Het klapt níét open: dat onderbreekt waar hij mee bezig
> is, en aan tafel staat het toch al op het tafelvenster. In de kop leest een
> speler **"Gevecht"**, niet de naam van de encounter: die is een werktitel van
> de DM en zegt de spelers soms meer dan de bedoeling is.
> De tabs **Stats / Spreuken / Items** zijn uit de overlay gehaald — die
> herhaalden het spelerstabblad, wat zin had toen dit scherm de hele telefoon
> vulde. De bouwers ervan (`_loadCombatCharTab` en de drie
> `_buildCombat*Panel`-functies, samen ±443 regels) staan er nog maar zijn
> onbereikbaar; bewust laten staan voor als de tabs terugkomen.
> **Je eigen AC** staat wél op je eigen token — dat is je eigen blad, geen
> geheim, en juist het getal waar je tijdens een gevecht naar zoekt.

> **De AC-badge volgt het bestiarium.** Hij was `isDM`-only, terwijl
> `_bestiariumForTier` op *deels* de AC al vrijgeeft: een speler kon hem dus in
> het statblok lezen maar niet op de token zien. Nu zichtbaar zodra de party het
> wezen op *deels* of *volledig* kent — dezelfde grens als de exacte HP.
> **De penning op een token is de plaats in de beurtvolgorde**, niet de
> initiative-waarde, en het is de enige plek waar die volgorde staat: het canvas
> zet spelers links en monsters rechts (gesorteerd op dreiging), dus uit de
> plaatsing valt niets af te lezen. De rijenlijst die vroeger *"Init 15"* per
> deelnemer toonde is bij de overstap naar het canvas vervangen; de 117 regels
> markup ervoor stonden er nog wel en zijn 22 sep 2026 opgeruimd.

> **De tokengrootte verraadt de dreiging, en dat blijft zo.** Het canvas tekent
> het zwaarste monster het grootst (gesorteerd op maxHp, dan AC) — een bewuste
> keuze: je ziet in één oogopslag waar het gevaar zit. Het groepeerde daarvoor
> zélf op `maxHp|ac`, en die velden gaan niet meer naar een speler. De server
> rekent de rangorde nu uit en stuurt alleen de **plaats in de rij** mee
> (`_dreigingIdx`); `dreigSleutel()`/`dreigSort()` in `combat-canvas.js` vallen
> terug op de oude sleutel voor de DM en het tafelscherm. Zelfde beeld, geen
> getallen.
> Elke vraag van het soort "hoeveel heeft hij nog" of "ligt hij eruit" loopt in
> dat bestand via `_hpFrac(c)` / `_isUit(c)`: zonder die twee viel een vage
> deelnemer terug op 0/1 en tekende het canvas iedereen als dood.
> **Bestiarium-kennis telt mee aan beide kanten:** een monster dat de party op
> *deels* of *volledig* kent houdt zijn exacte HP. `GET /combat` deed dat al,
> de socket niet — dus verdween het bij de eerste update tot je verversde.

> **Een gevecht gaat niet ongefilterd de deur uit.** `combat:updated` stond op
> twaalf plekken als `io.to(campagne).emit(..., combat)` met het rauwe gevecht:
> de exacte hp, maxHp en AC van elk monster in de browser van elke speler,
> terwijl het scherm hem allang alleen een vaag label toonde. `_zendCombat(req,
> combat)` is nu het enige verzendpunt en `_combatVoorSpeler()` de enige filter:
> je eigen personage compleet, al het andere zonder cijfers (`hpStaat`, `hpCls`,
> `hpPct` — dezelfde zeven staten als `HP_LABELS` in dm-panel.js, dus dezelfde
> woorden). Ook `GET /combat` filtert; het `_statblock` daar blijft staan, want
> dát is wat de party in het bestiarium ontdekt heeft.
> `_zendCombat` loopt over de **sockets** en niet over `playerSockets`: die map
> houdt één socket per personage bij, dus een speler met twee tabbladen open
> zou in het oudste scherm niets meer zien.
>
> **De room komt uit het pad, niet uit de sessie.** `_campagneRoom(req)` gebruikt
> `storage.huidigeCampagne()` — wat de scoping-middleware heeft vastgesteld — en
> is de enige manier om een socket-room te bepalen. Er stond 229 keer
> `req.session?.campaignId || 'main'`, en dat is niet hetzelfde: een sessie
> zónder campaignId stuurt naar room `main` (de quarantaine voor sockets zónder
> sessie) terwijl de echte sockets in `grisburgh` zitten — dan komt er bij
> niemand iets aan. Alle 229 zijn omgezet; wat overblijft zijn vier plekken die
> vragen *wiens* campagne dit is (beheerrechten, Spotify-tokens, de naam bij
> `GET /campagne`) en dat is wél een sessievraag. `DEV_AUTO_DM` zet nu ook een
> campagne op de sessie, want juist daar liep het spaak.
> Bewaakt door `tests/campagne-isolatie.test.js`.

> **Het tafelscherm heeft een eigen room.** Wat alleen daar hoort — een
> verzegelde brief (`brief:display`), de voorleestekst (`display:tekst`), de
> kist die opengaat (`loot:display`), een level-up (`levelup:display`) en
> `display:idle` — ging naar de hele campagne-room, en alleen een `if
> (window._isDisplayMode)` in de client besliste of je het zag. Een speler met
> de netwerktab open las de brief dus voordat het lakzegel brak, en de
> voorleestekst voordat de DM hem voorlas — terwijl dat scherm er juist is
> zodat de spelers lúísteren in plaats van meelezen.
> Schermen melden zich nu met `display:register` (server.js; alleen wie is
> ingelogd) en komen in `display:<campagne>`; `_displayRoom(req)` in
> `routes/api.js` is de enige plek die die naam kent. **Bij elke connect**
> opnieuw melden, want een socket-room overleeft geen reconnect — een
> tafelscherm dat na een haperende wifi stil zijn room kwijt is, mist de rest
> van de avond alles. Aanzetten loopt via `_displayModeAan()` (één plek, twee
> ingangen: `?display=1` en de knop in Instellingen), uitzetten stuurt
> `display:unregister`.
> Let op bij een deploy: een tafelscherm dat al openstaat draait nog de oude JS
> en meldt zich dus niet — dat scherm moet één keer verversen.

Elke verbinding joint de room `campaignId` (of `'main'` als er geen sessie-campagne is).
`io.to(campaignId).emit(...)` stuurt naar alle clients in dezelfde campagne.

Spelers registreren hun `characterId` via `socket.emit('player:register', characterId)`.
De DM kan directe berichten sturen via `playerSockets.get(characterId)`.

> **Een socket kiest zijn kamer bij het verbinden — dus opnieuw verbinden na
> inloggen.** `server.js` leest `socket.request.session?.campaignId` op het
> moment van de handshake. Een bezoeker die de pagina opent is nog niet
> ingelogd, heeft dus geen campagne, en belandt in `main`. De landingspagina
> logt in **zonder de pagina te herladen** (`_landingFinishLogin`), dus die
> socket bleef in `main` terwijl de server naar `grisburgh` of `Test` stuurt:
> wie net was ingelogd kreeg de hele avond geen onthulling, geen gevechtsupdate
> en geen beursmelding — tot hij verversde. Elke inlogroute roept nu
> `window._socketHerverbind()` aan (socket-client.js): één nieuwe handshake
> leest de verse sessie. De `connect`-handler registreert het characterId
> daarna zelf opnieuw.

---

## Dienstschermen — de gedeelde romp

Elke dienst tekent zich in **`public/js/diensten.js`** (29 dec 2026): functies die een string
teruggeven en niets ophalen. `app.js` haalt de gegevens, bewaart ze in `_scherm[dienst]` en roept
`_tekenDienst` aan; van tab wisselen tekent dus opnieuw zonder de server. `_dienstWeg()` maakt dat
schoon bij een nieuw bezoek, zodat de groet per bezoek wisselt en niet per klik.

- **Geen donker paneel meer.** De plaat is de ruimte, en wat je doet ligt op een voorwerp:
  `vlak('hout'|'krijt'|'papier'|'dossier'|'fluweel'|'kasboek', …)`. Zo'n vlak zet zelf zijn inkt.
  Zet nooit losse tekst op de plaat; een kopje dat er toch op staat krijgt `.dv-plek` of `.dv-tussen`.
- **`romp({ sleutel, plaat, beurs, naam, zegt, … }, binnen)`** is de enige romp. Wie er staat krijgt een
  portret en een tekstwolk; op een laptop staat hij links en blijft hij staan. Wat iemand antwoordt
  (een roddel, *Proost!*) komt in dezelfde wolk. Zonder `naam` is het een overzicht (tempel, markt, facties).
- **`herberg-scene` en `herberg-content` blijven op de romp staan**: de deuren (`overgang.js`), de lucht
  (`leven.js`) en `body.herberg-actief` hangen eraan.
- **Betalen gaat langs de bon** (`_dienstBon`, `diensten.bon()`): prijs, wat je hebt, wat je overhoudt, en bij
  te weinig geld geen knop maar wat je tekortkomt. Nooit `confirm()` of `prompt()` in een dienst. Alleen een
  drankje bestel je in één tik, behalve als je tekortkomt. `veld` maakt er een bon met een bedrag van.
- **Eén veld voor een bedrag**, gelezen door `leesBedrag()`: *1,34*, *12* of *3 kn*.
- **Iemand kiezen is `kiezer()`**: gezichten om aan te tikken, met een zoekveld vanaf zeven.
- Een speler ziet in een winkel `waren()` en `verkoop()`, op de markt én op het kaartje; de DM houdt zijn tabel.
- **Een lange lijst bladert**: `data-blader="rijen"` (drie rijen, hoeveel er ook naast elkaar passen) of een aantal stuks, met
  `bladknoppen(id)` eronder. `schik(el)` meet het na elke tekening, `zoek()` zet weer op het eerste blad.
- **Een tekstwolk die verandert staat op `vast: true`** (nu de herberg): op een telefoon altijd dezelfde maat, en wat niet past
  klapt open over de tafel heen. Er mag niets verschuiven onder je vinger.
- **Een adoptie is een moment: `public/js/adoptie.js`** (opmaak `.ad-`), pas geladen als het nodig is. Bij wie adopteert en via
  `adoptie:display` op tafel; de rest van de party krijgt alleen een bericht.
- `_kaartSfeer(el, sleutel, { achter: true })` legt de deeltjes achter wat er op tafel ligt.
- Een nieuwe dienst: een functie hier, een regel in `DIENST_VOLGORDE`, en verder wat onder *Nieuwe dienst
  toevoegen* staat. De opmaak staat in één blok onderaan `theme.css` (`.dv-`).
Bewaakt door `tests/diensten-schermen.test.js` en `tests/dienst-panelen.test.js`.

## Meesterkamer — gouden standaard (DM-tabs)

Alle meesterkamer-tabs (`dm-panel.js`) volgen dezelfde opbouw. **Wijk hier niet
van af** en gebruik geen ad-hoc inline-`style=""` voor lay-out/spacing.

**1. Vaste tab-kop.** Elke top-tab met één content-blok begint met `_dmTabHead(...)`:
```js
el.innerHTML = `
  ${_dmTabHead({ icon: 'open-book', title: 'Spreuken', sub: 'optionele subtitel',
                 actions: helpBtn('dm_spreuken') })}
  <div class="dm-feature-section"> … </div>`;
```
- `icon` links, `title` (Cinzel), optionele `sub` (cursief), `actions` **altijd rechts**.
- De **help-knop hoort in `actions`** — nooit meer inline tussen velden of in een
  losse flex-wrapper.
- Tabs met **meerdere subtabs** (Gevecht, Diensten) gebruiken i.p.v. een kop de
  `.dm-subtab-nav` + `.dm-subtab-btn` (help-knop in een `dm-tab-head-actions`-achtige
  `<span style="margin-left:auto">` rechts in de nav).

**2. Inhoud in `.dm-feature-section`** met `.dm-section-label` voor subkopjes.
Geen losse `<div style="display:flex…">`-wrappers om label+knop heen.

**3. Laad-/foutstate** via `_dmLoading('Laden…')` (gedeelde helper).

**4. Toegestane bouwstenen (canon):** `.dm-feature-section`, `.dm-section-label`,
`.dm-feature-row`(`-sm`), `.dm-form-row`/`.dm-form-label`, `.dm-input`(`-sm`),
`.dm-btn`(+`-ghost`/`-primary`/`-danger`/`-icon`/`-sm`), `.dm-hint`,
`.dm-subtab-nav`/`.dm-subtab-btn`, `.dm-tab-head`(+`-icon`/`-title`/`-sub`/`-actions`).

**5. Container ophalen:** gebruik `_tabEl(name)` waar mogelijk. Tabs met een eigen
vaste content-id (`dm-tafels-content`, `dm-geluiden-content`) houden hun
`getElementById` — verander die niet zonder de bijbehorende HTML mee te wijzigen.

**6. Knoppen.** Gebruik altijd `.dm-btn` + een modifier — `-primary` (goud, voor
bevestigen/opslaan/versturen), `-ghost` (outline, secundair), `-danger` (rood),
`-sm`/`-icon` (compact). Geen losse knop-klassen buiten dit systeem in nieuwe code.
Een **losse actieknop in een `.dm-form-row`** rekt door de CSS-regel
`.dm-form-row:has(> .dm-btn:only-child) { align-items: flex-start; }` **niet** meer
uit tot volle breedte — opslaan-knoppen staan overal op natuurlijke breedte,
links uitgelijnd (net als in een `.dm-feature-row`). Zet hem dus niet handmatig
op `width:100%`.

**7. Entiteit-kiezers zijn zoekbaar, geen volledige `<select>`-lijst.** Overal
waar de DM een personage/locatie/voorwerp/document kiest uit een mogelijk lange
lijst: gebruik een **zoekbaar `<input list="…">` + gedeelde `<datalist>`** (type
om te filteren) i.p.v. een `<select>` met alle entiteiten. Patroon: de datalist
één keer renderen met `<option value="<naam>">`, de input houdt de getypte naam,
en de handler resolvet **naam → id** (`list.find(x => x.name.toLowerCase() === naam.toLowerCase())`)
met een korte foutflits (`.dm-input--err`) als er geen match is. Referentie:
de factie-leden-picker (`factie-lid-add-*` + `factie-pers-dl` in `dm-panel.js`)
en de monster-datalist (`dm-enc-monsters-dl`).

**8. Geen opslaanknop meer** (29 dec 2026). Een paneel bewaart zichzelf: `public/js/bewaren.js` vergelijkt wat
er staat met wat er stond en stuurt alleen een verschil.
- Een nieuw paneel met instellingen krijgt `${_bewaarMerk('naam')}` in zijn html en één
  `_bewaar.registreer('naam', { lees, stuur })`. Verder niets; `_switchTab` brengt alles weg vóór het tekent.
- Zet het merk als **direct kind** van het blok waar de velden in staan. In Instellingen staan er drie in één paneel.
- Iets wat zichzelf invult (een gekozen plaat) roept `_bewaarRaak('naam')`. Iets weghalen vraagt eerst een `confirm()`.
- Een wachtwoord bewaart nooit vanzelf. Een brief is een kladje in de browser (`maakConcept`).

**9. Vanavond is het beginscherm** (`public/js/vanavond.js` tekent, `GET /vanavond` levert). Knoppen hangen aan
`window._va`. Wat er wacht komt uit `_verzoekenTelling()`, dezelfde lijst als de penning: een nieuw soort verzoek is daar een regel.

**11. Vinden: `public/js/vinden.js`** (30 dec 2026) zoekt en tekent monsters, encounters en aktes; `_vnStand` in
`dm-panel.js` onthoudt wat je zocht en de knoppen hangen aan `window._vn`.
- Bij het typen wordt alleen `#vn-uit-<soort>` hertekend (`_vnVul`), nooit de balk: anders verlies je de cursor.
- `deelAktes(lijst, nu)` is de enige volgorde: nu, wat nog komt, al gespeeld (laatste voorop). `nu` komt uit `GET /vanavond`.
- Een monster zonder plaat krijgt kleur en teken van zijn creature type (`WEZEN`).
- Een nieuwe soort in de zoekbalk bovenin: een regel in `GS` en `soort` (`zoekMeesterkamer`), ophalen in `_vn.haal`, openen in
  `_vn.open`, en zijn type in `_globalSearchGo`. Dit deel is alleen van de DM.

**10. Op een telefoon** is de zijbalk een balk onderin. `vast: true` in `_DM_TABS` staat er altijd (vier, plus *Meer*). Een
brede tabel wordt een kaartje met `data-party` of iets dergelijks per cel. `--rb-hoogte` is de hoogte van de regie-balk.
Bewaakt door `tests/meesterkamer.test.js`.

Skelet voor een nieuwe tab → kopieer een bestaande enkel-content-tab (Spreuken/
Berichten) als referentie.

---

## Spelerstabblad — subtabs

> **Het Spreukenboek verschijnt op data, niet op klasse.** Een Fighter zag een
> tab die alleen "Nog geen spreukenslots ingesteld" zei. Verbergen op **klasse**
> alleen zou te grof zijn: een Elf met Magic Initiate, een Eldritch Knight of
> iemand die via een feat of een scroll aan een spreuk komt hoort zijn boek
> gewoon te zien — en dat zijn in 5e geen uitzonderingen maar de regel (zelfde
> redenering als bij het níét automatisch afwijzen van een spreukverzoek).
> De tab staat er dus als **de klasse spreuken kán krijgen óf er ís al iets
> magisch**: een spreuk in het boek, een slot met `max > 0`, of een ingevulde
> Spell Save DC. Dat tweede vangt elk randgeval zonder dat we ze hoeven op te
> sommen. Stond de speler op het spreukenboek en heeft hij het niet meer, dan
> valt `_playerSubTab` terug op `personage` — anders kijkt hij naar een lege
> sectie zonder tab om op te klikken.



Volgorde: **Groep → Personage → Vaardigheden → Boedel → Spreukenboek → Facties → Berichten**

> **Spelen en Beheer: `public/js/blad.js`** (29 dec 2026). Het Personage-tabblad was een formulier waarmee je
> ook kon spelen. Nu zijn het twee standen van hetzelfde blad, met één knop *Beheer* onder je naam.
> - **`blad.js` rekent en haalt niets op.** `renderMijnKarakter` legt alles klaar in `_bladData`; elke functie
>   geeft een string terug voor de stand van dat moment. Een nieuw getal op het blad is een veld in `_bladData` en
>   twee keer tekenen: leesbaar, en als invulveld in Beheer. In de speelstand staat geen invulveld op je HP na.
> - **Wat een rode rand heeft, kun je gooien** (`sv-gooi`, met de worp in `data-sv-gooi`). Zelfde teken als de wapens.
> - **Links staat wat je tijdens je beurt gebruikt, rechts waar je op gooit.** Het zijn echte kolommen (`.sv-kolom`),
>   geen raster van rijen: daarin trekt een lang blok een gat naast een kort.
> - **Een Hit Die heeft zijn eigen vorm** (`hitDice(zijden, totaal, vrij)`): op je blad en in het rustpaneel dezelfde steen.
> - **In Beheer is het papier grijsgroen met een streepjesrand** (`.is-beheer`, gezet in `knoppen()`), alleen op een tabblad uit `MET_BEHEER`.
> - **Wat leeg is staat er niet**, behalve in Beheer. Openstaande keuzes zijn één regel (`.sv-keuzes`).
> - **De kop komt uit dezelfde lijst als de dobbelstenen** (`kopStijl`), altijd naar donker toe, zodat er één contrast is.
> - `miniHtml()` blijft bovenin als je HP uit beeld is; `data-spiegel` loopt mee met snelle klikken (`_hpVerzet`).
> - **Eén boekje per tabblad** (`sv-knoppen`). De boekjes per blok bestaan nog en zijn hoofdstukken: een nieuw blok
>   krijgt een regel in `HELP_HOOFDSTUKKEN` en geen eigen knop.
> - **Vaardigheden staat in blokken** (class, subclass, *Wat komt er nog*, species, background, *Van jezelf*), niet meer langs een
>   rail. Elk raster draagt `data-raster` en onthoudt in `_blokken` welke features erin horen, ook die het filter weglaat;
>   `progressie.kies()` hoeft dus niets opnieuw op te halen. Een nieuw veld uit de progressie hoort in **elke** `_featIndex.push`:
>   `geeft` ontbrak daar, en daardoor stond er op het blad nooit een worp op een feature.
> - **Beheer in Vaardigheden is een afvinklijst** (`bijhouden.js`: vinkje, uses, herinnering, aantekening, eigen keuzelijst). Hetzelfde
>   formulier hangt in het venster van een feature. Bewaren gaat altijd met `_bijZet(naam, meta, {…})`; de regel in `playerTraits` ontstaat bij de eerste aanraking.
>   Een feature zoek je op `f.bij` en niet op `f.name`: een Ability Score Improvement op 4 en op 8 zijn er twee.
> - **`rechargeUit(tekst)`** leest bij de eerste use uit de Engelse tekst wanneer die terugkomt; alleen een zin over *terugkrijgen* telt, ruilen na een rust niet.
>   Een rust haalt het vinkje alleen weg als er een keuze opengaat, niet bij gewoon bijvullen.
> - **Een herinnering is geen `terug`.** `trait.herinner` is `'elk'` of een level; `_herinner()` zet `herinnerOpen` en haalt het vinkje
>   weg, bij een level-up én als de DM het level met de hand zet. Hij staat op Personage tot *Gedaan*; de undo zet hem terug.
> - `deurenOver()` in klassekracht.js zet bovenaan een kopie van de `.kk-boek`-knoppen van Personage. Een nieuw spel komt daar vanzelf bij.
> - **`bladtabs.js` doet Groep, Boedel, Berichten en Facties** op dezelfde manier (29 dec 2026). Iedereen op Groep,
>   ook een huurling of een gevangene, is één `wie({...})`. Wat een ander aan HP heeft staat er alleen in woorden, zonder ring (`hpWoord`,
>   dezelfde als `HP_LABELS`).
> - **De beurs**: uit een gedeelde beurs betaalt een speler direct, over zijn eigen beurs stuurt hij een verzoek
>   (`groups[gid].beursVerzoeken`, `POST /characters/:id/beurs-verzoek`) dat de DM bij Vragen aftekent. Er staat een verschil
>   in (`deltaCl`), geen nieuwe stand: anders draait goedkeuren een aankoop van intussen terug. `PATCH /player-currency` blijft van de DM. `bedrag()` leest *1,34* of *3 kn* en geeft anders `null`.
> - Wat je in Berichten openvouwt onthoudt `_open`, want het blad hertekent zich bij elke melding.
> Bewaakt door `tests/blad.test.js`, `tests/bladtabs.test.js`, `tests/beurs-verzoek.test.js` en `tests/vaardigheden-tab.test.js`.

Lazy rendering: subtab-panels worden pas gevuld als de tab actief wordt (via `_setPlayerSubTab`).
Context voor lazy render staat in `window._lastPlayerProfile`, `window._lastPlayerEntity`, `window._lastCharId`.

---

## Skill trees / Progressie

- Data: `GET/PUT /api/progression` (DM-only voor schrijven)
- Seed: `bronnen/class-progression.json` (12 klassen, 13 soorten — 2024 PHB)
- Klassenamen: Engels, case-insensitief, aliassen ondersteund
- Subklasse-matching: fuzzy (`includes`-check in beide richtingen)
- Keuze-features: `feat.choice: true` of `_kind: 'shared'` (ASI, Epic Boon)
- **De tijdlijn prikt ASI en Epic Boon alleen bij als de class ze niet zelf heeft.** Ze
  staan met opzet niet in de seed (ze gelden voor elke class), maar een campagne die haar
  classes nageloopt heeft kan ze mét tekst hebben ingetikt — en dan stonden ze er twee
  keer, één keer van de DM en één keer leeg. Bewaakt door
  `tests/progressie-tijdlijn.test.js`.
- Keuzes opgeslagen in `playerProfile.featChoices` (JSON-string: `{ featKey → tekst }`)
- featKey-formaat: `"KlasseNaam|level|FeatureNaam"`

### Feature-beschrijvingen: Engelse SRD-bron (2024)

Alle `desc`-velden zijn **officiële Engelse 2024-tekst** (geen NL-vertalingen). Bron + regeneratie via
`scripts/srd-2024/`:

- **SRD 5.2 (CC-BY-4.0):** [`5e-bits/5e-database`](https://github.com/5e-bits/5e-database) →
  `src/2024/en/5e-SRD-Features.json` (class/subclass features) + `…-Traits.json` (species) +
  `…-Feats.json`. Dekt ~90% (alle basisklassen + de 12 SRD-subklassen).
- **Niet-SRD subklassen/species** (Twilight Domain, Swashbuckler, Wild Magic, Aasimar, Aarakocra,
  Tabaxi, Half-Elf): geëxtraheerd uit [`5etools-mirror-3/5etools-src`](https://github.com/5etools-mirror-3/5etools-src)
  `data/class/class-*.json` + `data/races.json` via `extract-5et.js` (`{@tag}`-stripper).
- **Structurele placeholders** (Divine Smite, lineage/legacy-spreuk-rijen): korte Engelse regels in
  de `PLACEHOLDERS`-map in `merge-srd.js`.

Regenereren: download de bronbestanden naar `/tmp`, draai `extract-5et.js` dan `merge-srd.js <file> --write`.
De seed én de campagne-eigen `data/campaigns/*/progression.json` moeten beide gemerged worden
(grisburgh heeft een custom; prewett/sandbox gebruiken de seed).

### Backgrounds (2024)

Naast Klassen/Soorten/Feats kent de progressie ook **backgrounds** (vierde editor-categorie).
Een background = `{ levels: { "1": [{name, desc}] } }` (zelfde vorm als species, dus hergebruikt
species-rendering en de level-editor — maar zonder level-labels). Onderdelen: Ability Scores,
Origin-feat, Skill Proficiencies, Tool Proficiency, Equipment.

- **Bibliotheek:** 16 PHB-2024-backgrounds in `bronnen/backgrounds-2024.json` (geëxtraheerd uit
  5etools via `scripts/srd-2024/extract-backgrounds.js`).
- **Server:** `GET /api/progression` vult `backgrounds` aan uit dat bestand als de campagne nog geen
  eigen versie heeft opgeslagen (`PUT` bewaart `body.backgrounds`). Net als de class-seed-fallback.
- **Koppeling:** `playerProfile.background` (op het character sheet — nu een **dropdown** gevoed door
  `progData.backgrounds`, niet meer vrij tekstveld) → matcht fuzzy op de bibliotheek → toont een
  "Background"-sectie in de progressie-tijdlijn (alleen tonen; skills worden níét automatisch gezet).

---

## Level omhoog

Een level-up is **administratie plus een moment**. De administratie loopt via
`POST /characters/:id/level-up` (en `/undo`), de rest is de omslag die de speler
te zien krijgt (`_levelUpCinematic()` in `app.js`) en op het tafelscherm
(`_levelUpDisplay()`).

- **Hoe de HP erbij komt kiest de DM**: `meta.levelup.methodes` is een deel van
  `LEVELUP_METHODES = ['gemiddelde','app','tafel']` — gemiddelde (vast getal),
  in de app rollen, of aan tafel rollen en het getal intikken. Alles uitvinken
  wordt geweigerd: dan kan niemand meer levelen.
- **Wat je erbij krijgt** komt uit `levelupFeatures()` in `render-progressie.js`:
  wat je zelf kiest (ASI, subklasse), wat je krijgt (class features) en wat
  vanzelf meegroeit (spell slots, proficiency bonus, een Hit Die). Species-traits
  hangen aan het **personage**level, niet aan het klasselevel — een Elf die zijn
  level in zijn tweede klasse haalt hoort zijn lineage-spreuk toch te zien.
- **Spreukkeuzes blijven openstaan.** Ga je omhoog en kies je nog geen cantrip,
  dan staat er een gestippelde regel op de Personage-tab tot je het doet
  (`_openSpreukKeuzes()`; tellers uit `bronnen/srd-spreukentellers.json`). Je moet
  immers naar de bibliotheek om te kiezen, en dat is wegnavigeren.
- **Multiclassen gaat langs de DM.** `_multiclassVoorrekenen()` zegt wat er
  gevraagd wordt en wat je hebt, maar blokkeert niets — zelfde regel als bij een
  spreukverzoek. `POST /characters/:id/multiclass-verzoek` → Meesterkamer →
  *Vragen*. Goedgekeurd zet de klasse op het profiel met level **0**; pas bij de
  volgende level-up krijgt hij zijn eerste level. Twee klassen is het maximum —
  een derde kan het datamodel (`class`/`multiKlasse`) niet bijhouden.

> **XP of milestone — `meta.levelup.systeem`.** Bij **milestone** (de standaard)
> gunt de DM een level-up: `groups[gid].levelUpTegoed[charId]`. Bij **xp** wordt
> datzelfde tegoed **verdiend**: `_levelupTegoed()` rekent het uit als het
> verschil tussen `_levelBijXp(dmState.playerXp[charId])` en het huidige level,
> dus er valt niets te gunnen en niets uit de pas te lopen. XP geven gaat met
> `POST /party/xp` (per personage, standaard party-breed, afwezigen overgeslagen)
> — in beeld de **XP**-knop in de regie-balk, die het totaal van het lopende
> gevecht al invult (`GET /encounters/:id/xp`, som van de statblokken × aantal).
> `XP_DREMPELS` in `routes/api.js` is met de hand overgetikt: de Character
> Advancement-tabel is de enige die in géén van de SRD-datasets staat.
> De vraag staat in Instellingen → *Level omhoog* en in het formulier voor een
> nieuwe campagne; niets kiezen is milestone, dus een bestaande campagne merkt er
> niets van.
>
> **De nullijn.** Wie halverwege overstapt heeft spelers mét een level en zónder
> XP — dan staat elke balk op nul en belooft hij een afstand die nergens op
> slaat. Twee dingen daartegen. `GET .../level-up` geeft `xp.scheef` mee (je XP
> ligt onder de drempel van je eigen level) en de balk zegt dat dan hardop in
> plaats van een dode balk te tonen. En `POST /party/xp/nullijn` (DM-only, knop
> in Instellingen → *Level omhoog*, alleen zichtbaar op XP) zet ieders XP op het
> minimum van zijn huidige level. Die **verlaagt nooit** (`Math.max`), dus twee
> keer drukken kan geen kwaad, en hij geeft géén level-up cadeau. Bewust een knop
> en geen automatische migratie bij het omzetten van de instelling: wat de stand
> van vanavond is, is een keuze van de DM en geen gevolg van een vinkje.

> **Exhaustion staat op het personage, niet op de combatant.** Het zat alleen in
> een gevecht (als conditie op een token), terwijl de zes niveaus juist dágen
> meegaan: `dmState.playerExhaustion[charId]` (0–6), te zetten met
> `PUT /characters/:id/exhaustion` (DM-only) en zichtbaar als zes bolletjes onder
> Temporary HP. Een lange rust haalt er één af (`POST /party/long-rest`).
> **Het getal wordt nergens van een worp afgetrokken** — zelfde regel als bij de
> loot-DC: de app zegt wat er geldt, de tafel rolt. Op het **printbare blad**
> staan de zes vakjes niet meer leeg: `vakjes(n, cls, aan)` vult de eerste `aan`
> ervan, want dat blad is de stand aan het eind van een sessie. Speelt de
> campagne op XP, dan staat het aantal punten daar ook in de klasseregel.

---

## Zeldzaamheid (rarity) voor voorwerpen

Veld: `entity.data.rariteit` (NL of EN, genormaliseerd via `_rarityKey()` in render-campagne.js)

| Waarde | CSS data-attribuut | Kleur |
|---|---|---|
| Common / Gewoon | `data-rarity="common"` | grijs |
| Uncommon / Ongewoon | `data-rarity="uncommon"` | groen |
| Rare / Zeldzaam | `data-rarity="rare"` | blauw |
| Very Rare / Zeer zeldzaam | `data-rarity="very-rare"` | paars |
| Legendary / Legendarisch | `data-rarity="legendary"` | goud |

---

## Geld loopt altijd via twee helpers

`_effectiveCurrency(dmState, characterId)` om te lezen en `_deductCurrency(dmState,
characterId, cl)` om te betalen (een negatief bedrag schrijft bij). Staat de
gedeelde beurs van de party aan, dan is dát de portemonnee; anders de eigen.
**Schrijf nooit rechtstreeks in `dmState.playerCurrency`** — twee plekken mogen
dat: de helpers zelf, en `PATCH /player-currency/:id` (dat gaat expliciet over de
eigen beurs).

Ging eerder mis bij de winkel (7 sep) en daarna bij Ursula, De Gock, de
Tweespalt en De Heeren (8 sep): dertien plekken die betaalden uit — en zestien
die meldden over — een zak die het scherm niet toont zodra de gedeelde beurs
aanstaat. Gevolg: geld dat gestrand raakte, en een uitbetaling die nergens
zichtbaar werd. Ook de melding terug (`player:currency-updated` en het
antwoord van de route) hoort `_effectiveCurrency` te gebruiken.

---

## Tegels: het archief als raster dat je openklapt

> **Alle archief-tabbladen zijn tegels** (4 nov 2026): personages, locaties,
> organisaties, voorwerpen, documenten én het bestiarium. Drie
> standen: **dicht** (beeld + naam, raster van 150 px), **open** (2×2, met
> bladen — portret, gegevens, beschrijving, roddels, geheimen — die je met een
> tik omdraait) en **venster** (het vergrootknopje laat het detailvenster uit
> de tegel groeien). `TEGEL_TYPES` in `render-campagne.js` zegt welke tabbladen
> meedoen; `_tegelBladen(type, e)` bepaalt de bladen, en **een leeg blad
> bestaat niet** — een speler ziet dus niet dát er nog iets dicht zit. De
> regels voor wat een speler van roddels en geheimen ziet zijn dezelfde als in
> het venster.
> **Beweging is FLIP met de Web Animations API** (`_flip`): meten, het raster
> opnieuw opbouwen, op `data-sleutel` terugvinden en het verschil terugspelen.
> **Een tegel die groeit of krimpt neemt zijn oude gezicht mee** (`_vorigGezicht`): het vorige element ligt precies op maat
> in het nieuwe en lost onderweg op, dus de plaat groeit door en je ziet geen wissel. `_vensterUitTegel` doet hetzelfde met
> een kopie van de tegel. De maat (`_maat`) wordt vóór de wissel gemeten, want een losgekoppeld element heeft er geen. Buren
> delen `GROEI_MS` en `GROEI_VAART`, en `_meeSchuiven` schuift de pagina tegelijk. Zoek een tegel dus op `data-sleutel` en
> niet op `.tegel--open` alleen: het oude gezicht draagt die klasse nog even.
> Omdraaien is twee kwartslagen `rotateY` met het nieuwe blad ertussen.
> **Het venster krimpt terug** via `window._modalSluitAnimatie`: `closeModal()`
> in `app.js` wacht op die belofte als hij gezet is, en `openModal()` wist hem
> zodra er iets anders in het venster komt (een ander kaartje, de editor).
> **Favorieten** (alleen spelers, `playerProfile.bookmarks`) liggen als stapel
> linksboven (`_stapelHtml`) en waaieren uit tot een eigen rij met een rood
> lint; uitgewaaierd of niet staat in `localStorage` (`stapelUit:<type>`).
> Bij zoeken of filteren ligt de stapel weg. De DM heeft geen favorieten.
> **Tekstbladen zijn dicht perkament**, met het gezicht als klein portret in de
> kop: een gedimde plaat erachter vocht met de tekst.
> **De houding (DM)** zit als knop in de voetbalk van een open tegel
> (`_tegelHoudingKnop`) en opent een verticaal schuifje met de namen van de
> treden — het balkje uit `_houdingBalkHtml`, dus `_houdingZet` werkt
> ongewijzigd (direct zien, na 1,6 s opslaan; de tegel blijft daarna open).
> **Een andere tegel openen sluit de vorige in dezelfde beweging.** Daarbij
> schuift de rest één keer op; een tegel die daardoor naar een andere rij
> overspringt zou schuin over het hele raster vliegen, dus die vervaagt ter
> plekke en verschijnt op zijn nieuwe plek (`overstap` in `_flip`). Nagekeken
> op een tiende van de snelheid (CDP `Animation.setPlaybackRate`).
> **Per kaartsoort** verschilt alleen het gegevensblad (`_tegelGegevens`), de
> ondertitel (`_tegelOndertitel`) en het icoon (`_tegelIcoon`: een locatie
> krijgt dat van haar type, ook als merkje boven de naam). Voorwerpen dragen
> `data-rarity` en de glans, documenten zonder beeld een mini-perkament in hun
> briefstijl (`_tegelPerkament`, met `_knipselLetters` bij knipsel) en een
> extra blad *Tekst* met het perkament zelf — gecodeerd zolang de party hem
> niet kraakte. Badges staan alleen bij personages; elders herhaalden ze een rij.
> **Het bestiarium** heeft een eigen bestand en een eigen venster (het
> statblok), dus de beweging staat op `window`: `_tegelFlip`, `_tegelDraai`
> en `_tegelVensterUit(tegel, open, nogHier)`. Zijn bladen (`_bladen` in
> `render-bestiarium.js`): gegevens (met het kennisniveau voor de DM),
> beschrijving en roddel; de niveauletter hertekent het raster.
> **De spreukenbibliotheek** (5 nov 2026) doet hetzelfde in
> `render-spreuken.js` (`_tegel`, `_bladen`: plaat, gegevens, beschrijving,
> At Higher Levels). Zonder plaat staat de tegel op de **schoolkleur** met het
> schoolteken, en `onload` haalt `no-img` er pas af als de thumbnail er is —
> anders knippert een raster van 500 spreuken zonder plaat. Het venster is
> hier een eigen overlay, dus `_tegelVensterUit` kreeg een vierde argument
> `{venster, waasSel, haak}`: de krimpbeweging komt via `haak` terug en
> `spreuken.close()` wacht erop. De aanvraagknop van de speler zit in de
> voetbalk en houdt klasse en `data-idx` van het oude kaartje, zodat
> `_markAdded`/`_markWachtend` hem gewoon bijwerken. Het oude `_card` blijft
> als terugval zolang `window._tegelFlip` er nog niet is.
> **Valkuil bij het testen:** een verborgen sectie blijft in de DOM staan, dus
> `.tegel--open` vindt ook de open tegel van het vorige tabblad — zoek binnen
> `#section-<type>`.

## Gevangenen: een toestand per party

> **Wie de party vastzet of meesleept** (6 nov 2026).
> `groups[gid].gevangenen[entityId] = { sinds, waar }` — per party, net als
> `deceased`: dezelfde smokkelaar kan bij de ene party in de kelder zitten en
> voor de andere vrij rondlopen. `waar` is een korte aantekening die de spelers
> ook lezen, want het is hún gevangene.
> **DM:** knop *Gevangen* in de DM-rij van het detailvenster (niet bij spelers
> en goden), `window._toggleGevangen` in `render-campagne.js` →
> `PUT /entities/personages/:id/gevangen` met `{gevangen: true|false, waar?,
> groep?}` (standaard de actieve party). **Expliciet aan of uit**, geen
> wisselknop: een dubbele klik of een tweede DM-scherm mag de stand niet
> terugdraaien. Twee gevolgen, die het antwoord meldt: een **medestander** gaat
> van de party af (`wasMedestander`, de client vraagt het eerst), en een
> **verborgen** kaartje wordt **vaag** (`zichtbaarGemaakt`): de party heeft hem
> in handen, dus ze weten dát hij er is, maar naam en gegevens onthult de DM
> zelf. `GET /entities/personages/:id/gevangen` zegt bij welke party's hij zit.
> **Speler:** `GET /party/gevangenen` → de rij *Gevangenen* onder de
> medestanders (`_partyGevangenen` in `app.js`, lui geladen zoals de
> gevallenen). Zelfde zichtbaarheid als elders: verborgen bestaat niet, vaag
> houdt zijn naam maar verliest volk, class en focuspunt (het portret krijgt de
> waas van `_waasVoor`). Een gevangene die intussen dood is staat hier niet.
> Socket `party:gevangenen` ververst alleen die rij; het kaartje gaat via
> `entity:updated`.
> **Op het kaartje:** `_gevangen` (op de drie plekken waar ook `_deceased`
> wordt gezet), een badge *Gevangen* vooraan in `getCardBadges`, en tralies
> over het portret (`.tegel-tralies` / `.party-portrait-tralies`: een
> `repeating-linear-gradient`, geen plaatje). Verwijderen en de prullenbak
> nemen de stand mee. Icoon `columns-4` (Lucide noemt het zelf *prison, jail,
> bars*; `lock` betekent hier al een vergrendeld level). Bewaakt door
> `tests/gevangenen.test.js`.

## Huurlingen: een medestander met een dagloon

> **Wie de party inhuurt, kost geld per nacht** (6 nov 2026).
> `groups[gid].huurlingen[npcId] = { loon, betaler, achterstand, sinds }` — per
> party, `loon` in centelingen. Een **dag is een lange rust** (zelfde klok als de
> rente van de Tweespalt): `_huurlingenLoon()` in `POST /party/long-rest` betaalt
> uit `_effectiveCurrency` van de betaler (of de gedeelde beurs) via
> `_deductCurrency`, nooit onder nul. Te weinig → `achterstand++`; vanaf
> `HUURLING_WIL_WEG` (2) staat `wilWeg`. **Vertrekken gebeurt nooit vanzelf** —
> dat zou een impliciet destructief pad zijn; de DM krijgt een melding
> (`huurlingen:loon`) en een rode rand op de knop, en beslist. De regels komen in
> het rustoverzicht (`gebeurtenissen`).
> Routes (DM): `GET|PUT|DELETE /entities/personages/:id/huurling`,
> `POST …/huurling/betaal` (de hele achterstand of niets) en `…/vertrek` (van de
> party af). Inhuren maakt hem medestander. Het loon is een voorgevuld veld
> (`HUURLING_LOON_STANDAARD` = 2 gouden munten, de PHB-prijs voor een geschoolde
> kracht). `GET /companions` draagt `huurling: {loon, achterstand, wilWeg,
> betalerNaam}`, en het partytabblad zet huurlingen in een eigen rij.
> Client: `window._huurlingOpen` / `_vulHuurling` in `render-campagne.js`.
> `companions:updated` werd al overal uitgestuurd maar niemand luisterde; het
> partytabblad ververst er nu op. Bewaakt door `tests/huurlingen.test.js`.

## Het mooiste moment van de avond

> **Een stemronde aan het eind van de sessie** (6 nov 2026). De DM opent hem in
> de regie-balk (*Stemmen*); elke aanwezige speler stemt op een ander (niet op
> zichzelf), met optioneel één zin waarom. De winnaar krijgt **Heroic
> Inspiration** (`dmState.playerInspiration`, plus `player:inspiration` en
> `badges:updated`), het tafelscherm toont hem (`stemronde:display`, alleen de
> display-room).
> **Anoniem, ook voor de DM.** `groups[gid].stemronde.stemmen[kiezer] = {op,
> reden}` staat op de server — je mag je stem wijzigen — maar geen enkele route
> geeft hem terug: `GET /stemronde` levert alleen het aantal, en de uitslag de
> redenen **geschud** en zonder naam. Een gelijke stand geeft een 409 met de
> gelijken; de DM kiest (`{winnaar}`), de app trekt geen lot. `{annuleer:true}`
> breekt af. Als geheugensteun staan de genadeslagen van vandaag erbij
> (`_stemSuggesties`, uit de gevechtsverslagen).
> Routes: `GET /stemronde`, `POST /stemronde` (DM), `/stemronde/stem` (speler),
> `/stemronde/sluit` (DM). Client: **`public/js/stemronde.js`** (side-effect
> import): venster bij openen, kaart bovenaan het partytabblad
> (`#party-stemronde`), DM-venster en de uitslag op tafel. Valkuil: `requireDM`
> zet `req.role` niet — `_stemGroep` kijkt daarom naar `req.session.role`.
> Iconen `vote` en `trophy` (sprite v=31). Bewaakt door `tests/stemronde.test.js`.

## Kaartjes zijn agnostisch

Een kaartje beschrijft **wát iets is**, niet wanneer het in het verhaal
voorkomt. Er staat dus geen akte, geen hoofdstuk en geen sessienummer op een
personage, locatie, organisatie of voorwerp — en dat hoort ook niet te
gebeuren. Waar iets in het verhaal thuishoort staat aan de **akte**-kant: de
aktevorm, het regie-script (`meta.hoofdstukken[key].script`) en de verhaaltekst
per akte. Andersom mag wél: een akte noemt kaartjes.

Waarom dit een regel is en geen smaak: zodra het aan twee kanten staat lopen ze
uiteen. Bij de documenten gebeurde dat ook — 31 van de 31 hadden een
`hoofdstuk`-veld, 3 stonden in een aktescript, en in één geval noemden die twee
een andere akte. Zie `docs/voorstel-documenten.md`.

---

> **Ook een monster is agnostisch.** Het veld *Akte* (`chapter`) op een monster
> is vervallen — zelfde reden als bij documenten: een kaartje beschrijft wát een
> wezen is, niet wanneer het opduikt. Waar het thuishoort staat nu aan de
> aktekant in `meta.hoofdstukken[key].monsters`, te beheren op het blad
> *Instellingen* van die akte, endpoint `PUT /meta/akte/:key/monsters`.
> De aktefilter in de Meesterkamer leest twee bronnen: die lijst **plus** de
> monsters die in de encounters van die akte staan (`_monstersPerAkte()` in
> `dm-panel.js`). Waarom een eigen lijst en niet puur afleiden: 11 van de 31
> monsters met een akte zaten in géén enkele encounter — troepen die klaarstaan
> maar nog nergens ingepland. Migratie:
> `node scripts/monster-akte-naar-meta.js <campagne> --schrijf` (gedraaid
> 11 sep 2026 op grisburgh en Test; 13 koppelingen overgezet, 18 kwamen al uit
> de encounters, kopieën ernaast als `*.voor-akteveld.<datum>.json`).

## Een document is een kaartje

Sinds 8 sep 2026 is `documenten` het **vijfde entiteitstype**. Daarvoor was het
hetzelfde ding, twee keer gebouwd: eigen opslag (`archief.json.documents`),
eigen zichtbaarheid met eigen woorden (`docStates` + `docVisibility`,
hidden/blurred/revealed), eigen kaart, detailvenster en editor (±615 regels), en
negen eigen routes. Dat is allemaal weg; wat overblijft is
`ENTITY_TYPES` + één `SCHEMA`-blok.

| vroeger | nu |
|---|---|
| `archief.json.documents[]` | `entities.json.documenten[]` (zelfde id, dus het bestand verhuist mee) |
| `tekstContent[id]` | `data.tekst` — de perkamenttekst |
| `type` + `cat` | `data.docType`, met `DOC_TYPE_GROEPEN` als indeling (de oude `cat` is de groep) |
| `npcs/locs/orgs/items/docs` | `links.{personages,locaties,organisaties,voorwerpen,documenten}` |
| `docStates` + `docVisibility` | `groups[gid].visibility` — revealed→visible, blurred→vague |
| `hoofdstuk` op het kaartje | `meta.hoofdstukken[key].documenten` (zie *Kaartjes zijn agnostisch*) |
| `hiddenLinks` | vervallen |
| `icon` (emoji) | vervallen; de app tekent zijn eigen iconen |

- **Wat document-eigen bleef:** de **perkamentweergave** (`renderParchment` in
  `render-campagne.js`, met `---titel---`, `--handtekening--` en `---`), het
  **bestand** (een pdf-scan of geluidsfragment onder het kaartje-id, met
  `_docBestandLaden` in het detailvenster en `_docBestandUpload` in de editor),
  en de **logboekregel + dramatische onthulling** bij het onthullen — die hangt nu
  aan `PUT /entities/documenten/:id/visibility`, en alleen de eerste keer dat het
  document érgens opengaat.
- **De akte noemt het document, niet andersom.** Te beheren op het blad
  *Instellingen* van die akte, endpoint `PUT /meta/akte/:key/documenten`. Het
  Logboek groepeert daarop.
- **Migratie:** `node scripts/documenten-naar-kaartjes.js <campagne> --schrijf`
  (gedraaid op grisburgh 31, prewett 1, Test 1; kopie ernaast).

> **Markdown blijft het opgeslagen formaat; de opmaakbalk heeft een oogje.**
> De vraag "kunnen die velden niet WYSIWYG?" loopt stuk op de opslagkant: de
> tekst in `data.desc` en zijn soortgenoten wordt door **zeven** renderers
> gelezen, waarvan twee op de server (`lib/character-sheet.js` voor het
> printbare blad, `routes/api.js` voor de campagneboek-export). Het formaat
> veranderen raakt die allemaal. En een contenteditable die markdown
> terugschrijft moet het hele dialect lossless kunnen: `**`, `*`, `__`, `~~`,
> `==`, `^smallcaps^`, `{kleur:tekst}`, `#`-koppen, `---`, en vooral
> `[[wikilinks]]` — die renderen als knop mét campagnestatus en moeten er weer
> precies zo uitkomen. Eén fout in die vertaalslag herschrijft bij elke
> opslagbeurt stilletjes andermans tekst.
> Daarom: de textarea blijft de bron, en elke opmaakbalk krijgt een **oogje**
> dat het veld omklapt naar `mdToHtml()` (`window._fmtVoorbeeld`). Kijkstand,
> geen tweede editor — er kan dus niets stuk. Het oogje staat **helemaal
> rechts**, los van de opmaakknoppen: het maakt niets op. In kijkstand wordt het
> een potlood, want een oog dat al open staat zegt niets meer. Sneltoetsen:
> Ctrl+B, Ctrl+I en sinds 11 sep ook Ctrl+U (`window._fmtKey`).
>
> **Statblokvelden hebben dezelfde balk**, met twee verschillen. Er staat een
> knop **`Naam.`** vooraan (`window._fmtStatblokNaam`) die de vorm zet die elk
> trait en elke action heeft: `***Bite.*** …`. En het voorbeeld gebruikt daar
> `window._sbMdBlokHtml` (de render van `render-statblock.js`) in plaats van
> `mdToHtml` — die laatste maakt van `***Naam.***` verkeerd geneste tags
> (`<strong><em>x</strong></em>`). De **monster-editor in de Meesterkamer** had
> als enige nog helemaal geen balk; die leent hem nu via
> `window._fmtToolbarHtml` uit `render-campagne.js`, zodat er geen derde kopie
> bij komt.

> **De brieftekst heeft twee tabbladen: schrijven en kijken.** Het veld
> `type: 'perkament'` krijgt boven het tekstvak *Schrijven* / *Zoals de speler
> het ziet* (`window._perkamentTab`); het voorbeeld draait dezelfde
> `renderParchment()` als het detailvenster en leest de stijl uit de vélden die
> op dat moment in het formulier staan — kies je een ander type of een andere
> briefstijl, dan verandert het voorbeeld mee zonder op te slaan. De
> opmaakbalk verdwijnt in het voorbeeld; knoppen die niets doen horen er niet.
> De drie structuurregels (`---titel---`, `--handtekening--`, `---`) stonden als
> **uitleg onder het veld** — je moest ze dus overtikken. Het zijn nu knoppen op
> de balk (`fmtToolbar(id, { perkament: true })` → `window._fmtStructuur`), die
> de markeerregel invoegen en de regel eronder selecteren.

> **`_beeld` betekent "er is een afbeelding", niet "er is een bestand".**
> `storage.bestandBestaat(id)` kijkt alleen of er iets onder dat id ligt — en
> onder het kaartje-id van een document ligt net zo vaak een **pdf-scan of een
> mp3** (15 van de 31 in Grisburgh). Gevolg: het kaartje zette `no-img` niet en
> reserveerde een leeg beeldvlak, en de onthulling stuurde dat id als `imageId`
> mee, waarna de speler een **gebroken plaatje** in beeld kreeg. Er is nu
> `storage.bestandIsBeeld(id)` (de bestandenindex cachet id → extensie); `_beeld`
> en de `archief:dramaticReveal`-payload gebruiken die. De `<img>` in de
> onthulling heeft daarnaast een `onerror` als vangnet, voor een bestand dat
> later weggehaald is.

> **Een documenttype zegt wat het ís, niet hoe het is opgeslagen.** De groep
> *Geluid* had *Audiofragment* als type — dat is een bestandsformaat: het staat
> al in het bestand eronder, en het kan geen briefstijl kiezen (zie
> `DOC_STIJL_BIJ_TYPE`). Die groep heet nu **Gesproken en gezongen** met **Lied**
> en **Opname**; de zes kaartjes die *Audiofragment* droegen waren in
> werkelijkheid drie liederen en drie voxaalfles-opnames (omgezet 11 sep 2026,
> backup ernaast). Onder Drukwerk kwam **Aanplakbiljet** erbij — het enige type
> dat in het spel steeds terugkwam en er niet stond.

> **Acht briefstijlen, niet één per type.** Zeven van de 22 documenttypes delen
> `drukwerk` en dat is meestal goed — een folder en een catalogus zien er
> hetzelfde uit. Twee gaten waren echt: een **gebed** stond in gewoon oud
> handschrift (nu `gotisch`, de letter die al geladen werd maar alleen als
> krantenkop diende) en een **aanplakbiljet** kreeg krantenkolommen terwijl het
> kort, gecentreerd en van een afstand leesbaar hoort te zijn (nu `aanplak`).
> Beide gebruiken fonts die al in de Google-Fonts-regel stonden, dus het kost
> geen extra verzoek.
> **Bewust géén stijl** voor de groep *Kaarten en tekeningen*: van die vier
> types heeft er in de hele campagne precies één ooit tekst (een blauwdruk).
> Een eigen lettertype bouwen voor één document is werk zonder lezer.

> **Briefstijlen en de brief op ware grootte.** Eén perkamentstijl maakte van een
> brief, een kasboek en een dreigbrief hetzelfde ding, terwijl het type al bekend
> was. `_docStijl(e)` leidt de stijl af uit `data.docType` (`DOC_STIJL_BIJ_TYPE`)
> en `data.briefstijl` overschrijft dat — zo verschillen twee schrijvers
> herkenbaar. De stijl staat als `data-stijl` op het blok, zodat dezelfde
> CSS-regels gelden in het detailvenster én in de vergrote weergave. Fonts komen
> uit de bestaande Google-Fonts-regel in `index.html` (Kalam, Dancing Script,
> Special Elite, UnifrakturMaguntia). **Uitgeknipte krantenletters** zijn geen
> lettertype maar opmaak per teken (`_knipselLetters`): de variatie hangt aan de
> tekencode, niet aan toeval, anders danst de brief bij elke hertekening — en elk
> woord zit in een `.knip-woord` die niet mag afbreken.
>
> **Het bladeren is gratis meegekomen met CSS-kolommen** (`_perkamentGroot`): geef
> het vel een vaste hoogte en breedte, zet `column-fill: auto`, en het aantal
> bladen is de totale breedte gedeeld door één vel. Geen tekst opmeten, geen
> handmatige afbreekpunten. Twee valkuilen: `column-width` neemt **geen
> percentage** (met `100%` valt de kolomindeling stil en wordt de tekst gewoon
> afgeknipt), dus die wordt in pixels gezet zodra het vel gemeten is; en gebruik
> **geen `requestAnimationFrame`** om de overlay te tonen — die staat stil in een
> tabblad dat niet op de voorgrond is.

## Wat een voorwerp is, en wat het doet

`data.itemType` zegt wát het is (badge, icoon, winkelindeling); `data.werking`
zegt wat het **doet** — een JSON-array met `attack`, `defense`, `healing` en/of
`spell`. Die twee lopen in D&D niet gelijk: een Staff kan slaan én spreuken
casten, een Ring kan AC geven, een Wondrous Item kan genezen. De mechanische
velden hingen aan het type en waren daardoor onbereikbaar voor driekwart van de
categorieën (31 Wondrous/Ring/Amulet-kaartjes in deze campagne hadden geen
enkele mechaniek, niet omdat ze niets doen maar omdat het niet kón).

- **Lees het nooit rechtstreeks uit.** `_werkingUit(data)` leidt het af als het
  veld ontbreekt: `damage` → attack (of healing als er "heal" in staat),
  `armorType`/`armorBaseAC` → defense, Scroll of een ingevulde casting time →
  spell. Daardoor is er **niets gemigreerd**: bestaande kaartjes komen goed
  binnen en er wordt pas iets opgeslagen als de DM ze zelf bewaart.
- **Velden hangen aan een werking** met `showWerking: 'attack'` in `SCHEMA`, niet
  meer aan `showFor: ['Weapon']`. `window._werkingBij()` toont en verbergt ze.
- **Het type stelt een werking voor**, meer niet: `ITEM_TYPE_WERKING` vinkt bij
  het kiezen van een type de gebruikelijke werking aan, maar alleen zolang er
  nog niets aanstaat — een bewuste keuze wordt nooit overschreven.
- **Genezing is een eigen veld** (`data.healing`) in plaats van een `damage` waar
  toevallig "heal" in stond. Die oude vorm blijft gelezen worden.

Zie `docs/voorstel-voorwerp-werking.md` voor het hele plan; stap 2 (spells
koppelen in plaats van kopiëren) staat daar nog open.

---

## Exemplaren: één helper, geen tweede kopie

`data.gebruik` zegt of een voorwerp uniek, gedeeld of stapelbaar is; oude
kaartjes hebben in plaats daarvan de losse vinkjes `stapelbaar`/`gedeeld`.
**Lees dat nooit rechtstreeks uit** — gebruik `_gebruikVan(data)` (server,
bovenaan `routes/api.js`) of `_getGebruik(entity)` (client). De winkelroutes
keken naar `data.stapelbaar === 'true'` en zagen een modern stapelbaar kaartje
dus voor uniek aan: je betaalde er drie, kreeg er één, en het voorwerp ging
meteen op uitverkocht. Toekennen loopt via `_eigendomErbij()`, zodat DM-geven,
winkelverkoop en DM-verkoop niet elk hun eigen versie van dezelfde drie regels
houden.

**Geld gaat via `_effectiveCurrency()` en `_deductCurrency()`.** Staat de
gedeelde beurs aan, dan is dát de portemonnee van de party. `POST /shops/:id/koop`
en `/verkoop` keken nog rechtstreeks in `dmState.playerCurrency`, waardoor een
speler met een gedeelde beurs uit zijn eigen zak betaalde terwijl het scherm de
partybeurs toonde — en de opbrengst van een verkoop in een zak verdween die
niemand ziet.

**Hit Dice na een lange rust rondt naar beneden af.** De PHB zegt "half your
total number of them (minimum of 1 die)", en D&D rondt naar beneden tenzij er
iets anders staat. Met `Math.ceil` kreeg een Wizard 5 (5d6) er drie terug in
plaats van twee — elke rust één te veel.

---

## Veelgemaakte fouten

- **Een `--modifier` die hoger in `theme.css` staat dan zijn basisregel doet
  niets.** Gelijke specificiteit → de laatste wint, en dat is dan de basis.
  `theme.css` is 28.000 regels oud gegroeid, dus dit gebeurt echt: het DM-veld
  op de landingspagina (`.landing-pw-input--dm`) en het levelveldje in het
  spreukenboek (`.sb-manage-input--sm`) waren allebei stilletjes uitgeschakeld.
  Schrijf een modifier dus als `.x--y.x--y { … }` of als
  `.ouder .x--y { … }` — niet met `!important`. Een scan die alle gevallen
  vindt staat in de testronde onder *CSS-modifiers*.
- **Een `window`-helper die je vergeet te exporteren faalt stil.** De frontend
  is opgedeeld in modules die elkaar niet importeren; wat ze delen gaat via
  `window`. Vergeet je de regel `window._x = _x`, dan krijg je geen foutmelding:
  met `window._x?.(…)` ervoor valt de aanroep terug op niets, en zonder die `?.`
  doet de knop gewoon niets terwijl de fout in een console staat die niemand
  openheeft. Zo was `window._ursulaVoorspel` er nooit — de enige knop van de
  waarzegger — en viel de woekeraar altijd terug op een kaal getal in
  centelingen omdat `_bedragVeldHtml` en `formatCl` niet aankwamen.
  Bewaakt door `tests/frontend-imports.test.js` (*Gedeelde window-helpers*).
- **`esc()` in een inline handler is niet genoeg.** In `onclick="f('${esc(x)}')"`
  decodeert de browser eerst het attribuut en voert dan de JavaScript uit, dus een
  apostrof sluit de string: "Bigby's Hand" gaf een dode knop, en een personagenaam
  als `x');…;('` werd code in het scherm van de DM. Gebruik **`escArg(x)`** (JS-string
  eerst, dan HTML; elk bestand dat hem gebruikt definieert hem naast zijn `esc`).
  `scripts/onclick-escapen.js` zet ze om, `tests/onclick-escapen.test.js` weigert een
  nieuwe `'${esc(` in een on…-attribuut.
- **Vergeten versie te bumpen** → browser toont oude JS/CSS. Check altijd index.html + app.js imports.
  `node scripts/versies-ophogen.js $(git diff --name-only public/js) --schrijf` hoogt
  de gewijzigde bestanden op én elke importeur die daardoor veranderde, tot en met
  `index.html`.
- **`api.getEntities()` bestaat niet** → gebruik `api.listEntities('personages')` etc.
- **Verbindingen-tab bestaat niet meer.** Koppelingen leg je in de tekst met
  `[[Naam]]`; `mdToHtml()` in `app.js` maakt daar klikbare links van. Het veld
  `entity.links` bestaat nog — kaartjes-preview, zoeken, dashboard en de
  campagneboek-export lezen het — en wordt bij het **uitserveren aangevuld** met
  de `[[ ]]` uit de eigen tekst (`_linksMetTekst()` in `routes/api.js`, met een
  naam→type-index die op mtime cachet). **Aanvullen, niet vervangen**: van de
  1041 handmatig gelegde verbindingen in deze campagne staat maar 40% ook in de
  tekst — puur afleiden zou er 632 wegvagen. Wat opgeslagen is blijft dus staan.
  De editor stuurt `links` niet meer mee bij het opslaan, anders zouden de
  afgeleide verbindingen ongemerkt vastgelegd worden.
- **Personages tussen party's verhuizen** → halve verhuizing. `entity.data.groep`
  is één veld, maar de groep houdt zelf `itemOwners`, `secretReveals`,
  `visibility`, `docVisibility`, `companions`, `itemCharges`, `sharedPurse`,
  `factieZichtbaar`, `voorspellingen`, `dienstenToegang`, `bestiarium` en
  `deceased` bij. Die blijven achter; alleen `playerItems` en `playerCurrency`
  (per characterId) reizen mee. Twee party's samenvoegen kan dus niet zonder die
  velden bewust om te zetten — voorwerpbezit en onthulde geheimen raak je anders
  kwijt.
- **Een eigennaam van Grisburgh in gedeelde code** → een tweede campagne ziet
  hem ook. Munten via `window._muntNamen()` / `storage.MUNT_STANDAARD`,
  plaatsnamen via `window._campagneNaam()`, geen ingebouwde kaart als vangnet.
- **Emoji in HTML-output** → vervang door `icon()`. Emoji zijn onaanvaardbaar in de UI.
  Let ook op `placeholder=""`-attributen: daar kan geen SVG in, dus zet het icoon
  ernaast in plaats van een emoji in de tekst.
- **Een nieuwe CSS-regel bovenin de stylesheet verliest.** `theme.css` is één
  lang bestand en veel basisklassen staan pas op eenvijfde (`.dm-btn-ghost` rond
  regel 5600). Zet je een variant-regel met dezelfde specificiteit *erboven*,
  dan wint de basisklasse op volgorde en zie je niets veranderen. Twee keer
  misgegaan: `.betr-slot--aan` (de knop voor een geheime verbinding stond al
  maanden ongemarkeerd) en `.detail-weapon-tag--attune`. Nieuwe regels dus
  **onderaan** toevoegen, en een variant van een regel met twee klassen
  (`.item-kenmerken-rij--eigenschappen .detail-weapon-tag`) even specifiek maken.
- **Een eigen klassenaam verzinnen voor een dienstscherm → geen opmaak.** Elk
  dienstscherm hoort de gedeelde romp te gebruiken (`herberg-scene` →
  `herberg-content` → `herberg-portrait-round` → `tempel-priester-naam` →
  `herberg-groet`); zie *Dienstschermen — de gedeelde romp*. De woekeraar had
  een eigen `herberg-hero`-structuur bedacht, en die klassen stonden nergens in
  `theme.css`: het scherm stond als kale tekst op de pagina, zonder paneel en
  zonder achtergrond, en niemand zag het omdat er geen foutmelding is. Een scan
  op klassen die de JS gebruikt maar die `theme.css` niet kent brengt dit soort
  gaten boven.
- **Een knop zonder opgemaakte klasse is geen knop.** `theme.css` kent
  duizenden klassen; staat de naam die een element draagt er niet bij, dan
  gebeurt er niets en klaagt er niemand. De ±-knopjes bij *Aantal:* op een
  trait (`.skill-adj-btn`) stonden zo als kale tekens van **9×24 px** in een
  rij die verder wél opgemaakt was — niet te zien als knop, en op een telefoon
  niet te raken. Bewaakt door *Elke knop heeft opmaak* in
  `tests/frontend-imports.test.js`, dat alleen naar `<button>` kijkt: dat is de
  categorie met gevolgen. **Let op bij het schrijven van zo'n bewaker:** strip
  eerst het CSS-commentaar. Een toelichting noemt de klasse waar hij over gaat,
  en dan telt die naam als "bekend" terwijl er geen regel meer staat — de
  kanarie bleef daardoor groen. Zelfde val als bij de bewaker die
  `req.session?.campaignId` weigert.
- **Een klasse die nergens bestaat geeft geen foutmelding.**
  `node scripts/css-nalopen.js` loopt het na, twee kanten op. **`--gaten`** (de
  standaard) zoekt klassen die de code uitstuurt en die `theme.css` niet kent —
  dat is de kant die kapotte schermen vindt, zoals de `herberg-hero` die de
  woekeraar zelf verzon. **`--dood`** zoekt het omgekeerde: wat in de stylesheet
  staat en wat geen renderer meer uitstuurt, de achterblijvers na een
  verbouwing. Tailwind doet niet mee (dat komt van een CDN), dus de gatenkant
  kijkt alleen naar klassen wier eerste lid een voorvoegsel is dat `theme.css`
  zelf gebruikt; samengestelde namen (`best-card-niv--${k}`) tellen als
  gebruikt, want hun staart valt niet te kennen. Gemeten op 25 nov 2026: 161
  gaten, waarvan de meeste JS-haken zijn (een klasse om een veld terug te
  vinden). De echte vondst zat in één cluster van negen — zie hieronder.
- **Eén stand, twee lezers → één helper.** De stand "welke roddels zijn er
  verteld" verhuisde van het kaartje (`data.flavoursUitgesproken`, campagnebreed)
  naar de **party** (`g.flavourReveals`, meegestuurd als `_roddels`). Het
  kaartje in het raster ging mee, het **detailvenster niet** — en dat las dus
  eeuwig een veld dat voor een partystand altijd leeg is. Je klikte op
  *Onthullen*, de server sloeg het netjes op (200), het venster hertekende
  zichzelf en de knop stond er nog precies zo. Nu leest één helper
  (`_roddelStand`) het voor allebei. Verhuist er een stand, zoek dan élke lezer:
  `grep` op de oude veldnaam vindt ze.
- **Lichte tekstkleur in een DM-tab** → onzichtbaar. Alleen de **zijbalk** met de
  tabknoppen is donker; de tab-inhoud en het instellingenvenster zijn licht
  perkament. Gebruik `#3a2410` (als `.dm-input`) voor tekst en `#7a6040` (als
  `.dm-hint`) voor bijschriften. Twee keer misgegaan: de aanwezigheids-chips en
  de loot-regels.
- **`sed` met speciale tekens op de server** → schrijf een tijdelijk .js-bestand en voer dat uit met `node`.
- **DM en speler dezelfde browser** → session cookie gedeeld. Gebruik incognito of ander apparaat voor gelijktijdig testen.
- **Socket-event naar verkeerde campagne** → altijd `io.to(campaignId).emit()`, nooit `io.emit()`.
- **Dangling module-import na een revert** → als een feature wordt teruggedraaid, verwijder óók de `import`-regel in `app.js`. Een import van een verwijderd `.js`-bestand laat de node-server `index.html` (HTML) terugsturen i.p.v. JS → **de hele app.js module-graaf faalt stil** (`window.app` half-geïnitialiseerd, `window.progressie`/andere globals undefined, geen console-error). Symptoom: spelerstab half kapot, sync/handlers werken niet. Zo ging het mis met `glossary.js` (juni 2026): productie bleef werken omdat het oude bestand daar nog stond, maar een verse checkout was stuk.
- **Nieuwe dienst toevoegen → Geluiden-tab meenemen.** Een nieuwe dienst-sectie (zoals herberg/tempel/magizoo) heeft een sfeerloop nodig op vier plekken, anders speelt 'm niet en/of staat de lijst scheef:
  1. `routes/api.js` → `_DIENST_SVC_KEYS` (validator voor `serviceAmbiance`-keys in `PUT /sounds`).
  2. `public/js/app.js` → `_DIENST_AMB_LABELS` (section-key → label; `switchSection` triggert hierop `setServiceAmbiance`).
  3. `public/js/dm-panel.js` → `_DIENSTEN` in `_renderGeluiden` (rij waar de DM de loop instelt).
  4. `public/js/klanken.js` → `LUCHT` (wat de app zelf laat horen zolang er geen bestand is).
  Facties zijn al dynamisch (uit `meta.facties`, key `factie:<id>`); rust-loops zijn vast (`rust-veld|rust-herberg|rust-kort`). Een sectie zonder per-stuk-wisseling (zoals het Facties-overzicht) krijgt géén entry in `_DIENST_AMB_LABELS` — de loop schakelt dan in de open-handler (bv. `_factieOpen`).

---

## Git-conventies

- Branch-prefix voor feature-branches: `claude/<beschrijving>-<id>` (automatisch bij worktrees)
- Cherry-picks van feature-branches: versienummer-conflicten altijd in het voordeel van HEAD (hogere versie wint)
- Commit-berichten: Nederlands, bondige eerste regel + bulleted body
- Co-author tag verplicht: `Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>`

---

## Lokale ontwikkeling

```bash
cd "/Users/alan/Library/Mobile Documents/com~apple~CloudDocs/DnD app/Grisburgh-main"
npm run dev        # node --watch (auto-reload) + DEV_AUTO_DM=1
# → http://localhost:3000
```

> **`npm run dev` logt je automatisch in als DM** — geen wachtwoord nodig. Dit komt door
> `DEV_AUTO_DM=1` in het dev-script (zie `config.js` → `devAutoDM`, middleware in `server.js`).
> Een verse sessie krijgt `role: 'dm'`. **Alleen lokaal:** productie draait via PM2 zonder die
> env-var, dus daar geldt de normale DM-login. Wil je lokaal als speler testen? `window.app.testLogin()`
> zet de rol expliciet op `player` (overschrijft de auto-DM). `npm start` (= `node server.js`) heeft de
> bypass óók niet — gebruik `npm run dev` voor de DM-bypass.

Tests:
```bash
npm test           # Jest (tests/ map)
```

---

## Git push-strategie

**Standaard: push aan het einde van elke werksessie**, niet na elke deploy.
De **server is de bron van waarheid**; `origin/main` is back-up van de lokale main.

```bash
git push origin main
```

Als origin/main afwijkt (bijv. door feature-branches die daar direct gemerged zijn):
gebruik `git push --force-with-lease origin main`. De Facties/feature-commits
blijven beschikbaar via hun eigen branch; ze hoeven niet in main te zitten.

> **Werk-trunk = `main`** (sinds 23 jun 2026). `main` wijst nu naar de live
> productiecode (voorheen branch `claude/mediabibliotheek-herstel`, nu opgeruimd).
> **Tak nieuwe features af van `main`** en deploy via `scp` uit de werkmap.
> De oude, achtergebleven main-lijn (PWA-docs, oudere Facties/Glossary — nooit op
> productie) is gearchiveerd als `main-oud-github` + `main-oud-lokaal` op origin;
> die hoeven niet teruggemerged. Historische context over hoe de mediabibliotheek
> 22 jun stil verloren ging bij een deploy vanuit een oude branch: zie
> [[mediabibliotheek-hersteld-juni-2026]].

---

## Openstaande feature-branches (prioriteitsvolgorde)

Branches op `origin/claude/…` die nog niet gemerged zijn, gesorteerd op aanbevolen volgorde.
Cherry-picken via `git cherry-pick <sha> …` — versienummer-conflicten altijd in het voordeel van HEAD.

| Prioriteit | Branch | Wat zit erin | Reden |
|---|---|---|---|
| 1 | `zoeken-verbeteren` | Diakriet-matching (ë, é…), multi-woord, toetsenbordnav, highlight | Hoge dagelijkse impact, nul DM-configuratie nodig |
| 2 | `status-uitleg` | Statuspictogrammen + tikbare uitleg in personagetabblad | Maakt spelerstab zelfuitleggend |
| 3 | `lightbox-zoom-pan` | Pinch/knop-zoom en pannen in afbeeldingsmodals | Afbeeldingen staan overal; kwaliteitssprong |
| 4 | `speler-data-veiligheid` | Invoerbescherming, per-akte back-ups van spelersdata | Veiligheid voor productie |
| 6 | `glossary-hover-uitleg` | Hover-uitleg bij D&D-termen | Nice-to-have; eerder gerevert, mogelijk instabiel |
| 7 | `dm-npc-generator-LtaPQ` | NPC-generator in DM-paneel | DM-tool, lage spelersprio |
| 8 | `app-feature-exploration-eBRFB` | Almanak, downtime, orakel, weersysteem | Grote features; apart plannen per onderdeel |

De rarity-commits uit `app-feature-exploration` zijn al gemerged.
`dobbelsteen-formules` en `dobbelsteen-voordeel` zijn al gemerged (dice-roller is live).
`grisburgh-code-review-WGRUg` bevat een CODE-REVIEW.md + snapshot-verwijdering — apart beoordelen.

---

## Te testen — wijzigingen vanaf 1 juni 2026

Testlogin: `window.app.testLogin()` → Test McTestface (groep 3, wachtwoord in `CLAUDE.local.md`).

### Diensten-toegang per groep
- [ ] DM-paneel → groepsinstellingen: schakelaar per dienst zichtbaar
- [ ] Dienst op "verborgen" zetten → speler ziet die dienst niet meer
- [ ] Terugzetten → dienst verschijnt weer

### Ursula: voorspelsessie + brief
- [ ] Diensten → Ursula → "Voorspelling vragen": zintuigenformulier verschijnt
- [ ] Vier zintuigen kiezen + bevestigen → voorspelling getoond
- [ ] Berichten-tab: brief van Ursula aanwezig met SVG-iconen (geen emoji)

### Tempel redesign
- [ ] Godlijst: ronde avatars, naam + doméin, eed-badge bij actieve eed
- [ ] Klik op god → interieur met terug-knop, priester-begroeting, Zegening + Eed knoppen
- [ ] Eed-cinema: zwart overlay, typewriter-tekst, bevestigen/annuleren werken
- [ ] Na eed: andere eden geblokkeerd voor deze speler
- [ ] Zegening: betaling + verschijnt in Boedel
- [ ] DM-paneel → tempel: per god imageId / priestImageId / backdropId / priesterGreet instelbaar

### Knapzak
- [ ] Geen "Boedelinventaris"-sectie meer zichtbaar
- [ ] Navigatiepijltjes staan **linksboven en rechtsboven** op het kaartje (niet verticaal gecentreerd)
- [ ] Damage pill klikken → dobbelsteenpaneel opent

### Zeldzaamheid op voorwerpkaartjes
- [ ] Archief → Voorwerpen: gekleurde rand per tier (grijs/groen/blauw/paars/goud)
- [ ] Very Rare + Legendary: permanente gloed + shimmer-animatie
- [ ] Detail-modal: rariteit in bijpassende kleur
- [ ] Boedel-carousel: rariteit-pill zichtbaar (◆ + label + glow voor VR/Leg)

*Testdata: Test McTestface heeft 5 items met elke zeldzaamheid.*

### Skill trees (Progressie-tabblad)
- [ ] Tab "Progressie" zichtbaar tussen Boedel en Spreukenboek
- [ ] Tijdlijn: Wizard-features op juiste levels, Evoker-features met "subklasse"-tag
- [ ] Human soort-traits zichtbaar (Resourceful, Skillful, Versatile)
- [ ] Levels > 7 zijn visueel vergrendeld
- [ ] Alle categorie-iconen zijn SVG (geen emoji)
- [ ] Kaartweergave: schakelbaar, vergrendelde kaartjes hebben slot
- [ ] Favorieten (☆ → ★) bewaard na herladen
- [ ] Feature-detail modal opent bij klikken
- [ ] DM: "✏️ Bewerk"-knop zichtbaar, editor werkt (klasse aanmaken, feature toevoegen, opslaan)

### Keuze-registratie bij features
- [ ] "Ability Score Improvement" in tijdlijn heeft invoerveld "Noteer jouw keuze…"
- [ ] Waarde invullen + verlaten → opgeslagen na herladen
- [ ] Kaartweergave: ingevulde keuze toont als donkere chip op de kaart
- [ ] Detail-modal: "Jouw keuze"-sectie aanwezig
- [ ] Vergrendeld niveau: invoerveld uitgeschakeld (grijs)
