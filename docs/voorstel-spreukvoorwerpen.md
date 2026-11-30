# Voorstel: een spreuk die een voorwerp geeft

*Opgesteld 30 nov 2026, op verzoek. Nog niets gebouwd — dit is de
inventarisatie en de afweging. De summons-kant (`bronnen/metgezellen.json` +
`scripts/oproepbaren-naar-bestiarium.js`) is het sjabloon waar dit naast gaat
liggen.*

## Wat er geteld is

| | |
|---|---|
| spreuken in `bronnen/spells-2024.json` | **544** |
| kandidaten op "create / conjure / appears in your hand" | **107** |
| wat daarvan werkelijk een *ding* is | **30** |
| daarvan in een boek van een speler | **1** (Spiritual Weapon, Sharari Duskwalker) |
| spreuken in alle zeven spelersboeken samen | 81 |
| voorwerp-kaartjes in Grisburgh | 285, waarvan **0** met een spreukverwijzing |
| voorkomend in `srd-items.json` (333) of `srd-magic-items.json` (757) | **0 van de 30** |

Die 107 zijn voor het grootste deel een wolk, een aura, een illusie, een
sensor of een schadevorm. Fog Cloud "creëert" iets, maar je houdt het niet
vast. De zeef die overblijft is: **kun je het pakken, dragen, hanteren,
opeten of achterlaten?**

Dat laatste cijfer is het belangrijkste: deze dingen staan in geen enkele
voorwerpbron. De presets zijn spullen die je *vindt of koopt*; een
opgeroepen voorwerp bestaat alleen in de spreuktekst. Er valt hier dus niets
te importeren — het is handwerk, net als `bronnen/metgezellen.json`, dat ook
met de hand is samengesteld.

## De inventarisatie — vier groepen

Ingedeeld naar **wat de app ermee zou moeten doen**, niet naar school of
niveau. Dat is dezelfde vraag als bij de metgezellen: een summon kreeg een
plek in het bestiarium omdat hij een statblok heeft. Hier verschilt het per
groep, en dat is precies waarom één antwoord niet werkt.

### 1. Een ding dat in de boedel kan liggen (8)

Hier past het voorwerp-kaartje **precies** op wat de app al kan.

| Spreuk | Wat je krijgt | Welke velden |
|---|---|---|
| **Goodberry** (1, 24 u) | tien bessen, elk 1 HP en een dag voedsel | `healing: 1`, `gebruik: stapelbaar` (10), `verbruikt` |
| **Magic Stone** (0, 1 min) | één tot drie kiezels, 1d6 + mod bludgeoning, bereik 60 ft | `damage`, `props: Thrown`, stapelbaar (3) |
| **Create Food and Water** (3) | 45 pond voedsel, 30 gallon water; bederft na 24 u | voedsel, geen mechaniek |
| **Heroes' Feast** (6) | een maal voor twaalf; 24 u Resistance Poison, Immunity Frightened, +2d10 max HP | `buffLabel`/`buffDesc`, `tempHp`-achtig |
| **Creation** (5, duur per materiaal) | één voorwerp tot 5 ft, plantaardig of mineraal | de DM maakt het kaartje voor wát er gemaakt is |
| **Fabricate** (4, blijvend) | een voorwerp uit grondstof — **permanent** | idem, en dit is gewoon loot |
| **Tasha's Bubbling Cauldron** (6, 10 min) | een ketel die Common/Uncommon potions uitgeeft | **wijst naar bestaande potion-kaartjes** |
| **Drawmij's Instant Summons** (6) | een beschreven saffier van 1.000+ gp | een kaartje dat de DM hóórt bij te houden |

De Cauldron is de leerzame: die hoeft **geen eigen kaartje**. Hij geeft
potions, en die zijn al kaartjes — zes van de veertien Potions in
`srd-magic-items.json` zijn Common of Uncommon. Eén nieuw kaartje zou hier
dus juist fout zijn.

### 2. Een wapen dat je hanteert (7)

Allemaal een schaderegel plus eigenschappen — en de app heeft daar een
wapenkaartje voor, met de chip-picker voor properties en een schadepil die je
kunt rollen.

| Spreuk | Schade | Eigenschappen |
|---|---|---|
| **Shadow Blade** (2) | 2d8 Psychic | Finesse, Light, Thrown (20/60); advantage in schemer |
| **Flame Blade** (2, 10 min) | 3d6 Fire + mod | scimitar-formaat, licht in 10 ft |
| **Spiritual Weapon** (2) | 1d8 Force + mod | zweeft, Bonus Action — **de enige die nú gespeeld wordt** |
| **Produce Flame** (0, 10 min) | 1d8 Fire | licht in 20 ft, te gooien tot 60 ft |
| **Melf's Minute Meteors** (3) | 2d6 per meteoor | zes stuks, één of twee per Bonus Action |
| **Mordenkainen's Sword** (7) | 4d12 Force + mod | zweeft, Bonus Action |
| **Blade of Disaster** (9) | 4d12 Force | crit op 18+, twee aanvallen |

### 3. Een bouwwerk of vervoermiddel (8) — géén voorwerp

Leomund's Tiny Hut, Mordenkainen's Magnificent Mansion, Mighty Fortress,
Rope Trick, Wall of Stone, Phantom Steed, Mordenkainen's Faithful Hound,
Tenser's Floating Disk.

Een kaartje zou hier **liegen**: je draagt het niet, het heeft geen schade,
geen charges en geen gewicht. Twee horen ergens anders thuis:

- **Mighty Fortress** is blijvend en heeft een plek op de kaart — dat is een
  **locatie-kaartje**, niet een voorwerp.
- **Faithful Hound** en **Phantom Steed** zijn metgezellen; die horen bij de
  bestaande summons-machinerie, niet hier.
- **Tenser's Floating Disk** is het enige grensgeval dat iets meetbaars heeft:
  hij draagt 500 pond. Dat is een lastdier, geen voorwerp.

### 4. Een merkteken op een voorwerp dat al bestaat (7) — géén nieuw kaartje

Shillelagh, Continual Flame, Glyph of Warding, Arcane Lock, Magic Mouth,
Illusory Script, Snare.

Deze maken niets; ze doen iets **met** een knuppel, een deur, een touw dat er
al ligt. Shillelagh verandert de schadedobbel van je eigen Club — dat hoort
als aantekening op dát kaartje, of nergens. Een tweede kaartje "Shillelagh"
naast je Quarterstaff zou betekenen dat je twee wapens hebt.

**Van de dertig verdienen er dus vijftien een kaartje** (8 + 7), één een
locatie-kaartje, twee horen bij de summons, en twaalf horen nergens.

## Hoe we het zouden doen

### Eén veld, één richting, de andere kant afgeleid

De app heeft hier een huisregel voor, en die geldt hier net zo goed: *één
plek, twee kanten*. Zoals `data.betrokkenen` op één kaartje staat en
`_hoortBij` de andere kant afleidt, en zoals `data.metgezel` op een
**voorwerp** staat dat een metgezel oproept.

Dus: **`data.uitSpreuk` op het voorwerp-kaartje** — welke spreuk dit ding
oproept. Niet een veld op de spreuk, om twee redenen. De spreuken komen uit
gedeelde broncode die élke campagne krijgt, en wélk kaartje bij een spreuk
hoort is een keuze van déze DM. En een tweede lijst die hetzelfde moet zeggen
loopt vroeg of laat uiteen — dat is bij de documenten en de monster-aktes al
een keer gebeurd.

Op de spreukpagina komt die kant er dan **afgeleid** bij, met een index die op
mtime cachet, net als `_betrokkenIndex`.

### Niet vijftien kaartjes aanmaken, maar aanbieden

Dit is de kern van de afweging, en het cijfer dat hem beslist is **1 van de
30**. Vijftien kaartjes in de voorwerpenbak zetten betekent vijftien regels
in het archieftabblad, in het zoeken, in de Markt-zoekopdracht en in elke
"wie heeft dit"-weergave — voor dingen die niemand in deze campagne kan
oproepen. De campagne heeft al 285 voorwerp-kaartjes.

De weg die het Heldenboek bij de Familiars al insloeg past hier precies:
**de bron biedt aan, de DM laadt in.** Daar werd *Laad in het bestiarium* de
hoofdhandeling, met een **+** naast elke gedaante die we kennen. Hier dus:

1. `bronnen/spreukvoorwerpen.json`, met de hand samengesteld in exact de vorm
   van `metgezellen.json` (`naam`, `geeft` = de spreuknaam, `soort`, plus de
   velden die ons kaartje al kent: `damage`, `healing`, `props`, `gebruik`,
   `aantal`, `duur`). Vijftien regels.
2. Op de spreuk zelf een blok **Dit geeft je een voorwerp** met de getallen —
   zichtbaar voor speler én DM, want dit is juist wat je aan tafel opzoekt.
   Dat alleen al is winst, ook bij één gespeelde spreuk.
3. Voor de DM een **+ Maak het kaartje**, die het voorwerp aanmaakt met de
   velden voorgevuld en `uitSpreuk` gezet. Staat het er al, dan springt hij
   erheen in plaats van een tweede kopie te maken — zelfde regel als bij
   `laadInBestiarium`.

Met de stand van vandaag levert stap 3 dus **één** kaartje op, en dat is de
bedoeling.

### Een opgeroepen voorwerp is gebonden

Zodra er een kaartje is, moet het buiten drie bakken blijven: het is niet te
verkopen, niet te ruilen en het hoort niet in een buit-tabel. Die klasse
bestaat al — `['Blessing', 'Boon', 'Feature']` geeft *Gebonden* in
`_magVerkopen`, en er zijn vinkjes `nietVerkoopbaar`/`nietRuilbaar`. Een
Flame Blade in een schatkist is precies het soort onzin waarom de knop
*willekeurig, van deze zeldzaamheid* al vervangen is door tafels.

### De duur is het moeilijke stuk, en dat is fase 3

Een opgeroepen voorwerp heeft een **einde**, en de boedel kent geen tijd. Dit
is exact het probleem dat de summons al een keer hebben opgelost, en het
antwoord staat daar opgeschreven: *stilletjes wissen zou bij de helft fout
zijn.* Een Familiar blijft tot je hem wegstuurt, een Bestial Spirit een uur.
Hier is het net zo verdeeld: Goodberry 24 uur, Shadow Blade één minuut
concentratie, Fabricate **voor altijd**.

Dus dezelfde regel: de app wist niets, maar zégt het wel — een regel die een
rust heeft meegemaakt krijgt `oud`, en wegsturen is één klik. Dat is de
grootste brok van dit voorstel en de enige met echt risico, en hij betaalt
zich pas uit als spelers deze spreuken daadwerkelijk hebben. Dus laatst.

## Wat we niet moeten doen

- **De vijftien kaartjes vooruit aanmaken.** Zie boven: 1 van de 30 wordt
  gespeeld, en 285 kaartjes zijn er al.
- **Een veld op de spreuk zetten.** Gedeelde broncode, en de koppeling is een
  oordeel van deze DM.
- **Er mechaniek achter zetten.** Geen HP automatisch optellen bij het eten
  van een bes, geen concentratie die het wapen laat verdampen. Huisregel:
  voorrekenen, niet blokkeren — en hier geldt hij dubbel, want de helft van
  deze dingen eindigt op een moment dat alleen de tafel kent.
- **De groepen 3 en 4 erin trekken** omdat ze in dezelfde zeef kwamen. Een
  dome is geen voorwerp en een Shillelagh is je eigen knuppel.

## Wat dit nu al oplevert

De spreukkant is **gratis winst** en hangt niet aan één van de kaartjes: de
getallen (2d8 Psychic, Finesse/Light/Thrown, tien bessen van 1 HP) staan nu
alleen in de lopende tekst van de spreuk, en dat is precies wat je midden in
een gevecht niet wil lezen. Een blok met die getallen bovenaan is te bouwen
zonder dat er één kaartje bij komt.

En er zit een spiegel in die al wél bestaat: **vier van deze spreuken kosten
juist een voorwerp**, en dat deel is gebouwd. `lib/materiaal.js` leest het
uit de tekst — nagemeten: Heroes' Feast 1.000 fl verbruikt, Continual Flame
50 fl verbruikt, Instant Summons 1.000 fl (niet verbruikt), Mordenkainen's
Sword 250 fl (niet verbruikt). De vraag "wat kost deze spreuk aan spullen"
heeft dus een antwoord; "wat geeft hij aan spullen" nog niet. Die twee horen
in hetzelfde blok op de spreukpagina te staan.

## Volgorde

1. **Het blok op de spreuk** (bron + weergave, geen kaartjes) — raakt niets,
   en is meteen bruikbaar voor Sharari's Spiritual Weapon.
2. **`data.uitSpreuk` + de afgeleide kant + de + voor de DM** — één kaartje in
   deze campagne, en gebonden tegen verkoop, ruil en buit.
3. **De duur in de boedel**, met de `oud`-regel van de summons.

Stap 1 en 2 zijn klein. Stap 3 is dat niet, en kan wachten tot iemand
Goodberry of Shadow Blade echt in zijn boek heeft.
