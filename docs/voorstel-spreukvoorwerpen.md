# Voorstel: een spreuk die een voorwerp geeft

*Opgesteld 30 nov 2026. **Herzien dezelfde dag** na drie beslissingen van de DM:
de kaartjes staan gewoon in het archief, spelers kunnen ze niet claimen, en het
krijgen gaat automatisch bij het casten. Daar kwam één eis bij die de vorm
bepaalt: **hoe lang blijft het ding er?** — en de vraag aan tafel stellen bij
het einde van een gevecht en bij een rust. Nog niets gebouwd.*

## Wat er veranderde ten opzichte van de eerste versie

Ik stelde voor de kaartjes **niet** aan te maken maar aan te bieden, omdat
vijftien regels in het archief rommel zijn voor dingen die niemand kan
oproepen. Dat is omgekeerd, en terecht:

- **Twee deuren is omslachtig, en dat is hier al een keer beslist.** Bij de
  oproepbare wezens stond het eerst in twee secties (Heldenboek én archief) en
  het oordeel was *"geen gezeur met twee secties — zet alles maar in het
  bestiarium"*. Dezelfde vraag, dus hetzelfde antwoord: één plek, en dat is het
  archieftabblad Voorwerpen.
- **De rommel-zorg is al opgelost en wel per party.** Een voorwerp-kaartje
  heeft `g.visibility[id]` — verborgen, vaag of zichtbaar, per groep. Een
  Shadow Blade die niemand kan oproepen staat dus op verborgen en bestaat voor
  die party niet; de DM ziet hem altijd. Daar hoefde niets voor bedacht te
  worden.
- **Claimen was de echte zorg, niet de zichtbaarheid.** Dat blijft staan: een
  opgeroepen voorwerp hoort niet in een winkel, niet in een buit-tabel en niet
  in de lootverdeler.

Wat blijft: `data.uitSpreuk` op het voorwerp (één plek, de spreukkant
afgeleid), en de bronlijst met de hand samengesteld, want geen van deze dingen
staat in een voorwerpbron.

## De zeef is scherper geworden: AC, HP of een aantal uses

*Toegevoegd na de tweede ronde.* De vraag is niet "maakt deze spreuk een
ding", maar **geeft een kaartje hier informatie die je anders niet bij de hand
hebt**. Produce Flame en Create Food and Water vallen daarmee af: die zijn niet
spannend genoeg om te casten en er valt niets aan bij te houden. Wat blijft is
wat een **AC**, **HP** of een **telbaar aantal uses** heeft — of iets doet dat
niet in de beschrijving staat.

Die zeef is te meten, en hij geeft een kortere en betere lijst dan de mijne.
Hieronder staat per geval de bewijsregel uit de spreuktekst, zodat de lijst
na te kijken is.

### Haalt de zeef (8)

| | wat de app bijhoudt | uit de tekst |
|---|---|---|
| **Bigby's Hand** (5) | **AC 20** en **HP = jouw maximum** | *"The hand is an object that has AC 20 and Hit Points equal to your Hit Point maximum."* |
| **Unseen Servant** (1) | **AC 10, 1 HP**, Strength 2 | *"It has AC 10, 1 Hit Point, and a Strength of 2, and it can't attack."* |
| **Goodberry** (1) | **10 uses**, elk 1 HP | *"Ten berries appear in your hand… A creature can take a Bonus Action to eat one berry."* |
| **Melf's Minute Meteors** (3) | **6 uses**, 1–2 per Bonus Action | *"You create six tiny meteors in your space."* |
| **Magic Stone** (0) | **3 uses**, 1d6+mod | *"You touch one to three pebbles and imbue them with magic."* |
| **Soul Cage** (6) | **6 uses** | *"You can use a trapped soul up to six times."* |
| **Tenser's Floating Disk** (1) | draagt **500 pond** | *"The disk remains for the duration and can hold up to 500 pounds."* |
| **Drawmij's Instant Summons** (6) | 1 use, 1.000 gp, **en wélk voorwerp erin staat** | *"invisibly inscribes the object's name on the sapphire"* |

Die laatste is het zuiverste geval van "iets dat niet in de beschrijving
staat": welk voorwerp jij op jouw saffier hebt gezet weet de tekst niet — dat
is campagnekennis, en precies waar een kaartje voor is.

**Twee van deze acht had ik in de eerste ronde fout ingedeeld.** Bigby's Hand
stond bij de schadevormen, terwijl de PHB hem letterlijk **"an object"** noemt,
mét AC en HP — het sterkste geval van de hele lijst. En Unseen Servant stond er
helemaal niet in, omdat hij geen "object" zegt. Jouw zeef haalt ze er wel uit;
die van mij niet.

### Grensgeval: de wapens (5)

Shadow Blade, Flame Blade, Spiritual Weapon, Mordenkainen's Sword, Blade of
Disaster. **Geen AC, geen HP, geen uses** — alleen een schaderegel, en die
staat in de beschrijving. Strikt genomen vallen ze dus af.

Het tegenargument, en dit is een keuze van de DM en niet van mij: een
wapenkaartje maakt het ding *bruikbaar* in plaats van leesbaar. De schadepil
rolt, de eigenschappen (Finesse, Light, Thrown 20/60) komen als chips op je
blad, en Spiritual Weapon is de enige van de hele inventarisatie die nú
gespeeld wordt. Dat is gemak, geen informatie — dus het hangt ervan af of dit
tabblad daarvoor bedoeld is.

### Hoort elders (6)

| | waar | waarom |
|---|---|---|
| Animate Objects, Tiny Servant | **bestiarium** | ze maken van een voorwerp een Construct met het **Animated Object**-statblok |
| Phantom Steed, Faithful Hound | **metgezellen** | *"horselike creature"* en *"phantom watchdog"*, met AC en HP |
| Mighty Fortress | **locatie** | blijvend, en hij staat op de kaart |
| Wall of Stone · Ice · Water, Bones of the Earth, Transmute Rock, Prismatic Wall | **terrein in het gevecht** | AC 5–15 en 15–30 HP per paneel: dat zijn dingen op het canvas, geen boedel |

### Valt af (6)

Produce Flame en Create Food and Water (jouw oordeel: niets bij te houden),
Heroes' Feast (het maal zelf heeft niets; de 24 uur Resistance Poison en +2d10
max HP zijn een **buff op het personage**, niet een voorwerp), Fabricate en
Creation (de DM bepaalt wat er gemaakt wordt — dat is gewoon een kaartje zoals
elk ander), en Tasha's Bubbling Cauldron (geeft **potions**, en die zijn al
kaartjes — zes van de veertien in de bron zijn Common of Uncommon).

### Bijvangst: 23 magische voorwerpen die nergens te bereiken zijn

In `spells-2024.json` staan **23 regels die geen spreuk zijn** maar een
magisch voorwerp: level 0, geen class, geen casting time, en een beschrijving
die begint met `#Wondrous item, #Rare (requires attunement)`. Feather Token,
Everbright Lantern, Keycharm, Armblade, Living Armor, Docent. Ze hebben
`school: {name: ""}`, en `_load()` in render-spreuken.js zeeft daarop — dus de
bibliotheek toont ze **terecht niet**; daar is niets stuk.

Maar ze staan ook in **geen van de twee voorwerpbronnen** (0 van 333 mundane,
0 van 757 magische), dus ze zijn nergens in de app te bereiken: 23 complete
magische voorwerpen met rariteit, attunement en tekst, onzichtbaar. Dat is een
eigen klusje — ze horen bij de **presets** van de voorwerp-editor, niet bij dit
voorstel — maar het is gratis: naam, type en rariteit staan er al in.

## De inventarisatie (eerste ronde, met één correctie)

Van de 544 spreuken komen er 107 door een zeef op *create / conjure / appears
in your hand*; wat daarvan een ding is dat je kunt pakken, dragen, hanteren,
opeten of achterlaten zijn er **30**. Vier groepen:

**1. Een ding voor de boedel (8).** Goodberry (tien bessen, 1 HP elk, 24 u),
Magic Stone (1–3 kiezels, 1d6+mod, bereik 60 ft), Create Food and Water,
Heroes' Feast (24 u Resistance Poison, Immunity Frightened, +2d10 max HP),
Creation, Fabricate (**blijvend**), Tasha's Bubbling Cauldron,
Drawmij's Instant Summons (een saffier van 1.000+ gp).

**2. Een wapen dat je hanteert (7).** Shadow Blade 2d8 Psychic
(Finesse/Light/Thrown 20/60), Flame Blade 3d6 Fire, Spiritual Weapon 1d8 Force
(**de enige die nu gespeeld wordt**), Produce Flame 1d8 Fire, Melf's Minute
Meteors 2d6 ×6, Mordenkainen's Sword 4d12 Force, Blade of Disaster 4d12 Force
(crit op 18+).

**3. Een bouwwerk (6) — geen voorwerp.** Tiny Hut, Magnificent Mansion, Rope
Trick, Wall of Stone, Tenser's Floating Disk (draagt 500 pond), Mighty Fortress
— die laatste is blijvend en staat op de kaart, dus een **locatie**-kaartje.

**4. Een merkteken op iets dat al bestaat (7) — geen nieuw kaartje.**
Shillelagh, Continual Flame, Glyph of Warding, Arcane Lock, Magic Mouth,
Illusory Script, Snare.

**Correctie:** *Phantom Steed* en *Mordenkainen's Faithful Hound* stonden bij
de bouwwerken, maar de tekst zegt "a Large, quasi-real, **horselike
creature**" en "a phantom **watchdog**" — met AC en HP. Dat zijn metgezellen en
ze horen in `bronnen/metgezellen.json`, dus in het bestiarium, net als de
andere vijftien. Phantom Steed laat bovendien zien dat één spreuk beide kan
geven: hij levert het ros **en** zadel, bit en teugels, en die verdwijnen in
rook als ze meer dan 3 meter van het dier komen.

**Vijftien verdienen een voorwerp-kaartje** (8 + 7), één een locatie-kaartje,
twee gaan naar de summons, en twaalf horen nergens.

## Hoe lang blijft het er? — gemeten

### De duur staat in de bron en is machinaal te lezen

Over 544 spreuken staan er **36 verschillende** `duration`-waarden, met alleen
schrijfwijze-ruis ("8 Hours", "Concentration up to 10 minutes",
"Concentration, up to1 minute", "Until Dispelled"). Dat is met één kleine
parser te doen, in dezelfde geest als `lib/materiaal.js`, dat nu al uit de
tekst haalt wát een spreuk aan materiaal kost en of het verbruikt wordt.

**Rekeneenheid: de ronde, niet de turn.** Een *ronde* is de zes seconden waarin
iedereen één keer aan zet is geweest; een *turn* is de beurt van één
deelnemer. Er zitten dus zoveel turns in een ronde als er deelnemers zijn —
zou de app turns tellen, dan is elke duur een factor zes tot acht te kort. De
app heeft de juiste teller al: `combat.round`, en `_aftellenTik()` is het
bestaande voorbeeld van iets dat per nieuwe ronde één omlaag gaat (het
aftellen van een omgevingseffect).

    1 ronde = 6 s · 1 minuut = 10 rondes · 10 minuten = 100 · 1 uur = 600

### Negen van de vijftien leven en sterven binnen één gevecht

| duur | hoeveel | wie |
|---|---|---|
| ≤ 10 minuten (≤ 100 rondes) | **9** | Magic Stone, Cauldron, Shadow Blade, Flame Blade, Spiritual Weapon, Produce Flame, Minute Meteors, Mordenkainen's Sword, Blade of Disaster |
| langer of onbepaald | **6** | Goodberry (24 u), Create Food and Water (24 u), Heroes' Feast (24 u), Creation (per materiaal), Fabricate (blijvend), Instant Summons (tot opheffing) |

Dat is de belangrijkste uitkomst: **de rondeteller in het gevecht doet het
meeste werk**, en de rustmomenten doen de rest. Vijf van die negen hangen
bovendien aan **Concentration** (Shadow Blade, Spiritual Weapon, Minute
Meteors, Mordenkainen's Sword, Blade of Disaster) — en dat is in een gevecht de
échte klok: gaat de concentratie eraf, dan is het ding weg, ook in ronde twee.
De app heeft daar al een conditie voor.

### Buiten een gevecht is er geen klok — dus twee eerlijke grenzen

De app weet niet hoeveel tijd er aan tafel verstrijkt. Wat hij wél weet is dat
een **korte rust een uur** is en een **lange rust acht uur**. Daaruit volgt
een regel die niets hoeft te raden:

- duur ≤ 1 uur → een **korte** rust maakt er zeker een einde aan;
- duur ≤ 8 uur → een **lange** rust zeker;
- langer dan dat, of "Special", of blijvend → **de app weet het niet** en zegt
  dat ook. Goodberry houdt 24 uur en overleeft dus één lange rust; of er
  drie nachten voorbij zijn weet alleen de tafel.

### De valkuil: de duur van de spreuk is niet de duur van het ding

Dit is het punt waarop een naïeve koppeling fout gaat, en het is te meten:
**Find Familiar heeft duur "Instantaneous"**, maar de familiar blijft tot je
hem wegstuurt of hij op 0 HP valt. Hetzelfde bij Find Greater Steed en Animate
Dead. En Create Food and Water is "Instantaneous" terwijl het voedsel na 24 uur
bederft — dat staat in de lópende tekst, niet in het duurveld.

Dus: **de afleiding is een voorstel, nooit de waarheid.** Zelfde huisregel als
overal in deze app — voorrekenen, niet vaststellen. Het veld dat de DM mag
overschrijven bestaat al.

### En dat veld is nu leeg — dat is het argument om het af te leiden

Een metgezel heeft al een duurveld: `meta.naslagkaarten['metgezel:<naam>']
.verdwijnt`, met twee waarden (`rust`, `gevecht`), en het is al aan **beide**
momenten gedrukt — `_summonsOpruimen(dmState, 'rust')` in de lange rust en
`_summonsOpruimen(dmState, 'gevecht')` bij `DELETE /combat`, één functie, twee
aanroepers. Gemeten op productie:

| | |
|---|---|
| naslagkaarten voor een metgezel | **1** van de 25 |
| daarvan met een ingevulde `verdwijnt` | **0** |
| metgezellen die uit een spreuk met een leesbare duur komen | **15** van de 25 |
| de andere tien | een class feature, die helemaal geen duurveld heeft |

De machinerie staat er dus, hij is aangesloten, en hij heeft **geen data** —
want niemand vult vijfentwintig kaartjes met de hand in. Twaalf van die vijftien
zijn "Concentration, up to 1 hour", en dat is iets anders dan "tot je lange
rust": met de huidige twee waarden valt het niet eens goed op te schrijven.

## Het ontwerp

### Eén lijst, twee soorten

Een voorwerp en een summon stellen dezelfde vraag — *hoe lang blijf je?* — dus
ze horen door één functie opgeruimd te worden. `_summonsOpruimen` wordt
`_oproepOpruimen(dmState, wanneer)` en kijkt naar beide: de summons in
`dmState.playerSummons` en de opgeroepen voorwerpen. Eén lijst, één vraag, twee
soorten regels.

### Waar de stand van een opgeroepen voorwerp staat

Het bezit zelf blijft waar bezit hoort: `groups[gid].itemOwners`. Daarnaast één
zusje van de maps die daar al naast liggen (`itemCharges`, `itemMaxCharges`):

    groups[gid].itemVervalt[charId][itemId] = {
      uitSpreuk: 'Shadow Blade',
      rondes: 10,            // null buiten een gevecht
      concentratie: true,
      tot: 'gevecht',        // of rust | korte-rust | opheffing | altijd | dm
      startRonde: 3,         // combat.round bij het casten
      rustStand: 41,         // g.rustTellers.long bij het casten
    }

**Let op de opruimplicht.** "Een kaartje verwijderen laat niets achter" —
`itemOwners`, `itemCharges`, `itemMaxCharges`, `flavourReveals` en `tierStand`
gaan al mee bij het verwijderen van een kaartje en bij het opruimen van een
party, en `scripts/wezen-opruimen.js` kent diezelfde lijst. `itemVervalt` moet
op alle drie die plekken erbij, anders ligt er over een maand een vervaldatum
voor een voorwerp dat niet meer bestaat.

### Het krijgen gaat automatisch bij het casten — met één gat

De app weet wanneer er gecast wordt: **een slot afvinken ís casten**, en dat
loopt al langs de server (`POST /player-spells/:c/:idx/materiaal`, de route die
nu het materiaal afboekt). Daar hangt het geven van het voorwerp dus aan: het
kaartje komt in de boedel met zijn vervalregel erbij.

Het gat: **twee van de vijftien zijn cantrips** (Magic Stone, Produce Flame) en
die gaan nooit langs een slot. Die hebben een eigen knop nodig op de spreuk —
niet erg, want dat blok komt er toch (zie hieronder), en een cantrip casten is
sowieso iets wat de app nu nergens registreert.

### De vraag aan tafel, op drie momenten

Twee momenten hebben al een haak; de korte rust niet.

| moment | haak | nu |
|---|---|---|
| einde gevecht | `DELETE /combat` → `_afloopVan` → `gevecht:afloop` naar het tafelscherm | ruimt **stil** op |
| lange rust | `POST /party/long-rest` | ruimt **stil** op, en zet `oud` op de rest |
| korte rust | `POST /party/short-rest` | doet er niets aan |

De afloop van een gevecht geeft al een samenvatting (rondes, minuten, wie viel,
wie opstond) en daarna de buit. Daar past dit precies tussen, en het wordt een
**vraag met een voorgevuld antwoord** — zoals de DM bij een omgevingseffect per
doel aantikt wat er gebeurde, en zoals de lootverdeling eerst bijgesteld en
dan onthuld wordt:

- wat de app **zeker** weet (de rondes zijn om, de concentratie is eraf, duur
  korter dan de rust) staat **voorgevinkt op "verdwijnt"**, met de reden
  erachter: *"Shadow Blade — 10 rondes om"*;
- wat hij **niet** kan weten staat **niet** voorgevinkt, ook met de reden:
  *"Goodberry — 24 uur, en hoeveel tijd er omging weet ik niet"*;
- één knop eronder. De DM tekent af.

Wie wat ziet volgt de bestaande verdeling: de **speler** ziet in zijn eigen
scherm alleen zijn eigen regels (hij heeft het opgeroepen, dus hij mag het ook
zelf wegsturen — net als bij een summon); de **DM** ziet de hele party in zijn
paneel; het **tafelscherm** krijgt het als regel in de afloop, zonder knoppen.

Een lijst waarin alles voor de hand ligt is erger dan geen lijst, dus de vraag
komt alleen als er iets op staat — en bij een gevecht waarin niemand iets
opriep komt er niets.

### Op de spreuk zelf

Eén blok met de twee helften naast elkaar, want ze stellen dezelfde vraag:
**wat kost deze spreuk aan spullen** (dat weet de app al — Heroes' Feast 1.000
fl verbruikt, Continual Flame 50 fl verbruikt, Instant Summons 1.000 fl,
Mordenkainen's Sword 250 fl) en **wat geeft hij** (2d8 Psychic,
Finesse/Light/Thrown, tien bessen van 1 HP, en hoe lang). Die getallen staan nu
alleen in de lopende tekst, en dat is precies wat je midden in een gevecht niet
wil lezen.

## Wat we niet moeten doen

- **Turns tellen.** Zie boven: dat is per ronde een factor zes tot acht mis.
- **De afgeleide duur als waarheid behandelen.** Find Familiar is
  "Instantaneous" en blijft maanden.
- **Stil opruimen** — ook niet als de app het zeker weet. Dat is wat er nu
  gebeurt, en het is precies waar de vraag voor bedoeld is.
- **De mechaniek uitvoeren.** Geen HP optellen bij het eten van een bes, geen
  aanvalsworp voor een Flame Blade. De app zegt het getal, de tafel rolt.
- **De groepen 3 en 4 erin trekken.** Een dome is geen voorwerp, en Shillelagh
  is de knuppel die je al hebt.
- **Een duur op het voorwerp-kaartje zetten.** Die hoort bij de spreuk die het
  oproept, niet bij het ding — hetzelfde kaartje kan via Creation een week
  bestaan en via Fabricate voor altijd.

## Volgorde

1. ~~**De duur leesbaar maken** (`lib/spreukduur.js`)~~ — **gebouwd, 30 nov.**
   36 schrijfwijzen → rondes, Concentration en tot wanneer; 521 van de 544
   spreuken geven een uitkomst, en de 23 die dat niet doen zijn precies de
   magische voorwerpen zonder duurveld. De enige echte onbekende is "Special"
   (Creation), en dat is eerlijk: die duur hangt van het materiaal af.
   `overleeftRust()` zegt alleen *zeker weg*, nooit *zeker nog er*.
   Bewaakt door `tests/spreukduur.test.js` (11 toetsen op de échte bron, acht
   kanaries nagelopen). Twee kanaries gingen eerst níét af, en dat betekende
   hier geen zwakke toets maar **twee regels code die niets deden** — een
   normalisatie van "up to1" waar de getalregex toch al langs liep, en een
   uitstap op "tot opheffing" die onbereikbaar was. Beide eruit.
2. ~~**Het blok op de spreuk**~~ — **gebouwd, 30 nov.** *Wat je krijgt* onder de
   eigenschappen, met de velden die er zijn en de duur eronder;
   `bronnen/spreukvoorwerpen.json` (13 regels, met de hand) is de enige bron van
   de koppeling en `lib/bronnen.js` hangt hem aan de spreuk als `_voorwerp`,
   net zoals `_metgezel` al ging. **Wat het kost staat er bewust níét in**: dat
   staat al in de Components-regel erboven, mét bedrag en of de spreuk het
   verbruikt. De **duur gaat bij élke spreuk mee** (523 van de 524 hadden hem
   nodig van niemand, maar hij kost niets en de metgezellen hebben hem straks
   net zo hard nodig). Bewaakt door `tests/spreukvoorwerpen.test.js` (18),
   zestien kanaries nagelopen.
   **Eén gat zat erin en is dicht:** een eigen spreuk komt uit `spells.json` en
   gaat niet langs `bronVoor`, dus Grisburghs eigen *Virtue* ("1 round") was op
   productie de enige van de 524 zonder duur — en Sharari kent hem. `duurVoor()`
   is nu de ene plek die weet hoe `_duur` eruitziet, en de route voor eigen
   spreuken gebruikt hem ook. Getoetst met een écht verzoek, niet met een regex:
   een helper toetsen zegt niets over wie hem aanroept.
3. ~~**De kaartjes met `uitSpreuk`**~~ — **gebouwd, 30 nov.** Dertien kaartjes
   in het archieftabblad Voorwerpen (`scripts/spreukvoorwerpen-naar-kaartjes.js`,
   proefronde eerst, kopie ernaast). Drie velden kwamen erbij op een
   voorwerpkaartje: **`uitSpreuk`** (de index van de spreuk, met een zoekbare
   kiezer die naam → index oplost), en **`eigenAC` / `eigenHP`** — de AC en HP
   van het *ding zelf*, want `armorBaseAC` is wat een harnas jóu geeft. Zonder
   die twee was het kaartje van Bigby's Hand een lege huls.
   **Drie gevolgen, en één onderscheid dat onderweg boven kwam.** Een opgeroepen
   voorwerp is niet te verkopen (de server weigert het met reden *Opgeroepen*)
   en `_kiesWillekeurigVoorwerp` laat het uit elke schatkist. **Ruilen staat
   los**: Goodberry zegt "A creature can take a Bonus Action to eat one berry"
   en Magic Stone "if someone else attacks with the pebble", dus die twee mag
   je uitdelen; de andere elf niet. En de **saffier van Instant Summons** is
   geen opgeroepen ding maar een gekochte component (1.000 gp) — die krijgt
   `ontstaat: 'component'`, een prijs, en de koppeling via het bestaande
   `spellIndexes`, dus hij blijft gewoon te verkopen.
   Bewaakt door `tests/spreukvoorwerp-kaartjes.test.js` (13), elf kanaries.
   **Bijvangst:** drie plekken tekenden een spreukchip met de index erin
   ("bigby s hand", want de apostrof wordt een streepje). Eén helper
   (`_spreuknamenBijwerken`) haalt nu voor alle drie de echte naam op.
4. ~~**Automatisch krijgen bij het casten**~~ — **gebouwd, 30 nov.** De haak is
   de **open bladzijde** in het spreukenboek: een bolletje hoort bij een
   *level*, niet bij een spreuk, dus alleen daar weet de app wélke spreuk je
   cast (zo doet `_sbMateriaalBijCast` het ook). Afvinken geeft het voorwerp,
   loslaten niet. Een cantrip gaat nooit langs een slot en heeft dus een eigen
   knop — dat is er nog maar één (Magic Stone), want Produce Flame viel af.
   Beide gaan door één route (`POST /characters/:id/oproepen`).
   De **vervalregel wordt bij het geven geschreven**, niet later: een voorwerp
   zonder einddatum in de boedel is afval dat niemand meer kan opruimen.
   `groups[gid].itemVervalt[charId][itemId]` is het zusje van `itemCharges`, en
   hij is meegenomen in de prullenbak, de undo, de verwijderroute en
   `scripts/wezen-opruimen.js`.
   **Twee dingen kwamen pas door op productie te meten:**
   - Het voorwerp belandde netjes in `itemOwners` maar **verscheen niet in de
     boedel**: die toont alleen kaartjes die de party mág zien. Het kaartje
     wordt nu zichtbaar op het moment dat iemand het oproept — precies genoeg,
     en een party die het nooit cast ziet het nooit.
   - En een **bestaande fout** die hier niets met opzet mee te maken had: de
     bibliotheek levert `school` als object en zo kwam hij in een spelersboek;
     `_sbSchoolLabel` deed daar `charAt(0)` op en gooide, waardoor het **hele**
     spreukenboek niet meer tekende. Negen regels op productie, waarvan zeven
     van Rafaël: zijn complete boek, en niemand had het gemeld — je ziet alleen
     een leeg boek. Lezer, schrijver en de bestaande regels zijn recht
     (`scripts/spreukschool-rechttrekken.js`).
   Bewaakt door `tests/oproepen.test.js` (13) en `tests/spreukschool.test.js`
   (9), in totaal drieëntwintig kanaries.
5. ~~**De rondeteller**~~ en 6. ~~**de vraag op de drie momenten**~~ —
   **gebouwd, 30 nov**, en samen, want een vervaldatum zonder vraag is precies
   de stille opruiming die we niet wilden.
   De teller hangt aan `PUT /combat` naast `_aftellenTik`: bij een nieuwe ronde
   één omlaag, nooit onder nul, en buiten een gevecht niet — daar is geen klok.
   `_oproepVervallen(dmState, wanneer)` is **één lijst voor beide soorten** en
   **wist niets**: hij zegt wat er aan toe is, met de reden, en of de app het
   **zeker** weet. `_oproepWeghalen` voert door wat is aangetikt, inclusief het
   bezit, de charges en bij een stapel de hele stapel.
   Het venster (`window._vervalVraag`) is één venster voor de drie momenten,
   met voorgevinkt wat zeker is. De **korte rust** had eerder helemaal geen
   opruimmoment; nu wel.
   `_summonsOpruimen` is daarmee weg: hij ruimde stil op, had geen aanroepers
   meer, en een duplicaat van deze lijst zou uiteen gaan lopen.
   Bewaakt door `tests/oproep-verval.test.js` (16, met echte verzoeken) en
   `tests/verval-vraag.test.js` (8), samen vijfentwintig kanaries.

Stap 1 en 2 zijn klein, raken niets en leveren meteen iets op. Stap 5 en 6 zijn
het echte werk en horen bij elkaar: een vervaldatum zonder vraag is de stille
opruiming die we juist niet willen.
