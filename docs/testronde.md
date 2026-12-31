# Grisburgh — opfris-, test- en debugronde

Werkdocument, gestart 4 sep 2026. Doel: elke feature één keer bewust doorlopen,
opfrissen wat hij ook alweer deed, en fouten eruit halen vóór er een tweede DM
op komt. **Werkwijze:** één blok per sessie, van boven naar beneden. Per regel:
Alan test in de app, Claude kijkt mee in de code, bevindingen komen achter de
regel te staan. Afgevinkt = getest én goedgekeurd; een `!` = bevinding open.

Legenda voor wie het ziet: **DM** = alleen de Meesterkamer-kant, **SP** = wat
een speler ziet, **TAB** = het tafelscherm (`?display=1`), **ALL** = alle drie.

---

## Dobbelstenen die echt rollen (25 dec 2026)

`public/js/dobbel3d.js`

- [ ] **Gooien in het dobbelpaneel** (ALL) — druk op d20: er rolt een steen naast (telefoon: boven) het paneel, en wat boven ligt is het getal in het paneel. Na anderhalve seconde verdwijnt hij
- [ ] **Advantage** (ALL) — twee stenen; de steen die niet telt verbleekt
- [ ] **d%** (ALL) — twee tienkantige stenen, tientallen en eenheden; 00 en 0 samen is 100
- [ ] **Snel achter elkaar** (ALL) — druk drie keer vlot: elke worp staat in de geschiedenis en er rolt één worp tegelijk
- [ ] **Schade van een wapen of spreuk** (SP) — klik op 8d6 fire: acht oranjerode stenen boven de worpkaart, opgeteld het getal op de kaart. Healing is groen
- [ ] **De steen van je subclass** (SP) — je gooit vanzelf met de steen van je subclass (geen subclass, of een zelfverzonnen: die van je class). De rand is van je class, de binnenkant van je subclass
- [ ] **Een andere steen kiezen** (ALL) — tik op het steentje boven in het dobbelpaneel: je eigen steen, de subclasses van de gekozen class, en alle classes. De keuze blijft na herladen; kies je je eigen steen, dan volgt hij weer je class
- [ ] **Schade verandert de ondergrond** (ALL) — klik op 3d6 fire: lava waar de stenen neerkomen. Kijk ook naar cold (ijs), lightning (schichten tussen de stenen), acid, necrotic, force en healing (gras en bloemen); slashing, piercing en bludgeoning laten sneden, gaten en barsten na. De cijfers blijven overal leesbaar
- [ ] **Hapert het?** (SP) — gooi 8d6 fire op een oudere telefoon
- [ ] **Een 20 en een 1** (ALL) — de 20 spat goud, de 1 trekt een rode kring
- [ ] **Vreemde stenen** (ALL) — een formule met een d3, of meer dan twintig stenen: de ratelende getallen van vroeger
- [ ] **Minder beweging** (ALL) — geen stenen en geen geratel, de uitslag staat er meteen

---

## Klappen in het gevecht en een boek dat omslaat (25 dec 2026)

`public/js/klap.js` · `public/js/omslaan.js` · `_metGeraakt` in `routes/api.js`

- [ ] **Een klap** (DM + TAB) — geef een monster schade: de token deinst van de party af met splinters, en het stuk HP dat eraf ging blijft een tel licht staan voordat het leegloopt. Een zware klap duwt harder dan een schram
- [ ] **Een kleine klap op een groot monster** (TAB) — 8 schade op 200 HP: de balk verandert niet, maar de token krijgt tóch een tik. Er staat nergens een getal
- [ ] **De laatste klap** (TAB) — breng een monster naar 0: hij wordt grijs, zakt weg en valt uiteen tot as. Was het de laatste, dan komt *Overwinning* pas daarna
- [ ] **Een speler op 0 HP** (TAB) — zijn token blijft staan maar verliest zijn kleur; genees hem en de kleur is terug, met goud en groen licht
- [ ] **Temporary HP** (DM) — sla alleen op Temporary HP: een blauw schild en een blauw getal, geen wond
- [ ] **Vuur uit de omgeving** (TAB) — een Lair Action met Fire damage: wie geraakt wordt staat in de vonken; hetzelfde voor Cold, Lightning en de rest
- [ ] **Niets speelt dubbel** (DM/SP) — klap het gevechtsscherm dicht en weer open: de vorige klap komt niet terug
- [ ] **Het nieuwe spreukenboek gaat open** (SP) — kies *Spreukenboek*: een leren kaft in de kleur van je class slaat open en je kijkt op twee perkamenten bladzijden. Met "minder beweging" ligt het meteen open
- [ ] **De magische cirkel** (SP) — open een spreuk zonder afbeelding: er tekent zich een cirkel met de naam rondom, een ster van level + 3 punten en alleen de componenten die de spreuk vraagt. Sluit en open opnieuw: dezelfde cirkel. Een spreuk mét afbeelding toont gewoon die afbeelding, in dezelfde lijst
- [ ] **Elke school zijn eigen cirkel** (SP) — blader langs spreuken zonder afbeelding: vlammen (Evocation), schilden (Abjuration), een maalstroom (Conjuration), een oog (Divination), een bloem (Enchantment), schijnbeelden (Illusion), doorns (Necromancy), een tandrad (Transmutation). Ongeveer twee op de drie zijn met inkt getekend: salamander, ouroboros, ranken, zon met oog, rozenkrans, nachtvlinder, wortels, boom. In het hart staat het teken van de school in dezelfde inkt (schedel, vlam, schild, maan…), geen app-icoon. Elk komt anders op en ontlaadt zich anders als je hem cast
- [ ] **Cirkels in plaats van afbeeldingen** (SP) — tik bovenin op de knop tot er *Cirkel* staat: ook Fireball toont nu zijn cirkel. Sluit en open het boek: nog steeds. In het Heldenboek staat de afbeelding er gewoon. Tik nog eens: de afbeelding is terug
- [ ] **Casten licht op** (SP) — vink een bolletje af: de cirkel gloeit op, ook over een afbeelding heen. Zet hem weer aan: er gebeurt niets
- [ ] **Levels aan de rand** (SP) — de tabjes tonen alleen de levels die je hebt; tik op 3 en je staat bij je eerste spreuk van level 3
- [ ] **Het leeslint** (SP) — bij de rug hangt een kort eind rood satijn. Tik erop: het rolt over de hele bladzijde en komt onder het boek uit. Tik op het lint: weer kort. Blader weg van een favoriet: het lint draait mee met zijn bladzijde
- [ ] **Geen los plaatje-icoon** (SP) — herlaad en open als eerste een spreuk zonder afbeelding: je ziet meteen de cirkel, geen vierkant plaatje-teken
- [ ] **Het lakzegel** (SP) — tik door: lege kring, rode was, gouden was, en terug. De teller ernaast telt goud niet mee; bij een Cantrip staat er geen teller. Het zegel staat in de rij onder de naam en duwt de tekst niet omlaag. Een Cantrip is altijd goud en niet aan te tikken. Nergens anders in het boek staat nog een knop om voor te bereiden
- [ ] **Slots van een spreuk die niet paraat is** (SP) — de bolletjes staan er gedimd. Tik erop: er gaat geen slot af, het zegel wiebelt. Maak de spreuk paraat: ze lichten op en werken
- [ ] **Concentrating** (SP) — tik op *Concentration* onder de naam: er staat *Concentrating* en de knop gloeit
- [ ] **Cirkels worden verschillend getekend** (SP) — blader langs een stuk of tien: de een loopt met de klok mee, de ander ertegenin, met twee pennen naar elkaar toe, op zes plekken tegelijk, vanuit het hart naar buiten of andersom. Terug bij dezelfde spreuk: dezelfde manier
- [ ] **At Higher Levels** (SP) — kies bij Fireball met het pijltje een slot van level 4: het blok onder de tekst licht op en noemt slot level 4
- [ ] **Schrijf je incantatie** (SP) — tik op de veer: de inhoudsopgave opent met het veld van déze spreuk al open. Typ, Enter, en het briefje hangt op de plaat; je eerder versleepte briefjes hangen nog waar ze hingen
- [ ] **De Boedelinventaris sluit nog** (SP) — die leende zijn sluitknop van het oude spreukenboek
- [ ] **Het spreukenboek slaat om** (SP) — pijl rechts: het blad draait over de rug, met de oude tekst voorop en de nieuwe plaat achterop. Terug draait hij de andere kant op. Rechtop op een telefoon slaat het hele vel om
- [ ] **Het hele boek terug** (SP) — ga op de laatste spreuk staan en blader verder: negen bladen slaan snel achter elkaar terug en je staat op spreuk 1. Blader daar terug: het hele boek de andere kant op. Ook rechtop op een telefoon
- [ ] **Snel doorbladeren** (SP) — tik vijf keer snel achter elkaar: je bent vijf spreuken verder, zonder wachten
- [ ] **Een sprong** (SP) — kies in de inhoudsopgave een spreuk verderop: er draait één blad per spreuk mee, tot hooguit negen
- [ ] **Vegen in het boek** (SP, telefoon) — veeg opzij om te bladeren; het incantatiebriefje verslepen bladert niet
- [ ] **Minder beweging** — zet dat aan op je apparaat: geen gedeins, geen splinters, geen draaiend blad; getallen en balken kloppen gewoon

## Leven op de gewone schermen (25 dec 2026)

`public/js/leven.js` · onderaan `public/css/theme.css`

- [ ] **Snel klikken op HP** (SP) — tik zes keer vlot op de min; er gaan er precies zes af, ook na herladen
- [ ] **De DM stelt je beurs bij** (DM+SP) — zet de Boedel open bij de speler en geef hem als DM geld; het nieuwe bedrag staat er meteen, zonder herladen
- [ ] **HP loopt** (SP) — druk op − of +: de balk onder je HP en de ring om je portret glijden naar de nieuwe stand, er zweeft een rode "−1" (of groene "+1") omhoog en het blok gloeit kort. Laat de DM 12 schade geven: hetzelfde, met "−12". Klik vijf keer snel op −: het opgeslagen getal klopt precies.
- [ ] **De beurs in je Boedel** (SP) — laat de DM geld geven: de munten die veranderen tollen en tonen "+5". Typ zelf een bedrag in: dan beweegt er niets.
- [ ] **De beurs in een dienst** (SP) — bestel iets in de herberg: het bedrag bovenin loopt terug in plaats van te verspringen. Wissel als DM van speler bij *Handel namens*: dan loopt er níéts, want dat is een andere beurs.
- [ ] **Een spell slot is een bolletje** (SP) — vol is vrij, een open ring is verbruikt, in de kleur van de school. Vink er een af: hij loopt leeg met een kringetje eromheen. Na een lange rust lopen ze één voor één weer vol.
- [ ] **De mist trekt op** (ALL) — onthul een dungeonkamer: hij opent vanuit het midden, bij de DM, bij de spelers én op het tafelscherm (ook als dat nog op het sfeerscherm stond). Iconen in de kamer verschijnen pas daarna. Verberg en onthul opnieuw: weer mist.
- [ ] **Een dungeon openen is geen onthulling** (SP) — kamers die al open waren staan er meteen, zonder beweging.
- [ ] **Lucht in de herberg** (SP) — je ziet de achtergrondplaat weer (die ging schuil achter een effen vlak), vonken stijgen op en het haardlicht flakkert, achter de tekst. Ga naar een ander scherm: weg.
- [ ] **Elke dienst zijn eigen lucht** (SP) — opstijgend kaarslicht in de tempel, fonkeling bij de waarzegger, pollen bij de magizoöloog, dwarrelend blad op de Markt. Alleen achter het paneel, nooit over de tekst. Facties doet niet mee
- [ ] **Een zeldzaam voorwerp in je hand** (ALL) — ga met de muis over een Uncommon of hoger: het kaartje kantelt mee. Very Rare en Legendary dragen folie die van kleur verschuift; op een telefoon gebeurt dat bij het scrollen
- [ ] **Een nieuwe speld valt op de kaart** (SP) — laat de DM een locatie met een speld onthullen terwijl je de kaart openhebt: na het wegtikken van de melding ploft hij neer. Had je de kaart dicht, dan valt hij zodra je hem opent; de keer daarna staat hij er gewoon
- [ ] **De kaart leeft** (ALL) — er drijven langzaam wolkenschaduwen over; slepen, zoomen en spelden aanklikken werken zoals altijd
- [ ] **Een brief is verzegeld** (SP) — een ongelezen brief draagt een lakzegel. Open hem: het zegel breekt en de brief vouwt zich open. Bij de tweede keer openen is er geen zegel meer
- [ ] **Bijna neer** (SP) — onder een kwart van je HP klopt de rand van het scherm rood mee, op 0 wordt je portret grijs en de rand donker. Genezen: meteen weg. De cijfers blijven leesbaar
- [ ] **Spreuken openen** (ALL) — alleen de eerste zestig kaartjes komen binnen; op een telefoon hapert het niet.
- [ ] **Minder beweging** (ALL) — zet dat aan op je apparaat: alles hierboven staat stil en de getallen kloppen gewoon.

---

## Het spelersblad: Groep, Boedel, Berichten en Facties (29 dec 2026)

- Personage op een telefoon: schuif tot je HP-getal half achter de bovenbalk zit. Dan staat de kleine kop met HP, AC en Initiative er al; schuif terug en hij is weg.
- Groep: jij staat bovenaan met je HP in cijfers, je medespelers en wie er meeloopt eronder met alleen een woord (*licht gewond*), zonder HP-ring: daaraan zou je het percentage aflezen. Zet als DM *Poisoned* op iemand in een gevecht: het staat bij zijn naam. Heroic Inspiration of een andere badge hangt nog aan het portret; een tik erop opent het kaartje daarvan, en anders het personagekaartje.
- Groep met een medestander, een huurling, een huisdier, een opgeroepen wezen, een gevangene en een gevallene: ieder staat in zijn eigen groepje, een huurling met zijn loon of achterstand. Zonder al die mensen staat er geen leeg blok, en op een laptop vult de party dan de hele breedte.
- In een gevecht staat de volgorde op initiative bovenaan, met *aan zet* bij wie er is. Een monster dat je bestudeerd hebt opent zijn statblok.
- Boedel met een gedeelde beurs: in het veld staat *Vul hier een bedrag in*, helemaal leesbaar. Tik 1,34 in en *Betalen*. De app wisselt zelf terug en je medespelers zien het nieuwe bedrag. Meer dan erin zit: een rode regel, en er gebeurt niets. Tik *veel*: dan zegt hij dat hij dat bedrag niet begrijpt.
- Boedel met een eigen beurs, als speler: tik een bedrag in, zet erbij waarvoor en druk op *Betalen*. Je munten blijven gelijk en eronder staat *Wacht op je DM*. De DM krijgt een melding en ziet het bij Vragen → Verzoeken → *Beurs*, met wat er nu in zit en straks.
- De DM keurt goed: je munten kloppen meteen en je krijgt een melding. Hij mag het bedrag overtypen. Weigert hij, dan ligt zijn reden in je Berichten.
- Vraag 1,35 te betalen, koop dan eerst iets in een winkel en laat daarna goedkeuren: beide zijn eraf. Vraag meer dan er vrij is (openstaande verzoeken tellen mee): dan zegt hij hoeveel je nog kunt uitgeven.
- Tik een bedrag in en laat de DM intussen iets doen waardoor je blad ververst: je bedrag en je cursor staan er nog. Twee keer snel op *Betalen* geeft één betaling.
- Het kruisje bij een openstaand verzoek trekt het in; bij de DM is het dan ook weg. Als DM op het blad van een speler verander je de beurs direct.
- Boedel met zeven of meer voorwerpen van meer dan één soort: rechts in de kop staat een uitklapje (*Alles*). Klap het open en kies een soort: het klapt dicht en zegt wat je ziet. Een tik ernaast of Escape sluit het ook. Open er dan een in het venster en blader: je blijft binnen die soort. Geef de laatste van die soort weg en je ziet alles weer.
- Een voorwerp met een afbeelding heeft een lichte, leesbare naam op zijn kaartje.
- *Beheer* op Boedel: schrijf een los ding op met een notitie en gooi het weer weg (hij vraagt eerst). Buiten *Beheer* staat er geen prullenbak.
- Berichten: een nieuw geheim bericht ligt dicht tot je erop tikt. Laat de DM intussen iets doen waardoor je blad ververst: wat open lag, ligt nog open. *Weggooien* staat onderaan de brief en vraagt eerst.
- Facties: je rang als trap, met wat je al hebt en wat hierna komt.

## Het spelersblad: spelen en Beheer (29 dec 2026)

- Open je tabblad op een telefoon: de kop heeft de kleur en het patroon van je subclass, en alle tabbladen staan er met hun naam onder het icoon, op één regel. Een zelfverzonnen class krijgt een bruine kop.
- Personage: zonder scrollen zie je HP, Temporary HP, AC, Initiative, Speed en Passive Perception. Staan er keuzes open, dan is dat één regel met het aantal; tik erop en ze klappen uit, en na een klik op HP staan ze nog open.
- Tik op Initiative, een ability, een Save, een skill en een wapen: elk gooit precies wat erop staat. Een tik naast een getal verandert niets.
- Schuif naar beneden: HP, AC en Initiative blijven bovenin staan. Tik daar zes keer snel op −: er gaan er precies zes af en je blijft staan waar je was. Terug naar boven, dan verdwijnt hij.
- *Beheer*: getallen worden invulvelden, en *Wie je bent* verschijnt. Zet Arcana op proficient, verzet een score, voeg een wapen toe; het blad blijft in *Beheer* tot je op *Klaar* tikt. Proficiencies en Senses die leeg zijn, zie je alleen hier.
- Hit Dice hebben hun eigen vorm: een kubus voor een d6, een ruit voor een d8, een vlieger voor een d10, vijf hoeken voor een d12. Een multiclass ziet er twee soorten. Besteed er een bij een korte rust: daar staan dezelfde steentjes, en die ene is daarna een lege omtrek, ook op je blad.
- Het blok met Armor, Weapons, Tools, Languages en Senses heet *Proficiencies, Senses & Languages*, ook op het kaartje van je personage en op de printversie.
- De kop noemt class, level, subclass, species én background.
- Een nieuw personage zonder class of species: *Wie je bent* staat er ook buiten *Beheer*. Idem voor een species waarvan je de variant nog moet kiezen.
- Heroic Inspiration van de DM: een gouden regel bij je HP met *Gebruiken* (hij stond op Groep). In een gevecht staan *Jouw beurt* en je statussen er ook.
- Het boekje onder je naam gaat mee met het tabblad. Op Personage staan de blokken op de eerste bladzijde; een Wizard ziet er geen Rage. Heb je als DM een van die teksten herschreven, dan staat jouw tekst er nog.
- Vaardigheden: bovenaan staat de knop naar het spel van je class, dezelfde als op Personage; een tik opent het. Een Barbarian krijgt *De rotswand*.
- Daaronder blokken: je class, je subclass, *Wat komt er nog*, je species, je background. Het getal op een tegel is het level, het teken ernaast zegt of hij een Action, Bonus Action of Reaction kost.
- Kies in het uitklapje *Bonus Action*: alleen die blijven over, en lege blokken verdwijnen. *Alles* brengt de rest terug.
- Een Ability Score Improvement zonder keuze heeft een stippelrand en zegt *Nog te kiezen*; kies je een feat, dan staat die naam er.
- Voeg een eigen kenmerk toe: het staat meteen onder *Van jezelf*. Open het en kies *Verwijderen*: na de vraag is het weg.
- Zet *Beheer* aan: alle blokken worden grijsgroen met een streepjesrand. Ga naar Groep (daar valt niets te beheren): gewoon perkament. Terug naar Personage: weer grijsgroen. *Klaar* haalt het weg.
- *Proficiencies, Senses & Languages* staat in beide standen onderaan, onder Ability Scores en Skills. Een wapen of los voorwerp zet je erbij met *Toevoegen*.
- Vaardigheden → *Beheer*: elke feature is een regel met een vinkje, en bovenaan staat hoeveel er zijn ingesteld. Vink er een aan: de teller loopt mee, ook na herladen.
- Tik op een naam: bovenaan staat de tekst van de feature (een lange met *Lees verder*; op een laptop ernaast), en daaronder wat je invult.
- Druk bij Favored Enemy op + : *Recharge* springt zelf op *Long Rest*, en in de regel staat *1/1 · Long Rest*. Rage geeft *Eén per Short Rest*. Je kunt het altijd verzetten. Rust de party, dan komen de uses terug en blijft het vinkje staan.
- Tik op een naam: zet er twee uses op, kies bij *Recharge* wanneer ze terugkomen, en schrijf een aantekening. *Klaar*: de bolletjes en een veertje staan op de tegel, en de aantekening is een blad van de open tegel.
- Zet bij *Herinner me* een bepaald level met een tekst erbij en ga een level omhoog. Op dat level (niet eerder) staat hij in het level-upscherm en bovenaan Personage, en is het vinkje uit. *Gedaan* haalt hem weg. *Bij elk nieuw level* komt elk level terug.
- Draai het level terug: de melding is weg en het vinkje staat er weer.
- Tik een halve aantekening terwijl de DM iets doet waardoor je blad ververst: je tekst en je cursor blijven staan.
- Een feature met een worp (Hunter's Prey) heeft op de tegel een pil waarmee je hem gooit.
- Klik je bij een level-up op *Kiezen*, dan springt het scherm naar die tegel, ook als er een filter aanstond of het level nog dicht zat.
- Laptop: twee kolommen zonder gat ertussen. Wild Shape en Rage openen nog gewoon hun blok.

## Bladeren, tabs en filteren (28 dec 2026)

- Open een kaartje en druk op → : het oude blad schuift naar links weg, het volgende komt van rechts. ← andersom. Het venster zelf blijft staan en verspringt niet van hoogte.
- Druk vijf keer snel op → : je staat vijf kaartjes verder, er blijft niets half doorzichtig of scheef staan.
- Bij het laatste kaartje van de lijst: het blad geeft een klein stukje mee en veert terug.
- Op een telefoon: veeg langzaam opzij, het blad loopt met je vinger mee. Laat je halverwege los, dan veert het terug; ga je door, dan komt het volgende. Omhoog en omlaag lezen verschuift niets opzij, en knijpen om te vergroten bladert niet.
- Hetzelfde werkt in het bestiarium, het Heldenboek, de Boedel en het spreukvenster (daar schuift het hele vel).
- Kwam je via een `[[link]]` en staat er een terugknop, dan loopt er niets mee: dan bladert er ook niets.
- Sluit het venster meteen nadat je op → drukte: het blijft dicht (het ging eerst weer open zodra het kaartje binnen was).
- Klik door de tabs van een kaartje, van je spelersblad en van Gevecht, Geluiden, Verzoeken en Instellingen: één gouden streepje glijdt mee, en de inhoud komt van dezelfde kant.
- Veeg op je telefoon door de tabs van je spelersblad: de actieve tab schuift vanzelf in beeld.
- Typ in het zoekveld van Personages, het Bestiarium, Spells of het Heldenboek: wat wegvalt vervaagt op zijn plek, de rest schuift bij. Vink daarna een filter of een subclass aan: hetzelfde.
- Zet *minder beweging* aan: alles hierboven werkt, maar zonder beweging.

## Diensten, vensters en wachten (28 dec 2026)

- Ga naar de herberg, de tempel, de detective: twee donkere deuren schuiven open voor de plaat, en het paneel met het portret komt omhoog. Eén keer per bezoek; bestel je iets, dan gaat er geen deur open en blijft het scherm staan.
- Markt → een winkel: ook daar een deur. Terug naar de markt niet.
- Dienst met een trage verbinding (DevTools → Network → Slow 3G): een donkere ruimte met de vorm van het paneel. De tekst en knoppen zijn er al voordat de plaat binnen is.
- Sluit een kaartje met het kruisje of naast het venster: het zakt even weg, je kunt er meteen langs klikken. Kwam het uit een tegel, dan krimpt het daarin terug, zonder nog een tweede keer weg te zakken.
- Sluit een venster en open er direct een ander: dat staat er gewoon, volledig zichtbaar.
- Personages, bestiarium, Spells en Naslag met een trage verbinding: lege perkamenten vormen, precies op de plek van de echte. Er verspringt niets als de inhoud komt.
- Ga van Spells naar een ander tabblad en terug: de spreuken staan er meteen weer. Log uit als DM en in als speler: er staat niets meer van de DM.
- Klik op de ster van een tegel (speler): hij springt op met vonkjes, uitzetten laat hem even inzakken. Klik op het oog (DM): het knippert en is daarna het nieuwe icoon.
- Krijg je een bericht terwijl je op een andere subtab staat, dan rolt het getal op *Berichten* omhoog.
- Zet *minder beweging* aan: geen deuren, geen vonkjes, en de lege vormen ademen niet.

## Blok 1 — Binnenkomen en rollen

`public/index.html` (landing) · `routes/auth.js` · `public/js/app.js`

- [x] **Openingspagina** (ALL) — keuzepagina op het kale domein: alle campagnes die zich laten zien *(gebouwd 4 sep)*
- [x] **Landingspagina** (ALL) — portretten van de party's, carousel, inzoomen op een portret *(titel, embleem en portretten per campagne: gefikst 4 sep)*
- [ ] **Met alleen het toetsenbord** (ALL) — op de landingspagina brengt Tab je langs de portretten (met een gouden rand) en Enter kiest er een; open een kaartje: de focus staat op het kruisje, Escape sluit het en de focus staat weer op het kaartje. In een editor doet Escape niets — je verliest geen onbewaard werk
- [ ] **axe-core** (ALL) — draai axe (WCAG 2.1 AA) over personage, boedel, berichten, archief, markt, herberg, spreuken, Meesterkamer, logboek, tafelscherm en de landingspagina: nul overtredingen
- [ ] **Portretfilmpje bij inzoomen** (ALL) — speelt af, stopt na 6 seconden (`LANDING_VIDEO_MAX_SEC`)
- [x] **Eén wachtwoordveld** — groepswachtwoord → alleen díé party in de kiezer; DM-wachtwoord → meteen DM
- [x] **Personagekiezer** — de speler kiest zijn personage, wachtwoord wordt onthouden
- [ ] **DM-wachtwoord wijzigen** (DM) — Instellingen → *Jouw DM-wachtwoord*; oude werkt daarna niet meer
- [ ] **Groepswachtwoorden** (DM) — Instellingen → Party's, slotje toont of er één staat
- [x] **Tafelscherm aanzetten** (DM) — knop in de balk rechtsboven; dít scherm wordt de tablet, kruisje brengt je terug
- [x] **Uitloggen als speler** (SP) — knop rechtsboven vraagt eerst, met de naam van je personage *(gebouwd 4 sep)*
- [x] **Sessie overleeft een herstart** *(geverifieerd 5 sep: DM-sessie bleef geldig over `pm2 restart` heen)* — deploy een serverbestand, `pm2 restart grisburgh`, en kijk of je nog ingelogd bent (DM, speler én tablet). Sessies staan in `data/sessions/`; voorheen logde elke herstart iedereen uit
- [x] **Campagnepad** — `/grisburgh` en `/prewett`; kaal domein stuurt door, `?display=1` blijft werken
- [ ] **PWA installeren** — via Safari/Chrome "Zet op beginscherm": de app komt als icoon te staan, opent zonder browserbalk, draagt de naam van de campagne en start op haar eigen pad. Het icoon zelf is nog van Grisburgh (staat op de todo)
- [x] **DM-ingang rechtsboven** (DM) — wachtwoordveld met label, Enter volstaat, verdwijnt zodra een speler een portret kiest
- [x] **Partypijl op de landing** (SP) — gouden pijl valt op, tweede party bereikbaar
- [x] **Kopbalk klapt in** (ALL) — maak het venster smaller en kijk of de tabs op iconen overgaan in plaats van over de titel te schuiven; ook direct na terugkeer uit tafelscherm *(nagelopen 24 nov 2026 op 390 px: de vier menuknoppen worden iconen en niets overlapt meer — de ontdekkingsmeter liep eerst 16 px over de partynaam heen en wijkt nu onder 560 px)*
- [ ] **Ingelogd blijven** (ALL) — log in, sluit de browser helemaal en open hem weer: je bent nog ingelogd (de cookie heeft een vervaldatum van 30 dagen)
- [ ] **Lege campagne** (ALL) — open een campagne zonder personages: midden op de pagina staat *Inloggen als Dungeon Master*

## Blok 2 — Archief

`public/js/render-campagne.js` · `render-bestiarium.js` · `render-statblock.js` · `render-spreuken.js`

- [x] **Personages** (ALL) — kaartjes met portret; filter op subtype (speler, NPC, dier), zoeken op naam én op tekst; klik opent het detailvenster met portret, stats en beschrijving; `[[Naam]]` in een tekst is klikbaar en springt naar dat kaartje *(nagelopen 24 nov 2026: 169 kaartjes waarvan 164 met portret, chips voor dier · god · NPC · speler (speler filtert terug tot 11), en `[[Hugo Grisburgh]]` in de tekst van Ārslän is een knop die naar dat kaartje springt.)*
- [ ] **Personage-editor** (DM) — alle velden bewaren; portret uit de mediabibliotheek met versleepbaar focuspunt; extra afbeeldingen; **filmpje via dezelfde mediabibliotheek** (kiezen uit wat er staat of nieuw uploaden); zichtbaarheid per party; van party wisselen waarschuwt eerst — maar bij één party mag die waarschuwing níét komen
- [x] **Dobbelpaneel** (ALL) — het formulier-invoerveld is weg; gooien gaat met de dobbelknoppen *(nagelopen 24 nov 2026: elf knoppen, en `#dice-formula-input` staat dicht achter ▶ Formula)*
- [ ] **Locaties** (ALL) — type *Winkel* geeft een voorraad met prijzen — koop en verkoop als speler en controleer geld én boedel; een gepinde locatie toont de kaartknop die naar de juiste plek vliegt
- [ ] **Organisaties** (ALL) — kaartjes, leden die eraan hangen, detailvenster, zichtbaarheid per party
- [x] **Voorwerpen** (ALL) — gekleurde rand per rarity (grijs → goud), gloed en shimmer bij Very Rare en Legendary; damage-pill klikken opent het dobbelpaneel met die formule; rariteit in kleur in het detailvenster *(nagelopen 24 nov 2026: elke rarity heeft zijn eigen kleur op de tegel (common grijs → uncommon #3f9a4e → rare #3a7bd5 → very rare #9b59b6 → legendary #e0962f), alleen Very Rare en Legendary dragen `.kaart-glans--altijd`, de schadepil gooit zijn formule, en de rariteit staat in de ondertitel van het detailvenster in zijn eigen kleur.)*
- [x] **Voorwerp-editor: types in groepen** (DM) — de keuzelijst *Type* staat in groepen (Wapens & harnas, Magische voorwerpen, Verbruik, Uitrusting, Goddelijk, Overig); een kaartje met een type dat er niet meer in staat houdt zijn waarde en toont die als "(oude waarde)" *(nagelopen 24 nov 2026: Wapens & harnas · Magische voorwerpen · Verbruik · Uitrusting · Goddelijk · Overig)*
- [x] **Type zegt wat je krijgt** (DM) — kies *Weapon*: onder de lijst staat dat je schade en wapeneigenschappen krijgt, en die velden verschijnen; idem *Armor* (Base AC), *Scroll* (spellkiezer) en *Blessing* (Tempel-velden) *(nagelopen 24 nov 2026 voor Weapon: de melding noemt schade en eigenschappen, en die velden verschijnen)*
- [x] **Volgorde in de voorwerp-editor** (DM) — Type, Rarity, Prijs, Exemplaren, Charges, Vereist attunement, Niet te verkopen aan winkels, Beschrijving; de typegebonden velden staan daaronder, en Flavour/Geheimen/Aantekeningen sluiten de rij *(nagelopen 24 nov 2026: Naam → Uit de SRD halen → Type → Rarity → Werking → …; de rest van de volgorde niet nageteld)*
- [x] **Charges leest als één ding** (DM) — vink *Charges* aan: *Maximum* is een getal (letters gaan er niet in), *Herlaadt bij* heeft drie standen, en het veld voor de worp verschijnt **alleen** bij "een deel terug, met een worp". Dageraad staat er niet meer bij (dat deed hetzelfde als lange rust) *(nagelopen 24 nov 2026: *Maximum* is `type="number"` en slikte "abc" niet, *Herlaadt bij* heeft precies drie standen (lange rust, korte rust, lange rust met een worp) zonder Dageraad, en het worpveld verscheen alleen bij die derde.)*
- [x] **Attunement met een voorwaarde** (DM) — vink *Vereist attunement* aan: er verschijnt een veld *Attunement alleen door*; vul "a Wizard" in en dat staat in het detailvenster achter Requires Attunement *(nagelopen 24 nov 2026: `attunementEis` is verborgen tot `cb_attunement` aanstaat)*
- [x] **Wapeneigenschappen met uitleg** (DM) — hover over een eigenschap in de kiezer van de voorwerp-editor: de PHB-uitleg verschijnt (die stond alleen op het spelerblad) *(nagelopen 24 nov 2026: 19 chips, elk met zijn PHB-tekst in `data-wptip` — "Ammunition → You can make a ranged attack…")*
- [x] **Geheimen op een voorwerp** (DM/SP) — een voorwerp heeft nu Flavour teksten én Geheimen als lijst, per regel te onthullen per party, net als bij een personage; de speler ziet alleen wat vrij is *(nagelopen 24 nov 2026: de editor heeft zowel `flavours` als `geheimen` als lijst; het onthullen per party is niet getoetst)*
- [x] **Voorwerp-detailvenster is één blok** (ALL) — geen vier rijen losse pillen meer: rariteit en type staan (in kleur) in de ondertitel, en prijs, attunement, charges, schade en eigenschappen staan samen in één omkaderde strook *(nagelopen 24 nov 2026: één `.item-kenmerken`, en rariteit + type staan in de ondertitel — "Uncommon" in #3f9a4e tegen de gewone ondertitelkleur.)*
- [x] **Voorwerp raak je kwijt door het weg te halen** (DM) — bij een voorwerp staat geen knop *Verloren* meer; een kaartje dat de markering al draagt houdt de knop wel, zodat je hem kunt terugdraaien *(nagelopen 24 nov 2026: de knoppen in het venster zijn Informatie · Bezit · Zichtbaar · Verborgen · Bewerken · Verwijderen · Geef aan speler — geen *Verloren*. De tweede helft (een kaartje dat de markering al draagt houdt de knop) is niet te zien: geen enkel kaartje in Grisburgh draagt hem nog.)*
- [x] **Tabblad Bezit** (DM) — open een voorwerp: het tabblad *Bezit* toont per party wie het heeft, hoeveel exemplaren en hoeveel charges; ± past het aantal aan, × haalt het eigendom weg. Losse boedelregels met dezelfde naam staan er gedempt bij *(nagelopen 24 nov 2026 op Potion of Greater Healing: "TESTGROEP · Test McTestface · 1 · Geef aan speler")*
- [x] **Bezit telt over party's heen** (DM) — geef een voorwerp aan iemand in party 2 terwijl je naar party 1 kijkt: hij staat onder party 2 in *Bezit*, en het ophogen of weghalen daar werkt (dat gaf eerder een foutmelding) *(nagelopen 24 nov 2026 vanuit de Testgroep: een proefvoorwerp aan Cleopas Purper gegeven (andere party) stond onder zijn party in *Bezit*; ophogen (×2 → ×3), verlagen en weghalen werkten alle drie. Daarna opgeruimd.)*
- [ ] **Geven meldt zich** (DM) — schenk een voorwerp vanuit het geef-venster: er verschijnt een korte melding en de teller achter die speler klopt meteen, ook als hij in een andere party zit
- [x] **Eén klik te veel terugnemen** (DM) — bij een stapelbaar voorwerp staat in het geef-venster een min-knop achter een speler die het al heeft; klikken haalt er één af (en bij de laatste verdwijnt hij uit de lijst) *(nagelopen 24 nov 2026: de min haalt er één af (×3 → ×2) en bij de laatste verdwijnt de regel uit de lijst.)*
- [x] **Te koop bij** (DM/SP) — zet een voorwerp in de voorraad van een winkel: op het voorwerp-kaartje staat onder *Waar hoort dit bij?* een regel **Te koop** met die winkel erachter, doorklikbaar naar het voorraadtabblad. Haal je hem uit de voorraad, dan verdwijnt de regel (het is afgeleid, niet opgeslagen) *(nagelopen 24 nov 2026: de regel **Te koop** staat in het venster)*
- [x] **Geen verzonnen categorie in de filterbalk** (ALL) — in Voorwerpen staat geen chip *Zegeningen & Gunsten* meer; Blessing en Boon zijn gewone chips en staan gewoon in de lijst *(nagelopen 24 nov 2026: de trechter geeft zeventien chips — Alle, Amulet, Armor, Blessing, Boon, Consumable … — met Blessing en Boon als gewone chips en geen *Zegeningen & Gunsten*. De 78 Blessings en 20 Boons staan gewoon in het raster.)*
- [x] **Documentkaartje zonder afbeelding** (ALL) — een document zonder beeld (of met alleen een pdf of mp3 eronder) heeft geen leeg beeldvlak: het kaartje toont een klein vel perkament in zijn eigen briefstijl met de titel erop *(herschreven 24 nov 2026: de twee oude punten verwachtten een paarse typebadge op een kaart. Sinds de archieftabbladen tegels werden draagt een tegel geen badge meer — die herhaalde een rij — en zegt het perkament zelf wat voor stuk het is. Nagelopen: 18 van de 31 documenten in Grisburgh liggen er zo bij.)*
- [x] **DM-knoppen in de documentviewer** (DM) — onderaan staan *Zichtbaar/Vaag zichtbaar/Verborgen*, *Bewerken* en *Verwijderen* met icoon én woord, niet drie naamloze vierkantjes *(nagelopen 24 nov 2026: Zichtbaar · Verborgen · Bewerken · Verwijderen, alle vier met een SVG én het woord erbij.)*
- [x] **Schadepil op het kaartje** (ALL) — een wapen zonder afbeelding toont zijn schadeformule in de kaartbody en die is klikbaar (rolt in het dobbelpaneel); met afbeelding ligt hij als vanouds rechtsboven over het beeld *(nagelopen 24 nov 2026 — en dit was stuk: bij de overstap naar tegels ging de AC-pil van een harnas mee en de schadepil van een wapen niet, dus een dolk toonde nergens meer zijn 1d4. Hersteld met `_tegelWorpPillen()`; nu staat hij links boven de naamband, naast de AC-pil rechts, en gooit hij zijn formule.)*
- [ ] **Geef-knop even groot** (DM) — bij een uniek voorwerp is de hele strook *Geef aan speler* aanklikbaar, net als bij een stapelbaar of gedeeld voorwerp
- [x] **Werking als eigen secties** (DM) — vink meerdere werkingen aan: elke werking krijgt een eigen omkaderd blok met een kopje (Attack, Defense, Healing, Spell). Met alle vier tegelijk blijft het venster netjes; niets loopt over de rand *(nagelopen 24 nov 2026: elke werking krijgt zijn eigen `data-werking`-blok)*
- [x] **Werking volgt het type** (DM) — kies *Weapon* op een nieuw kaartje (Attack aan) en daarna *Armor*: het vinkje verspringt naar Defense. Zet je zelf een vinkje om, dan blijft dat staan bij een volgende typekeuze *(nagelopen 24 nov 2026: Weapon → attack, Armor → defense)*
- [x] **Dex cap alleen bij Other** (DM) — kies *Light* of *Medium* bij "Hoe telt de AC": het veld Dex cap is er niet; bij *Other* wel *(nagelopen 24 nov 2026: bij light verborgen, bij other zichtbaar)*
- [x] **Spreuken koppelen** (DM/SP) — vink *Spell* aan en zoek een spreuk: hij komt als chip onder het veld, met een kruisje om los te koppelen. Meerdere mag (Staf van Vuur heeft er twee). In het detailvenster staan ze per niveau en opent een klik het spreukvenster *(nagelopen 24 nov 2026: de kiezer kent 544 spreuken, een keuze wordt een chip ("Level 3 Fireball") met een kruisje, twee naast elkaar mag, het kruisje koppelt er één los, en in het detailvenster staat hij met zijn niveau ("Lv 1 Magic Missile") als knop naar de spreuk.)*
- [x] **De eerste spreuk vult wat leeg is** (DM) — koppel er een aan een nieuw kaartje: een lege naam krijgt *Scroll of <spreuk>* en een lege beschrijving de spreuktekst. Staat er al iets, dan blijft dat staan *(herschreven 24 nov 2026: het punt beschreef nog casting time, range, components en duration. Die worden bewust niet meer gekopieerd — ze staan in de spreuk zelf, en die is sinds de koppeling één klik verderop; `_scrollPickSpell` zegt het met zoveel woorden. Nagelopen: lege naam werd "Scroll of Fireball", lege tekst kreeg de spreuktekst, en "ZZ Eigen Staf" met een eigen tekst bleef onaangeroerd.)*
- [x] **Proefvoorwerpen** (DM/SP) — in de Testgroep staan zestien kaartjes die met `Proef` beginnen, één per categorie en per werking (los te zoeken op "Proef"). Ze zijn alleen voor de Testgroep zichtbaar; vier ervan liggen in de boedel van Test McTestface. Opnieuw aanmaken of bijwerken kan met `node scripts/testvoorwerpen.js` *(**De regel klopte niet.** Nagemeten 26 nov 2026 op de live data: ze staan niet in de **Testgroep** (de party binnen Grisburgh) maar in de **campagne `Test`** — precies de twee testplekken die CLAUDE.md zegt niet te verwarren. En het zijn er **zeventien**, niet zestien: zestien types, waarvan Armor er twee heeft. Alle vier de werkingen zitten erin (attack 3, defense 3, healing 2, spell 5) plus vijf kaartjes zonder werking. In Grisburgh staat er nul.)*
- [x] **Werking los van type** (DM) — open een Wondrous Item, Ring of Amulet: bij *Werking* vink je Attack, Defense, Healing of Spell aan en de bijbehorende velden verschijnen. Een Ring kan dus AC geven en een Wondrous Item genezen; dat kon eerst niet *(nagelopen 24 nov 2026 op een Amulet: vier vinkjes (Attack, Defense, Healing, Spell), en elk liet zijn eigen velden verschijnen — Defense de AC-velden, Healing de genezingsformule, Attack het schadeveld. Een Amulet kan dus AC geven én genezen.)*
- [x] **Type stelt een werking voor** (DM) — kies *Weapon* op een nieuw kaartje: Attack staat meteen aan. Kies daarna *Armor*: de al aangevinkte werking blijft staan (een keuze wordt nooit overschreven) *(nagelopen 24 nov 2026: Weapon → attack; daarna Healing zelf aangevinkt blijft staan bij een nieuw type)*
- [x] **Bestaande kaartjes kloppen vanzelf** (DM) — een wapen met schade komt binnen met Attack aan, een harnas met Defense, een scroll met Spell. Er is niets gemigreerd: het wordt afgeleid uit wat er ingevuld staat *(nagelopen 24 nov 2026: +1 Battleaxe kwam binnen met Attack aan, Armor of Gleaming met Defense, Scroll of Thorn Whip met Spell — zonder dat er iets gemigreerd is.)*
- [x] **Genezing is een eigen veld** (ALL) — vul een *Genezingsformule* in: op het kaartje en in het detailvenster staat een groene knop met een hartje die de formule gooit, naast (niet in plaats van) een schadeknop *(nagelopen 24 nov 2026 met een proefdrankje op 2d4+2: een groene knop met een hartje op het kaartje én in het detailvenster, zonder schadeknop ernaast. Daarna aangevuld in de campagne: Potion of Healing 2d4+2, Potion of Greater Healing 4d4+4 en Amulet of the Drunkard 4d4+4 met één charge per lange rust — alle drie overgenomen uit hun eigen tekst. Nagemeten: drinken op 20 HP gaf 9 terug (worpen 3 en 4, +2), er ging één drankje van de stapel, het laatste verdween, en op 49/50 bleef het bij 50.)*
- [x] **Typegebonden velden staan waar de melding ze belooft** (DM) — kies *Weapon*: de melding zegt dat je velden voor schade en wapeneigenschappen krijgt, en die staan direct eronder (niet pas onder de beschrijving) *(nagelopen 24 nov 2026: Weapon kiezen laat het schadeveld meteen verschijnen)*
- [x] **Streep onder het charges-blok** (DM) — *Vereist attunement* en *Niet te verkopen aan winkels* staan onder een scheidingslijn, zodat ze niet bij de charges lijken te horen *(nagelopen 24 nov 2026: `<hr class="veld-scheiding">` staat tussen de charges en *Vereist attunement*, met *Niet te verkopen aan winkels* eronder.)*
- [x] **Maximum accepteert alleen cijfers** (DM) — typ `e`, `-` of een punt in *Maximum*: er komt niets in het veld *(nagelopen 24 nov 2026: `type=number`)*
- [x] **Kenmerken zonder kader** (ALL) — in het detailvenster staan prijs, attunement en charges als losse chips op één regel, zonder omkadering die als invoerveld leest *(nagelopen 24 nov 2026: de strook heeft rand 0px en een doorzichtige achtergrond — hij leest niet als invoerveld.)*
- [x] **Verwijderen zegt wie** (DM) — de bevestiging luidt "<voorwerp> verwijderen uit de inventaris van <speler>?" *(nagelopen 24 nov 2026 in de code: `${_item} verwijderen uit de inventaris van ${_naam}?`, op beide plekken waar het kan.)*
- [ ] **Documenten** (ALL) — eigen editor en viewer (niet het detailvenster van de andere tabs); markdown met `[[links]]`; per party vrijgeven en weer verbergen
- [x] **Bestiarium** (DM) — kaartjes, statblock-modal met acties en eigenschappen, eigen editor in de Meesterkamer; spelers zien deze tab niet *(nagelopen 24 nov 2026: 44 wezens met de niveauknoppen erop)*
- [x] **Spreuken** (ALL) — filters op niveau en klasse, zoeken, detailvenster met casting time, range, components en duration; afbeelding kiezen en focuspunt zetten; glossary-tooltips op D&D-termen *(nagelopen 24 nov 2026: 523 spreuken in beeld, zoeken op een school ("necromancy" → 45), op twee woorden ("wall of fire") en op een eigenschap ("ritual" → 34) geeft alle drie resultaten; het detailvenster toont Casting Time, Range, Components en Duration en de D&D-termen dragen het lexicon (Action, V, S, Instantaneous, force).)*
- [x] **Verwijzing naar een andere spreuk** (ALL) — in een spreuktekst met `[[Wall of Force]]` staat die naam als klikbare verwijzing (opent die spreuk), niet als tekst met dubbele haken *(nagelopen 24 nov 2026 op Antimagic Field: `[[Dispel Magic]]` staat er als `a.spreuk-verwijzing`, nergens een rauwe dubbele haak, en klikken opende Dispel Magic.)*
- [ ] **Eigen spreukbeschrijving** (DM) — uitklap in het spreukdetail: schrijf een tekst, sla op, herlaad — hij blijft en vervangt de bron; leeg opslaan zet hem terug
- [x] **Overleden markeren** (DM) — kaartje markeren; de speler ziet het meteen (`entity:deceased`), party en archief tonen hem als overleden *(nagelopen 24 nov 2026 met twee sessies tegelijk (speler en DM): de speler kreeg `entity:updated {deceased:true}` en `entity:deceased {name:"Dummy Drakenbaard"}` binnen zonder te herladen, en het terugdraaien net zo.)*
- [x] **Geheimen onthullen** (DM) — een geheim vrijgeven komt live binnen bij de speler (`entity:secret`) zonder herladen; terugdraaien verbergt het weer *(nagelopen 24 nov 2026 met twee sessies tegelijk: op t+19s onthulde de DM een geheim van Ārslän en bij de speler verscheen het merkteken op de tegel (plus de toast *Geheim van Ārslän onthuld*); op t+49s draaide de DM het terug en verdween het weer — beide keren zonder herladen. **Hier zat wel een gat:** de tegel had helemaal geen merkteken meer; zie het verslag hieronder.)*
- [x] **Bladwijzers** (SP) — ☆ wordt ★ (duidelijk zichtbaar op elk portret) en blijft na herladen. Terugvinden kan op twee plekken: open het zoekvenster en typ niets — je bladwijzers staan er onder *Jouw bladwijzers* — en in het tabblad zelf staat een chip **★ Bladwijzers** in de filterbalk die de lijst terugbrengt tot wat je gemarkeerd hebt
- [x] **Korte zoekterm** (ALL) — typ één letter: je krijgt alleen kaartjes waarvan de naam daarmee begint, niet de halve campagne. Vanaf twee letters telt de hele naam mee, vanaf drie ook de teksten *(nagelopen 24 nov 2026 op 169 personages: "b" gaf er 21 — twaalf waarvan de naam ermee begint en negen waarvan een wóórd erin ermee begint (Alfira en Ramella **B**leekhamer), en niets anders. "elf" gaf er 47, dus daar tellen rol, volk en class mee; "smid" vond kaartjes die het woord alleen in hun tekst hebben.)*
- [x] **Globaal zoeken** — sneltoets of vergrootglas; het venster is perkament (niet donker); resultaten uit alle types door elkaar, klikken opent het juiste kaartje; als speler zie je alleen wat vrijgegeven is *(nagelopen 24 nov 2026: het venster is perkament (#f8f0de), resultaten staan per soort onder elkaar en elke regel draagt een `onclick` naar het juiste kaartje. Wat een **speler** er ziet is niet meegemeten — dat vraagt een tweede sessie.)*
- [x] **Spreuken en bestiarium in het zoeken** (ALL) — zoek op een spreuknaam of een monster: ze staan onder eigen kopjes, met een chip om erop te filteren, en klikken opent het spreukvenster respectievelijk het statblock *(nagelopen 24 nov 2026: "fireball" gaf een kopje *Spreuken*, "goblin" een kopje *Bestiarium*, en er staan negen chips om op soort te filteren (Alles · Personages · … · Spreuken · Bestiarium · Naslag) die ook echt filteren.)*
- [x] **Zoeken laat zien wáárom** (ALL) — zoek op een naam die alleen in de tekst van een ánder kaartje voorkomt: onder dat kaartje staat het stukje tekst met de term erin gemarkeerd; de regel waar je op staat blijft goed leesbaar en de kopjes hebben SVG-iconen (geen emoji) *(nagelopen 24 nov 2026: "smid" gaf bij Avi en Embric het fragment "… schilden en ander wapentuig. De **smidse** wordt bestierd door twee mannen …" met de term in een `.gs-hl`, en de drie kopjes dragen alle drie een SVG-icoon zonder emoji.)*
- [x] **Zoeken zet de naam bovenaan** (ALL) — zoek op een deel van een naam: het kaartje zelf staat boven kaartjes die die naam alleen in hun tekst noemen *(nagelopen 24 nov 2026: "brok" gaf zes treffers met **Brok** bovenaan en Lysander, Matall en Mikail — die hem alleen noemen — eronder.)*
- [ ] **Filters en sortering** (ALL) — de trechter per type (winkel, subtype, rariteit), sorteren op naam, en of de keuze blijft staan als je een kaartje opent en terugkomt
- [x] **Zichtbaarheid per party** (DM) — een kaartje vrijgeven aan de ene party en niet aan de andere; wissel van party en controleer beide kanten *(gedekt: `filter` → een verborgen kaartje valt weg voor de speler; `kaartje-per-party` → de gedaante staat per party; `alias` en `verraad-per-party` → onthullen is per party, aan beide kanten)*
- [ ] **Voorwerp aan een speler geven** (DM) — vanuit het kaartje toewijzen aan een personage; het verschijnt in zijn boedel met de juiste rariteit
- [x] **Voorraad van een winkel** (DM) — regels toevoegen, prijzen zetten, uitverkocht markeren per party *(gedekt: `winkel-schappen` → geeft elke party haar eigen schappen, en ververst na een lange rust; `winkel-en-rust` → zet een regel zonder bestaand kaartje niet op uitverkocht)*
- [ ] **Tabvolgorde bij een locatie** (DM) — de bewerkmodus toont Informatie, Beeld, Kaart, Winkel in die volgorde; het detailvenster zet Kaart vóór Voorraad
- [ ] **Voorraad inladen: erbij of in plaats van** (DM) — laad een winkel in terwijl er al regels staan: er wordt gevraagd of je toevoegt of vervangt, en bij toevoegen komen dubbele namen er niet twee keer in
- [ ] **Voorraadrijen even breed** (DM) — een regel mét gekoppeld kaartje is even breed als een regel zonder; het vinkje houdt zijn plek
- [ ] **Prijzen met een komma in de winkel** (SP) — zet `1,50` als prijs in de voorraad en koop er twee: er gaat 3 florinde af
- [ ] **Wisselend assortiment ververst op rust** (DM/SP) — zet *Toon steeds maar een deel*, vul `1d8` bij aantal en kies *na een lange rust*: de schappen blijven gelijk tot je rust, en daarna ligt er iets anders. Met `3` liggen er altijd precies drie; *nooit meer dan* begrenst de worp
- [x] **De speler ziet niet wat er níét ligt** (SP) — bij een wisselend assortiment krijgt de speler alleen de actieve regels; de kolom *In schap* is DM-only en de rest van de voorraad is voor hem onzichtbaar. Kopen van iets dat er niet ligt lukt niet, ook niet als je de naam kent
- [x] **Elke party haar eigen schappen** (DM/SP) — laat party 1 rusten: de schappen van party 2 blijven staan. En wat een speler ziet hangt aan zíjn party, niet aan de party waar de DM naar kijkt
- [ ] **Inkopen vraagt eerst** (DM) — vink twee regels aan met een bedrag en druk op Inkopen: je krijgt een opsomming met het totaal en de vraag of je doorgaat. Annuleren verandert niets; doorgaan geeft een melding in beeld ("2 voorwerpen ingekocht voor 5,00") en de lijst schuift niet naar boven weg
- [ ] **Aantal in de schappen is een bereik** (DM) — vul 2 tot en met 5 in: er ligt elke verversing een aantal daartussen, nooit meer dan er in de voorraad zit
- [ ] **Deelt schappen met** (DM) — wijs een andere winkel aan in de keuzelijst: onder het veld staat met welke winkel je deelt, klikbaar naar dat kaartje. Beide winkels tonen daarna dezelfde selectie en verversen tegelijk. Zet je de koppeling leeg, dan krijgt deze winkel weer een eigen selectie — de voorraadlijst blijft ongemoeid
- [ ] **Eén kaartje per voorraadregel** (DM) — koppel hetzelfde voorwerpkaartje aan een tweede regel: dat wordt geweigerd met de melding aan welke regel het al hangt
- [ ] **Kaartje dat verdwijnt zegt dat** (ALL) — laat een geopend kaartje ondertussen verwijderen of verbergen en ververs het venster: er staat "Dit kaartje is niet meer beschikbaar" in plaats van oude inhoud waar je niets mee kunt
- [x] **Diensten betalen uit de partybeurs** (SP) — zet de gedeelde beurs aan en maak de eigen beurs leeg. Een voorspelling bij Ursula, een opdracht bij De Gock, een inzet of lening bij de Tweespalt en een boete bij De Heeren gaan allemaal van de partybeurs; het bedrag dat je daarna in beeld ziet klopt ook. Zet de gedeelde beurs uit en het gaat weer van de eigen
- [ ] **Te weinig geld zegt hoeveel** (SP/DM) — koop iets van 500 fl met 12,50 op zak: er staat "Niet genoeg geld — je komt 487 Florinde 5 Knaker tekort". Bij *Afrekenen* door de DM staat hetzelfde tekort in het paneel. Met de gedeelde beurs aan wordt die gemeten, niet de eigen
- [ ] **Inkoopbedrag is per stuk** (DM) — neem drie stuks over à 2,00: er wordt 6 florinde bijgeschreven, en naast het veld staat `= 6,00`
- [ ] **Kolomkoppen in de voorraad** (DM) — de kolommen heten *In schap*, *Uitverkocht* en *Afrekenen*, niet ✦, UV en —
- [ ] **Inventory van de party klapt open en dicht** (DM) — de knop onder de voorraad opent de lijst en sluit hem weer; de kolommen lopen gelijk, ook op regels met een aantal-teller
- [ ] **Inkopen** (DM) — de knop heet *Inkopen*; na afloop staat er hoeveel er ingekocht is en is de lijst bijgewerkt. Met de gedeelde beurs aan gaat het geld naar de partybeurs, anders naar de speler
- [ ] **Knoppen onder de bewerkmodus** (DM) — *Opslaan*, *Verwijderen* en *Annuleren* staan met icoon én woord; verwijderen is rood
- [ ] **Stapelbaar kopen levert het aantal dat je betaalt** (SP) — koop er drie van een stapelbaar voorwerp: er gaat drie keer de prijs af én er staan er drie in je boedel. Koop daarna nog eens: de winkel is niet "uitverkocht"
- [x] **Gedeelde beurs betaalt in de winkel** (SP) — zet de gedeelde beurs aan, maak je eigen beurs leeg en koop iets: het lukt en het geld gaat van de partybeurs. Verkopen aan de winkel schrijft ook dáár bij
- [ ] **Gedeeld voorwerp heeft geen aantal-knopjes** (SP) — een voorwerp op *Meerdere spelers — ieder één exemplaar* toont in de Boedel géén − en +; die gaven een foutmelding omdat de server een aantal daar niet aanpast
- [ ] **De Boedel is een raster** (SP) — open Boedel met een stuk of zes voorwerpen: ze staan als kleine kaartjes in twee kolommen (telefoon) of drie (breed), met de zeldzaamheidsrand uit het archief, ×N bij een stapel en ⚡ n/m bij charges. Klik er een: het venster toont beeld, beschrijving, charges, aantal en *Geven aan…*; ← / → bladert naar het buurkaartje. Verbruik een charge in het venster: het venster én het kaartje eronder lopen mee. Geef het weg: het venster gaat dicht en het kaartje is weg
- [ ] **Personages als tegels** (ALL) — open Personages: kleine kaartjes met alleen beeld en naam. Tik er een: hij wordt 2×2 groot (de rest schuift opzij), en elke volgende tik draait hem naar het volgende blad (gegevens, beschrijving, roddels, geheimen; een speler ziet alleen wat verteld/onthuld is en lege bladen bestaan niet). Het vergrootknopje laat het detailvenster uit de tegel groeien, sluiten laat het erin terugkrimpen; Escape maakt de tegel weer klein. Zoek op een woord uit een roddel en open die tegel: hij staat meteen op het roddelblad
- [ ] **Tegel wisselen** (ALL) — open een tegel, tik daarna een andere aan: de eerste wordt klein terwijl de tweede groot wordt, de rij schuift op, en tegels die naar een andere rij springen vervagen in plaats van schuin over het raster te vliegen. Tekstbladen zijn effen perkament (geen plaat erdoorheen) met een klein portret in de kop
- [ ] **Houding vanuit de tegel** (DM) — open een NPC-tegel: in de voetbalk staat een hartje in de kleur van zijn houding. Tik erop: een verticaal schuifje met de vijf treden en hun namen. Kies er een: na anderhalve seconde volgt de melding, de tegel blijft open en het hartje neemt de nieuwe kleur aan
- [ ] **Locaties als tegels** (ALL) — een locatie zonder beeld toont het icoon van haar type; mét beeld staat dat icoon klein boven de naam. Open de tegel: het gegevensblad noemt type, gebied en wie er hoort (een NPC die de party niet kent staat er als *onbekend*)
- [ ] **Organisaties als tegels** (ALL) — het gegevensblad begint met het motto in cursief, dan type, gebied en leden; de DM heeft het houdingshartje in de voetbalk
- [ ] **Voorwerpen als tegels** (ALL) — de zeldzaamheidsrand en de glans van Very Rare/Legendary staan op de tegel, Armor heeft zijn AC-pil; het gegevensblad noemt Rarity, Attunement, Damage/Healing, Armor Class, Charges en Properties
- [x] **Documenten als tegels** (ALL) — een document zonder plaatje ligt er als klein schuin vel in zijn eigen briefstijl (hand, drukwerk, knipsel…) met de titel erop. Open hem: naast beschrijving is er een blad *Tekst* met het perkament zelf; een gecodeerde brief staat daar voor de speler gehusseld *(nagelopen 24 nov 2026: 18 van de 31 documenten hebben geen plaat en liggen er als `.tegel-perkament` met hun titel erop, in hun eigen briefstijl (`data-stijl="oud"` bij de Chantageaantekeningen); openklappen geeft een blad met het perkament zelf. Hoe een gecodeerde brief er voor een **speler** uitziet is niet meegemeten.)*
- [ ] **Bestiarium als tegels** (ALL) — wezens als beeld + naam (schedel zonder beeld); open: gegevens (Creature Type, Size, Alignment, Challenge; voor de DM ook het kennisniveau), beschrijving en roddel. De letter O/N/D/V wisselt het niveau en het raster loopt mee; het vergrootknopje laat het statblok uit de tegel groeien
- [x] **Spreuken als tegels** (ALL) — open Spreuken: een spreuk zonder plaat staat op de kleur van zijn school met het schoolteken, het level linksboven (C = cantrip). Tik Fireball open: bladen plaat → gegevens (Casting Time, Range, Components, Duration, Classes) → beschrijving → At Higher Levels; zoek op *fire* en hij opent meteen op de beschrijving. Het vergrootknopje laat het spreukvenster uit de tegel groeien en sluiten laat het erin terugkrimpen. Als speler: de plus in de voetbalk vraagt de spreuk aan (zandloper), na goedkeuren staat er een groen vinkje op de dichte tegel; een spreuk zonder SRD-tekst heeft op het beschrijvingsblad een knop *Lees hem elders* *(nagelopen 24 nov 2026: Fire Bolt draagt een **C** linksboven en Fireball een **3**; zonder plaat staat de tegel op de schoolkleur (#4a1000 bij Evocation) met het schoolteken, en openklappen gaf plaat → Gegevens → Beschrijving → At Higher Levels en weer terug.)*
- [ ] **Material components** (ALL) — open Revivify in het spreukenboek: onder de gegevens staat *Material* met 300 fl en *Verbruikt*, op *Voorraad* 0×. Vink een slot af: het bolletje blijft vrij en er komt *Je materiaal is op* met *Toch casten* / *Niet casten*; zet de voorraad op 2 en vink af: 1×. Zet als DM bij Instellingen → Campagne *Kostbaar materiaal mag uit de beurs* aan: bij een lege voorraad staat er nu een voorgevuld bedrag met *Afrekenen en casten*, de beurs zakt met dat bedrag en het slot gaat dicht; met te weinig geld komt er een melding en blijft alles staan. Fireball (vleermuisguano) staat op *Bij de hand* en telt niets af. Dat is één knop achter het materiaal: tik erop en hij wisselt met *Voorraad*
- [ ] **Het lint op een telefoon** (SP) — markeer een spreuk als favoriet: het lint valt langs de linkerrand en eindigt met een inkeping net boven het pijltje naar de vorige bladzijde. Op de computer hangt het in het midden onder het boek uit
- [ ] **De tekst begint hoger** (SP) — bij een Concentration-spreuk staat bij Duration alleen nog *Up to 1 minute*. Schuif op een telefoon door een lange tekst: de plaat klapt in en je leest over bijna het hele scherm; schuif naar boven of blader door: hij is er weer. Tik je onderweg op een slot, dan klapt hij open en zie je de cirkel ontladen
- [ ] **Favorieten-stapel** (SP) — geef drie personages een ster: ze verdwijnen uit de rij en liggen als stapel linksboven met het aantal. Tik op de stapel: ze waaieren uit naar een eigen rij met een rood lint en de rest schuift omlaag; nog een tik en ze vliegen terug. Zoek of filter: de stapel is weg en de favorieten staan op hun gewone plek met lint. Als DM is er geen ster en geen stapel
- [ ] **Hit Dice na een lange rust** (SP) — verbruik er vier van de vijf (Wizard 5): je krijgt er twee terug, niet drie. Met maar één Hit Die in totaal krijg je die ene terug
- [ ] **Overnachting staat in beeld** (SP) — lange rust in de herberg: in de overlay staat wat het je kostte ("2 Florinde voor de overnachting"), en de knop *Sluiten* staat op zijn eigen regel onder het lijstje
- [ ] **Character sheet als het printblad** (DM) — het tabblad van een speler toont dezelfde indeling als de pdf: links abilities met saving throws en skills (bolletje voor proficiency, dubbel voor expertise), rechts AC/Initiative/Speed/Proficiency, de passieve scores, HP en spell save DC, daaronder proficiencies en de spreuken per niveau. De cijfers komen uit hetzelfde profiel als de print, dus scherm en papier zeggen hetzelfde
- [ ] **NPC toont een statblock** (DM) — bij een NPC of god staat op dat tabblad het statblock in de vorm van het bestiarium, niet een half ingevuld character sheet
- [ ] **Uitleg bewerken** (DM) — het potlood náást de helpknop is weg; open de uitleg en er staat rechtsboven *Bewerken* (alleen voor de DM)

- [ ] **Blad afdrukken** (DM) — open het tabblad van een spelerspersonage: het heet *Character Sheet* en de knop *Blad afdrukken* opent zijn eigen blad in een nieuw tabblad (printen of bewaren als pdf). Bij een NPC, dier of god heet het tabblad *Statblock* en opent *Statblock afdrukken* een printvenster met alleen dat blok — bij een huisdier het tier dat bij het level van het baasje hoort

- [ ] **God-kaartje** (DM) — type *god*: Origin en Class verdwijnen uit de editor, Domein en Heilig symbool komen ervoor in de plaats; het domein staat op het kaartje en in de kopregel van het detailvenster. Wissel van type en terug: de velden verschijnen en verdwijnen meteen

- [ ] **Locatietypes gegroepeerd** (DM) — de typelijst staat in groepen (*Met eigen instellingen*, Gebied, Gebouw, Landschap, Overig); een bestaand kaartje houdt zijn type, en een type dat niet meer in de lijst staat krijgt een eigen regel *Nog uit een oudere lijst* in plaats van leeg te lopen
- [ ] **Gebied is een koppeling** (DM/ORG) — het veld heet Gebied (was Wijk) en zoekt in de locatiekaartjes: staat er al *Haveplein*, dan verschijnt eronder een knop naar dat kaartje. Vrije tekst mag ook; typ je iets dat niet bestaat, dan biedt hij aan er een leeg kaartje voor te maken
- [ ] **Wie hoort hier bij** (DM/ORG) — één lijst met per regel een naam (personage óf organisatie) en een rol (Eigenaar, Waard, Personeel, Stamgast…). Bestaande eigenaar-tekst staat er bij het openen al in als regel *Eigenaar*, en blijft na opslaan ook als los veld bestaan (campagneboek). In het detailvenster staan de gekoppelde namen als knop, de losse namen als tekst
- [ ] **Herberg koppelen** (DM) — locatie met type *Herberg*: vinkje *Dit is de herberg van de campagne* zet de dienst op dit kaartje; een andere herberg aanvinken laat de vorige vanzelf los (het is één veld)
- [ ] **Tempel aan een god** (DM) — locatie met type *Tempel*: keuzelijst met de goden uit de Tempel-dienst; een god die al elders hangt staat er met *staat nu elders* bij en verhuist als je hem kiest. Zichtbaar in de Meesterkamer bij die god
- [ ] **Organisatie aan een factie** (DM) — op een organisatiekaartje kies je een factie uit het Facties-paneel; die koppeling is dezelfde als `entityId` daar
- [ ] **Dungeonkaart aan een locatie** (DM) — kies een dungeonkaart en eventueel één kamer; zonder kaart staat de kamerlijst uit. Bewaart mee met Opslaan (het is data van het kaartje, niet van de dienst)
- [ ] **Speld zetten vanaf het kaartje** (DM) — in de editor het tabblad **Kaart**: kies een kaart, klik in het beeld en de speld staat er. Nog eens klikken verplaatst hem, *Van de kaart halen* wist hem. Controleer op het Kaart-tabblad van de app dat hij op dezelfde plek staat
- [ ] **Inzoomen bij het plaatsen** (DM) — met − en + tot 600%; ingezoomd **sleep** je de kaart om te schuiven (niet de afbeelding naar een nieuw tabblad), en een klik komt nog steeds op dezelfde plek uit. Na het zoomen staat de speld weer in beeld
- [ ] **Terug uit de fullscreen-kaart** (DM/SP) — vanuit het tabblad Kaart naar de hele kaart: linksboven staat een knop met de naam van het kaartje die je terugbrengt in dat detailvenster. Open je de kaart vanuit de galerij, dan staat die knop er niet
- [x] **Kaart als eigen tabblad** (DM) — een locatiekaartje heeft in de editor het tabblad *Kaart*, met daarop de speld én de dungeonkoppeling; in het detailvenster verschijnt het alleen als er ook echt een speld of een plattegrond aan hangt *(nagelopen 24 nov 2026: de locatie-editor toont Informatie · Beeld · Kaart; een locatie zonder speld krijgt in het venster geen kaartblad)*
- [ ] **Dubbelklikken zoomt** (DM) — dubbelklik in de kaartpicker zoomt in op die plek; op de hoogste stand zoomt hij weer helemaal uit
- [ ] **Speldknop op elk kaartje** (DM/SP) — een locatie met een speld heeft rechtsonder op zijn kaartje een knopje dat de juiste kaart opent, óók zonder dat je het Kaart-tabblad eerst bezocht hebt
- [ ] **Uitleg per tabblad** (DM/SP) — rechts in de tabbalk van een kaartje staat één boekje, dat meeloopt met het open tabblad, met doorklikstappen die de hele pagina afgaan. Staat er voor een tabblad niets, dan staat er ook geen knop
- [ ] **Andere uitleg in kijken dan in bewerken** (DM) — het detailvenster is wat een speler ziet, dus die uitleg gaat over lezen en ontdekken; de editor gaat over invullen. Open dezelfde locatie in beide en vergelijk: het zijn andere teksten (`hulp_kijk_*` en `hulp_bewerk_*`), allebei apart aan te passen
- [ ] **Koppelingen alleen waar ze bestaan** (DM) — de sectie *Koppelingen* op een locatie verschijnt alleen bij type Herberg of Tempel; wissel het type en hij verschijnt of verdwijnt meteen. Bij een organisatie staat hij er altijd (factiekeuze)
- [ ] **Dungeon volgt de mist** (SP) — koppel een locatie aan één kamer van een plattegrond: de speler ziet het Dungeon-blok pas als zijn party toegang tot die kaart heeft **én** die kamer onthuld is. Een andere kamer onthullen helpt niet. Zonder gekoppelde kamer volstaat toegang tot de kaart. De speler krijgt nooit de kale plattegrond te zien — alleen de naam en de knop naar de dungeonweergave, mét mist
- [ ] **Speld bij een nieuw kaartje** (DM) — maak een nieuwe locatie, zet vóór het opslaan al een speld: na *Opslaan* staat hij op de kaart. De koppelingen aan dienst/dungeon verschijnen pas ná het bewaren
- [ ] **Op de kaart in het detailvenster** (DM/SP) — tabblad *Kaart*: een uitsnede rond de speld plus *Toon op de hele kaart*. Die knop sluit het venster en opent **die kaart** fullscreen (met sluitknop) — eerder kwam je in de kaartengalerij zonder weg terug. Tabblad *Dungeon* toont de gekoppelde plattegrond, de kamer en een knop om hem te openen
- [ ] **Verkoper staat bij Hoort bij** (DM) — het losse blok *Verkoopt bij* is weg; het staat nu als regel **Verkoper** in de Hoort bij-lijst, en doorklikken opent nog steeds het voorraadtabblad van die winkel
- [ ] **Eigenaar van een dier per party** (DM) — bij een dier staat één regel per party met de spelers van díé party. Zo kan hetzelfde dierkaartje in twee party's meelopen, elk met een eigen baasje, zonder van groep te wisselen
- [ ] **Koppelingen bewaren zichzelf** (DM) — herberg, god en factie liggen in meta.json en worden bij het wisselen meteen bewaard (toast), zónder op Opslaan te drukken
- [ ] **Kaartje aanmaken vanuit een koppelveld** (DM) — typ bij *Wie hoort hier bij?* of bij *Gebied* een naam die nog niet bestaat: er verschijnt een vraag — *“Klaas Kolder” heeft nog geen kaartje. Aanmaken als [Personage] [Organisatie]?* Bij Gebied staat er alleen [Locatie]. Klikken maakt een leeg kaartje (een personage krijgt subtype NPC en staat overal verborgen) en de regel wordt meteen een klikbare koppeling. Zonder klik gebeurt er niets — de naam blijft dan gewoon als tekst staan
- [ ] **Koppeling naar iets onontdekts** (SP) — zet een locatie zichtbaar waarvan de eigenaar nog verborgen is: de speler ziet de náám wel staan (die schreef de DM op dat kaartje), maar hij is geen knop en er valt niet op door te klikken. Zodra dat kaartje onthuld wordt, wordt hij het wél. Zelfde voor Gebied; de dungeonkoppeling ziet de speler helemaal niet
- [x] **Organisatie compleet** (DM) — een organisatiekaartje heeft nu ook **flavour teksten**, **geheimen** en **aantekeningen voor de DM**, net als een personage of locatie; onthullen gaat per regel en per party. De doodskop-knop heet hier *Opgeheven* *(gedekt sinds 26 nov 2026: `kaartje-formulier` → een organisatie draagt roddels, geheimen én aantekeningen, net als een personage. Het onthullen per party loopt langs dezelfde `_geheimRegels` als overal; zie `geheime-verbinding` en `onthulstand`.)*
- [ ] **Organisatietypes gegroepeerd** (DM) — de typelijst staat in groepen (Macht & bestuur, Handel & ambacht, Geloof & kennis, Onderwereld, Overig); bestaande types houden hun waarde
- [ ] **Factie op het kaartje** (DM/SP) — is de organisatie aan een factie gekoppeld, dan staat dat bij *Hoort bij* als rol **Factie**, met een knop naar dat factiepaneel. Een speler ziet hem alleen als de factie voor zijn party onthuld is
- [ ] **Organisatie: leden op hun eigen tabblad** (DM) — *Wie hoort hier bij?* en *Hoort bij* staan bij een organisatie op het tabblad **Organogram**, niet meer bij Informatie. Bij een locatie blijft de lijst gewoon bij Informatie staan
- [ ] **Valt onder leest als bijzin** (DM) — het veld staat ingesprongen onder de regel waar het bij hoort, met het label *Valt onder* ervoor; leeg betekent bovenaan
- [ ] **Gedeelde bovenste plek** (DM) — twee leiders zonder chef staan naast elkaar bovenaan; de rest hangt onder de héle rij, niet onder de eerste. Met expliciete chefs krijgt elke leider zijn eigen tak
- [x] **Aantekeningen overal op dezelfde plek** (DM) — *Aantekeningen voor de DM* is het laatste veld op Informatie bij alle vier de soorten kaartjes, en is hetzelfde vak als in het detailvenster (typen slaat direct op) *(nagemeten en bewaakt 26 nov 2026: `tests/kaartje-formulier.test.js` → `persoonlijkheid` is het laatste veld bij **alle vijf** de soorten, documenten erbij. Kanarie: zet er één veld onder en de toets valt om.)*
- [ ] **Kopbalk** (DM/SP) — één uitklapmenu tegelijk: Archief openen sluit Logboek en Diensten. Hoveren doet niets (bewust: naast deze drie staan knoppen zonder menu). Het actieve tabblad heeft geen eigen gele vlak meer, alleen het gouden streepje
- [ ] **Onbekende leden** (SP) — een lid van wie de speler het kaartje nog niet kent staat als **Onbekend** in *Wie hoort hier bij?* én in het organogram: de rol blijft staan (dát er een penningmeester is mag je weten), de naam niet. Een naam die nooit aan een kaartje gekoppeld was blijft wél gewoon leesbaar. Hangt er iemand ónder zo'n onbekende, dan blijft die tak gewoon staan met *Onbekend* erboven
- [ ] **Organogram** (DM/SP) — tabblad *Organogram* op een organisatie met leden: een boom met portretjes, namen en rollen, doorklikbaar. Vul bij *Wie hoort hier bij?* het veld **Valt onder** om de structuur te bepalen; laat je dat leeg, dan maakt hij een tweelaags schema op rol (leiders boven). Een kring (A onder B, B onder A) zet iedereen naast elkaar in plaats van vast te lopen
- [ ] **Hernoemen loopt door in koppelingen** (DM) — hernoem een personage dat ergens eigenaar of lid is: op dát kaartje staat meteen de nieuwe naam, ook in *Valt onder* van het organogram en in het losse eigenaar-veld. Hernoem een locatie die als *Gebied* gebruikt wordt: idem
- [ ] **Verwijderen laat geen dode knop achter** (DM) — gooi een gekoppeld personage weg: zijn naam blijft in *Wie hoort hier bij?* staan, maar hij is geen knop meer
- [x] **DM-gereedschap blijft van de DM** (SP) — vul *Aantekeningen voor de DM* in en zet het kaartje zichtbaar: een speler ziet het niet, óók niet in de netwerktab. Idem voor de verraad-administratie en de bijhouding van vertelde roddels *(gedekt: `filter` → DM notes are never visible to players + DM-gereedschap zit niet in het antwoord voor een speler)*
- [ ] **Verkoopt bij staat bij de verbindingen** (DM) — op een verkoperskaartje staat *Verkoopt bij* onderin de sectie **Waar hoort dit bij?**, met een streepje ertussen; niet meer als los veld elders op het blad
- [ ] **Rol vult aan** (DM) — het rolveld bij *Waar hoort dit bij?* stelt dezelfde rollen voor als bij *Wie hoort hier bij?* (Eigenaar, Lid, Personeel…)
- [ ] **Nieuw kaartje verschijnt meteen** (DM) — maak vanuit een koppelveld een leeg kaartje aan en ga naar dat tabblad: het staat er. Eerder zag je het niet en maakte je met + per ongeluk een tweede
- [ ] **Valt onder kiest uit de eigen lijst** (DM) — het veld *Valt onder* stelt alleen namen voor die al bij deze organisatie staan, niet de hele campagne; voeg iemand toe en hij staat er meteen bij
- [ ] **Organogram tekent live mee** (DM) — vul bij een organisatie namen, rollen en *Valt onder* in: onder de lijst groeit het schema mee terwijl je tikt, dus een tikfout in een chefnaam zie je meteen
- [ ] **Naam in de kop van de editor** (DM) — bovenaan staat *Locatie bewerken › De Swarte Cat*; tik je in het naamveld een andere naam, dan loopt de kop mee. Bij een nieuw kaartje begint er *Nieuwe locatie* te staan en verschijnt de naam zodra je hem tikt — maak je hem weer leeg, dan verdwijnt ook de chevron
- [x] **Twee rollen op dezelfde plek** (DM) — zet bij *Waar hoort dit bij?* dezelfde locatie twee keer neer, één keer als Eigenaar en één keer als Verkoper: na opslaan staan ze er allebei nog, en op dat kaartje staan ze allebei bij *Wie hoort hier bij?*. Tik je twee keer exact dezelfde rol in, dan blijft er één over *(gedekt: `koppelingen` → meerdere rollen op dezelfde plek blijven staan)*
- [x] **Hoort bij vanaf het personage** (DM) — op een personage- of organisatiekaartje staat een sectie *Hoort bij*: kies een locatie of organisatie plus een rol en druk op Opslaan. Die regel verschijnt daarna bij *Wie hoort hier bij?* van dát kaartje — het staat maar op één plek. Weghalen werkt ook beide kanten op *(gedekt: `koppelingen` → "hoort bij" schrijft in het doelkaartje en haalt het er ook weer uit)*
- [ ] **Melding bij een type met extra's** (DM) — Winkel, Herberg en Tempel staan gewoon bij de gebouwen (geen aparte groep meer). Kies er een: onder de keuzelijst staat wat dat oplevert, met een link naar *Koppelingen* die ernaartoe springt en de sectie kort laat oplichten. Bij andere types staat er niets
- [ ] **Gevonden kaartje in het veld** (DM) — zodra een naam in *Gebied*, *Wie hoort hier bij?* of *Hoort bij* een bestaand kaartje raakt, verschijnt het type-pictogram rechts in het invoerveld (klikbaar naar dat kaartje); de losse regel eronder is weg
- [ ] **Geheime verbinding** (DM/SP) — hang in *Wie hoort hier bij?* een regel aan een geheim (het slotje achter de regel). De speler ziet die regel dan helemaal niet — ook geen "onbekend"-regel, want dát er iemand is, is hier de clou. Onthul dat geheim: de verbinding verschijnt aan beide kanten. Terugdraaien verbergt hem weer
- [ ] **Geheim kiezen zonder tussentijds opslaan** (DM) — tik een nieuw geheim in het veld *Geheimen*, klik daarna op het slotje bij een verbinding: het net getikte geheim staat er al tussen. Ook de geheimen van het gekoppelde kaartje staan in de lijst
- [ ] **Document als kaartje** (DM/SP) — open Documenten: de kaartjes zien eruit als personages en locaties (beeld, naam, type in de ondertitel), de filterchips filteren op documenttype en het detailvenster toont beschrijving, perkamenttekst en — bij een pdf of geluidsfragment — het bestand eronder
- [x] **Vijf spreuken erbij** (ALL) — zoek op *Confusion*, *Disintegrate*, *Flame Blade*, *Greater Restoration* en *Vitriolic Sphere*: die stonden niet in de lijst en staan er nu met volledige tekst, in elke campagne. *Bigby's Hand* staat er één keer (niet dubbel als "Arcane Hand") *(nagelopen 24 nov 2026: Confusion, Disintegrate, Flame Blade, Greater Restoration en Vitriolic Sphere staan er alle vijf, en Bigby’s Hand precies één keer — "Arcane Hand" bestaat niet als aparte regel.)*
- [ ] **Naslag elders instelbaar** (DM) — Instellingen → *Naslag elders*: vul een eigen sjabloon in met `{naam}` erin en open in een tweede campagne een spreuk zonder tekst; de knop wijst naar jouw adres. Leeg = de zoekpagina van D&D Beyond
- [ ] **SRD-tekst bij class features** (DM/SP) — in een campagne zonder bronteksten heeft *Rage* (Barbarian) gewoon zijn volledige beschrijving; een feature van een niet-SRD-subklasse heeft die niet en toont de verwijzing. Backgrounds blijven leeg (die staan niet in de SRD)
- [ ] **Naslag-chip op het spreukkaartje** (ALL) — in zo'n campagne staat op een spreuk zonder tekst (Booming Blade, Blade Ward) een chip *Naslag* tussen Ritual en Concentration; klikken opent de zoekpagina in een nieuw tabblad zonder het spreukvenster te openen. Bij een spreuk mét tekst staat die chip er niet
- [ ] **Ook bij class features** (DM/SP) — open in een campagne zonder bronteksten een feature in de Progressie-tijdlijn: geen leeg vak maar dezelfde mededeling met een knop naar buiten
- [ ] **SRD-tekst in een tweede campagne** (DM) — log in bij een campagne zónder `bronTeksten` en open *Fireball*: de volledige beschrijving staat er, met onderaan de regel "Tekst uit de SRD 5.2 · CC BY 4.0". Open *Booming Blade* (niet in de SRD): daar staat geen tekst maar een verwijsblok met een knop naar buiten. In Grisburgh zelf verandert er niets — daar staat de PHB-tekst en geen bronregel
- [ ] **Eigen spreuk schrijven** (DM) — Spreuken → de +-knop naast het boekje in de kop: vul minstens een naam in, kies niveau en school, vink componenten/klassen aan en sla op. De spreuk staat tussen de rest met een tag *Eigen*, is doorzoekbaar, en een speler met die klasse ziet hem onder *Alleen mijn klasse*. Een spreuk met alléén een naam (geen school) hoort óók in de lijst te staan. De klassenlijst bevat ook de eigen klassen van de campagne. In bewerkmodus staat de naam van de spreuk in de kop. Bewerken en verwijderen kan vanuit het spreukdetail; verwijderen laat de kopie in het boek van een speler staan
- [ ] **Herkomst van een eigen spreuk** (DM) — maak er een aan en kies bij *Herkomst* "Overgenomen uit ander materiaal": op het kaartje staat de tag *Overgenomen* in rood in plaats van *Eigen*. Herlaad: de keuze staat er nog en staat ook in het bewerkformulier. Niets kiezen mag ook — dan blijft het *Eigen*
- [ ] **Een spreuk aanvragen** (SP) — klik in de bibliotheek op + bij een spreuk die nog niet in je boek staat: de knop wordt een zandloper (*Aangevraagd — wacht op de DM*) en de spreuk staat nog **niet** in je spreukenboek. Herlaad: de zandloper blijft staan
- [ ] **Verzoek goedkeuren of weigeren** (DM) — bovenin het spreukentabblad staat een balk met naam, spreuk en een cursieve regel *Wizard 8 · Level 1 · staat (niet) op die lijst*. Goedkeuren zet de spreuk in het boek van die speler en stuurt hem een melding; weigeren doet dat niet, maar hij mag het daarna opnieuw vragen
- [ ] **De DM schrijft wél direct** (DM) — zet vanuit een spelersblad een spreuk in een boek: die komt er meteen in, zonder verzoek
- [x] **Wie kent deze spreuk** (DM) — open een spreuk die een speler in zijn boek heeft: onder de knoppen staat *Wie kent deze spreuk?* met naam, party en of hij prepared is (en of er nu op geconcentreerd wordt). Kent niemand hem, dan staat dat er ook *(nagelopen 24 nov 2026 op Magic Missile: "Wie kent deze spreuk? · Lindar Wildebras (Cleopas, Mercule, Sharari en Lindar) · Proto Toverstaf".)*
- [x] **Ritual en concentration filteren** (ALL) — achter de scholen staan twee knoppen; *Ritual* laat 33 spreuken over, *Concentration* de spreuken met concentratie. Ze combineren met niveau, school en klasse *(nagelopen 24 nov 2026: *Ritual* liet er precies 33 over, *Concentration* 226 van de 523.)*
- [x] **Spreuken zijn te linken** (ALL) — open `…/grisburgh#spreuken` of herlaad de pagina met die hash: je landt op het spreukentabblad, niet op Personages. Idem voor `#bestiarium` en `#relatiemap` *(nagelopen 24 nov 2026: `…/grisburgh#spreuken` en `…/grisburgh#bestiarium` landen allebei op hun eigen tabblad, niet op Personages.)*
- [x] **Zoeken in de spreukenbibliotheek** (ALL) — zoek op *necromancy* (school), *wall of fire* (twee woorden) en *ritual*: alle drie geven resultaten, met de spreuk zelf bovenaan. Zoeken op een woord uit de beschrijving werkt vanaf drie letters *(nagelopen 24 nov 2026: "necromancy" 45, "wall of fire" 4 met Wall of Fire bovenaan, "ritual" 34.)*
- [ ] **Schoolfilter bij spreuken** (ALL) — de scholen zitten achter de trechterknop (niveau, klasse, Ritual en Concentration staan er altijd); klap ze uit en klik *Necromancy*: alleen die spreuken blijven staan, elk met hun eigen icoon en kleur. *Alle scholen* zet het terug, en de rij blijft open zolang er een school gekozen is
- [ ] **Duur niet dubbel op het spreukkaartje** (ALL) — bij een concentratiespreuk staat bij *Duration* alleen "1 minuut" en eronder de tag Concentration, niet twee keer hetzelfde. Een te lange waarde (componenten) wordt afgekapt maar staat voluit in de tooltip
- [x] **Aanvullende spreuken staan in de bibliotheek** (ALL) — zoek op *Silvery Barbs* of *Tasha's Caustic Brew*: die stonden alleen in de spreukenkiezer van de speler en nu ook in het naslagwerk, met een Engelse school *(nagelopen 24 nov 2026: Silvery Barbs en Tasha’s Caustic Brew staan er allebei in.)*
- [ ] **Bestiariumkop als de andere tabbladen** (DM) — zoekveld, trechter, monsterbibliotheek, uitleg en plus staan als vijf losse knoppen naast elkaar, elk met een eigen icoon (de bibliotheek is een lijstje, niet hetzelfde boekje als de uitleg). De typechips zitten achter de trechter en klappen open zodra je er een kiest; de trechter kleurt mee zolang er gefilterd is
- [ ] **Bestiarium zoeken en filteren** (ALL) — zoek op *undead* (type), *goblin* (naam, vindt ook Hobgoblin) en op een woord uit een beschrijving; de chips onder de kop filteren op creature type (Beast, Humanoid, Undead…). Bij de DM tellen ook nog niet ontdekte wezens mee
- [x] **Spreuknamen in een statblok zijn klikbaar** (ALL) — open *Druid* in het bestiarium: achter *Cantrips:* en *1st (4):* staan de namen onderstreept in paars; klik *Entangle* en het spreukdetail opent erboven. Een woord dat geen spreuk is (of buiten zo'n lijstje staat) blijft gewone tekst *(nagelopen 24 nov 2026 op de Druid: drie `.sb-spellijst`-lijstjes met Druidcraft, Produce Flame, Shillelagh, Entangle, Longstrider en Speak with Animals als knop; buiten zo'n lijstje staat er geen enkele, en klikken op Druidcraft opende het spreukdetail erboven.)*
- [x] **Lexicon in een statblok** (ALL) — in datzelfde statblok staan *bludgeoning*, *advantage* en *saving throw* onderstippeld met een uitleg bij hover, net als bij spreuken en voorwerpen *(nagelopen 24 nov 2026 in datzelfde statblok: *Cantrips* en *bludgeoning* dragen `.sb-gloss`.)*
- [x] **Duur niet dubbel in het spreukdetail** (ALL) — open *Entangle*: bij *Duration* staat "Concentration, up to 1 minute", niet met "(concentration)" er nog eens achter *(nagelopen 24 nov 2026: Entangle toont "Concentration, up to 1 minute" en nergens "(concentration)" erachter.)*
- [ ] **Wezen aanmaken vanuit het bestiarium** (DM) — knop *Nieuw wezen* boven het raster opent dezelfde editor als in de Meesterkamer, maar als venster. Vul een naam in en sla op: het kaartje staat meteen in het raster. Annuleren laat niets achter
- [ ] **Bewerken zonder het tabblad te verlaten** (DM) — het potlood op een bestiariumkaartje opent datzelfde venster (voorheen sprong je naar de Meesterkamer). De knop *Monsterbibliotheek* brengt je nog steeds naar het overzicht met aktes, paginering en SRD-import
- [ ] **Uitleg waarom personen er niet in staan** (DM) — onder het raster staat een voetnoot; de link erin brengt je naar Personages. Een speler ziet die voetnoot niet
- [ ] **Monsters zonder akteveld** (DM) — de monster-editor heeft geen *Akte* meer. Waar een wezen opduikt zet je bij *Instellingen* van die akte onder *Monsters*; de aktefilter in de Meesterkamer blijft werken en telt ook de monsters mee die in de encounters van die akte staan
- [ ] **HP uitrollen** (DM) — bewerk een encounter met meerdere exemplaren van één monster: boven de regels staat *HP van deze monsters · Gemiddelde / Uitrollen*, en per regel een dobbelknopje. Zet uitrollen aan, sla op en start het gevecht: de vier Twig Blights hebben elk een ander aantal HP, en de gevechtslog noemt wat er gerold is. Een monster zonder worp in zijn statblok (Iridan Rogarr, "50") heeft géén dobbelknopje
- [ ] **De juiste gedaante bij een encounter** (DM) — Meesterkamer → Gevecht → Encounters, bewerk een encounter met een NPC die meerdere statblokken heeft: onder zijn regel staat *Deze party kent hem als* met een keuzelijst. Kies de andere versie; de Max HP van die regel springt mee, en op het kaartje staat dezelfde keuze
- [ ] **Focuspunt overal hetzelfde** (DM) — bij een kaartje, bij *Instellingen* van een akte (Banner) en in het spreukdetail (uitklapper *Focuspunt bijstellen*) zie je dezelfde kiezer: de hele afbeelding in beeld, een sleepbaar kruisje, en een preview met de échte uitsnede. Het kruisje komt waar je klikt, ook bij een liggende afbeelding
- [ ] **Statblok rekent goed met "16 (+3)"** (ALL) — open het statblok van een NPC-kaartje: onder elke ability staat een modifier en nergens `(NaN)`; bij Hit Points staat niet "70 (70)" en bij Challenge niet twee keer de XP
- [ ] **Statblokken lezen als een blad** (DM) — open in de Meesterkamer een monster dat uit de oude import kwam (Goblin, Hobgoblin, Wervelingpiraat): er staat *30 ft.* en niet *walk 30 ft.*, *AC 12* zonder het lege "(armor)", CR *1/8* in plaats van *0.125*, en bij HP het gemiddelde met de worp erachter
- [ ] **Worp landt op het kaartje** (ALL) — klik de schadepil op een voorwerp: er verschijnt een gloeiende kaart midden in beeld (niet het dobbelpaneel onderin), zonder geluid, met de formule als `1d8+3` — geen spatie voor de plus. Een genezingspil geeft dezelfde kaart in het **groen**
- [ ] **Geheime verbinding is te zien** (DM) — bij *Wie hoort hier bij?* op een locatie: het slotje wordt een **gevulde gouden knop** zodra de verbinding aan een geheim hangt, en de prullenbak staat ernaast op dezelfde regel (niet eronder)
- [ ] **Attunement staat bij de eigenschappen** (ALL) — op een voorwerp dat attunement vraagt staat *Requires Attunement* als eerste pil in de eigenschappenrij, in een paarse tint naast de grijze wapeneigenschappen — niet meer los onder de beschrijving
- [ ] **De kop noemt het soort kaartje** (ALL) — open een personage: boven de verbindingen staat *Waar hoort dit personage bij?*; bij een organisatie *Waar hoort deze organisatie bij?*, bij een locatie *deze locatie*, bij een voorwerp *dit voorwerp*. Ook in de editor, en de hulptekst noemt dezelfde kop
- [ ] **Standaard statblok invullen** (DM) — bewerk een personage, tab Statblock: bovenaan staat *Standaard statblok*. Typ *Guard* en klik Invullen: AC 16, HP 11 (2d8 + 2), Size *Medium*, de ability-modifiers eronder kloppen, en bij Actions staat de Spear. Stond er al iets, dan vraagt hij eerst om bevestiging
- [ ] **Preset als tweede gedaante** (DM) — dezelfde regel staat boven elke tier: geef de herbergier een tier *Guard* en hij verweert zich met dat statblok
- [ ] **SRD zoeken werkt zonder internet-omweg** (DM) — in de monster-editor opent *Standaard statblok (SRD 5.2)* meteen met de 26 gebruikelijke NPC's; typen filtert per letter (zoek *wolf* → Dire Wolf, Werewolf, Winter Wolf, Wolf, elk met hun CR)
- [ ] **Meerdere statblokken op een NPC** (DM) — open een personage met een statblok, bewerk hem: onder het blad staat *Meerdere statblokken* (geen "vanaf level", dat is alleen voor een dier). Voeg er een toe met een label en een afwijkende AC; sla op. Op het kaartje staat boven het statblok de strook *Deze party kent hem als* met **Basis** en jouw label
- [ ] **Afdruk noemt de gedaante** (DM) — kies een tweede statblock en klik *Statblock afdrukken*: de keuzestrook staat niet in het printvenster (daar valt niets te kiezen) en de titel leest "Ursûn Rogarr — In hide armor". Op Basis blijft de titel gewoon de naam
- [x] **De gedaante staat per party** (DM) — kies het tweede statblok, wissel naar een andere party en open hetzelfde kaartje: die staat nog op Basis. Terug bij de eerste party staat jouw keuze er nog *(**Niet** gedekt — `tierStand` stond nergens in een toets. Op 26 nov 2026 bij geschreven: `tests/kaartje-per-party.test.js` (7). **Vondst onderweg:** `POST /entities/:type` liet `statblockTiers` stil vallen — zie de regel hieronder.)*
- [x] **Een kaartje mét gedaantes in één keer aanmaken** (beheerder) — `PUT /entities/:type/:id` doet `{ ...bestaand, ...body }` en neemt dus álles over; `POST /entities/:type` bouwde het kaartje uit een vaste lijst van **zeven** velden en liet `statblockTiers` vallen — zonder foutmelding. In de app viel dat niet op, want de editor maakt eerst een leeg kaartje aan en bewaart daarna; een script of een import die een kaartje mét gedaantes aanmaakt raakte ze stil kwijt. Eén helper (`_tiersMetId`) stempelt nu in allebei de routes de ids. Proef: POST een personage met twee tiers en kijk of ze er allebei staan, elk met een eigen id. *(26 nov 2026, gevonden bij het schrijven van de toets hierboven.)*
- [ ] **De speler ziet één versie** (SP) — log in als speler van de party die de tweede gedaante kent: hij ziet dié AC en HP op het kaartje, en nergens een spoor van de andere statblokken
- [ ] **Het gevecht volgt de party** (DM) — zet de gedaante om en zet de NPC in een encounter: hij komt met de AC en HP van de gekozen versie in het gevecht (de monsterbibliotheek spiegelt de actieve party)
- [ ] **NPC's staan in de monsterbibliotheek maar niet in het bestiarium** (DM) — zoek in de Meesterkamer op *Barthen* of *Ursûn*: hij staat in de lijst met een verwijzing naar zijn kaartje, en spelers vinden hem niet in hun bestiarium
- [ ] **Statblock zonder dubbele kop** (ALL) — open een wezen: naam en "Medium Beast Unaligned" staan één keer, in de kop van het venster. In de Meesterkamer (monsterbibliotheek) staat de naam wél boven het statblock, want daar is geen venstertitel
- [ ] **Creature types in het Engels** (DM) — geen "Beest" of "ongebonden" meer; types en alignments staan als PHB-term (Beast, Humanoid, Unaligned, Neutral Evil). Een aantekening achter een komma blijft staan zoals hij was
- [ ] **Lexicon leest mee bij voorwerpen** (ALL) — open een voorwerp met een technische beschrijving (bv. *Amulet van het woud*): *resistance*, *bludgeoning*, *piercing*, *vulnerability*, *fire* en *cold* staan onderstippeld en geven bij hover een uitleg. Idem voor *charges*, *attunement* en *cursed*. Werkt zowel in het detailvenster als op het voorwerpblad in de Boedel
- [ ] **Opmaakbalk in de monster-editor** (DM) — Meesterkamer → Monsters (of het potlood in het bestiarium): Traits, Actions, Reactions en Legendary Actions hebben nu een opmaakbalk. De knop **Naam.** zet `***Bite.*** ` neer met de naam geselecteerd; het oogje toont het blok zoals het in het statblock komt, met de naam vetgedrukt-cursief
- [ ] **Oogje op de opmaakbalk** (DM) — elk tekstveld met opmaakknoppen (Beschrijving, Flavour, Geheimen, sessieverslag, akte-samenvatting) heeft een oogje: klik erop en het veld toont de tekst zoals hij eruitkomt — vet is vet, `{rood:…}` is rood, geen codes in beeld. Nog een keer klikken brengt je terug naar de tekst
- [ ] **Ctrl+U** (DM) — selecteer wat tekst in zo'n veld en druk Ctrl+U: er komt `__…__` omheen, net als Ctrl+B en Ctrl+I al deden
- [x] **Schrijven of kijken** (DM) — bewerk een document: boven *De tekst zelf* staan twee tabbladen. *Zoals de speler het ziet* toont de brief in het juiste handschrift; wissel intussen het documenttype of de briefstijl en het voorbeeld verandert mee, zonder opslaan. Op dat tabblad is de opmaakbalk weg *(nagelopen 24 nov 2026: twee tabs (*Schrijven* / *Zoals de speler het ziet*); op het voorbeeld verdwijnt de opmaakbalk van zestien knoppen, een andere briefstijl verandert het voorbeeld mee (hand → hand2) en op *Automatisch* volgt hij het type (Dreigbrief → knipsel). Na sluiten stond er niets opgeslagen.)*
- [ ] **Titel en Ondertekening zijn knoppen** (DM) — in dezelfde editor: klik *Titel*; er komt `---titel---` in de tekst met de regel eronder geselecteerd, zodat je meteen kunt typen. Onder het veld staat geen uitleg meer
- [ ] **Antwoord op een claim** (SP) — vraag als speler een voorwerp aan; keurt de DM het goed of af, dan krijg je daar een melding van (voorheen verdween het verzoek zonder bericht)
- [ ] **Gebed en aanplakbiljet** (DM, campagne *Test*) — *Avondgebed voor de Stille* staat in de gotische letter; *Gezocht: de Wervelingbootsman* is gecentreerd met een blackletter-kop en kleinkapitalen eronder. Allebei zonder de briefstijl handmatig te kiezen — het type bepaalt het
- [ ] **Briefstijlen** (DM, campagne *Test*) — loop de proefdocumenten langs: *Brief van de waard* (vlot handschrift), *Het lied van het Leemland* (sierlijk), *Kasboek Vlas & Vezel* (typemachine), *De Wolkenroder Bode* (gezet drukwerk), *Een briefje onder de deur* (uitgeknipte krantenletters), *Verhandeling over de Tweespalt* (oud handschrift). *Notitie met eigen stijl* is een Notitie die tóch als typemachine staat: de stijlkeuze wint van het type
- [ ] **Bestand onder een document** (DM, campagne *Test*) — *Blauwdruk (pdf-scan)* toont de scan in het venster (klik een pagina voor de lightbox); *Opname uit het Amberwoud* toont een audiospeler. Let op: in een tabblad dat niet op de voorgrond staat rendert pdf.js niet — dat is geen fout
- [ ] **Vaag document** (DM/SP, campagne *Test*) — *Verzegeld stuk* staat op vaag: de **DM leest de tekst** met een regel erboven dat de party een slot ziet; de speler ziet alleen dat slot, en de beschrijving komt niet mee over de lijn
- [ ] **Filmpje bij een personage** (DM, campagne *Test*) — *Proefheld met filmpje* heeft een portret en een startscherm-video; klik het portret in het spelersdashboard
- [x] **Briefstijl kiezen in de eigen letter** (DM) — bewerk een document en open *Hoe ziet de tekst eruit?*: elke stijl staat in de keuzelijst geschreven zoals hij eruitkomt. Er staat maar één "geen keuze"-regel bovenaan. Wissel de stijl terwijl het voorbeeld openstaat: het voorbeeld verandert mee *(nagelopen 24 nov 2026: negen regels, elk in zijn eigen letter (Crimson Text, Kalam, Dancing Script, Special Elite, UnifrakturMaguntia, Cinzel, IM Fell English), en precies één "geen keuze"-regel: *Automatisch (volgt het type)*.)*
- [x] **Documentkaartje leest als de rest** (ALL) — de filterchips filteren op de *groep* (Brieven en aantekeningen, Drukwerk, Boeken en registers, Kaarten en tekeningen, Gesproken en gezongen) en zoeken op "brief" of "kasboek" zet die kaartjes bovenaan *(herschreven 24 nov 2026: de eis "het type als badge" is vervallen met de tegels — zie het punt hierboven. De chips kloppen: vijf groepen plus *Alle*.)*
- [ ] **Meteen na inloggen live** (SP) — log in als speler en laat de DM daarna iets onthullen **zonder tussendoor te verversen**: de melding komt binnen. Voorheen zat je socket nog in de kamer van een bezoeker en hoorde je niets tot je de pagina herlaadde
- [ ] **Onthulling zonder plaatje** (SP) — laat de DM een document onthullen dat geen afbeelding heeft: de speler krijgt een net kaartje zonder gebroken plaatje. Met afbeelding staat die er gewoon. *Bekijken* opent het document (sloot voorheen alleen het venster)
- [x] **Documenttypes** (DM) — *Audiofragment* bestaat niet meer; de groep heet *Gesproken en gezongen* met **Lied** en **Opname**. De drie liederen en drie voxaalfles-opnames in Grisburgh staan op het juiste type. Onder Drukwerk staat nu ook **Aanplakbiljet** *(nagelopen 24 nov 2026: geen enkel kaartje draagt nog *Audiofragment* en de keuzelijst kent hem ook niet; *Gesproken en gezongen* heeft Lied en Opname (3 en 3 in de campagne) en onder Drukwerk staat Krant, **Aanplakbiljet**, Folder, Catalogus, Menu, Pamflet.)*
- [ ] **Bladwijzer op een document** (SP) — klik de ster op een documentkaartje: hij wordt goud, de chip *★ Bladwijzers* verschijnt meteen in de filterbalk (niet pas na herladen) en filtert terug tot je gemarkeerde kaartjes. Haal de laatste weg: de chip verdwijnt weer
- [ ] **Ster klopt meteen na inloggen** (SP) — log in en ga rechtstreeks naar Documenten of Personages, zónder eerst je eigen tabblad te openen: op een kaartje dat je eerder gemarkeerd hebt staat een gouden ster
- [x] **Briefstijl volgt het type** (ALL) — open een Brief (handschrift), een Kasboek (typemachine), een Krant (gezet drukwerk met gotische kop) en een Dreigbrief (uitgeknipte krantenletters): elk leest er anders uit. In de editor overschrijf je dat met *Hoe ziet de tekst eruit?* — handig als twee schrijvers herkenbaar moeten verschillen *(nagelopen 24 nov 2026 in het voorbeeld van de editor: met *Automatisch* werd een Dreigbrief meteen `knipsel`; een eigen keuze overschrijft dat (hand → hand2).)*
- [x] **Brief op ware grootte** (ALL) — een lange tekst staat in het detailvenster als inkijk met een vervaagde onderrand; klik erop of op *Lees de hele tekst*: de brief komt fullscreen. Escape sluit *(nagelopen 24 nov 2026 op *Eenen bespiegelingh* (5.082 tekens): *Lees de hele tekst* opent `#perkament-overlay` met het blad in zijn stijl, en Escape sluit hem.)*
- [x] **Bladeren door een lange brief** (ALL) — beslaat de tekst meer dan één vel, dan staan er pijlen links en rechts en telt de voettekst mee ("Blad 2 van 7"); pijltjestoetsen werken ook. De tekst loopt door waar het vorige blad ophield — geen halve regel, geen herhaling *(nagelopen 24 nov 2026: "Blad 1 van 4", de pijlknoppen en → op het toetsenbord verzetten hem allebei, en de tekst loopt door via CSS-kolommen (column-width 586px, column-fill auto) — er wordt dus nergens geknipt.)*
- [ ] **Documenten bij een akte** (DM) — Meesterkamer → Aktes → bewerk: koppel een document via *Documenten bij deze akte*; het verschijnt onderaan die akte in het Logboek en verdwijnt daar weer als je het loskoppelt. Op het kaartje zelf staat nergens een akte
- [ ] **Document onthullen** (DM/SP) — zet een document op zichtbaar: de speler krijgt de onthulling in beeld (één keer, niet twee overlays) en er komt één regel in het logboek, ook als je het daarna voor een tweede party onthult
- [x] **Vaag beeld is echt vaag** (DM/SP) — zet een kaartje op *Vaag zichtbaar* en open bij de speler de netwerktab: `/api/thumb/<id>` levert een vervaagde afbeelding (klein bestand, geen detail), niet het origineel. Zet het kaartje op zichtbaar en ververs: het portret is weer scherp. Bij een vaag document met een pdf of geluidsfragment komt het bestand er helemaal niet uit, en staat er een slot met "Document nog niet volledig onthuld" *(gedekt: `waas` → geeft een vaag kaartje niet zijn scherpe portret mee, en weer scherp zodra het kaartje zichtbaar wordt)*
- [x] **Vaag document verklapt zijn beschrijving niet** (DM/SP) — zet een document op *Vaag zichtbaar*: de speler ziet het kaartje met naam en soort, maar zowel op de kaart als in het detailvenster staat "Nog niet volledig onthuld…" in plaats van de beschrijving, en zoeken op een woord uit die beschrijving vindt het document niet *(gedekt: `filter` → geeft van een vaag document alleen de naam; `waas` → vervaagt ook de afbeelding en geeft de pdf helemaal niet vrij)*
- [ ] **Geheim blijft zichzelf bij bewerken** (DM/SP) — onthul het derde van drie geheimen, haal daarna het eerste weg en draai de volgorde van de rest om: de speler ziet nog steeds datzelfde geheim (niet zijn buurman), en een geheime verbinding die eraan hing blijft aan díé regel hangen. Ook na het bijschaven van de tekst
- [x] **Organogram blijft heel** (SP) — hangt er iemand onder een geheim gehouden persoon, dan schuift die een plek omhoog in plaats van aan een naam te hangen die er voor die party niet is *(gedekt: `filter` → een onbekende chef houdt de tak in het organogram bij elkaar; `geheime-verbinding` → laat wie eronder hing niet aan een dode naam hangen)*
- [ ] **Hoort bij (omgekeerde kant)** (DM/SP) — open het kaartje van een personage of organisatie die ergens in *Wie hoort hier bij?* staat: onderaan staat een regel **Hoort bij** met rol + kaartje, doorklikbaar. Haal je hem bij de locatie weg, dan verdwijnt hij hier ook (het is afgeleid, niet opgeslagen). Een speler ziet alleen de kaartjes die zijn party mag zien
- [ ] **Geen vijandvinkje buiten personages** (DM) — een geheim op een locatie of organisatie heeft géén vinkje *Onthullen maakt het personage een vijand*
- [ ] **Markering heet wat het is** (DM) — de doodskop-knop in het detailvenster heet *Overleden* bij een personage, *Verwoest* bij een locatie en *Opgeheven* bij een organisatie; bij een voorwerp staat hij er niet (dat haal je gewoon weg)
- [ ] **Huisdier-kaartje** (DM) — type *dier*: het veld heet **Eigenaar** (was Baasje) en **Prijs** (was Adoptieprijs), allebei zonder uitlegregel eronder — wat de keuze doet staat in de tooltip. Verder: adoptie (te adopteren, prijs, wat voor dier) staat bij **Informatie**, de **tiers** op het tabblad Character Sheet; in het detailvenster staat het geschaalde statblok óók onder Character Sheet en niet bij Informatie. Adoptieprijs met een komma (12,34 = 12 goud, 3 zilver, 4 koper); *Type* zegt wat voor dier het is; controleer daarna of adopteren klopt bij de dienst die dieren aanbiedt
- [ ] **Helpknop per tab** (ALL) — het vraagteken opent de uitleg met stappen en afbeeldingen; vorige/volgende werken
- [ ] **Ontdekkingsmeter volgt de party** (DM) — wissel van party: de meter in de kop telt opnieuw voor díé party (een party die niets ontdekt heeft toont 0/…)
- [ ] **Helpteksten bewerken** (DM) — de uitleg aanpassen en opslaan; herlaad en kijk of je tekst er nog staat (let op: dit hoort straks alleen voor de beheerder te zijn — zie `docs/todo.md`)
- [ ] **Afbeeldingen in het detailvenster** (ALL) — extra afbeeldingen bladeren, lightbox openen, zoomen
- [ ] **Editor in tabbladen** (DM) — de bewerkmodus heeft tabs: Informatie, Beeld, Character Sheet en (bij een verkoper) Winkel; wisselen bewaart wat je hebt ingevuld
- [ ] **Winkel-tab volgt het vinkje** (DM) — vink *verkoper* aan: het tabblad Winkel verschijnt meteen, zonder opnieuw openen; uitvinken laat het verdwijnen en springt terug naar Informatie als je erop stond. Hetzelfde bij een locatie die je op type *Winkel* zet
- [ ] **DM-velden herkenbaar** (DM) — aantekeningen en geheimen staan in een koele tint met "alleen jij" ernaast — je ziet meteen dat spelers dit niet lezen
- [ ] **Afbeeldingen en banner** (DM) — één knop voegt toe, de ster maakt er de banner van, het kruisje koppelt los (bestand blijft in de bibliotheek); het focuspunt zit op de banner
- [x] **Ras, klasse, alignment** (DM) — keuzelijst in perkament: typen filtert, pijltjes en Enter werken, en iets intikken wat er niet in staat mag ook *(nagelopen 24 nov 2026: alle drie een eigen keuzelijst in perkament (59 volken, 14 classes, 10 alignments); typen filtert ("dwa" → Dwarf, "wiz" → Wizard, "chao" → drie regels), pijltje omlaag + Enter kiest, en "Iets Eigens" intikken mag. Na sluiten zonder opslaan was er niets veranderd.)*
- [ ] **Meerdere geheimen** (DM/SP) — twee geheimen op één kaartje, één onthullen: de speler ziet alleen dat ene, de kaart toont 1/2
- [ ] **Roddel met de hand vertellen** (DM/SP) — knop op de rol perkament in het detailvenster; daarna ziet de speler die roddel, en terugdraaien kan
- [ ] **Rollen en kant** (DM) — verkoper aanvinken zet de voorraad aan, antagonist geeft de badge, en de kant bepaalt waar hij in het gevecht bovenaan staat
- [ ] **Gekoppelde spreuken** (DM/SP) — spreuk zoeken in het Spells-paneel, chip verschijnt, klikken opent het spreukdetail met de volledige tekst
- [ ] **Geheime antagonist per geheim** (DM) — vink bij één van twee geheimen "Onthullen maakt het personage een vijand" aan; in het detailvenster staat bij dát geheim een rood merkje *Maakt vijand* en vraagt de app om bevestiging voor hij het omzet; dat geheim onthullen geeft hem de badge én zet zijn kant op vijand, het andere geheim doet niets; terugdraaien haalt de badge weg en zet zijn oude kant én alignment terug. Alignment schuift bij het onthullen naar Evil met behoud van de as: Neutral Good → Neutral Evil, Lawful Neutral → Lawful Evil; Unaligned blijft
- [ ] **Pseudoniem instellen** (DM) — zet op een NPC-kaartje bij *Pseudoniem van* de naam van een ander kaartje: er verschijnt een regel met dat kaartje eronder, en pas dán de vraag *Wanneer vallen ze samen* (twee keuzes: bij het geheim, of als het echte kaartje zichtbaar wordt). Kies je *als het echte kaartje zichtbaar wordt*, dan verdwijnt het vinkje bij de geheimen weer — dat moment gaat niet over een geheim
- [x] **Twee kaartjes vallen samen bij een geheim** (DM/SP) — vink bij één van twee geheimen *Onthullen verklapt wie dit werkelijk is* aan en onthul dát geheim bij party A: op het aliaskaartje staat *Is in werkelijkheid — <naam>* en op het echte kaartje *Ook bekend als — <schuilnaam>*. Het andere geheim onthullen doet dat niet. Party B ziet bij geen van beide kaartjes iets, ook niet dát er een pseudoniem is *(gedekt: `alias` → laat ze samenvallen zodra de gevlagde geheimregel opengaat, mét "houdt de andere tafel erbuiten")*
- [ ] **Samenvallen bij het zichtbaar worden** (DM/SP) — met moment *als het echte kaartje zichtbaar wordt*: zet het echte kaartje op zichtbaar voor party A en de verwijzing verschijnt aan beide kanten; zet hem terug op verborgen en de verwijzing verdwijnt weer (anders staat er een knop naar een kaartje dat ze niet mogen zien)
- [ ] **Een masker af op het tafelscherm** (TAB) — bij het samenvallen toont het tafelscherm één rond portret: de schuilnaam bovenop, die weglicht, en daaronder komt het echte gezicht scherp; eronder verschijnt in drie stappen *«oude naam» — is in werkelijkheid — «Nieuwe Naam»*, de oude doorgestreept. Tikken slaat hem over, na een kwartier gaat hij vanzelf weg. Een geluid erbij kies je in Geluiden → Momenten → *Een masker af*
- [x] **Het moment is alleen voor de tafel** (SP) — de speler krijgt dit moment niet in zijn eigen browser: hij hoort het van zijn DM. Kijk in de netwerktab dat er geen `alias:display` binnenkomt *(gedekt: `alias-tafelscherm` → de speler krijgt geen `alias:display`)*
- [ ] **Het moment speelt één keer** (TAB) — onthul na de alias nóg een geheim op datzelfde kaartje, of zet het echte kaartje nog eens op zichtbaar: het scherm speelt de onthulling niet opnieuw. Draai je hem terug en onthul je opnieuw, dan speelt hij wél weer
- [x] **Het pseudoniem verklapt zichzelf niet** (SP) — kijk in de netwerktab van een speler die de onthulling nog niet gehad heeft: in het kaartje staat geen `aliasVan` en geen `aliasMoment`. Dát die velden bestaan zegt al dat dit een schuilnaam is *(gedekt: `alias` → verzwijgt dat het een pseudoniem is zolang niemand het weet; `aliasVan` en `aliasMoment` gaan er allebei af)*
- [ ] **De knop leidt pas ergens heen als het kaartje bekend is** (SP) — weet de party wél van de schuilnaam maar kent ze het echte kaartje nog niet, dan staat de naam er als tekst en niet als knop
- [ ] **Focuspunt met preview** (DM) — de picker toont de héle afbeelding; sleep het kruisje en de twee voorbeelden (kaartje + rond portret) schuiven mee; klikken in de zwarte band naast het beeld springt niet naar 0%/100%
- [ ] **Meerdere afbeeldingen in het detailvenster** (ALL) — een kaartje met banner én extra afbeelding toont een carousel waarin de éérste dia de banner is (geen gebroken plaatje); pijltjes en bolletjes lopen erdoorheen, de pijl licht op als je erover gaat, en een klik op de afbeelding opent de vergrote weergave waarin je met de pijltjes dóór de hele reeks kunt bladeren
- [ ] **Geen ruwe JSON in het detailvenster** (ALL) — geheimen, flavours en rollen staan in hun eigen blok, niet als pil met `["tekst"]` erin

- [ ] **Medestander vanuit het detailvenster** (DM) — het zwaardenicoon in de DM-rij (naast de doodskop) koppelt een NPC als medestander aan de **actieve** party; de knop kleurt op, nogmaals klikken koppelt los, en de bewerkmodus heeft die knop niet meer

- [ ] **Wachtwoordveld boven het toetsenbord** (SP) — kies op een tablet een personage met wachtwoord: het invoerveld schuift boven het toetsenbord in beeld en blijft zichtbaar tijdens het typen

- [ ] **Volle hoogte op een tablet** (ALL) — open een tab met veel kaartjes op de iPad: het laatste rijtje is helemaal te bereiken en er staat geen lege strook perkament onder; draai het scherm en controleer opnieuw

- [ ] **Kaartjes bij hover** (ALL) — een kaartje tilt op als je erover gaat, maar kantelt niet meer met de muis mee
- [ ] **Meerdere roddels op het kaartje** (DM/SP) — bij twee onthulde flavourregels staat rechtsonder "1/2 ›"; klikken toont de volgende zonder dat het kaartje opengaat, en de DM ziet nog-niet-vertelde regels lichter
- [x] **Rollen blijven rollen** (DM) — vink een kant aan (Bondgenoot/Neutraal/Vijand) en sla op: die waarde komt níét als rol in `data.tags` terecht (geen "Vijand"-badge naast Verkoper) *(gedekt sinds 26 nov 2026: `kaartje-per-party` → laat een kant een kant blijven, en geen rol worden)*

- [ ] **Rollen als badge** (ALL) — een verkoper die ook antagonist is toont bééde badges op het kaartje en in het detailvenster; zonder rol staat er het type (NPC, Speler, Dier, God)

- [ ] **Afrekenen aan tafel** (DM) — muntknop achter een voorraadregel: kies een speler, tik een ander bedrag in dan de vraagprijs, afrekenen. Het bedrag gaat van de (gedeelde of eigen) beurs af, het voorwerp staat in zijn boedel, en de regel is uitverkocht
- [ ] **Inkopen van de party** (DM) — onderaan het winkelvenster: boedel ophalen, zoeken, aanvinken, aantal kiezen bij een stapel, bedrag invullen, overnemen. Het voorwerp verdwijnt bij die speler (bij een stapel alleen het gekozen aantal) en het geld komt erbij
- [ ] **Geen afdingknop meer** (SP) — een speler ziet in de winkel geen "Onderhandelen" en geen eigen verkooplijst; kopen kan hij nog wel

- [ ] **Verkoper wijst naar zijn winkel** (DM) — vink *verkoper* aan: onder de rollen (tab Informatie) verschijnt "Verkoopt bij" met een zoekbare locatielijst. Een personage heeft géén Winkel-tabblad meer; op zijn kaartje staat "Verkoopt bij <locatie>" met een doorklik naar de voorraad daar
- [ ] **Voorraad op de locatie** (ALL) — de winkel-tab van een locatie toont de voorraad; ook bij een locatie die géén type *Winkel* heeft maar wel waren (tempel, ziekenhuis)

- [ ] **Roddel toont zijn stand meteen** (DM) — een nog niet vertelde roddel staat lichter zodra het venster opent, niet pas na doorbladeren; de knop en de opmaak zeggen hetzelfde
- [ ] **Geheimen verspringen niet** (DM) — onthullen verandert het woord op de knop, maar het tekstvak ernaast blijft op zijn plek
- [ ] **Aantekeningen van de spelers** (DM) — schrijf met twee spelers een aantekening bij hetzelfde kaartje: de DM ziet er één tegelijk, mét naam en "‹ 1/2 ›" om tussen spelers te wisselen, boven de knoppenbalk

- [ ] **Verborgen kaartje in een tekst** (DM/SP) — verberg een kaartje waarnaar een `[[link]]` verwijst: de speler kan er niet meer op klikken (zonder te herladen), en de DM ziet de link als *dicht* gemarkeerd

- [ ] **Waarschuwing bij van party wisselen** (DM) — wissel van party terwijl er een akte loopt of een speler is ingelogd: er komt een vraag die zegt wát er speelt en waar je naartoe gaat. Speelt er niets, dan wissel je zonder vraag

- [ ] **Baasje van een huisdier** (DM) — kies bij een dier onder *Adoptie* een baasje: het dier staat daarna op het partytabblad van die speler, is zichtbaar, laadt mee in een gevecht en zijn tier volgt het level van dat personage
- [x] **Tiers als statblok** (DM) — *Tier toevoegen* geeft **precies** dezelfde velden als het statblok zelf, in dezelfde volgorde: Prof. Bonus op zijn eigen plek (geen Hit Dice-veld), de ability-modifier verschijnt naast het label zodra je een score intikt, en Traits, Gear en alle Actions-velden hebben de opmaakbalk (vet, cursief, kleur). Erboven staat het level vanaf wanneer hij geldt; twee tiers vanaf hetzelfde level kan niet (het tweede schuift op, met een melding) *(nagemeten en bewaakt: allebei de formulieren hangen aan `_SB_TEKSTVELDEN` en `_SB_ABILITIES` — één lijst, geen twee die toevallig hetzelfde bevatten. De toets valt om zodra er een tweede veldenlijst naast komt te staan, of een `pt-`-veld dat uit geen van beide komt.)*
- [ ] **HP van een tier** (DM) — één veld, als op het blad: `32 (5d8+10)`. Het detailvenster toont die tekst en gebruikt het getal als max-HP
- [ ] **Dier heeft geen tabbladen** (DM) — bij type *dier* staat het statblok plat: alle velden onder elkaar met **Actions** onderaan, geen Combat/Actions/Spells-balk en geen spreukenlijst. Bij een NPC staan de drie tabs er nog wel
- [ ] **Het statblok is de basis** (DM) — bij een dier staat boven het statblok dat het vanaf level 1 geldt, en onderaan begint de tierladder met een regel *Basis · vanaf level 1*. Een nieuw tier begint op level 2 of hoger, nooit op 1
- [ ] **Een tier zegt alleen wat verandert** (DM) — vul in een tier alleen AC en HP in en laat de rest leeg: bij een baasje dat dat level haalt toont het detailvenster de nieuwe AC en HP, maar speed, creature type en traits van het basisstatblok
- [ ] **Spelers zien één statblok** (SP) — het huisdier in het detailvenster toont het tier dat bij het level van het baasje hoort, niet de tiers eronder of erboven; de regel erboven zegt welk tier het is (*Tier 2/3*), van wie het dier is en op welk level het volgende tier komt
- [ ] **Instellingen klapt in en uit** (DM) — elke sectie is een uitklap; wat je dichtklapt blijft dicht, ook na een wijziging die het scherm hertekent (party toevoegen, wachtwoord, modules) en na herladen
- [ ] **Instellingen springt niet omhoog** (DM) — scroll naar beneden, wijzig iets dat zichzelf bewaart (party hernoemen, een speler toevoegen): je blijft staan waar je was
- [ ] **Instellingen leest als één scherm** (DM) — alle knoppen even groot, met icoon én woord, en dezelfde soort per bedoeling (goud = opslaan, omlijnd = de rest — óók *Gedeelde beurs aan/uitzetten*); de koppen *Personages* en *Actief* bij een party zijn even groot als die boven de muntvelden; onder *Beheer* staan geen scheidingslijnen tussen de tussenkopjes en het kopje heet *Wachtwoorden per groep*

- [ ] **Party samenstellen** (DM) — Instellingen → Party's: onder elke party staan de personages als chips; typ een naam in *Personage toevoegen* om er iemand bij te zetten (met waarschuwing als hij uit een andere party komt) en klik het kruisje om iemand eruit te halen. Op het kaartje zelf blijft het veld *Party* hetzelfde doen

- [ ] **Eén notitieveld** (DM) — er is nog maar één DM-notitie per kaartje: *Aantekeningen voor de DM*, boven de knoppenbalk. Typ erin, herlaad, en open de bewerkmodus: dezelfde tekst staat er
- [ ] **Wikilinks bij een speler** (SP) — een `[[Naam]]` naar een kaartje dat de speler niet mag zien staat als gewone tekst in de zin, zónder dubbele haken; een naam die hij wél kent is klikbaar. Herlaad de pagina: de links staan er meteen goed (niet eerst als haakjes)
- [ ] **Geheim-onthuld op het kaartje** (SP) — bij een onthuld geheim staat een pill *Geheim onthuld* boven de rolbadge, niet meer boven op de bladwijzer-ster
- [ ] **Wachtwoord opslaan meldt zich** (DM) — een partywachtwoord instellen of wissen geeft een bevestiging, net als het DM-wachtwoord

- [ ] **Detailvenster: kop zegt het al** (ALL) — onder de naam staat rol · origin · class · alignment; diezelfde waarden staan niet nóg eens als pil eronder
- [ ] **Roddels doorbladeren in het detailvenster** (DM/SP) — één rol perkament met "‹ 1/3 ›"; de knop *Vertellen* / *Verteld* hoort bij de regel die je ziet, en stapt mee
- [ ] **Open kaartje gaat live mee** (SP) — laat de speler een kaartje openhouden en onthul als DM een geheim of roddel: het venster werkt zichzelf meteen bij, zonder sluiten en opnieuw openen, en blijft op het tabblad waar hij stond

- [ ] **Speler ziet álles wat onthuld is** (SP) — onthul twee geheimen en twee roddels: de speler ziet er twee van elk, met "‹ 1/2 ›" om door te bladeren (niet alleen de eerste)

- [ ] **Geheimen als doorbladerblok** (DM) — geheimen staan in hetzelfde blok als de roddels: één tekst, rechts de knop (Onthullen/Onthuld) met de pijltjes eronder; een geheim is te herkennen aan de rode rand en rechte letters
- [ ] **Onthulknoppen uniform** (DM) — roddels en geheimen hebben dezelfde knop op dezelfde plek en dezelfde woorden (Onthullen / Onthuld), en allebei een kop met teller: *Roddels — 1 van 3 onthuld*, *Geheimen — 1 van 2 onthuld*
- [ ] **Vergrote weergave loopt rond** (ALL) — in de lightbox blijven beide pijlen staan en ga je van de laatste afbeelding naar de eerste; ze lichten op bij hover, net als de pijlen in de carousel en in het logboek
- [ ] **DM-acties met tekst** (DM) — de knoppenbalk toont icoon + woord (Zichtbaar/Verborgen, Overleden, Medestander, Bewerken); *Verbergen* verandert meteen zichtbaar van stand
- [ ] **Lege tabbladen weg** (ALL) — een kaartje zonder character sheet toont die tab niet, en een verkoper zonder eigen voorraad heeft geen Voorraad/Log-tab (die staan bij de winkel)
- [ ] **Lightbox boven het venster** (ALL) — klik een afbeelding in het detailvenster: de viewer opent er bovenop, niet erachter

- [ ] **Nieuw personage begint als NPC** (DM) — het Type-veld staat meteen op NPC; opslaan zonder te kiezen levert geen typeloos kaartje op
- [ ] **Knoppen in de bewerkmodus** (DM) — onderaan staat *Aanmaken* / *Opslaan*, *Verwijderen* en *Annuleren* met tekst, niet alleen pictogrammen
- [ ] **Rollen en kant uit elkaar** (DM) — de vinkjes voor rollen staan op één regel, met daaronder het kopje *Kant in gevecht* en dan pas Bondgenoot/Neutraal/Vijand
- [ ] **Kaartje zonder afbeelding** (ALL) — geen lege beeldstrook bovenin, en de badge (NPC, Verkoper, Dier) staat gewoon boven de naam
- [ ] **URL volgt de sectie** (ALL) — plak `#locaties` achter het adres of gebruik de terugknop van de browser: de app springt naar dat tabblad
- [ ] **Eén geldnotatie** (DM) — overal waar je een bedrag intikt (afrekenen, inkopen, adoptieprijs, loot) werkt `12,34`; munten mogen ook (`5 gp 2 sp`, `2 pp`, `3 ep`) en worden omgerekend. Bij loot blijft de uitleg in muntnamen staan: *23 Florinde · 5 Knaker*, niet 23,5
- [ ] **Afrekenen meldt zich** (DM) — na afrekenen verschijnt een melding met wie er betaalde en hoeveel
- [ ] **Losse boedelregels in de inkooplijst** (DM) — spullen die geen voorwerpkaartje zijn (touw, gereedschap) staan óók in *Inkopen van de party*
- [ ] **Geen doodskop op een locatie** (DM) — *Overleden* staat alleen bij personages, niet bij locaties, organisaties of voorwerpen

- [x] **Kop van de editor** (DM) — nieuw kaartje heet "Nieuw personage" / "Nieuwe locatie" / "Nieuwe organisatie" / "Nieuw voorwerp" / "Nieuw document", bewerken heet "Personage bewerken" enzovoort; er staat geen losse ondertitel meer onder *(nagelopen 24 nov 2026 voor alle vijf: "Nieuw personage" / "Nieuwe locatie" / "Nieuwe organisatie" / "Nieuw voorwerp" / "Nieuw document", en bewerken "Personage bewerken" enzovoort — zonder losse ondertitel.)*

- [ ] **Volgorde in de editor** (DM) — Informatie loopt van boven naar beneden: korte omschrijving, Origin/Class/Alignment, rollen, Beschrijving, Flavour teksten, Geheimen, Aantekeningen

- [ ] **Statblok → monsterbibliotheek** (DM) — vul HP én AC op een NPC-kaartje: hij staat meteen in de monsterlijst van de Meesterkamer (met "van kaartje") en is toe te voegen aan een encounter, maar verschijnt **niet** in het bestiarium van de spelers; HP of AC weer leegmaken haalt hem uit de lijst. Een kaartje met subtype *speler* komt er nooit in
- [ ] **Statblok leesbaar ingedeeld** (DM) — Ability Scores, Proficiencies & Defenses, Senses & Languages en Traits staan als gouden sectiekop met een streep erboven, duidelijk anders dan de veldlabels; Gear staat bij Skills (niet bij Languages) en heeft de opmaakbalk, dus **vet** komt vet terug in het detailvenster

- [ ] **Statblok compleet** (DM) — Size en Creature Type als dropdown, Initiative, XP, Gear, Lair Actions en Damage Vulnerabilities zijn in te vullen en komen terug in het detailvenster ("Medium Humanoid" boven het blok)
- [ ] **Vrije spells** (DM) — het vak "Niet in de bibliotheek" staat dicht bij een leeg kaartje en open zodra er tekst in staat; oude losse cantrips staan er na één keer opslaan bij in
- [ ] **Dobbelknop van de DM** (DM) — buiten een lopende akte is de d20-knop rechtsonder weg; speel een akte af en hij staat er weer

- [ ] **Missies op een kaartje** (DM) — koppel een gever aan een missie; zijn naam staat op het missiekaartje en de missie staat als blokje op zijn eigen kaartje, met status
- [ ] **Plus achter een onbekende naam** (DM) — schrijf `[[Iemand Nieuw]]` in een kaartje, open het: achter de naam staat een plusje dat het kaartje maakt
- [x] **Verborgen verbindingen** (SP) — koppel als DM een verborgen NPC aan een zichtbare locatie via *Verbindingen*, en open als speler de netwerktab bij die locatie: zijn naam staat nergens in `links` *(gedekt: `filter` → koppelingen naar onontdekte kaartjes: de naam gaat eraf, de rol blijft, en de omgekeerde kant komt niet in "hoort bij")*
- [ ] **Apostrof in een knop** (DM) — maak een monster `Ma'ar de "Wolf"` en klik in het Bestiarium op het kruisje: de vraag noemt hem met apostrof en aanhalingstekens; idem het plusje bij *Bigby's Hand* in het spreukenboek
- [ ] **Kaartje na kaartje** (ALL) — open een kaartje en druk op → : het volgende kaartje uit het raster opent, ← gaat terug. Met een zoekterm actief blijft hij binnen die gefilterde lijst. Op een telefoon doet vegen hetzelfde
- [ ] **Spreuk na spreuk** (ALL) — zelfde in het spreukvenster, binnen de filters die aanstaan

## Blok 3 — Logboek, kaarten en dungeons

`public/js/render-archief.js` · `render-kaart.js` · `render-dungeon.js` · `render-relatiemap.js`

- [ ] **Sessieverslagen** (ALL) — entries per akte, afbeeldingen in een carousel, per beeld onthullen zodat het pas dán bij de speler verschijnt
- [x] **Missies** (ALL) — status open/voltooid/gefaald; een speler vraagt er een aan, de DM keurt goed of af, beide kanten krijgen een melding
- [ ] **Prikbord / relatiemap** (ALL) — netwerk van personages en organisaties, slepen bewaart de positie, onthulde relaties verschijnen bij de speler
- [x] Prikbord: de knoppenbalk staat in perkamentstijl met *Kaartje · Draad · Organogram* links en de hulpknop rechts (niet meer in een eigen grijze balk) *(nagelopen 24 nov 2026: de drie knoppen staan er, de hulpknop ook, en geen emoji in de balk)*
- [x] Klik op *Organogram*, kies een organisatie die de party kent → de organisatie staat bovenaan op het bord met haar leden eronder, met draden die de rol als label dragen *(nagelopen 25 nov 2026 met de Druïden van het Amberwoud: de organisatie op y60, de drie leden op y240, drie draden met "Lobbyist voor milieuwetgeving" en twee keer "Brutale lobbyist" als label.)*
- [x] Zit er een lid in dat de party nog niet kent, dan staat er *Onbekend — <rol>* zonder naam *(nagelopen 25 nov 2026: Camma Chosach tijdelijk op verborgen gezet gaf letterlijk "Onbekend — Lobbyist voor milieuwetgeving"; daarna weer teruggezet. Een lid achter een nog niet onthulde geheimregel is niet gemeten — er staat er in Grisburgh geen.)*
- [x] Een organisatie die de party nog niet kent staat niet in de keuzelijst (en het verzoek wordt geweigerd) *(nagelopen 25 nov 2026: `POST /party-board/organogram` op een verborgen organisatie gaf **403 "Deze organisatie kent de party nog niet"**.)*
- [ ] *Kaartje*, *Draad leggen* en *Draad bewerken* openen als gewoon perkamentvenster (geen donkere lijst, geen emoji in het zoekveld); de hulpknop staat één keer in beeld
- [ ] Een kaartje zonder portret toont een silhouet van zijn soort (poppetje / gebouw / speld), geen vraagteken of gebroken plaatje
- [ ] Lexicon op een telefoon: één tik op een onderstreept woord opent de uitleg meteen (niet pas bij de tweede tik); tikken naast het woord sluit hem

### Bastion (module, standaard uit)

- [ ] **Bastion: uit is weg** (DM) — zolang de module uit staat is er in *Avontuur* geen *Bastion* en bij Instellingen geen blok Bastion; zet hem aan bij Instellingen → Campagnes en beide verschijnen
- [x] **Bastion: stichten** (DM) — kies Testgroep in de kiezer, typ een naam en sticht: de kop toont de naam, *Special facilities 0/N* (N = 2 per lid vanaf level 5, 4 vanaf 9) en twee basic facilities, Bedroom (Cramped) en Kitchen (Roomy) *(nagelopen 25 nov 2026 met een wegwerp-bastion in de Testgroep: stichten gaf de naam, **Bedroom (cramped)** en **Kitchen (roomy)** als basic facilities, en *Special facilities 0/4* — vier, want de party is lv12 · lv3 · lv3 · lv1 en alleen de twaalf telt mee (2 vanaf level 5, 4 vanaf 9). Een tweede bastion voor dezelfde party gaf 409.)*
- [x] **Bastion: voorrekenen** (DM) — *+ Special facility* toont alle 29 per level; een facility boven het hoogste level van de party, met een prerequisite of die er al staat draagt een rode regel en een gestippelde rand, en kiezen kan toch (de melding zegt wat er opviel) *(nagelopen 25 nov 2026: de kandidatenlijst noemt alle **29** special facilities, elk met wat eraan opvalt — "Prerequisite: Arcane Focus of gereedschap als Spellcasting Focus" bij de Arcane Study. Kiezen kan tóch: de route gaf 200 en zette de opmerking in het antwoord. De app rekent voor, de DM beslist.)*
- [x] **Bastion: override** (DM) — potlood → vul bij *Special facilities* 1 in: de chip wordt rood bij 2 facilities; maak het veld leeg en het getal wordt weer uitgerekend *(nagelopen 25 nov 2026: `slotsOverride: 1` zette de teller op 1 terwijl er twee facilities stonden (`{afgeleid:4, totaal:1, override:true}`); leegmaken rekende hem weer uit naar 4.)*
- [ ] **Bastion: voorstellen** (SP) — log in als Test McTestface, open Avontuur → Bastion: geen plusknoppen of potloden; tik *Research* bij een Library: er staat een zandloper met *Voorgesteld door Test McTestface* en een vak *Wat precies?*
- [ ] **Bastion: vastgelegd blijft vast** (SP) — leg als DM *Craft* vast op de Smithy; bij de speler staan de orders van die kaart grijs met een slotje, en via de API geeft een poging 409
- [ ] **Bastion: de turn meldt zich** (DM) — doe zeven lange rusten met Testgroep: de DM krijgt een melding *N nachten sinds de vorige Bastion Turn* en bovenaan staat een gouden banier, ook bij de speler (zonder knop)
- [x] **Bastion: turn afronden** (DM) — *Turn afronden*, schrijf een uitslag bij de Smithy: de turn staat in het Logboek met order, notitie, wie hem gaf en de uitslag; de orders zijn weg en de teller staat op 0/7; de speler leest dezelfde regel *(nagelopen 25 nov 2026: een Craft-order op de Smithy ("Een proefopdracht", vastgelegd door de DM) en daarna *Turn afronden* — de turn staat als regel 1 in het log met facility, order, notitie en wie hem gaf; de orders zijn eraf en de nachtteller staat op 0 van de 7.)*
- [x] **Bastion: opheffen** (DM) — potlood → *Bastion opheffen* vraagt eerst bevestiging met het aantal turns dat verdwijnt; annuleren laat alles staan *(nagelopen 25 nov 2026: `DELETE /bastion` zonder bevestiging geeft 400 "Bevestig het opheffen"; met `?zeker=1` lukt het en is het bastion weg.)*

### Vaardigheden (archieftab)
- [ ] **Naslag: de tabbladen** (ALL) — open Naslag: bovenin staan Overzicht, Classes, Species, Backgrounds, Feats & Epic Boons, Spells en Conditions met hun aantal, zoals bij het archief. Klik ze langs: je blijft in dezelfde kop, ook bij Spells
- [ ] **Naslag: zoeken neemt mee** (ALL) — typ op Overzicht "fire": elk tabblad zegt hoeveel het vond. Klik door naar Spells en daarna naar Conditions: het woord staat er nog. Typ bij Species "battle master": er staat dat het wel bij Classes ligt, met een knop erheen
- [ ] **Naslag: een subclass vinden** (ALL) — typ op Overzicht "battle master" → bovenaan staat een knop *Battle Master, Fighter*; klik → je staat bij de Fighter met die subclass aan
- [ ] **Naslag: door naar een andere class** (ALL) — open Barbarian: met de pijlen ga je naar Artificer of Bard, met het lijstje naar elke class, met *Alle classes* terug. Die strook blijft staan als je naar beneden scrolt
- [ ] **Naslag: subclasses vergelijken** (ALL) — alle paden van de Barbarian staan er in één keer. Tik er twee aan: de knoppen blijven liggen waar ze lagen, de kaart en de features komen erbij, en je bladert onder de kaart tussen die twee. Op een telefoon schuiven de rij en de kaarten opzij
- [ ] **Naslag: uit andere boeken** (DM) — staat er *Nog … uit andere boeken*, klik erop: ze verschijnen gestippeld, met een plus om er een in je campagne te zetten. Een speler ziet geen plus
- [ ] **Naslag: indelen** (ALL) — zet Feats bij *Op* op soort of boek: er komen koppen en je springt met de knoppen naar een groep. Kom later terug: het ligt er nog zo
- [ ] **Naslag: jouw personage** (SP) — op Overzicht staan je eigen class, species en background bovenaan; een tik op je subclass opent je class met die subclass aan. Bij de DM staat dat blokje er niet
- [x] Het **Heldenboek** heeft zeven deuren met hun aantal erop: Classes (14, met 135 subclasses), Species (59), Backgrounds (124), Feats & Epic Boons (277), Spells (523), Conditions (40) en Familiars (116); die tellingen kloppen met `GET /progression` *(herschreven en nagelopen 25 nov 2026: het punt beschreef nog één lijst met soort-chips. Sinds het Heldenboek deuren heeft open je eerst een deur en dan een houder — bij Ranger staan zijn tien subclasses als aanvinkbare lijst (drie pagina's van vier, elk met zijn boekcode) naast de classkaart, met de featurekaartjes eronder, elk met zijn level in een penning.)*
- [ ] Klik op een soort-chip → alleen die soort, en de bronnen- en levellijst eronder loopt mee (bij Feats is er geen level)
- [x] Zoek op "unarmored defense" → de Barbarian- én de Monk-versie staan er allebei, elk met hun eigen klasse eronder *(nagelopen 24 nov 2026: twee kaartjes, sleutels `class|Barbarian|…` en `class|Monk|…`)*
- [x] Een background is één kaartje met zijn vijf onderdelen in het detailvenster, niet zestien keer "Ability Scores" *(nagelopen 24 nov 2026: één Acolyte-kaartje, nul losse "Ability Scores")*
- [x] Een feature zonder SRD-tekst (bijv. Sentinel) toont op het kaartje een chip *Naslag* en in het venster de verwijzing "Lees hem elders" — geen leeg vak *(nagelopen 24 nov 2026: Sentinel heeft nul tekens en krijgt de knop; Second Wind heeft SRD-tekst en krijgt hem niet)*
- [x] Geen afbreekstreepjes uit de bron-pdf in de tekst ("Armor Class", niet "Ar- mor Class") — geldt ook op de Progressie-tijdlijn *(nagelopen 24 nov 2026: geen enkele treffer op "x- y")*
- [ ] D&D-termen in een beschrijving krijgen lexicon-uitleg bij hover/tik
- [ ] Hulpvenster met meerdere stappen: veeg naar links/rechts (telefoon) of ← / → (laptop) bladert één stap per keer; na sluiten doet een pijltje niets meer
- [ ] Vaardigheden: klik op de trechter → de levelrij klapt open; kies een level en de trechter blijft gemarkeerd, ook als je hem weer dichtklapt
- [ ] Vaardigheden: een Barbarian-feature draagt een ander icoon dan een Wizard-feature (klasse-icoon), een species-trait dat van zijn volk
- [ ] Missiebord (DM): sleep een missiekaartje naar een andere kolom → het staat er meteen in, de kolom licht op terwijl je erboven hangt
- [x] Missiebord: slepen naar *Aangevraagd* kan ook — vragen gebeurt net zo goed hardop aan tafel, en dan legt de DM het daar vast *(gewijzigd op 25 nov 2026 op verzoek van de DM. Die kolom nam eerst niets aan, met als reden dat er anders "aangevraagd" stond zonder dat iemand iets gevraagd had — maar de route stond het allang toe en de DM moest de omweg via de editor nemen. `GESLOTEN` is weg uit `_prikbordSlepen`, en de tooltip van de kolom zegt nu "bij de factie, of hardop aan tafel".)*
- [ ] Missiebord op een telefoon: de knop op het briefje (Ophangen, Gunnen, Starten, Afronden) schuift hem een kolom door
- [ ] Vaardigheden (DM): + rechtsboven → nieuwe vaardigheid met soort, bron, level, naam, herkomst, tekst en een afbeelding uit de mediabibliotheek; na opslaan staat hij meteen in de lijst
- [ ] Vaardigheden (DM): potlood op een kaartje → bewerken; van soort of level wisselen verplaatst hem (hij staat daarna maar op één plek)
- [ ] Vaardigheden: een eigen feat toevoegen laat de 51 meegeleverde feats en 12 Epic Boons staan (tellers boven kloppen nog)
- [ ] Vaardigheden (DM): verwijderen vraagt om bevestiging en haalt hem uit de lijst
- [ ] Een kaartje met eigen afbeelding toont die in plaats van het silhouet; de herkomst-tag staat erbij (rood bij *Overgenomen*)
- [x] Vaardigheden: alle subklassen van een klasse staan erin — de Ranger heeft er in Grisburgh **tien** (Hunter, Beast Master, Fey Wanderer, Gloom Stalker, Horizon Walker, Monster Slayer, Swarmkeeper, Drakewarden, Hollow Warden, Winter Walker), elk met de code van zijn boek *(nagelopen 25 nov 2026. De chip *Naslag* is bij deze class nergens te zien: alle 54 subclass-features hebben hier eigen tekst. Die chip hoort bij een feature zónder tekst.)*
- [ ] Vaardigheden: een background toont zijn feat als klikbare verwijzing ("Feat. **Magic Initiate** (Cleric)") die dat feat-kaartje opent
- [ ] Heldenboek → Backgrounds → Azorius Functionary, op de kaart naar *Eigenschappen* en in het venster: *Azorius Guild Spells* toont een cursieve Prerequisite-regel en een echte tabel met klikbare spreuknamen, onder het etiket over de volle breedte — geen sterretjes, pijpen of [[haken]]
- [ ] Heldenboek → Backgrounds → Dimir Operative → *False Identity*: de d8-tabel is één tabel met kop "d8 / Reason for Infiltration", geen losse regels met pijpen
- [ ] Heldenboek → Backgrounds op telefoonbreedte (twee kaarten naast elkaar): "Anthropologist" en "Archaeologist" staan helemaal op de plaat, de laatste letter wordt niet afgesneden; op een breed scherm is de naam even groot als voorheen
- [x] Heldenboek → Feats & Boons: zoek "Initiate of High Sorcery" → het kaartje draagt de boekcode **DSotDQ**, zegt *General Feat* en op het beschrijvingsblad staat *"De beschrijving staat hier niet — hij valt buiten de vrij te gebruiken SRD."* *(nagelopen 25 nov 2026. Het getal in dit punt klopt niet meer: de deur telt nu **277** (219 feats + 32 Epic Boons + 26 keuzes), en het zoekscherm laat de telling per soort zien — Class 200 · Subclass 700 · Species 275 · Variant 94 · Feat 219 · Epic Boon 32 · Background 124 · Condition 19 · Situatie 8 · Lopend effect 13 · Beast 91 · Metgezel 25 · Keuze 26.)*
- [x] Klik op *Naslag* of *Lees hem elders* → er opent een zoekpagina met "D&D 2024 <soort> <naam>" (niet de zoekpagina van D&D Beyond, die weigert een koude bezoeker) *(nagelopen 24 nov 2026: `duckduckgo.com/?q=D%26D%202024%20feature%20Sentinel`)*
- [ ] **Naslag → Conditions, een plaat en eigen woorden** (DM) — potlood op *Restrained*: het venster zegt dat hij uit het boek komt, vul een eigen beschrijving en een ander icoon in en sla op; de tekst staat op het kaartje, in de tooltip op een token in een gevecht én op het spelerstabblad. Daarna *Terug naar het boek* → de PHB-tekst en het oude icoon zijn terug
- [ ] **Naslag → Conditions, nieuwe conditie** (DM) — de plusknop maakt er een met naam, soort en icoon; hij staat daarna ook in de conditie-picker van het DM-paneel, en bij het potlood erop staat *Verwijderen* (bij een meegeleverde niet)
- [ ] **Naslag → Familiars, bewerken** (DM) — potlood op *Steel Defender*: alleen *Beschrijving* en *Afbeelding* (geen naam of icoon — die komen uit het boek). Kies een plaat → hij staat op het kaartje in het raster en als eerste blad in de opengeklapte tegel; schrijf een aantekening → die komt als blad *Aantekening* achter de gedaantes
- [ ] **Naslag → een plaat bij een beest of een maneuver** (DM) — hetzelfde potlood staat op een beest en op een maneuver achter Feats & Boons; het statblok blijft onbewerkbaar (dat hoort in het bestiarium)
- [ ] **Een spreuk die iets oproept** (ALL) — open *Summon Beast*: onder de gegevens staat *Wat je oproept → Bestial Spirit*; klikken opent Naslag op de deur Familiars met dat kaartje open. Op het kaartje in het overzicht is het een chip met een pootje. Idem voor Find Familiar, Animate Dead en Find Greater Steed
- [ ] **De progressie als spreadsheet** (DM) — `node scripts/vaardigblad.js <campagne> --uit <map>` schrijft drie CSV's: `vaardigheden.csv` (1563 rijen, één per feature), `benefits.csv` (826) en `eisen.csv` (323). Open ze in Excel: ze staan in kolommen (niet alles in kolom A), de accenten kloppen, en een beschrijving met een puntkomma zit netjes in één cel
- [ ] **Invullen en terugzetten** (DM) — kopieer in `benefits.csv` een rij, laat de **sleutel** staan en zet er een andere feature-sleutel in, vul `soort` = `taal` en `naam` = `Druidic`. Bewaar als CSV en draai `--lees <map>`: hij meldt *benefits 0 → 1* bij die feature. Met `--schrijf` staat de benefit erin, met een kopie van `progression.json` ernaast
- [ ] **Heen en terug verandert niets** (DM) — exporteer en lees meteen weer in zónder iets te wijzigen: er hoort **0 features · 0 benefits · 0 eisen** uit te komen. Komt daar iets anders uit, dan verliest de rondgang data — zo zijn twee fouten gevonden (`onder` bij een species-eis, en een advantage-bijzin die op 60 tekens werd afgekapt)
- [ ] **Weghalen gaat met een x** (DM) — een rij uit het bestand verwijderen doet **niets** (een vergeten rij mag geen stille verwijdering zijn); een `x` in de kolom `weg` haalt die benefit weg. Een feature die helemaal niet in het bestand staat blijft met rust, dus je kunt met een deel van de tabel werken
- [ ] **De tabel kan niets wat de editor weigert** (DM) — zet in `benefits.csv` een worp `1d12 + your Strength modifier`, of een sleutel van een feature die niet bestaat: beide worden gemeld en overgeslagen. Dezelfde zeef als het formulier
- [ ] **De worp van een feature als knop** (DM) — Heldenboek → Barbarian → Path of the Storm Herald → potlood op *Storm Aura* → *Abilities*: er staat nu een knop **Worpen uit de tekst**. Klikken geeft vier benefit-regels — 1d6 Lightning, 2d6 vanaf level 10, 3d6 vanaf 15, 4d6 vanaf 20 — elk met de worp, de schadesoort en het niveau in zijn eigen velden. Opslaan en het venster sluiten: op de tegel staan vier dobbelpillen met `L10`, `L15` en `L20` erachter, en klikken gooit de worp met de grote dobbelkaart (dezelfde als bij een dolk in de Boedel)
- [ ] **De pil staat op de dichte tegel** (ALL) — Heldenboek → zoek *Brutal Strike*: op de kleine tegel staat linksonder een pil **1d10**, op dezelfde plek en in dezelfde laag als de schadepil van een wapen in het archief. Klikken gooit hem zonder de tegel te openen. Vóór 12 dec 2026 was het blok 0 bij 0 — de pil draagt zelf `position: absolute` en moest, net als bij een voorwerp, op `static` gezet worden
- [ ] **Een worp met een modifier** (DM) — *Totemic Attunement* (Path of the Totem Warrior): de worp-benefit heeft een veld **+** met *Niets erbij · Een ability modifier · Proficiency Bonus · Je level · De helft van je level*. Kies *Een ability modifier* → er komt een tweede lijst bij voor wélke. Op het kaartje staat dan *"1d12 Bludgeoning damage + je Strength modifier"*
- [ ] **Geen lege ability-lijst** (DM) — zet bij een worp-benefit het veld **+** op *Niets erbij*: de keuzelijst voor de ability hoort dan **weg** te zijn. Kies *Een ability modifier* → hij komt erbij, met Strength erin én in de data (dus geen "+ABI" op het kaartje)
- [ ] **Een strafpunt telt ook mee** (SP) — een personage met Strength 8 en een worp met een Strength-modifier: de pil toont `1d6-1` en gooit dat ook. Vóór 13 dec 2026 stond er `1d6`: de berekening leende de ondergrens van een teller (min één use bestaat niet) en maakte van −1 een 0. Bij Strength 10 staat er gewoon `1d6`, niet `1d6+0`
- [ ] **In de bibliotheek een woord, op de tijdlijn een getal** (ALL) — in het Heldenboek toont de pil `1d12 +STR` (daar hangt geen personage onder); op het Progressie-tabblad van een Barbarian met Strength 18 staat er `1d12+4`, en klikken gooit die formule. Een vast getal hoort in het worpveld zelf (`2d6+3`) — dat kan de dobbelsteen rechtstreeks aan
- [ ] **Advantage waarbij de soort niet uitmaakt** (DM) — in de eerste keuzelijst staat achteraan **Maakt niet uit**. Kies die en tik `om in slaap te vallen`: de zin wordt *"advantage om in slaap te vallen"* — zonder worpsoort. Met *Saving throws* ervoor wordt het *"advantage op saving throws om in slaap te vallen"*. Het tweede veld mag leeg: de hint zegt nu *alles — of bv. Dexterity, tegen Poisoned*
- [ ] **Een vorm kiest zelf wat hij draagt** (DM) — bij een verse vorm staan er **twee** knoppen, *+ Option* en *+ Benefit*, en geen van beide rijen staat er al. Zet je een Option, dan verdwijnt die knop (één vervolgkeuze per vorm); Benefits mogen er meerdere. Vóór 13 dec stond de keuzerij er altijd, ook leeg — bij een vorm die enkel een Swim Speed geeft las dat als "Vrije keuze, 1" die er niet is
- [ ] **De benefitrij van een vorm is de volledige rij** (DM) — zet bij een vorm een **Spell**: het knopje voor *waarmee je hem cast* en de acht voorwaarden staan er, net als bij een benefit op de feature zelf. En het **niveauveld**: Drow Magic geeft Dancing Lights meteen, Faerie Fire vanaf 3 en Darkness vanaf 5 — drie regels op dezelfde vorm, elk met hun eigen level
- [ ] **Een vorm die iets geeft** (DM) — Heldenboek → Half-Elf → *Variant Feature (Choose 1)* → potlood → Options: onder elke vorm staat een knop **+ Benefit**. Zet bij *Drow Magic* drie Spell-benefits (Dancing Lights, Faerie Fire, Darkness). Opslaan en heropenen: ze staan er. *Skill Versatility* houdt zijn vervolgkeuze (twee skills) — een vorm kan dus allebei. Een vorm zonder naam maar mét benefits beschrijft zichzelf en valt niet meer weg
- [ ] **Fey Ancestry overal** (ALL) — die staat bij negen volken (Elf, Bugbear, Eladrin, Goblin, Hobgoblin, Shadar-kai, Sea Elf, Astral Elf, Half-Elf) en draagt nu overal *advantage op saving throws to avoid or end the Charmed condition*. Gezet met `node scripts/gedeelde-benefit.js <campagne> --naam "Fey Ancestry" --geeft '[…]'`; dat script raakt nooit een feature aan die al een benefit heeft
- [ ] **Advantage bewaart zich** (DM) — *Brave* bij Halfling → **+ Benefit** → soort **Advantage**: de keuzelijst toont *Saving throws*. Laat hem zo staan, vul bij bijzonderheden `to avoid or end the Frightened condition` in en sla op. Open het kaartje opnieuw: de benefit staat er. Vóór 13 dec 2026 verdween hij stilzwijgend — de lijst tóónde *Saving throws* maar sloeg niets op, en de route weigert een Advantage zonder *waarop*
- [ ] **Pillen alleen op de afbeeldingspagina** (ALL) — klap een kaartje mét plaat open (*Large Form* van een Goliath) en blader naar *Beschrijving*: de levelpenning, de actiepil en de worp staan er **niet** meer — die liggen over het beeld en hingen anders dwars door de tekst. Terug naar het portretblad: ze staan er weer. Een kaartje zonder plaat heeft geen portretblad en toont ze open dus niet; dicht staan ze er wel
- [ ] **Eén penning per level** (ALL) — *Large Form* toonde twee keer een "5": hij stond twee keer op Goliath L5, elk met een ándere benefit. `node scripts/dubbele-features.js <campagne>` vindt zulke paren en voegt ze samen (beide benefits blijven); wat hij niet kan samenvoegen — twee verschillende teksten — meldt hij. En hetzelfde getal verschijnt sowieso maar één keer, ook als het level, de eis en de groei samenvallen
- [ ] **Geen boekcode meer op de tegel** (ALL) — bij een feature met een Bonus Action (*Fey Step* van een Eladrin) stond de boekcode op precies dezelfde plek als de actiepil; die code is van de tegel af. In het detailvenster staat de bron nog wel. Filteren op boek staat op `docs/todo.md`
- [ ] **Een naam uit "bestaat elders" verwijderen** (DM) — open zo'n kaartje (een naam zonder tekst, met het boek-icoon linksonder) en druk op *Verwijderen*: er komt uitleg dat hij niet in deze campagne staat en wat je wél kunt doen, in plaats van *"Verwijderen mislukt: Niet gevonden"*
- [ ] **Op de tijdlijn alleen jóuw worp** (SP) — zelfde feature op het Progressie-tabblad van een Barbarian van level 12: daar staat één pil, **2d6** — niet alle vier. In het detailvenster staan ze alle vier op een rij, met de jouwe in volle kleur en de rest grijs (maar nog te gooien, zodat je vooruit kunt kijken)
- [ ] **Genezing is geen schade** (DM) — maak een worp-benefit met het vinkje **heelt** aan: het schadeveld verdwijnt, de zin wordt *"2d4 genezing"*, en de pil is een hart in plaats van een dobbelsteen. De worp landt in de HP-gekleurde dobbelkaart
- [ ] **De afleiding weigert bij twijfel** (DM) — open *Greater Divine Intervention* ("until you finish 2d4 Long Rests"), *Supreme Healing* ("instead of restoring 2d6") of *Modify Magic* ("roll 1d6 and subtract"): de knop *Worpen uit de tekst* staat er **niet**. Dat is de bedoeling — het zijn tijd, een voorbeeld en een worp zonder schade. Gemeten: 107 van de 1552 features leveren wél een worp op
- [ ] **Alleen een rolbare worp** (DM) — tik `1d12 + your Strength modifier` in het worpveld: dat wordt niet bewaard (de dobbelsteen kan het niet gooien; zo'n zin hoort in de tekst van de feature). `2d6+3` wordt wél bewaard
- [ ] **Uses als keuze in plaats van bolletjes** (DM) — Heldenboek → Artificer → Armorer → potlood op *Armor Model* → *Abilities* → **+ Benefit** → soort **Uses**, aantal op **Een keuze uit een lijst**: er komt een tekstveld. Vul `Dreadnaught, Guardian, Infiltrator` in en zet *Wanneer terug* op **Short or Long Rest**. Op het kaartje staat dan *"je kiest één van: Dreadnaught, Guardian, Infiltrator, kies opnieuw na een Short or Long Rest"* — niet "1×"
- [ ] **De keuze op het blad** (SP) — level omhoog of de benefit toepassen: op de featurekaart in Progressie staat op de plek van de bolletjes een penning **kies**; klikken geeft de drie knoppen, en na het kiezen staat er *Guardian* met een vinkje. Bovenaan het spelerstabblad staat tot die tijd de regel *"Je mag kiezen bij Armor Model"* met een knop *Kiezen*; die verdwijnt zodra je koos
- [ ] **Een rust zet de keuze weer open** (SP/DM) — korte of lange rust: de penning krijgt een goudrand met een dobbelsteen, de herinnering staat er weer (met *nu: Guardian* eronder), en in het rustoverzicht staat *"Armor Model: je mag opnieuw kiezen (nu Guardian)"*. **Wat je was blijft staan** tot je zelf wisselt — je staat nooit zonder stand aan tafel
- [ ] **Bij een nieuw level** (SP) — zet *Wanneer terug* op **Bij een nieuw level** (een Battle Master ruilt zo een maneuver in): een rust raakt hem dan niet, en de keuze gaat pas open bij de eerstvolgende level-up. In de level-up-omslag staat hij dan tussen de andere keuzes
- [ ] **Eén plaat voor een feature die overal staat** (DM) — `node scripts/feature-beeld-delen.js <campagnemap>` toont welke species-features bij meer dan één volk voorkomen (34, met *Languages* 51× en *Darkvision* 30× bovenaan) en bij hoeveel al een plaat staat. Met `--naam "Languages" --schrijf` krijgen de naamgenoten zonder plaat die van de ene die hem heeft, mét zijn focuspunt; een kaartje dat er al een heeft blijft met rust, en twee verschillende platen levert een weigering met beide plekken erbij. Twee keer draaien zegt *Niets te doen*. **Ze delen één fileId**, dus kies je op één van die kaartjes een andere afbeelding, dan verandert hij bij alle naamgenoten — wil je er één laten afwijken, haal daar eerst de plaat weg en kies dán een nieuwe
- [ ] **Wat er van de oude tellers nog ligt** (DM, eenmalig) — `node scripts/uses-nalopen.js <campagnemap>` (eerst naar de server scp'en) deelt ze in vier bakken: onzichtbare tellers, bolletjes waarvan het moment uit de Uses-benefit volgt, bolletjes die de app al als klassekracht bijhoudt (die blijven met rust — een `terug` erbij zou een tweede bijvulpad maken) en de rest. Met `--schrijf` voert hij de eerste twee door, zet een kopie ernaast en is twee keer draaien zonder gevolg. Gedraaid op Grisburgh 9 dec 2026: 1 teller verhuisd, 0 momenten aangevuld, 8 klassekrachten met rust gelaten
- [ ] **Bolletjes van een feature komen nu ook terug** (SP) — een Uses-benefit met een aantal (bijvoorbeeld 3, Long Rest): vink ze af, lange rust → ze staan weer vrij. Vóór 9 dec 2026 vulde geen enkele rust ze bij, want die bolletjes landden in een bak die nergens in de app getoond werd
- [ ] **Op het geprinte blad** (DM) — Sheets: bij *Class Resources & Traits* staat *Armor Model — Guardian* in cursief in plaats van een rij bolletjes
- [ ] **Spells uit een spreukentabel blijven staan** (DM) — Heldenboek → Artificer → Alchemist → potlood op *Alchemist Spells* → *Abilities* → **Spells uit de tekst**: de tien spells uit zijn tabel komen erbij als benefit-regels (met *waarmee je hem cast* en de voorwaarden erachter, niet als kale naam). Opslaan, venster sluiten, opnieuw openen → ze staan er nog. Idem *Armorer Spells* en *Oath Spells*. Vóór 9 dec 2026 was de lijst na het heropenen leeg en wiste de tweede opslagbeurt hem ook op de server
- [ ] **Een lange tabel wordt niet afgekapt** (DM) — doe hetzelfde bij Warlock → *Expanded Spell List*: 25 regels, en na opslaan en heropenen zijn het er nog 25
- [ ] **Een feature die iets oproept** (ALL) — Naslag → Classes → Druid → *Wild Companion*, blad *Beschrijving*: onderaan een knop *Wild Companion* die naar het metgezel-kaartje springt. Idem bij Primal Companion, Steel Defender en Faithful Steed
- [ ] **Een wezen oproepen** (SP) — Personage-tab, blok *Opgeroepen*: *Roep op* → kies Find Familiar en een gedaante (Owl); hij staat er meteen met zijn HP en AC uit de SRD, en op het Party-tabblad in de rij *Opgeroepen* met zijn baasje eronder. Ook de DM ziet hem daar
- [ ] **Een wezen waarvan we de cijfers niet hebben** (SP) — kies Summon Beast: het venster zegt dat zijn statblok in het boek staat en vraagt HP en AC. Roep hem nog eens op → die twee staan al ingevuld (de app onthoudt ze per speler)
- [ ] **Een summon in een gevecht** (SP/DM) — roep er een op terwijl een gevecht loopt: hij staat meteen op het canvas met het initiatief van zijn baasje. Start een gevecht terwijl er al een rondloopt: hij gaat vanzelf mee. Stuur hem weg → hij is ook van de kaart. Sluit het gevecht → hij loopt gewoon door, want hij hoort bij de speler en niet bij het gevecht
- [ ] **Na een lange rust** (SP) — een summon van voor de rust krijgt *van voor je rust* erbij en een gestippelde rand; hij wordt niet weggegooid (welke een nacht overleeft verschilt per spreuk)
- [ ] **Roep op vanaf het kaartje** (SP) — Naslag → Familiars → *Find Familiar*: op het blad *Waarvan* staat *Roep Familiar op*. Bij een wezen dat je niet kunt oproepen (een Steel Defender voor een Wizard) staat die knop er niet
- [ ] **Wanneer een summon verdwijnt, staat op zijn kaartje** (DM) — Naslag → Familiars → potlood op *Bestial Spirit* → *Wanneer verdwijnt hij?* op **Als het gevecht eindigt**. Roep hem op in een gevecht, sluit het gevecht → hij is weg (en een Familiar die op *Blijft* staat loopt door). Op **Na een lange rust**: de rustoverlay meldt "X is verdwenen" bij zijn baasje
- [ ] **Een spirit vraagt in welke gedaante** (SP) — cast *Summon Beast* en roep hem op: er staat nu een keuzelijst *Gedaante* met **Air · Land · Water**, en er staat **niet** "statblok onbekend" achter (het is dezelfde Bestial Spirit, alleen een andere regel in zijn statblok). Idem Summon Celestial (Avenger · Defender), Summon Construct (Clay · Metal · Stone) en Summon Aberration (Beholderkin · Slaad). Bij *Find Familiar* staat er wél "statblok onbekend" achter een gedaante die niet in het bestiarium staat — dat is een eigen wezen
- [ ] **Gedaantes bijstellen** (DM) — Meesterkamer → Monsters → potlood op *Bestial Spirit*: onder het statblok staat *Gedaantes bij het oproepen*, met Air/Land/Water als grijze hint. Typ er *Veen* en *Hei* in, opslaan → het oproepvenster van de speler biedt die twee. Veld leeghalen → de drie uit het boek staan er weer. Bij een *Wolf* staat dat veld er niet: niemand roept hem op
- [ ] **Casten biedt de oproep aan** (SP) — vink in het spreukenboek een slot van *Summon Beast* af: er komt een toast *"Bestial Spirit hoort bij deze spreuk — tik om hem op te roepen"*, en tikken opent het oproepvenster met *Gecast met een slot van level N* erbij. Dit deed vóór 8 dec 2026 niets: de spreuk kreeg zijn metgezel nooit mee
- [ ] **Een eigen spreuk die iets oproept** (DM) — Spells → + → nieuwe spreuk, veld **Roept op**: vink *Bestial Spirit* en *Fey Spirit* aan en bewaar. Op het spreukdetail staan onder *Wat je oproept* twee knoppen. Geef de spreuk aan een speler: in zijn blok *Opgeroepen* staan beide wezens in de keuzelijst *Wie*, en een slot afvinken geeft een toast *"X of Y — tik om te kiezen"*
- [ ] **Focuspunt in de naslag-editor** (DM) — kies een plaat bij een conditie: het venster blijft open en de focuskiezer staat er meteen. Sleep het kruisje en druk **Annuleren** → het focuspunt is níét verschoven. Sleep en druk **Opslaan** → wél. Geen melding "een conditie heeft een naam nodig" bij een conditie uit het boek
- [ ] **Kleur per soort feat** (ALL) — Naslag → Feats & Boons: een Origin-feat is blauwgroen, een Fighting Style leisteen, een Epic Boon goud, de rest het gewone featblauw. Allemaal uit dezelfde familie, niet zes losse tinten
- [ ] **Wat een feature je aan spreuken geeft** (ALL) — Naslag → zoek *Oath Spells*: op het portretblad staat "Oath of Devotion · Paladin · level 3 · **geeft meerdere spreuken**". Bij *Circle of the Land Spells* staat er "cantrips en spreuken", want daar zitten allebei in. Dit komt uit de spreukenkolom van de tabel in zijn tekst — een kolomkop die *Spells* heet — dus een tabel zonder zo'n kop levert niets op, en buiten die kolom blijft "Shield" een schild
- [ ] **Spreuknamen in de tekst zijn knoppen** (ALL) — Naslag → zoek *find familiar*, open *Wild Companion* op zijn beschrijvingsblad: "Find Familiar" is een knop naar het spreukenboek. Idem *Faithful Steed* → Find Steed. Dat moet meteen zo zijn, zonder eerst naar een ander blad en terug te bladeren. Namen van één woord blijven tekst tenzij ze tussen [[haken]] staan — "you have Resistance to light" is geen spreuk
- [ ] **De hoeken botsen niet met een tekstblad** (ALL) — open een feature met zowel een boekcode als een levelpenning (bijv. *Instinctive Pounce*, PHB'24 · 7) en blader naar *Beschrijving*: "PHB'24" linksboven en de penning rechtsboven staan bóven de kopregel, niet eroverheen, en de featurenaam wordt niet afgesneden. Een lange naam krijgt een beletselteken
- [ ] **Een subclass-feature is vindbaar** (ALL) — zoek *Tools of the Trade* (bestaat alleen onder vijf Artificer-subclasses) en *Bonus Proficiencies* (zeven subclasses): je krijgt ze allemaal, zonder eerst een subclass aan te vinken. Zonder zoekterm blijft de oude regel gelden: binnen een class zie je alleen de subclasses die je aanvinkt
- [ ] **Een beest bewerk je in het bestiarium** (DM) — Naslag → Familiars → een beest dat de campagne zelf heeft: het potlood opent de monster-editor (dezelfde als in de Meesterkamer), niet een tweede formulier. Bij een SRD-beest staat onder het statblok *Neem over in het bestiarium* → de editor opent met naam, AC, HP en abilities al ingevuld
- [ ] **Je gedaante staat op je blad** (SP) — een Druid die Wild Shape gebruikt ziet bovenaan zijn Personage-tab een groene strook *Je bent een Wolf* met AC, Speed, Size en STR/DEX/CON van het beest **groot**, en zijn eigen waarde er klein onder ("jij: 16"). Daaronder Senses, Skills en zijn aanvallen, plus een knop naar het hele statblok. *Terug* beëindigt de gedaante en de strook verdwijnt; er is niets teruggezet, want er is niets overschreven — zijn HP, Hit Dice, INT/WIS/CHA en class features staan er nog precies zo
- [ ] **Een familiar met tiers** (DM) — Naslag → Familiars → potlood op *Steel Defender* → *Statblok van*: kies een kaartje van soort dier (de datalist toont ze allemaal). Op het kaartje staat daarna zijn statblok met "hij groeit mee: … vanaf level 9". Roep hem op als speler van level 5 → de basis; op level 12 → de tier van 9, met zijn eigen HP en AC, zonder dat iemand iets intikt
- [x] **Een keuze op een feature, na het aanmaken** (SP) — Progressie → open het kaartje van een feature die iets laat kiezen (Skillful, Primal Knowledge, Student of War) → blad *Jouw keuze*: de echte lijst staat er, niet een leeg tekstveld. Kies er een → hij staat als proficiency op je blad (Personage → Skills) en de knop blijft aan. Nog eens klikken haalt hem er weer af, óók van je blad *(nagelopen 24 nov 2026: Skillful bood 18 skills, Scholar 6; iets buiten de lijst geeft 409 "Dat staat niet in de lijst". Daarna teruggezet.)*
- [ ] **De herinnering op je blad** (SP) — staat er nog een keuze open, dan zegt het Personage-tabblad bovenaan *"Je mag nog een skill kiezen bij Skillful"* met een knop *Kiezen* die naar dat level springt. Zodra je gekozen hebt is de regel weg. Een dagelijkse keuze (Astral Knowledge) staat er níét bij — die hoort in de rustoverlay
- [ ] **Verplicht of niet: de tweede laag van een species** (SP/DM) — zet een personage op Dragonborn zonder Draconic Ancestry: de rij onder Origin is goudomrand, draagt een potloodje en de lege optie heet *nog te kiezen* (geen "—"). Vink in Naslag → Species → Dragonborn bewerken *Draconic Ancestry is verplicht* uit → dezelfde rij staat weer neutraal met "—", en de maker vraagt er niet meer om. Een species zonder varianten (Human) heeft die rij helemaal niet
- [ ] **Wat er op een later level verandert** (SP) — Progressie → tijdlijn van een Bard: op level 5, 10 en 15 staat naast de tegels een groene strook *Bardic Inspiration* met de zin uit het boek ("The die becomes a d8 at level 5…"). Een level dat je nog niet hebt toont hem gedimd. Bij Ability Score Improvement staat hij **niet**, want die heeft op 8, 12 en 16 zijn eigen regel in de progressie — een groeiregel zou daar een herhaling zijn
- [ ] **De level-up waarschuwt voor wat verandert** (SP) — een Bard die naar 5 gaat leest onder *Dit krijg je* ook **Dit verandert aan wat je al hebt**: Bardic Inspiration, met de zin uit het boek. Op 10 staan er twee (Spellcasting en Bardic Inspiration), op 6 geen. Een feature die op dat level tóch al een eigen regel heeft (Action Surge bij Fighter 17) staat alleen bij *Dit krijg je* en niet dubbel
- [ ] **Een wapenrij uit je eigen spullen** (SP) — Personage → *Weapons & Damage Cantrips*, knapzak-knop: twee groepen (*uit je boedel*, *je cantrips*) met per regel wat het kaartje zegt en wat de app ervan maakt. Een kaartje zonder schade geeft wél een aanvalsbonus en géén verzonnen schade; een kaartje dat zelf al "1d8+1" zegt houdt die +1. Een cantrip gebruikt je spell attack bonus (*Fire Bolt → +7 · 1d10 Fire*)
- [ ] **De ability volgt de eigenschappen van het wapen** (SP) — achter elk voorstel staat waaróp: een Finesse-wapen zegt *(Finesse — je hoogste)*, een Light Crossbow *(afstandswapen — DEX)*, een Battleaxe *(STR)* — en een Wizard met STR 8 krijgt daar dus netjes *+2 · 1d8-1*, niet een opgepoetst getal. Alleen een kaartje zonder eigenschappen (12 van de 51) valt terug op *(geen eigenschappen bekend — je hoogste)*. De chips van het kaartje komen mee in de tabel
- [ ] **Magisch plusje en proficiency** (SP) — een "+2 Dagger" telt die +2 mee bij de aanval én bij de schade, en zegt *+2 magisch* erachter. Voluit: Finesse → je hoogste (DEX +2), proficiency +3, magisch +2 = **+7 · 1d4+4 Piercing**
- [ ] **Proficiency: twee soorten lijst** (SP) — staat er in je *Weapon proficiencies* een categorie ("Simple weapons", "Simple and martial weapons"), dan beslist `wapenSoort` op het kaartje hard: een Martial wapen bij iemand met alleen simple geeft *niet proficient* en laat de bonus weg. Staat er een namenlijst ("Daggers, darts, slings" of "Dolk, Darts, Sling"), dan telt een misser niet als nee: de bonus gaat mee met *proficiency aangenomen* erachter, want die lijst kan onvolledig zijn of in een andere taal staan
- [x] **Simple of martial op het kaartje** (DM) — Archief → Voorwerpen → een wapen bewerken: er staat een veld *Simple of martial*. Bij de 41 standaardwapens is het ingevuld (uit de SRD); bij een eigen wapen als "Hengelrapier" is het leeg en vul je het zelf in *(nagelopen 24 nov 2026: Battleaxe toont "Simple of Martial" en Versatile (1d10))*
- [ ] **Wat er al staat telt mee** (SP) — een wapen of cantrip dat al in je tabel staat is vooraf **uitgevinkt** en draagt *staat er al*; aanvinken en toevoegen zet hem er alsnog bij (soms wil je twee rijen voor hetzelfde wapen). Niets aangevinkt en dan *Toevoegen* verandert niets
- [ ] **Een typefout maakt niet stilletjes een class** (DM) — Naslag → nieuw kaartje → *Feature van een class*, typ bij Class een naam die niet bestaat ("Fightr") en sla op: er komt een vraag *"de class Fightr bestaat nog niet … Is dat de bedoeling?"*. Annuleren maakt niets aan. Bij *Een nieuwe class* komt die vraag níét — daar is aanmaken juist de bedoeling. Idem voor een subclass en een variant die je erbij typt
- [ ] **Feats: soort en hoort bij** (ALL) — Naslag → Feats & Boons: elk kaartje heeft een soort (General is de standaard) en de Epic Boons staan op *Epic Boon*. Open een class in Naslag → bij de aangewezen feats staan die waarvan de eis die class noemt: een Fighting Style-feat bij Fighter, Paladin, Ranger en Blood Hunter; een spellcasting-feat bij de negen classes die zelf casten (niet bij de Eldritch Knight — een subclass telt hier niet mee, anders zou het er dertien zijn)
- [ ] **Geen spreukniveau als groei** (SP) — een feature met "spells of level 1 and 2" of "a level 6 Warlock Spell" in zijn tekst krijgt géén groeiregel op level 1, 2 of 6. Dat is het enige wat hier stil fout kan gaan
- [ ] **Het lexicon op de nieuwe deuren** (ALL) — Naslag → Conditions → *Restrained*: *Disadvantage*, *attack rolls* en *saves* zijn onderstippeld en geven bij hover uitleg — op het kaartje zelf, niet alleen in het venster
- [ ] Progressie-tijdlijn: bij een Ability Score Improvement staat de volledige featlijst in de keuzelijst (67 + 12 Epic Boons), ook nadat de DM in Vaardigheden een eigen feat heeft opgeslagen
- [ ] Iconen: een moeras toont een plantje (geen vis), een eiland een palm, een werkplaats een aambeeld, een ziekenhuis een hartslag — op het kaartje én als kaartspeld
- [ ] Een factie-titel en de leiding van een factie dragen een kroon (niet de favorieten-ster); een boon een lintje, of het sprite-icoon dat de DM invulde
- [ ] Spelerstab Boedel draagt een rugzak, de Loot-tab in de Meesterkamer een kluis
- [ ] Feat-editor → **Wat geeft het?** → *+ Spell*: de spreukregel heeft een veld *Casting ability* met de zes abilities plus *Je kiest: Int, Wis of Cha*; kies er een, sla op, heropen — hij staat er nog.
- [ ] Feat-editor → *+ Option* → **Spell or Cantrip**: zet twee spell lists neer (Cleric én Wizard); beide staan als chip, het kruisje haalt er één af, en na opslaan staan ze er allebei nog. (Arcane Undertaker.)
- [ ] Feat-editor → *+ Option* → **Tool**: de keuzelijst *Elk gereedschap* laat Artisan's Tools, Gaming Set en Musical Instrument kiezen. Kies Artisan's Tools en zet de stand op *Een eigen lijst*: de lijst eronder biedt alleen de 17 ambachten aan.
- [ ] Feat-editor → *+ Option* → **Ability Score**: er staat een vakje *max*; leeg betekent 20 (30 bij een Epic Boon).
- [ ] Feat-editor → *Een eigen lijst* bij Skill, Ability Score, Language of Feat: je kiest uit een lijst en krijgt chips — geen tekstveld met komma's. Alleen bij *Vrije keuze* is het nog tekst.
- [ ] Feat-editor → **Wat geeft het?** → *Climb / Swim / Fly Speed*: kies *Gelijk aan je Speed*; het cijfervakje verdwijnt. Op het blad van een personage met Speed 30 stelt hij "Climb 30 ft" voor. (Athlete.)
- [ ] Feat-editor → **Proficiency** → het tweede keuzelijstje zegt *Tool*, *Weapon* en *Armor* — niet Gereedschap/Wapen/Harnas. Bij *Tool* biedt het naamveld alle 42 namen aan, inclusief Cook's Utensils.
- [ ] Feat-editor → *+ Option* → **Een vorm, met eigen vervolgkeuzes**: elke vorm krijgt dezelfde Option-regel als hierboven (soort, aantal, wat het geeft, waaruit) — geen afkorting als "2 skill" meer. Binnen een vorm staat *Een vorm* níét in de soortenlijst, en *— laat niets kiezen* wel.
- [ ] Open **Ability Score Improvement**: twee vormen, allebei Ability Score — 1× +2 en 2× +1. Zet bij allebei max 20, sla op en heropen: het staat er nog.
- [ ] Laat de naam van een vorm leeg: de placeholder beschrijft hem zelf ("1 Ability Score +2"), en de vorm verdwijnt niet bij het opslaan.
- [ ] Feat-editor → **Uses**: zet het aantal op *Proficiency Bonus*, sla op, sluit het venster en heropen — er staat PB, geen vast aantal. Idem met *Een ability modifier* + Wisdom.
- [ ] Na een level-up zegt de herinnering "Je mag nog een **Tool** kiezen" (of 2 Tools), niet "gereedschap". Idem boven een keuzeslot in Progressie en in de personagemaker.
- [ ] Heldenboek → Feats: op een kaartje mét een actie staat de pil **linksboven op de plaat** en blijft hij staan als het beeld geladen is. Meerdere pillen staan onder elkaar.
- [ ] Feat-editor → **Soort Action**: drie vinkjes, voorgevuld met wat de app uit de beschrijving las. Vink Action aan → er verschijnt een rij met de twaalf actions (Dodge, Disengage, Help…). Aanvinken en opslaan; heropen: het staat er nog en de pil volgt jouw keuze.
- [ ] Zet alle drie uit en sla op: het kaartje toont géén pil (dat is "kost niets"). Druk daarna op **Volg de tekst**: de afleiding komt terug.
- [ ] Feat-editor → **Wat geeft het?** → *Spell*: naast de naam staat de Casting ability én acht vinkjes (zonder slot, als Ritual, zonder Material component …). Vink er twee aan, sla op en heropen.
- [ ] Feat-editor → *+ Option* → **Damage type**: de opbrengst biedt Resistance en Immunity. Zet *Een eigen lijst* en je kiest uit de dertien schadesoorten. Bij een skill of een taal staat Resistance er níét bij.
- [ ] Feat-editor → eis **Class**: de lijst toont de veertien classes (Barbarian, Bard …), geen featurenamen. Idem Subclass en Species.
- [ ] Zet een eis op *Ability Score* (Strength 13) en wissel hem daarna naar *Class*: het getal 13 reist niet mee.
- [ ] Het bewerkpotlood op **Ability Score Improvement** opent het formulier (dit viel stil om toen een helper niet geïmporteerd was).
- [ ] Heldenboek → Feats: een kaartje met een actie toont **twee pillen naast elkaar** — eerst de kost (Action), dan de soort (Help, Magic). Per kost een eigen regel. Op de tegel staat alleen het teken; de tooltip zegt wat het is.
- [ ] Feat-editor → **Soort Action**: vier vinkjes (Action, Bonus Action, Reaction, Ability Check) in die volgorde. Vink *Ability Check* aan → je kiest uit de zes abilities, niet uit de twaalf actions. Bij *Reaction* staat er geen rij soorten.
- [ ] Vul *Wat geeft het?* in, ga daarna naar **Wat is vereist?** en wijzig daar iets. Terug op *Wat geeft het?* staan je Options er nog (dit wiste ze eerder stilzwijgend).
- [ ] Maak een *Een vorm, met eigen vervolgkeuzes* met twee vormen: de teller boven de tabbalk telt één benefit, niet drie, en er verschijnen geen Skill-rijen uit het niets.
- [ ] Feat-editor → **Soort Action** → *Ability Check*: je kiest uit de zes abilities **én** de achttien skills (Medicine, History…). Een skill draagt het teken van zijn ability; er hangt nergens een leeg rondje.
- [ ] Feat-editor → *+ Option* → **Vrije keuze**: het labelveld staat er, ook als dit de enige option is — daar staat verder niets wat zegt wát je kiest.
- [ ] Geef een feat een spreuk via **+ Benefit → Spell** (niet via *+ Spell*): op het kaartje staat "geeft <spreuk>", en bij de classes op wiens lijst die spreuk staat verschijnt de feat ook.
- [ ] Zet op die spreuk-benefit een Casting ability en twee voorwaarden: de zin eronder noemt ze ("de spreuk Misty Step — cast met Constitution, Mag als Ritual").
- [ ] Feat-editor → *+ Option* → **Spell or Cantrip**: zet twee **scholen** neer (Divination én Enchantment). Beide staan als chip, het kruisje haalt er één af, en na opslaan staan ze er allebei nog. (Fey-Touched.)
- [ ] Feat-editor → **Benefit → Proficiency**: kies *Tool*; de hint in het naamveld zegt "bv. Artisan's Tools", niet "bv. Athletics". Idem Weapon en Armor.
- [ ] Feat-editor → **Benefit → Speed**: achter het cijfervakje staat *ft*.
- [ ] Feat-editor → **Benefit → Immunity** bestaat, en het naamveld biedt zowel schadesoorten als condities aan (Fire én Charmed). Bij *Resistance* alleen schadesoorten.
- [ ] Feat-editor → **Benefit → Hit Point Maximum**: twee vakjes — een eenmalig bedrag en een bedrag *per level*. Tough is +2 per level, Boon of Fortitude eenmalig +40. Allebei leeg laten kan niet: die regel verdwijnt bij het opslaan.
- [ ] Feat-editor → **+ Spell**: de nieuwe regel is een benefit met een toverstaf-knopje ernaast; dat klapt de casting ability en de acht voorwaarden open. Bij een feat met negen spreuken (Mark of Detection) staan ze allemaal dicht.
- [ ] Feat-editor → *+ Option*: **Feat** staat niet meer in de lijst (nul keer in gebruik). Als **eis** bestaat hij nog wel.
- [ ] Heldenboek → **Feats & Epic Boons**: de chips zijn *Feat* en *Epic Boon*; *Keuze* staat er niet meer. Achter **Classes** staat hij wél, naast Class en Subclass — en een Battle Master-maneuver valt onder Fighter.
- [ ] Bewerk een **class feature** of een **species trait**: het blok *Benefits* staat er, met dezelfde rijen als bij een feat. Er is géén tabblad *Wat is vereist?* (wanneer je hem krijgt staat in de tijdlijn) en géén *Soort feat* of *Herhaalbaar*.
- [ ] Bewerk een **class** of **species** zelf (een houder): daar staat het blok juist níét — benefits hangen aan zijn regels.
- [ ] Bewerk een **class**: onder *Core Traits* staat **Multiclassing** met de eis uit de SRD (Fighter: STR 13 of DEX 13). Voeg een eis toe of zet de schakelaar op *één ervan*; sla op en heropen — het staat er nog, en het kaartje toont het.
- [ ] Haal alle eisen weg bij die class: de SRD-waarde komt terug (leeg = neem wat de app weet).
- [ ] Zet bij **Artificer** of **Blood Hunter** een eis (die staan niet in de SRD-bron): een multiclass-verzoek rekent hem voor in het DM-paneel.
- [ ] Bewerk een **class feature** die op een later level groeit (Artificer → Spellcasting): op elke benefit- en optionregel staat een keuzelijst *Meteen bij deze feature*, met de levels die in de tekst staan (10 en 14) vooraan en gemarkeerd.
- [ ] Zet een option op level 10 en sla op. Een personage met 9 levels Artificer ziet dat keuzeslot niet; met 10 wel, en er staat *level 10* bij in plaats van het level van de feature.
- [ ] Multiclass: een personage van level 14 met twee levels Artificer krijgt die keuze **niet** — het telt het level ín die class.
- [ ] Bij een **feat** staat die keuzelijst er niet: een feat krijg je in één keer.
- [ ] Bewerk een **class feature**: de rij *Soort Action* staat er (Action, Bonus Action, Reaction, Ability Check), net als bij een feat. Bij een class of species zelf staat hij niet.
- [ ] Geef een feature twee **Uses**-benefits met dezelfde naam en een ander level (Channel Divinity 2× op level 2, 3× op 6). Op level 6 krijgt de speler **één** rij bolletjes die naar 3 gaat — geen tweede rij — en wat hij verbruikt had blijft staan.
- [ ] Zet op een feature een benefit *Iets anders* met een level (bv. "je mag één spreuk vervangen" op 4). Bij het levelen naar 4 staat die regel onder **wat er verandert**, niet onder *dit krijg je*.
- [ ] Feat-editor → **+ Spell**: in het naamveld zoek je en vind je (typ "mis" → *Misty Step*). Dat werkt ook direct na het openen van het venster, als de bibliotheek nog laadt.
- [ ] Feat-editor → *+ Option* → **Spell or Cantrip**: naast de Casting ability staat een toverstaf-knopje met dezelfde acht voorwaarden als bij een benefit. Vink er twee aan, sla op en heropen.
- [ ] Feat-editor → **Benefit → Uses** met *Een ability modifier*: er staat **min 1** naast. Een personage met Intelligence 8 heeft er één, niet nul. Zet min op 0 voor de twee teksten die geen minimum noemen.
- [ ] Bewerk een feature als **Replicate Magic Item**: vink *Bij elk nieuw level onder de aandacht brengen* aan. Bij élke level-up noemt het venster die feature onder *wat er verandert*.
- [ ] Heldenboek → **Classes** → open een klassekaart: onder *Core Traits* staat een knop **Class table** die de tabel in een venster opent. De kaart zelf blijft kort, en bij een caster sluit *Spell list* er strak onder aan — geen lege strook ertussen. Barbarian toont *Rages · Rage Damage · Weapon Mastery* (lv1 2/+2/2, lv20 6/+4/4), Artificer *Plans Known · Magic Items*, Monk *Martial Arts · Focus Points · Unarmored Movement*.
- [ ] Bij een caster staan de **spell slots** erbij, met *Spell Slots per Spell Level* als kop boven de kolommen 1–9. Een niveau dat je nog niet hebt is leeg, geen 0.
- [ ] In dat venster schuift de tabel in zijn eigen bak, omhoog/omlaag én opzij. De **kopregel** blijft staan bij het scrollen, de **levelkolom** bij het schuiven, en de hoek allebei.
- [ ] Onder de tabel staat uit welk boek hij komt (Barbarian: *Player's Handbook (2024)*, Artificer: *Eberron: Forge of the Artificer*).
- [ ] Bewerk een **class feature**, vul een benefit in en sla op. Heropen hem: de benefit staat er nog. (Dit ging stil mis: de route gaf 200 en gooide `geeft` weg bij alles wat geen feat was.)
- [ ] Feat-editor → *+ Option* → **Feat** staat weer in de lijst: een Ability Score Improvement laat je kiezen tussen twee scores omhoog en een feat naar keuze.

### Akte schrijven
- [ ] **Regieblok Omgeving** (DM/TAB) — Invoegen → *Omgeving* (Alt+F) en kies *Stijgend water*: er komt `> [!omgeving] water` te staan; zet er `· Het kanaal loopt onder` achter en speel de akte: *Op tafel* in de lade toont die tekst met *DC 13 Strength Saving Throw*, het water komt van onder in beeld, en bovenin verschijnt het afhandelpaneel — ook zonder lopend gevecht; daar gaat schade van het blad van de spelers af
- [ ] Meesterkamer → Aktes → *Verhaal*: het ganzenveer-knopje opent een schrijfscherm over de volle hoogte
- [ ] Typ een regel → na een seconde staat er *bewaard*; sluit en heropen → de tekst staat er nog
- [ ] `##` op een regel → de sectie verschijnt links; klikken zet de cursor op die kop
- [ ] *Kaartje* → zoek een naam → er komt `[[Naam]]` op de cursorpositie; in het voorbeeld is dat een link (of, zonder kaartje, `[[haakjes]]` voor de DM)
- [ ] *Beeld* → mediabibliotheek → `![[fileId]]` in de tekst
- [ ] *Gevecht*, *Tabel*, *Buit* en *Kaart* tonen wat er in de campagne bestaat en zetten een `> [!blok] Naam` neer
- [ ] *Voorbeeld* toont de blokken als kader: Voorlezen op perkament, Notitie gedempt, Gevecht rood
- [ ] *Kopiëren* zet de markdown op het klembord; *Inlezen* vraagt eerst of de huidige tekst weg mag
- [ ] **Speler**: `/api/meta` bevat geen `tekst`, `script` of `monsters` van een akte (netwerktab), wel `num`, `title` en `short`
- [x] **Export** (DM) — download een snapshot (Instellingen → exporteren) en zoek in het bestand met een teksteditor naar een geheim dat deze party níét kent: dat hoort er niet in te staan. Een geheim dat wél onthuld is staat er wel
- [ ] Plak een heel hoofdstuk uit Obsidian: koppen tot `######` staan in het overzicht (en ingesprongen naar niveau), `|`-tabellen worden echte tabellen, `- `-lijsten worden lijsten
- [ ] Elke `![[bestand.png]]` wordt een slot met de naam en een knop *Bestand kiezen*; kiezen vervangt álle verwijzingen met diezelfde naam
- [ ] Een `![[…mp3]]` of `.wav` opent de geluidenbibliotheek in plaats van de afbeeldingen
- [ ] `DC12 Religion check` in de lopende tekst wordt een blauwe chip (aantekening, er wordt niets gerold)
- [ ] *Namen* telt alleen echte `[[verwijzingen]]` — een `![[plaatje.png]]` staat er niet meer bij
- [ ] In de **lade** tijdens het spelen: een naam die de party nog niet kent krijgt een oogje en een half oogje áchter de naam; klikken onthult echt (kijk op het spelerstabblad). In het schrijfscherm zelf staan die knoppen niet meer
- [ ] Een naam die de party al kent heeft geen knoppen — anders staan er tientallen vinkjes door de tekst
- [ ] Een beeld in de speelstand heeft *Toon aan spelers*; na klikken staat het in het logboek en ziet de speler het
- [ ] `> [!tabel] <naam>` → *Rollen* zet de uitslag onder het blok; `> [!gevecht] <naam>` → *Start gevecht* start hem echt
- [ ] Een monsterlink uit 5e.tools of D&D Beyond wordt een chip met een schedelknop die het statblok opent (meervoud telt: "twig blights" vindt "Twig Blight"); een roll20-link krijgt geen knop
- [ ] Alle elf blokken: `[!voorlezen]`, `[!dm]`, `[!gevecht]`, `[!tabel]`, `[!buit]`, `[!kaart]`, `[!kamer]`, `[!rust]`, `[!muziek]`, `[!brief]`, `[!check]` — elk met de juiste knop (of geen, bij dm en check)
- [ ] `[!kamer] Pastorie van Velurut · W3: Ontvangsthal` → de party krijgt toegang tot die kaart én die ene kamer staat open (kijk als speler)
- [ ] `[!brief] <onderwerp>` met tekst eronder → de actieve party krijgt een verzegelde brief
- [ ] `[!muziek]` zonder Spotify-koppeling → nette melding onder het blok ("Koppel Spotify bij Instellingen → Muziek"), geen alert
- [ ] `[!voorlezen]` → *Op tafel*: het tafelscherm toont één vel perkament met de sectiekop erboven; de monitor-knop in de regie-balk zet hem terug op sfeer

### De lade (spelen met de tekst)
- [ ] Start een akte met tekst → knop *Verhaal* in de regie-balk opent een lade onderin (niet meer een paneel opzij)
- [ ] De sectiestrook loopt van hoofdstuk tot scène; een diepe kop (`######`) is kleiner en zonder rand
- [ ] De knoppen in de lade werken echt: onthullen, beeld tonen, gevecht starten, tabel rollen
- [ ] Zoeken in de lade toont de secties met een treffer plus een stukje tekst; klikken springt erheen
- [ ] De greep linksboven wisselt tussen half en hoog scherm
- [ ] Sluit de lade, open hem opnieuw → je staat op dezelfde sectie (ook na herladen)
- [ ] Ganzenveer in de lade → het schrijfscherm van díé akte
- [ ] Een akte met tekst maar zonder script-items: de balk zegt dat de knoppen in de tekst staan
- [ ] Achter **⋯** in het schrijfscherm: *Character sheets* opent de printbare bladen
- [ ] De invoegbalk is één menu *Invoegen* met drie groepen; sectie, kaartje en beeld staan er los naast
- [ ] Alt+S, Alt+L, Alt+T, Alt+K, Alt+G … voegen hetzelfde in als het menu-item ernaast
- [ ] Enter in een opsomming maakt het volgende streepje; bij een genummerde lijst telt hij door; een lege regel sluit de lijst
- [ ] Genummerde lijst, citaat (`> `), scènebreuk (`---`) en tabel renderen in de speelstand zoals ze horen
- [ ] Sleep een sectie in de zijbalk naar een andere plek → de hele scène verhuist (ook zijn subkopjes); de tekst is verder onveranderd
- [ ] Knop *Naast elkaar*: links de tekst, rechts het perkament dat meeloopt terwijl je typt
- [ ] Potlood op een regieblok (speelstand én lade) → kop aanpassen of *Kies uit de campagne*; opslaan verandert één regel in de tekst
- [ ] Potlood → *Blok verwijderen* haalt de kopregel én zijn `>`-inhoud weg
- [ ] Hetzelfde potlood in de lade bewaart meteen en tekent de lade opnieuw
- [ ] De kop van het schrijfscherm: secties tonen of verbergen, de titel, *Schrijven / Naast elkaar*, hulpknop, *⋯* en sluiten. *Namen en open eindjes* staat onder de secties, met een getal erachter
- [ ] *Exporteren* levert een `.md`-bestand met de naam van de akte
- [ ] Importeer een akte via de Meesterkamer → de verhaaltekst van die akte is meteen gevuld (en bij *aanvullen* blijft bestaande tekst staan)
- [ ] Aktes-tab: elke akte-rij heeft ▷ spelen, ✒ schrijven, ✎ bewerken, 👁 zichtbaarheid
- [ ] Het Verhaal-blok toont één regel feiten (secties, regieblokken, woorden, namen zonder kaartje, beelden zonder bestand) — niet de hele tekst
- [ ] Er is nog maar één ingang naar de tekst: de ganzenveer (het oude tekstvak en de losse bestandskiezer zijn weg)
- [ ] Het schrijfscherm heeft géén onthulknoppen meer (wel potloden op de blokken); de lade heeft ze wél
- [ ] Een akte mét tekst toont de oude stappenlijst dichtgeklapt: "N stappen uit de oude import — tonen"
- [ ] De lade heeft drie standen (dicht / half / heel scherm) met de greep linksboven
- [ ] Zodra de lade openstaat verdwijnt de stappenstrook uit de balk en krimpt die tot één regel
- [ ] Onthul een naam in de lade → er verschijnt een ongedaan-maken-knop; klikken zet het kaartje weer op verborgen
- [ ] Een getoond beeld en een onthulde kamer houden een knop om het terug te draaien
- [ ] Een kaartje met geheimen die de party nog niet kent draagt een slotje in de tekst; klikken toont de regels met een knop *Onthullen* / *Weer sluiten* per regel
- [ ] Een `[[naam]]` zonder kaartje krijgt een groene **+**: kies personage/locatie/organisatie/voorwerp/document en het kaartje bestaat (verborgen, leeg — later in te vullen)
- [ ] De kaartjes-kiezer tijdens het schrijven heeft *Nieuw kaartje met de getypte naam*: hij zet de naam in de tekst én maakt het kaartje
- [ ] Akte-rij: de veer is de tékst, het tandwiel zijn de akte-instellingen
- [ ] Een kaartje dat via de plus is gemaakt draagt in het archief een gestippelde rand met *onaf*, en de tab heeft een chip **Onaf (N)** die erop filtert
- [ ] Bewaar dat kaartje in de editor → de rand en de chip verdwijnen
- [ ] Akte-samenvatting: de knop **N na te kijken** opent een lijst met namen zonder kaartje, lege kaartjes en beelden zonder bestand
- [ ] In die lijst: *Invullen* opent de editor, het vinkje haalt het kaartje uit de lijst zonder te openen, de keuzelijst maakt een kaartje voor een losse naam
- [ ] Open een akte met openstaand werk in de regie-balk → in de kop staat **N na te kijken**; klikken opent diezelfde lijst, en de drie aantallen daarin tellen op tot N
- [ ] Een dungeonkamer met een DM-aantekening die `[[Naam]]` noemt: de naam is opgemaakt (geen blokhaken meer), en bestaat het kaartje niet, dan staat er een groene **+** die er een leeg kaartje van maakt
- [x] **Kaartengalerij** (ALL) — hoofdkaarten en dungeons als kaartjes, plus-knop voor de DM *(nagelopen 24 nov 2026: de groepen Hoofdkaarten (Grisburgh) en Dungeons (Dreghaven Battlemap); op het dungeonkaartje staan het oogje — "Uitgespeeld: de hele plattegrond ligt open" — en het potlood)*
- [ ] **Wereldkaart** (ALL) — zoomen met wiel en knoppen, pannen, pins openen de locatie; een speler stelt een pin voor en de DM keurt goed
- [ ] **Knoppenbalk over de kaart** (ALL) — open een hoofdkaart: de zoombalk zweeft óver het beeld en de kaart past in één keer helemaal in het venster (geen afgebroken onderkant). *Passend maken* doet hetzelfde na in- of uitzoomen
- [ ] **Pins dragen het type** (ALL) — een stad heeft een ander icoon dan een woud, een berg of een herberg; een locatie zonder type krijgt een speld, en een vaag kaartje een `?`
- [ ] **Locatiekiezer is perkament én zichtbaar** (DM) — dubbelklik op een kaart die je fullscreen geopend hebt: het kiezertje verschijnt (niet onzichtbaar achter de kaart) en staat in dezelfde perkamenttint als de rest
- [ ] **Van pin naar kaartje en terug** (ALL) — klik een pin: het locatievenster opent óver de kaart; sluiten brengt je terug op dezelfde plek op de kaart, niet in de kaartenlijst
- [ ] **Dubbelklik zoomt, de speldknop plaatst** (DM) — dubbelklikken op de wereldkaart zoomt in op dat punt (en na de laatste stap weer passend), precies zoals in de kaartkiezer van een locatiekaartje. Een locatie neerzetten gaat via het speld-icoon in de balk: kruisdraad, klik, kiezer
- [ ] **Heen en weer tussen kaartje en kaart** (DM) — zet in de editor van een locatie een speld (tabblad *Kaart*): hij staat meteen op de wereldkaart. Sleep hem daar; open de editor opnieuw en de speld staat op de nieuwe plek. *Van de kaart halen* en het kruisje op de speld halen hem er allebei af, aan beide kanten
- [ ] **De kiezer opent bij je speld** (DM) — een locatie die al op de stadskaart staat: het doek opent gecentreerd op de speld, niet in de linkerbovenhoek
- [ ] **Eén kaartweergave** (DM) — plaats of verwijder een speld terwijl de kaart fullscreen openstaat: de kaart werkt daarna nog (zoomen, passend maken, spelden hertekenen). Eerder stond er na zo'n wijziging een tweede, onzichtbare kaart in de DOM die alle knoppen opslokte
- [ ] **Dezelfde plek op twee kaarten** (DM) — pin een locatie op de stadskaart én op de continentkaart: het Kaart-tabblad van dat kaartje toont de **kleinste** kaart (Stad vóór Continent) en zet de andere eronder als knop
- [ ] **Kaart verwijderen** (DM) — *Kaart bewerken* heeft een verwijderknop met een bevestiging die zegt wat er meegaat; daarna is het kaartje uit de galerij en zijn de spelden weg, maar de locatiekaartjes niet
- [ ] **Kaart toevoegen/bewerken** (DM) — nieuwe kaart met naam en afbeelding, hernoemen, verwijderen; zonder kaarten verschijnt de lege staat met een knop
- [ ] **Dungeon** (ALL) — kamers openklikken, fog-of-war per kamer onthullen, teller onderaan klopt
- [ ] **Een gebouw in één keer uploaden** (DM) — *Nieuwe dungeonkaart*: naam, omslagafbeelding en drie plattegronden (−1, 0, 1). In de galerij staat één kaartje met knopjes −1 · BG · 1; elk knopje opent die verdieping, en het oogje zet ze alle drie tegelijk zichtbaar
- [ ] **Verdiepingen** (DM) — knopjes BG · 1 · −1; een trap brengt je naar de andere verdieping mét doelkamer, de tegenhanger wordt vanzelf aangelegd, en telt niet mee in de teller
- [ ] **Vondsten vanuit de kamer** (DM) — sectie *Vondsten* in de kamerzijbalk: aanmaken of koppelen; het muntje opent het lootvenster; loskoppelen gooit niets weg
- [ ] **Dungeon op het tafelscherm** (TAB) — de DM toont een dungeonkaart; de tablet toont alleen de onthulde kamers
- [ ] **Logboek per akte** (ALL) — verslagen gegroepeerd per akte, met de banner-afbeelding van die akte
- [ ] **Zoeken in het logboek** (ALL) — `Ursun` vindt net zo veel als `Ursûn`; twee woorden achter elkaar (`rogarr eendragt`) vindt de verslagen waar ze allebei in staan; de naam van een akte (`Lichtmis`) vindt alle verslagen van die akte
- [ ] **Zoeken blijft staan** (DM) — zoek iets, zet een verslag zichtbaar: je zoekresultaat blijft staan in plaats van terug te springen naar de hele lijst
- [ ] **Geen bergplaats in de tijdlijn** (ALL) — nergens een leeg kaartje "Scène-afbeeldingen" of "Geïmporteerde scène-afbeeldingen"; die beelden staan wél in de strip bovenaan de akte
- [ ] **Speler** — `/api/archief` levert een lege `logEntries` (netwerktab); alleen de DM krijgt daar iets in
- [ ] **Beelden blijven licht** (ALL) — open het Logboek met de netwerktab open: elk beeld komt van `/api/thumb/…`, geen enkele van `/api/files/…`; de banner haalt `?w=1200`
- [ ] **Dichtgeklapte akte** (ALL) — een akte die dicht staat is een lage balk waarop naam en dag leesbaar zijn, óók op een lichte banner; de akte die openstaat houdt zijn hoge banner. Het chevron rechts wijst opzij als hij dicht is en omlaag als hij open staat
- [ ] **Chips in het sessievenster** (ALL) — Personages/Locaties/Organisaties/Voorwerpen/Documenten hebben een icoon, geen emoji; het tekentje vóór een naam zegt met een tooltip of hij nieuw is of al eerder voorkwam
- [ ] **Sessieverslag schrijven** (DM) — nieuwe entry, markdown, afbeeldingen uploaden, opslaan en teruglezen
- [x] **Missie aanmaken** (DM) — titel, beschrijving, koppeling aan een factie of locatie, en zichtbaar maken *(nagelopen 25 nov 2026 met een proefmissie: aanmaken met titel, beschrijving en status, de status heen en weer zetten (open → voltooid → mislukt → open) en daarna verwijderen. De dertien echte missies van Grisburgh staan voor de Testgroep allemaal op *verborgen* — die party heeft er nog geen een gekregen.)*
- [ ] **Pin voorstellen en goedkeuren** (SP/DM) — speler stelt voor, DM keurt goed of af, beide zien de uitkomst
- [ ] **Kaart of dungeon aanmaken** (DM) — de +-knop boven een groep opent *Nieuwe kaart* respectievelijk *Nieuwe dungeonkaart* (niet de eerste bestaande kaart). Vul naam én beschrijving in, kies een afbeelding uit de bibliotheek: het kaartje staat er meteen, mét beeld en beschrijving, zonder de pagina te herladen
- [ ] **Een verborgen locatie op de kaart** (DM) — een speld van een locatie die de party nog niet kent is gewoon leesbaar, met een gestippelde rand; hij is niet half doorzichtig en verschijnt niet pas bij hover
- [ ] **Drankje met bevestiging** (SP) — klikken op de genezingsknop vraagt eerst of je het zeker weet, met wat het kost ("nog 2 van de 3" of "dit exemplaar is daarna op"); annuleren laat alles zoals het was
- [ ] **Dungeon aanmaken** (DM) — nieuwe dungeonkaart met afbeelding, kamers tekenen, namen geven
- [ ] **Kamer verslepen en bijstellen** (DM) — met het selecteergereedschap sleep je een kamer naar een andere plek; de geselecteerde kamer heeft handvatten op zijn punten om hem bij te stellen. Loslaten bewaart. Bij overlappende kamers pak je de bovenste — die je aanwijst
- [ ] **Ronde kamer** (DM) — met het cirkelgereedschap sleep je een ovaal; hij verschijnt als ronde vorm op de kaart, is aan te klikken (ook net buiten het vierkant eromheen niet), en de zijbalk zegt *Rond*
- [ ] **Een speler leest geen kamernamen vooruit** (SP) — open een dungeon met onthulde én onbekende kamers en kijk in de netwerktab bij `/api/dungeons`: alleen de onthulde kamers hebben een naam, de rest heeft een lege naam en geen symbolen (de vorm is er wel — daar tekent de mist op)
- [ ] **Gevecht aan een kamer** (DM) — sectie *Tegenstand*: maak er een aan of koppel een bestaand gevecht; op de kaart verschijnt de schedel gestippeld, en het zwaardje start het gevecht. Loskoppelen laat het gevecht in de bibliotheek staan
- [ ] **Muntje is de knop** (DM) — klik op het gestippelde muntje van een kamer met een vondst: het lootvenster opent met die vondst erin
- [ ] **Wegklikken sluit de bewerkstand** (DM) — klik naast een kamer: selectie en handvatten weg, zijbalk leeg
- [ ] **Kamerzijbalk** (DM) — beschrijving, monsters, vondsten en trap per kamer
- [ ] **Dungeonvensters openen** (DM) — *+ Nieuw* opent het venster *Nieuwe dungeon map* (en niet onzichtbaar achter de kaart). De prullenbak ernaast verwijdert de dungeon; de ronde kruisknop rechtsboven sluit alleen het venster
- [ ] **Dubbelklik zoomt in de dungeon** (DM) — met het selecteergereedschap zoomt dubbelklikken in op dat punt; met de polygoon sluit een dubbelklik nog steeds de vorm die je tekent
- [ ] **Conditie-iconen zijn geen emoji** (ALL) — schedel, munt, slot en vinkje staan als lijnicoon op de kaart, elk in hun eigen kleur
- [ ] **Het muntje volgt de vondst** (DM) — koppel een vondst aan een kamer: het muntje verschijnt gestippeld op de kaart zonder dat je een conditie toevoegt. De speler ziet het niet, tenzij de DM zelf een zichtbare Buit-conditie zet
- [ ] **Zichtbaarheid op het dungeonkaartje** (DM) — het oogje op een dungeon in de galerij loopt drie standen af voor de **actieve** party: verborgen, zichtbaar (fog-of-war) en uitgespeeld. Wissel van party: de stand verspringt mee, en de andere party houdt de zijne
- [ ] **Soort en uitsnede van een hoofdkaart** (DM) — *Kaart bewerken*: kies een soort (Stad, Continent…); die staat als badge op het kaartje. Sleep het kruisje en het kaartje toont die uitsnede
- [ ] **Sluiten vanuit de balk** (ALL) — zowel bij een hoofdkaart als bij een dungeon staat het kruisje in de balk, in perkamentstijl; er zweeft geen zwarte knop meer over het beeld
- [ ] **Dungeon vrijgeven aan een party** (DM) — toegang per groep; een speler zonder toegang ziet de kaart niet
- [x] **Missiegever kiezen** (DM) — zoekveld *Gegeven door* in de missie-editor kent personages én organisaties; leeg laten mag *(nagelopen 25 nov 2026: een personage én een organisatie (Cassalanter Compagnie) kunnen allebei de gever zijn, en leeg laten mag. Alleen het id wordt bewaard; de naam zoekt de client erbij — één bron, zoals het hoort.)*
- [ ] **Nieuwe dungeon tekenen** (DM) — kies *Tekenen* en *Aanmaken*: de dungeon gaat meteen open
- [ ] **Niet waar het botst** (ALL) — op de wereldkaart en de dungeonkaart blijft slepen pannen, en in een tekstveld doen de pijltjes gewoon wat ze horen te doen

## Blok 4 — Spelerstabblad

`public/js/app.js` (subtabs Party · Personage · Facties · Boedel · Progressie · Spreukenboek · Berichten)

- [x] **Level en class zet de DM** (SP/DM) — als speler staan level, class en een gekozen subclass als tekst op je Personage-tab, zonder multiclassknop; is je subclass nog leeg, dan kies je hem één keer (met bevestiging) en daarna staat hij vast. De DM ziet op hetzelfde blad gewoon de keuzelijsten. Langs de UI om geeft de route 403 *(nagelopen 25 nov 2026 als speler: "Wizard 12 · Evoker · Human" staat als tekst in de kop, er is geen enkele keuzelijst voor klasse of level en geen multiclassknop. Langs de UI om (`PATCH /player-profile/:id` met Barbarian 20) gaf **403 "Level en class zet je DM."** en het profiel bleef Wizard 12.)*
- [x] **Party** (SP) — medespelers met portret en HP-balk, ontdekkingsteller per categorie, en wie er meedoet (de DM zet dat onder *Waarvan actief*) *(nagelopen 25 nov 2026 als speler: 28 portretten met HP-ring en een ontdekkingsteller die 150/158 staat.)*
- [x] **De kop: portret · naam · level** (SP) — de drie staan gecentreerd op één rij, de twee penningen even groot. De rechter toont je level; staat er een level-up klaar, dan gloeit hij goud, staat er "Level 12 → 13" onder en opent klikken het level-up-venster. Hij staat boven élk subtabblad, dus ook als je in je Boedel of je Berichten zit *(nagelopen 24 nov 2026: één rij, allebei 140 px)*
- [ ] **Level-penning op XP** (SP) — speelt de campagne op XP en staat er geen level-up klaar, dan loopt de ring om de penning mee met hoe ver je bent en staat eronder "nog N XP". Op milestone is de ring leeg (er valt niets te vullen) en staat er "je huidige level". Ligt je XP onder de drempel van je eigen level, dan zegt de regel op het Personage-tabblad waar hij wél zou moeten staan
- ~~**De kop op een telefoon** (SP)~~ vervangen door *Het spelersblad: spelen en Beheer* (29 dec 2026).
- ~~**De orde van het Personage-tabblad** (SP)~~ vervangen door *Het spelersblad: spelen en Beheer* (29 dec 2026).
- [x] **Personage** (SP) — stats en modifiers, saves, skills met proficiency, AC, snelheid, conditions met iconen, inspiration, buffs en vloek *(nagelopen 25 nov 2026 als speler: de zes abilities met hun modifier én hun save op dezelfde regel, skills met bolletjes, een strook *Gevechtswaarden* (AC, Initiative, Speed), de HP-hero en de Hit Dice als bolletjes (d6). Zestien hulpboekjes op dat ene tabblad.)*
- [x] **HP en Hit Dice** (SP/DM) — DM past HP aan → speler ziet het meteen; Hit Dice afgeleid uit klasse en level (ook multiklasse), getoond als bolletjes *(nagelopen 25 nov 2026: de Hit Dice staan als bolletjes in `.player-hd-row` ("Hit Dice d6"), afgeleid uit het **klasse**level (8) en niet uit het personagelevel (12) — dat is de regel. Dat de DM de HP aanpast en de speler het meteen ziet, is gisteren al met twee sessies tegelijk gemeten bij de omgevingseffecten.)*
- [ ] **Medestanders** (SP) — een gekoppeld dier of NPC verschijnt bij de party met een melding, en verdwijnt bij ontkoppelen
- [x] **Gevangenen** (ALL) — open als DM een verborgen NPC en klik *Gevangen*, vul in waar de party hem vasthoudt: het kaartje krijgt tralies over het portret en een badge *Gevangen*, en staat voor deze party op **vaag** (niet zichtbaar). De speler ziet hem meteen, zonder herladen, onder *Gevangenen* in het partytabblad: naam, maar geen volk of class, en de plek eronder. Neem een medestander gevangen: eerst een vraag, daarna staat hij niet meer bij de medestanders. Wissel naar een andere party: daar staat hij er niet. *Gevangen* nogmaals: vrijgelaten, de rij is weg *(gedekt: `gevangenen` (8) → expliciete stand in plaats van een wisselknop, per party, een verborgen kaartje wordt vaag en niet zichtbaar, en een medestander gaat van de party af)*
- [x] **Huurlingen** (ALL) — open als DM een NPC, klik *Huurling*: het loon staat voorgevuld op 2 gouden munten; tik 2,50 in, kies wie betaalt en neem hem in dienst. Hij staat bij de speler onder *Huurlingen* met "2 fl · 5 kn per dag". Geef de betaler te weinig geld en doe twee lange rusten: in het rustoverzicht staat dat hij niets kreeg, de tweede keer dat hij wil vertrekken; de DM krijgt een melding, de knop *Huurling* krijgt een rode rand, de speler ziet "wil vertrekken" — en hij staat er nog. *Achterstand betalen* met te weinig geld weigert; met genoeg haalt het alles in één keer af. *Laat hem gaan* vraagt eerst, daarna is hij geen medestander meer *(gedekt: `huurlingen` (10) → voorgesteld dagloon, loon bij een lange rust, achterstand die nooit onder nul gaat, "wil weg" maar blijft tot de DM beslist)*
- [ ] **Het mooiste moment van de avond** (ALL) — DM: regie-balk → *Stemmen* → *Open de stemronde*. Elke aanwezige speler krijgt meteen een venster met de anderen (niet zichzelf); kies iemand, schrijf een reden, *Stem*. De teller bij de DM loopt mee, maar nergens staat wie op wie stemde. Wegklikken met het kruisje laat de kaart bovenaan het partytabblad staan. Sluit bij een gelijke stand: de DM kiest uit de gelijken. Na sluiten toont het tafelscherm de winnaar in een gouden ring met de redenen eronder (zonder namen), de winnaar krijgt Heroic Inspiration en de anderen een melding. *Afbreken* sluit zonder winnaar Een speler uit een ándere party (incognito ingelogd) krijgt van dit alles niets te zien: geen venster, geen melding.
- [x] **Boedel** (SP) — voorwerp-kaartjes en losse regels, stapelbare items met aantal, notitie per regel, bladeren met de pijltjes *(nagelopen 25 nov 2026 als speler: acht kaartjes in het raster met hun rariteit en ×2 bij een stapel; klikken klapt de tegel open met bladen (gegevens, beeld, beschrijving) en het vergrootknopje — *Gebruiken, geven, aantal bijstellen* — opent het venster met de worpknop, ± voor het aantal, *Geven aan…* en *Bekijk kaartje*.)*
- [x] **Beurs** (SP) — eigen munten of de gedeelde partybeurs (dan telt eigen geld niet mee); bedragen kloppen na kopen, verkopen en loot *(nagelopen 24 nov 2026: de gedeelde beurs betaalde (8 → 6 kn) terwijl de eigen beurs van de speler op 5 fl bleef staan — eigen geld telt inderdaad niet mee)*
- [ ] **Geven aan…** (SP) — knop onder een voorwerp, medespeler kiezen met portret; de hele stapel verhuist en telt op bij de ontvanger. Niet aan jezelf, niet buiten je party, geld gaat niet mee
- [ ] **Progressie** (SP) — tijdlijn en kaartweergave, features per level met subklasse-tag, vergrendelde levels, keuzevelden die bewaard blijven
- [ ] **Spreukenboek** (SP) — eigen lijst, slots per niveau, voorbereid-stempel, glossary-tooltips, spreuken toevoegen vanuit de bibliotheek
- [ ] **Berichten** (SP) — ongelezen-badge, brieven van de DM, cinematische reveal: verzegelde envelop → klik op het lakzegel → de brief vouwt open
- [x] **Notities** (SP) — blijven per speler bewaard en zijn voor niemand anders zichtbaar
- [x] **Subtabs onthouden** (SP) — wissel van subtab, ga naar een andere sectie en terug — je staat weer op dezelfde subtab *(nagelopen 24 nov 2026: Boedel → Personages → terug = Boedel)*
- [ ] **Conditie-uitleg** (SP) — tik op een conditie-icoon voor de uitleg
- [ ] **Inspiration** (SP/DM) — de DM geeft inspiration, de speler ziet het meteen en kan het inzetten
- [ ] **Vloek en buffs** (SP/DM) — toekennen en weghalen; de speler ziet het verschil in zijn stats
- [x] **Een drankje drinken** (SP) — een voorwerp met een genezingsformule heeft in de boedel een groene knop: klikken rolt, telt de HP op (nooit boven het maximum) en meldt "+7 HP · <voorwerp>". Met charges gaat er één af en op is op; met *Verdwijnt bij gebruik* verdwijnt er één van de stapel *(nagelopen 25 nov 2026 als speler, helemaal door de app heen: Potion of Healing in de boedel → vergroten → de groene knop **2d4+2** → de HP ging van 24 naar 32 met de melding "+8 HP → 32/50 — Potion of Healing", en er ging één van de stapel af.)*
- [x] **Andermans flesje** (SP) — een voorwerp dat je niet bezit levert "Dit voorwerp heb je niet" *(nagelopen 25 nov 2026: een drankje gebruiken dat je niet (meer) bezit geeft 403 "Dit voorwerp heb je niet." Een voorwerp dat helemaal niets doet geeft eerst 400 "Dit voorwerp doet niets bij gebruik" — die volgorde is logisch: eerst of het iets kán, dan of het van jou is.)*
- [x] **Damage-pill gooien** (SP) — klik op de schade van een wapen of spreuk en controleer de worp in het dobbelpaneel *(nagelopen 25 nov 2026: de Gewone IJzeren Dolk toont **1d4 piercing** als knop in zijn venster en klikken opent het dobbelpaneel met die formule.)*
- [ ] **Voorwerp gebruiken** (SP) — charges verbruiken en na een rust weer terugkrijgen
- [ ] **Loot claimen** (SP) — tijdens een verdeling claimen, en zien wat je krijgt na het afrollen
- [ ] **Brief openen** (SP) — verzegelde brief in Berichten, zegel aanklikken, tekst lezen en teruggaan
- [x] **Level omhoog** (SP/DM) — de DM verhoogt het level; nieuwe features verschijnen in Progressie en de sheet klopt *(nagelopen 24 nov 2026 in de Testgroep: level 12 → 13, HP 50 → 55 bij "Gemiddelde +5 HP", daarna teruggedraaid door de DM. De knop *Level omhoog* verschijnt pas als je openstaande keuzes gemaakt zijn.)*
- [ ] **Rage: alleen voor een Barbarian** (SP) — log in als een Barbarian en als een Wizard; alleen de Barbarian heeft bovenaan Personage een Rage-blok, de Wizard ziet er niets van (ook geen lege regel)
- [ ] **Rage aan en uit** (SP) — druk op *Rage*: je telefoon flitst rood met klauwsporen, er komt een rode rand om je scherm, één teken dooft, en onder de knop staat wat er nu geldt; *Beëindigen* haalt rand en lijst weg zonder de use terug te geven
- [ ] **Rage in een gevecht** (SP/DM) — zet een Concentration op je token en ga in Rage; de token draagt *Raging*, de Concentration is weg (met een melding), en de gevechtslog zegt het; stop het gevecht en de Rage is uit
- [ ] **Rage en rust** (DM) — verbruik alle uses: de knop gaat grijs; een korte rust geeft er één terug, een lange rust alles en dooft een lopende Rage
- [ ] **Relentless Rage** (SP) — een Barbarian van level 11 in Rage op 0 HP: het blok toont *DC 10 Constitution Saving Throw*; *Gelukt* zet je op 2× je level aan HP en de volgende keer staat er DC 15; *Mislukt* dooft de Rage
- [ ] **Persistent Rage** (SP) — level 15, in een gevecht, met een verbruikte use: de knop *Persistent Rage* geeft alles terug en is daarna weg tot de volgende lange rust
- [x] **Klassekracht: alleen wat je klasse heeft** (SP) — log in als een Wizard, een Fighter en een Rogue; elk ziet bovenaan Personage zijn eigen blok (Arcane Recovery, Second Wind/Action Surge, Sneak Attack), en een klasse zonder kracht op dit level (een Artificer onder 7) ziet niets *(nagelopen 24 nov 2026 voor de Wizard: Arcane Recovery staat er, het Rage-blok is leeg)*
- [x] **Genezen** (SP) — Fighter: *Second Wind* rolt 1d10 + level en je HP gaat omhoog (afgetopt op je maximum); Paladin: *Lay on Hands* op een partylid met een gekozen bedrag haalt dat van de voorraad af en weigert meer dan er is *(gedekt: `klassekracht` → Second Wind geneest jezelf en een korte rust geeft er één terug; Lay on Hands kiest uit de voorraad; genezen op volle HP vraagt eerst)*
- [ ] **Genezen op volle HP** (SP) — zet een Fighter op volle HP en druk *Second Wind*: er komt een vraag "Je hebt al volle HP … toch gebruiken?"; *Annuleren* laat de teller staan, *OK* verbruikt er één. Zelfde met *Lay on Hands* op een partylid met volle HP: de vraag noemt zijn naam
- [ ] **Bardic Inspiration** (SP) — de Bard inspireert iemand: bij díé speler staat bovenaan een paars kaartje met de die; *Gebruiken* rolt hem, het kaartje verdwijnt, en een tweede inspiratie op dezelfde persoon wordt geweigerd zolang hij er een heeft
- [x] **Slots terug** (SP) — Wizard: *Arcane Recovery*, kies met de plus- en minknoppen niet meer dan het budget en zie de slots terugkomen; een tweede keer kan pas na een lange rust. Warlock: *Magical Cunning* haalt de helft van je Pact Magic-slots terug *(gedekt: `klassekracht` → Arcane Recovery: zelf kiezen, binnen het budget, één keer per lange rust)*
- [ ] **Toestanden** (SP/DM) — Druid *Wild Shape* vraagt een Beast en geeft Temporary HP; Ranger *Hunter's Mark* in een gevecht zet het merk op de token van de vijand; Sorcerer *Innate Sorcery* eindigt vanzelf met het gevecht, Wild Shape niet
- [ ] **Rust** (DM) — een korte rust: Monk heeft weer al zijn Focus, Cleric één Channel Divinity terug; een lange rust zet alles terug en beëindigt lopende toestanden
- [ ] **Bardic Inspiration als badge** (SP) — de Bard inspireert een medespeler: op diens portret in de partybalk verschijnt een muzieknoot; tik erop en kies *Gebruiken* — de die rolt, er komt een melding met de uitkomst en de badge is weg
- [ ] **Veldboek: openen** (SP) — Druid vanaf level 2, Personage: je gedaantes staan als ronde gezichten in het blok; tik er een aan en het Veldboek slaat open op die bladzijde. Vooraan liggen de gedaantes die je kent, daarna de rest per gebied; pijlen, vegen en de tabjes (een per gebied) bladeren. Wat je niet kent is een vale schets
- [ ] **Veldboek: spoor** (SP) — onder de plaat loopt het spoor van het dier over de hele strook; de eerste en de laatste afdruk zijn heel, ook op een telefoon en bij een zwerm
- [ ] **Veldboek: afbeelding en getallen** (DM/SP) — de plaat is die van het bestiarium; hang je in het Heldenboek (Familiars) een andere bij dat beest, dan wint die, met zijn focuspunt. Een beest zonder afbeelding toont zijn pootafdruk. Rechts: groen is van het dier (AC, Speed, STR, DEX, CON), blauw is van jezelf (HP met de Temporary HP erachter, INT, WIS, CHA). Een Druid van Circle of the Moon met 13 + WIS boven de AC van het dier ziet zijn AC in het blauw
- [ ] **Veldboek: beheer** (SP) — *Beheer*: het plusje zet een dier in je boek, het vinkje haalt het eruit; sla je de bladzijde daarna op, dan loopt de inkt erin. Zit je vol, dan vraagt het boek wie er plaatsmaakt. Kies *Arctic* en alleen wat daar leeft blijft over
- [ ] **Veldboek: maximum** (SP) — in *Beheer*: zet *Gedaantes* een hoger en er past er een bij, met "regel: 8" erachter; zet *Tot CR* een trede hoger en er komen dieren bij. Ga je een level omhoog, dan stijgt jouw getal mee. Terug op de regel verdwijnt de aantekening
- [ ] **Veldboek: boekenlegger** (SP) — tik op het groene lint: het glijdt over de bladzijde en hangt er onderaan uit; na sluiten en openen ligt dat dier vooraan. Nog een keer tikken en het is weg
- [ ] **Veldboek: veranderen** (SP/TAB) — kies zo nodig een andere omgeving en tik *Verander*: wat bij die omgeving hoort wervelt naar je portret, dan een klap en het dier barst eruit, met modder op het scherm. Het kost één Wild Shape en je krijgt Temporary HP (Circle of the Moon: drie keer je level). Op het tafelscherm hetzelfde, met je naam erbij. In het boek staat nu *Weer jezelf*
- [ ] **Weer jezelf** (SP) — *Terug* in de strook "Je bent een Wolf" bovenaan je blad: het dier loopt uit in jouw portret en de strook verdwijnt (die knop deed tot 25 dec 2026 niets)
- [ ] **Boeken: hoekjes en tabjes** (SP) — sla in het spreukenboek en in het Veldboek langzaam een paar bladzijden om: het hoekje met de pijl krult mee met het blad (in het Veldboek met het mos erop; het mos op de kaft blijft liggen), en onder het blad ligt al het hoekje van de volgende. Het teken op elk tabje staat midden in het zichtbare deel, ook op een telefoon; op een telefoon op zijn kant passen alle tabjes in beeld
- [ ] **Veldboek op een telefoon** (SP) — lees je door in een lang statblok, dan maakt de plaat plaats voor de tekst; terug naar boven en hij staat er weer. Met "minder beweging" aan verschijnt alles meteen
- [ ] **Het Pact: openen** (SP) — open als Warlock *Personage* en tik *Het Pact*: een rol valt open, bovenaan kijkt je patron je aan (op een laptop volgt hij je muis). Een andere subclass geeft een andere patron.
- [ ] **Het Pact: tekenen** (SP) — kies in *Beheer* met het plusje een invocation en sluit het beheer: de tekst schrijft zichzelf en het zegel valt erop. Haal er een weg met het vinkje en sluit weer: dat artikel verbrandt.
- [ ] **Het Pact: te veel** (SP) — teken er meer dan je kent: dat lukt niet, met een melding. Zet *Invocations* een hoger en het lukt wel, met de regel erbij.
- [ ] **Het Pact: prerequisites** (SP) — teken *Thirsting Blade* zonder *Pact of the Blade*: het mag, en onder de naam staat "vraagt Pact of the Blade".
- [ ] **Het Pact: Eldritch Blast** (SP) — zet *Agonizing Blast* in je pact met Eldritch Blast als cantrip: de knop *Eldritch Blast* toont nu je Charisma bij de schade. Vul je een andere cantrip in, dan niet.
- [ ] **Het Pact: eigen invocation** (DM/SP) — voeg er in het Heldenboek een toe bij de Warlock (*Verwijzing naar elders*, feature Eldritch Invocations): hij staat bij de speler in *Beheer*, met "van deze campagne".
- [ ] **De kleine lettertjes: openen** (SP) — tik als Warlock op je blad op *De kleine lettertjes* of op een gunst (Magical Cunning, Contact Patron…): bovenaan kijkt je patron mee en zegt hij iets, en je kiest wat je vraagt. Staan je spell slots nog vol, dan zegt het papier dat meteen en valt er niets te tekenen.
- [ ] **De kleine lettertjes: invullen** (SP) — tik *Rol het contract uit*: de rol valt open tot waar je iets moet doen. Vink aan (één vakje laat een keer los), pak het addertje, streep een zin door, houd je duim stil, zet een paraaf. Het verkeerde antwoord springt weg en is na een paar keer uitverkocht. Links bovenin telt het aantal el af, soms weer even omhoog.
- [ ] **De kleine lettertjes: tekenen** (SP) — zet je handtekening en tik *Bezegel*: het zegel valt, het papier schiet terug, de stenen rollen en je ziet wat je kreeg. Pas dan gaat er een use af. Sluit je het papier eerder, dan is er niets gebeurd.
- [ ] **De kleine lettertjes: Teken voor me** (SP) — in ongeveer drie seconden is alles ingevuld, met je eigen handtekening als je die al eens zette. Die staat dan ook onder *Het Pact*, en *Zoals altijd* zet hem opnieuw.
- [ ] **De kleine lettertjes: op tafel** — met een tafelscherm erbij raast het papier voorbij tot je handtekening, dan valt het zegel en staan de uitkomst en je onderpand eronder.
- [ ] **Hurl Through Hell terug** (SP) — Fiend, level 14: na gebruik krijg je hem met *Hurl Through Hell terug* voor een spell slot weer terug.
- [ ] **Veldboek: meelopen** (SP) — kies als Druid een dier en tik *Verander*: het dier doet zijn pas voor, daarna tik je links en rechts als de ring dichtvalt. Je voetafdrukken worden zijn poten, en na tien stappen verander je. Bij een kikker of uil maakt links of rechts niet uit.
- [ ] **Veldboek: overslaan of stoppen** (SP) — *Meteen veranderen* slaat het lopen over; *Toch niet* (of Escape) brengt je terug in het boek, en je hebt nog evenveel Wild Shape.
- [ ] **Het liedboek: spelen** (SP, TV) — open als Bard *Personage*, tik *Het liedboek* en kies een partylid: het lied van zijn class ligt op de lessenaar (*De wapenmars van …*, *De sluipgang van …*) en de eerste plek licht op, met een stippellijn om de tweede. Tik dezelfde snaar op een andere plek: je hoort een andere noot en het lied gaat niet verder. Speel het uit: de noten vliegen naar zijn portret, hij krijgt zijn die en jij hebt een use minder. Op het tafelscherm klinkt hetzelfde lied.
- [ ] **Het liedboek: de toegift** (SP) — tik een lied zelf uit: na de laatste noot klinkt het nog een keer achter elkaar, in de maat, en daarna vliegen de noten naar het portret. Tik tijdens de toegift op het instrument: hij stopt en de die komt meteen. Na *Speel het voor me* is er geen toegift.
- [ ] **Het liedboek: halverwege stoppen** (SP) — speel drie noten en sluit het liedboek: er is geen use af en niemand kreeg iets.
- [ ] **Het liedboek: speel het voor me** (SP) — tik de knop: het lied speelt in een paar tellen vanzelf en geeft daarna de die. Tik *Stop* en er gebeurt niets.
- [ ] **Het liedboek: oefenen** (SP) — kies iemand die al een die heeft, of kies niemand: spelen kan, maar er gaat geen use af.
- [ ] **Het liedboek: Font of Inspiration** (SP) — maak als Bard vanaf level 5 je uses op: onder het instrument staan je spell slots. Tik er een aan en je hebt één use terug en een slot minder.
- [ ] **Het liedboek: Beheer** (SP) — kies een ander instrument, een andere sfeer (zelfde melodie, andere stemming) en een ander lied: je hoort het meteen, en na herladen is het er nog. *Lied van de …* zet dat van de class terug. Bij *Zelf schrijven* zet de app je noten op papier, een lange pauze wordt een lange noot.
- [ ] **De die gebruiken** (SP, TV) — gebruik een gekregen Bardic Inspiration via de badge: op tafel klinkt jouw lied nog een keer, met het gegooide getal erbij.
- [ ] **De inktrol: openen** (SP) — open als Monk *Personage* en tik *De inktrol* of een techniek: het papier rolt uit met jouw technieken onderaan en je Focus Points als inktbolletjes. Een andere class ziet dit blok niet; op level 2 staan er vier, op 18 negen.
- [ ] **De inktrol: schilderen** (SP, TV) — trek de stippellijn vanaf de rode stip na: de figuur voert de techniek uit en er gaat precies één bolletje af (bij Superior Defense drie). Het tafelscherm schildert dezelfde techniek. Laat halverwege los: de inkt vervaagt en er is niets af.
- [ ] **De inktrol: Flurry of Blows** (SP) — onder level 10 zijn het twee halen, daarna drie; de figuur slaat bij elke haal. Pas bij de laatste gaat de Focus Point af.
- [ ] **De inktrol: oefenen en laten schilderen** (SP) — met *Oefenen* aan gaat er niets af en blijft de tafel stil. *Schilder het voor me* trekt de halen zelf en telt wel. Zijn je Focus Points op, dan kun je alleen oefenen.
- [ ] **De inktrol: wat er gerold wordt** (SP) — Deflect Attacks geeft een getal zonder Focus te kosten; Patient Defense geeft vanaf level 10 Temporary HP; Uncanny Metabolism vult alle bolletjes en geneest, en kan daarna pas weer na een Long Rest.
- [ ] **De inktrol: eigen namen** (SP, TV) — geef in *Beheer* een techniek een naam: die staat op de rol, op je blad en op het tafelscherm. Maak hem leeg en de gewone naam is terug.
- [ ] **De medaillekast: openen** (SP) — open als Fighter *Personage* en tik *De medaillekast*: links hangt per gekozen wapen een medaille, daaronder gouden orden voor je class features en een afdruk met een getal voor wat nog komt. Een Bard of Cleric ziet dit blok niet.
- [ ] **De medaillekast: wapens kiezen** (SP, TV) — kies in *Beheer* een wapen: de medaille wordt met tromgeroffel uitgereikt, op je eigen scherm en op het tafelscherm. Meer dan je er beheerst lukt niet, met een melding; zet *Wapens* een hoger en het lukt wel, met de regel erachter. Afleggen gebeurt zonder ophef.
- [ ] **De medaillekast: de schets** (SP) — tik van elk van de acht masteries een wapen aan: een potlood tekent eerst twee poppetjes en het wapen, en daarna de slag. Cleave raakt er twee, Graze mist maar schraapt, Nick slaat twee keer, Push schuift de ander 10 feet op, Sap laat hem zijn zwaard zakken, Slow hangt er een kogel aan, Topple gooit hem om, Vex zet er een doelwit op. Een boog schiet, een speer steekt. Tik nog eens op de schets: dan komt alleen de slag.
- [ ] **De medaillekast: elk wapen zijn model** (SP) — hang er een paar naast elkaar: hangwijze, rand en versiering verschillen per wapen, wapens met dezelfde mastery hebben wel hetzelfde lint. Ook de gouden orden naast elkaar zijn allemaal anders.
- [ ] **De medaillekast: buiten je class** (SP) — zoek als Rogue de *Greataxe*: er staat "valt buiten je class", maar kiezen kan.
- [ ] **De medaillekast: Tactical Master** (SP) — als Fighter vanaf level 9 staan onder de tekst knoppen voor Push, Sap en Slow. Tik er een aan en tekst en schets wisselen mee; de medaille blijft wat hij was.
- [ ] **Schetsen van class features** (SP) — open een class feature in het Heldenboek (Sneak Attack, Rage, Bardic Inspiration, Hurl Through Hell). Bovenaan ligt een blaadje waarop iemand met potlood uittekent wat de feature doet, met een korte uitleg in het rood. Het speelt vanzelf, zonder geluid. Tik erop en je ziet de actie nog eens, met geluid.
- [ ] **Schetsen: Progressie en medaillekast** (SP) — dezelfde schets staat in het venster van een feature in je Progressie en op de oorkonde van een gouden orde. Een feature van een zelfverzonnen class of subclass toont niets extra's, ook geen leeg blaadje.
- [ ] **Schetsen: elke subclass** (SP) — open een feature van een subclass, ook van een die niet in de SRD staat (Battle Master, Swarmkeeper, Hexblade). Er ligt altijd een blaadje met een schets.
- [ ] **Schetsen: waterverf** (SP) — onder het potlood loopt een plek in waterverf uit, vanuit een paar natte vlekken. Elke subclass heeft zijn eigen plek en kleuren, een class feature de plek van de class. Jij draagt de kleur en de hoed van je class, een vriend groen, een vijand rood. Alle tekst blijft leesbaar.
- [ ] **Schetsen: waterverf in de medaillekast** (SP) — ook achter de slag van een wapen ligt de plek van jouw subclass, en je poppetje draagt jouw kleur en de hoed van je class (Fighter een helm met pluim, Barbarian hoorns, Paladin vleugels, Ranger een hoed met veer, Rogue een kap). De hoed blijft op zijn hoofd bij zwaaien, steken, gooien en schieten. Met *minder beweging* aan staat alles er meteen, af.
- [ ] **Schetsen: uitleg onder de plaat** (SP) — de rode zin staat altijd op zijn eigen regel onder de tekening, ook in de medaillekast; nergens loopt een lijn of andere tekst erdoorheen. Bij *Expertise* van een Bard staan de vinkjes naast *Performance* en niet erin.
- [ ] **Schetsen: vluchten** (SP) — bij *Turn Undead*, *Abjure Foes* of *Form of Dread* rennen de vijanden het beeld uit, met stofwolkjes, en ze komen niet terug.
- [ ] **Schets op een kaartje in het Heldenboek** (SP) — klap een class feature open: er is een blad *Schets* (na de plaat, of als eerste als er geen plaat is). Hij speelt zodra je erheen bladert. Tik op de tekening: hij speelt opnieuw en het kaartje blijft op dat blad. Tik ernaast: het bladert verder. Een feature zonder schets heeft het blad niet.
- [ ] **Schetsen: species traits** (SP) — open een trait van een species in het Heldenboek of je Progressie (Shell Defense van een Tortle, Trunk van een Loxodon, Darkvision). Het poppetje is van die species: een Tortle heeft een schild, een Tabaxi oren en een staart, een Gnome is klein. Dezelfde Darkvision ziet er bij elke species anders uit.
- [ ] **Schetsen: varianten van een species** (SP) — Breath Weapon van een Red en een Blue Dragonborn hebben elk hun eigen huidskleur, plek en damage type; Elven Lineage is bij een Drow een andere schets dan bij een Wood Elf. Een trait van een zelfverzonnen species toont geen schets.
- [ ] **Schetsen: kaartje zonder plaat** (SP) — open in het Heldenboek een trait of feature zonder afbeelding: het eerste blad is de schets, en die begint vanzelf te tekenen (dat blad bleef eerst leeg tot je erop tikte).
- [ ] **Schetsen: dezelfde naam, andere class** (SP) — Channel Divinity van een Cleric jaagt Undead weg, die van een Paladin vindt een Fiend. Unarmored Defense zegt bij een Barbarian Con en bij een Monk Wis.
- [ ] **Jouw beurt: openen** (SP): start een gevecht met je personage erin. In de gevechtsbalk staat een rode knop *Jouw beurt*; ben je aan zet, dan staat er *Jij bent aan zet*. Tik erop: je ziet je HP, AC, spell slots en vier vakken. Wie niet meedoet ziet geen knop, en de DM ook niet.
- [ ] **Jouw beurt: HP** (SP): heb 5 Temporary HP, typ 8 en tik op −. Je Temporary HP is weg en er gaat 3 van je HP af, ook op je token.
- [ ] **Jouw beurt: gebruikt** (SP): zolang je niets koos staat er nergens *gebruikt*, alleen een knop *Afstrepen*. Tik erop: het zegel breekt, naast *Action* staat *gebruikt* en de knop heet *Terugzetten*. Laat de DM een ronde verder gaan: bij je volgende beurt is het weer vrij. Ververs je halverwege je beurt, dan staat het er nog.
- [ ] **Jouw beurt: aantikken** (SP): een spell opent het spreukenboek op die bladzijde, en na sluiten sta je weer op je beurt. Een klassekracht opent zijn spel of een klein paneel. Een drankje vraagt eerst en geneest dan.
- [ ] **Jouw beurt: Wild Shape** (SP): verander in een beest; bij Attack staan nu zijn aanvallen in plaats van je wapens.
- [ ] **Jouw beurt: token** (SP): laat de DM je *Poisoned* en *Prone* geven; je token ligt om en borrelt groen. Bij een klap deinst hij terug met het getal erbij. In Wild Shape zie je het dier.
- [ ] **Jouw beurt: Inspiration** (SP): met Heroic Inspiration hangt er een gloeiend zegel aan je token. Tik erop, dan op *Gebruiken*: het zegel verdwijnt en het staat onder *Vrij*.
- [ ] **Jouw beurt: kiezen** (SP): gooi een attack roll en daarna de damage van hetzelfde wapen: er staat één keer dat wapen bovenin het vak. Met Extra Attack breekt het zegel pas na je tweede aanval. Het kruisje haalt een keuze weer weg.
- [ ] **Jouw beurt: buiten je beurt** (SP): gooi met een wapen terwijl een ander aan zet is; het telt als je Reaction.
- [ ] **Wapens op je blad** (SP): tik op een getal om te gooien. Met het potlood worden het invulvelden, met het vinkje leest het weer als lijst.
- [ ] **Gevechtsverslag: wat iedereen deed** (DM en SP): beëindig het gevecht en open het verslag in het Logboek. Per speler staat er wat er gekozen is en hoe vaak. Alleen de DM ziet de worpen, onder *Ronde voor ronde*.
- [ ] **Drankje in een gevecht** (DM en SP): laat een speler een Potion of Healing drinken; de HP op de token gaat mee, de kaart toont dezelfde worp als wat erbij komt. Geef daarna iemand anders damage: de genezing en Temporary HP blijven staan.
- [ ] **Jouw beurt: einde** (SP): de DM beëindigt het gevecht terwijl het scherm openstaat; het sluit vanzelf.
- [ ] **De app opent snel** (SP): open de app, sluit het tabblad en open hem nog eens. De tweede keer staat hij er vrijwel meteen. Kijk na een uitrol of je de nieuwe stand ziet zonder iets te legen.
- [ ] **Klassespel op verzoek** (SP): open je Personage-tab meteen na het inloggen en tik op je klassespel. Het blok verschijnt in één keer, en het spel opent gewoon. Een Barbarian ziet zijn Rage-knop.
- [ ] **Klassespel op het tafelscherm** (DM): zet het tafelscherm net aan en laat een speler een klassekracht gebruiken. Het moment speelt, ook als het de eerste van de avond is.
- [ ] **Uitrollen weigert een hergebruikt nummer** (DM): verander iets in een js-bestand zonder het nummer op te hogen en draai `scripts/uitrollen.sh --droog`. Hij noemt het bestand en stopt.
- [ ] **Schetsen: ASI, Epic Boon en je subclass kiezen** (SP): open in Progressie *Ability Score Improvement* (level 4), *Epic Boon* (19) en de regel waar je je subclass kiest. Alle drie hebben een schets, op de plek en met de hoed van je class. Ook bij een zelfverzonnen class.
- [ ] **Schetsen: feats** (SP): open in het Heldenboek een feat (Lucky, Sentinel, een Dragonmark) en een Epic Boon. Bovenaan staat een schets. Kies je op level 4 een feat uit de lijst, dan staat dezelfde schets in het voorbeeld eronder.
- [ ] **Schetsen: spells in de bibliotheek** (SP): klap een spell open; het blad *Schets* komt na de gegevens en begint vanzelf. In het grote venster staat hij boven Casting Time. De kleren van het poppetje horen bij de school.
- [ ] **Schets in het spreukenboek** (SP): de knop rechtsboven loopt langs *Afbeelding*, *Cirkel* en *Schets*. Bij *Schets* ligt de tekening op de linkerbladzijde, met de cirkel vaag erachter; blader je, dan draait hij mee en tekent de volgende spell zijn eigen. Sluit het boek en open het weer: je keuze staat er nog. Op een telefoon past de hele schets in de strook, en klapt die in zodra je doorleest.
- [ ] **Schets bij een eigen spell** (DM): maak een eigen spell met 3d6 Fire damage in een cone. Zijn schets toont een kegel van vuur met *3d6*. Een eigen spell zonder damage krijgt ook iets, met zijn duur eronder.
- [ ] **Schaduwpad: sluipen** (SP) — als Rogue op Personage: tik op Het schaduwpad. Je staat bij het luik in het donker en ziet ringen waar je doelwit loopt. Tik op een plek en je sluipt erheen; slepen en de pijltjestoetsen werken ook. Kom je bij hem in de buurt, dan zie je zijn lantaarnlicht.
- [ ] **Schaduwpad: gezien worden** (SP) — loop door zijn licht: er komt een ? boven zijn hoofd die volloopt. Ben je op tijd weg, dan loopt hij door. Wordt het een !, dan verdwijn je in de rook en sta je weer bij het luik. Er is niets gerold en de tafel ziet niets.
- [ ] **Schaduwpad: schuilen** (SP) — ga in een ton, kast, kist of struik staan: je wordt doorzichtig met een stippelring, en hij ziet je niet, ook niet als zijn licht over je heen valt.
- [ ] **Schaduwpad: toeslaan** (SP, tafelscherm) — raak hem van achteren: hij valt, de d6'en rollen over de plattegrond en de uitslag staat eronder. Op het tafelscherm zie je op dezelfde plek hoe je hem besluipt, met je naam en de damage. Meteen toeslaan geeft hetzelfde zonder te sluipen.
- [ ] **Schaduwpad: Cunning Strike** (SP) — vanaf level 5 staan de effecten in de brief. Tik er een aan: er worden d6'en doorgestreept en de tekst en save DC verschijnen. Vanaf level 11 mogen het er twee zijn; op 14 komen Daze, Obscure en Knock Out erbij, en een Thief heeft vanaf 9 Stealth Attack.
- [ ] **Schaduwpad: op wie** (SP) — loopt er een gevecht, dan staan de vijanden in de brief. Kies er een en zijn naam staat op het tafelscherm. Niets kiezen mag ook.
- [ ] **Jacht: zoeken** (SP) — als Ranger op Personage: tik op *De jacht*. Kies of typ op wie je jaagt en sleep door het landschap. De glans over de voetafdrukken loopt naar je doelwit toe, en de struik waar het zit beweegt. Typ *wolf* en je zoekt een wolf, *ogre* en je zoekt een ogre.
- [ ] **Jacht: markeren** (SP, TV) — houd je doelwit een tel in het midden: de boog spant, de pijl gaat los en het teken van je subclass brandt erin. Er gaat een Favored Enemy af en het tafelscherm trekt langs hetzelfde spoor. *Meteen markeren* doet hetzelfde zonder te zoeken.
- [ ] **Jacht: laten schrikken** (SP) — zwaai vlak bij je doelwit snel heen en weer: er komt een rode boog om de ring, en daarna vliegen de vogels op en rent het weg. Er gaat niets af.
- [ ] **Jacht: hij ontwijkt je** (SP) — houd de ring op je doelwit: halverwege het spannen springt het opzij, duikt het weg achter de struiken of maakt het een schijnbeweging, en bovenin staat wat er gebeurt. Een *rat* duikt meestal, een *hert* springt, een *goblin* houdt je voor de gek. Beweeg mee: na twee of drie keer staat er *Hij is buiten adem* en blijft het staan. Houd je de ring stil, dan raak je niets.
- [ ] **Jacht: raak** (SP, TV) — staat het teken er, tik dan op *Raak*: de app rolt 1d6 Force (1d10 op level 20) en de tafel ziet de worp. Zonder doelwit is die knop er niet.
- [ ] **Jacht: een slot** (SP) — kies een spell slot van level 3: het slot gaat af, Favored Enemy blijft staan en er staat *tot 8 uur*. Is Favored Enemy op, dan staat er vanzelf een slot klaar.
- [ ] **Jacht: nieuw doelwit** (SP, DM) — markeer in een gevecht een vijand: zijn token krijgt Hunter's Mark en jij Concentration. Zet hem op 0 HP, kies *Nieuw doelwit* en een ander: het merkteken verhuist, het kost niets en je houdt Concentration. *Loslaten* haalt allebei weg.
- [ ] **Jacht: je eigen boog** (SP, TV) — wissel van subclass: elke Ranger heeft een boog van eigen vorm en materiaal en een eigen pijlpunt (hoorns bij Beast Master, een kruisboog bij Monster Slayer, ijs bij Winter Walker, honingraat bij Swarmkeeper). Hij past ook op een telefoon helemaal in beeld.
- [ ] **Subclass: de jacht** (SP, TV) — wissel van subclass: de boog, de pijl en het teken veranderen mee (een wolf naast je als Beast Master, bloesem bij Fey Wanderer, rijp langs de rand bij Winter Walker).
- [ ] **Rotswand: in Rage gaan** (SP, TV) — druk als Barbarian op de grote *Rage*-knop en sla de wand stuk (tik of spatiebalk). Snel achter elkaar slaan gaat sneller dan treuzelen, en de plek die gloeit telt extra. Pas als de wand valt gaat er een use af; stop je eerder, dan is er niets gebeurd. Het tafelscherm breekt dezelfde wand.
- [ ] **Rotswand: je pad kiest mee** (SP, TV) — bij Wild Heart, Totem Warrior en Path of the Beast kies je vóór het slaan een dier of gedaante; bij Wild Heart staat dat dier groot op de wand. Wild Magic rolt zijn d8 vanzelf mee. Op het tafelscherm schuift die regel aan bij *Rage*. Beëindig je de Rage, dan is je dier ook weg.
- [ ] **Rotswand: harde klappen** (SP, TV) — houd de steen vast tot de ring dicht is en laat los: hij breekt in één keer. Te kort of te lang vasthouden kost een tweede klap. Tik je alleen maar, dan lukt het ook, in een stuk of vijf tikken.
- [ ] **Brutal Strike** (SP) — vanaf level 9: 1d10 en één effect, vanaf 13 twee extra effecten om uit te kiezen, vanaf 17 2d10 en twee effecten tegelijk. Hij kan ook als je niet raast.
- [ ] **Intimidating Presence** (SP) — Berserker vanaf 14: één keer per Long Rest. Daarna staat op de knop *Voor een use van Rage* en gaat er een Rage af.
- [ ] **Subclass: de rotswand** (SP) — wissel van pad: de tekening, de kleur van de steen en het vuur erachter veranderen mee.
- [ ] **Klokkentoren: luiden** (SP) — als Cleric op Personage: tik op *De klokkentoren* en trek aan het touw (tik of spatiebalk) telkens als het zakt en de greep oplicht. Na een paar keer slaat de klok en loopt er een bolletje vol. Trek je tegen hem in, dan zegt hij dat en slingert hij lager.
- [ ] **Klokkentoren: Turn Undead** (SP, TV) — na drie slagen vluchten de ondoden, vanaf level 5 verbranden ze en rollen de d8'en van Sear Undead. Er gaat één Channel Divinity af en het tafelscherm luidt dezelfde klok. Stop je na twee slagen, dan gaat er niets af.
- [ ] **Klokkentoren: Divine Spark** (SP) — *Genezen* zet iemand op de dorpel: het licht valt op hem en zijn HP gaat omhoog. *Radiant* of *Necrotic* slaat in op het kerkhof en geeft de damage met een Constitution save.
- [ ] **Klokkentoren: Preserve Life** (SP) — als Life Domain staan de HP al verdeeld, tot de helft van ieders maximum. Met min en plus verdeel je ze anders; na twee slagen krijgt iedereen zijn deel voor één use.
- [ ] **Klokkentoren: Divine Intervention** (SP, TV) — vanaf level 10: vul een spreuk in en luid vier slagen. De naam van de spreuk staat op het tafelscherm. Een tweede keer kan pas na een Long Rest, en je Channel Divinity blijft staan.
- [ ] **Klokkentoren: alles op** (SP) — zonder uses mag je blijven luiden, maar er staan geen bolletjes en er gebeurt niets. *Luid het voor me* is dan grijs.
- [ ] **Subclass: de klokkentoren** (SP, TV) — wissel van domein: de klok, de lucht, de toon en het teken op het kerkhof veranderen mee (drie klokken bij Trickery, onweer bij Tempest, een zonsopgang bij Light).
- [ ] **Hit Dice op level 20** (SP, telefoon) — de twintig bolletjes lopen door op een tweede regel en vallen niet van het kaartje.
- [ ] **Subclass: de inktrol** (SP, TV) — open als Monk de inktrol: het landschap hoort bij je subclass (kersenbloesem en een masker bij Mercy, een draak bij Ascendant Dragon). Bij Astral Self beweegt er een tweede, grote gestalte met je mee.
- [ ] **Subclass: het schaduwpad** (SP, TV) — loop als Rogue door het doolhof: je sluiper draagt de mantel en het wapen van je subclass en laat iets achter (munten bij Thief, bladeren bij Scout).
- [ ] **Subclass: het liedboek** (SP, TV) — het gordijn heeft de kleur van je college, en na je lied vliegen er geen noten maar vlinders, schilden of manen naar het portret.
- [ ] **Subclass: de werkbank** (SP, TV) — de blauwdruk heeft de kleur van je subclass, met krabbels in de hoeken (kolven bij Alchemist, een kompas bij Cartographer). Ze lopen niet door de labels.
- [ ] **Werkbank: Eldritch Cannon** (SP, TV) — vooraan in het rek van een Artillerist (level 3+) ligt *Eldritch Cannon*. Kies wielen, poten of in de hand en bouw hem; daarna geeft *Flamethrower*, *Force Ballista* of *Protector* een schot in de tekening en een worp eronder. Op tafel vuurt hij mee, met de uitslag.
- [ ] **Werkbank: kanon kapot** (SP) — tik schade aan tot 0: hij valt uit elkaar en is weg. Een tweede kost een spell slot. Na een Short Rest staat hij er niet meer; na een Long Rest is er weer een gratis. Op level 15 passen er twee naast elkaar, en *Detonate* (level 9) vraagt eerst of je het zeker weet.
- [ ] **Werkbank: Arcane Armor** (SP, TV) — een Armorer kiest Dreadnaught, Guardian of Infiltrator, bouwt hem en gebruikt het wapen van dat model. Kies een ander model: dat ligt er als tekening, en *Ombouwen* maakt er het nieuwe harnas van. Het blijft aan na een Long Rest.
- [ ] **Werkbank: Steel Defender** (SP, TV) — een Battle Smith kiest vier poten of twee benen en bouwt hem. *Force-Empowered Rend* hapt (of grijpt), *Repair* telt op bij zijn HP en verbruikt een bolletje; na drie keer is de knop grijs. Na een Short Rest staat hij er nog met dezelfde HP, na een Long Rest is hij heel.
- [ ] **Werkbank: Experimental Elixir** (SP, TV) — een Alchemist brouwt een fles zonder etiket; na het bouwen valt de d6 en krijgt hij kleur en vorm. Bij een 6 kies je zelf. Zijn de gratis op, dan kies je er een en betaal je een spell slot. Laat een ander *Healing* drinken: zijn HP gaat omhoog en de fles is weg.
- [ ] **Werkbank: Reanimated Companion** (SP, TV) — op level 9 kies je twee aanpassingen, en de tekening verandert mee (dikke buik, dunne armen, klauwen, spoelen, druppels). Tik zijn HP naar 0: hij ontploft vanzelf, met de worp erbij. Na een Long Rest is hij weg.
- [ ] **Subclass: het veldboek** (SP) — wat er op de bladzijden groeit hoort bij je Circle: koraal bij Sea, paddenstoelen bij Spores, geschroeid papier bij Wildfire. De hoeken steken nog steeds over de rand en draaien mee.
- [ ] **Subclass: de medaillekast** (SP) — aan weerszijden van je naam hangt het vaandel van je subclass. Met twee subclasses hangen er twee verschillende.
- [ ] **Subclass: geen of zelfverzonnen** (SP) — haal je subclass weg: elk spel ziet er weer uit als vanouds.
- [ ] **De Eed: bolletjes** (SP) — schrijf onder Beheer je eigen woorden en kies *Lay on Hands* of *Aura of Protection*: de woorden vervagen, zodat de bolletjes van je party er niet doorheen staan.
- [ ] **De Eed: openen** (SP) — open als Paladin *Personage* en tik *De Eed*: een kapel met een raam dat bij je eed past. Er zijn evenveel randruiten gekleurd als je level, en de drie ronde ruiten onderaan laten zien wat je nog hebt.
- [ ] **De Eed: Divine Smite** (SP, TV) — trek de zon door elke ruit naar je wapen: er rollen evenveel d8's als er ruiten waren, en er gaat precies één spell slot (of de gratis smite) af. Laat je halverwege los, dan dooft het licht en kost het niets.
- [ ] **De Eed: Fiend of Undead** (SP) — zet het vinkje aan: er komt een ruit en een d8 bij.
- [ ] **De Eed: Lay on Hands** (SP, TV) — houd je vinger op een partylid: het getal loopt op en stopt bij wat hij mist. Pas na *Geef* gaat het van je voorraad af en krijgt hij HP. Poisoned erbij aantikken kost 5 HP extra en haalt de conditie van zijn token.
- [ ] **De Eed: Channel Divinity** (SP, TV) — strijk omhoog over de figuur: hij beweegt mee met je vinger, en pas bovenaan gaat er een use af. Bij *Vow of Enmity* moet je eerst zeggen op wie.
- [ ] **De Eed: Inspiring Smite** (SP) — als Glory-Paladin: hij kost een Channel Divinity en geeft Temporary HP, géén spell slot. (Hij deed eerder per ongeluk een Divine Smite.)
- [ ] **De Eed: Beheer** (SP, TV) — schrijf je eigen woorden, kies een ander wapen en een ander raam: alles verandert in de kapel, en ook op het tafelscherm.
- [ ] **De Eed: elke eed** (SP) — loop onder Beheer alle ramen langs: elk heeft zijn eigen figuur, kleuren en patroon.
- [ ] **De Bron: openen** (SP) — open als Sorcerer (level 2 of hoger) *Personage* en tik *De Bron*: er welt een bol magie op in de stijl van je subclass, met je Sorcery Points als lichtjes eromheen. Ken je nog geen Metamagic, dan opent *Beheer* vanzelf.
- [ ] **De Bron: vervormen** (SP, TV) — kies *Distant Spell* en Fireball: de bol wordt vuur en er staat 150 feet → 300 feet. Trek hem naar achteren en laat los: hij schiet weg, er gaat precies 1 Sorcery Point af en het tafelscherm toont "Distant Fireball". Laat je halverwege los, dan is er niets gebeurd.
- [ ] **De Bron: elk gebaar** (SP) — loop alle tien Metamagic langs op een telefoon: wacht even en een vinger van licht doet het voor; daarna moet het jou ook lukken binnen een paar seconden.
- [ ] **De Bron: past niet** (SP) — kies *Careful Spell* met Fire Bolt: er staat dat hij een saving throw vraagt, maar gebruiken kan.
- [ ] **De Bron: Transmuted Spell** (SP, TV) — draai een Fireball naar Cold en laat los: de bol wordt ijs, op tafel staat Fire → Cold. Loslaten op Fire doet niets.
- [ ] **De Bron: Font of Magic** (SP) — sleep een kristal in de bol: het spell slot is gebruikt en er zijn evenveel punten bij. *Slot maken* geeft een verbruikt slot terug voor de prijs die erbij staat. In je spreukenboek kloppen de bolletjes mee.
- [ ] **De Bron: oefenen en voordoen** (SP) — met *Oefenen* aan kost het niets en blijft de tafel stil. *Doe het voor me* doet het gebaar en telt wel.
- [ ] **De Bron: Beheer** (SP) — kies er meer dan je kent: dat lukt niet, met een melding. Zet *Bekend* een hoger en het lukt wel; na een level-up stijgt jouw extra mee.
- [ ] **De Bron: Wild Magic Surge** (SP, TV) — alleen bij Wild Magic Sorcery: prik een paar keer in de bol, hij barst en je leest wat er gebeurt. De losse d100-knop op het blad is weg, ook bij andere Sorcerers.
- [ ] **De Bron: Innate Sorcery** (SP) — zet *Innate Sorcery* aan op je blad: de bol gloeit. Op level 20 staat er dan "Gratis, één keer per beurt" en gaat er niets af.
- [ ] **De medaillekast: level omhoog** (SP, DM) — ga als Fighter van level 3 naar 4: er is een lege plek bij, en de orden van dat level zijn van goud.
- [ ] **De werkbank: elk wapen zijn vorm** (SP) — kies bij *Weapon +1* achter elkaar een War Pick, een Pistol, een Flail en een Whip: elk krijgt zijn eigen tekening, geen hamer of kruisboog.
- [ ] **De werkbank: openen** (SP) — open als Artificer (level 2 of hoger) *Personage* en tik *De werkbank*: een blauwdruk rolt uit in een messing raam, met onderin een manometer per voorwerp dat je mag hebben. Tik een ander plan aan in het rek: het vel rolt opnieuw uit.
- [ ] **De werkbank: plannen kiezen** (SP) — kies in *Beheer* met het plusje een plan. Meer dan je kent lukt niet, met een melding; zet *Plannen* een hoger en het lukt wel, met de regel erachter.
- [ ] **De werkbank: bouwen** (SP, TV) — tik *Bouwen*: de onderdelen schuiven los en liggen elke keer anders, scheef en door elkaar. Tik er een aan en hij springt op zijn plek en krijgt kleur; sleep er een ernaast en hij zweeft terug. Zit alles erop, dan volgen een klap, stoom en je stempel. Het tafelscherm bouwt het pas dan na, met de naam eronder. Het voorwerp ligt in de Boedel, met zijn charges, en is getekend zolang er geen afbeelding aan hangt.
- [ ] **De werkbank: halverwege stoppen** (SP) — tik *Bouwen*, zet één onderdeel op zijn plek en sluit de werkbank (of tik een ander plan aan): er staat "Nog niet af: er is niets gebouwd", de Boedel is leeg en het tafelscherm toont niets. Met *Bouw de rest* maakt de app het af.
- [ ] **De werkbank: op een telefoon** (SP) — bouw een *Lantern of Revealing*: het vel wordt hoger, alle onderdelen blijven in beeld en ook het kleinste radertje is met een duim te pakken.
- [ ] **De werkbank: zeldzaamheid** (SP, TV) — bouw een Common, een Uncommon en een Rare voorwerp: bij Common geen licht, bij Uncommon een zachte groene gloed, bij Rare blauwe stralen, goud in plaats van messing en een voller akkoord met gerinkel. De gloed staat ook op het kaartje in de Boedel.
- [ ] **De werkbank: stempel** (SP, TV) — bouw een voorwerp voor het eerst: in de hoek van het vel staan de naam van het personage en *Model Alpha*, ook na herladen. Trek het leeg en bouw het opnieuw: nu is het *Model Beta*. Een ander plan begint gewoon weer bij Alpha.
- [ ] **De werkbank: geluid** (SP, TV) — bouw een *Weapon +1* en daarna een *Goggles of Night*, met geluid aan: papier dat uitrolt, een klank per onderdeel die bij het materiaal past (metaal galmt, leer en hout zijn dof), steeds een trede hoger, en een klap met een akkoord. Tik op het luidsprekertje bovenaan: het blijft stil, ook na herladen. Het tafelscherm klinkt nog wel. Probeer dit ook op een iPhone: met de stilteknop aan hoor je niets.
- [ ] **De werkbank: wapen of harnas** (SP) — bij *Weapon +1* staat *Bouwen* uit tot je een wapen kiest; de tekening verandert mee (een Battleaxe is een bijl). In de Boedel heet hij *Battleaxe (+1)* en heeft hij de schade van een Battleaxe.
- [ ] **De werkbank: vol** (SP) — bouw er een meer dan je mag hebben: de app zegt welk voorwerp verdwijnt. Annuleer en er verandert niets; ga door en het oudste is weg, ook als je het aan een ander gaf.
- [ ] **De werkbank: plan vergeten** (SP) — vergeet in *Beheer* een plan dat je gebouwd hebt: de app vraagt het eerst, en daarna is ook het voorwerp weg.
- [ ] **De werkbank: Tinker** (SP) — vanaf level 6 staan er drie knoppen. *Opladen* kost een spell slot en de wijzer loopt op. *Leegtrekken* laat het voorwerp verdwijnen en geeft een verbruikte slot terug. *Ombouwen* laat het ene uit elkaar vallen en het andere samenkomen. De laatste twee zijn grijs tot je volgende Long Rest.
- [ ] **De werkbank: de DM verandert iets** (DM) — geef het kaartje van een gebouwd voorwerp een eigen afbeelding of tekst. Laat het verdwijnen en opnieuw bouwen: jouw afbeelding en tekst staan er nog. Neem je het de speler af, dan is zijn plek op de werkbank weer vrij.
- [ ] **Heldenboek: invocations** (DM/SP) — open de Warlock: onder de features staan de Eldritch Invocations als kaartjes, die van 2024 met hun tekst en de oudere met een verwijzing.
- [ ] **Klank bij een kracht** (SP/TAB) — met emotes: kies onder *Klanken* een emote bij Action Surge (of bij Rage); gebruik de kracht en die emote klinkt op het tafelscherm na de flits. Zonder emotes staat er geen *Klanken*
- [ ] **Emotes bij een nieuw personage** (SP/DM) — in *Personage maken* bij *Hoe klink je?* twee geluiden met een naam uploaden, er één terugluisteren, één weghalen; een plaatje wordt geweigerd en een vijfde ook. Na het gunnen staan ze bij Geluiden onder dat personage
- [ ] **Scheppen: de drempel** (SP) — begin een nieuw personage op de landingspagina: eerst een donker scherm met het embleem van de campagne en *Schep een personage*; *Later* sluit hem en het vak heet daarna *Verder gaan*; opnieuw openen toont de naam die je al had
- [ ] **Scheppen: kaarten met portret** (SP) — bij species, class, subclass, variant en background staan de portretten die de DM in het Heldenboek hing, met hun focuspunt; zonder portret een medaillon met het icoon van het Heldenboek; een class of subclass die de DM in het Heldenboek verborg staat er niet tussen
- [ ] **Scheppen: zoeken** (SP) — bij species en backgrounds staat een zoekveld; typ *duerg* en Duergar blijft over, je gekozen kaart blijft altijd staan
- [ ] **Scheppen: het blad groeit mee** (SP) — links vult het blad zich bij elke keuze (species, class, subclass, background, skills); HP en AC verschijnen pas na *Verder*, en kloppen dan met de class
- [ ] **Scheppen: rollen op de server** (SP/DM) — kies *Rollen*: zes worpen met hun vier stenen (de laagste gedimd); kies in een vakje een andere worp en de twee ruilen; zonder herkansing staat er *Wat je rolt, dat is het*; zet bij Instellingen → *Herkansingen bij rollen* 1 en er komt één *Opnieuw werpen*, die de hele set vervangt; herladen geeft geen nieuwe worp
- [ ] **Scheppen: background-varianten** (SP) — Aberrant Heir geeft History én Intimidation (niet één rare skill); Urban Bounty Hunter laat je bij Skills er één kiezen; Artisan vraagt welk gereedschap; Anthropologist (oud, zonder abilities) laat de verhoging op elke ability toe en zet dat als opmerking bij de DM
- [ ] **Scheppen: andere keuze ruimt op** (SP) — kies Fighter met Champion en twee skills, ga terug en kies Wizard: subclass, skills en de ASI-keuze van de Fighter zijn weg; kies daarna Soldier als background terwijl je Athletics bij je class had: Athletics verdwijnt uit je class-keuze
- [ ] **Scheppen: grimoire per class** (SP) — Wizard 3 / Cleric 2 krijgt twee blokken met elk zijn eigen tellers; Acolyte geeft een extra blok *Magic Initiate (Cleric)* met 2 cantrips en 1 spreuk; een eigen spreuk van de campagne staat ertussen en belandt na het gunnen in het spreukenboek
- [ ] **Scheppen: groei** (SP) — begin op level 6 als Wizard: een stap *Wat heb je onderweg geleerd?* met Wizard level 4; kies twee keer Intelligence (+2) of een feat met +1; na het gunnen staat op de Progressie-tijdlijn bij level 4 die keuze al bevestigd; zet je het level terug naar 3, dan verdwijnt de stap
- [ ] **Scheppen: verhaal en geheimen** (SP/DM) — schrijf een verhaal en twee geheimen; de DM ziet ze voluit op de Vragen-kaart; na het gunnen is het verhaal de beschrijving van het kaartje en zijn de geheimen gewone geheimregels die de DM per regel onthult — de speler ziet ze pas daarna
- [ ] **Scheppen: filmpje en stem** (SP) — upload een filmpje bij je portret (groter dan 8 MB wordt geweigerd, langer dan 6 s geeft een melding); neem op de iPad een beurtklank op met de microfoon (stopt na 6 s); na het gunnen speelt het filmpje op de landingspagina en klinkt de klank als het in een gevecht jouw beurt is
- [ ] **Scheppen: verzegelen en terughalen** (SP/DM) — met een fout (geen naam, of niet gerold) is het zegel grijs; druk het zegel: *ligt bij je DM*; open hem opnieuw en kies *Toch nog iets wijzigen*: hij verdwijnt bij de DM uit Vragen tot je opnieuw verzegelt; gunnen terwijl hij terug is gehaald geeft een melding, en twee keer gunnen maakt geen tweede kaartje
- [ ] **Subclasses** (SP) — een Fighter met Battle Master ziet onder een kopje *Battle Master* zijn Superiority Dice en een knop *Maneuver*; kies Trip Attack, de die rolt en er gaat er één af; een korte rust zet ze terug. Een Champion ziet geen subclass-kopje
- [ ] **Portent** (SP) — een Diviner rolt na een lange rust twee d20's (de chip toont ze); *Portent inzetten* biedt precies die getallen aan en haalt de gekozen weg; een tweede keer rollen kan pas na de volgende lange rust
- [ ] **Arcane Ward** (SP) — een Abjurer vangt 5 HP op met de ward en laadt hem weer bij met een spell van niveau 3; hij komt nooit boven zijn maximum (2× level + INT)
- [x] **Pool dobbelstenen** (SP) — Zealot: *Warrior of the Gods* vraagt hoeveel d12, weigert meer dan de pool toelaat, en geneest de gerolde som; Celestial Patron: *Healing Light* idem met d6 tot je CHA-mod *(gedekt: `klassekracht` → Warrior of the Gods: kies hoeveel d12, binnen de pool)*
- [ ] **Prijzen in je eigen munt** (SP) — noem je munten Daalder/Stuiver/Duit, zet in een winkel "2 stuiver" en koop het als speler: er gaan 2 Stuivers af, en heb je er te weinig, dan zegt de melding "2 Stuiver" en niet "2 kn"
- [x] **Privéberichten blijven privé** (SP) — open de landingspagina in een incognitovenster zonder in te loggen, en stuur als DM een bericht aan een speler: het komt aan bij die speler en nergens anders (`tests/review-lekken.test.js` doet hetzelfde met een kale socket) *(**Niet** gedekt — `attachRole` zet `req.role` standaard op `player`, en dat is in dit project al twee keer een gat geweest. Op 26 nov 2026 bij geschreven: `missies-brieven` → geeft een bezoeker zonder sessie geen enkele brief, en ook niet de DM-weergave met de post van iedereen.)*
- [x] **Charges in de eigen party** (SP) — zet als DM een andere party actief en laat een speler een charge van een staf gebruiken: na verversen staat het bolletje nog steeds verbruikt
- [ ] **Brief bladeren** (ALL) — vegen blaadert door een lange brief; de pijltjes deden dat al
- [ ] **Subtabbladen** (SP) — vegen wisselt tussen Party · Personage · Boedel · …; een veeg die in de voorwerp-carrousel begint hoort bij de carrousel en wisselt dus niet van tabblad

## Blok 5 — Diensten

`public/js/app.js` (secties) · `dm-panel.js` (instellingen per dienst)

- [x] **Herberg** (SP/DM) — roddels vragen (met cooldown), bestellen bij de tap, backdrop en waard uit de instellingen *(nagelopen 24 nov 2026 in de Testgroep: Brÿlwaen boven het paneel, zes menuregels, een Kattenspin besteld voor 2 kn — de gedeelde beurs ging van 8 naar 6 kn en de buff "Loszittende tong" verscheen onder *Aan de tap* op het blad. Roddels antwoordde met zijn drukte-melding. Daarna teruggedraaid.)*
- [x] **De Tweespalt** (SP/DM) — inzetten met een komma-bedrag, uitslag verwerken, godenwedden aan of uit *(nagelopen 24 nov 2026 met een proefweddenschap: 0,05 inzetten haalde 5 cl van de gedeelde beurs, de uitbetaling stond er als "× 2 bij winst" bij 60% kans. Kansen die niet op 100% uitkomen worden geweigerd. Daarna opgeruimd.)*
- [ ] **De Gock** (SP/DM) — onderzoek aanvragen, rapport klaarzetten, de speler krijgt bericht
- [ ] **Madame Ursula** (SP/DM) — vier zintuigen kiezen, voorspelling tonen, brief in Berichten, per party resetten
- [ ] **Tempel** (SP/DM) — goden met priester en domein, Zegening kopen, Eed zweren met cinematic; een eed blokkeert de andere; heffen en verbreken werken
- [x] **Magizoöloog** (SP/DM) — huisdier adopteren, prijs in de eigen munt, cooldown, het dier verschijnt bij de party *(nagelopen 24 nov 2026: met `adopteerbaar` aan verschijnt Jip in de kooi met zijn prijs netjes omgerekend (250 cl → 2 fl 5 kn). De adoptie zelf is daarna wél gedaan, met de bevestigingsvensters afgevangen: 2 fl 5 kn van de gedeelde beurs en Jip liep met de party mee. Alles teruggezet.)*
- [ ] **Facties & Aanzien** (SP/DM) — renown opbouwen, rangen, boons toekennen, titels; de speler ziet zijn stand
- [ ] **Verzegelde uitnodigingsbrief** (DM) — per factie of dienst versturen; de speler krijgt de tweetraps reveal met lakzegel
- [ ] **Toegang per groep** (DM) — per dienst en per party zichtbaar/beschikbaar zetten; de speler ziet het verschil meteen
- [x] **Markt: achtergrond** (ALL) — achter de Markt staat de gevel van een van je winkels, met het bijschrift *Gevel van …*; verlaat de Markt en kom terug, dan is het een andere. Een winkel die deze party niet kent komt er nooit achter te staan *(nagelopen 24 nov 2026 — het bijschrift ontbrak en is alsnog gebouwd: "Gevel van Bobs Tattoos", gecentreerd 10 px boven de onderrand)*
- [ ] **Bekijk kaartje** (ALL) — overal waar je naar een kaartje kunt doorklikken staat hetzelfde pijltje (↗ als icoon), niet ergens een boekje en ergens een los teken
- [x] **Markt: een winkel binnenlopen** (ALL) — klik een winkel (of een regel in een zoekresultaat): je krijgt een scherm met de gevel als achtergrond, het portret van de winkelier en zijn voorraad, met een weg terug naar de markt. Kopen werkt daar net als op het kaartje *(nagelopen 24 nov 2026: negen winkels als kaartje, de Markt leent een gevel ("Gevel van Boekenwyrm" als bijschrift), en binnenlopen bij Bobo's Biologische Brouwsels gaf een `.markt-scene` met zijn voorraad van acht regels en een knop *Markt* terug — die ook echt terugbracht.)*
- [ ] **Markt: kopen in de winkel** (ALL) — loop als speler een winkel in en koop iets: je blijft in de winkel staan, de beurs bovenin loopt af, er verschijnt "… gekocht." en de *Kopen*-knoppen zijn leesbaar op een licht vel
- [x] **Markt: winkel zonder winkelier** (ALL) — een winkel zonder bekende winkelier toont het icoon van zijn type (een kraampje), geen losse tekens *(nagelopen 24 nov 2026: alle negen winkels in Grisburgh hebben een bekende winkelier en tonen zijn ronde portret. Het terugvalicoon (`markt-kaart-icoon`, het type van de locatie) staat er wel, maar is in deze campagne nergens te zien.)*
- [x] **Munten kort** (ALL) — in een campagne met Gold/Silver/Copper zegt de beurs bovenin een dienst "21 gp · 3 sp"; met eigen munten de eerste letters ("da · st"), en in Grisburgh nog steeds "fl · kn · cl" *(nagelopen 24 nov 2026: "99419 fl · 8 kn · 9 cl" in de dienstkop)*
- [ ] **Herberg zonder waard** (ALL) — vul bij de herberg geen waard in en laat er geen roddels zijn: de speler leest "De waard heeft niets nieuws te vertellen.", geen zin zonder onderwerp
- [ ] **Brief met ondertekening** (ALL) — stuur een brief die eindigt op `--De Havenmeester--`: de speler ziet de naam als ondertekening (zonder streepjes), in de lijst én in de verzegelde onthulling
- [x] **Markt: winkelier op het kaartje** (ALL) — op het overzicht staat het portret van de winkelier met zijn naam eronder; kent je party hem niet, dan staat er het icoon van het locatietype *(nagelopen 24 nov 2026: alle negen winkels met portret en naam)*
- [x] **Markt: de winkels** (ALL) — Diensten → Markt toont de winkels die je party kent; klikken opent het kaartje meteen op het winkeltabblad *(nagelopen 24 nov 2026: negen winkels voor de Testgroep)*
- [x] **Markt: zoeken** (ALL) — zoek "potion of healing": je ziet alle winkels die hem hebben met hun prijs, goedkoopste bovenaan. Vragen ze allemaal hetzelfde, dan staat er géén *goedkoopst* *(nagelopen 24 nov 2026: "potion" geeft zeven regels met prijs, en "goedkoopst" staat erbij)*
- [ ] **Markt: gebied kiezen** (DM) — Meesterkamer → Diensten → Markt: vink *Grisburgh* en *Fort Adhmaid* aan; op de Markt staan dan precies die twee knoppen, in die volgorde. *Laat de app kiezen* zet het terug op automatisch
- [x] **Markt: gebied** (ALL) — de chip *Grisburgh* toont ook de winkels in Luimpoort en Kalkwijk; *Overal* zet het filter uit *(nagelopen 24 nov 2026: de knoppen dragen hun aantal — Overal 9 · Grisburgh 6 · Luimpoort 3 · Fort Adhmaid 1 · Kalkwijk 1 — en klikken klopt met die getallen. Grisburgh toont er dus zes: de stad zelf plus zijn wijken; Overal zet het terug op negen.)*
- [ ] **Markt: wat een speler niet ziet** (speler) — een winkel die deze party niet kent staat er niet; bij een voorwerp waarvan de party het kaartje niet kent staat wél naam en prijs, maar géén doorklik naar het kaartje
- [x] **Markt: wisselend assortiment** (speler) — een roterende winkel die je nog niet bezocht hebt zegt "kom langs om te zien wat er ligt" en stuurt geen voorraad mee (netwerktab) *(nagelopen 24 nov 2026: het Mystieke Magazijn zegt "kom langs om te zien wat er ligt")*
- [ ] **Toegang per groep werkt echt** (DM+speler) — zet een dienst voor je party op *verborgen* terwijl een speler hem open heeft staan: zijn scherm doet niets meer, ook niet als hij de knop nog ziet staan
- [ ] **Arena-uitslag** (DM) — *Overwinning* betaalt het prijzengeld uit en sluit de partij; *Nederlaag* doet dat niet. Er is geen derde uitkomst meer die stilletjes als verlies telt
- [ ] **Spreukenboek alleen waar het hoort** (speler) — een Fighter zonder spreuken heeft géén Spreukenboek-tab; geef hem één cantrip uit een feat en de tab staat er weer. Een Wizard van level 1 met een leeg boek houdt hem altijd
- ~~**Subtabs van de speler** (speler)~~ vervangen door *Het spelersblad: spelen en Beheer* (29 dec 2026).
- [ ] **Spreukenboek sluit mee** (speler) — open je spreukenboek en laat de DM een bericht sturen: de app springt naar Berichten én het boek gaat dicht. De sluitknop brengt je terug naar de tab waar je vandaan kwam
- [ ] **Leesbaarheid van de diensten** (ALL) — loop alle diensten langs (ook de herberg): het vlak met de tekst is overal even stevig, en de tekst is leesbaar zonder dat je de achtergrond kwijt bent
- [ ] **Zoekveld bij Gock en de magizoöloog** (ALL) — typ een naam: je ziet wat je typt (het veld was wit-op-wit)
- [ ] **Wachtwoordveld op een telefoon** (ALL) — open op een smal scherm de DM-ingang op de landingspagina: het veld klapt over de volle breedte open en staat *onder* de regel "‹ Andere campagne", niet eroverheen
- [ ] **Upload verkleint** (DM) — upload een grote PNG (een paar MB): hij komt terug als `.webp`, ziet er hetzelfde uit, en is in de mediabibliotheek een fractie van de oorspronkelijke grootte. Een gif blijft een gif en blijft bewegen
- [x] **Conditie-iconen** (DM) — zet stunned, restrained, poisoned, prone, concentration en mounted op een token: je ziet een spiraal, een gewicht, het biohazard-teken, een pijl naar de grond, hersenen en een schaakpaard — geen ster (dat is favoriet), geen kettingschakel (dat is een koppeling) en geen konijn *(nagelopen 24 nov 2026: elke conditie heeft een icoon in `COND_ICON` — op één na, en die is met opzet leeg: *Flying* krijgt geen merkje maar tilt de token op met een grondschaduw eronder (`combat-canvas.js` filtert hem expliciet uit de iconenrij). De PNG-set is een eigen, kleinere lijst: 18 van de 40.)*
- [x] **Condities heten overal hetzelfde** (ALL) — zet als DM *Restrained*, *Dodging* en *Raging* op een speler: de speler ziet in Actieve statussen exact diezelfde namen (Engels) met de PHB-uitleg eronder, niet een Nederlandse vertaling en niet een kaal id *(nagelopen 24 nov 2026 in `conditions.js`: één lijst van veertig, met de Engelse PHB-termen (Restrained, Dodging, Raging, Prone, Stunned, Poisoned, Blinded) en een terugval die een onbekend id leesbaar laat staan. Elke conditie heeft een uitleg.)*
- [ ] **Lening bij Taevin** (speler) — sluit een lening af: de banner zegt "0 nachten verstreken". Na een lange rust staat er 1 nacht en is het bedrag 30% hoger. Hij groeit nooit verder dan vijf keer de hoofdsom
- [ ] **Bereikbaarheid per akte** (DM) — wat dicht zit volgt de lopende akte; "de stad verlaten" overschrijft alles behalve wat je als buiten-bereikbaar hebt gemarkeerd
- [ ] **Wereld-instellingen** (DM) — onder Diensten → Toegang: de stad verlaten, en winkels die ook buiten bereikbaar blijven
- [ ] **Namen van diensten** (DM) — hernoem een dienst in zijn eigen paneel; zijbalk, sectiekop en briefhoofd volgen
- [ ] **Dienst hernoemen** (DM) — naam wijzigen in het paneel van die dienst; zijbalk, sectiekop en briefhoofd volgen
- [ ] **Sfeerloop per dienst** (DM/TAB) — open een dienst en hoor de bijbehorende loop wisselen
- [ ] **Prijzen en cooldowns** (DM) — instellen en als speler tegen de grens aanlopen
- [ ] **Backdrop per dienst** (DM) — afbeelding kiezen; de speler ziet hem achter de sectie
- [ ] **Dienst uitzetten als module** (BEHEER) — de dienst verdwijnt uit de zijbalk én uit de Diensten-tab

### Diensten doorgelicht (21 sep 2026)

Negen diensten naast elkaar gelegd — herberg, Tweespalt, Gock, Ursula, tempel,
magizoöloog, facties, Heeren, markt — op vier vragen: komt de schakelaar van de
DM ook op de server aan, gaat het geld via de twee helpers, klopt wat het scherm
belooft, en kan een speler iets doen wat hij niet zou mogen. Wat hieronder
**nu nog stuk** heet, is een bevinding uit die ronde en geen instructie-die-je-
fout-uitvoert.

**De schakelaar en de akte**

- [x] **Verborgen betekent dicht, ook zonder scherm** (DM+speler) — zet een dienst op *verborgen* en laat de speler zijn openstaande tabblad gebruiken: elke schrijfactie komt terug met "Deze dienst is nu niet beschikbaar voor je groep" (403). Gecontroleerd voor herberg, Tweespalt, Gock, Ursula, tempel en magizoöloog — veertien routes. *(gedekt: `diensten-toegang` → de poort weigert, ook als de akte hem sluit, en de DM komt er altijd langs. **Nieuw op 26 nov 2026:** `tests/diensten-poort.test.js` telt bovendien of geen enkele route hem vergeet — 16 spelers-schrijfroutes dragen hem, en de ene die hem níét draagt staat daar bij naam met de reden.)*
- [ ] **Facties: de schakelaar werkt** (DM) — zet Facties op *verborgen*: de knop in het Diensten-menu blijft weg (hij kwam terug zodra er één onthulde factie was; die regel hing óók aan de dode `_updateDienstenMenu` en is op 26 nov 2026 hersteld als `_factiesBekend` in de tekenfunctie — het antwoord wordt onthouden in plaats van per hertekening opgehaald), `GET /facties` geeft niets meer terug en het prikbord is leeg, want een missie komt altijd van een factie. Op *zichtbaar* zie je het slot, zoals bij de andere diensten.
- [x] **De akte sluit nu ook de route** (DM+speler) — zet een dienst in de akte-editor op onbereikbaar terwijl een speler zijn tabblad open heeft: zijn verzoek komt terug met "Daar kan je gezelschap nu niet heen" (403). Geldt voor alle veertien routes, en *De Markt* staat nu ook in dat lijstje — die kon je er eerst niet eens aanvinken. *(gedekt: `diensten-toegang` → weigert ook als de lopende akte de dienst onbereikbaar maakt; `bereikbaarheid` (6) doet de afleiding zelf)*
- [x] **Kopen bij een winkel die je niet kent** (speler) — kan niet meer: kopen, verkopen en onderhandelen toetsen nu of de party het winkelkaartje kent én of het deze akte bereikbaar is. (In Grisburgh staat per party één van de negen winkels op verborgen; die hoort dicht te zitten.) De DM komt er langs. *(gedekt: `winkel-en-rust` → laat een speler niet kopen bij een winkel die zijn party niet kent; `winkel-schappen` → en niet wat er niet in de schappen ligt)*

**Geld**

- [ ] **Alles gaat via de beurs die op het scherm staat** (speler) — zet de gedeelde beurs aan en doe in elke dienst één betaling (bestellen, inzetten, zegen, voorspelling, onderzoek, adoptie, lening): het bedrag gaat telkens van de partybeurs af, nooit uit een eigen zak die niemand ziet.
- [ ] **Inzet terug bij een geschrapt event** (DM) — verwijder een openstaand Tweespalt-event waar op ingezet is: iedereen krijgt zijn inzet terug. Een afgerond event is al uitbetaald en verandert niet meer.
- [ ] **Inzetten kan niet negatief** (speler) — een inzet van 0 of minder wordt geweigerd, en je kunt niet twee keer op hetzelfde event inzetten.
- [x] **De lening heeft een plafond** (speler) — vraag meer dan het maximum: de route weigert het nu ook zelf. De grens staat in `meta.tweespalt.geldschieter.maxLeenCl` (standaard 100 fl) en niet langer als getal in de client. *(gedekt: `tweespalt` → maakt van lenen een verzoek aan de DM, mét plafond)*
- [ ] **De rente in de tekst klopt** (speler) — het leenvenster zegt nu "per nacht dat de party rust", net als de hulptekst; er stond "30% rente per dag".

**Wat er in je knapzak belandt**

- [ ] **Geen emoji in namen** (speler) — vraag een rapport bij de Gock, sluit een lening bij de Tweespalt en laat de DM een boete opleggen: de drie regels heten *Rapport — …*, *Schuldbewijs — …* en *Boete — …*, zonder plaatje ervoor. (De vijf zintuigen van Ursula droegen ook emoji; die werden nergens getekend en zijn eruit.)
- [ ] **Geen eigennaam uit één campagne** (ALL) — de geldschieter komt uit `meta.tweespalt.geldschieter` (naam, portret, leengrens); Grisburgh heeft Taevin Woekeling daar staan. Zet in een tweede campagne een eigen naam: banner, leenvenster, schuldbewijs en hulptekst volgen. Zonder invulling staat er "de geldschieter" en geen portret.

**Kleine dingen in beeld**

- [ ] **Diensten-knop licht op bij de Markt** (ALL) — sta je in de Markt, dan staat *Diensten* in de balk aan.
- [ ] **De Markt zegt het als de party er niet bij kan** (speler) — zet de Markt in de akte onbereikbaar, of verlaat de stad: je krijgt dezelfde "niet bereikbaar"-melding als bij de andere diensten in plaats van een leeg overzicht.
- [x] **Elke dienst kan uit als module** (BEHEER) — elke dienst-sectie heeft een
      module en kan dus uit. *De uitzondering die hier stond ("nu nog stuk voor
      de Heeren") is vervallen: die dienst bestaat niet meer. Bewaakt door
      `tests/diensten-drie-plekken.test.js`.*

**Wat goed stond**

- [x] De veertien spelersroutes van herberg, Tweespalt, Gock, Ursula, tempel en magizoöloog weigeren keurig met 403 zodra de dienst dichtstaat (nagemeten: met de herberg open geeft een onzin-bestelling 404, met de herberg dicht 403 — het slot zit ervóór). *(nagemeten 26 nov 2026: het zijn er inmiddels **zestien**, en structureel bewaakt door `tests/diensten-poort.test.js` — elke schrijfroute onder een dienstpad die een speler mag aanroepen draagt de poort, hij wijst naar de júiste dienst, en de ene uitzondering (`POST /tweespalt/aflossen`, want een bestaande schuld moet je kunnen afbetalen) staat er bij naam met de reden.)*
- [ ] Prijzen komen overal uit de configuratie van de dienst, met een terugval in muntsleutels (`fl`/`kn`/`cl`) en niet in muntnámen.
- [ ] Temp HP van een bestelling telt niet op maar houdt de hoogste waarde, zoals de regels zeggen.
- [x] De Gock weigert onderzoek naar zichzelf; de magizoöloog weigert een wezen dat de party nog niet ontdekt heeft en een wezen dat al volledig bekend is. *(gedekt: `ursula-magizoo` doet de magizoöloog-helft (onontdekt én al volledig bekend); de Gock-helft was **niet** gedekt en is op 26 nov 2026 bij geschreven in `namens-speler`. Let op de naamgeving die me eerst op het verkeerde been zette: `meta.gock.imageId` wijst naar zijn **kaartje**, niet naar een bestand — een kaartje draagt zijn beeld onder zijn eigen id.)*
- [ ] **Verkoper in een herberg** (DM) — vink bij een personage *Verkoper* aan, bewaar, kies bij *Verkoopt bij* een herberg: die herberg heeft nu een tabblad *Voorraad* en in de editor een tabblad *Winkel*
- [ ] **Voorraad aanvullen** (DM) — open een winkel zonder voorraad: onder "Geen voorraad beschikbaar" staat een knop die de editor op *Winkel* opent, met een lege regel klaar

## Blok 6 — Meesterkamer: spelen

`public/js/dm-panel.js` · `render-archief.js` (aktes) · `combat-canvas.js`

- [x] **Aktes — verhaal** (DM) — `.md` inlezen of plakken; `##`-koppen worden sectiekoppen in het script
- [x] **Aktes — namenrij** (DM) — `[[ ]]` uit de tekst: heeft een kaartje of niet, nieuw of terugkerend; zonder kaartje kun je er meteen een aanmaken
- [ ] **Aktes — regie-script** (DM) — stappen toevoegen van elk type: beeld, entiteit, encounter, dungeon, rust, brief, loot en kop; volgorde verslepen
- [ ] **Akte-afbeeldingen uploaden** (DM) — vanuit de picker én bij *Nieuwe akte*; ze verschijnen als thumbnails en zijn daarna te onthullen
- [ ] **Regie-balk** (DM) — akte spelen, stap voor stap onthullen, pauzeren, en de sheets-herinnering na afloop
- [ ] **Verhaalpaneel** (DM) — schuift open naast de regie, duwt de app opzij; klikken in de tekst schuift de balk mee en andersom
- [x] **Lair Actions in een encounter** (DM) — voeg in de encounter-editor een *Aardbeving* toe: Saving Throw DEX, DC 15, 2d6 bludgeoning en Prone staan meteen ingevuld; kies daarna *Heilig licht* en de velden worden Temporary HP 1d10; een eigen tekst blijft bij het wisselen van preset staan; opslaan en heropenen geeft precies hetzelfde terug *(nagelopen 24 nov 2026 in de editor zelf: Aardbeving zet DEX/15/2d6 bludgeoning/Prone in één klap, Heilig licht wordt 1d10 Temporary HP en kleurt de regel gunstig; een zelfgeschreven tekst overleeft elke presetwissel, de tekst van een preset niet; opslaan en heropenen gaf storm + "Zelf geschreven." terug.)*
- [x] **Een oude Lair Action** (DM) — een encounter met Lair Actions van vóór de presets (kale tekst) opent met elke regel als *Eigen*, tekst intact *(nagelopen 24 nov 2026 — en hier zat een gat: de editor las alleen `lair.regels`, terwijl het gevecht via `_lairUit()` ook een kale array en een platte string eert. Zo'n encounter toonde nul regels terwijl er twee afvuurden, en de eerste opslagbeurt wiste ze. Rechtgezet met `_lairBron()`; alle drie de oude vormen openen nu als Eigen met de tekst intact.)*
- [ ] **Overgang kiezen** (DM/TAB) — zet de overgang van een encounter op *Balken* en start: drie witte flitsen, dan schuiven zwarte balken om en om van links en rechts dicht, daarna *Roll Initiative*; op *Geen overgang* begint het meteen met *Roll Initiative*; *Willekeurig* geeft per keer een ander patroon
- [x] **Lair Action afhandelen** (DM/TAB) — kies op initiative 20 *Aardbeving*: het tafelscherm beeft en toont *DC 15 Dexterity Saving Throw · 2d6 bludgeoning · Prone*; bovenin staat per deelnemer *Mislukt / Geslaagd / Niet geraakt* (spelers op Mislukt, monsters op Niet geraakt) en de schade al gerold; zet één speler op Geslaagd, overtyp de schade en druk *Toepassen*: de anderen verliezen dat getal en liggen Prone, de geslaagde niets; op tafel staat per speler wat het deed *(nagelopen 24 nov 2026, DM-kant: op initiative 20 verscheen `lairNu`, Aardbeving gaf een afhandelpaneel met DC 15 DEX, 2d6 bludgeoning, prone en de schade al gerold; de drie spelers stonden voorgevinkt en de twee monsters niet; toepassen deed precies dat. Wat het tafelscherm ervan toont blijft handwerk.)*
- [x] **Half bij succes** (DM) — doe hetzelfde met *Vlammen* (half bij succes): wie slaagt verliest de helft, naar beneden afgerond; Temporary HP gaat er eerst af *(nagelopen 24 nov 2026: 13 schade → wie slaagde verloor 6, en die ging eerst van zijn 5 Temporary HP af (5 thp weg, 1 van de HP); wie mislukte verloor 13; wie op Niet geraakt stond niets.)*
- [x] **Een gunstige Lair Action** (DM/TAB) — kies *Heilig licht*: geen beving, een gouden kaart; zet één speler op *Niet* en pas toe: de rest heeft Temporary HP (de hoogste wint, het telt niet op), op tafel staat *+N Temporary HP*; *Beschermend altaar* zet Resistance op de tokens *(nagelopen 24 nov 2026, DM-kant: Heilig licht rolde 8 Temporary HP; met 4 toegepast hield wie al 8 had zijn 8 — het telt niet op — en wie niets had kreeg 4; wie op Niet stond kreeg niets. Beschermend altaar zette Resistance op alle drie de tokens.)*
- [x] **Aftellen** (DM/TAB) — kies *Aftellen tot een explosie* (3 rondes): op tafel een groot getal 3 en rechtsboven een penning; elke nieuwe ronde telt hij af, op nul komt de explosie met zijn Saving Throw en het afhandelpaneel; beëindig je het gevecht eerder, dan verdwijnt de penning *(nagelopen 24 nov 2026: de teller stond op 3/3, ging per ronde 3 → 2 → 1 → weg, en op nul stond de explosie klaar als effect met DC 15 DEX en 6d6. De penning op tafel blijft handwerk.)*
- [x] **Niets toepassen** (DM) — open een effect en druk *Niets toepassen*: het paneel verdwijnt, niemand verliest HP, en een herladen toont het niet opnieuw *(nagelopen 24 nov 2026: Niets toepassen gaf 200, het effect was weg uit `dm-state.json` — dus een herladen vindt het ook niet — en de HP van alle drie stond na afloop op hetzelfde getal als ervoor.)*
- [x] **Lair Action op initiative 20** (DM/TAB) — geef één speler initiative 21 en start; zodra de beurt naar iemand onder de 20 gaat staat bovenin *Lair Action — initiative 20* met je regels als knoppen; kies er een en het tafelscherm beeft en toont hem; de ronde erna staat *vorige ronde* bij die regel *(nagelopen 24 nov 2026: met initiative 21 tegen 12/8/5/5 kwam de Lair Action niet bij het begin van de ronde maar precies toen de beurt onder de 20 zakte, met de regel in de gevechtslog; na het kiezen stond `lairVorige` op die regel en bleef daar staan — ook na een eigen tekst, die hem bewust niet verzet.)*
- [x] **How do you want to do this? — voorstel** (DM) — breng tijdens de beurt van een speler een vijand op 0 HP; bovenin staat *<vijand> valt* met die speler al gekozen; het kruisje laat het voorstel verdwijnen zonder dat er iets op tafel komt
- [x] **How do you want to do this? — de speler** (DM/SP/TAB) — druk *Vraag het*: alleen die speler krijgt het venster (een andere speler niets), het tafelscherm vertraagt en loopt grijs weg; de speler schrijft een zin en drukt *Zo gaat het*: op tafel komt de zin woord voor woord, dan de klap, en het venster bij de speler gaat dicht
- [x] **How do you want to do this? — zonder speler** (DM/TAB) — de speler zegt het hardop: typ het zelf in en druk *Op tafel*; of *Zonder woorden*: de klap valt meteen; het kruisje trekt de vraag in en het tafelscherm keert terug zonder klap
- [x] **Death saves: 20 en 1** (DM) — een speler op 0: de knop *20* zet hem op 1 HP zonder Unconscious, de knop *1* zet er twee failures bij *(nagelopen 24 nov 2026: de knop *1* zette de failures van 0 op 2 en de knop *20* bracht hem op 1 HP met Unconscious eraf; de `nat20`-vlag bleef niet aan de deelnemer hangen en de regie noteerde het als *op* mét `nat20: true`. Een losse faal of succes gaat wél naar het tafelscherm maar bewust niet in `regie.doodsstrijd` — daar staan alleen de vier scènes.)*
- [x] **Gevecht** (DM/TAB) — initiatief, beurten, HP, condities met iconen; op de tablet de volledige weergave *(nagelopen 24 nov 2026: starten, schade (28 → 21), een conditie (prone) die blijft staan, de ronde omhoog (1 → 2) en afsluiten — met een verslag in het Logboek. Daarna opgeruimd.)*
- [ ] **Monsters & Encounters** (DM) — statblokken beheren, encounter bouwen, automatisch vullen met de aanwezige spelers
- [x] **Loot** (DM/SP/TAB) — vondsten aanmaken, DC als aantekening, onthullen, claimen, afrollen, uitdelen; op de tablet de kist-animatie; een mimic start het gevecht *(nagelopen 24 nov 2026 met een proefvondst: aanmaken in het venster, onthullen, en de speler las in zijn Boedel "buit! Geld: 1 fl 5 kn (wordt bij afsluiting verdeeld)". Daarna opgeruimd.)*
- [x] **Rust** (DM/SP/TAB) — lange en korte rust, veld of herberg, maanfase in de overlay, d100-gebeurtenis per speler met valuta-token *(nagelopen 24 nov 2026, DM-kant: korte rust 200 voor vier spelers, lange rust zette de HP op max en gaf alle Hit Dice terug; in het veld kostte het niets, in de herberg 2 fl per speler; elke speler kreeg zijn eigen d100-voorval. De maanfase en de overlay blijven handwerk, en er kwam in deze ronde geen voorval met een valuta-token voorbij.)*
- [x] **Hit Dice besteden** (SP) — tijdens een korte rust een Hit Die inzetten; HP en voorraad kloppen daarna *(nagelopen 24 nov 2026: een d6 inzetten gooide 2, telde de Constitution-modifier (+1) erbij en bracht de HP van 20 naar 23; de voorraad ging van 0 naar 1 van de 8 verbruikt. Een korte rust geeft er bewust geen terug, een lange alle.)*
- [ ] **Akte aanmaken** (DM) — nieuwe akte met nummer, titel en optioneel afbeeldingen
- [x] **Akte importeren** (DM) — een `.md` inlezen en controleren of koppen, namen en beelden goed landen
- [ ] **Stap onthullen** (DM/SP) — elk staptype één keer onthullen en bij de speler controleren wat er verschijnt
- [ ] **Encounter starten vanuit de regie** (DM) — stap onthullen start het gevecht met de juiste monsters
- [x] **Initiatief en beurten** (DM) — toevoegen, sorteren, beurt doorgeven, ronde ophogen *(nagelopen 24 nov 2026: drie deelnemers op initiative gesorteerd, ronde 1 → 2)*
- [x] **Condities in gevecht** (DM) — toekennen en weghalen; de iconen kloppen bij speler en tafelscherm *(nagelopen 24 nov 2026: `prone` gezet en teruggelezen op de combatant)*
- [x] **Monster-HP en schade** (DM) — schade uitdelen, monster verslaan, en de kaart bijwerken *(nagelopen 24 nov 2026: `PUT /combat/combatant/:id` bracht Dummy van 28 naar 21, en die schade liep door naar zijn blad in `playerHp`)*
- [x] **Loot na gevecht** (DM) — vondst koppelen aan het gevecht en meteen verdelen
- [x] **Rust met herberg-prijs** (DM/SP) — overnachten in de herberg schrijft de prijs per speler af *(nagelopen 24 nov 2026 — en dit punt viel eerst om: `overnachtingPrijs` stond op `"2"` en `parsePrijs()` las een kaal getal als niets, dus de party sliep gratis terwijl de editor 2,00 toonde. Rechtgezet; nu gaat er 2 fl per speler af, 8 fl voor vier.)*
- [x] **Rustgebeurtenis per speler** (SP) — iedere speler krijgt zijn eigen voorval; het tafelscherm toont de lijst *(nagelopen 24 nov 2026: vier spelers, vier verschillende voorvallen in het antwoord van de lange rust ("Reizende minstreel", "Vreemde paddenstoelen", …). Wat het tafelscherm ervan toont blijft handwerk.)*
- [ ] **Kaartje kiezen bij een gevecht** (DM) — bij Monster én Medestander kun je nu een kaartje kiezen; wie op de kaart als vijand of bondgenoot staat, staat bovenaan
- [x] **SRD-monster in een gevecht** (DM) — in een verse campagne: nieuw gevecht, *+ Monster*, typ "Guard": hij staat in de lijst met "SRD 5.2 · CR 1/8", en na kiezen staat hij in je monsterbibliotheek met AC 16

## Blok 7 — Meesterkamer: sfeer en beheer

- [ ] **Geluiden** (DM/TAB) — bibliotheek, sfeerloop per dienst, emotes, en het moment-geluid bij loot reveal
- [x] **Tafels** (DM) — willekeurige tabellen, weighted rijen, valuta-tokens `{+3kn}`, rollen en het resultaat tonen *(nagelopen 24 nov 2026: tien tafels in de campagne (simple, weighted en combined), een gewogen tafel rolde d100 → 36 → "Potion of Healing", en er staan valuta-tokens in (`{+2kn}` in de rusttabel). Met een proeftafel (d6, 1-3 / 4-6) gaf twaalf worpen alleen regels uit díé tafel, verdeeld 4 om 8. Daarna opgeruimd.)*
- [x] **Dobbelstenen** (ALL) — formules, voordeel en nadeel, de DM-variant, en klikbare dice in spreukteksten *(nagelopen 24 nov 2026: d4 d6 d8 d12 d20 d%, Advantage, Disadvantage en ▶ Formula)*
- [x] **Media** (DM) — bibliotheek met weergavenaam, live berekend gebruik, uploaden via de picker, verwijderen *(nagelopen 24 nov 2026: 1798 bestanden, waarvan 217 ongebruikt — dat getal wordt live berekend)*
- [ ] **Berichten** (DM) — bericht of brief sturen, per speler of party, sjablonen bewaren en hergebruiken, cinematic aanzetten
- [ ] **Instellingen — titel** (DM) — campagnetitel, ondertitel en embleem; ze werken meteen door in kop en landingspagina
- [x] **Instellingen — munten** (DM) — namen hernoemen (gp/sp/cp, plus electrum en platinum); de verhouding blijft 1 : 10 : 100 *(nagelopen 24 nov 2026: vijf velden — `inst-munt-fl/kn/cl/ep/pp` — dus ook electrum en platinum zijn te hernoemen. De verhouding zelf staat vast in de code (1 : 10 : 100) en is dezelfde dag uitvoerig nagemeten bij `parsePrijs`.)*
- [x] **Instellingen — party's** (DM) — aanmaken, hernoemen, verwijderen (met de waarschuwing), en wie er onder *Waarvan actief* meedoet *(nagelopen 24 nov 2026 met een wegwerp-party: aanmaken zet hem meteen in de lijst ("ZZ Proefparty · 0 personages"), het kaartje heeft een Naam-veld, en verwijderen gaf 200. De drie echte party's bleven ongemoeid.)*
- [x] **Party-kaartje** (DM) — klik een party in de lijst; het venster toont naam, groepswachtwoord, **Personages**, **Waarvan actief** en de gedeelde beurs van díé party *(nagelopen 24 nov 2026: het venster toont Naam, Groepswachtwoord, **Personages**, **Waarvan actief** (alleen als er leden zijn) en **Gedeelde beurs** van díé party — met de muntvelden op `beurs-fl-<groepid>`, dus per party apart. Het kopje heet *Waarvan actief*; die naam is op 25 nov 2026 vastgelegd.)*
- [ ] **Gevecht: deelnemer toevoegen** (DM) — het zoekveld is ook het naamveld: kies een monster uit de lijst, óf typ een eigen naam en voeg toe. Het kaartjes-lijstje is een zoekveld geworden, en de kolom heet *Initiative*
- [ ] **Begroeting per dienst** (DM) — herberg, gokhuis en magizoöloog hebben hetzelfde veld: kop *Begroeting*, een tekstvak van twee regels met een voorbeeld erin, en geen uitleg meer eronder of in de kop
- [ ] **Herberg aan een locatiekaartje** (DM) — koppel de herberg aan een locatie; opslaan bewaart het, en het veld toont de naam weer bij het heropenen
- [ ] **Waarschuwing bij dubbele THP** (SPELER) — gebruik een voorwerp met tijdelijke HP terwijl je er al hebt: de vraag zegt hoeveel je al hebt en dat een lagere worp eraan verspild is
- [ ] **Tijdelijke HP via een kaartje** (DM/SPELER) — zet op een voorwerpkaartje onder *healing* een tijdelijke HP (`1d6`) en een status; koppel dat kaartje aan een regel van *Aan de tap*. Bestellen geeft dan die tijdelijke HP en die status, ook als de menuregel zelf niets ingevuld heeft. Hetzelfde kaartje uit de boedel gebruiken doet precies hetzelfde. Twee keer achter elkaar drinken stapelt niet: de hoogste worp blijft staan
- [ ] **Menu-item aan een voorwerpkaartje** (DM) — koppel een regel van *Aan de tap* aan een voorwerpkaartje; de koppeling blijft na opslaan staan, en een getypte naam die geen kaartje is laat het item gewoon tekst
- [x] **Post: afzender** (DM) — één veld: kies een kaartje uit de lijst of typ een naam. Bij een kaartje kan de speler het openen; een losse naam blijft tekst *(nagelopen 24 nov 2026: één veld `#post-afzender` met de hint "Zoek een kaartje, of typ…")*
- [ ] **Post: handschrift** (DM/SPELER) — dezelfde lijst als bij documenten; de brief die de speler krijgt draagt dat handschrift, ook in de verzegelde onthulling
- [ ] **Post: geschiedenis per party** (DM) — eerst de party, daarin de spelers, daarin hun brieven; de open/dicht-stand blijft staan
- [ ] **Waar een bestand gebruikt wordt** (DM) — op een mediakaartje staan de plekken als chips; een kaartje is aanklikbaar en opent meteen. Meer dan twee? Dan opent *+N meer* een venster met de hele lijst
- [ ] **Geluid uit de mediabibliotheek** (DM) — elke geluidsplek (decor, dienst, rust, moment, vast geluid, conditie, beurtgeluid, emote) opent de picker: kies iets wat er al is, of upload ter plekke. Hetzelfde bestand kan op twee plekken hangen zonder het twee keer te uploaden, en het staat onder een leesbare naam in de bibliotheek
- [ ] **Vragen-tab** (DM) — vier keer dezelfde lege stand ("Niets openstaand."), het briefje hoort nu bij Post en Vragen draagt de zandloper
- [ ] **Geluiden: uitlijning** (DM) — in alle drie de tabjes beginnen de knoppen van elke regel op dezelfde plek, ook bij de spelers (kop, beurtgeluid en emotes)
- [ ] **Rust: gebeurtenissen-tabel** (DM) — de kiezer toont nu ook gewone lijsten, niet alleen gewogen tabellen; een lange rust trekt daar een regel uit en een valuta-token erin wordt gewoon verrekend
- [ ] **Rust: indeling** (DM) — *Level omhoog* springt niet meer in (stond binnen de vorige sectie), de opslaanknop draagt zijn naam en de uitleg onder de tabellen is weg
- [x] **Combinatietafel** (DM) — maak een tafel van het soort *Combinatie*, kies twee of meer bestaande tafels als delen; gooien plakt hun uitkomsten achter elkaar. Een oude namengenerator (voor-/achternaam) blijft werken zolang er geen delen gekozen zijn *(nagelopen 24 nov 2026 met drie proeftafels: een *combined* met twee delen gaf "Mila Doorn", "Joris Vlasbaard", "Bram Vlasbaard" — de uitkomsten van zijn delen achter elkaar. Een oude namengenerator met `first`/`last` en zónder delen bleef gewoon werken.)*
- [x] **Tabellen: knoppen** (DM) — Gooien, Bewerken, Verwijderen en Nieuwe tafel staan op één rij met hun naam erbij, en de Namen-sectie is niet hoger dan de rest zolang er geen naam getrokken is *(nagelopen 24 nov 2026: Gooien · Bewerken · Verwijderen dragen hun naam)*
- [ ] **Geluiden: momenten** (DM) — *Loot onthullen* en *Level omhoog* staan onder Vaste geluiden (tabje Standaardgeluiden); bij Decors blijft de rust staan als loop
- [x] **Willekeur** (DM) — een seizoen aanklikken gooit meteen het weer (geen aparte dobbelknop meer); nog eens klikken geeft een nieuwe worp. De naamknoppen dragen hun woord *(nagelopen 24 nov 2026: Lente · Zomer · Herfst · Winter staan er als knop, klikken gooit meteen (de uitslag veranderde) en er is geen losse dobbelknop meer; de naamknoppen heten *Mannennaam* en *Vrouwennaam*.)*
- [x] **Geluiden: drie tabjes** (DM) — Decors (decors, momenten, diensten en facties), Standaardgeluiden (vaste geluiden + alle 36 condities) en Spelers (beurtgeluid + emotes). Wisselen laat een openstaand spelerspaneel staan *(nagelopen 24 nov 2026: Decors · Standaardgeluiden · Spelers)*
- [ ] **Geluiden: rust bij de momenten** (DM) — de drie rustloops staan onder *Momenten*, met een eigen kopje omdat ze lopen in plaats van één keer klinken
- [ ] **Vondst: mimic** (DM) — vink *Dit is een mimic* aan bij een vondst; de app zet zelf een Mimic-gevecht klaar (SRD-statblok, niet in het Bestiarium) en gebruikt daarna steeds dat ene. Onthullen geeft geen buit maar de kist-ontknoping op het tafelscherm en de vraag of het gevecht start
- [ ] **Vondst: worp op een tafel** (DM) — zet bij een voorwerpregel een tafel in plaats van een kaartje; bij het onthullen wordt er gegooid, een valuta-token `{+2kn}` valt weg uit de naam, en komt de uitkomst overeen met een voorwerpkaartje dan wordt dat gekoppeld. Een regel mét kaartje kan geen tafel krijgen en omgekeerd
- [ ] **Vondst kopiëren** (DM) — *of kopieer een bestaande* bij Vondsten neemt DC, goud en voorwerpen over, maar niet waar hij ligt. Sjablonen zijn vervallen; wat er nog staat is met *Gebruiken* om te zetten
- [x] **Vondst bewerken in een venster** (DM) — *Nieuwe vondst* en het potlood openen een venster (met het boekje naast het kruisje), zodat de lijst met vondsten eronder blijft staan; opslaan en annuleren sluiten het *(nagelopen 24 nov 2026: velden Naam · Check · Dungeon · Vast bedrag · Of gerold, met Opslaan)*
- [x] **Vondst: goud** (DM) — *Vast bedrag* en *Of gerold* sluiten elkaar uit: vul je het ene, dan gaat het andere op slot en leeg. Een bereik is één veld (`2-5` of `2,34-8,10`) en wordt pas bij het onthullen gegooid *(nagelopen 24 nov 2026: een vast bedrag van 5 zet het gerolde veld meteen op slot; de placeholder zegt "2-5 of 2,34-8,10")*
- [ ] **Statblok van een kaartje** (DM) — open in Monsters een wezen met de pil *van kaartje*: er staat een melding met een knop naar dat kaartje, de velden zijn leesbaar maar vast, *Toon in Bestiarium* ontbreekt (hij staat al onder Personages) en alleen de roddel is te bewerken en te bewaren
- [ ] **Focuspunt bij een wezen** (DM) — upload of kies een portret in de monster-editor: onder de knoppen staat dezelfde focuskiezer als bij een kaartje, met previews *Tegel* (staand) en *Portret* (rond). Sleep het kruisje: het bewaart meteen, zonder op Opslaan te drukken, en de tegel in het Bestiarium staat op dat punt. Kies een ándere plaat → het kruisje staat weer in het midden
- [ ] **Hetzelfde focuspunt voor de speler** (SP) — zet een wezen op kennisniveau *Naam* en kijk als speler in het Bestiarium: de tegel toont dezelfde uitsnede als bij de DM (het statblok blijft dicht)
- [ ] **Preview = uitsnede** (DM) — bij een kaartje, een spreuk en een vaardigheid is de preview naast de focuskiezer staand (3/4), net als de tegel waar de plaat in terechtkomt; niet het liggende strookje van vóór de tegels
- [ ] **Monsterbouwer** (DM) — Size/Type/Alignment, AC/HP/Speed en CR/XP staan met hun labels bóven de velden en eindigen op één lijn; de grijze voorbeelden bevatten geen opmaaktekens meer, en Reactions en Legendary hebben er nu ook een. Beschrijving zegt *Korte beschrijving*, de roddel *Een observatie over dit wezen*, en de knoppen onderaan dragen hun naam
- [ ] **Encounter verwijderen** (DM) — in de lijst zelf, met een vraag die zegt waar het gevecht aan hangt (akte, dungeonkamer, vondst) en dat die koppeling vervalt
- [x] **Thema's** (DM) — het heet *Thema*, en er zijn er dertien: de negen oude plus Moeras, Storm, Nacht en Gewijde grond, elk met eigen deeltjes op het canvas *(nagelopen 24 nov 2026: dertien, met Moeras, Storm, Nacht en Gewijde grond erbij; het veld heet Thema)*
- [x] **Geen speler toevoegen** (DM) — de soortenlijst kent alleen nog Tegenstander, Summon, Medestander en Huisdieren. De party staat er vanzelf in zolang het gevecht niet gestart is; haal je er iemand uit, dan blijft hij eruit tot je op *Opnieuw beginnen* drukt *(nagelopen 24 nov 2026: "speler" staat niet in de lijst)*
- [x] **Opnieuw beginnen** (DM) — staat naast *Start gevecht*, met tekst op beide knoppen. De vraag zegt wat er gebeurt: iedereen eruit, de party er weer in met huidige HP, en wie vanavond niet meespeelt blijft weg *(nagelopen 24 nov 2026: beide knoppen dragen hun tekst)*
- [ ] **Campagnekaartjes lijnen uit** (BEHEER) — bij elke campagne staan *Openen* en de knop of melding ernaast op dezelfde plek, ook bij de campagne die standaard is
- [ ] **Kanten in het gevecht** (DM) — elke deelnemer draagt een gekleurde balk, een icoon en het woord: speler/medestander/summon aan jouw kant (blauw), tegenstander aan de overkant (rood). De kleuren zijn die van het canvas-thema van dít gevecht, dus de lijst en het tafelscherm zeggen hetzelfde. In de encounter-editor krijgt elke monsterregel dezelfde streep in de kleur van de overkant
- [x] **Deelnemer-soorten** (DM) — de lijst zegt *Tegenstander* (niet Monster), en Summon heeft nu hetzelfde zoekveld voor een statblok als Tegenstander en Medestander *(nagelopen 24 nov 2026: Tegenstander · Summon · Medestander · Huisdieren)*
- [x] **Monsterlijst** (DM) — twintig per pagina in plaats van vijf, en het filter zegt *Alle akten* *(nagelopen 24 nov 2026: het filter zegt "Alle akten"; het aantal per pagina niet geteld)*
- [ ] **Encounter bewerken** (DM) — geen backdrop meer (ook niet achter een lopend gevecht), negen canvas-thema's waarvan er altijd één geldt, en **Buit** wijst naar een vondst uit de Loot-tab
- [ ] **Buit uit een gevecht** (DM) — koppel een vondst aan een encounter, start het gevecht, klik op buit verdelen: de vondst komt als verdeling te voorschijn, inclusief relikwiemunten, en staat daarna als onthuld te boek
- [x] **Subtab-balken zijn gelijk** (DM) — Gevecht, Diensten en Instellingen dragen dezelfde balk: icoon mét label, en het boekje van het blok waar het over gaat. De dienstnamen zijn generiek (Gokhuis, Detective, Waarzegger), niet de namen die Grisburgh eraan gaf *(nagelopen 24 nov 2026: Gevecht 3, Diensten 10 en Instellingen 3 knoppen, alle drie icoon mét label)*
- [x] **Party-kaartje: koppelen** (DM) — typ een naam bij *Personage koppelen*; hij verschijnt als lid en staat daarna ook onder *Waarvan actief* *(nagelopen 24 nov 2026: ZZ Proefheld gekoppeld via het veld *Personage koppelen…*; hij stond daarna als chip in het kaartje en droeg `data.groep` van die party.)*
- [x] **Party-kaartje: losmaken** (DM) — kruisje bij een lid; de vraag noemt het aantal voorwerpkaartjes op zijn naam én wat er bij de party blijft staan. Na losmaken hoort hij bij geen party en ziet hij niets meer van de campagne *(nagelopen 24 nov 2026: het kruisje vroeg "ZZ Proefheld losmaken van ZZ Proefparty? Hij houdt zijn eigen blad, boedelregels en beurs, maar hoort daarna bij géén party — en ziet dus niets meer van deze campagne. Wat bij ZZ Proefparty blijft staan: · 1 voorwerpkaartje op zijn naam (2 stuks) · wat de party weet". Daarna stond `data.groep` leeg.)*
- [x] **Party-kaartje: wachtwoord** (DM) — een wachtwoord zetten sluit het slotje op de regel in de lijst; leeg opslaan haalt het weg *(nagelopen 24 nov 2026: een wachtwoord zetten gaf `hasPassword: true` en sloot het slotje in de lijst; leeg opslaan zette hem weer op `false`.)*
- [x] **Gedeelde beurs per party** (DM) — de beurs staat in het kaartje van elke party zelf; aanzetten of bijwerken raakt alleen díé party en de andere party's merken er niets van *(herschreven 24 nov 2026: het punt beschreef nog een lijst van álle party's onder elkaar in Instellingen. Sinds de party-kaartjes hoort de beurs bij de party waar hij over gaat. Nagemeten op een wegwerp-party: aan, 12 fl 5 kn, weer uit — en de drie echte party's stonden er voor en na byte-voor-byte hetzelfde bij.)*
- [x] **Instellingen: drie tabjes** (DM) — Campagne, Party's en Beheer; wisselen laat wat je net typte staan, en opslaan bewaart ook de velden van de tabjes die je niet open hebt (embleem, app-icoon en Naslag elders blijven staan) *(nagelopen 24 nov 2026: Campagne · Party's · Beheer)*
- [x] **Hulpknoppen in Instellingen** (DM) — elke sectie (campagne, party's, beurs, beheer, level omhoog, Spotify) heeft een boekje, en er staat geen grijze uitlegregel meer onder een veld *(nagelopen 24 nov 2026: zeventien boekjes op het scherm)*
- [x] **App-icoon versus embleem** (DM) — de hulptekst bij *Campagne* legt het verschil uit; het embleem verschijnt in de kop, het app-icoon op het beginscherm na opnieuw toevoegen *(nagelopen 24 nov 2026: beide velden staan er (`inst-embleem` en `inst-appicon`) en de hulptekst bij Campagne legt het verschil uit. Wat het besturingssysteem na opnieuw toevoegen op het beginscherm zet, blijft handwerk.)*
- [x] **Level omhoog: de woorden** (DM/SPELER) — Instellingen zegt *XP* en *Milestone*, en de drie HP-manieren heten Gemiddelde, Gooien in de app en Zelf gooien — bij de DM én in het level-up-venster van de speler *(nagelopen 24 nov 2026 bij de DM: Instellingen zegt *XP* en *Milestone* en nergens "ervaringspunten" of "mijlpaal"; de drie HP-manieren heten Gemiddelde, Gooien in de app en Zelf gooien. Het level-up-venster van de speler is niet meegemeten.)*
- [ ] **Level omhoog staat onderaan de Rust-tab** (DM) — onder *Sfeer & gebeurtenissen*, en de uitleg staat in het boekje in plaats van onder de knoppen
- [x] **Loot-icoon** (DM) — de knop in de zijbalk en de kop van het tabblad dragen hetzelfde icoon (de kluis) *(nagelopen 24 nov 2026: allebei de kluis — ze stonden op het muntje en dat betekent elders geld)*
- [x] **Willekeur: seizoensknoppen** (DM) — het gekozen seizoen is een gewone gouden knop en leesbaar op het perkament; onder *Namen* staat één scheidingslijn, geen dubbele *(nagelopen 24 nov 2026: Lente · Zomer · Herfst · Winter als knop, geen aparte dobbelknop meer)*
- [ ] **Instellingen — modules** (BEHEER) — per campagne aan en uit; uit betekent weg uit de zijbalk, de Meesterkamer én bij de spelers
- [ ] **Instellingen — wereld** (DM) — verhuisd naar Diensten → Toegang
- [x] **Instellingen — gedeelde beurs** (DM) — aanzetten, saldo bijwerken, uitzetten; de spelers zien het verschil in hun beurs *(nagelopen 24 nov 2026 — **hier zat een echte fout**, zie het verslag hieronder. Na de reparatie: één klik zet de beurs aan, er verschijnen drie muntvelden, *Bijwerken* bewaart 12 fl 5 kn met de melding "✓ Saldo bijgewerkt", en nog een klik zet hem weer uit.)*
- [ ] **Campagnes** (BEHEER) — lijst, aanmaken met wachtwoord, openen, en aanwijzen als standaard
- [ ] **Instellingen — één opslaanknop** (DM) — campagne, munten en beheer in één keer; party's bewaren zichzelf
- [ ] **Instellingen — beheerblok** (DM) — DM-wachtwoord, openingspagina, tafelscherm, campagnes en modules
- [ ] **Electrum & platinum** (DM) — "2 pp" en "3 ep" in prijzen, loot en tabeltokens worden omgerekend
- [ ] **Sheets in de backup** — `<datum>/<campagne>/sheets/<party>.html` naast de datakopie
- [ ] **Campagne aanmaken** (BEHEER) — met DM-wachtwoord in één keer; daarna *Openen* en inloggen
- [ ] **Wachtwoord per campagne** (BEHEER) — veld op het campagnekaartje, slotje verandert mee
- [ ] **Ctrl+S in Instellingen** (DM) — slaat op zolang het paneel in beeld is; Enter in een veld ook
- [ ] **Geluid uploaden** (DM) — bestand toevoegen aan de bibliotheek, hernoemen, afspelen en verwijderen
- [ ] **Emote versturen** (DM) — een emote klinkt bij de spelers en op het tafelscherm
- [ ] **Tafel maken en rollen** (DM) — nieuwe tabel met gewichten, rollen, en het resultaat delen
- [ ] **Naamgenerator** (DM) — namen trekken uit een tabel
- [ ] **Sjabloon voor een bericht** (DM) — bewaren, hergebruiken en verwijderen
- [ ] **Instellingen — embleem** (DM) — kiezen, wissen, en controleren op landingspagina én in de kop
- [ ] **Instellingen — openingspagina** (DM) — de campagne uit het overzicht halen en terugzetten
- [ ] **Instellingen — Ctrl+S** (DM) — sneltoets slaat op zolang het paneel in beeld is; Enter in een veld ook
- [ ] **Helpteksten in de Meesterkamer** (DM) — de uitleg per DM-tab openen en bewerken
- [ ] **Koppelen** (DM) — Instellingen → Muziek: client-id invullen, *Koppelen met Spotify*, toestemming geven. Je komt terug in de campagne met een melding "Spotify gekoppeld als …"; het adres in de balk bevat daarna geen `?code=` meer
- [ ] **Zoeken en toevoegen** (DM) — Aktes → regie-script → muzieknoot: typ een titel, kies een resultaat. De stap staat in het script met naam en artiest, en met "— herhalen" als je dat vinkje aan had
- [ ] **Starten tijdens het spelen** (DM) — muzieknoot in de regie-balk: de muziek begint op het gekozen apparaat. Nog een keer klikken start 'm opnieuw
- [ ] **Geen Spotify open** (DM) — zet alles uit en klik de stap aan: je krijgt "Geen actief Spotify-apparaat gevonden", geen stille mislukking
- [ ] **Herhalen** (DM) — een stap met herhalen blijft doorspelen; zonder herhaling stopt hij na het nummer

## Blok 8 — Tafelscherm en realtime

`public/js/socket-client.js` · `app.js` (`_isDisplayMode`)

- [ ] **Sfeerscherm** (TAB) — campagnetitel en ondertitel, embers, terugval naar idle na een tijd zonder presentatie
- [ ] **Beeld tonen** (DM→TAB) — de DM stuurt een afbeelding naar de tablet, met effect; sluiten brengt hem terug naar idle
- [ ] **Brief op de tablet** (TAB) — de brief verschijnt verzegeld, iemand tikt op het zegel en hij vouwt open
- [ ] **Rust op de tablet** (TAB) — party-brede variant zonder per-speler-knoppen
- [ ] **Gevecht op de tablet** (TAB) — volledige weergave, nooit geminimaliseerd
- [ ] **Live-updates** (ALL) — entiteit, archief, missies, HP, boedel en geld komen binnen zonder herladen
- [ ] **Geluid** (TAB) — sfeerloop wisselt per sectie, emotes klinken, en de reveal-klank speelt bij loot
- [ ] **Terug uit tafelscherm** (TAB) — kruisje brengt je terug in je eigen DM-scherm, zonder opnieuw inloggen
- [ ] **Geen dobbelknop op tafel** (TAB) — d20 en het paneel blijven daar verborgen
- [ ] **Tafelscherm aanzetten en terug** (DM/TAB) — knop in de balk zet dit scherm om; het kruisje brengt je terug zonder opnieuw inloggen
- [ ] **Sfeer wisselen** (DM/TAB) — sfeerkeuze verandert de embers en de achtergrond
- [ ] **Effecten** (DM/TAB) — bliksem, windvlaag en duister; let erop dat ze tijdens een gevecht (nog) niet zichtbaar zijn — zie `docs/tafelscherm-effecten.md`
- [x] **Gevecht op tafel zonder cijfers** (TAB) — start een gevecht en zet
      daarna pas `?display=1` aan: op de tokens staan geen HP-getallen en geen
      AC van monsters die de party niet bestudeerd heeft, ook niet direct na het
      aanzetten. *Allebei de wegen zijn gezeefd en bewaakt: `GET /combat?tafel=1`
      en, over de socket, `_zendCombat` — die een tafelscherm herkent **aan de
      room, niet aan de rol** (het is immers als DM ingelogd). Zie
      `tests/tafelscherm-sessie.test.js`. Op beeld bevestigd: de strook onderaan
      zegt "zwaar gewond" en "ongedeerd", geen getallen.*
- [x] **Kist na herladen** (TAB) — onthul een vondst, herlaad het tafelscherm
      halverwege het claimen: de kist staat er weer. *Nagemeten: overlay over het
      hele scherm, gesloten kist met "Tik om te openen", buit nog niet zichtbaar.
      Let op: dit wérkte via `?display=1`, maar níét via een gewone herlaadbeurt
      — zie hieronder.*
- [ ] **Onthulling en brief tegelijk** (DM→SP) — onthul een kaartje en stuur meteen een verzegelde brief: de brief ligt bovenop en het zegel is aan te tikken
- [ ] **Level gegund** (DM→SP) — gun een speler een level terwijl hij zijn Personage-tab open heeft: de balk *Je mag een level omhoog* verschijnt zonder herladen, met een melding die het venster opent
- [ ] **Buit bijgeschreven** (SP) — sluit een verdeling met alleen geld: de melding noemt het hele bedrag met de muntnamen ("4 Silver · 2 Copper"), en de speler las eerder *Er is buit!* — geen "Alle items zijn verdeeld" als er nooit een voorwerp in zat
- [ ] **Gevechtsbalk op de telefoon** (SP) — met je beurt aan zet staat *Jij bent aan zet* op één regel naast de ronde
- [ ] **Wifi even weg** (SP) — zet een telefoon even offline, onthul intussen een kaartje en gun een level; zodra hij terug is staat de naam erbij en de level-upbalk erop, zonder verversen
- [x] **Een beurs in de min** (SP) — een schuld toont **één** minteken vooraan:
      "−3 Florinde · 6 Knaker · 8 Centeling", niet drie losse mintekens. Geldt in
      de Boedel, in een winkel en in de korte pil. *Let op: je kunt een negatieve
      beurs niet **instellen** — `PATCH /party-currency` en `/player-currency`
      klemmen op nul. Hij ontstaat alleen door meer uit te geven dan er in zit
      (`_deductCurrency` klemt bewust niet: dat is de woekeraar).*
- [ ] **Buit op een beurs in de min** (DM/SP) — verdeel buit over een speler die
      rood staat: hij krijgt precies zijn aandeel erbij, dus de schuld slinkt met
      dat bedrag
- [ ] **Tablet na herstart** (TAB) — server herstarten en kijken of de tablet ingelogd blijft en zijn kamer terugvindt
- [ ] **Rage op de tablet** (TAB) — een speler gaat in Rage: het tafelscherm wordt rood, drie klauwsporen trekken over het beeld, het portret en *RAGE* slaan in, en daarna blijft linksonder een merkteken staan tot de Rage dooft; de andere spelers krijgen een melding, niet de brul zelf
- [ ] **Klassekrachten op de tablet** (TAB) — elke kracht heeft een eigen moment: stralen bij Cleric en Paladin, golven bij Bard en Druid, snelheidslijnen bij Action Surge, inkt bij de Monk, een vizier bij de Ranger, een haal bij de Rogue, een tovercirkel bij Wizard/Sorcerer/Artificer en stralen eldritch-licht bij de Warlock; een gerolde uitkomst telt op in beeld, en een toestand laat linksonder een merkteken achter
- [ ] **Wat voorafging** (DM/TAB) — open een akte, druk in de regie-balk op *Terugblik* en kies *Op het tafelscherm*; de tablet speelt het laatste zichtbare verslag af als trailer (titel, akte, tekst woord voor woord over de beelden, citaat, wie je ontmoette, "gaat het verder") en gaat daarna vanzelf terug naar sfeer
- [x] **Wat voorafging: alleen wat de party kent** (DM) — zet het nieuwste
      verslag op verborgen en een personage uit dat verslag op verborgen; de
      terugblik pakt het verslag dáárvoor, en het verborgen personage staat niet
      bij *Wie u ontmoette* — ook niet als zijn naam in de tekst staat.
      *Nagerekend op de echte campagne (25 nov 2026) in plaats van door te
      klikken: dezelfde akte geeft de ene party drie gezichten en de andere één,
      en dat verschil klopt precies met de zichtbaarheid van die kaartjes
      (de god staat `visible` bij de ene, `hidden` bij de andere). De
      kiezerslijst verschilt 30 tegen 12, en dat komt van de zeven aktes die
      voor de tweede party dicht staan. Van de drie beelden op dat verslag is er
      nul onthuld, en er gaat ook nul mee.*
- [ ] **Wat voorafging: bediening** (TAB) — tikken springt naar het volgende shot, Escape sluit, en de monitorknop in de regie-balk breekt een lopende terugblik af; *Zelf bekijken* speelt hem alleen op het DM-scherm, met *Voorbeeld* linksboven
- [x] **Gevecht: de opening** (TAB) — start een gevecht: het tafelscherm toont
      *Roll Initiative* met balken boven en onder, de party komt van links, de
      vijanden van rechts (gelijke namen samen als ×3), een streep met *tegen*
      ertussen; de naam van de encounter staat er nergens; tikken sluit hem.
      *Nagemeten in een wegwerpkopie (25 nov 2026): titel "Roll Initiative",
      party op x 64 en vijand op x 924, twee Wolven samen als "×2", twee balken,
      en "Wolvenaanval" komt nergens in beeld.*
- [x] **Gevecht: de opening met een lair** (TAB) — heeft het gevecht Lair
      Actions, dan staat er **Lair Action** in de opening. *Nagemeten met een
      lair op de Wolvenaanval: de regel staat er, binnen beeld, en de
      lairregels zélf lekken niet — die kiest de DM pas tijdens het gevecht.
      Stond eerst als "De plek zelf vecht mee"; op verzoek van de DM de gewone
      PHB-term, zoals de afspraak ook zegt.*
- [x] **Gevecht: een nieuwe ronde** (TAB) — ga naar ronde 2: het beeld dimt,
      *RONDE 2* schuift in, en eronder staat een regel van de verteller; breng
      de party op lage HP en de regel van de volgende ronde zegt *De party
      wankelt*. *De aankondiging staat drie seconden op het **canvas** en in
      geen enkele DOM — die vang je niet betrouwbaar met een foto na een
      opstart van zeventien seconden. De rondewissel en de vage HP-labels zijn
      wél op beeld nagekeken; de regels van de verteller staan nu in
      `tests/verteller.test.js`.*
- [ ] **Gevecht: de camera** (TAB/DM) — bij een beurtwissel zoomt het tafelscherm kort in op wie aan zet is en daarna weer uit, zonder kale rand; op het DM-scherm beweegt er niets
- [x] **Gevecht: death saves — de rand en de hartslag** (TAB) — ligt er iemand
      op 0, dan wordt de rand van het scherm rood met een hartslag, en die gaat
      **trager** naarmate het slechter gaat. *Nagemeten: 1050 ms bij nul
      failures, 1400 bij één, 1900 bij twee, en bij drie verdwijnt hij — dan is
      hij niet meer aan het sterven.* En sinds vandaag ook op een scherm dat
      **midden in het gevecht opstart**; zie hieronder.
- [ ] **Gevecht: death saves — de momenten** (TAB) — *<naam> valt* met zes lege
      bolletjes, een mislukte worp vult een rood bolletje, *20* geeft een
      lichtflits en *Natural 20*, en drie failures maakt het beeld grijs met
      *<naam> is gevallen*. *Nog te doen: dat zijn doorlopende momenten van een
      paar seconden op het canvas — zelfde probleem als de verteller.*
- [ ] **Genadeslagen in het Logboek** (SP/DM): na een gevecht met twee beschrijvingen staat *Genadeslagen 2* onder de aktes; tik erop en je leest ze, de nieuwste eerst, met wie het deed en tegen wie. Een speler van een andere party ziet ze niet; zonder een enkele beschrijving staat de regel er niet
- [ ] **Gevecht: de afloop** (TAB/DM) — beëindig een gevecht met een beschrijving en een Natural 20 erin: het tafelscherm toont *Overwinning*, rondes en minuten, wie er tegenover stond, de beschrijving als citaat en *stond op met een Natural 20*; tikken sluit hem; het verslag in het Logboek heeft dezelfde citaat en regel
- [ ] **Gevecht: eigen klanken** (TAB) — hang bij Geluiden → Momenten een bestand aan *Roll Initiative* en aan *How do you want to do this?*; de opening en de klap spelen dat bestand in plaats van de gemaakte klank
- [ ] **Wat voorafging: muziek** (TAB) — zonder instelling een lage drone met een dreun bij de titel; hang je bij Geluiden → Momenten → *Terugblik* een bestand, dan zwelt dát aan en sterft het weg aan het eind
- [ ] **Uitloggen houdt de cijfers niet vast** (SP) — log als speler uit, laat het tabblad open, en start als DM een gevecht: in de netwerktab staat bij de monsters geen `hp` of `maxHp`
- [ ] **Gelijke beurt op het tafelscherm** (TAB) — zet vier spelers op dezelfde initiative: de kop met hun namen past, "Ronde 1" staat op één regel
- [ ] **Tafelscherm als speler** (TAB) — zet *Geluid uit* op het tafelscherm, ververs de tablet en tik er één keer op: het meldt zich als apparaat en de muziek komt daar uit

## Blok 9 — Uitvoer en onderhoud

- [x] **Character sheets** (DM) — één personage en de hele party; print naar pdf en vergelijk het aantal pagina's met het laatste "blad X van Y"
- [x] **Sheets-triggers** (DM) — knop in de Aktes-tabkop, scroll-icoon in de regie-balk, en de herinnering na het pauzeren
- [x] **Export / campagneboek** (DM) — beide downloads openen en steekproefsgewijs controleren of de inhoud klopt *(nagelopen 24 nov 2026: er is er nog **één**. Het campagneboek geeft 200 en 35 MB HTML; de snapshot-export is op 14 okt 2026 verwijderd, dus "beide downloads" klopt niet meer.)*
- [ ] **Tunnel** (DM) — cloudflared starten en stoppen, de url delen en zien dat hij werkt
- [x] **Backups** — nachtelijke snapshot op de server, ophalen op de laptop, en één bestand terugzetten
- [x] **Media-opruiming** — ongebruikte bestanden vinden en verwijderen zonder dat er iets kapot gaat
- [x] **Sheets van één personage** (DM) — openen vanuit het kaartje; alle blokken staan er en de voettekst klopt
- [x] **Sheets met lange teksten** (DM) — een personage met veel spreuken en features: de paginering moet kloppen
- [x] **Backup terugzetten** (DM) — één JSON terugzetten uit een snapshot en controleren dat de app het oppakt
- [x] **Sheets in de backup** (DM) — `sheets/<party>.html` uit de nachtelijke snapshot openen in een browser *(nagelopen 24 nov 2026 op de server: `2026-11-24/grisburgh/sheets/` met drie party's, echte HTML met de personages en "blad X van Y")*

## Blok 10 — Meerdere campagnes

- [x] **Isolatie** (BEHEER) — als DM van A niets van B kunnen lezen of schrijven (`tests/campagne-isolatie.test.js`, 16 tests) *(bewaakt door `tests/campagne-isolatie.test.js`; de hele suite draait groen, 1015 toetsen)*
- [x] **Modules** — startset klopt voor een verse campagne; uitgezet is echt weg, ook bij de spelers
- [x] **Bronteksten** — kale spreuken en features buiten de beheercampagne; eigen tekst blijft van de DM
- [ ] **Generiek** — geen Grisburgh-kaart, -munten, -naam, -embleem of -dienstnamen in een tweede campagne
- [x] **Beheer** — `/campaigns` en de modules alleen voor de beheerder
- [x] **Vreemde campagne = bezoeker** (BEHEER) — open `/andere-campagne` als DM: je krijgt haar landingspagina, niet je eigen scherm met haar naam
- [ ] **Nieuwe campagne opzetten** (BEHEER) — aanmaken met wachtwoord, openen, inloggen, en de eerste party en personage maken
- [x] **Bronteksten van een tweede campagne** (BEHEER) — spreuken en features komen kaal binnen; de eigen tekst van die DM blijft
- [x] **Wachtwoord van een andere campagne** (BEHEER) — zetten vanaf het campagnekaartje en er daarna mee inloggen
- [x] **Twintig keer mis** (ALL) — tik twintig keer een fout wachtwoord op de landingspagina: de volgende poging (ook een goede) zegt "Te veel mislukte pogingen"; een ander apparaat aan tafel kan gewoon inloggen. Draai je zonder Caddy ervoor, dan geldt het voor iedereen op hetzelfde adres
- [x] **Verborgen bestanden** (SP) — zet een document met een pdf-scan op verborgen, kopieer als DM het adres van het bestand en open het als speler: *Niet gevonden*. Onthul het document en het opent. Een portret dat óók aan een gekend kaartje hangt blijft gewoon zichtbaar, en aktebanners en logboekbeelden verdwijnen niet
- [ ] **Wizard na het inloggen** (DM) — maak een nieuwe campagne, log in via de landingspagina zonder te herladen: de opstartwizard staat er meteen
- [ ] **Class in de wizard** (DM) — tik in de wizard "rogue" als class; op het blad van dat personage staat de keuzelijst op *Rogue*
- [ ] **Wizard dichtdoen** (DM) — open de wizard in een lege campagne en druk Escape (of het kruisje): hij is weg en komt bij de volgende inlog niet terug
- [ ] **Wizardvolgorde** (DM) — zet bij *Wat heeft jouw campagne nodig?* de Tempels aan: de volgende stap vraagt ook hoe de tempel heet
- [ ] **HP in de wizard** (DM) — vul bij het eerste personage Max HP 17 in: op zijn blad staat 17/17
- [ ] **Adres van een campagne** (BEHEER) — tik bij *Nieuwe campagne* als naam "Het Zoute Moeras": het adres wordt `het-zoute-moeras`
- [x] **Spotify-token** (SP) — open als speler `/api/spotify/token?campagne=<id>` in de adresbalk: 403, ook als Spotify gekoppeld is; het tafelscherm (DM-login) speelt gewoon af *(nagelopen 24 nov 2026: als speler geeft `/api/spotify/token?campagne=grisburgh` een 403)*
- [ ] **Helpteksten afschermen** (BEHEER) — nog te bouwen: een tweede DM hoort de uitleg niet te kunnen herschrijven (`docs/todo.md`)

---

### Muziek (Spotify)


### Bladeren met vegen en pijltjes


## Bevindingen

Per bevinding: waar, wat, en of het opgelost is. Nieuwe regels onderaan.

| # | Blok | Wat | Status |
|---|---|---|---|
| 1 | 1 | Geen keuzepagina: het kale domein stuurde meteen door naar Grisburgh, dus een tweede campagne was alleen via een getypt pad te bereiken | opgelost — overzicht op `/`, met opt-out per campagne; `?display=1` stuurt nog door |
| 2 | 1 | De spelersknop rechtsboven gooide je zonder waarschuwing terug naar de landingspagina | opgelost — vraagt eerst, en logt daarna ook echt uit |
| 3 | 1 | `/prewett` toonde titel, ondertitel en embleem van Grisburgh, en de portretten laadden niet | opgelost — elk API-verzoek noemt zijn campagne (`metCampagne()` in `api.js`), ook bij `fileUrl`/`thumbUrl` |
| 4 | 1 | Het embleem zat als vast pad in `index.html` | opgelost — `meta.embleem` met mediakiezer; geen embleem = geen plaatje |
| 5 | 1 | Geen weg terug naar de campagnekeuze | opgelost — link onder het wachtwoordveld |
| 6 | 1 | Een fractie van een seconde schemert de app door voordat de landing eroverheen valt | opgelost — `body.boot` houdt alles behalve de landing onzichtbaar tot init() weet wie er kijkt |
| 7 | 1 | De weg terug naar de campagnekeuze stond naast het wachtwoordveld, in de weg van de enige handeling die daar telt | opgelost — linksboven |
| 8 | 4 | Een speler naar een andere party verplaatsen kon zonder waarschuwing, terwijl voorwerpbezit en onthulde geheimen achterblijven | opgelost — de editor vraagt eerst en noemt het aantal voorwerpkaartjes (`GET /characters/:id/verhuis-info`) |
| 9 | 7 | Instellingen opende als enige in de Meesterkamer als venster over de rest heen, niet als tab | opgelost — gewone tab met vaste tabkop; het tandwiel bovenaan schakelt ernaartoe |
| 10 | 1 | Ondertitel en voetnoot op de keuzepagina waren overbodig | opgelost — weg |
| 11 | 1 | De pijl naar de tweede party viel niet op | opgelost — vol goud, groter, met gloed en rustige pulse |
| 12 | 1 | Spelers tikten hun wachtwoord in het DM-veld; de Verder-knop was overbodig | opgelost — veld naar rechtsboven met label "Dungeon Master", knop weg, Enter volstaat |
| 13 | 1 | "Wachtwoord voor 2…" — 2 is de partynaam, dat las als een raadsel | opgelost — "Wachtwoord van party 2…", en de DM-ingang verdwijnt zolang die prompt open staat |
| 14 | 7 | Instellingen had een opslaanknop per blok, uitleg die niemand nodig had, en campagnes prominent in beeld | opgelost — één opslaanknop, uitleg naar hover, nieuw blok *Beheer* met DM-wachtwoord, openingspagina, tafelscherm en (ingeklapt) campagnes + modules |
| 15 | 5 | Wereld-instellingen ("de stad verlaten") stonden bij Instellingen | opgelost — verhuisd naar Diensten → Toegang |
| 16 | 7 | Gedeelde beurs: knop zonder tekst, bedragen met FL/KN/CL-afkortingen | opgelost — knop zegt wat hij doet, velden dragen de muntnamen van de campagne |
| 17 | 7 | Geen spatie tussen icoon en tekst in knoppen | opgelost — `.dm-btn { gap: 6px }`; `inline-flex` slikte de spatie op |
| 18 | 9 | De backup bevatte geen character sheets | opgelost — `scripts/sheets-bewaren.js` schrijft ze per party als HTML mee |
| 19 | 7 | Electrum en platinum ontbraken | opgelost — `ep` (5 zilver) en `pp` (10 goud) worden bij invoer omgerekend; kommanotatie blijft |
| 20 | 1 | `?display=1` zette elk bezoekend scherm in tabletmodus, zonder inloggen — en dat bleef hangen in localStorage | opgelost — de vlag wordt pas ingelost als er een sessie is (DM of speler) |
| 21 | 8 | Terug uit tafelscherm vroeg opnieuw inloggen | opgelost — je keert terug naar je eigen scherm, `?display=1` gaat uit de URL |
| 22 | 1 | De kopbalk klapt niet in en de items vallen over elkaar (o.a. na terugkeer uit tafelscherm) | opgelost — de kop werd gemeten vóórdat Cinzel geladen was, dus paste alles "net"; nu opnieuw meten bij `fonts.ready`, na 400 ms en bij `pageshow` |
| 23 | 1 | Na uitloggen als speler was de DM-ingang verdwenen | opgelost — een verse landing zet hem terug (dichtgeklapt), en het onthouden groepswachtwoord wordt bij uitloggen gewist |
| 24 | 8 | De dobbelknop stond op het tafelscherm (sinds de tablet als DM inlogt) | opgelost — beide varianten en het paneel blijven daar verborgen |
| 25 | 7 | Een nieuwe campagne "activeren" veranderde niets: je bleef in Grisburgh | opgelost — knop *Openen* (naar `/naam`), en "Als standaard" heet nu wat het is: waar het kale domein landt. Aanmaken vraagt meteen een DM-wachtwoord, anders kun je er niet in |
| 26 | 10 | Ook via *Openen* bleef je in Grisburgh: je sessie won van het pad | opgelost — het pad (`?campagne=`) bepaalt de campagne, de sessie alleen je rol. In een vreemde campagne ben je bezoeker en log je opnieuw in (`sessieHoortHier()`, zestiende isolatietest) |
| 27 | 1 | Een andere campagne standaard maken sloot je buiten Grisburgh: het serverwachtwoord hing aan de *actieve* campagne | opgelost — het hangt nu aan `config.beheerCampagne`, die vastligt. Zelfde fout zat in de regel die leegmaken toestond |
| 28 | 8 | Een socket zonder sessie kon zich met `player:register` als elk personage melden en ontving daarna zijn privéberichten en brieven — en de echte speler niet meer (review 6 nov) | opgelost — alleen het personage van je eigen sessie, na een `session.reload()`; `tests/review-lekken.test.js` |
| 29 | 7 | `GET /spotify/token` gaf het toegangstoken van de DM aan elke ingelogde speler, met e-mail- en accountscope erin (review 6 nov) | opgelost — token en tafelapparaat alleen voor de DM; het tafelscherm is een DM-login |
| 30 | 2 | `links` van een zichtbaar kaartje noemde verborgen kaartjes bij naam; een handmatige verbinding wordt vanzelf tweezijdig, dus koppel je een verborgen NPC aan de herberg, dan staat hij in de netwerktab van elke speler (review 6 nov) | opgelost — `_linksVoorSpeler()` in `filterEntityForPlayer`; een naam zonder kaartje blijft staan |
| 31 | 4 | Charges, `maxCharges`, de lange rust per personage, multiclass- en leenverzoeken schreven in de party waar de DM naar keek, terwijl de speler zijn eigen party leest: een charge "sprong terug", een verzoek was voor de speler onzichtbaar en kon dubbel (review 6 nov) | opgelost — de party van het personage zelf |
| 32 | alle | `esc()` in een inline handler (`onclick="f('${esc(x)}')"`) escapet voor HTML, niet voor een JS-string: "Bigby's Hand" gaf een knop die niets deed, en een personagenaam als `x');…;('` werd code in het scherm van de DM (review 6 nov) | opgelost — 615 plekken naar `escArg` (`scripts/onclick-escapen.js`); `tests/onclick-escapen.test.js` bewaakt het |
| 33 | 1 | Wachtwoordvelden (`/login`, `/toegang`, `/player-login`) waren onbeperkt te proberen, en elke poging kost een synchrone scrypt (review 6 nov) | opgelost — na 20 mislukte pogingen per adres en campagne tien minuten 429; `trust proxy` op loopback zodat het adres achter Caddy klopt |
| 34 | 1 | `/auth/sandbox-login` maakte zonder `SANDBOX_PASSWORD` van elke bezoeker een DM (sandbox, maar met uploads op de productieschijf) | opgelost — zonder wachtwoord in de omgeving staat hij uit, net als de tabletlogin |
| 35 | 2 | Een ingelogde speler kon het bestand van elk verborgen kaartje ophalen als hij het id kende: portret, pdf-scan, geluidsfragment (review 6 nov) | opgelost — `_verborgenBestanden()`: 404 voor wat alléén aan verborgen kaartjes hangt; een gedeeld of elders gebruikt bestand blijft open |
| 36 | 1 | Het portret uit de personage-wizard las `dm-state.json` vóór de beeldconversie en schreef hem daarna terug: wat de DM in die seconden deed ging verloren. Zelfde vorm bij de encounters in de akte-import | opgelost — pas lezen ná de await |
| 37 | 8 | `_zendCombat` stuurde het rauwe gevecht naar élke socket zonder personage — ook naar een speler die uitlogde (zijn sessie houdt de campagne vast): exacte HP en AC van elk monster (visuele ronde 7 nov) | opgelost — alleen een DM-sessie krijgt het rauw, de rest de spelersfilter |
| 38 | 8 | De kist op het tafelscherm ging niet open: de onzichtbare video (opacity 0) lag eroverheen en ving elke tik | opgelost — `pointer-events: none` op de video |
| 39 | 8 | Een gelijke beurt van zeven namen werd op het tafelscherm een kop van twee regels van 30px, en "Ronde 1" brak over twee regels | opgelost — ronde op één regel, vanaf drie namen een kleinere letter |
| 40 | 2 | De dramatische onthulling op een telefoon: het beeld duwde *Bekijken* onder de rand van het scrollvak | opgelost — beeld begrensd op lage schermen, kaart strakker op smalle |
| 41 | 5 | De woekeraar begon zijn groet met een kleine letter ("de geldschieter kijkt je aan…") | opgelost — hoofdletter aan het begin van de zin |
| 42 | 9 | `scripts/stresstest-vullen.js` schreef drie voorwerpvelden anders dan de app (`rarity`, prijs als JSON, "Wonderous") en kamersymbolen als kale string: de stresstest zag nooit een zeldzaamheidsrand en tekende lege vierkantjes in de dungeon | opgelost — zelfde vorm als de editor |
| 43 | 1 | De sessiecookie had geen vervaldatum: browser dicht (of de app weggeveegd) betekende opnieuw inloggen, ook op het tafelscherm (DM-ronde 7 nov) | opgelost — 30 dagen, schuift mee (`rolling`) |
| 44 | 10 | De opstartwizard opende alleen na herladen, niet direct na het inloggen | opgelost — elke DM-inlogweg vraagt hem |
| 45 | 10 | De wizard bewaarde de class als vrije tekst ("rogue"); het blad herkende hem niet | opgelost — suggestielijst + echte naam; het blad vergelijkt hoofdletterongevoelig |
| 46 | 5 | Een prijs in de eigen muntnaam ("2 stuiver", "3 florinde") maakte het voorwerp gratis | opgelost — `parsePrijs` kent `meta.currency`, met meervoud; `tests/dm-ronde.test.js` |
| 47 | 5 | Bedragen in de interne sleutels: "Je komt 2 kn tekort" | opgelost — `formatCl` gebruikt de muntnamen |
| 48 | 2 | Een verkoper aan een herberg koppelen liep dood: geen plek voor voorraad | opgelost — `_verkopers` op de locatie; dan is er een voorraadtabblad |
| 49 | 6 | De encounterbouwer vond in een verse campagne geen enkel statblok | opgelost — de SRD 5.2 staat ertussen en een keuze haalt hem binnen; "+ Regel" heet "+ Monster" |
| 50 | 2 | Een onbekende `[[naam]]` in een kaartje had geen plus om het kaartje te maken | opgelost — zelfde plus als in de akte en de dungeon |
| 51 | 6 | Teller *Namen* in het schrijfscherm bleef staan na het maken van een kaartje | opgelost |
| 52 | 3 | Kamervenster dungeon: vloernamen en *Annuleren* onleesbaar op perkament | opgelost |
| 53 | 10 | Opstartwizard: geen sluitknop, Escape deed niets; diensten kregen hun naam vóór je ze aanzette; geen HP bij het eerste personage; waarschuwing als alinea in het formulier | opgelost — × en Escape (telt als klaar), *onderdelen* vóór *plekken heten*, veld Max HP, waarschuwing in één regel (de rest staat in het boekje) |
| 54 | 1 | Lege campagne: alleen "Geen spelerskarakters gevonden" en een vage DM-ingang | opgelost — knop *Inloggen als Dungeon Master* |
| 55 | 2 | Leeg voorraadtabblad zonder weg om iets toe te voegen; prijsvoorbeeld in "gp" | opgelost — *Voorraad aanvullen* opent de editor op *Winkel*, voorbeeld in de eigen munt |
| 56 | 3 | Nieuwe getekende dungeon opende niet; "BG zelf tekenen" | opgelost — opent meteen, "Begane grond zelf tekenen" |
| 57 | 10 | Nieuwe campagne: velden zonder label, zelf een id verzinnen; nieuwe akte vroeg een *Sleutel* | opgelost — labels, adres volgt de naam; sleutel verborgen |
| 58 | 5 | Markt (speler, telefoon): een winkel zonder bekende winkelier toonde `"/>` op de plek van het portret — `icon()` kreeg de kant-en-klare svg van `_locIcoon` in plaats van een naam (spelersronde 7 nov) | opgelost — `_locIcoonNaam` |
| 59 | 5 | Markt: na een aankoop stond je weer op het overzicht, want de beursmelding die erop volgt tekende de Markt opnieuw vanaf het begin; je aankoop was nergens in beeld | opgelost — een verversing houdt de winkel open (`_marktNieuwBezoek`), alleen een nieuw bezoek begint op de markt; bevestiging als melding |
| 60 | 5 | Markt: de voorraadtabel (gemaakt voor een licht kaartje) stond op het donkere paneel — *Kopen* donkerbruin op bijna zwart | opgelost — de tabel krijgt daar zijn eigen vel perkament |
| 61 | 5 | De beurs bovenin elke dienst zei "23 fl · 4 kn" in een campagne met Gold/Silver: de interne sleutels als afkorting | opgelost — `window._muntAfk`/`_muntKort`: gp/sp/cp, de sleutel als de naam ermee begint, anders de eerste twee letters |
| 62 | 5 | Herberg zonder ingevulde waard: "weet niets meer te vertellen." — en "Ze is zo bij je terug" ging uit van een vrouw | opgelost — "De waard" als terugval, zin zonder voornaamwoord |
| 63 | 4 | Een brief toonde `--De Havenmeester--` letterlijk: brieven gingen door `mdToHtml`, documenten door `renderParchment` — titel- en handtekeningregels werkten alleen bij documenten | opgelost — ook brieven (lijst én verzegelde onthulling) via `renderParchment`, dat nu ook de korte vorm `--Naam--` op één regel kent |
| 64 | 8 | Tafelscherm (als DM ingelogd, maar midden op tafel) kreeg het rauwe gevecht: exacte HP en AC van elk monster op de tokens, terwijl de telefoons die getallen juist niet krijgen (sessieronde 7 nov) | opgelost — sockets in de tafelroom krijgen `_combatVoorTafel()` (de spelersversie met de bestiariumkennis van de actieve party), `GET /combat?tafel=1` idem; bij het aanzetten haalt het scherm het gevecht opnieuw op, want bij `?display=1` was het al geladen vóór de rol bekend was. `tests/tafelscherm-sessie.test.js` |
| 65 | 8 | Een tafelscherm dat herlaadde tijdens het claimen stond leeg: de kist kwam alleen over de socket | opgelost — `GET /combat/loot?tafel=1`, gevraagd bij het aanzetten |
| 66 | 8 | Onthulling vlak vóór een verzegelde brief: het "Onthuld"-venster (z 9999) lag over de brief (z 9998) en het zegel was niet aan te tikken | opgelost — beide op dezelfde hoogte; wat later binnenkomt ligt bovenop |
| 67 | 4 | De DM gunde een level, maar de speler zag niets tot hij ververste: `party:level-up-tegoed` werd uitgezonden en niemand luisterde | opgelost — luisteraar in `socket-client.js`, balk meteen bij, melding opent het venster |
| 68 | 4 | Buit: "0 fl 4 kn bijgeschreven" (de koperen munten vielen weg, sleutels als namen); "Loot beschikbaar! Alle items zijn verdeeld." bij een kist met alleen geld; "Er is loot te verdelen — open je Boedel" was een opdracht | opgelost — `formatCl` met muntnamen; *Er is buit!*; de melding brengt je met een tik naar je Boedel |
| 69 | 4 | Gevechtsbalk op de telefoon: *Jij bent aan zet* brak over drie regels | opgelost — op een smal scherm staat alleen het zwaardje, de tekst blijft op één regel |
| 70 | 4 | Level-up: knoppen in het systeemlettertype; "klasse", "verhoging", "Spreuken van niveau 3", en in het spreukdetail "Tovervorm" en Nederlandse PHB-scholen ("Oproeping") | opgelost — Cinzel; Class, Ability Score Improvement, level, Cantrip, Evocation (alleen de Wands & Wizards-scholen blijven vertaald) |
| 71 | 8 | Emoji in schermmeldingen (👤 bij een onthulling, ✅ ❌ ✉️ 💬 📁 🏆 🎲 📍), en "De Gock" hardgecodeerd in een melding van een andere campagne | opgelost — `icon()`, en de naam uit `meta.gock.naam` |
| 72 | 4 | Een speler kon op zijn Personage-tab zijn eigen level en class omzetten (en zichzelf level 20 geven) | opgelost — alleen de DM (`_PROFIEL_DM_VELDEN` in `PATCH /player-profile`, 403 voor een speler); een subclass kiest de speler één keer zolang hij leeg is. `multiSubclass` werd bovendien nooit bewaard: hij stond niet in de lijst toegestane velden. `tests/profiel-dm.test.js` |
| 73 | 8 | Drukteproef (DM, vijf spelers en een tafelscherm tegelijk): een speler met een beurs onder nul verloor bij elke bijschrijving geld — `fromCl` rondde −297 af tot −3/−10/−7 (= −407); een buitverdeling liet 85 koper verdwijnen | opgelost — rekenen met het bedrag zonder teken; `formatCl` en `_muntKort` tonen één minteken |
| 74 | 8 | Een telefoon die even geen verbinding had haalde niets in: wat er in die tijd gebeurde (onthulling, beurt, kist, gegund level) kwam pas na verversen | opgelost — bij een herverbinding wordt de stand opnieuw opgehaald (`_inhalenNaOnderbreking`) |
| 75 | 7 | Meerdere beelden tegelijk uploaden (akte-importer, uploadknop in de regie) kon registraties in de mediabibliotheek wissen: `_registerMedia` las `media.json` vóór een `await` en schreef daarna terug; `_backfillMedia` idem | opgelost — eerst meten, dan lezen en schrijven; de backfill voegt alleen zijn nieuwe regels toe aan een verse stand |
| 76 | alle | Toegankelijkheid (axe-core, 12 schermen): 375 overtredingen — 130 beelden zonder `alt`, 24 bolletjes zonder naam (Saving Throws, skills), velden zonder label, en contrast onder 4,5 (de inlogknop op de landingspagina 2,25, het dobbellabel, spreuklabels, een DM-tab) | opgelost — nul; `tests/toegankelijkheid.test.js` |
| 77 | alle | Escape sloot **altijd** het venster, ook een editor waarin je typte (Escape om een suggestielijst weg te halen gooide onbewaard werk weg); een gewoon kaartje kreeg geen focus | opgelost — Escape sluit alleen een venster zonder invulvelden (velden die zichzelf bewaren tellen niet: `data-bewaart-zelf`), de focus gaat het venster in en daarna terug |
| 78 | 1 | Op de landingspagina kon je zonder muis geen personage kiezen | opgelost — portretten zijn knoppen (Tab + Enter) |
| 79 | 7 | Meesterkamer → Diensten: bij het gokhuis, de detective en de waarzegger stond geen boekje — de balk vroeg om `dm_tweespalt`/`dm_gock`/`dm_ursula`, de teksten heten `dm_gokhuis`/`dm_detective`/`dm_waarzegger` (redactieronde 9 nov) | opgelost — `_DIENST_HULP` |
| 80 | alle | Foutmeldingen gaven de Engelse woorden van browser en proxy door ("Fout: Failed to fetch" bij wegvallende wifi, "Bad Gateway" tijdens een herstart, "Payload Too Large"), en "Route /x bestaat niet op deze server (geen JSON antwoord)" | opgelost — `request()` in `api.js` vertaalt geen verbinding en kale statuscodes naar een zin die zegt wat je kunt doen; twee Engelse serverteksten vertaald |
| 81 | alle | Helpteksten: Grisburgh in de standaardtekst van elke campagne (florinden en knaken, Boekenwyrm › Luimpoort › Grisburgh, Ursula, "de brieven zijn van Grisburgh"), vertaalde PHB-termen (klasse, volk, uitputting, concentratie, inspiratie, spreukenslots, ladingen), en beweringen die niet meer klopten (Markt opent het winkeltabblad, kaart = wereld- of stadskaart, Zegeningen-filter, dungeontoegang per party, hit die invullen) | opgelost — herschreven; nieuwe stappen *Level en class*, *Buit*, *Multiclassen*, *Meer kolommen*; vijf boekjes van één zin kregen een tweede stap. `scripts/helpteksten.js` kent nu ook `_dienstKop({ sleutel })` en `openModal(…, 'hulp_x')` — acht boekjes stonden ten onrechte als "zonder knop" |
| 82 | 8 | Review nieuwe routes (10 nov): de uitslag van een stemronde gaf bij **elke** party een melding "Het mooiste moment: …" en sloot hun stemvenster — `opSocket` keek niet naar `groep` | opgelost — spelers negeren een stemronde-event van een andere party; DM en tafelscherm horen alles |
| 83 | 8 | Review nieuwe routes (10 nov): `huurlingen:loon` ging naar de hele campagne (namen en loon van andermans huurlingen in de netwerktab), en de naam stond ongeëscaped in de toast — een dier uit de Magizoo draagt een naam die de speler typte | opgelost — `_naarParty()` stuurt naar de DM en de leden van die party; de toast escapet; getoetst in `tests/huurlingen.test.js` |

### Spell slots, multiclass en de signatuurkaart (17 sep 2026)

- Zet een speler op Wizard 5 zonder ooit slots in te vullen; zijn Spreukenboek toont 4/3/2 — afgeleid uit klasse en level, niet uit opgeslagen data.
- Pas het maximum van één slotniveau met de hand aan; dat niveau houdt jouw getal, de andere blijven meelopen met het level. Zet een niveau handmatig op 0 en het verdwijnt.
- Verbruik een slot, verander daarna het level: het aantal verbruikte slots blijft staan, het maximum groeit mee.
- Zet een personage op multiclass (Cleric 5 / Wizard 3): het geprinte blad zegt "Cleric 5 (Light Domain) / Wizard 3 (Evoker)" en de Hit Dice eronder staan als 5d8 · 3d6.
- Vul bij een multiclass de tweede subklasse in; de Progressie-tab toont de features van díé subklasse bij de tweede klasse — niet "Choose your subclass".
- Verhoog het level van de tweede klasse van een multiclass; de nieuwe features van díé klasse verschijnen in Kenmerken & Eigenschappen (vroeger alleen die van de eerste).
- Open de Personage-tab als Paladin: boven aan staat een Lay on Hands-kaart met een balk; de `−` verbruikt en het getal loopt terug, de `+` geeft terug en staat uit zolang je niets verbruikt hebt.
- Als Rogue staat er in plaats daarvan één getal (3d6 op level 5) zonder knoppen — er valt niets bij te houden.
- Als multiclass staan er twee kaarten, elk met het level van zijn eigen klasse in het labeltje.
- Klap een sectie op de Personage-tab dicht (alles behalve HP kan); ververs de pagina en hij staat nog steeds dicht. HP heeft geen chevron en kan niet dicht.

### Level omhoog (17 sep 2026)

- Meesterkamer → Instellingen → *Level omhoog*: vink een manier uit (bijv. Gemiddelde) en sla op; die knop is daarna weg in het level-upvenster van de speler, en een verzoek erom krijgt een 400.
- Vink alles uit en sla op: dat wordt geweigerd — met nul manieren kan niemand meer levelen.
- Rust-tab → *Party een level omhoog*: elke speler die vanavond meedoet krijgt een balk boven aan zijn Personage-tab; een afwezige speler niet.
- *Intrekken* haalt die balken weer weg.
- Speler klikt de balk: bij één klasse staat er alleen de HP-vraag, bij een multiclass eerst de klassekeuze met per klasse zijn eigen hit die.
- Kies *Zelf gegooid* en vul een getal buiten 1..die in; er komt een melding en er gebeurt niets.
- Kies *Gemiddelde* en ga omhoog: de omslag toont het oude level doorgestreept, het nieuwe groot, de klasse en "+N HP" met waar dat getal vandaan komt. Level, klasselevel, HP-maximum én huidige HP gaan omhoog (je bent niet ineens gewond).
- Zonder tegoed komt de speler er niet doorheen (409); de DM mag altijd.
- DM draait terug (`POST /api/characters/:id/level-up/undo`): level, klasselevel en HP staan weer op de oude stand en de regel is uit de geschiedenis. Bij een multiclass pakt het terugdraaien dezelfde klassehelft.
- Het level-upvenster toont onder *Wat krijg je erbij?* drie groepjes: wat je zelf kiest (ASI, subklasse), wat je krijgt (class features, met tekst of een verwijzing naar buiten) en wat vanzelf meegroeit (spell slots, proficiency bonus, een Hit Die). Klik een feature open en de beschrijving staat eronder.
- Bij een multiclass: wissel van klasse in stap 1; de features en de hit die veranderen mee (Wizard toont d6, Cleric d8) en het level dat geteld wordt is dat van díé klasse.
- Zet een Cleric op subklasse *Light Domain*: de Progressie-tab en het level-upvenster tonen Light Domain, niet Twilight Domain.
- Zet een scherm op tafelmodus en laat een speler omhoog gaan: er verschijnt een paneel met zijn portret (of initiaal), oud → nieuw level, klasse en +N HP. Gaat er een tweede speler omhoog, dan schuift die ernaast in plaats van het paneel te vervangen; na een halve minuut zonder nieuwe gaat het dicht.
- Zet een Elf op level 2 en ga naar 3: onder *Dit krijg je* staat "Lineage-spreuk (1e) (Elf)" — een species-trait hangt aan het personagelevel, dus hij hoort er ook te staan als je dat level in je tweede klasse haalt.
- Ga met een Wizard van 3 naar 4: onder *Dit groeit vanzelf mee* staat "1 cantrip erbij (4 in totaal)" en hoeveel spreuken je meer mag voorbereiden. Een Barbarian ziet die regels niet.
- Ga met een Wizard van 3 naar 4: in de omslag staat een knop *Kies je cantrip*. Klikken opent de spreukenbibliotheek met het niveaufilter op **C** en de klassekiezer op Wizard; het aantal kaartjes is precies het aantal cantrips van die klasse.
- Ga van 4 naar 5: de knop heet dan *Spreuken van niveau 3* en de bibliotheek opent op niveau 3. Een Barbarian krijgt geen knop.
- Ga omhoog met een klasse die een cantrip of een nieuw spreukniveau krijgt en sluit de omslag zónder te kiezen: op de Personage-tab staat een gestippelde regel ("Je mag nog een cantrip kiezen — sinds je level 4 werd") met een *Kiezen*-knop en een kruisje. Navigeer weg en terug: hij staat er nog.
- Vraag daarna een spreuk van dat niveau aan: de regel verdwijnt vanzelf, ook al staat de spreuk nog niet in je boek (hij wacht op de DM). Vraag je een spreuk aan die je al had aangevraagd, dan blijft de regel terecht staan — er is niets bij gekomen.
- Het kruisje haalt de regel weg en hij komt niet terug na een her-render.

### Party-tabblad: metgezellen, afwezigen en gevallenen (17 sep 2026)

- Koppel een dier aan een speler (kaartje → Baasjes): het verschijnt op de Party-tab met een pootafdruk-penning en "van <voornaam>" eronder, en met een HP-ring zoals iedereen.
- Koppel een NPC als metgezel: die krijgt een schild-penning in plaats van een pootafdruk, en zijn ras · klasse eronder.
- Zet een speler op afwezig (Instellingen → Party's → Waarvan actief): zijn portret is gedimd met "NIET MEE" eronder. Hij doet dan ook niet mee met rust, loot en het vullen van een gevecht — dat hoort één verhaal te zijn.
- Start een gevecht en geef iemand een conditie: dezelfde sprite en kleur als op zijn token verschijnen onder zijn portret in de partyrij én in de initiatieflijst (niet meer een eigen lijstje met `lock` voor restrained).
- Markeer iemand als overleden: hij komt in de sectie *Gevallenen*, grijs, met naam en rol. Alleen kaartjes die de party kent; de sectie is inklapbaar en onthoudt dat.
- Namen met een titel staan voluit: "Zuster Marelle" en "Jonkvrouw Elsje", niet "Zuster" en "Jonkvrouw".
- Op de Party-tab staat géén blok *Ontdekt* meer; dat staat in Avontuur, Logboek, onder de aktes.
- Een categorie die helemaal ontdekt is (bijv. Documenten 14/14) krijgt een groen getal.

### Personage-tab: statsrij, abilities en skills (17 sep 2026)

- De statsrij staat als groep bij elkaar in plaats van over de volle breedte uitgesmeerd; alle vakjes lijnen onderaan uit, ook met een extra snelheid erbij.
- Klik het plusje bij *Speed*: er komt een vakje bij met een keuzelijst (Fly / Swim / Climb / Burrow / Hover) en een eigen waarde. Het kruisje haalt 'm weer weg, en het geprinte blad toont hem ook.
- Elke ability-kaart heeft zijn eigen tint, en de skills die eraan hangen dragen dezelfde kleur als streepje en labeltje — zo zie je in één oogopslag welke skills onder INT vallen.
- Onder elke ability staat nu **Save** bij het bolletje en het getal; de tooltip zegt of je proficient bent en wat klikken doet.
- De pijltjes bij een skill zeggen wat ze doen ("Eén hoger — voor een tijdelijke bonus…") in plaats van "Bonus −1".
- De klasse-eigen kaart (Rage, Arcane Recovery, Lay on Hands…) staat onder Skills in plaats van bovenaan.

### Verzoeken-tab in de Meesterkamer (18 sep 2026)

- Meesterkamer → **Vragen**: hier staan openstaande spreukverzoeken én claims op voorwerpen bij elkaar, met per verzoek wie wat wil.
- Bij een spreuk staat de voorrekening eronder ("Fighter 11 · Cantrip · staat niet op die lijst — wel te verklaren via Magic Initiate, een feat of een scroll"): een aantekening, geen oordeel.
- Goedkeuren zet de spreuk in het boek van die speler en haalt de regel uit de lijst; de teller in de kop loopt mee.
- Staat er niets open, dan zegt de kop "Alles is afgehandeld" en beide secties melden dat ze leeg zijn.

### Madame Ursula: de voorspelling hoort bij je eigen party (22 sep 2026)

- Vraag als speler een voorspelling. Laat de DM daarna **een andere party actief maken** en herlaad: je ziet nog steeds je eigen worp, en opnieuw vragen wordt geweigerd. Vroeger las en schreef je in de voorspellingen van de party die de DM toevallig open had staan.
- Als DM: zet de regie-balk op *handel namens* een speler en open Ursula — je ziet zijn beurs en zijn stand. Dat veld was leeg omdat deze dienst als enige nog rechtstreeks uit de sessie las.
- De aanvrager staat er met naam bij (*doorNaam*); handelt de DM namens iemand, dan staat er de naam van dat personage en niet niets.
- Op een worp 1–5 gaat één zintuig open, op een 6 alle vijf plus de concrete regel — precies wat de hulptekst belooft.

### Facties: de ladder wel, de facties niet (22 sep 2026)

- Grisburgh: de vier facties staan er nog, elk met zes rangen — er verandert niets. (Ze staan in `meta.facties`, niet in de code.)
- Maak een **nieuwe campagne**: het factie-overzicht is leeg. Vroeger stonden De Coöperatie, De Eendragt en De Roodzwaarden er, met beschrijvingen die "rond Grisburgh" zeggen.
- Meesterkamer → Diensten → Facties → **Nieuwe factie**: er staan meteen **zes treden** klaar op 0 / 1 / 3 / 10 / 25 / 50 renown, de bovenste heet *Buitenstaander*. Vroeger begon je met nul en moest je zes keer op "rang toevoegen" drukken.
- Het factie-overzicht leent zijn achtergrond van het locatiekaartje dat de **naam van de campagne** draagt (in Grisburgh dus "Grisburgh"). Is er zo'n kaartje niet, dan is er geen achtergrond — niet die van iemand anders.

### De Tempel: geen geleend pantheon meer (22 sep 2026)

- Grisburgh: elke god toont weer zijn **domein** onder de naam (Matall — *Oppergod — de zon en de maan*). Dat stond in de seed en was onzichtbaar geworden zodra `meta.tempel.goden` gevuld raakte; `scripts/tempel-goden-domein.js` heeft het teruggezet. Alleen *De Verborgene* heeft er geen — die stond niet in de seed.
- Maak een **nieuwe campagne** en open de Tempel: er staan **geen** goden. Vroeger kreeg je Matall, Seldari en tien anderen, met portretkoppelingen naar kaartjes die daar niet bestaan.
- Als DM in die lege tempel staat er hoe je er een maakt: Blessing-kaartjes met dezelfde *godNaam*, per kaartje zegen/eed/vloek, en daarna domein en portret in Meesterkamer → Diensten → Tempel.
- Koop een zegen: je rolt en krijgt er één van die god, met de prijs eraf. Zweer een eed: de andere goden gaan op slot ("Je bent al door een eed gebonden"). Laat de DM de eed verbreken → er staat een **vloek** waar de eed stond; doe boete → weg.
- Meesterkamer → Diensten → Tempel toont de lopende eden per speler met hun status.

### Gevecht: een mislukte wijziging valt niet meer stil (23 sep 2026)

- Start een gevecht, trek de **netwerkkabel eruit** (of zet je wifi uit) en klik op HP−. Er verschijnt *"Wijziging niet opgeslagen: Failed to fetch"*. Vroeger gebeurde er niets en stond de fout alleen in de console — je klikt, er verandert niets, en je weet niet of het aankwam.
- Geldt voor alle twaalf knoppen van de gevechtsbediening: HP, temp HP, initiative, condities en death saves.
- Bij een gelukte wijziging komt er géén melding (anders staat er de hele avond een balkje).

### Instellingen: een waarde die niet wordt bewaard zegt het nu (23 sep 2026)

- Instellingen → **Naslag elders**: typ `duckduckgo.com/?q={zoek}` (zonder `https://`) en sla op. Er komt een melding *"Een naslag-link moet met http:// of https:// beginnen"*. Vroeger stond er "✓ Opgeslagen" en was het veld bij de volgende keer openen gewoon leeg.
- Met `https://` ervoor wordt hij wél bewaard; leegmaken mag ook (dat betekent: geen link, alleen de mededeling).
- Instellingen → **Level omhoog**: vink alle manieren uit en sla op. Er komt *"Kies minstens één manier om HP te bepalen — de rest is niet opgeslagen"*. Vroeger sloeg dat de hele oproep stil over, inclusief het XP/milestone-systeem en het maximumlevel — dus je zette de campagne op XP, kreeg een bevestiging, en hij stond nog op milestone.
- Zet het systeem op **XP** mét een manier aangevinkt: dan wordt het wél bewaard (controleer de XP-balk op het spelerstabblad).

### Relikwiemunten in een vondst (23 sep 2026)

- Meesterkamer → Loot → een vondst → **Munten**: typ `3 ep 1 pp`. De hint eronder leest *"25 Florinde · 5 Knaker — waarvan 3 Lion d'or · 1 Gouden Adelaer"*. Die namen komen uit Instellingen → Munten.
- Onthul die vondst: op het **spelersscherm** en op het **tafelscherm** staat bij het bedrag *"waaronder 3 Lion d'or · 1 Gouden Adelaer"*.
- Sluit de verdeling af: in de beurs staat gewoon het omgerekende bedrag (ep = 5 zilver, pp = 10 goud). De relikwieën verdwijnen stilzwijgend — dat is de bedoeling.
- Geef je electrum en platinum géén naam in Instellingen, dan staat er niets extra's; alleen het bedrag.
- Open daarna het venster **Loot verdelen**: daar staat dezelfde bijzin *"— waarvan 3 Lion d'or · 1 Gouden Adelaer"*. Pas je het bedrag daar met de hand aan, dan verandert (of verdwijnt) die bijzin mee — ook na herladen.

### Scherven: sectienaam, app-icoon en een eerlijke 404 (24 sep 2026)

- Meesterkamer → Diensten → Facties: het veld **"Hoe heet dit onderdeel in jouw campagne?"**. Zet er *Gilden* in: de zijbalk, de sectiekop, de DM-tab, de opslagknop en de hulptekst zeggen allemaal *Gilden*. Leegmaken zet het terug op *Facties & Aanzien*.
- Instellingen → **App-icoon**: kies een afbeelding uit de mediabibliotheek. `https://grisburgh.nl/app-icon-192.png?campagne=<naam>` geeft dan díé afbeelding op 192×192; zonder eigen icoon het meegeleverde wapen. Controleer met twee campagnes naast elkaar dat ze niet hetzelfde teruggeven.
- Zet de app op een beginscherm: naam, start_url én icoon horen bij de campagne waar je vandaan kwam. Een bestaande installatie ververst zijn icoon pas als je hem opnieuw toevoegt.
- Vraag een bestand op dat niet bestaat, bijvoorbeeld `/js/bestaat-niet.js`: dat hoort **404** te geven, geen 200 met HTML. Kreeg je HTML, dan valt een ontbrekende module stil om en zie je niets in de console.
- `/grisburgh` en `/Test` blijven gewoon de app openen — een campagnepad heeft geen extensie en gaat dus niet door die 404-regel.

### Tafels: een worp op een voorwerp en een tabel uit een akte (23 sep 2026)

- Meesterkamer → Tafels → bewerk een **gewogen** tafel: er staat een keuze **Dobbelsteen** (d100 … d4). Zet hem op d6 en rol: de uitslag leest *"d6: 4 → …"*. Een bestaande tafel zonder die keuze rolt gewoon d100.
- Een bereik van één getal mag nu ook: zet `7: tekst` in een gewogen tafel en rol tot je een 7 gooit — voorheen gaf dat *(geen treffer)*.
- Voorwerp bewerken → **Gekoppelde tafel**: typ de naam van een tafel. Eronder staat *"d6 · 12 regels"*. Typ onzin en het veld maakt zichzelf leeg met *"Geen tafel met die naam."* — er blijft nooit een koppeling staan die nergens heen wijst.
- Dat voorwerp in de **Boedel**: er staat een pil **Rollen**. Klikken geeft een toast én laat de uitslag onder het voorwerp staan (een toast is weg voor je hem hebt voorgelezen).
- **Alleen wie het voorwerp heeft** mag rollen: een speler zonder dat voorwerp krijgt een fout, en de tafelbibliotheek zelf blijft voor spelers dicht.
- In een akte: schrijf een tabel met een dobbelkop, bijvoorbeeld `| d6 | Voorval |`. In de **lade** (spelen) staat er een knop **Rollen** onder; in het **schrijfscherm** een knop **Bewaren als tafel**. Een tabel zonder dobbelkop (een prijslijst) krijgt geen van beide.
- Bewaren vraagt om een naam en zet hem bij de tafels, met de juiste dobbelsteen. Bestaat die naam al, dan wordt er gevraagd of je hem overschrijft. De tabel in je tekst blijft staan — het is een kopie, geen verhuizing.

### Wie deelt mee in een vondst (23 sep 2026)

- Zet in Instellingen → Party's een speler op **afwezig** en verdeel een vondst met goud: hij staat niet bij *Deelnemers* en er komt niets in zijn beurs. Loopt er een gevecht, dan zijn de deelnemers wie er in dat gevecht staan.
- De regel onder de items zegt wát er gebeurt, niet alleen wie meedoet: met de **gedeelde beurs aan** staat er *"het goud gaat naar de gedeelde beurs"*, met de beurs uit *"ieder 7 Florinde · 8 Knaker · 3 Centeling, het restje van 1 Centeling naar <naam>"*. Tel na: ieder maal het aantal plus het restje is het totaal.
- **Op het printbare character sheet** staan nu drie muntvakjes (Florinde, Knaker, Centeling) en niet meer vijf. Er stond *"0 Lion d'or · 0 Gouden Adelaer"* op elk blad — die twee kunnen per definitie nooit gevuld zijn.

### Meesterkamer: bevestiging en emoji (23 sep 2026)

- **Haal een deelnemer uit een lopend gevecht** (de ✕ in de kaart of de detailkaart): er komt eerst een vraag die zijn naam, zijn HP en het aantal condities noemt. Die ✕ zit vlak naast het initiative-veld en er is geen ongedaan-maken.
- **Meesterkamer → Tafels → Weer**: de seizoenen heten nu Lente / Zomer / Herfst / Winter in plaats van 🌸☀️🍂❄️, en de uitslag leest als *"Vriezend (-5°C) · Neerslag: Geen · Wind: Stormachtig"*. Genereer een paar keer en kijk of de bijzondere weertypes (Hagelbui, Zandstorm) er zonder tekens in staan.
- Twee losse emoji vervangen: de bliksem bij *Nu afronden* in de Tweespalt-weddenschappen en het ✦ bij *Concrete kern* in het Ursula-formulier — die stonden naast labels die wél een icoon hadden.

### Geluiden: een verdwenen bestand zegt het nu (23 sep 2026)

- Meesterkamer → Geluiden → *Diensten-sfeerloops*: bij **De waarzegger** en **De Tempel** staat **"Bestand weg"** in rood in plaats van "✓ Ingesteld". Die twee loops wezen naar een bestand dat niet meer bestaat — die diensten gingen dus in stilte open terwijl de tab groen meldde.
- Drie standen zijn nu te onderscheiden: groen *✓ Ingesteld*, rood *Bestand weg* (met een kruisje om hem te wissen en een knop om opnieuw te uploaden), grijs *Geen loop*.
- Upload er een nieuw bestand bij of druk op het kruisje: de regel gaat naar de juiste stand.
- Geldt voor álle geluidsvelden, niet alleen de diensten — ook de standaardklanken, condities, beurtgeluiden, momenten en de sfeerscènes.

### Kaartspelden hangen aan hun eigen kaart (22 sep 2026)

- Open de wereldkaart in Grisburgh: er staan **9 spelden op de stadskaart en 19 op Isfār**, en geen enkele verdwijnt. Zes daarvan droegen geen kaart-id en leunden op een terugval naar een kaart die toevallig `grisburgh` heet.
- Wissel tussen de twee kaarten: elke speld staat op precies één kaart.
- In een **andere campagne** (Test heeft `demo_stad` en `demo_wereld`): maak een speld, herlaad, en hij staat er nog. Vroeger zou een speld zonder id daar bij een niet-bestaande kaart horen en dus nergens verschijnen.

### Gevecht bij de speler: klein tenzij hij het zelf opent (22 sep 2026)

- Zit een speler op zijn eigen tabblad en **begint er een gevecht**: er verschijnt alleen een balkje onderin. Zijn scherm wordt niet overgenomen; hij kan gewoon zijn boedel of spreuken doorbladeren. (Vroeger klapte het volledig open.)
- Klap het balkje open met de pijl: het blijft open, ook als de DM HP wijzigt of de beurt verzet. Minimaliseer je het, dan blijft het klein voor de rest van het gevecht.
- **Wordt het zijn beurt**, dan staat er **"Jij bent aan zet"** in plaats van de namenreeks, met een gouden rand die rustig pulseert. Het klapt bewust níét open. Met *beweging verminderen* aan in het systeem blijft de rand maar stopt het pulseren.
- Het balkje leest als **⚔ Gevecht · Ronde 1 · ▶ …** — niet de naam van de encounter. Die is een werktitel van de DM ("Onder het Nieuwe Vlashuis") en verklapte soms meer dan de bedoeling was; de DM ziet hem nog wel.
- In de overlay staan **geen tabbladen** meer (Stats, Spreuken, Items): daarvoor gebruikt de speler zijn eigen tabblad. Er is alleen nog het gevechtsbeeld.
- **Je eigen AC** staat nu op je eigen token, voor speler én DM.
- Klik ergens middenin het scherm terwijl het balkje staat: je klikt op de pagina eronder, niet op de overlay.

### Gevecht: AC volgt het bestiarium (22 sep 2026)

- Zet een monster in de Meesterkamer → Bestiarium op **naam**: een speler ziet in het gevecht géén AC-badge en alleen een grove HP-balk.
- Zet hetzelfde monster op **deels** (of laat de party het bij de Magizoöloog onderzoeken): vanaf de volgende update staat de **AC-badge** op zijn token, met de exacte HP erbij. Dat is wat het bestiarium op dat niveau toch al vrijgeeft — je kon het alleen in het statblok lezen en niet zien waar je keek.
- De DM ziet de AC altijd, van iedereen.
- De **penning op de token** is de plaats in de beurtvolgorde, niet de initiative-waarde. Controleer dat die klopt: spelers staan links en monsters rechts (gesorteerd op dreiging), dus de nummers lopen níét van links naar rechts — dat is de bedoeling.

### Gevechtscanvas: namen voluit (22 sep 2026)

- Start een gevecht met een wezen met een **lange naam** (*minotaur of baphomet*, *mage apprentice*) en zet er zeven deelnemers in. De naam staat nu op twee regels voluit onder de figuur, niet meer afgekapt als "MINOTAUR OF…". De leesplaat eronder groeit mee.
- Een naam die ook op twee regels niet past wordt alsnog afgekapt met een beletselteken — dan is hij echt te lang.
- Een spelersnaam blijft de **voornaam** (één woord), dus daar verandert niets.
- Controleer ook de smalle stand (overlay op een telefoon): daar staat de naam onder een kolom en gold de afkapping niet.

### Gevechtscanvas: dreiging zichtbaar, cijfers niet (22 sep 2026)

- Start een gevecht met **verschillend zware monsters** (bijvoorbeeld *Onder het Nieuwe Vlashuis*: minotaur 76 HP, bandit captain 65, swarm 24, apprentice 22). Als speler staan ze van groot naar klein in die volgorde — de zwaarste het grootst, zoals altijd. Alleen komt de rangorde nu van de server (`_dreigingIdx`) in plaats van uit `maxHp|ac`, die een speler niet meer krijgt.
- Kijk of **niemand als dood getekend wordt**: zonder `hp` viel elke vreemde token terug op 0 en stond het veld vol lijken. De balk toont een grove drie-segmenten-stand.
- Laat de DM schade uitdelen: de **treffer-flits** verschijnt nog steeds bij de speler (die wordt nu uit het verschil in verhouding afgeleid).
- **Bestiarium-kennis telt weer mee, ook zonder herladen.** Zet een monster in de Meesterkamer op *deels*: de speler ziet vanaf de volgende update exacte HP van dát wezen. Vroeger deed `GET /combat` dat wél en de socket niet, dus verdween het bij de eerste wijziging tot je de pagina ververste.

### Gevecht: een speler kent de cijfers van een ander niet (22 sep 2026)

- Start een gevecht en kijk als speler in de **netwerktab** naar `combat:updated` (of `GET /api/combat`): van jouw eigen personage staan `hp`, `maxHp` en `ac` erin, van alle anderen — monsters én medespelers — alleen `hpStaat` ("geschaafd"), `hpCls` en `hpPct`. Vroeger stond de exacte HP en AC van elk monster in de browser van elke speler. ✔ *(nagelopen 24 nov 2026 in de Testgroep: eigen token hp=50/50; Dummy Drakenbaard kwam binnen met `hp=undefined`, `maxHp=undefined`, `ac=undefined` en alleen `hpStaat: "ongedeerd"`, `hpCls: "hp-full"`, `hpPct: 100`. `regie` en `lair` zaten er niet bij.)*
- Op het scherm verandert er niets: dezelfde zeven staten, dezelfde balk. Toets of de balk nog meebeweegt als de DM HP afhaalt (de verhouding wordt op tienden afgerond meegestuurd).
- De **DM** en het **tafelscherm** zien alles zoals altijd — exacte HP-velden, AC, statblokknop.
- Open dezelfde speler in **twee tabbladen** (of telefoon én laptop): allebei blijven ze meelopen. Het versturen hangt niet meer aan `player:register`, dat maar één socket per personage onthield.
- Het **statblok** dat een speler van een monster ziet blijft wat het was: wat zijn party in het bestiarium ontdekt heeft, niet meer.

### Tafelscherm: wat er alleen dáár hoort te komen (22 sep 2026)

> **Na het deployen moet het tafelscherm één keer verversen.** Het meldt zich met de nieuwe JS aan als tafelscherm; met de oude blijft het in de oude room en ontvangt het niets.

- Zet een scherm om via Instellingen → Tafelscherm (of `?display=1`). Stuur daarna vanuit de regie-balk een **brief**: het lakzegel verschijnt op tafel. Kijk op het scherm van een speler in de netwerktab (`brief:display`): daar komt hij **niet** meer binnen. Vroeger stond de volledige brieftekst in elke spelersbrowser voordat het zegel brak.
- Zelfde toets voor **voorleestekst** (regieblok `[!voorlezen]` → `display:tekst`) en voor **buit** (`loot:display`): alleen het tafelscherm.
- **Trek de wifi van het tafelscherm er even uit en steek hem terug**: na het herverbinden blijft het brieven en buit ontvangen. Een socket-room overleeft een reconnect niet, dus het scherm meldt zich bij elke verbinding opnieuw.
- **Zet de tabletmodus weer uit** (kruisje rechtsboven): dat scherm ontvangt daarna niets meer van tafel.

### Diensten op een telefoon (22 sep 2026)

**Open de app op een echte telefoon** — dit is het stuk dat ik niet kan nabootsen, zie de aantekening onderaan.

- **Tempel**: de godenlijst staat op twee kolommen, de naam past op één regel en het domein eronder is leesbaar. Draai naar liggend of pak een tablet: het worden er vanzelf drie of vier. Er is geen breekpunt meer waar dat fout kan gaan.
- Loop de acht diensten langs en let op: loopt er ergens tekst buiten het scherm, of moet je zijwaarts scrollen? De panelen krimpen mee (alles is `max-width`, geen vaste breedte), maar zes van de acht diensten hebben nooit een eigen mobiele regel gekregen — daar is dit de eerste echte controle.
- **Markt**: die heeft als enige wél een eigen mobiel blok (onder 640px). Check het zoekveld, de gebiedsknoppen en een winkelscène met zijn voorraadtabel.

### Diensten als speler: wat er dicht zit en waarom (22 sep 2026)

Zet in Instellingen → Diensten → *Toegang per groep* één dienst op **zichtbaar** en één op **verborgen**, en log in als speler.

> **Dit was op 26 nov 2026 stuk, en het is gerepareerd.** De twee menustanden
> werden gezet door `_updateDienstenMenu`, dat de negen knoppen op hun **id**
> uit `index.html` opzocht. Maar het dienstenmenu wordt sinds de groepskopjes
> **getekend** in plaats van bijgewerkt, en die getekende knoppen dragen geen id
> meer: gemeten op productie stond er nul. Die hele functie liep dus leeg,
> zonder foutmelding — `getElementById` geeft `null` en de `if (!btn) continue;`
> slaat de regel over.
> Nagemeten in een wegwerpkopie van de nachtelijke backup (Testgroep, eigen
> poort), vóór en ná, op dezelfde data: vóór stond de dienst op *verborgen*
> gewoon in het menu en had de dienst op *zichtbaar* geen grijs, geen slotje en
> geen tooltip; ná is de eerste weg en draagt de tweede alle drie.
> **Geen lek en geen toegang** — klikken op de achtergebleven knop deed niets en
> de routes weigerden al (403, zie *Verborgen betekent dicht*); de schade was
> een menu dat loog. Sindsdien doet de tekenfunctie het zelf: wie tekent, hoort
> alles te tekenen. Bewaakt door `tests/dode-ids.test.js`.

- [x] **Het menu**: de verborgen dienst staat er niet meer; de zichtbare staat er grijs met een **slotje** rechts en de tooltip *"Hier kun je nog niet terecht."* Zonder dat slotje was grijs niet te onderscheiden van kapot. *(nagemeten 26 nov 2026, zie hierboven.)*
- **Open de vergrendelde dienst** (bijvoorbeeld via een oude link): je krijgt een scherm met een slot en zijn eigen naam — *"Vivarius is momenteel niet beschikbaar."*
- **Open de verborgen dienst**: je komt op je eigen personageblad terecht, zonder melding. Vroeger keek je naar een leeg scherm, en dat leest als een storing. Bewust géén uitleg: die zou verklappen dat er iets te halen viel.
- **Elke dienst noemt zijn eigen naam in het menu** — De Swarte Cat, De Tweespalt, Madame Ursula, Vivarius — niet de generieke soortnaam.
- Omzeil de client en roep de route rechtstreeks aan (console: `fetch('/api/magizoo/onderzoek', …)`): dat geeft **403**, ook bij een dienst die alleen op *zichtbaar* staat.
- De **roddelteller** in de herberg is er voor de DM en niet voor de speler: als speler staat die regel er niet.

### Diensten: naam van het huis, één paneelmaat, kop boven de facties (22 sep 2026)

- **De herberg noemt zich**: onder het portret staat de waard (*Brÿlwaen*) en daaronder de zaak (*De Swarte Cat*) — zelfde plek en opmaak als de priesternaam in de Tempel. Hernoem ze in Meesterkamer → Diensten → Herberg en beide regels lopen mee; laat een veld leeg en die regel verdwijnt.
- **Eén paneelmaat**: elk dienstscherm is 460 px breed. Drie schermen wijken af en zeggen in de CSS waarom — de Tweespalt (640, drie kolommen per weddenschap), het Marktoverzicht (1040, raster van negen winkels) en een winkelscène (860, de voorraadtabel). `tests/dienst-panelen.test.js` valt om zodra er een vierde breedte bij komt zonder reden.
- **Het factie-overzicht heeft een kop** (*Facties*) met de hulpknop erin. Die knop zweefde los boven de kaarten op de kale achtergrond, omdat dit scherm bewust geen paneel heeft.

### UX-ronde langs de acht diensten (22 sep 2026)

Doorgelopen in de browser als DM, op een wegwerpkopie van de productiedata, met vier assen: zichtbaarheid, transparantie, leesbaarheid, uniformiteit.

- **Beurs naast de hulpknop**: het bedrag staat niet meer tegen de knop aan geplakt en zit op dezelfde hoogte. Zet een speler op een groot bedrag (vijf cijfers) en kijk bij Gock, Ursula, Magizoöloog, Tempel en Tweespalt — overal ruimte tussen "… 9 cl" en het boekje.
- **De Gock belooft geen 24 uur meer.** Er staat *"Vooruitbetaling: 50 fl · Rapport na de volgende lange rust"*, de toast na het bestellen zegt hetzelfde, en de hulptekst ook. Dat klopte sinds de koppeling aan de lange rust niet meer.
- **De Magizoöloog noemt zijn wachttijd**: *"… · één onderzoek per lange rust"* achter de prijzen. Zet de wachttijd in de Meesterkamer op *Geen wachttijd* en die toevoeging verdwijnt.
- **De herberg zegt "Beurs:"**, niet meer "Op zak:" — één woord voor één ding, zoals overal elders.
- **Eén gebaar voor "bekijk het kaartje"**: het `open-book`-icoon (dat spreukenboek betekent) is op drie plekken vervangen door `arrow-up-right` — op een factiekaartje, bij een voorwerp in de buit, en in een herbergbubbel. `open-book` staat nu alleen nog waar het over spreuken gaat.

### Herberg: roddelteller en alleen bekende namen (22 sep 2026)

- Als **DM** in de herberg staat boven de namenlijst *"31 van de 208 onthuld"* — hoeveel roddelregels deze party kan horen en hoeveel er al verteld zijn. Zelfde bewoording als de teller op een kaartje in het archief. Als **speler** staat die regel er niet.
- Een kaartje met drie roddels telt als **drie**, niet als één. Doe een lange rust in de herberg en de teller loopt met precies het aantal onthulde regels op (2 × het aantal aanwezige spelers).
- Zet een personage met een roddel op **verborgen** en doe een paar nachten in de herberg: er wordt nooit over hem geroddeld. Vroeger kon dat wél, mét zijn naam erbij — voor één party in Grisburgh stonden er 127 regels op onbekende kaartjes tegenover 51 bekende.
- `PUT /entities/:type/:id/visibility` met `{"target":"hidden"}` zet een kaartje nu echt op verborgen. Zonder `target` blijft het een toggle (dat is wat het oogje doet).

### Meegeleverde roddels bij de SRD-wezens (22 sep 2026)

- Meesterkamer → Monsters → **Nieuw wezen** → uitklapper *Standaard statblok*: zoek "Vampire" en importeer. Naast het statblok is nu ook het veld **Roddel** gevuld ("Wat je van hem moet weten: hij komt een huis niet binnen zonder dat iemand hem vraagt…").
- Importeer een **Cat** of een **Commoner**: het roddelveld blijft leeg. Dat hoort — die hebben niets te onthullen.
- Had je zelf al iets in het roddelveld getypt, dan overschrijft een import dat **niet**.
- 200 van de 331 meegeleverde wezens hebben er een; de overige 131 zijn vrijwel allemaal gewone dieren en humanoids zonder traits.

### Roddels in het bestiarium (22 sep 2026)

- 37 van de 38 bestiarium-wezens hebben een roddel (alleen *Boom* niet — dat kaartje heeft geen statblok). Dat was er nul, waardoor het verschil tussen *naam* en *deels* alleen statblok was.
- Als **DM** in het bestiarium: bij een wezen dat de party nog niet op *deels* kent staat de roddel er cursief bij met *(nog niet gehoord)*. Bij een wezen dat ze wél kent staat hij er zonder die toevoeging.
- Als **speler** bij een wezen op *naam*: er staat geen roddel — en er zit er ook geen in de netwerktab (het kale `roddel`-veld gaat nooit naar een speler).
- Laat de Magizoöloog het onderzoeken tot *deels*: de roddel komt in beeld, zowel op de bestiariumkaart als in het statblok-venster.
- Doe hetzelfde met een **tweede party**: die heeft hem nog niet gehoord. De stand staat per party (`bestiariumRoddels`).

### De Magizoöloog: wachttijd per lange rust (22 sep 2026)

- Laat een speler een wezen onderzoeken. Het kennisniveau gaat één stap omhoog, het geld gaat eraf, en er staat: *"… buigt zich nog over je vorige exemplaar. Kom terug na een lange rust."* Geen aftelling in minuten meer.
- Probeer meteen een tweede wezen: dat wordt geweigerd. Neem een lange rust; daarna kan het weer.
- Meesterkamer → Diensten → Magizoöloog: de wachttijd is een keuze (*Eén onderzoek per lange rust* / *Geen wachttijd*), geen aantal minuten. Op "geen wachttijd" kun je achter elkaar door onderzoeken.
- Zet een dier op **adopteerbaar** (personage-kaartje, subtype *dier*) met een prijs: hij verschijnt in de adoptielijst met **zijn eigen naam** als suggestie. Vul een eigen naam in en adopteer; er komt een adoptiebewijs als brief en de party heeft er één — een tweede wordt geweigerd.

### De Vragen-tab meldt zich (22 sep 2026)

- Laat een speler een spreuk vragen terwijl de DM in de Meesterkamer staat: er verschijnt binnen een tel een **penning met een 1** rechtsboven op de Vragen-tab, zonder herladen. Goedkeuren laat hem verdwijnen.
- Vier soorten tellen mee (spreuk, voorwerp, multiclass, dossier): staan er drie open, dan staat er een 3; boven de negen staat er **9+**.
- Laat een speler bij De Gock iemand met twee of meer onbekende geheimen natrekken: de DM krijgt een toast ("… liet X natrekken — kies wat de detective vindt") die bij aanklikken de Vragen-tab opent, en de penning blijft staan tot hij gekozen heeft.
- Een dossier naar iemand met hoogstens één onbekend geheim geeft géén toast en géén penning: daar valt niets te kiezen, dat regelt de volgende lange rust zelf.
- Herlaad de Meesterkamer met een openstaand verzoek: de penning staat er meteen weer (hij wordt bij het bouwen van de tabknoppen opgehaald, niet alleen bij een socketbericht).

### Schrijfscherm: invoegknoppen, opmaakbalk en de rustknop (18 sep 2026)

- Klik in het schrijfscherm op *Kaartje* (of Alt+K): de kiezer opent **over** het schrijfscherm, niet eronder. Kies een kaartje en `[[Naam]]` staat in je tekst. Hetzelfde geldt voor Beeld, Plattegrond, Kamer, Gevecht, Worptabel, Buit en Muziek.
- De opmaakbalk heeft dezelfde knoppen als op een kaartje: vet, cursief, onderstreept, doorhalen, markeren, scheidingslijn, acht kleuren en het oogje met het voorbeeld.
- In de zijbalk staat géén *Rust*-knop meer. Die startte de echte party-rust (HP terug, slots terug, in een herberg geld afschrijven) vanuit een schrijfscherm — terwijl er in de invoegbalk óók een *Rust* zit die alleen een regieblok in je tekst zet. Rust starten doe je in de regie-balk of het rustpaneel. *Sheets* blijft wel staan.

### Bladwijzer en "Weet je nog?" (18 sep 2026)

- Open de lade van een akte: elke sectie heeft bij hover een speldje. Klik erop en die sectie is je bladwijzer (goudkleurig streepje eronder); nog een klik haalt hem weg, een klik op een ándere sectie verplaatst hem.
- Sluit de lade, ververs de pagina, open de akte opnieuw: je begint op de bladwijzer — ook in een andere browser, want hij staat bij de akte en niet in localStorage.
- Ook de naamloze eerste sectie ("Inleiding") is te bladwijzeren; die wordt op positie onthouden in plaats van op titel.
- Druk op **Pauzeren** in de regie-balk: de sectie waar je op dat moment staat wordt vanzelf de bladwijzer.
- Klik in de aktetekst op het belletje achter een kaartje dat de party al kent: elke speler krijgt een toast "Weet je nog? — <naam>" met een klik naar het kaartje. Er komt géén regel in het logboek en de zichtbaarheid verandert niet.
- Een belletje bij een kaartje dat de party níét kent bestaat niet; roep je de route toch aan, dan geeft hij een 409 ("onthul het eerst").
- Ga een level omhoog: het scherm loopt donker, er waaieren stralen achter de kaart, vonken spatten één keer weg en het nieuwe level komt naar voren — alles in de kleur van je klasse (een Wizard blauw, een Barbarian rood).
- Stel in Meesterkamer → Geluiden → *Momenten* een klank in bij **Level omhoog**: die klinkt bij de speler en op het tafelscherm op het moment van de omslag. Staat er niets, dan is het stil.
- Zet in je systeem "verminder beweging" aan: je krijgt hetzelfde tafereel zonder animatie.
- Voeg in het schrijfscherm een beeld in: hij vraagt meteen om een bijschrift. Dat komt als `![[id|Bijschrift]]` in de tekst, staat cursief onder het beeld, en gaat mee naar het logboek en naar de speler zodra je op *Toon aan spelers* drukt. Leeg laten mag; dan is er geen onderschrift.
- Pas een bijschrift in de aktetekst aan en toon het beeld opnieuw: het logboek volgt. De akte is de bron.

### Multiclassen bij een level-up (18 sep 2026)

- Open het level-upvenster met één klasse: naast je eigen klasse staat **Een klasse erbij**. Klikken toont alle klassen in twee groepen — waar je aan de eis voldoet en waar niet — met per klasse voorgerekend wat er gevraagd wordt en wat je hebt.
- Een Wizard met INT 17 en DEX 14 voldoet aan Fighter (STR 13 **of** DEX 13) en Rogue (DEX 13), niet aan Cleric (WIS 13). De "of" van de Fighter moet echt als "of" tellen.
- Vraag een klasse aan waar je *niet* aan voldoet: dat mag. De eis is een aantekening, geen poort — de DM beslist.
- Tweede verzoek naast een openstaand verzoek wordt geweigerd, en je eigen klasse aanvragen ook.
- Meesterkamer → **Vragen**: het verzoek staat er met de voorrekening eronder. Goedkeuren zet de klasse op het profiel met level 0; pas bij de volgende level-up kies je 'm en krijgt hij zijn eerste level.
- Level daarna die tweede klasse: de HP komt uit *zijn* hit die (een Rogue een d8, ook als je hoofdklasse een d6 heeft) en alleen dat klasselevel loopt op.
- Met twee klassen verdwijnt *Een klasse erbij*: een derde kan het datamodel niet bijhouden.
- De DM kan een level-up ook geven vanuit de akte: regieblok **Level omhoog** (Alt+O) in de tekst, en een *Level*-knop in de regie-balk. Beide zetten het klaar voor iedereen die vanavond meedoet; de spelers kiezen zelf hun HP.

### Exhaustion en XP (21 sep 2026)

- Open als DM het Personage-tabblad van een speler: onder Temporary HP staat **Exhaustion** met zes bolletjes en −/+. Zet hem op 2; de regel eronder zegt "−2 op elke d20 test · gaat met één omlaag na een lange rust". De speler ziet dezelfde bolletjes, zonder knoppen.
- Het getal wordt nergens automatisch van een worp afgetrokken — net als de loot-DC is het een aantekening die aan tafel geldt.
- Doe een lange rust met een speler op exhaustion 3: hij staat daarna op 2. Op 0 blijft hij 0 en verdwijnt het blokje.
- Meesterkamer → Instellingen → *Level omhoog* → **Systeem**: kies **XP** in plaats van milestone. Op de Personage-tab van elke speler verschijnt een XP-balk met zijn huidige XP en hoeveel er nog tot het volgende level te gaan is.
- Geef XP met de **XP**-knop in de regie-balk: loopt er een gevecht, dan staat het totaal van de statblokken al ingevuld. Iedereen die vanavond meedoet krijgt het; een afwezige speler niet.
- Gaat een speler daarmee over een drempel heen, dan krijgt hij de level-upbalk vanzelf — in XP-modus wordt het tegoed *verdiend*, de DM hoeft niets te gunnen. In milestone-modus verandert er niets: de DM gunt zoals hiervoor.
- Bij het aanmaken van een nieuwe campagne staat de vraag in het formulier; niets invullen geeft milestone.
- Zet een campagne die op mijlpaal speelde om naar XP: iedereen heeft dan een level en geen XP. In plaats van een dode balk op nul zegt de regel *"je level is met de hand gezet, dus je XP loopt nog niet mee (level 7 begint bij 23.000)"*.
- Instellingen → *Level omhoog* → **Ieders XP op de nullijn zetten**: elke speler gaat naar het minimum van zijn huidige level, de balk vult zich daarna weer normaal. Het geeft géén level-up cadeau.
- Druk de knop twee keer in, of gebruik hem bij iemand die al XP verdiend had: er gaat niets af — hij verlaagt nooit. De knop staat alleen in beeld als het systeem op XP staat.
- **Blad afdrukken** met exhaustion 3: de zes vakjes staan met drie gevuld op het blad, met *−3 op elke d20 test* erachter. Speelt de campagne op XP, dan staat achter klasse en background ook `23.000 / 34.000 XP`; op mijlpaal staat daar niets.
- **Subklasse onder zijn eigen klasse** (SP) — een personage met één klasse heeft *Class* met daaronder *Subclass*. Zet multiclass aan: dan staat er *Class · Subclass Wizard · Multiclass · Subclass Rogue* — elke subklasse direct onder de klasse waar hij bij hoort, en allebei met de naam van die klasse erbij. In een Wands & Wizards-campagne heet de eerste nog steeds *School of Magic*.

- [ ] **Een boon blijft bij de party die hem verdiende** (DM) — laat party A in rang stijgen bij een factie met een boon: alleen de spelers van party A krijgen hem in hun boedel. Party B, die de factie misschien niet eens kent, krijgt niets. (Hij ging naar élke speler van de campagne.)

### Facties: een rang ontgrendelt iets (21 sep 2026)

- [x] **Vier soorten ontgrendeling** (DM) — geef een rang een tekst, een voorwerp-kaartje, een winkel en een titel. Bij de rangstijging: de tekst komt als regel in de boedel, het **kaartje** komt echt in bezit (met zijn rariteit, charges en plek in de Markt — het was een los regeltje), de **winkel** staat vanaf dan op de Markt, en de titel staat in de keuzelijst op het blad. *(gedekt: `facties` → kent vijf soorten gunst en deelt ze uit bij het halen van de rang, plus "geeft een voorwerp als kaartje, niet als los regeltje"; de winkel staat erna op de Markt en de titel in de ladder)*
- [x] **Alleen de party die hem haalde** (DM) — laat party A stijgen: party B krijgt niets. (Elke speler van de campagne kreeg hem.) *(gedekt: `facties` → geeft niets aan een party die de rang niet haalde)*
- [x] **Hulp inroepen** (speler) — op een rang met een metgezel staat op de factiekaart *Hulp inroepen*. Klik: hij loopt mee op het partytabblad en laadt mee in een gevecht. Nog eens klikken kan niet zolang hij er is. *(gedekt: `facties` → roept hulp in tot de volgende lange rust: te vroeg geeft 403, hij staat bij de metgezellen, en twee keer roepen geeft 409)*
- [x] **Hulp gaat naar huis** (DM) — na een lange rust loopt hij niet meer mee en mag je hem opnieuw vragen. *Bedanken* stuurt hem eerder weg. Zijn kaartje blijft zichtbaar — je hébt hem ontmoet. *(gedekt: dezelfde toets → na de lange rust loopt hij niet meer mee, daarna mag je hem weer vragen, en bedanken kan ook)*
- [x] **Een factie die je niet kent stuurt niemand** (speler) — zet de factie op verborgen: hulp inroepen geeft een 403. *(gedekt: `facties` → laat een factie die je niet kent geen hulp sturen)*
- [x] **Wat een rang nog meer vraagt** (ALL) — vul bij een rang *level* en *voltooide missies* in: op de ladder staat wat gevraagd wordt en wat de party heeft, met een vinkje of een slotje. Het **blokkeert niets** — de rang komt gewoon op renown, zoals bij multiclassen en spreukverzoeken. *(gedekt: `facties` → rekent level en missies voor bij een rang, zonder te blokkeren)*
- [x] **Oude facties blijven werken** (ALL) — een factie met `boons` en een los `titel`-veld (alles in Grisburgh) toont dezelfde chips als eerst; een boon mét kaartje-id geldt nu als voorwerp. *(gedekt: `facties` → bewaart de nieuwe unlock-vorm en leest de oude nog; een boon mét kaartje-id telt als voorwerp)*
- [x] **Verkopers van een factie** (speler) — hang een lid met voorraad aan een factie: op de factiekaart staat *Hier kun je terecht* met zijn winkel, en klikken opent die op het voorraadtabblad. Kent je party de wínkel nog niet, dan staat hij er **niet** — ook niet als je de persoon wel kent, want dát er een winkel is, is zelf iets om te ontdekken. De DM ziet hem wel, met een stippelrand. *(gedekt: `facties` → leidt verkopers af uit de ledenlijst, met de winkel als eigen stand)*
- [x] **Wie er achter de toonbank staat** (speler) — winkel open maar de verkoper onbekend: je ziet de winkel zonder naam erbij. Ken je hem wel, dan staat zijn naam erachter. *(gedekt: dezelfde toets — de winkel is een eigen stand naast de persoon)*
- [x] **Factiefilter op de Markt** (speler) — onder de gebiedschips staat een rij facties; kies er een en je ziet alleen de winkels van die factie. Alleen facties die je party kent staan er — een chip met een onbekende naam zou zelf een onthulling zijn. *(gedekt: `facties` → `GET /markt` draagt `factieFilters`, en een factie die de party niet kent staat er niet in)*
- [x] **Persoon aan een factie koppelen** (DM) — open een personage-kaartje in de editor: onder *Koppelingen* staat **Lid van factie** met een rangveld. Kies een factie: hij staat meteen in de ledenlijst van het factiepaneel (één plek, twee kanten). Op zijn kaartje staat de factie in het *hoort bij*-rijtje, met zijn rang als rol; een factie die de party niet kent staat er voor de speler niet bij. *(gedekt: `facties` → koppelt een persoon aan een factie vanaf zijn eigen kaartje)*
- [x] **Een factie onthullen zet zijn kaartje goed** (DM) — onthul een factie met een gekoppeld organisatiekaartje: dat kaartje staat daarna op *zichtbaar*. (Het kwam in een eigen stand `zichtbaar` terecht die geen enkele filter herkende; één kaartje in Grisburgh stond zo.) *(**Niet** gedekt — geen enkele toets gaf een factie een `entityId`. Op 26 nov 2026 bij geschreven: `facties` → zet het gekoppelde kaartje mee open, met een stand die de filters kennen. Die toets staat bewust op de **waarde** (`visible`) en niet alleen op "de speler ziet hem", want daar ging het mis: `zichtbaar` bestaat niet en levert een stand op die geen enkele filter herkent.)*

### Handelen namens een speler, en de Gock (21 sep 2026)

- [x] **Handel namens** (DM) — open een dienst: linksonder staat een balk *Handel namens* met de spelers van de actieve party. Kies er een; de balk licht op en zegt "zijn beurs, zijn poorten". Bestel iets: het geld gaat van díé speler af en de temp HP landt bij hem. De keuze blijft staan als je van dienst wisselt en na herladen. *(gedekt: `namens-speler` → schrijft af van de speler namens wie hij handelt, mét de temp HP bij hém; de keuze die blijft staan is client-state en staat hier niet in)*
- [x] **De poorten gelden gewoon** (DM) — zet de dienst voor die party op *verborgen*: als jezelf kom je er nog langs (je test, en je handelt namens de tafel), namens die speler krijg je dezelfde 403 als hij. Anders test je iets wat een speler nooit ziet. *(gedekt: `namens-speler` → omzeilt de poorten niet — dat is het punt)*
- [x] **Alleen de actieve party** (DM) — iemand uit een andere party staat niet in de lijst, en zijn id meesturen geeft een 403. *(gedekt: `namens-speler` → accepteert alleen een speler uit de actieve party)*
- [x] **Een speler kan het niet** (speler) — de balk staat er niet, en `alsSpeler` meesturen doet niets: je handelt altijd voor jezelf. *(gedekt: `namens-speler` → laat een speler niet namens iemand anders handelen)*
- [x] **De Gock leest de geheimenlijst** (speler) — laat een kaartje met meerdere geheimen onderzoeken: het rapport bevat een échte geheimregel, niet een willekeurig tidbit. (Hij las nog het oude enkelvoudige veld, dus een kaartje dat ooit in de nieuwe editor was opgeslagen leverde stilzwijgend een tidbit op.) *(gedekt: `namens-speler` → levert een geheim uit de lijst, niet een willekeurig tidbit)*
- [x] **Het geheim gaat ook open op het kaartje** (speler) — na het ophalen van het dossier staat diezelfde regel als onthuld op het kaartje. Je hebt ervoor betaald; dan hoort de app niet te zeggen dat je het nog niet weet. *(gedekt: `namens-speler` → zet dezelfde regel open op het kaartje)*
- [x] **Tweede keer, ander geheim** (speler) — onderzoek dezelfde persoon nog eens: je krijgt de volgende regel. Zijn ze op, dan krijg je weer een tidbit. *(gedekt: `namens-speler` → geeft de tweede keer een ánder geheim. De staart "zijn ze op, dan weer een tidbit" was **niet** gedekt; die toets is er op 26 nov 2026 bij geschreven — zonder hem kon de detective een rapport zónder tekst afleveren.)*

### Diensten met tests afgedekt (21 sep 2026)

Alle **34 schrijfroutes** van de acht diensten komen nu in een test voor; dat
waren er 21. Drie nieuwe bestanden: `tests/tempel.test.js` (9),
`tests/tweespalt.test.js` (12) en `tests/ursula-magizoo.test.js` (12). Wat je
met de hand niet meer hoeft na te rekenen:

- **Tempel** — de prijs per god, één zegen tegelijk, afvinken tot hij op is, een
  eed die de andere goden afsluit, verzaken → vloek, boete → vrij, en heffen
  door de DM.
- **Tweespalt** — inzet meteen afgeschreven, uitbetaling = inzet + inzet × payout,
  niets bij verlies, inzet terug bij een geschrapt event, geen inzet van nul of
  boven je saldo, arena-inschrijving met inzet, prijzengeld bij overwinning, een
  partij die sluit zodra de tegenstander verslagen is, en geen derde uitkomst.
- **Ursula** — niets zonder geschreven inhoud, voorspelling over de vólgende
  akte, één per party per akte (en dus ook maar één keer betalen), reset door de
  DM, en niets te voorzien zonder volgende akte.
- **Magizoöloog** — alleen ontdekte wezens, naam → deels met de roddel erbij,
  volledig tegen de hogere prijs, niets meer aan een volledig bekend wezen, en
  één huisdier per party.

> **Gevonden bij het schrijven, en rechtgezet op 21 sep 2026:** de hulptekst
> zegt dat Ursula *"op een 1–5 één zintuig"* onthult, maar de route onthulde er
> **`roll`** — bij een 4 dus vier, waarmee een 5 bijna net zo goed was als een 6
> en de zes zijn betekenis verloor. De tekst is wat de speler leest, dus die is
> leidend geworden. Wil je het andersom, dan is het één woord in
> `POST /ursula/voorspel`.

### Gevecht en dungeonkaarten met tests afgedekt (21 sep 2026)

*Nagelopen op 26 nov 2026 — niet door te klikken maar door de bewering te controleren: staat er echt een toets, en dekt die ook de deelbeweringen? Alle acht ja, in `tests/combat.test.js` (25) en `tests/dungeon.test.js` (18). Per regel staat hieronder welke.*

- [x] **Een gevecht vult zich met wie er is** (DM) — zet een speler op afwezig (Instellingen → Party's) en start een encounter: hij staat níét op het veld. *Dit werkte niet:* de opstelling keek alleen naar de groep, terwijl de lange rust, de korte rust en de lootverdeling alle drie al naar de aanwezigheid keken. De DM kan hem altijd met de hand toevoegen; andersom is vervelender. *(gedekt: `combat` → laat een afwezige speler buiten het gevecht)*
- [x] **Meerdere van hetzelfde worden genummerd** (DM) — drie Veenwolven geven *Veenwolf 1/2/3*; met *Uitrollen* aan krijgt elk zijn eigen HP-totaal binnen het bereik van de worp. *(gedekt: `combat` → nummert meerdere van hetzelfde + rolt HP per exemplaar uit)*
- [x] **Het bestiarium vult zich bij de start** (DM) — zodra het gevecht begint staan de monsters op niveau *naam* in het bestiarium van de party die meevecht. *(gedekt: `combat` → zet de monsters in het bestiarium zodra het gevecht begint)*
- [x] **Een speler komt alleen aan zijn eigen HP** (speler) — zijn eigen balkje werkt, dat van een monster of een medespeler geeft 403, en de waarde klemt tussen 0 en zijn maximum. *(gedekt: `combat` → laat een speler alleen zijn eigen HP bijstellen + klemt HP tussen nul en het maximum)*
- [x] **Na afloop klopt zijn kaartje** (DM) — sluit het gevecht: de HP waarmee hij eruit kwam staat op zijn personage, niet die van voor het gevecht. *(gedekt: `combat` → schrijft de HP van de spelers terug bij het afsluiten)*
- [x] **Dungeon: een kamer geeft zijn naam pas prijs als hij onthuld is** (speler) — de vórm komt wel mee (daar tekent de mist op), de naam en de merktekens niet. Een aantekening van de DM komt er nooit in. *(gedekt: `dungeon` → stuurt de vorm mee maar niet de naam + geeft de aantekening van de DM nooit aan een speler)*
- [x] **Dungeon: onthullen is per kamer én per party** (DM) — onthul een kamer voor party A: party B ziet niets. Terugdraaien sluit hem weer. *(gedekt: `dungeon` → onthult per kamer én per party + draait een onthulling terug)*
- [x] **Dungeon: een verborgen merkteken blijft verborgen** (DM) — ook in een kamer die de party wél kent. *(gedekt: `dungeon` → toont een verborgen merkteken niet, ook niet in een onthulde kamer)*

### Boedel en akte-onthullingen met tests afgedekt (21 sep 2026)

*Nagelopen op 26 nov 2026, op dezelfde manier. Alle zeven gedekt in `tests/boedel.test.js`, `tests/geven.test.js` en `tests/akte-onthullen.test.js` — inclusief de staartjes die makkelijk wegvallen ("de DM ziet hem wel", "weer aanzetten geeft terug wat open stond").*

- [x] **Alle beelden van een akte terugzetten werkt echt** (DM) — onthul tijdens het spelen twee beelden en druk daarna op *alle beelden terugzetten*: de speler ziet ze niet meer. *Dit werkte niet:* de route zette alleen de vlag op het verslag om, terwijl de onthulstand per party in `imageVis` staat — en die wint. Voor precies de beelden die je zojuist had getoond deed de knop dus niets. *(gedekt: `akte-onthullen` → zet alle beelden van een akte in één keer terug)*
- [x] **Een beeld onthullen is per party** (DM) — onthul er een voor party A: party B ziet hem niet. Terugdraaien haalt hem weer weg, en het bijschrift van de regie-stap blijft bij het beeld staan. *(gedekt: `akte-onthullen` → toont een beeld pas als het onthuld is, en alleen aan díé party; plus het bijschrift en het terugdraaien)*
- [x] **Een verborgen verslag blijft weg** (speler) — een sessielog op onzichtbaar (zoals de beelddrager) staat niet in het archief van een speler; de DM ziet hem wel. *(gedekt: `akte-onthullen` → houdt een verborgen verslag bij de speler weg, mét de controle dat de DM hem wél ziet)*
- [x] **Een hele akte verbergen** (DM) — zet de akte voor één party op onzichtbaar: al zijn verslagen en beelden verdwijnen daar. Weer aanzetten geeft precies terug wat er open stond. *(gedekt: `akte-onthullen` → verbergt een hele akte voor één party, mét het weer aanzetten)*
- [x] **Drankje en staf** (speler) — een Potion geneest met een worp, telt nooit boven je maximum, en er gaat er één van de stapel af. Een Staff of Healing raakt een **charge** kwijt en blijft in je tas; bij nul charges weigert hij. *(gedekt: `boedel` → vier toetsen: de worp, het maximum, de stapel, de charge en de weigering bij nul)*
- [x] **Je gebruikt alleen je eigen spullen** (speler) — een voorwerp van een medespeler geeft 403; de DM mag het wel namens iemand doen. *(gedekt: `boedel` → laat een speler niets gebruiken wat hij niet heeft + laat de DM het namens een speler doen)*
- [x] **Doorgeven binnen de party** (speler) — geven verhuist het voorwerp echt; aan jezelf geven kan niet, iets wat je niet hebt ook niet, en met *ruilen uit* lukt het helemaal niet. *(gedekt: `geven` → tien toetsen, inclusief de ruil-schakelaar en de losse boedelregel)*

### Missies en brieven met tests afgedekt (21 sep 2026)

*Nagelopen op 26 nov 2026. Vier van de vijf waren compleet gedekt; bij de vijfde ontbrak één deelbewering — zie daar. De vondst onderweg: `_deductCurrency` stuurt een bijschrijving zélf al naar de gedeelde beurs, dus de aparte tak in de voltooi-route gaat niet over de bestémming maar over de **afronding**.*

- [x] **Een missie voltooien geeft álles wat de rang ontgrendelt** (DM) — zet een missie met renown-beloning op voltooid en laat de party daarmee een rang stijgen: de tekst komt als regel in de boedel, het voorwerp-kaartje komt écht in bezit, en een winkel-unlock gaat open. *Dit werkte half:* het voltooien had een eigen kopie van de rangstijging die alleen voorwerp-boons kende, ze als los regeltje uitdeelde en niet bijhield wat al gegeven was — dus dezelfde boon kon twee keer komen. *(gedekt: `missies-brieven` → aanzien, geld én de ontgrendeling, plus "geen tweede keer"; de winkel-unlock loopt langs dezelfde weg en staat in `facties` → de winkel hoort nu op de Markt te staan)*
- [x] **De beloning gaat naar de hele party** (DM) — ook naar een speler die zijn character sheet nog nooit heeft ingevuld. *Dit werkte niet:* de uitbetaling telde de party uit `playerProfiles`, en wie daar niet in stond kreeg stilzwijgend niets. Staat de gedeelde beurs aan, dan gaat het bedrag daarheen. *(gedekt: `missies-brieven` → de deling door twee bewijst het, want géén van beide spelers in die toets heeft ooit een blad ingevuld. **Niet** gedekt was de gedeelde beurs; daar is op 26 nov 2026 een toets bij geschreven.)*
- [x] **Het prikbord toont wat je toekomt** (speler) — een missie met een renown-drempel boven je stand zie je niet; een voltooide of mislukte verdwijnt; goedkeuren, voltooien en laten mislukken kan alleen de DM. *(gedekt: `missies-brieven` → vier toetsen: de drempel, het verbergen van een voltooide, en wie mag goedkeuren)*
- [x] **Een brief komt bij de juiste mensen** (DM) — aan één personage, of aan een hele party. De andere party krijgt niets, en de cinematische vlag staat op het bericht. *(gedekt: `missies-brieven` → bij één personage en bij een hele party, mét "de andere party niet" en de cinematische vlag)*
- [x] **Post is van de ontvanger** (speler) — als gelezen markeren en weggooien kan alleen bij je eigen post; een speler kan zelf geen post versturen. *(gedekt: `missies-brieven` → markeert als gelezen en verwijdert alleen de eigen post + laat een speler zelf geen post versturen)*

### Spreukenboek en progressie met tests afgedekt (21 sep 2026)

*Nagelopen op 26 nov 2026. Alle negen gedekt in `tests/spreukenboek.test.js` (13), `tests/progressie.test.js` (14) en `tests/combat.test.js`; de multiclass-staartjes ("een derde klasse geweigerd", "geen subklasse van een vorige poging") staan er woordelijk in.*

- [x] **Slots volgen klasse en level, behalve waar jij ingreep** (DM) — een Wizard 5 heeft 4/3/2; ga naar 6 en het maximum groeit mee terwijl wat verbruikt is verbruikt blijft. Een handmatig gezet niveau blijft staan, ook als de tabel iets anders zegt. *(gedekt: `spreukenboek` → leidt de slots af, laat een verbruikt slot staan, houdt een handmatig maximum vast)*
- [x] **Een spreuk in je boek gaat langs de DM** (speler) — een speler die er een toevoegt krijgt een openstaand verzoek; pas na goedkeuren staat hij in zijn boek. Afwijzen laat het boek ongemoeid. De DM schrijft rechtstreeks. *(gedekt: `spreukenboek` → verzoek in plaats van boekregel, goedkeuren, afwijzen, en de DM die rechtstreeks schrijft)*
- [x] **Voorbereiden en concentratie** (speler) — voorbereiden gaat aan en uit; op een tweede spreuk concentreren laat de eerste vanzelf los. *(gedekt: `spreukenboek` → bereidt voor en weer af + concentreert op maar één spreuk tegelijk)*
- [x] **Andermans boek en andermans slots** (speler) — allebei 403. *(gedekt: `spreukenboek` → twee aparte toetsen, allebei 403)*
- [x] **Eigen vaardigheid erbij** (DM) — voeg een class feature toe op een level; hij staat er met zijn herkomst, en verwijderen haalt hem er weer uit. *(gedekt: `progressie` → voegt een eigen class feature toe + haalt hem er weer uit)*
- [x] **De featbibliotheek blijft heel** (DM) — schrijf je eerste eigen feat: de meegestuurde bibliotheek wordt éénmalig vastgelegd. Een tweede eigen feat voegt er één toe en gooit er niets weg. (De bibliotheek zit niet in de seed op de server, dus dit is de plek waar hij kon verdwijnen.) *(gedekt: `progressie` → legt de bibliotheek één keer vast + vaagt hem niet weg bij een tweede eigen feat)*
- [x] **Multiclassen wordt voorgerekend, niet geblokkeerd** (speler) — een Wizard met DEX 16 en WIS 10 voldoet aan Rogue en niet aan Cleric, maar mag allebei aanvragen. Eén verzoek tegelijk; je eigen klasse en een derde klasse worden geweigerd. *(gedekt: `progressie` → rekent voor maar blokkeert niet, één verzoek tegelijk, en weigert een eigen of derde klasse; de voorrekening zelf ook in `levelup`)*
- [x] **Goedgekeurd betekent level 0** (DM) — de klasse staat op het blad met level 0, en een eventuele subklasse van een eerdere poging is weg. Pas bij de volgende level-up krijgt hij zijn eerste level. Afwijzen zet niets. *(gedekt: `progressie` → zet een goedgekeurde klasse op level 0 klaar, mét "nog geen subklasse van een vorige poging", en wijst af zonder de klasse te zetten)*

- [x] **Geen emoji in de gevechtslog** (DM) — speel een gevecht en sluit het af: het gevechtslog komt als sessieverslag in het Logboek te staan met regels als *Ronde 2 begint* en *Hilde ontvangt 5 schade (12/20 HP)*, zonder ⚔️ 🔔 💥 💚 🏆 ervoor. Die tekst wordt gerenderd, dus daar geldt dezelfde afspraak als overal. *(gedekt: `combat` → schrijft de log zonder emoji)*

### Standaard-uitrusting meegeleverd (21 sep 2026)

- [x] **Uit de SRD halen** (DM) — maak een nieuw voorwerp-kaartje: bovenaan staat *Standaard voorwerp* met een zoekveld. Typ `Battleaxe` en druk op Invullen: naam, type Weapon, prijs, gewicht, schadeformule `1d8 slashing` en de wapeneigenschappen staan er. `Plate Armor` vult Base AC 18, Stealth Disadvantage en Strength 15 in; `Shield` komt binnen als type **Shield** met `armorType: shield` en +2 (Open5e zet hem als zwaar harnas met AC 2 weg — dat zet het script recht). *(nagemeten 26 nov 2026 in de bron zelf: Battleaxe draagt type, prijs, gewicht, `1d8 slashing` en zijn eigenschappen; Plate Armor 18 / Stealth / Strength 15; Shield komt binnen als type **Shield** met `armorType: shield` en 2 — niet als zwaar harnas, zoals Open5e hem wegzet. Vastgelegd in `tests/srd-voorwerpen.test.js`.)*
- [x] **Het vult alleen lege velden** (DM) — vul zelf een beschrijving in en haal daarna een standaardvoorwerp op: jouw tekst blijft staan. Alleen de naam wordt gezet als die nog leeg is. *(gedekt: `srd-voorwerpen` → zoekt het veld onder zijn echte naam, en overschrijft niets)*
- [x] **Voorraadregels wijzen naar bestaande kaartjes** (DM) — `node scripts/voorraad-herkoppelen.js <campagne>` meldt nul dode koppelingen. In Grisburgh waren dat er 12 (de gewone wapens bij De Kromme Spijker); die zijn 21 sep hersteld. *(nagemeten 26 nov 2026 tegen de **live** data van alle vijf de campagnes: grisburgh 122 regels, Test 10, candlekeep-mysteries 12, prewett 0, waterdeep 0 — nul dode koppelingen, overal.)*
- [x] **Magische voorwerpen zitten in dezelfde kiezer** (DM) — typ `Bag of Holding`: type Wondrous item, rariteit Uncommon. `Cloak of Elvenkind` zet het attunement-vinkje aan; `Flame Tongue Longsword` vult ook de schadeformule in. In de keuzelijst staat achter een magisch voorwerp zijn rariteit (en *attunement* als dat nodig is), achter gewone uitrusting de prijs. *(nagemeten: Bag of Holding → Wondrous item / Uncommon, Cloak of Elvenkind → attunement, Flame Tongue Longsword → `1d8 slashing`. 757 magische voorwerpen, 320 met attunement. Vastgelegd in `srd-voorwerpen`.)*
- [x] **Ze staan níét als kaartje in het archief** (DM) — het archieftabblad Voorwerpen toont alleen wat jíj hebt aangemaakt. De 757 magische voorwerpen zijn een bron om uit te putten, geen inventaris. *(gedekt: `srd-voorwerpen` → is een bron om uit te putten, geen inventaris. Grisburgh heeft 249 eigen voorwerp-kaartjes naast 1090 in de bron.)*

### Testronde dienst 2 — de Herberg (21 sep 2026)

- [ ] **Bestellen** (speler) — bestel iets met temp HP: het bedrag gaat van de beurs die op het scherm staat (bij een gedeelde beurs dus de partybeurs), de worp wordt uitgevoerd en de temp HP staat op je blad. Staat er een **buff** bij het menu-item, dan komt die er als apart effect bij ("Verwarmd — voordeel op je eerste save tegen kou").
- [ ] **Roddels: drie en dan pauze** (speler) — vraag drie keer een roddel: je krijgt er drie, telkens over een ander kaartje, en de suggestielijst ververst zich. De vierde zegt *Cooldown actief*.
- [ ] **Handel namens: lezen en schrijven horen bij elkaar** (DM) — kies in de balk een speler en vraag een roddel: het scherm telt meteen mee. *Dit was stuk:* de vraag werd weggeschreven onder die speler maar teruggelezen onder de DM, dus je zag een lege teller en merkte pas bij de vierde klik dat het op was. Geldt nu voor de vijf dienstschermen (herberg, Gock, magizoöloog, tempel, Tweespalt).
- [ ] **Een ontbrekend portret breekt niets** (ALL) — staat het portret van de waard niet op schijf, dan verschijnt de perkamenten placeholder in plaats van het Safari-icoon.

### Testronde dienst 3 — de Tweespalt (22 sep 2026)

- [ ] **Godenwedden** (speler) — zet in met de kommanotatie (`2,50`): het bedrag gaat van de beurs die op het scherm staat, en een tweede inzet op hetzelfde event wordt geweigerd ("Je hebt al ingezet").
- [ ] **Arena** (speler+DM) — schrijf in op een partij: de inzet gaat er meteen af en je ziet je tegenstander en het prijzengeld. Nog eens inschrijven kan niet. De DM zet de uitslag op *overwinning* en het prijzengeld komt binnen; alles wat niet letterlijk *overwinning* of *nederlaag* is wordt geweigerd.
- [ ] **De geldschieter komt uit de campagne** (ALL) — naam, portret en leengrens staan in `meta.tweespalt.geldschieter`. In Grisburgh is dat Taevin Woekeling met 100 fl; een campagne die niets invult krijgt "de geldschieter" en geen portret.
- [ ] **Geen sporen van verdwenen personages** (DM) — `node scripts/wezen-opruimen.js <campagne>` meldt niets. Blijft er wel iets staan (beurs, boedel, een lopende lening van een gewist kaartje), dan is die lening ook niet meer af te lossen: er is geen speler meer die hem draagt.
- [ ] **Eén weddenschapmechaniek** (DM) — bij het aanmaken van een event typ je de **Soort** zelf (met Gevecht, Godenwedden, Race en Steekspel als suggestie). Er is geen keuzelijst met twee vaste types meer; die verschilden mechanisch in niets en "Godenwedden" was Grisburghs fictie. De uitkomstmodus (DM of gerold) staat er altijd bij — hij werd bij godenwedden stilletjes vastgezet.
- [ ] **Wat er al lag houdt zijn label** (DM) — een bestaand godenwedden-event toont nog steeds *Godenwedden*, een oud gevecht *Gevecht*.

### Agnostisch: toets per dienst (22 sep 2026)

Een dienst hoort in elke campagne te werken. Wat van Grisburgh is, hoort in
Grisburghs **data** te staan — niet in de code.

- [x] **Markt** — schoon. Gebieden komen uit `meta.markt.gebieden`, winkels uit de kaartjes. De enige Grisburghse namen staan in commentaar. *(nagelopen 26 nov 2026 met een scan: alle 498 eigennamen uit Grisburghs eigen data naast de 59 bronbestanden gelegd — geen treffer in de Markt-code.)*
- [x] **Herberg** — schoon. Naam, waard, groet, menu, prijzen en het aantal roddels staan in `meta.herberg`. *(idem nagelopen.)*
- [x] **Tweespalt** — de groet komt nu uit `meta.tweespalt.groet`; hij stond hardgecodeerd als *"Korporaal Standhall knikt je toe"*, dus elke campagne werd door een Grisburghse NPC begroet. De geldschieter zat er gisteren al in. Zet in een tweede campagne een eigen groet: het scherm volgt. Leeg laten mag — dan staat er alleen de naam. *(nagelopen 26 nov 2026. **Eén plek bleef staan:** de brief na een arena-partij draagt `afzender: 'De Tweespalt — het strijdperk'` hardgecodeerd (`routes/api.js`), terwijl de dienst zijn naam uit `meta.tweespalt.naam` haalt — zelfde fout als de groet, één laag dieper. Zie de regel hieronder.)*
- [x] ~~**Nog te doen bij hun eigen ronde:** de **Tempel** valt zonder configuratie terug op Grisburghs zes goden (`TEMPEL_GODEN_DEFAULT`) en **Facties** op zijn vier facties (`FACTIES_DEFAULT`).~~ *Verouderd — dit is sindsdien gedaan: beide constanten zijn leeg (`[]`), en wat er nog over hen in de code staat is commentaar met de geschiedenis erbij. Nagemeten 26 nov 2026.*
- [ ] **De brief na een arena-partij noemt de dienst bij Grisburghs naam** (SP) — win een arena-partij in een tweede campagne die zijn gokhuis anders noemde: de brief komt binnen van *De Tweespalt — het strijdperk*. Hoort `meta.tweespalt.naam` te zijn, net als de groet.
- [ ] **De briefstijlen dragen Grisburghs dienstnamen** (DM) — de keuzelijst *Briefstijl* biedt "Madame Ursula — lila brief", "De Tweespalt — haastig briefje" en "De Heeren van de Nacht — schaduwbrief" aan. De sleutels zijn opmaak (een lila brief, een haastig briefje, een schaduwbrief) en horen ook zo te heten; de naam van Grisburghs waarzegster hoort er niet in. Let op: die lijst staat **drie keer** in de code (`dm-panel.js` 2×, `render-archief.js` 1×) en `THEMA_AFZENDER` ook (`routes/api.js`, `dm-panel.js`, `render-archief.js`) — dus dit is er één, op zes plekken.
- [ ] **Een verse campagne heet "Grisburgh"** (DM) — `lib/storage.js` geeft een nieuwe `meta.json` `appTitle: 'Grisburgh'` mee. Maak een campagne aan zonder titel: hij draagt Grisburghs naam tot iemand hem hernoemt.
- [ ] **De namengenerator is Grisburghs onomastiek** (DM) — de achternamenlijst in `dm-panel.js` (*van Amberwoud*, *Maenfortuijn*, *Schemerzeeuw*) is van deze wereld. Dat is eerder een feature dan een lek — een Nederlands-fantasy namengenerator — maar het hoort een keuze te zijn, geen toeval.

### Testronde dienst 4 — De Gock (22 sep 2026)

- [ ] **Onderzoek levert een echt geheim** (speler) — laat een kaartje met een geheim onderzoeken: het rapport bevat die regel, en bij het ophalen van het dossier staat hij ook als onthuld op het kaartje. Werkt voor de nieuwe geheimenlijst én voor een kaartje dat nog het oude enkelvoudige veld heeft (dat krijgt een noodid `i0`).
- [ ] **Eén dossier tegelijk** (speler) — een tweede opdracht terwijl er één loopt wordt geweigerd. Onderzoek naar de detective zelf ook.
- [ ] **De tidbits zijn algemeen** (ALL) — zonder eigen tidbits valt de dienst terug op een set die in elke stad past (het stadsbestuur, de havenbuurt, de stadsbibliotheek) — geen Grisburghse namen.
- [ ] **Terugvalnamen zijn algemeen** (BEHEER) — zet in een tweede campagne een dienst aan zonder hem te benoemen: er staat *De detective*, *De waarzegger* en *Het gokhuis*, niet de namen uit Grisburgh. Grisburgh houdt zijn eigen namen, die staan in `meta`.
- [ ] **Sferen op het tafelscherm** (DM) — de lijst bevat *Herfstbos* en *Kaarslicht*, niet *Amberwoud* en *Lichtmis*. Een DM die er al een gekozen had ziet dezelfde sfeer: alleen het label veranderde, de id niet.
- [ ] **De onthulling wist niets** (DM) — onthul zelf geheim 2 van een kaartje en laat de party daarna datzelfde kaartje onderzoeken: na de wachttijd staan er **twee** regels open, niet één. *Dit was stuk:* het gereedmaken van het dossier zette de hele stand op één regel (`= { id: true }`), dus alles wat de party al wist ging weer dicht — en het onthulde blind de eerste regel, terwijl het rapport een andere kon bevatten.
- [ ] **Spreuk- en vaardigheidsbeeld vult het kaartje** (ALL) — een spreuk met afbeelding toont hem over de hele beeldzone; er staat geen lege strook onder. *Dit was stuk:* de zone werd verdiept naar 158px, de afbeelding zelf bleef op 96/110px staan.
- [ ] **Beeld van een vaardigheid zonder omweg** (DM) — open een vaardigheid: onderin staan *Afbeelding kiezen of uploaden*, *Afbeelding weghalen* (als er een is) en *Bewerken*, net als bij een spreuk. Het focuspunt verslepen bewaart meteen, en de beschrijving blijft staan.
- [x] **Spreukafbeelding telt als gebruik** (DM) — koppel een bibliotheekbestand aan een spreuk en kijk in de mediabibliotheek: het bestand staat als *Spreuk: <naam>* in gebruik en is niet zonder `force` te verwijderen. Bestaande koppelingen zijn hersteld met `node scripts/media-bron-herstel.js`. *(gedekt: `media` → ziet een spreukafbeelding als gebruik van het bronbestand, en beschermt `spell-img-<index>` tegen wees-verwijdering)*
- [ ] **Roddel op een bestiariumkaartje** (ALL) — de roddel staat als strook onderaan het kaartje, tussen aanhalingstekens, net als op een personage of locatie. Nog niet gehoord: gedimd (DM ziet hem, de speler niet).
- [ ] **Vaardigheden bewerk je vanuit het kaartje** (DM) — op een vaardigheidskaartje staat geen potlood meer; klik het kaartje open en bewerk daar, net als bij een spreuk.
- [ ] **De filterbalk staat gelijk** (ALL) — Spreuken en Vaardigheden hebben dezelfde opbouw: altijd-zichtbare knoppen, dan de keuzelijst, dan de trechter, en daaronder de uitklaprij. De trechter staat op beide tabbladen op de eerste regel.
- [ ] **Elke dienst opent hetzelfde** (DM) — Herberg, Gokhuis, Detective, Waarzegger, Tempel en Magizoöloog beginnen met dezelfde vijf regels in dezelfde volgorde: Naam, Kaartje van de eigenaar, Locatiekaartje, Achtergrond, Begroeting. De kop draagt de soort dienst ("Detective"), niet de Grisburghse naam.
- [ ] **Kaartjes koppel je door te typen** (DM) — de velden heten *Locatie* en *Eigenaar*, in die volgorde, en zijn zoekvelden met suggesties. Een leeg veld wist de koppeling. *Dit kon niet:* met de oude keuzelijst viel een gekozen portret nooit meer weg te halen, want leeg viel terug op de opgeslagen waarde.
- [ ] **De eigenaar volgt uit de locatie** (DM) — kies een locatie met een betrokkene (bijv. *Bobo's Biologische Brouwsels*): het eigenaarsveld vult zich met *Bobo* en kleurt gestippeld, met in de tooltip waar het vandaan komt. Staat er al iemand, dan blijft die staan — dat is jouw keuze en die wint.
- [ ] **Achtergrond: één knop** (DM) — *Achtergrond kiezen* opent de mediabibliotheek, *Weghalen* haalt hem weg. De tweede keuzelijst ("Of kies uit entiteiten") is weg: een kaartje-afbeelding staat ook gewoon in de bibliotheek.
- [ ] **Begroeting bij elke dienst** (DM/SP) — vul bij Detective, Waarzegger of Tempel een begroeting in: die staat bij de speler onder het portret. Leeg laten geeft de oude vaste zin. Bij de Tempel wint de priester van die god als die een eigen groet heeft.
- [ ] **Ontdekt heet Ontdekt** (ALL) — het blok boven de tijdlijn heet *Ontdekt*, zonder campagnenaam; de meters tellen het hele archief, ook wat buiten die plek ligt.
- [ ] **Zoeken staat boven de meters** (ALL) — de zoekbalk van het logboek staat direct onder de tabbalk, niet onder het uitklapblok. Klap *Ontdekt* open en dicht: de zoekbalk blijft staan.
- [ ] **Het locatiekaartje geeft de achtergrond** (DM/SP) — koppel een dienst aan een locatiekaartje en laat de eigen achtergrond leeg: de scène van die dienst toont het beeld van dat kaartje. Zet je een eigen achtergrond, dan wint die; *Weghalen* geeft het kaartje weer terug.
- [ ] **En het kaartje wijst terug** (ALL) — open dat locatiekaartje: onder Informatie staat *Hier gevestigd* met een knop naar de dienst. Een dienst die uitstaat geeft geen knop.
- [ ] **Wie en wat je tegenkwam** (ALL) — onder de tijdlijn van een akte staan de kaartjes uit het regie-script, per soort gegroepeerd, ontdubbeld. Een speler ziet alleen wat zijn party kent; voor de DM staan nog niet onthulde kaartjes gedimd en cursief. Klikken opent het kaartje.
- [ ] **Kerkers zonder cijfers** (ALL) — een dungeon van die akte staat als knop met zijn stand: *Verkend* of *Uitgespeeld*. Er staat bewust géén "2 van de 7 kamers": dat verklapt hoe groot de kerker is.
- [ ] **Het gevecht laat een verslag na** (DM/SP) — sluit een gevecht af tijdens een lopende akte: in het logboek staat een kaart met de uitkomst (rand in de kleur ervan), tegen wie, hoeveel ronden en wie er neerging. De party die vocht ziet hem; het ronde-voor-ronde-log staat eronder en is alleen voor de DM. Vochten er spelers uit meer dan één groep (of geen), dan blijft het verslag DM-only.
- [ ] **Eén volgorde voor de diensten** (ALL) — Markt, Herberg, Tempels, Facties, Gokhuis, Detective, Waarzegger, Magizoöloog, Toegang. Dezelfde volgorde in de tabbalk van de Meesterkamer, het Diensten-menu in de kop, de toegangstabel en de modules bij Instellingen.
- [ ] **Geen dubbele kop** (DM) — een dienstpaneel begint met *Algemeen*, niet nog eens met de naam die al in de tab staat. De boekjes van de tabbalk en van de kopjes staan op één lijn.
- [ ] **Kopjes per dienst** (DM) — de herberg toont *Algemeen*, *Overnachten* en *Aan de tap*; elk deel heeft zijn eigen boekje.
- [ ] **Prijzen zijn één veld** (DM) — overnachten en elk menu-item hebben één bedragveld met de kommanotatie ("2,50"), zoals de winkel en de loot. Prijs en roddels staan onder elkaar, niet naast.
- [ ] **Roddels per persoon** (DM/SP) — stel bij Overnachten in hoeveel roddels een lange rust in de herberg per speler oplevert; het was vast twee. Nul betekent geen roddels.
- [ ] **Aan de tap kan genezen** (DM/SP) — een menu-item heeft nu *Geneest* naast *Tijdelijke HP*; allebei mag een worp zijn. Gekoppeld aan een voorwerpkaartje wint dat kaartje, zoals eerder.
- [ ] **De werking staat op je blad** (DM/SP) — vul *Werking in woorden* in bij een menu-item en bestel het: op het spelersblad verschijnt onder *Aan de tap* een badge met de naam van het drankje en die werking, tot de volgende lange rust. Een drankje zonder werking in woorden geeft géén badge.
- [ ] **Eén item per uitklap** (DM) — de menukaart toont per regel alleen naam en prijs; klik open voor de rest. Een nieuw item staat meteen open.
- [ ] **Begroetingen komen uit een tafel** (DM/SP) — koppel een dienst aan een tafel (of maak er een met *Nieuw*, die meteen opent in Tafels): bij elk bezoek kiest de dienst een regel. Een gewogen tafel werkt ook; de bereiken ("1-3: …") komen niet op het scherm van de speler. Geen tafel gekozen = de oude vaste zin.
- [ ] **Het logboek is opgeschoond** (ALL) — het blok heet *Archief*, met per soort een uitklap (met aantal) en documenten als gewone regel. Dungeons heten dungeons. Op een sessiekaart staan geen losse namenchips meer: die staan al in het regie-script.
- [ ] **Markt zonder dubbele kop** (DM) — het paneel begint bij *Gebieden*; de naam en het boekje staan al in de tabbalk. De uitleg staat in de boekjes, niet boven de velden.
- [ ] **Alles uit** (DM) — de knop heette *Laat de app kiezen* en zei niet wat hij deed: hij vinkt alle gebieden uit, waarna de Markt zelf een laag kiest.
- [ ] **Winkels staan dicht** (DM) — *Winkels* toont een uitklap met het aantal; open staat links de naam (klik opent het kaartje) en rechts de gebiedsketen.
- [ ] **Tempels is een overzicht** (DM) — geen opperpriester, locatiekaartje, achtergrond of begroeting op dit niveau: die horen bij de gód, en staan daar ook (portret, priesterbeeld, tempel-backdrop, priester-begroeting). Boven staan alleen de naam en de standaardprijzen.
- [ ] **Prijzen zijn niet in florinden** (DM) — zegen, eed, boete, een eigen prijs per god, en de prijzen van detective/waarzegger/magizoöloog zijn één vrij bedrag: "2,50", "5 gp 2 sp" of een kaal getal (= hoofdmunt). Het label zegt geen "(fl)" meer; dat was Grisburghs munt.
- [ ] **Het portret draait om** (ALL) — heeft een personage inspiratie, een klaargezet level, iets van de tap, uitputting of een vloek, dan wisselt zijn portret elke paar seconden met een ronde badge in de kleur van dat soort. Hover pauzeert. Meerdere tegelijk cyclen door.
- [ ] **Eén beweging tegelijk** (ALL) — de beweging is van de zwáárste badge en blijft staan terwijl het portret in beeld is: level omhoog wint van inspiratie, inspiratie van een vloek. Bij `prefers-reduced-motion` geen beweging maar een rustige overgang.
- [ ] **Het kaartje bij een badge** (ALL/SP) — klik het portret: per badge staat er wat het is, waar het vandaan komt en tot wanneer. *Gebruiken* / *Weghalen* voor wat van jou is; uitputting en een vloek zeggen *vraag je DM* en weigeren dat ook echt server-side.
- [ ] **Gunnen** (DM) — Verzoeken → Gunnen: per speler een rij met Inspiration, Level en Exhaustion −/+. Een knop die aanstaat trekt het weer in. Inspiratie zat achter een rechtermuisklik op de partybalk, level omhoog onderaan Rust, en uitputting had geen knop.
- [ ] **Level omhoog staat niet meer bij Rust** (DM) — daar staat nu een verwijzing naar Gunnen, plus de knop voor de hele party ineens.
- [ ] **Gunnen en Verzoeken zijn twee secties** (DM) — een balk met twee tabjes: bij *Gunnen* geef jij iets, bij *Verzoeken* vraagt een speler iets. Ze stonden onder één kop, en dan lijkt gunnen een soort verzoek.
- [ ] **Een klik hertekent alleen zijn eigen regel** (DM) — klik op Inspiration, Level of Exhaustion: alleen die regel verandert. *Dit was stuk:* het hele tabblad werd opnieuw getekend, wat als een pagina-herlaad las.
- [ ] **Exhaustion zegt wat het is** (DM) — het woord staat erbij, het getal kleurt pas rood zodra er iets op staat, en bij een personage zonder spelersblad zegt de melding dat dat eerst moet.
- [ ] **De ster verdwijnt na gebruik** (SP) — verzilvert een speler zijn level, dan gaat de badge meteen van zijn portret. *Dit was stuk:* het tegoed werd wel opgemaakt maar er ging geen signaal uit, dus de ster bleef staan tot je verversste. Idem voor een drankje en een trede uitputting na een lange rust.
- [ ] **Missiebord op een telefoon** (ALL): boven het bord staan de kolommen met hun naam voluit; je veegt van de ene naar de andere en de gekozen naam schuift in beeld
- [ ] **Geen factieband op het bord** (ALL) — het prikbord gaat over wat er te doen is, niet over wie je bent; je rangen staan op Mijn karakter → Facties.
- [ ] **Een penning bij Vragen** (DM) — het aantal openstaande verzoeken staat als rood penninkje naast *Verzoeken* in de subtabbalk, én op de knop in de zijbalk.
- [ ] **De tabbalk loopt van nu naar ooit** (DM) — *Aan tafel* (Rust, Post, Tafels, Vragen), dan *voorbereiden* (Aktes, Gevecht, Loot), dan *standaard* (Diensten, Media, Geluiden). Instellingen staat los bovenaan. Gevecht en Loot zijn voorbereiding: hier bouw je de bibliotheek, de encounters en de loot-events — het draaien gebeurt op het gevechtsscherm en via de regiebalk.
- [ ] **De Meesterkamer past op een telefoon** (DM) — loop alle tabbladen en alle dienst-subtabs langs op een smal scherm: niets schuift horizontaal, niets verdwijnt onder de zijbalk. *Dit was stuk:* `.dm-setup-name` had `flex: 1` zonder `min-width: 0`, dus een lange naam als "Dummy Drakenbaard" duwde de deelnemersrij — en daarmee het hele tabblad — voorbij de rand. Ook de knoppen in een tabkop (Aktes had er 312px aan staan) en de knopjes op een lootregel wikkelen nu.
- [ ] **Namen zonder teken** (DM) — de knoppen heten *Mannennaam* en *Vrouwennaam*, zonder ♂/♀ ervoor: het woord zei het al.
- [ ] **Een god werkt als een dienst** (DM) — per god een uitklapkaart met *Kaartje van de god*, *Kaartje van de priester* en *Locatiekaartje* als zoekvelden (waren drie keuzelijsten met honderden namen). De locatie levert de achtergrond van het altaar. Koppel je een godkaartje aan een god zonder naam, dan wordt de naam van dat kaartje overgenomen.
- [ ] **De priester heeft een begroetingstafel** (DM/SP) — zelfde logica als een dienst: koppel een tafel of maak er een met *Nieuw*. Bij elk bezoek wordt er één regel gekozen. Geen tafel = de oude vaste zin.
- [ ] **Eigen prijs is nu duidelijk** (DM) — het heet *Eigen prijs voor een zegen*: wat een eenmalige zegen bij díé god kost. Leeg = de standaardprijs boven. Alle tempelbedragen nemen kommanotatie aan ("3,50" wordt 3 fl 5 kn).
- [ ] **Een god vult zichzelf aan** (DM) — kies een *Locatie*: de priester komt uit de betrokkenen van dat kaartje. Tik een godnaam die als kaartje bestaat: het godveld vult zich. Allebei gestippeld, allebei te overschrijven.
- [ ] **Drie prijzen per god** (DM/SP) — zegen, eed én boete kunnen per god afwijken; er was er maar één. Leeg = de standaardprijs. De speler ziet het bedrag dat ook echt afgeschreven wordt.
- [ ] **De zegeningen van een god staan erbij** (DM) — onderaan een god staan zijn zegeningen, eden en vloeken uit het archief, met een doorklik naar het kaartje. Er stond alleen "beheer die in het archief".
- [ ] **Voorbeelden zijn agnostisch** (DM) — een nieuwe god zegt *Naam van de god* / *Waar hij over gaat* / *Waaraan je hem herkent*, niet Matall en zijn aambeeld.
- [ ] **Domein en symbool komen van het kaartje** (DM/SP) — koppel een god aan zijn personagekaartje (`subtype: god`): *Domein* en *Heilig symbool* staan al op dat kaartje en worden hier overgenomen (gestippeld, te overschrijven). Ook de speler krijgt wat op het kaartje staat, tenzij je hier iets anders invult.
- [x] **Een altaar dat je niet kent, zie je niet** (SP) — een god verschijnt pas als het locatiekaartje van zijn altaar zichtbaar is voor die party. Een god zonder locatie staat er altijd; de DM ziet alles. *Dit was lek:* wie de tempel binnen mocht zag álle goden, inclusief naam, domein en zegeningen van altaren waar ze nooit geweest waren. *(gedekt: `tempel` → verbergt een god wiens locatie de party nog niet kent, toont hem zodra het kaartje onthuld is, en laat de DM altijd alles zien)*
- [ ] **Een factie koppel je zoals een dienst** (DM) — *Organisatie*, *Locatie* en *Hoofd* zijn zoekvelden (waren keuzelijsten met honderden namen). Het hoofd volgt uit de betrokkenenlijst van de organisatie — diezelfde lijst die het organogram op dat kaartje tekent. Nog geen naam? Dan neemt de factie die van de organisatie over.
- [ ] **De factie begroet uit een tafel** (DM/SP) — koppel er een tafel aan, of maak er een met *Nieuw*: het hoofd zegt bij elk bezoek iets anders. Geen tafel = de oude vaste zin.
- [ ] **Een uitnodiging heeft een handschrift** (DM/SP) — kies bij de uitnodigingsbrief een handschrift (dezelfde lijst als documenten en de snelle post) en stuur hem: de brief draagt dat handschrift. *En:* de standaardtekst noemt niet langer Grisburgh, dus hij klopt ook in een andere campagne.
- [ ] **Een dienst met twee functies** (DM/SP) — zet bij Instellingen → Campagnes en modules *Aan de tap* uit: het menu verdwijnt uit het herbergpaneel (met een regel die zegt waar je het weer aanzet) en de speler ziet het tabje niet meer; overnachten blijft gewoon. Idem voor *Roddels* (herberg), *Eden en vloeken* (tempel), *Strijdperk* (gokhuis) en *Adoptie* (magizoöloog).
- [ ] **Uit betekent ook op de server uit** (SP) — met *Roddels* uit levert een lange rust in de herberg geen roddels op en weigert `POST /herberg/vraag`; met *Eden en vloeken* uit weigert `POST /tempel/eed`. Een verborgen knop is geen slot.
- [ ] **Alleen een bed** (SP) — zet bij de herberg zowel *Roddels* als *Aan de tap* uit: de speler leest dat er bedden zijn en verder niets, in plaats van een lege tabbalk.
- [ ] **Een deel kan niet zonder zijn dienst** (DM) — zet de hele herberg uit: *Aan de tap* staat grijs en is niet aan te vinken, want er is niets om een deel van te zijn.
- [ ] **Het organisatiekaartje wijst terug** (ALL) — open het kaartje van een organisatie die aan een factie hangt: onder Informatie staat een deur naar die factie, met haar embleem. De koppeling was alleen van de factiekant te zien.
- [ ] **Betrokkenen als lid** (DM) — staan er op het organisatiekaartje mensen die nog geen lid van de factie zijn, dan verschijnen ze onder de ledenlijst als knop; één klik maakt hen lid, met hun rol als rang.
- [ ] **De uitklap zegt wat erin zit** (DM) — *Kaartjes, leden, brief en rangen* in plaats van "Configuratie bewerken". Het oogje en het renown blijven erbuiten: dat is wat je aan tafel aanraakt.
- [ ] **Leden komen van het organisatiekaartje** (DM/SP) — open een factie met een organisatie: de ledenlijst is de betrokkenenlijst van dat kaartje (met een link erheen), en hier zet je alleen hun **rang**. Toevoegen of weghalen doe je op het kaartje — daar tekent diezelfde lijst het organogram. Een factie zónder organisatiekaartje houdt haar eigen lijstje.
- [ ] **De migratie is gedraaid** (DM) — de drie leden van *De Coöperatie* staan nu op het kaartje van *Druïden van het Amberwoud*, met "Leider" bewaard als rang. Back-ups staan als `meta.json.voor-factieleden.bak` en `entities.json.voor-factieleden.bak`.
- [ ] **Het zoekicoontje op de Markt is te zien** (SP) — het vergrootglas stond op dezelfde doorzichtigheid als de placeholder, maar een icoon is dunne lijnen: bij gelijke alpha verdwijnt de streep waar de tekst nog leest.
- [ ] **Filter achter een trechter** (SP) — op de Markt staat naast het boekje een trechterknop; de gebied- en factiechips verschijnen pas als je hem opent. Staat er een filter aan, dan blijven ze staan (en kleurt de knop) — een actief filter dat je niet ziet is de ergste soort.
- [ ] **Sfeertekst staat er één keer** (SP) — in een winkel stond hij boven én in de voorraadweergave; nu alleen die tweede, want daar hoort ook het sfeerbeeld bij.
- [ ] **Geen zwevende uitleg meer** (SP) — hoveren over een voorwerp geeft geen tooltip; klikken opent het kaartje, waar diezelfde tekst mét beeld staat. *Dit was stuk:* die tooltip stond `absolute` met viewport-coördinaten, dus hij rekte het document op — er verscheen een scrollbalk en het hele blad schoof een streep naar links.
- [ ] **Een boekje in de winkel** (SP) — in een winkel staat naast *Terug naar de markt* een boekje over kopen: het humeur van de winkelier, onderhandelen, uitverkocht, en dat je op een naam kunt klikken voor het kaartje. Het boekje van de Markt gaat over vínden, dit over kopen.
- [ ] **Een winkel kan inkopen** (DM/SP) — op het winkeltabblad van een locatie staat nu *Koopt in van spelers*, met het percentage van de winkelprijs dat hij betaalt. De server kon dit allang; er was geen veld om het aan te zetten, dus kon een speler nergens iets verkopen. Zegeningen, gunsten en class-features blijven buiten de handel.
- [ ] **Elke module parseert** (TEST) — `tests/frontend-imports.test.js` draait `node --check` op een .mjs-kopie van elk bestand in `public/js`. Vangt de valkuil die in dit project drie keer toesloeg: een backtick in een HTML-commentaar binnen een template literal sluit die literal, en de app laadt stil niet meer. Pariteit tellen helpt niet — twee backticks breken evengoed.
- [ ] **Verkopen is een aanbod, geen afrekening** (SP+DM) — koopt een winkel in, dan staat onder de voorraad je eigen boedel met het bod erbij. *Aanbieden* stuurt het naar de DM; er verandert nog niets aan beurs of boedel. Bij **Verzoeken › Aangeboden aan een winkel** staat het bedrag voorgevuld in een veld dat de DM mag overtypen — afdingen gebeurt aan tafel. Uitbetalen boekt wat er staat op de gedeelde beurs (of op de speler als die uit staat) en haalt het voorwerp uit de boedel; bij een stapel alleen het aangeboden aantal. Weigeren laat alles staan.
- [x] **Een winkel die niet inkoopt laat niets zien** (SP) — staat *Koopt in van spelers* uit, dan is er geen verkoopblok, geen knop en geen regel die vertelt dat het bestaat. De route weigert het ook (409) als je er langs de UI om heen gaat. *(gedekt: `winkel-en-rust` → toont de verkoopkant alleen als de winkel inkoopt)*
- [ ] **Humeur en onderhandelen zijn weg** (DM) — geen humeurmeter in het winkellog, geen kortingsbanner, geen onderhandelknop. Ze hingen allemaal aan de DC-worp die er al uit was; het bod van de winkel plus het veld bij Verzoeken doet nu hetzelfde werk.
- [ ] **Markt: opslaan staat onderaan** (DM) — de knoppen *Opslaan* en *Alles uit* staan onder de winkellijst in plaats van halverwege het blad, en de streep die daar dwars doorheen liep is weg.
- [ ] **Sfeergeluid uitzetten waar je het hoort** (SP+DM) — naast het boekje van een dienst staat een luidsprekertje: tik en de loop dempt, tik nog eens en hij komt terug. De keuze staat op je eigen toestel en geldt voor álle loops (dienst én rust), net als de knop in de kopbalk — die twee lopen gelijk. Heeft een dienst geen loop ingesteld, dan staat de knop er niet: een dempknop voor stilte belooft geluid dat er niet is.
- [ ] **Je eigen dier in het gevecht** (SP) — zet een geadopteerd dier in een gevecht en kijk als zijn baasje: je leest zijn echte HP en zijn statblock, niet "licht gewond". Een vijand blijft een woord met een balk. Hetzelfde geldt voor alles wat een speler oproept (`ownerId`); andere spelers en hún dieren blijven vaag.
- [ ] **Wat spelers van andermans HP zien** (DM+SP) — Instellingen → *In het gevecht* heeft drie standen. **Binair**: geen balk en geen woord, alleen wie eruit ligt. **Staat** (standaard): het woord plus een balk op tienden, zoals het altijd was. **De cijfers**: 34/52. Zet hem om, herlaad als speler, kijk op de battle map. Let op wat er in álle drie hetzelfde blijft: AC en het statblock zijn niet te zien tenzij de party het wezen in het bestiarium heeft bestudeerd — anders geeft één schakelaar de hele Magizoöloog weg. Alleen bij *binair* houdt de instelling ook de HP van een bestudeerd monster tegen; het statblock blijft dan gewoon leesbaar.
- [ ] **De standaard verandert niets** (DM) — een campagne die de stand nooit heeft aangeraakt heeft geen `combatHp` in meta.json en speelt als vanouds. Zet je hem op *staat*, dan wordt de sleutel weer verwijderd in plaats van weggeschreven.
- [ ] **Boekjes weten wie er leest** (DM+SP) — open het boekje bij een dungeonkaart. Als DM krijg je zes stappen (fog of war, kamers tekenen, doorgangen leggen, symbolen, vondsten, party-toegang); als speler drie, over verkennen en wat de symbolen betekenen. Eén sleutel, één plek om te bewerken: in de bewerker staat per stap *Wie leest dit?* en de DM ziet daar álle stappen, ook die van de spelers. Blijft er voor een rol niets over, dan hoort ook de knop weg te zijn.
- [ ] **Een factiekaart in tabjes** (DM) — klap een factie uit: vier tabjes in plaats van één waslijst. *Algemeen* (naam, embleem, beschrijving, de drie koppelingen, begroeting, zegel), *Leden*, *Brief*, *Rangen*. Welk tabje openstond en of de kaart uitgeklapt was blijft staan als het paneel zichzelf hertekent — anders sprong je na elke rangwijziging terug naar Algemeen.
- [ ] **Zegel en briefhoofd kies je op kleur** (DM) — waar "hout/metaal/staal" in een keuzelijst stond, staan nu vier lakzegels met het embleem van de factie erin. Wissel je het embleem, dan veranderen de zegels mee.
- [ ] **Leden komen uit het organogram** (DM+SP) — het rangveld en de eigen ledenlijst zijn weg; wat je ziet is het organogram van het organisatiekaartje, met een link erheen. Koppelen vanaf het kaartje van een personage (*Waar hoort dit bij?*) schrijft in datzelfde organogram. Bij de spelers staat wie niemand boven zich heeft onder **Leiding**, de rest onder de naam van zijn chef.
- [ ] **Diensten hernoemen bij Toegang** (DM) — de eerste kolom van de toegangstabel is een invulveld met de naam zoals die in jouw campagne heet. Eén scherm waar je ze allemaal in één keer omdoopt; hetzelfde veld als op het tabblad van de dienst zelf.
- [ ] **Renown hoort bij de rang** (DM) — in het tabje *Rangen* staat per rang een veld *vanaf … renown*; het losse veld met komma's is weg. Een rang toevoegen geeft meteen een getal (één boven de hoogste). Tik je een lager getal in dan de rang erboven, dan springt de ladder zichzelf op volgorde. Een factie die je nooit opnieuw opslaat houdt haar oude drempels — die verhuizen bij de eerste save naar de rangen.
- [ ] **Een gunst is van twee kanten te zien** (DM+SP) — hang een voorwerp aan een rang en open daarna het kaartje van dat voorwerp: bij *Waar hoort dit bij?* staat **Gunst — <rang>** met de factie erachter, klikbaar. Kent de party de factie nog niet, dan staat die regel er voor hen niet: anders verklapt een zwaard dat er een gilde achter zit.
- [ ] **Vijf soorten gunst per rang** (DM+SP) — in het tabje *Rangen* kies je per regel wat voor gunst het is: **Afspraak** (regel in de boedel), **Voorwerp** (met aantal), **Winkel** (gaat open voor de party en verschijnt op de Markt), **Hulp** (in te roepen, met duur en rustpauze) of **Titel**. Elke soort toont alleen zijn eigen velden. Van soort wisselen wist de velden van de vorige — een halve gunst leest de server toch niet. Bestaande gunsten (de oude `boons` en het losse titelveld) staan er automatisch als *Voorwerp* en *Titel* in.
- [ ] **Hoe het bij de speler aankomt** (SP) — op het factiescherm en het spelerstabblad staat per behaalde rang een rij chips: elk met het icoon van zijn soort, klikbaar als er een kaartje achter zit. Een afspraak zonder korte naam toont de regel zelf — die viel eerst helemaal weg. Titel en hulp worden niet in de boedel gelegd: de titel staat op de ladder, hulp vraag je met de knop bij de factie.
- [ ] **Meer dan één ding aan één rang** (DM+SP) — hang bijvoorbeeld een winkel én een voorwerp aan dezelfde rang en geef de party genoeg renown. De DM-melding noemt ze allebei bij naam ("De Stille Toonbank ging open · Zwaard van de Hagen"); hij keek eerst alleen naar de afspraken en zei bij die combinatie dus helemaal niets. De spelers krijgen een toast met de rangnaam en wat eraan hing, klikbaar naar het factiescherm — ook als ze op een ander tabblad staan.
- [ ] **Een rang mag meer vragen dan renown** (DM+SP) — onder de rangnaam staat *en pas bij level … / … voltooide missies*. Leeg = geen eis. Bij de speler verschijnt de eis met een vinkje of een slotje naast de trede: voorrekenen, niet blokkeren — de rang volgt uit de renown en jij beslist aan tafel. **Let op bij het naspelen:** dit veld bestond al server-side maar stond niet in het paneel, dus elke keer dat je op *Opslaan* drukte werd een bestaande eis gewist. Controleer of de eisen die je zet een ronde door Opslaan overleven.
- [ ] **Een factie-missie levert renown op** (DM+SP) — maak op het **prikbord** een missie met *Hoort bij* een factie en een **renown-beloning**, schuif hem van Verborgen naar Beschikbaar, laat de party hem aanvragen en zet hem daarna op Voltooid. De renown komt er nu echt bij, inclusief alles wat een rangstijging ontgrendelt en de toast bij de spelers. Twee dingen die eerder stilzwijgend misgingen: een nieuwe missie raakte bij het aanmaken zijn factie en beloning kwijt (alleen een tweede keer opslaan hielp), en het bord schreef bij Voltooid alleen de status weg zonder uit te betalen. Heen en weer schuiven betaalt niet twee keer.
- [ ] **Een factie bewerk je in een eigen venster** (DM) — in de lijst staat alleen de stand: oogje, embleem, naam, renown en rang, een veld om renown toe te kennen, *Stuur uitnodiging* en *Bewerken*. Die laatste opent een venster met de vier tabjes. Een nieuwe factie opent meteen dat venster (in de lijst valt er nog niets aan te zien). Onderin staan Verwijderen, Sluiten en Opslaan.
- [ ] **De uitnodigingsbrief heeft dezelfde velden als de post** (DM+SP) — afzender (leeg = het hoofd van de factie), onderwerp, datum in de spelwereld, handschrift, briefhoofd en inhoud, plus de kleur van de lak. Verstuur er een en kijk bij de speler of de datum en het gekozen briefhoofd meekomen.
- [ ] **Een regiestap biedt een missie aan** (DM) — in de akte-editor staat bij *Regie-script* een knop met een perkamentrol: *Missie aanbieden*. Hij toont de missies die nog **verborgen** staan (de rest valt niets meer te onthullen). Onthul je de stap tijdens het spelen, dan gaat die missie voor de actieve groep naar **Beschikbaar** en staat hij in het interieur van zijn factie. De missie zelf maak je op het prikbord; daar hangt hij ook aan zijn akte.
- [ ] **Het factievenster op een telefoon** (DM) — de tabbalk schuift in plaats van af te kappen, labels staan boven hun veld, het organogram schuift in zijn eigen bak, en de knoppen onderin vallen netjes af. De streep onder het actieve tabje loopt mee (stond eerst vast op *Algemeen* omdat het kaartje in de lijst erachter voor de bak werd aangezien).
- [ ] **De kop op het factiescherm** (SP) — hij staat op de achtergrond van de campagne en was donkerbruin op een nachtelijke stad. Nu licht met een donkere schaduw. Hij toont ook de naam die je zelf instelde in plaats van het woord "Facties".
- [ ] **Het gokhuis: gokken boven het strijdperk** (DM) — *Gokken* staat nu als eigen onderdeel boven *Strijdperk*. Wat loopt staat open; wat afgelopen is zit in een uitklap die dicht begint. Onder elke weddenschap staat wie erop gewed heeft, met portret en naam, waarop en hoeveel — en na afloop een vinkje of kruisje.
- [ ] **De uitslag valt na de lange rust** (DM+SP) — het veld *Duur (minuten)* is weg; een weddenschap op automatisch valt zodra de party een lange rust heeft gehad. Bij de speler staat "na de lange rust" in plaats van een aftellende klok die tijdens een pauze doorliep. Weddenschappen die al met een tijdstip in de data staan blijven op dat tijdstip vallen.
- [x] **Kansen moeten 100% zijn** (DM) — maak een weddenschap met kansen die optellen tot 90: zowel het formulier als de server weigert het, met het getal dat je wél hebt erbij. Ook bij het bewerken van een bestaande. *(**Niet** gedekt — de controle stond in de route maar nergens in een toets. Op 26 nov 2026 bij geschreven: `tweespalt` → weigert kansen die niet op honderd uitkomen, mét het getal dat je wél hebt in de melding, en één optie blijft geweigerd.)*
- [ ] **Een partij heeft een gevecht** (DM) — bij elke partij in het strijdperk staat *Gevecht*: kies de encounter die deze tegenstander is, en er verschijnt een knop om hem meteen te starten. Voor Grisburgh staan de zes partijen al gekoppeld (Berserker CR 2, Minotaur CR 3, Gladiator CR 5, Hill Giant CR 5, Frost Giant CR 8, Stone Golem CR 10), met de naam van de tegenstander in het gevecht — je vecht tegen Gorgo Hoornkop, niet tegen "Minotaur of Baphomet".
- [ ] **De uitnodiging is een kennismaking** (DM) — de knop verdwijnt zodra hij de deur uit is (*Uitgenodigd*) én zodra de party al renown heeft bij die factie (*Kennen elkaar al*). De route weigert het in beide gevallen ook zelf met een 409, zodat de regel niet aan een scherm hangt.
- [ ] **Een gevecht bewerk je in een eigen venster** (DM) — op het kaartje in de lijst staan nog twee knoppen: **Bewerken** en **Vechten**. Verwijderen zat daar tussenin en is één misklik van een gevecht dat je kwijt bent; dat staat nu in het venster bij de andere instellingen. De lijst blijft staan terwijl het venster open is, en het venster heeft zijn eigen boekje.
- [x] **Eén partij tegelijk in het strijdperk** (SP) — schrijf je in voor een partij en probeer je daarna voor een ándere in te schrijven: dat weigert nu (409) met de naam van de partij waar je al staat. Eerder kon je op alle affiches tegelijk staan en vijf keer inleg betalen voor één avond. Een verslagen tegenstander blijft gesloten. *(gedekt: `tweespalt` → een tweede inschrijving geeft 409 met "al ingeschreven")*
- [ ] **Een inschrijving staat bij Verzoeken** (DM) — hij stond alleen in het gokhuis, dus je moest er langslopen om te zien of er iemand in het zand stond. Nu ook onder *In het strijdperk* bij Verzoeken, meegeteld in het cijfer op het tabblad, met dezelfde twee knoppen. Afhandelen op de ene plek ververst de andere.
- [ ] **Weetjes van de detective komen uit een tafel** (DM) — hetzelfde veld als bij een begroeting: kiezen, *Nieuw* maakt er een met je bestaande regels erin, *Bewerken* opent hem bij Tafels. Zolang je nog een eigen lijst hebt staan meldt hij dat, met het aantal regels.
- [ ] **Geen dubbele aanwijzing bij de detective** (SP) — onder het zoekveld stond "Begin met typen om te zoeken" terwijl er "Typ een naam…" in het veld staat. Die regel meldt nu alleen nog dát er niemand van die naam bekend is.
- [ ] **De waarzegger: iconen die kloppen** (DM+SP) — er stond een bliksemschicht bij *ruiken*, een muispijl bij *voelen* en een laboratoriumkolf bij *proeven*; bij de speler waren ze weer anders (bliksem bij horen, hartje bij voelen). Nu dezelfde vijf aan beide kanten: oog, bel, wind, drank, hand — en een schietschijf bij de concrete kern.
- [ ] **Een zintuig mag een tafel zijn** (DM) — per zintuig kun je een vaste zin laten staan óf een tafel kiezen; dan ziet de ene ziener vuur en de andere een gezicht in het water. *Nieuw* maakt er een met je huidige tekst erin. De tafelkeuze hoort bij de akte, dus wisselen van akte wisselt ook de tafels.
- [ ] **Geen uitleg over de actieve akte** (DM) — de regel "Actieve akte: … · spelers voorzien nu …" is weg; dat lees je af aan de keuzelijst eronder. De waarschuwing dát er geen akte loopt blijft, want dan is de dienst dicht.
- [ ] **Een bewegend portret op een kaartje** (DM+SP) — het filmpje-veld stond alleen bij een speler (voor de landingspagina). Nu bij elk personage: kies er een op het kaartje en het portret in de kop van het detailvenster beweegt. Zelfde bestand (`<id>_video`), zelfde grens (8 MB), en hij stopt na zes seconden. Geen filmpje of een stuk bestand: dan staat er gewoon de foto — die ligt eronder.
- [ ] **Adoptie staat bij de Magizoöloog** (DM) — het tabblad ging alleen over onderzoek. Nu staat het hele aanbod eronder: elk adopteerbaar dier met zijn prijs, en of hij vrij is of bij een party woont (met de naam die zij hem gaven). Een overleden dier blijft staan maar grijs. Aanbieden doe je nog steeds op het kaartje van het dier zelf.
- [ ] **Bereikbaarheid hoort bij de akte** (DM) — bij Toegang stond een knop *In <campagne> — klik om te verlaten* met een lijst uitzonderingen eronder. Die is weg: wat er te bereiken is stel je in bij de akte zelf, onder *Instellingen* bij *Bereikbaar*, met twee nieuwe knoppen **Alles dicht** / **Alles open** voor het grove gebaar. Toegang wijst er nu naartoe. Een campagne waar de oude schakelaar nog aanstaat blijft werken zolang hij aanstaat — de server leest hem nog.
- [x] **Een roddel is nu van jóuw party** (DM+SP) — dit was een echte fout: "al verteld" stond op het kaartje zelf en gold dus voor de hele campagne. Hoorde party 1 iets in de herberg, dan zag party 2 diezelfde roddel meteen op dat kaartje staan zonder hem ooit gehoord te hebben — en kreeg hem daarna nooit meer te horen, want hij was uit de pot. Nu per party, net als een geheim, en elke roddel heeft een eigen id (zodat verslepen of er een tussenuit halen de stand niet verschuift). Wat je party's al hadden gehoord is bij de migratie naar alle drie gekopieerd. *(**Niet** gedekt, en erger: de toets die erover ging controleerde het **oude** campagnebrede veld, dat de server sinds de verhuizing niet meer aanraakt — hij slaagde dus om de verkeerde reden. Op 26 nov 2026 vervangen door `tests/roddel-per-party.test.js` (4), die twee tafels naast elkaar zet. Kanarie: zet de stand terug op het kaartje en alle vier vallen om.)*
- [ ] **`gid` betekent twee dingen** (beheerder) — bij `PUT /entities/:type/:id/secret` is `gid` de **regel**-id; bij `PUT /entities/:type/:id/flavour` is het de **groep**-id en wijst `index` de regel aan. Twee routes die vlak naast elkaar leven en hetzelfde woord anders gebruiken; wie de een kent, trapt in de ander. (Gemerkt op 26 nov 2026 bij het schrijven van de roddeltoets — die onthulde eerst bij een groep die niet bestond en liep stil door. Hernoemen kost een client-wijziging, dus voorlopig staat het in de toets.)
- [ ] **De spelerskeuze op de telefoon** (DM) — "Speler:" stond halverwege de namenlijst zodra die over meer regels wikkelde. Nu boven de namen op een smal scherm, en anders op de eerste regel uitgelijnd.
- [ ] **De detective strooit een praatje rond** (DM+SP) — nieuwe deelfunctie `gock-geruchten`, standaard **uit** (het is een chanteur-mechaniek; zet hem aan bij Instellingen). Een speler kiest een kaartje dat zijn party kent, schrijft zelf wat er rond moet gaan en betaalt. Het komt bij **Verzoeken** met de tekst in een bewerkbaar veld: jij tekent af en mag hem overtypen. Bij akkoord wordt het een roddel op dat kaartje, de herberg trekt hem naar voren, en de speler krijgt een brief van de detective plus een buff tot zijn volgende lange rust. Er wordt één keer gerold: op een 1 slaat het terug en staat het praatje op de spelers zelf. Weigeren stort het geld terug. Een geplant praatje gaat alleen rond bij de party die het plantte.
- [ ] **Een eigenschap lezen wist hem niet meer** (SP) — op het spelersblad was de hele chip bij *Weapons & damage cantrips* de verwijderknop. Op een telefoon, waar je niet kunt hoveren, betekende "even lezen wat Finesse ook alweer is" dat je hem kwijtraakte. Nu verwijdert alleen het kruisje; de chip toont de uitleg.
- [ ] **De uitlegballon gaat weer dicht** (SP+DM) — hij hing aan hover, en een tik op een telefoon stuurt wel een mouseover maar nooit een mouseout: hij bleef staan. Nu sluit hij bij de volgende aanraking, bij scrollen, met Escape, en anders na zes seconden. Hij blijft ook binnen het scherm in plaats van er rechts vanaf te hangen.
- [ ] **De knapzak springt niet meer terug** (SP) — een charge verbruiken of een aantal bijstellen hertekende de carrousel en zette hem terug op het eerste voorwerp; dat leest als "de pagina herlaadt". Hij houdt nu zijn plek, tenzij de lijst zelf verandert.
- [ ] **De plusknop bij Speed** (DM) — deed niets zodra je als DM naar het blad van een ánder keek: de handler las `state.characterId`, en dat is leeg voor een DM. Vier handlers hadden dezelfde fout (snelheden erbij, weghalen, opslaan). Ze lezen nu wiens blad er openstaat.
- [ ] **Exhaustion staat gecentreerd** (SP+DM) — het woord stond naast de zes bolletjes, wat de rij scheeftrok. Nu kopje erboven en de bediening eronder, zoals bij Temporary HP.
- [ ] **Uitleg bij features en traits** (SP) — de woordenlijst hing er niet achter, terwijl een feature vol D&D-termen staat. Dezelfde ballonnen als in het spreukenboek, in beide laadpaden (opgeslagen tekst én opgezochte SRD-tekst).
- [ ] **Een gevulde testomgeving** (DM) — `node scripts/demo-diensten-vullen.js <campagne> --schrijf` legt ladders met rangen en gunsten neer, renown en zichtbaarheid per party, begroetingstafels, post, missies in elke kolom en roddels. Op de Test-campagne gedraaid: twee ladders van zes rangen, dertien brieven, vier missies.
- [ ] **Features & Traits is één tabblad** (SP) — het blok *Features & Traits* op het personageblad en het tabblad *Progressie* toonden dezelfde features: één keer als kaart met een plaatje, één keer als uitklapregel. Het blok is weg, het tabblad heet nu **Features**. Wat de lijst uniek maakte zit op de kaart zelf: open een feature en je ziet de ladingen (klikbaar), het aantal (− en +) en je eigen aantekening. Een eigen kenmerk toevoegen gaat met **+** in de kop van dat tabblad; dat opent nu een venster in plaats van een inline formulier. Controleer bij een personage met ladingen (een Monk met *Monk's Focus*) of de teller nog werkt en of je aantekening bewaard blijft.
- [ ] **De opslaanknop staat onderaan** (DM) — in elke dienst staat hij nu in een eigen voet met een streep erboven, rechts uitgelijnd (op een telefoon over de volle breedte). Bij de magizoöloog hing hij middenin, want de sectie *Adoptie* liep eronder door; bij de waarzegger stond hij vóór *Voorspellingen per akte*, dat nu een eigen blok met een eigen voet is. **Ctrl+S** (of ⌘S) drukt de zichtbare opslaanknop in en houdt het opslaanvenster van de browser tegen.
- [ ] **Het DM-veld op de landingspagina** (allen) — het was breed, gecentreerd en doorschijnend, en viel daardoor over de titel. Oorzaak: `.landing-pw-input--dm` stond hoger in `theme.css` dan de basisregel, dus die won. Nu smal en rechts op een scherm, over de volle breedte onder de weg-terug-regel op een telefoon, met een eigen ondergrond.
- [ ] **CSS-modifiers die hun basis vóór zich hebben** (allen) — vijf regels deden niets: `.script-icon-btn--snd-on`, `.dm-loot-badge--mimic`, `.spell-edit-row--incant`, `.spell-edit-inp--incant` en `.sb-manage-input--sm` (het levelveldje in het spreukenboek was daardoor zo breed dat "Lager = geler papier" van het paneel af viel). Controleer: een geluidsknop in de akteregie staat groen als er geluid aan hangt, een mimic-badge bij loot is rood, het incantatieveld bij een spreuk is cursief, en het veld *Op welk level verkregen* is smal.
- [ ] **Uitleg bij skills en saves verdwijnt weer** (SP) — de aanwijzingen hingen aan het `title`-attribuut van de browser; op een telefoon bleef zo'n ballon hangen en hij vertelde bovendien niet wat een tik dóét. Nu dezelfde ballon als bij de wapeneigenschappen (weg bij de volgende aanraking, bij scrollen, met Escape, anders na zes seconden), en bij het bolletje staat wat de volgende tik oplevert.
- [ ] **Inhoud en Deze spreuk zitten in één paneel** (SP) — het spreukenboek had drie panelen die elkaar met de hand uitzetten: *Inhoud* schoof van links, *Beheer* van rechts en *Help* daar nog eens overheen. Nu één paneel met twee tabjes (*Inhoud*, *Deze spreuk*); de knoppen in de balk openen allebei hetzelfde paneel op hun eigen tabje. De uitleg zit in het gewone boekje in de balk, dus te redigeren per campagne en terug te vinden in `docs/helpteksten.md`.
- [ ] **Vegen lukt ook schuin** (SP) — de grens stond op 45 px verticaal, en een duim die 300 px opzij gaat zakt makkelijk verder; dan gebeurde er niets en leek vegen stuk. Nu telt de verhouding: minstens 50 px opzij én anderhalf keer zoveel opzij als omlaag.
- [ ] **Vegen door jouw voorwerpen** (SP) — de pijltjes staan links en rechts van het kaartje en daar is op een telefoon nauwelijks ruimte. Veeg het kaartje zelf opzij in *Jouw voorwerpen* en in *Zegeningen & Vloeken*; het subtabblad blijft staan (de veeg over het blad laat deze twee bakken met rust).
- [ ] **Het boekje bij een gevecht** (DM+SP) — de hulptekst *Gevecht* bestond al, maar er zat nergens een knop aan: je kon hem alleen vinden door in de instellingen te zoeken. Hij staat nu in de kop van het gevechtsvenster, naast minimaliseren, en klikken erop vouwt het venster niet in.

## Tafelscherm-effecten (1 okt 2026)

- [ ] **Een effect is overal zichtbaar** (DM op tafelscherm) — de laag hing bínnen het sfeerscherm op z-index 5, en de gevechtsweergave dekte dat volledig af: tijdens een gevecht zag je er niets van, precies het geval waarvoor je het wil. Hij hangt nu aan `<body>` op 99990. Start een gevecht, vuur **Wond** af en kijk of je de rode vignette over het gevecht ziet. Idem over een getoonde afbeelding, de dungeonkaart en een brief.
- [ ] **Zestien effecten uit één catalogus** (DM) — het sfeermenu toont ze in twee groepen: *Eenmalig* (wond, kritiek, genezing, bliksem, windvlaag, magie, aardbeving, glinstering) en *Blijft staan* (stervend, vuur, vrieskou, gif, regen, mist, duister, fluistering). Ze komen uit `lib/display-fx.js`, dus een nieuw effect verschijnt vanzelf ook in de Geluiden-tab en op de server-whitelist. Controleer dat een toestand oplicht zolang hij staat, dat een tweede toestand de eerste vervángt, en dat een flits er wél overheen gaat.
- [ ] **Scherm vrij** (DM) — haalt de lopende toestand weg; de knop vervaagt als er niets staat.
- [ ] **De klanken maken zichzelf** (DM op tafelscherm) — tien effecten hebben een gesynthetiseerde klank (dreun, klap, hartslag, gloed, tinkel, zwiep, donder, rommel, vlaag, ruis); er staat geen bestand tegenover. In de Geluiden-tab onder *Tafelscherm-effecten* kun je er een eigen bestand aan hangen; dat wint. Het kruisje zet hem terug op de gemaakte klank. Let op: de browser laat pas geluid toe ná één aanraking op dát scherm — na een herstart van de tablet dus één keer tikken.
- [ ] **Het scherm praat mee bij HP** (DM) — *Instellingen → In het gevecht → Het tafelscherm praat mee bij HP*, standaard uit. Aan: HP omlaag geeft **Wond**, een klap van minstens de helft van het maximum geeft **Kritiek**, 0 HP schakelt naar **Op sterven na dood** (blijft staan), en weer boven 0 geeft **Genezing** — maar de donkere toestand gaat pas uit als er níémand meer ligt. Tijdelijke HP en een nieuw maximum doen niets, en genezing onder een kwart van je maximum ook niet (anders pulseert het scherm bij elk punt dat je bijstelt). Rust, hit dice en een level-up vuren niets af: de haak zit alleen op de route waar een klap wordt opgeschreven. Vastgelegd in `tests/tafelscherm-fx.test.js` (11 tests).
- [ ] **Minder beweging** (allen) — zet in je systeeminstellingen "minder beweging" aan en vuur **Kritiek** en **Aardbeving** af: de kleur blijft, het schudden gaat eruit, en bliksem wordt een rustige verdonkering in plaats van geflikker.

## Zelf een dungeon tekenen (1 okt 2026)

- [ ] **Een getekende kaart aanmaken** (DM) — *Nieuwe dungeonkaart* heeft nu een keuze: **Plattegrond uploaden** (wat er was) of **Zelf tekenen**. Bij het tweede kies je hoe groot (vakjes breed × hoog, met het aantal voet ernaast), hoeveel voet één vakje is (standaard 5) en een stijl uit vijf voorbeeldjes: Grafkelder, Perkament, Grot, Blauwdruk, Riool. Verdiepingen kun je daarna toevoegen zoals bij elk ander gebouw.
- [ ] **Kamers klikken vast op het raster** (DM) — teken een rechthoek die expres schuin in een vakje begint en eindigt; de hoeken landen op hele vakjes. Houd **Alt** ingedrukt om er langs te tekenen (een schuine gang, een ronde put). Ook bij een ovaal en een polygoon.
- [ ] **De ondergrond klopt** (DM+SP) — rots rondom, vloeren in de kamers, het raster alleen bínnen de vloeren (ruitjes op massief gesteente leest als millimeterpapier) en muren eromheen. Wissel van stijl en kijk of alles meekleurt.
- [ ] **Alles eromheen werkt gewoon mee** (DM+SP) — mist per kamer per party, verbindingslijnen, conditie-iconen, kamers verslepen en hun punten verzetten, inzoomen op een kamer, loot en gevechten aan een kamer hangen. Dat is het hele punt: een getekende dungeon is dezelfde kaart met een raster, geen tweede systeem. Controleer vooral de mist bij een speler.
- [ ] **Bestaande kaarten veranderen niet** (DM) — een kaart zonder raster is precies wat hij was. Open er een met een geüploade plattegrond en kijk of zoomen, tekenen en mist onveranderd werken.

## Uit de stresstest (1 okt 2026)

- [x] **De XP van een gevecht klopt nu** (DM) — `GET /encounters/:id/xp` las `m.xp`, en dat staat op géén enkel monster in geen enkele campagne: de XP zit in `statblock.xp`. Elke optelling was dus 0, en het voorstel bij de XP-knop in de regie-balk bleef leeg terwijl die knop juist belooft dat je niet hoeft op te tellen. Start een gevecht met monsters die XP in hun statblok hebben en klik op XP uitdelen: er hoort nu een bedrag voorgesteld te worden. Vastgelegd in `tests/combat.test.js`. *(gedekt: `combat` → telt de XP van een gevecht op uit het statblok: vier ratten à 25 plus een hond van 700, en `zonderXp` blijft leeg)*
- [x] **Een verse campagne krijgt het goede bestiarium-formaat** (beheerder) — `monsters.json` werd aangemaakt als platte lijst `[]`, terwijl elke lezer `{ monsters: [...] }` verwacht. Onschuldig zolang hij leeg bleef, maar wie er met een script een monster in duwde zette een eigenschap op een array, en die gooit `JSON.stringify` stilzwijgend weg. Maak een nieuwe campagne aan, voeg een monster toe en controleer of hij na een herstart nog staat. Bestaande campagnes met de oude vorm blijven werken: de omvormer in `routes/api.js` stond er al. *(nagelopen 26 nov 2026 en **bewaakt**: `tests/verse-campagne.test.js` → schrijft elk bestand in de vorm die zijn lezers verwachten. Onderweg bleek dat `createCampaign` en `DEFAULTS` twee lijsten van hetzelfde zijn die al uit elkaar waren gelopen — zie de regels hieronder.)*
- [x] **Een campagne op volle grootte** (DM) — `node scripts/stresstest-vullen.js <campagne> --schaal 3 --schrijf` zet Veerspoort neer: 98 locaties, 90 personages, 5 facties met ladders, 4 aktes, 3 dungeons (één getekend op een raster), 20 eigen monsters, 60 gevechten op een CR-ladder, 24 voorwerpen, 18 missies en 18 archiefstukken. Loop daarmee de zware schermen langs: het zoekveld over het archief, de relatiemap, de Markt, het prikbord. `--weg` haalt het er weer uit; alles wat het script maakt begint met `st_`. *(proefdraai 26 nov 2026 op sandbox, schaal 3: alle aantallen uit deze regel komen er letterlijk uit — 98 locaties, 90 personages, 5 facties, 4 aktes, 3 dungeons, 20 monsters, 60 gevechten, 24 voorwerpen, 18 missies, 18 archiefstukken. Niet geschreven; het doorlopen van de zware schermen staat nog open.)*
- [x] **Losse backups opruimen** (beheerder) — `node scripts/backups-opruimen.js --alle --houd 5` laat zien wat er zou verdwijnen; met `--weg` gebeurt het echt. Het gaat alleen om de losse kopieën in de wortel van een campagne (`entities.bak.…`, `meta.json.voor-demo.bak`, `*.corrupt.…`) die migraties en eenmalige scripts achterlaten — de roterende backups in `backups/` beheert `writeJSON` zelf. Wat wegvalt gaat eerst in één tar.gz in `backups/`, dus het is omkeerbaar. Op 1 okt 2026 gedraaid: 72 bestanden, 19 MB (waarvan 18,4 MB in Grisburgh). *(gedraaid 26 nov 2026 tegen de **live** data: 33 bestanden, 23,2 MB, maar nul die weg mogen — alles valt binnen `--houd 5`. Eén aanpassing: het script las als enige van de 74 geen `GRISBURGH_DATA_DIR` maar alleen een eigen `--basis`, juist het script dat bestanden wéghaalt. Nu doet hij wat je op grond van de andere scripts verwacht.)*
- [x] **Twee lijsten met standaardwaarden, en ze waren het niet eens** (beheerder) — in `lib/storage.js` schrijft `createCampaign` de bestanden van een nieuwe campagne en is `DEFAULTS` wat `readJSON` teruggeeft als een bestand er níét is. Waar een bestand in allebei staat, horen de sleutels gelijk te zijn — anders hangt de vorm af van de vraag of het bestand toevallig bestaat. *(Nagemeten en bewaakt 26 nov 2026. `dm-state.json` wijkt met opzet af en staat bij naam in de toets.)*
- [x] **De leesterugval noemde elke campagne Grisburgh** (beheerder) — `DEFAULTS['meta.json'].appTitle` stond op `'Grisburgh'`. Een campagne zonder (of met een leeg) `meta.json` heette daarmee Grisburgh: op de landingspagina, in de paginatitel én in het PWA-manifest. `createCampaign` deed het wél goed. Nu haalt één helper (`naamUitId`) de naam uit het id, aan allebei de kanten. *(26 nov 2026.)*
- [x] **Een terugval is een kopie, geen verwijzing** (beheerder) — `readJSON` gaf het object uit `DEFAULTS` zélf terug. Wie daar iets in schreef — en dat doet de helft van de routes, die `data.x = …` doen — veranderde de standaard voor elke campagne die daarna las. Gevonden bij het bouwen van de regel hierboven: de getter op `appTitle` werd pas ná `runInCampaign` uitgelezen en gaf dus de verkeerde naam. Eén spread lost allebei op. *(26 nov 2026.)*

## Level omhoog (1 okt 2026)

- [ ] **Een feat is een keuze, geen huiswerk** (SP) — op een featlevel (4, 8, 12, 16, 19; de Fighter ook 6 en 14, de Rogue ook 10) stond er alleen een kaartje *Dit kies je zelf* met de aanwijzing "noteer je op het Progressie-tabblad". Nu staat er een knop in de omslag — **Kies je feat of verhoging** — die naar het juiste level op dat tabblad springt en die rij laat oplichten. Blijft je keuze liggen, dan blijft de herinnering op je personagetabblad staan tot je gekozen hebt (of hem wegklikt), net als bij een spreuk.
- [ ] **Een nee komt aan, ook als je weg was** (DM+SP) — een afgewezen spreuk- of multiclassverzoek verscheen als toast van zes seconden, en alleen als de speler op dat moment verbonden was; wie net koffie haalde hoorde het nooit. De DM wordt nu om een reden gevraagd (mag leeg blijven) en het verzoek belandt in de **post** van de speler, ongelezen, met die reden erbij. Test: wijs een spreuk af terwijl de speler is uitgelogd en kijk of het bericht er staat zodra hij terugkomt.
- [ ] **Het tafelscherm viert mee** (DM op tafelscherm) — een level-up stuurde al een portret naar het tafelscherm en een klank (als de campagne er een instelde). Nu gaat er ook een **glinstering** overheen, los van het vinkje *Het tafelscherm praat mee bij HP*: dat gaat over schrammetjes, en dit is het moment waar de avond naartoe werkte.
- [ ] **De balk valt op** (SP) — "Je mag een level omhoog" was beige op beige. Hij heeft nu een gouden rand die traag ademt en een icoon dat af en toe tikt. Niet knipperen — dat leest als een fout — en met *minder beweging* aan staat hij stil met een vaste rand.

## Subklassen (1 okt 2026)

- [x] **Een lege subklasse zegt het nu** (SP+DM) — van de 55 subklassen hebben er **39 geen enkele feature** in de meegeleverde data: alleen de twaalf uit de SRD staan erin (plus Twilight Domain, Psi Warrior, Swashbuckler en Wild Magic, die er met de hand bij zijn gezet). Een speler die *Circle of the Moon* koos zag dus nergens dat hij op 3, 6, 10 en 14 iets krijgt — er stond geen melding, de tijdlijn hield gewoon op. Nu staat er een blok boven de tijdlijn (en boven de kaartweergave) dat zegt wat er aan de hand is: de rest komt uit het Player's Handbook en mag daar niet uit overgenomen worden. De DM leest erbij dat hij ze zelf kan intikken met **Bewerken**; de speler leest dat hij het aan zijn DM moet vragen. *(nagemeten 26 nov 2026: het zijn er inmiddels **46 van de 62** — de aantallen in deze regel (39 van de 55) zijn verouderd, want `import-structuur.js` heeft sindsdien de ontbrekende subklassen erbij gezet als kop zonder tekst. Het blok zelf staat er (`_subLeegHtml` in render-progressie.js), met de twee verschillende teksten voor DM en speler; de telling in het commentaar daar is bijgewerkt.)*
- [ ] **Een kaartje per subklasse** (SP) — de signature-kaart hing aan de klasse, dus een Battle Master telde zijn superiority dice op een papiertje naast een app die alles bijhoudt. Vier subklassen hebben er nu een eigen, onder die van hun klasse: **Battle Master** (Superiority Dice, 4/5/6 met d8→d10→d12 en het aantal maneuvers), **Psi Warrior** en **Soulknife** (Psionic Energy Dice, 2× proficiency bonus, d6→d12), en **Abjurer** (Arcane Ward als voorraadbalk, 2× wizardlevel + INT). Controleer bij een multiclass of de kaart het level van de juiste klassehelft telt. De maat voor "verdient een eigen kaartje" is: verandert er een getal of een stand tijdens het spelen die nergens anders al staat? Wat op Channel Divinity of Wild Shape teert heeft er dus geen nodig — dat is de kaart van de klasse al.
- [ ] **Klassen en subklassen als ding op zichzelf** (allen) — het tabblad *Vaardigheden* was een platte lijst van features: je kon "Superiority Dice" vinden maar niet "Battle Master". Er staat nu een band bovenaan met **Klassen**, **Volken** en **Achtergronden** als aanklikbare chips met een telling. Klik een klasse en de lijst eronder waaiert uit; er verschijnt een tweede rij met haar subklassen, waar je verder kunt inzoomen. Een subklasse toont haar eigen features **plus** die van de klasse eromheen — een Battle Master is een Fighter die iets extra's heeft. Subklassen waar geen tekst van in de app staat blijven zichtbaar, maar grijs en cursief met een streepje in plaats van een telling: juist dán wil je zien dát ze bestaan. Het kruisje rechts in de ketenregel zet alles terug.
- [ ] **Een kaartje per klasse en subklasse** (allen) — klik je een klasse in de band, dan staat er nu boven de features een kaartje met wat die klasse ís: hit die, op welk level je je subklasse kiest en hoe die heet (*Martial Archetype*), hoeveel subklassen er zijn (en hoeveel daarvan tekst hebben), het castende ability, en op welke levels je een feat of verhoging mag kiezen. Bij een subklasse: hoeveel features, op welke levels, en of ze een **eigen veld op je blad** heeft (Battle Master → Superiority Dice). Sinds dezelfde dag staan er ook **saving throws**, **armor- en wapentraining**, **gereedschap** en **hoeveel skills je kiest en waaruit** bij — uit de SRD 5.2 (CC BY 4.0), dezelfde bron als de spreuken en de statblokken. De Artificer staat niet in de SRD; daarvan tonen we alleen de hit die in plaats van de rest te raden.
- [x] **Eén bron voor de harde getallen** (beheerder) — hit die, castend ability en de featlevels stonden op drie plekken (een tabel in `routes/api.js`, de ASI-levels daar nog eens apart, en nergens voor de client). Ze staan nu in `bronnen/klasse-basis.json`, die de server én het klassekaartje lezen. Controleer na een deploy of een level-up nog de goede HP geeft (de hit die komt nu uit dat bestand) en of een Fighter op 6 nog zijn feat krijgt. *(nagemeten en **bewaakt**: `tests/klassekaart-bronnen.test.js` → elke klasse heeft hit die, twee saves en featlevels; de Fighter 4/6/8/12/14/16/19, de Rogue ook 10, de Wizard 4/8/12/16/19; een martial draagt geen castend ability en een caster wel.)*
- [x] **Feats die op een klasse aansluiten** (DM+SP) — onderaan het klassekaartje staan ze in drie regels, want de drie soorten koppeling betekenen niet hetzelfde. **Aangewezen**: de DM vinkte in de bewerkmodus van een feat aan bij welke klassen hij hoort. **Via de eis**: de feat draagt een eis als "Medium armor training", en de app weet uit `bronnen/klasse-basis.json` welke klassen die geven — dat rekent zichzelf uit, zonder dat iemand een klasse aanwijst. **Genoemd**: de feattekst noemt de klasse; die regel is bijna altijd leeg omdat maar negen van de 67 feats tekst hebben, en hij vult vanzelf zodra de DM teksten intikt. Onder de drie staat hoeveel feats er níét bekeken konden worden — een lijst die zwijgt over wat hij niet weet lees je als compleet. Proef: zet bij *Heavily Armored* de eis "Medium armor training" en kijk of hij bij Fighter, Paladin, Cleric, Barbarian en Ranger verschijnt en bij Wizard, Sorcerer en Monk niet. *(de proef uit deze regel is nagemeten en vastgelegd: *Heavily Armored* vraagt Medium armor training, en Barbarian, Cleric, Fighter, Paladin en Ranger geven die — Wizard, Sorcerer en Monk niet. In déze campagne komen Artificer en Blood Hunter er nog bij; die geven hem ook, dus de lijst in deze regel is juist maar niet volledig.)*
- [ ] **Sluit aan op / Vereist** (DM) — bij een feat of Epic Boon staan er twee velden bij in de bewerkmodus: vinkjes voor de klassen waar hij op aansluit, en een vrij veld voor de eis. De klassenamen worden op de server getoetst aan de progressie, zodat er geen typefout in de index belandt. Bij een klasse- of subklassefeature staan de velden er niet: die hoort per definitie bij zijn klasse.
- [x] **Geeft een spreuk** (DM+SP) — de derde koppeling. Bij een feat staat nu een veld *Geeft spreuk* (namen met komma's ertussen); de app zoekt op welke klassenlijsten die spreuken staan en zet de feat daar neer. *Telekinetic* geeft Mage Hand en verschijnt dus bij Bard, Sorcerer, Warlock en Wizard — zonder dat iemand die klassen aanwijst. Proef: haal bij *Telepathic* de spreuk weg en kijk of hij verdwijnt bij de klassen die Detect Thoughts hebben. *(nagemeten: Telekinetic geeft Mage Hand, en die staat op de lijst van Bard, Sorcerer, Warlock en Wizard — precies de vier uit deze regel. Vastgelegd in `klassekaart-bronnen`.)*
- [ ] **De koppelingen alvast ingevuld** (DM) — `node scripts/feat-koppelingen-vullen.js <campagne> --schrijf` zet de eis en de spreuk klaar voor de 33 feats waarvan het vaststaat: de vijf armorfeats (die daarmee zichzelf aan de juiste klassen koppelen), de vier die een spreuk geven, de drie die een spellcasting feature vragen (die worden aan alle casters gehangen), en de wapen- en abilityfeats met een duidelijke eis. De overige 30 blijven leeg en worden met naam genoemd — liever niets dan een eis die niet klopt, want dan staat een feat bij een klasse die hem niet kan nemen en kom je daar pas aan tafel achter. Gedraaid op de dev-campagne; op Grisburgh en de testomgeving nog niet.
- [x] **De spreukenlijst op het klassekaartje** (allen) — bij een caster staat er nu een regel *Spreuken*: hoeveel er op zijn lijst staan en hoe de tellers meegroeien (Wizard: 355 op de lijst · cantrips 3 → 5 · voorbereid 4 → 25; Paladin: 56 op de lijst · voorbereid 2 → 15, want die krijgt geen cantrips). Eronder een knop die naar de spreukenbibliotheek springt met de zeef al op die klasse — hetzelfde gebaar als de knop in de level-up-omslag. Bij een Fighter, Barbarian, Monk of Rogue staat er niets: die casten niet. De aantallen tellen zichzelf uit `spells-2024.json`; de tellers komen uit `srd-spreukentellers.json`, dezelfde bron die de server al voor de level-up gebruikt. *(nagemeten: Wizard 355 op de lijst, cantrips 3 → 5, voorbereid 4 → 25; Paladin 56, voorbereid 2 → 15, nul cantrips op elk level. Alle vier de getallen kloppen letterlijk. **Vondst:** de cantrips van de Druid líépen terug — zie de regel hieronder. En op 7 dec 2026 een tweede in datzelfde bestand: de voorbereide spreuken van de Wizard stonden vanaf level 14 te laag, 22 op 20 in plaats van 25.)*
- [x] **De Druid verleerde een cantrip** (SP) — de tellerbron zei dat een Druid op level 7 **vier** cantrips kent en op 8 nog maar **drie**, en hetzelfde op 16/17. Een teller loopt nooit terug: je verleert geen cantrip door een level omhoog te gaan. Elke andere caster in de bron groeit alleen op 4 en 10, dus het waren twee losse cellen — een fout **bovenstrooms** in 5e-bits/5e-database, niet in ons script. `scripts/srd-2024/srd-spreukentellers.js` zet het nu recht (van achter naar voren afknijpen op de opvolger) en meldt wat hij verandert; precies twee cellen, geen enkele andere klasse raakt eraan. Niemand speelde op dat moment een Druid in een van de vijf campagnes, dus het heeft nooit aan tafel gebeten. Bewaakt door `klassekaart-bronnen` → *laat de tellers alleen omhoog lopen, van 1 tot 20*. *(26 nov 2026.)*
- [ ] **De koppeling andersom** (allen) — open een feat en je ziet onderaan bij welke klassen hij hoort, langs dezelfde drie wegen. *Heavily Armored* toont "Vereist: Medium armor training" en daaronder Barbarian, Cleric, Fighter, Paladin en Ranger — uitgerekend, niet ingevuld. Klik een klasse en het venster sluit en de band eronder springt erheen.
- [ ] **Een kaartje voor een volk en een achtergrond** (allen) — die stonden wel in de band maar hadden geen kaartje. Een volk toont het aantal traits en op welke levels ze komen (een volk geeft niet alleen op 1 iets), met wat je vanaf 1 krijgt eronder. Een achtergrond toont zijn vaste onderdelen: Ability Scores, Feat, Skills en Gereedschap.
- [ ] **De koppelingen zijn ingevuld** (DM) — `scripts/feat-koppelingen-vullen.js` doet er nu **60 van de 63**: de armorfeats, de spreukgevers, de casterfeats, de wapen- en abilityfeats, de Origin Feats (die krijgen met zoveel woorden "Geen eis", zodat een leeg veld niet leest als "nog niet gedaan") en alle twaalf Epic Boons (die vragen level 19). Drie blijven over — Mounted Combatant, Skulker en Weapon Master — en die worden bij naam genoemd. Op de dev-campagne gedraaid; de testomgeving heeft nog geen eigen featbibliotheek, dus daar moet eerst één feat bewerkt worden.
- [x] **De koppelingen worden meegeleverd** (allen) — ze stonden in een script dat elke DM moest draaien; nu in `bronnen/feat-koppelingen.json`, dat de app zelf leest. Een verse campagne heeft ze dus meteen: open *Heavily Armored* zonder iets te hebben ingevuld en er staat "Vereist: Medium armor training" met Barbarian, Cleric, Fighter, Paladin en Ranger eronder. Wat de DM zelf invult bij een feat wint van de meegeleverde waarde — vul iets anders in en kijk of dát blijft staan. De twaalf Epic Boons krijgen hun "Level 19" bij het lezen, dus die staan niet twaalf keer in het bestand. Het script bestaat nog, maar alleen om de waarden in een lopende campagne vast te leggen. *(nagemeten: `bronnen/feat-koppelingen.json` draagt 51 feats, allemaal mét eis, en noemt in `_nb` bij naam wat er níét in staat — Mounted Combatant, Skulker en Weapon Master. De toets controleert dat die drie er ook echt niet in staan, anders is de aantekening zelf de leugen geworden. En: nergens een zin uit een boek, alleen feiten.)*
- [ ] **Je eigen invoer meenemen** (DM) — in de kop van *Vaardigheden* staat een knop die een venster opent met twee kanten. **Uitpakken** zet alles wat jij zelf intikte in één bestand: teksten, wat je bij een feat invulde, en de afbeeldingen (die gaan mee in het bestand zelf, want een verwijzing betekent in een andere campagne niets; groter dan 2 MB wordt overgeslagen en gemeld). Standaard gaat alleen mee wat op *Zelf verzonnen* staat; met een vinkje ook overgenomen materiaal, met de waarschuwing erbij dat dat voor je eigen campagnes is en niet om te publiceren. **Inpakken** leest zo'n bestand in: wat er al staat blijft staan tenzij je laat overschrijven, en de afbeelding krijgt een nieuw bestands-id in deze campagne. Vastgelegd in `tests/progressie-delen.test.js`.
- [ ] **Een feature met dezelfde naam wordt bijgewerkt** (DM) — opslaan met een naam die op die plek al bestond maakte een tweede rij. Via de bewerkmodus merkte je dat niet (die stuurt altijd mee wat de oude regel was), maar een script of een import kreeg zo stilletjes dubbele features. Controleer: sla dezelfde feature twee keer op en kijk of hij één keer in de lijst staat.

## Schuld (1 okt 2026)

- [ ] **Een speler kan zijn schuld aflossen** (SP) — dat kon niet: de enige uitweg was dat de DM het schuldbewijs uit zijn boedel haalde, en de hulptekst gaf dat ook toe. Onder de leningbanner bij het gokhuis staan nu twee knoppen. **Alles aflossen** haalt het bedrag van zijn beurs, wist de schuld en het schuldbewijs. **Een deel aflossen** vraagt een bedrag: de rest wordt de nieuwe hoofdsom en de nachten beginnen opnieuw te tellen — wie aflost hoort er iets voor terug te krijgen. Te weinig geld geeft een nette melding met hoeveel je tekortkomt. De DM ziet de aflossing bij Verzoeken. Vastgelegd in `tests/tweespalt.test.js` (3 tests).
- [ ] **Aflossen kan ook met het gokhuis uit** (SP) — bewust géén `vereistDienst`: een module uitzetten hoort te verbergen wat die module bréngt, niet wat er al was. Zet het gokhuis uit terwijl er een schuld openstaat en controleer of de speler nog kan afbetalen.
- [ ] **Twee hulpteksten rechtgezet** (DM) — bij *Gokken* stond *"Aflossen gaat via jou"* (klopt niet meer) en *"Een lening van een personage dat niet meer bestaat kun je hier weghalen"*, wat verwees naar een knop die nooit heeft bestaan. Beide herschreven; de tweede verwijst nu naar `docs/voorstel-woekeraar.md` voor waar die knop wél komt.
- [ ] **Het schuldenregister** (DM) — nieuwe module **Woekeraar** (uit by default), met als eerste stuk een tab *Schulden* bij Diensten. Per schuld: wie, bij wie, wat hij leende, wat er nú staat, hoeveel nachten verstreken zijn en tegen welke rente. Groeit het bedrag, dan licht het op; is het plafond bereikt, dan staat erbij dat de schuldeiser het komt halen. Schulden op naam van een personage dat niet meer bestaat staan **apart** onder *Zonder eigenaar* — die tellen door en niemand kan ze afbetalen. De knop ruimt ze op (of scheldt een lopende schuld kwijt). De leningen van het gokhuis verschijnen er vanzelf in; er is nog niets verhuisd, zodat het gokhuis blijft werken.
- [ ] **Een nieuwe dienst-tab heeft drie plekken nodig** (beheerder) — bij het bouwen bleek dat een tab in de Meesterkamer op drie plaatsen bekend moet zijn: `lib/modules.js` (de module), de navigatielijst in `dm-panel.js`, **en** `_DIENSTEN_TABS` plus een `<div class="dm-tab-content" data-tab="…">` in `index.html`. Vergeet je de laatste twee, dan verschijnt de knop wel maar blijft het paneel leeg — zonder foutmelding. Controleer bij een volgende dienst of alle vier kloppen.
- [ ] **De woekeraar heeft een eigen deur** (SP+DM) — nieuwe dienst in het menu (module **Woekeraar**, uit by default). Op zijn scherm staan zijn voorwaarden en één formulier: **hoeveel** en **waarvoor**. Je hoeft niet verloren te hebben om bij hem aan te kloppen — losgeld, een paard, een harnas dat je net niet kunt betalen. Het gaat langs de DM: het verschijnt bij **Verzoeken → Wil lenen**, met het bedrag als veld zodat je kunt afdingen, en bij weigeren vraagt de app om een reden die in zijn post belandt. Eén schuld tegelijk per personage. Vastgelegd in `tests/woekeraar.test.js` (6 tests).
- [ ] **Aflossen werkt voor allebei de soorten** (SP) — de aflosroute kende alleen de lening van het gokhuis; een schuld bij de woekeraar was daardoor niet te betalen — precies het probleem dat dezelfde ochtend was opgelost. Nu leest één route het register én het gokhuis. Controleer: leen bij de woekeraar, los een deel af (de rest wordt de hoofdsom, de nachten beginnen opnieuw), los de rest af (schuld en schuldbewijs weg).
- [ ] **Iemand doet een woordje** (DM+SP) — bij *Instellingen* van de woekeraar stel je in welke facties gezag hebben en vanaf welke renown (`meta.woekeraar.ontspanBij`). Komt een party daarboven, dan **stopt de rente** en valt het bedrag terug naar de hoofdsom: je betaalt wat je leende en verder niets. Geen kwijtschelding — een afspraak. De speler ziet een groene regel bij zijn schuld met wie er voor hem gesproken heeft; de DM ziet hetzelfde in het register. Zakt het aanzien weer, dan begint het tellen opnieuw vanaf dát moment, niet met terugwerkende kracht — de klok wordt bijgesteld bij de lange rust, niet bij het uitrekenen. Vastgelegd in `tests/woekeraar.test.js`.
- [ ] **Strum heeft een statblok** (DM) — `node scripts/strum-statblok.js <campagne> --schrijf` legt drie statblokken neer (Strum CR 8 op basis van de SRD-Gladiator, Schuldknecht CR 3 naar de Veteran, Knokker CR 1/2 naar de Thug) en het gevecht *"Strum komt het halen"*: 1 + 2 + 4 tegenstanders, samen **5.700 XP**. Dat is stevig maar niet dodelijk voor zes spelers rond level 5-6 — een schuldinner die de party afslacht beëindigt het verhaal, een die pijn doet begint het. Strums statblok hangt aan zijn bestaande personagekaartje. Controleer de XP-optelling via de knop in de regie-balk; die hoort 5.700 voor te stellen.
- [ ] **De drie trappen** (DM+SP) — zet *escalatie* aan bij de woekeraar en druk op **Opeisen** bij een schuld (of wacht tot het plafond). Dan schuift hij per lange rust een trap op, en bij **elke trap hoort een brief**. Trap 1: een herinnering onder de deur. Trap 2: er wordt onderpand gevraagd — dat komt bij **Verzoeken**, waar jíj aanwijst wat er verdwijnt (niets kiezen mag ook); de speler ziet *In onderpand* in zijn boedel en krijgt een brief over wat er weg is. Trap 3: de dreiging, en de schuld is klaar voor het gevecht — dat start jij zelf, de app nooit. Daarna blijft hij op 3 staan. In het **rustoverzicht** staat per nacht wat er gebeurde. Vastgelegd in `tests/woekeraar.test.js`.
- [ ] **Het onderpand komt terug** (SP) — los de schuld volledig af en controleer of het voorwerp terug in de boedel staat en het *In onderpand*-briefje weg is. Dat geldt voor losse spullen én voor voorwerpkaartjes die op zijn naam stonden.
- [ ] **Strum steelt van de hele party** (DM+SP) — bij trap 2 kies je uit de spullen van **iedereen**, niet alleen van de schuldenaar: hij pakt wat voor het grijpen ligt, en dat is zelden van de juiste persoon. De keuzelijst zegt erbij van wie het is. De brief gaat naar **alle** spelers, met een zegel op het tafelscherm, en noemt wie er geleend heeft en waarvoor — wie anoniem gokte heeft iets uit te leggen. Wil je dat moment nog bewaren, vink dan *Houd geheim wie er geleend heeft* aan; dan staat er "iemand onder jullie". Het voorwerp komt terug bij wie het kwijt was, niet bij de schuldenaar.
- [ ] **Hij staat achter je in de winkel** (SP) — probeer op de Markt iets te kopen dat je niet kunt betalen. Onder de melding *"je komt … tekort"* verschijnt een tweede knop: **"Iemand biedt aan het voor te schieten…"**. Die vraagt hoeveel je wilt lenen en stuurt het als verzoek naar de DM, met *"<voorwerp>, op de markt"* al ingevuld bij waarvoor. De melding blijft twintig seconden staan in plaats van vijf, want je moet erover kunnen nadenken — en dat is precies wat hij wil. **Te controleren met een speler, niet als DM**: de DM krijgt geen koopknop. De knop verschijnt alleen als de woekeraar-module aanstaat én zijn dienst bereikbaar is; zet de module uit en kijk of hij weg is.
- [ ] **De woekeraar is in te stellen** (DM) — bij *Diensten → Schulden* staat nu zijn instelscherm, in dezelfde vorm als de andere diensten: naam, wie hij is, waar hij zit, zijn begroeting, en daaronder **wat hij vraagt** (hoogste bedrag, rente per lange rust, plafond), **of een schuld escaleert** (standaard uit), en **wie hem kan stoppen** (per factie een vinkje met een renowndrempel). Zonder dit scherm was de hele escalatieladder vanuit de app niet aan te zetten en kon de DM niets van hem instellen — de route bestond wel, maar niets riep hem aan.
- [ ] **Het gokhuis leent ook via de DM** (SP+DM) — `POST /tweespalt/leen` gaf rechtstreeks geld uit; nu wordt het hetzelfde verzoek als aan de deur van de woekeraar, met `bron: 'gokhuis'` zodat je in het register ziet waar het begon. Eén geldschieter, één regel. Controleer: leen bij het gokhuis, zie dat je beurs nog leeg is, keur goed bij *Verzoeken → Wil lenen*, en dan pas staat het geld er. Met een gedeelde beurs landt het dáár, net als eerst.
- [ ] **Een schuldbewijs kun je nog steeds niet weggooien** (SP) — dit was stuk: de bewaking keek alleen naar `ts_leen_…`, en het bewijs van de woekeraar heet `schuld_…`. Een speler kon dus zijn eigen schuld wegklikken. Nu zijn beide beschermd, plus de *In onderpand*-regel. Haalt de DM het schuldbewijs weg, dan verdwijnt ook de schuld uit het register.
- [ ] **Het formulier voor een nieuwe dungeonkaart** (DM) — labels zijn
      zelfstandige naamwoorden (*Herkomst*, *Grootte*), er is geen veld meer
      voor hoeveel voet een vakje is (dat is altijd 5), *Plattegrond uploaden*
      en *Zelf tekenen* zijn twee gelijke helften van één strook, de
      stijlnamen onder de staaltjes zijn leesbaar, de uitrekening achter de
      maat staat in de gewone broodtekst, en rechtsboven zit een hulpknop.
      Proef: zet 30 × 20 en kijk of er "vakjes · 150 × 100 voet" staat.
- [ ] **Een roddel onthullen blijft staan** (DM) — open een personage met
      meerdere roddels, klik *Onthullen*: de knop wordt **Onthuld** en je blijft
      op dezelfde roddel staan (niet terug naar 1/3). Nog een keer klikken
      draait het terug. Zelfde proef bij de geheimen. De stand hangt aan de
      **party**, dus wissel van party en kijk of hij daar weer dicht staat.
- [ ] **Alleen de dérde roddel vertellen** (DM) — blader naar roddel 3, onthul
      hem, en kijk of roddel 1 en 2 dicht blijven. Dit ging eerder mis: de stand
      werd als lijst ids weggeschreven en als lijst ja/nee teruggelezen, dus de
      eerste lichtte op terwijl je de derde had verteld.
- [ ] **Het kruisje is voor personen** (ALL) — markeer een organisatie als
      opgeheven: het kaartje dempt en de markering staat in het detailvenster,
      maar er komt géén † achter de naam. Bij een personage wél.
- [ ] **De dempknop in de kopbalk** (ALL) — zet sfeergeluid uit: de luidspreker
      in de kopbalk krijgt een streep erdoor, net als de knop in het
      dienstscherm. Die twee stonden eerder verschillend.
- [ ] **De editor vraagt wát je maakt** (DM) — de **+** geeft twee groepen: een
      regel binnen iets, of iets nieuws beginnen. Kies *Een nieuwe class*: geen
      level, geen beschrijving, en de naamhint zegt "Bijv. Artificer". Kies
      *Feature van een class*: level en beschrijving komen terug. Zet *Herkomst*
      op overgenomen en er verschijnt **Waaruit?** — dat veld hoort bewaard te
      blijven.
- [ ] **Een lege class is meteen zichtbaar** (DM) — maak er een zonder features:
      hij staat tussen de tegels met "nog leeg".
- [ ] **Een eigen class beginnen** (DM) — open *Classes*: vooraan staat een
      gestippelde tegel **Class toevoegen**. Typ bij *Class* een naam die er nog
      niet is (bijv. Artificer) en geef hem een feature: hij verschijnt als
      dertiende class. Zelfde proef bij Species en Backgrounds, en bij een
      nieuwe subclass onder een bestaande class.
- [ ] **Subclasses die elders staan** (ALL) — open *Classes → Warlock*: onder de
      vier eigen subclasses staat *Nog 5 elders*. Klap open en er staan The
      Hexblade, The Fathomless, The Genie, The Undead en The Undying, elk met
      het boek eronder. Klikken opent een zoekopdracht; er staat nergens tekst
      uit die boeken, en dat hoort zo. Controleer ook dat een subclass die de
      campagne zélf heeft niet dubbel verschijnt.
- [ ] **Een vervangen afbeelding is ook in de focuskiezer de nieuwe** (DM) —
      upload een nieuw beeld over een bestaand heen (spreuk of vaardigheid) en
      klap daarna *Focuspunt bijstellen* open: daar hoort het níéuwe beeld te
      staan. Het leeft onder een vast id, dus zonder verse stempel toont de
      browser zijn oude kopie en zit je het vorige beeld bij te stellen.
- [ ] **Het Heldenboek, vier deuren** (ALL) — het tabblad opent met vier tegels
      (Classes 12 · Species 13 · Backgrounds 16 · Feats & Epic Boons) als vier
      **staande kaarten** met alleen een icoon, een aantal en een naam. Klik
      *Classes* → diezelfde kaart wordt een banner over de volle breedte en de
      twaalf classes waaieren eronder uit. Klik *Barbarian* → het classkaartje,
      met links een kolom **subclasses met vinkjes**. Vink er een aan: zijn
      features komen erbij in het raster (16 → 20). Vink er een tweede bij: ze
      stapelen (→ 25). Uitvinken haalt ze er weer af. Het kaartje van een
      subclass open je met de naam, het vinkje is een ander gebaar.
- [ ] **Eén wegwijzer bewerken laat de andere staan** (DM) — open *Classes* →
      *Cleric*, vink **Knowledge Domain** aan: er staan vijf featurekaartjes,
      allemaal alleen een naam (de tekst staat in het boek). Bewerk er één en
      bewaar. Er horen er **vijf** te blijven staan: de bewerkte als echte
      feature met jouw tekst, de andere vier nog als wegwijzer — en in de kolom
      staat *5 features · 4 elders*. Eerder verdwenen de andere vier, want de
      voorraadlijst gold per houder in plaats van per naam.
- [ ] **Elk species heeft zijn eigen icoon** (ALL) — open *Species*: negenenvijftig
      tegels met negenenvijftig verschillende iconen. Alleen **Human** draagt het
      poppetje; staat er ergens een tweede, dan is dat een species dat door de
      kaart heen gevallen is.
- [ ] **Genasi is zijn varianten** (DM) — open *Species* → *Genasi*: links staan
      **Air, Earth, Fire en Water Genasi** als gestippelde rijen met *N traits ·
      elders* en een vinkje. Vink er een aan: hij staat in de campagne en zijn
      traits staan als kaartjes in het raster. Dit was de enige plek waar de
      kolom helemaal wegviel — een species zonder varianten kreeg er geen, en
      juist daar zit bij dit volk alles in.
- [ ] **Een tabel in een vaardigheidstekst is een tabel** (ALL) — open *Classes*
      → *Sorcerer*, vink **Draconic Sorcery** aan en klik op *Draconic Spells*:
      onder de zin staat een echte tabel met *Sorcerer Level* en *Spells*, met
      **Draconic Spells** als bovenschrift (en dus niet nog eens vastgeplakt aan
      de kolomkop). Let op de rij van level 5 en 7: die stonden in de brontekst
      op één regel aan elkaar en horen nu twee rijen te zijn. Er staat géén knop
      *Bewaren als tafel* — dit is een overzicht, geen worptabel. Zelfde proef
      bij *Font of Magic* (Sorcerer) en de domeinspreuken van een Cleric.
- [ ] **Een tabel invoegen** (DM) — bewerk een featurekaartje (bijv. *Replicate
      Magic Item* bij de Artificer): in de opmaakbalk staat een knop met twee
      kolommen. Klik hem: er komt een tabel in de tekst met de titelregel
      geselecteerd. Tik een naam, vul de cellen, en druk op het **oogje**: het
      voorbeeld toont dezelfde tabel als het kaartje straks, met die naam als
      kop erboven. Zet je er een zin boven die op een leesteken eindigt, dan
      blijft die zin gewoon staan en krijgt de tabel geen kop.
- [ ] **Een tabel mag meer dan twee kolommen hebben** (ALL) — open *Classes* →
      *Sorcerer* → *Font of Magic*: daar staat een tabel van **drie** kolommen
      (Spell Slot Level · Sorcery Point Cost · Min. Sorcerer Level) met
      *Creating Spell Slots* erboven. De eerste kolomnaam hoort heel te zijn:
      hij heette een tijdje "Level", omdat de titel erboven ook "Spell Slot"
      bevat en dat stuk van de kolomkop werd afgeknipt.
- [ ] **Spreuknamen zijn knoppen** (ALL) — open *Classes* → *Sorcerer*, vink
      **Draconic Sorcery** aan en klik op *Draconic Spells*: in de kolom
      *Spells* is elke naam een knop. Klik *Chromatic Orb* → het spreukenboek
      gaat open op die spreuk. De kolom *Sorcerer Level* blijft gewone tekst:
      het is de **kolomkop** die zegt dat er spreuken in staan. Buiten een
      spreukenlijst gebeurt er niets — daar is *Shield* een schild.
- [ ] **Opmaak werkt ook ín een tabel** (DM) — zet in een cel `[[Healing
      Word]]` en in de titelregel `**Alchemist Spells**`. Op het kaartje staat
      er een link naar de spreuk en een vetgedrukte kop — geen vierkante haken
      en geen sterretjes. Eerder gingen cellen kaal door de ontsmetting heen en
      bleef alles letterlijk staan.
- [ ] **Een spreuk in de lopende tekst** (ALL) — *Druid* → *Wild Companion*:
      **Find Familiar** is een knop. In *Circle of Spores → Circle Spells* geldt
      dat voor *chill touch*, in *Walker in Dreams* voor *teleportation circle*.
      En let op wat er **niet** gebeurt: in *Starry Form* blijft "sheds Bright
      Light" gewone tekst, en in *Nature's Ward* "you have Resistance to". Eén
      woord is te weinig om zeker te weten dat het een spreuk is; alleen namen
      van twee woorden of meer worden een knop.
- [ ] **Puntjes alleen als er iets wegvalt** (ALL) — *Fighter* → *Battle
      Master* → *Ultimate Combat Superiority*: op het kaartje staat "Your
      Superiority Die becomes a d12." **zonder** beletselteken, want de hele
      tekst past. Een lange beschrijving krijgt ze wél, en dan op een
      woordgrens — niet middenin een woord en niet achter een punt.
- [ ] **Een worptabel kun je wél bewaren** (DM) — tik in een eigen feature een
      tabel met `| d6 | … |` als kop: dan staat er *Bewaren als tafel* onder, en
      na een klik staat hij in de Tafels-tab. De tekst van de feature blijft
      ongemoeid — het is een kopie, net als bij een tabel in een akte.
- [ ] **Aanmaken vraagt hetzelfde als bewerken** (DM) — plus rechtsboven →
      *Een nieuwe subclass*: er staat een veld **Ondertitel**, net als in het
      bewerkvenster. Vul hem meteen in en bewaar; de regel staat op het kaartje
      zonder dat je het daarna nog eens hoeft te openen.
- [ ] **De nieuwste druk staat in de kolom** (ALL) — open *Classes* → *Wizard*
      en blader de subclasskolom door: er staan **Conjurer · Enchanter ·
      Necromancer · Transmuter** (AU) en **Bladesinger** (HoF), elk met hun
      aantal features ernaast — niet meer *School of Conjuration* uit 2014.
      Bij Fighter is *Purple Dragon Knight* nu **Banneret**. Een campagne die de
      oude naam al had overgenomen houdt zijn featurenamen: *Bladesinging* zegt
      nog steeds *5 features · elders* en niet *geen tekst*.
- [ ] **Een kaartje in het raster is rustig** (ALL) — op een featurekaartje
      staan de naam, de regel *Evoker · Wizard · level 3* en de beschrijving.
      Géén chips voor soort en herkomst meer; de penning met het level blijft op
      de plaat staan, en *Naslag* staat er alleen bij een kaartje zonder tekst.
- [ ] **De Artificer is die uit Eberron** (ALL) — open *Classes* → *Artificer*:
      er staan **Tinker's Magic**, **Replicate Magic Item**, **Magic Item
      Tinker** en **Advanced Artifice**, en níét meer Magical Tinkering, Infuse
      Item, The Right Tool for the Job, Tool Expertise of Magic Item Savant —
      dat is de druk van Tasha's. Er hoort geen kaartje zonder tekst tussen te
      staan; die vijf stonden er als wegwijzer bij omdat de voorraadlijst nog
      op de oude druk stond. In de kolom staat ook **Reanimator** (RHW).
- [ ] **Twee subclasses met dezelfde featurenaam** (ALL) — open *Classes* →
      *Cleric* en vink **Nature Domain** aan: *Bonus Proficiency* staat erbij.
      Vink hem uit en **Death Domain** aan: daar staat hij ook. Eerder viel de
      tweede weg — de sleutel van een kaartje noemde de class maar niet de
      subclass, dus droegen ze allebei `subclass|Cleric|3|Bonus Proficiency` en
      gooide de ontdubbeling er één van weg. Zelfde proef bij *College of
      Swords* (Bonus Proficiencies, Extra Attack) en bij *Domain Spells*, dat
      bij elk domein zo heet.
- [ ] **Core Traits van een species** (ALL) — open *Species* → *Aasimar*: op het
      kaartje staan **Creature Type · Humanoid**, **Size · Small or Medium** en
      **Speed · 30 feet**, ook als er een omschrijving is. In het bewerkvenster
      staan ze als drie lege velden mét die waarden als grijze hint: leeg laten
      betekent "neem wat de app weet", invullen geldt voor deze campagne.
- [ ] **Het beeld in het venster is een portret, geen banner** (ALL) — open een
      featurekaartje met een plaat: hij staat er **passend** in met een onscherpe
      vergroting erachter, precies als op een kaartje uit het archief, en een
      klik opent hem groot. Ook een **speler** hoort hem te zien — dat hele blok
      zat eerder achter een DM-controle. Laadt het bestand niet (Rage draagt een
      id dat niet meer bestaat), dan schuift hij door naar de plaat van zijn
      class in plaats van niets te tonen.
- [ ] **Bladeren met de pijltjes** (ALL) — open een featurekaartje en druk op →:
      je gaat naar het volgende kaartje **zoals je de lijst nu gefilterd ziet**.
      ← gaat terug. Kwam je via een verwijzing in een tekst, dan staat er een
      terugknop en bladert er niets — twee betekenissen voor één pijl is er één
      te veel.
- [ ] **Een spreukentabel met tabs** (ALL) — *Cleric* → **Peace Domain** →
      *Domain Spells*: de lijst staat als tabel met *Peace Domain Spells*
      erboven en elke spreuk als knop. Die stond met tabs in plaats van pijpen
      — zo plakt een tabel uit een boek-website — en lag er eerder als losse
      regels onder elkaar bij.
- [ ] **Een class hernoemen** (DM) — open het potlood op een classkaartje: er
      staat nu een veld **Naam**. Tik er iets anders in en bewaar. Hij staat
      onder de nieuwe naam, **op dezelfde plek in de lijst**, met zijn
      subclasses, features, kleur en plaat. Draagt een speler hem op zijn blad,
      dan verhuist die naam mee en zegt een melding hoeveel personages dat
      waren. Een naam die al bezet is wordt geweigerd en laat alles staan.
      Werkt ook voor een subclass, een species, een variant en een background.
- [ ] **Ctrl+B en Ctrl+I in het Heldenboek** (DM) — selecteer tekst in de
      beschrijving van een feature of een houder en druk Ctrl+B: er komen
      sterretjes omheen, net als in de andere editors. Ook Ctrl+I en Ctrl+U.
- [ ] **Waar een kaartje vandaan komt** (ALL) — rechtsonder op elk kaartje in
      het Heldenboek staat een afkorting: **PHB'24**, **TCE**, **XGE**, **MCDM**.
      Wijs hem aan voor de volle titel. Een feature zonder eigen bron erft die
      van zijn class of subclass, dus er hoort er geen leeg te blijven zolang de
      houder zijn boek heeft. En hij ligt nooit over de tekst heen, ook niet bij
      drie regels beschrijving. In de **subclasskolom** staat dezelfde penning
      rechtsonder in elke rij — ook bij een subclass die je zelf hebt, niet
      alleen bij een die elders bestaat.
- [ ] **Wat spelers in het Heldenboek zien** (DM) — Instellingen → Campagne →
      *Wat spelers in het Heldenboek zien*: elke class met zijn subclasses
      eronder, een vinkje is zichtbaar. Vink *Echo Knight* uit en bewaar: bij
      een speler bestaat die subclass niet meer — niet grijs, gewoon weg. Vink
      een class uit die iemand **speelt**: dat weigert de app en zegt bij wie
      het staat, want zijn tijdlijn zou leeg worden. Een class die je er daarna
      bij maakt staat vanzelf aan: we bewaren wat er úít staat.
- [ ] **Een classkaartje zegt hetzelfde als een subclasskaartje** (ALL) — draai
      het kaartje van *Paladin* om: er staat **Class** onder de naam, zijn
      ondertitel als je die invulde, en een regel **Uit** met zijn boek. Dat had
      een subclasskaartje allang en een classkaartje niet. Zelfde proef bij een
      species (daar staan Creature Type, Size en Speed erboven) en bij een
      background.
- [ ] **Een spreuk voorstellen bij `[[`** (DM) — typ in een beschrijving `[[heal`:
      de lijst toont je eigen kaartjes én spreuken (Healing Word, Mass Healing
      Word) met een sterrenicoon. De allereerste keer staan de spreuken er nog
      niet bij — de bibliotheek laadt dan nog — maar één letter later wel.
      Kies er een: `[[Healing Word]]` wordt overal een knop naar het
      spreukenboek, ook op een personagekaartje.
- [ ] **De keuzelijst noemt alleen de naam** (ALL) — in de subclasskolom staat
      per rij de naam en rechtsonder zijn boek, en verder niets. Het aantal
      features stond er ook in de lijst eronder én op de kaartjes zelf.
- [ ] **Elk kaartje toont zijn bron** (ALL) — open *Species* → *Elf*: zijn
      traits dragen **PHB'24**, ook al vulde niemand bij dat species een boek
      in. Dat komt uit `species-basis.json`; wat je zelf invult gaat eroverheen.
- [ ] **Een boon of feat voorstellen bij `[[`** (DM) — typ `[[boon of comb`:
      *Boon of Combat Prowess* staat in de lijst. Kies hem en de naam wordt
      overal een knop naar zijn kaartje in het Heldenboek, ook op een
      personagekaartje. Idem voor `[[magic initi`.
- [ ] **Epic Boon en ASI staan er één keer** (SP) — open de Progressie-tijdlijn
      van een personage op level 19: **Epic Boon** staat er één keer, met de
      tekst die jij erbij schreef. Idem op 4, 8, 12 en 16 voor *Ability Score
      Improvement*. De tijdlijn prikt die twee zelf bij omdat ze voor elke
      class gelden; sinds jij ze in de classes hebt ingetikt stonden ze dubbel
      — één keer van jou en één keer leeg.
- [ ] **Het speciesvenster leest als het klassevenster** (ALL) — open *Species*
      → *Elf* en klik het kaartje open: bovenaan staat **Origin · PHB'24** (het
      boek stond er niet, terwijl de app de druk gewoon weet), en de rijen zijn
      *Creature Type · Size · Speed · Elven Lineage*. Géén "Traits 7", "Op
      level 1 · 3 · 5" of "Vanaf 1: …" meer: die staan tien pixels lager als
      echte lijst, mét hun levels. Een klassevenster had dat probleem niet,
      want daar zijn de rijen zijn kerngegevens.
- [ ] **Zoeken gaat dwars door de deuren** (ALL) — typ *battle master* terwijl
      je in Classes staat: je krijgt treffers uit alles, met een regel
      *Resultaten voor…* en een knop terug. Veeg het veld leeg en je staat weer
      waar je was.
- [ ] **Backgrounds filteren echt** (ALL) — open *Backgrounds* → *Acolyte*: er
      staat een kaartje mét ability scores, feat, skills en tools, én een regel
      in het raster. (Ze staan allemaal onder dezelfde bron, dus hier ging het
      eerder mis.)
- [ ] **Een afbeelding bij een spreuk** (DM) — open een spreuk, *Afbeelding
      kiezen of uploaden*, kies of upload iets en bevestig: het venster sluit,
      er komt een melding **Afbeelding geplaatst**, en het beeld staat er. Lukt
      het niet, dan zegt de app wát er misging — nooit meer een stille klik.
      Daarna verschijnt pas *Focuspunt bijstellen*: die hoort er niet te staan
      zolang er geen beeld is.
- [ ] **Een afbeelding bij een vaardigheid** (DM) — zelfde proef in de
      Vaardighedentab, en dan bij een **feat**. Controleer daarna dat de
      featlijst nog compleet is (67 stuks): dit pad stuurde de bibliotheek niet
      mee, en dat is precies hoe die eerder tot één regel inkromp.
- [ ] **De waarzegger werpt echt** (SP) — ga naar de waarzegger terwijl er een
      komende akte met inhoud klaarstaat, druk op *Werp de d6*: er komt een
      bevestiging met de prijs, het geld gaat eraf, de uitslag staat op het
      scherm en er ligt een brief in Berichten. (Deze knop deed maandenlang
      niets: de handler bestond nergens.)
- [ ] **De woekeraar vraagt om een bedrag zoals de rest** (SP) — het veld
      *Hoeveel heb je nodig?* neemt `2,50` of `5 gp 2 sp`, niet één kaal getal
      in centelingen, en zijn voorwaarden zeggen "tot 100 fl" en niet "10000 cl".
- [ ] **Een winkel heeft een kas** (DM+SP) — op het winkelkaartje staat bij *Koopt in van spelers* het vinkje **Deze winkel heeft een beperkte kas**; vink je het aan, dan verschijnt *Kan per nacht uitgeven* met de gewone kommanotatie (`12,50`) en de naam van je hoofdmunt ernaast. Vink je het weer uit, dan is er geen grens — net als voorheen, dus bestaande winkels veranderen niet. Biedt de party meer aan dan er in kas zit, dan weigert de app met hoeveel er nog in zit — en vraagt of je er tóch doorheen wilt: jij beslist, de app rekent voor. Na een lange rust is de kas weer vol. Proef: zet de kas op 500, verkoop twee dingen van 400, en kijk of de tweede de melding geeft.

### Heldenboek — Conditions
- Heldenboek → de zesde deur **Conditions**: er staan er **40**, met chips *Condition 19 · Situatie 8 · Lopend effect 13*; geen tegelrij ertussen, de lijst staat er meteen.
- Tik op *Restrained*: het kaartje gaat open waar het staat met de beschrijving erin; er is **geen potlood** (een conditie komt uit de code, niet uit de campagne).
- Zoek op `raging` met de deur dicht: hij komt op tussen de andere treffers, met zijn eigen icoon en de gouden kleur die hij op een token ook heeft.

### Sfeer bij het vergroten
- Spreuk *Fireball* vergroten (het vergrootknopje in de voetbalk): oranje vonken stijgen anderhalve seconde over het venster. *Cone of Cold* geeft vallende scherven, *Lightning Bolt* een flits, *Shield* (geen schade) de kleur van zijn school.
- Conditie *Burning* vergroten: dezelfde vonken; *Restrained* geeft vallende scherven, *Charmed* een waas.
- Diensten → Tempel → een god binnentreden: gouden motjes stijgen op over het donkere paneel. Een god met domein *Dood* geeft een donkere waas.
- Archief → Personages → een **antagonist** vergroten: een donkerrode waas. Een gewone NPC krijgt niets.
- Zet *prefers-reduced-motion* aan (macOS: Systeeminstellingen → Toegankelijkheid → Weergave → Beweging verminderen): er speelt dan niets, en de kaart opent gewoon.

### Tegels soepeler open en dicht
- Archief → Spreuken (523 kaartjes): tik een tegel open en weer dicht. De beweging hoort vloeiend te zijn, zonder hapering vóór het schuiven begint; de platen van de andere tegels knipperen niet.
- Doe hetzelfde bij Personages en in het Heldenboek: er blijft één tegel tegelijk open, er verdwijnt of verdubbelt niets, en na het sluiten staat het raster weer zoals het stond.
- Scroll ver naar beneden in de spreuken en open daar een tegel: ook daar schuift alleen wat in beeld staat, en de tegels eromheen staan daarna goed.

### Wat een feature je laat kiezen
- Heldenboek → zoek *Primal Knowledge* → potlood: onderaan staat **Wat laat deze feature kiezen?** met één blok (Skill · 1 · Proficiency · De skills van deze class). *Keuze erbij* zet er een tweede onder; het kruisje haalt er een weg.
- Zet bij een blok de soort op **Een vorm**: dan verdwijnen *geeft* en *waaruit* en komen er naamvelden voor de vormen, met achter elke vorm wat die te kiezen geeft ("2 skill").
- Personagemaker → Barbarian / Path of the Giant: bij *Giant's Power* staan **twee** velden — een taal (23 opties) en een cantrip (Druidcraft of Thaumaturgy).
- Kies bij een Half-Elf de afstamming *Wood Elf Descent*: je kiest eerst een vorm uit vier. Kies *Skill Versatility* → er verschijnt een inspringend vervolgveld voor twee skills. Kies daarna *Fleet of Foot* → dat veld verdwijnt, en de twee skills staan niet meer op het blad.
- Vul een taal in en kijk op het blad: er hoort **Common, <jouw taal>** te staan, niet alleen Common.
- *Primal Knowledge* biedt zes skills aan (de lijst van de Barbarian), niet alle achttien.

### Wat je elke dag opnieuw kiest
- **De echte plek is de rustoverlay.** Laat de DM een lange rust doen bij een Githyanki, Astral Elf of Kalashtar: in het rustscherm staat tussen de samenvatting en het nachtvoorval het paneel **Wat kies je vandaag?**, met de skills als pillen. Wat je daar aantikt staat meteen op je blad; de overlay sluit niet vanzelf bij een klik ernaast zolang dat paneel er staat.
- Maak (of pak) een **Githyanki**, **Astral Elf** of **Kalashtar**-speler. Op zijn Personage-tab staat onder de klassekrachten hetzelfde paneel als naslag (**Wat je vandaag koos**), met een warme rand zolang er nog iets open staat.
- Tik een skill aan: hij komt meteen bij zijn proficiencies op het blad te staan. Tik een andere aan: de vorige valt eraf, de nieuwe komt erbij.
- Laat de DM een **lange rust** doen: het blok staat weer open en de skill van gisteren is van het blad af. Wat van zijn class of background komt staat er nog.
- Kies een skill die hij al van zijn class had en doe dan een lange rust: die skill hoort te blijven staan — de feature schreef hem niet, dus mag hem ook niet weghalen.
- Een speler **zonder** zo'n feature hoort niets te zien: geen blok op zijn tabblad en geen paneel in zijn rustscherm.
- Een keuze die **niet** per dag geldt (de taal van Thieves' Cant bijvoorbeeld) hoort een lange rust gewoon te overleven.

### Het spelerstabblad, ronde 1
- Open je eigen tabblad op een breed scherm: de kolom is **1180 px** in plaats van 680, en Skills staat naast Proficiencies, HP naast je klassekrachten, Languages naast *Wie je bent*. Op een scherm smaller dan 1100 staat alles weer onder elkaar.
- De kop is één regel: portret, naam, en daaronder *Wizard 12 · Evoker · Human · Sage*. **Blad afdrukken** staat rechts.
- De profielvelden (Level, Class, Subclass, Background, Origin…) staan onderaan de Personage-tab onder **Wie je bent**, dichtgeklapt met de samenvatting ernaast. Bij een personage dat nog niets ingevuld heeft, staat hij open.
- Dat formulier hoort **niet** meer boven je Boedel, Berichten of Spreukenboek te staan.

### Zelf een conditie toevoegen
- Heldenboek → **Conditions** → de **+** rechtsboven: dat maakt een conditie, geen feature. Vul naam, soort (Condition / Situatie / Lopend effect), een icoon en een beschrijving in.
- Hij staat daarna tussen de andere, met de kleur van zijn soort, en telt mee in de chip erboven. Eigen condities hebben een **potlood**; die van de app niet.
- In een gevecht: het conditie-zoekveld bij een combatant kent hem meteen — ook zonder de pagina te verversen.
- Op een token en op het spelerstabblad hoort hij zijn eigen icoon, kleur en beschrijving te dragen.
- Weghalen vraagt om bevestiging; een token dat hem nog draagt houdt het kale id.

### Vaardigheden als tegels
- Spelerstabblad → **Vaardigheden**: de features staan als tegels in een raster in plaats van als smalle balkjes, met het level in de hoek.
- Een feature zonder eigen plaat leent die van zijn class, subclass of volk, áchter een sluier — zo zie je dat hij geërfd is.
- Tik een tegel aan: hij vouwt open waar hij staat (plaat · beschrijving · jouw keuze), nog een tik bladert door. Het vergrootknopje opent het hele venster zoals voorheen.
- Een level dat je nog niet hebt staat gedimd met een arcering erover.
- De ster staat rechtsboven op de tegel; de bolletjes van een teller (Arcane Recovery, Rage) onder de levelpenning, en je kunt ze daar meteen aantikken.
- Op een telefoon: twee kolommen, geen horizontale scrollbalk.

### De boedel als tegels
- Spelerstabblad → **Boedel**: je voorwerpen staan als tegels met hun zeldzaamheidsring. Eén tik vouwt er een open (plaat · gegevens · beschrijving), nog een tik bladert door.
- Het vergrootknopje opent het venster waar je het voorwerp kunt **gebruiken, geven en het aantal of de charges bijstellen** — die knoppen staan daar en nergens anders.
- Op een telefoon: twee kolommen, geen horizontale scrollbalk.

### Beasts in het Heldenboek
- Naslag → **Familiars**: 91 uit de SRD plus wat de campagne zelf als Beast heeft, met de **CR** als tweede laag (dat is de vraag bij Wild Shape).
- Een beest openen geeft twee bladen: *Kort* (CR, AC, HP, Speed, omgeving) en *Statblock* — hetzelfde statblok als in het bestiarium, want er is één renderer.
- Een beest dat vliegt heeft een vogel als icoon in plaats van een pootafdruk; dat is precies de grens die Wild Shape pas op level 8 openzet.

### Metgezellen in het Heldenboek
- Heldenboek → **Metgezellen**: elf stuks, gegroepeerd per class (plus *Spreuken* voor Find Familiar). Open er een: *Waarvan* zegt van welke class, subclass en level hij komt en uit welk boek.
- **Familiar** of **Faithful Steed** heeft een blad *Gedaantes* met knoppen; tik er een aan en je springt naar dat beest achter de deur Beasts, met zijn statblok open.
- Een gedaante die niet in de vrij te gebruiken bronnen staat (Beast of the Land/Sea/Sky) is **geen knop** maar gestippelde tekst — een knop die nergens op uitkomt is erger dan geen knop.
- **Steel Defender**, **Drake Companion** en de andere uit niet-vrije boeken tonen geen statblok maar een wegwijzer naar buiten, net als een feature zonder tekst. **Homunculus Servant** heeft er wél een, want die staat in de SRD.
- Conditions → **Wild Shape**: onderaan zijn beschrijving staat *Welke beesten je kunt worden* en die brengt je naar de deur Beasts.

### Twee knoppen in de kop: Archief en Naslag
- In de kop staan **Archief ▾** en **Naslag ▾** naast elkaar. Strijk er met de muis overheen: het menu gaat open zonder klik, en sluit weer als je wegbeweegt. Op een telefoon opent het bij een tik.
- Klik op **Archief**: je komt op een voorpagina met deuren (Personages, Locaties, Organisaties, Voorwerpen, Documenten, Bestiarium, Relatiemap), elk met een aantal en een plaat uit je eigen campagne.
- Klik op **Naslag**: dezelfde voorpagina, maar met de negen deuren van het spelmateriaal. Sta je al achter een deur, dan brengt de knop je terug naar die voorpagina.
- Kies in het Naslag-menu een deur (bijv. *Beasts*): je springt meteen achter die deur, en de knop in de kop toont dan **Beasts** in plaats van Naslag.
- Het woord *Heldenboek* hoort nergens meer te staan: niet in de kop, niet in de zoekbalk, niet in de boekjes.

### Voorpagina's voor Avontuur en Diensten
- Klik op **Avontuur**: vier deuren die zeggen wat er te doen is (het laatste verslag, welke kaarten, hoeveel missies in elke stand, hoeveel er op het prikbord hangt). Rond een missie af en ga terug: het getal klopt. Een speler leest nooit iets over *aangevraagd*.
- Klik op **Diensten**: dezelfde pagina met de negen plekken, elk met zijn eigen naam uit de campagne en de gevel als achtergrond waar die ingesteld is. Een dienst die voor deze party dicht is, hoort er niet te staan.
- Beide menu's hebben bovenaan **Alles**, dat naar die voorpagina gaat — net als bij Archief en Naslag.

### Familiars
- Naslag → **Familiars**: 102 namen, alfabetisch. De penning op een tegel zegt de CR (beest) of de class met het level (metgezel).
- Onder de soortchips staat een rij bronnen: *Overal · Artificer · Beast · Druid · Paladin · Ranger · …*. Kies **Ranger** en je ziet alleen wat een Ranger krijgt — en de rij blijft staan, zodat je het filter weer uit kunt zetten.

### Een eigen plaat op een deur
- Op elke voorpagina (Archief, Naslag, Avontuur, Diensten) staat als DM een **beeldknopje** bij elke deur. Kies er een plaat uit de mediabibliotheek: hij staat er meteen, en blijft staan na verversen.
- Kies dezelfde plaat weer weg (of zet een lege keuze) en de deur valt terug op wat hij eerst leende — bij het archief het eerste kaartje met een plaat, bij een dienst zijn gevel.
- De vier oude Naslag-platen (Classes, Species, Backgrounds, Feats) horen te blijven staan zonder dat je iets hoeft te doen; die stonden in een eigen bak en worden nog gelezen.
- Een speler ziet het knopje niet.

## Facties — de hele hiërarchie (22 nov 2026)

- Open een factie waar je gezelschap al wat aanzien heeft. Onder je rangbalk staat *De hele hiërarchie* dichtgeklapt, met erachter "<rang> · trede N van 6"; uitklappen geeft zes treden met een vinkje voor wat bereikt is, een gevulde regel voor waar je nu staat, en achter elke trede het aantal renown dat hij vraagt.
- Een factie waar je nog niets hebt (trede 1) staat juist **open**: daar is de ladder het enige wat er te zien valt.
- Bij een factie zonder treden staat het blok er niet.

## Aan de tap — de pil zegt Temporary HP (22 nov 2026)

- Bestel bij de waard iets met tijdelijke HP. De pil op het kaartje zegt *1d6 Temporary HP*, niet "temp HP" — dezelfde term als op het spelersblad en bij de DM.

## Een boekje bij elk blok van het Personage-tabblad (22 nov 2026, vervallen 29 dec 2026)

Er is nu één boekje per tabblad, met de blokken als hoofdstukken; zie *Het spelersblad: spelen en Beheer*.

## De kop van het spelersblad (22 nov 2026)

- Het portret en de levelpenning zijn even groot (allebei 140 px); de penning oogt niet kleiner naast de HP-ring.
- Onder de penning staat geen bijschrift meer zolang er niets te melden valt. Staat er een level-up klaar, dan staat er *Level N → N+1*; speel je op XP, dan de afstand tot de volgende.

## Spreukverwijzingen, het boekje en de inhoudsopgave (22 nov 2026)

- Sla **Shield** op in het spreukenboek én open hem in de bibliotheek. Bij *Casting Time* en in de beschrijving staat **Magic Missile** als klikbare naam — nergens dubbele haken. Klikken opent die spreuk.
- Hetzelfde geldt voor de 80 spreuken die een verwijzing dragen; staat de bibliotheek nog niet geladen, dan staat er in elk geval de kale naam en nooit `[[ ]]`.
- Open het spreukenboek en druk op het boekje: de uitleg komt **boven** het boek te staan, niet erachter. Idem bij *Spreuken toevoegen*.
- Zoek in de inhoudsopgave naar een spreuk die je nog niet hebt. Onder *Toevoegen* opent een klik op de **naam** zijn kaartje (met beschrijving); de **+** voegt hem toe aan je boek.

## Geleende platen en het kenmerk-formulier (22 nov 2026)

- Een feature zonder eigen plaat leent die van zijn class of species. Die staat gedempt maar leesbaar (66%), duidelijk lichter gedempt dan een vergrendeld level — dat laatste herken je aan de arcering, niet aan de dofheid.
- *Eigen kenmerk* (Features & Traits → +) opent een formulier met echte labels (Naam · Waar komt het vandaan? · Wat doet het?) en Annuleren/Opslaan rechtsonder, net als elk ander formulier in de app.

## De inhoudsopgave van het spreukenboek (22 nov 2026)

- De schoolnaam eindigt op elke regel op dezelfde plek, ook bij een cantrip (geen voorbereidknop) of een spreuk zonder woorden: de knoppenrij is altijd drie vakjes breed.
- Een leeg vakje is niet aanklikbaar — er staat geen knop die niets doet.
- De knop voor de incantatie draagt het aanhalingsteken, niet het potlood: het potlood betekent overal in de app *bewerken* en dit gaat over wat je hardop zegt.

## De filterbalk van de kaartjes-tabs (23 nov 2026)

- Open Locaties en klap de filterbalk uit. Er staan drie chips: **Alle**, **Winkel** en een knop **Gebied** met een vinkjeslijst erachter — niet zeventien gebieden naast elkaar.
- Vink twee gebieden aan: het raster toont de kaartjes uit allebei, en op de knop staat het aantal. De lijst blijft openstaan terwijl je vinkt.
- Combineer met **Winkel**: je ziet alleen de winkels in die gebieden.
- **Alle** zet ook de vinkjes uit.
- Ga naar een ander tabblad en terug, en herlaad daarna de pagina: het filter staat er nog, en de balk staat open. Hetzelfde geldt voor Voorwerpen (Type).
- Een gebied dat niet meer bestaat (hernoemd) verdwijnt vanzelf uit het filter in plaats van alles weg te filteren.

## Kaart en organogram op een opengeslagen tegel (23 nov 2026)

- Sla een locatie met een speld open (bv. Haveplein): er is een blad **Kaart** met de uitsnede rond de speld en de knop *Toon op de hele kaart*. Een locatie zonder speld heeft dat blad niet.
- Sla een organisatie met betrokkenen open: er is een blad **Organogram**, met portretten zodra de beeldindex binnen is.
- Allebei verschijnen ze vanzelf zodra de gegevens binnen zijn; je hoeft de tegel niet opnieuw te openen.

## Hit Dice na een lange rust (23 nov 2026)

- Verbruik vier Hit Dice en laat de party een lange rust doen: je hebt ze **allemaal** terug, niet de helft. Dat is de regel van de PHB 2024; de app hield nog die van 2014 aan.
- Bewaakt door `tests/winkel-en-rust.test.js` (*geeft na een lange rust álle Hit Dice terug*).

## Paladin: smite volgens de PHB 2024 (24 nov 2026)

- Smite met een spell slot van level 5: de app zegt **6d8**, niet 5d8. Het plafond van 5d8 was de regel van 2014.
- Op het Personage-tabblad staat bij een Paladin een tweede knop **Divine Smite — zonder slot**, met een eigen teller van 1. Gebruik hem: de teller gaat naar nul en komt pas terug na een lange rust (een korte rust geeft hem niet terug).
- De gratis smite doet 2d8 — de spreuk op zijn eigen niveau.

## Zegeningen & Gunsten hebben een eigen deur (24 nov 2026)

- Archief → **Zegeningen & Gunsten** opent de voorwerpenlijst met het filter al op Blessing en Boon: 98 kaartjes in Grisburgh. Zoeken en bladeren werkt daar gewoon.
- Het filter blijft staan als je weggaat en terugkomt, zoals elk kaartjesfilter.
- Vink in de Voorwerpen-tab zélf *Blessing* aan in de keuzelijst **Type**: je ziet er 78, niet 1. (De standaarduitsluiting die ze uit de lijst houdt, wijkt zodra je er expliciet om vraagt.)
- Het **Heldenboek** toont ze niet meer: vier deuren — Classes, Species, Backgrounds, **Feats & Epic Boons**. Zoeken in Naslag geeft geen zegeningen meer.
- De tempel, de facties, de boedel en de winkel zien ze onveranderd: het zijn dezelfde voorwerp-kaartjes.

## De Ranger-bron heet Favored Enemy (24 nov 2026)

- Op het blad van een Ranger heet de teller **Favored Enemy** (de feature), terwijl de knop ernaast **Hunter's Mark** blijft (de spreuk die je ermee cast).

## De telefoonronde (24 nov 2026)

Nagelopen op **390 × 844** (Chrome, mobiele emulatie) als speler én als DM, met
een meetlat die per scherm kijkt of er zijwaarts gescrold moet worden, of er
iets buiten beeld valt en of er tekst onder de 10 px staat.

**Vijfentwintig schermen, nergens een horizontale schuifbalk.** Spelerstabs
(Party · Personage · Boedel · Progressie · Spreukenboek · Berichten), de vijf
kaartjes-tabs plus bestiarium, Naslag, Spreuken, de negen diensten, Kaart,
Bastion en de Meesterkamer met vier van zijn tabs.

Wat wél misging, en nu klopt:

- **De levelpenning was bijna twee keer het portret.** Onder 640 px zakt het
  portret naar 76 px; de penning bleef op 140 staan, waardoor de naam tot 110 px
  werd samengeknepen en over twee regels brak. Nu 76 om 76 — de naam heeft 174 px
  en staat op één regel.
- **De schadekolom in de wapentabel werd afgekapt.** "1d4+2 Doorsteken" vroeg
  93 px en kreeg er 88. De kolommen zijn op een telefoon herverdeeld
  (1.5fr 0.9fr 2.2fr): de naam staat die ruimte af aan de schade, want dát lees
  je midden in een gevecht.
- **De ontdekkingsmeter liep over de partynaam heen.** Hij staat gewoon in de
  actiebalk en past er op 390 px niet naast de navigatie: de laatste knop liep
  er zestien pixels onderdoor en las als "TES". Onder 560 px wijkt de meter; hij
  staat voluit op het partytabblad.

Nagekeken en in orde: het zijpaneel van het spreukenboek schuift van rechts in
en past precies (8…382 op 390), een opengeslagen tegel is 374 px breed met zijn
bladen, en de Meesterkamer wordt een pictogramrail met het paneel ernaast.

Twee dingen die als fout oogden maar het niet zijn: de tempel heeft ruim drie
seconden nodig om dertien goden te tekenen (daarvóór staat er *Laden…*), en
`switchSection(...)` kaatst terug naar het spelerstabblad. Dat laatste is
inmiddels verklaard: het spelersdashboard rendert na het inloggen nog een paar
seconden door en zet de sectie opnieuw. Wacht je negen seconden voordat je
omschakelt, dan blijft elke sectie staan. Een lezer merkt er niets van (die
klikt), maar een testscript wel.

**Niet te toetsen zonder een echt toestel:** PWA installeren, het portretfilmpje
en alles wat met aanraken te maken heeft (vegen, knijpen).

## Naslag nagelopen (24 nov 2026)

Ingelogd als DM en punt voor punt door de lijst. Vijf afgevinkt (zie hierboven).
Wat er verder uit kwam:

- **Het boekje beloofde vier deuren, er zijn er zeven**: Classes · Species ·
  Backgrounds · Feats & Epic Boons · Spells · Conditions · Familiars. De tekst
  is bijgewerkt.
- **"Feats & Boons telt 256"** klopt niet meer: het zijn er **277**. Dat is geen
  fout maar een verouderd getal in deze lijst — er zijn sindsdien feats
  bijgekomen. Dezelfde kanttekening geldt voor elk hard aantal hier.
- Het signaal bij een ontbrekende tekst is **discriminerend**, en dat is het
  punt: Sentinel (nul tekens, niet in de SRD) draagt het boekje-knopje naar
  buiten, Second Wind (wél SRD-tekst) niet.

## Markt en spelersblad nagelopen (24 nov 2026)

Tien punten afgevinkt (zie hierboven), met één reparatie onderweg.

- **De Markt zei niet van wie de gevel was.** Hij leent bij elk bezoek de gevel
  van een winkel die je party kent — dat stond ook zo in de aantekeningen, "met
  een bijschrift eronder" — maar dat bijschrift was er nooit gekomen. Nu staat
  er *Gevel van Bobs Tattoos* onderaan, klein en cursief, als een fotobijschrift.

**Voor wie hierna test:** het spelersdashboard rendert na het inloggen nog een
paar seconden door en zet de sectie dan opnieuw op *Personage*. Een script dat
meteen `switchSection('markt')` doet, meet een scherm dat wel gerenderd is maar
niet zichtbaar — en dan lijkt alles 0 × 0. Negen seconden wachten lost het op.
Met de muis merk je er niets van.

## De Meesterkamer nagelopen (24 nov 2026)

Negen punten afgevinkt. Eén ding rechtgezet:

- **De Loot-tab droeg het muntje.** Buit draagt overal de **kluis** — in de
  akteschrijver op vijf plekken — maar de zijbalkknop, de tabkop, het
  regie-balkje en twee meldingen stonden op `coins`, en dat betekent in de rest
  van de app geld: de Geldschieter, een bedrag, de beurs. Alle zes om.

**Niet afgevinkt, en waarom niet:**

- *Vragen-tab, vier keer "Niets openstaand."* — er staan nu twee openstaande
  vragen in de Testgroep, dus die lege stand is niet te zien. Pas na het
  afhandelen te toetsen.
- *Monsterlijst, twintig per pagina* — het filter zegt "Alle akten" (dat deel
  klopt), maar de rijen zelf kon ik niet tellen; de lijst gebruikt geen
  tabelrijen.

## Prikbord nagelopen (24 nov 2026)

- De knoppenbalk draagt **Kaartje · Draad · Organogram** met de hulpknop erbij,
  en er staat geen emoji in.
- Het missiebord kent de kolom **Aangevraagd**; de kolomindeling zelf kon ik
  niet uitlezen (geen herkenbare kolomklasse), dus het slepen tussen kolommen
  blijft handwerk.

## Tweede ronde nagelopen (24 nov 2026)

Negen punten erbij, en vier dingen die ik níét kon afvinken met de reden erbij.

**Wel nagelopen, in de draaiende app:**
de drie subtab-balken (Gevecht 3 · Diensten 10 · Instellingen 3, alle drie icoon
mét label) · de seizoenknoppen zonder aparte dobbelknop · dertien thema's in de
encounter-editor, met Moeras, Storm, Nacht en Gewijde grond · de werking die het
type volgt én een eigen keuze laat staan · elke werking in zijn eigen blok · het
tabblad *Bezit* ("TESTGROEP · Test McTestface · 1 · Geef aan speler") · de regel
*Te koop* · het bestiarium met 44 wezens en zijn niveauknoppen · en de
encounter-editor die geen backdrop-veld meer heeft, maar wel Lair Actions.

**Niet afgevinkt:**

- *Vondst: goud* — dit werkt wél; mijn eerste meting hield een verwijzing vast
  naar een veld dat het paneel intussen opnieuw had getekend. Afgevinkt.
- *Kenmerken zonder kader.* De klasse `.item-kenmerken` komt in het venster niet
  meer voor — de gegevens staan nu op een eigen blad. Het testpunt beschrijft een
  vorm die er niet meer is.
- *Een documentkaartje draagt zijn type.* Het stáát er, maar als **ondertitel**
  op de tegel (`_tegelOndertitel` geeft `docType` terug), niet als paarse pil.
  Dat punt beschrijft de vorm van vóór de tegels.
- *Notities op het spelersblad.* Er staat geen tekstvak op het Personage-tabblad;
  de notities leven ergens anders.

## Derde ronde (24 nov 2026) — drie punten en drie verouderde

Afgevinkt: *Vondst: goud* · *Dobbelstenen* · *Media*.

**Drie punten in deze lijst beschrijven de app van vroeger.** Niet repareren,
maar wel bijwerken zodra iemand er toch langsloopt:

- *Level omhoog staat onderaan de Rust-tab* — hij is verhuisd naar
  **Verzoeken**; de Rust-tab zegt dat zelf in een regel eronder.
- *Bestiarium: de voetnoot onder het raster* — bewust weggehaald (zie de
  opmerking bij `_tekenKaarten` in `render-bestiarium.js`).
- *Kenmerken zonder kader* en *Documentkaartje draagt zijn type* — allebei
  beschreven in de vorm van vóór de tegels. De gegevens staan nu op een eigen
  blad, en het documenttype is de ondertitel van de tegel.

## Vierde ronde (24 nov 2026) — randen en grenzen

Tien punten erbij. Wat er verder uit kwam:

**Zoeken en filteren** (Personages, 169 kaartjes): "ursûn" en "ursun" geven
allebei **8** treffers — diakrieten doen er niet toe — en "weduwe" vindt een
kaartje op zijn beschrijving.

**De grenzen kloppen.** Als speler: `/api/spotify/token` geeft 403 en
`/api/campaigns` ook. Zonder sessie geeft `/api/entities/personages` een 200
met een **lege lijst** — er lekt niets, al zou een 401 netter zijn.

**De nachtelijke backup klopt tot in de sheets**: `2026-11-24/grisburgh/sheets/`
bevat drie party's als echte HTML, met de personages erin en de voettekst
"blad X van Y".

**De diensten aan de spelerskant**: de herberg heeft *Roddels* en *Aan de tap*
met Brÿlwaen erboven en zes regels op de kaart (met "1d6 Temporary HP"), de
Tweespalt heeft *Weddenschappen* en *Strijdperk*, de magizoöloog *Onderzoek* en
*Adoptie*. De bundelpunten zelf blijven open: bestellen, inzetten en adopteren
veranderen data en horen aan tafel getoetst te worden.

**De kaartengalerij** heeft de groepen *Hoofdkaarten* (Grisburgh) en *Dungeons*
(Dreghaven Battlemap), en een locatiekaartje heeft in de editor het tabblad
*Kaart* naast Informatie en Beeld.

## Vijfde ronde (24 nov 2026) — met de Testgroep, en weer teruggedraaid

Met toestemming een paar dingen écht gedaan in de Testgroep, met een backup
vooraf en een momentopname van precies wat ik aanraakte.

**Bestellen aan de tap werkt, en betaalt uit de goede beurs.** Een Kattenspin
van 2 kn: de **gedeelde** beurs ging van 8 naar 6 kn terwijl de eigen beurs van
de speler op 5 fl bleef staan — precies zoals `_effectiveCurrency` het hoort te
doen. De buff landde als *Loszittende tong* onder **Aan de tap** op het
Personage-tabblad, met *De Swarte Cat* als bron.

**Roddels houdt zijn cooldown aan**: de waardin antwoordde met haar
drukte-melding in plaats van een nieuwe roddel.

**Teruggedraaid**: de beurs staat weer op 8 kn en de buff is weg. Twee backups
staan op de server (`dm-state.bak.voor-test.*` en `dm-state.bak.na-test.*`).

**Niet te toetsen vandaag:** de Tweespalt had geen openstaande weddenschap en de
magizoöloog geen dieren in de kooien, dus inzetten en adopteren bleven liggen.

**Les voor de volgende keer:** meet de **gedeelde** beurs
(`groups[gid].sharedPurse`), niet `/api/player-currency/<id>` — die laatste
verandert niet zolang de partybeurs aanstaat, en dan lijkt een geslaagde
bestelling mislukt.

## Zesde ronde (24 nov 2026) — akteregie, dungeon, tafelscherm

**Het schrijfscherm** opent via de ganzenveer bij een akte ("Schrijven — de
tekst van deze akte") en draagt de kop die erbij hoort: *Namen · Tekst en beeld ·
Spelen · ⋯ · Uitleg · Sluiten*, met daaronder *Sectie · Kaartje · Beeld* los en
de rest onder **Invoegen ▾** — met sneltoetsen: Sectie Alt+S, Lijst Alt+L,
Genummerd Alt+N, Citaat Alt+Q, Scènebreuk Alt+H, Tabel Alt+T, Voorlezen Alt+V,
Notitie Alt+D, Check Alt+C, Kaartje Alt+K, Beeld Alt+B, Plattegrond Alt+P,
Kamer Alt+A, Gevecht Alt+G, Worptabel Alt+W.

> Eén naamkwestie voor wie de documentatie leest: het regieblok dat in de code
> `[!dm]` heet, staat in het menu als **Notitie** (Alt+D). Dat is duidelijker in
> beeld, maar je vindt hem niet terug als je op "dm" zoekt.

**De dungeon** opent vanuit de galerij en toont *Dreghaven* in de kop met zijn
kamers getekend. Op het galerijkaartje staan het oogje (met de stand erin:
"Uitgespeeld: de hele plattegrond ligt open — klik om te verbergen") en het
potlood voor naam, beschrijving en thumbnail.

**Het tafelscherm kan ik niet toetsen.** `_displayModeAan()` neemt het scherm
over en het meetharnas komt daar niet meer uit; de ronde liep vast. Dat blok
blijft handwerk — en dat is ook de plek waar het hoort, want het gaat juist om
wat er op een scherm op tafel gebeurt.

## Zevende ronde (24 nov 2026) — een gevecht gestart in de Testgroep

Met een momentopname van `combat.json`, `archief.json` en `dm-state.json` vooraf.

**Starten werkt.** Drie deelnemers (Test McTestface · Dummy Drakenbaard · Proto
Toverstaf), `active=true`, ronde 1, allemaal initiative 10 en in die volgorde.

**En de filter naar de speler klopt, live getoetst.** Dat is de belangrijkste
uitkomst van deze ronde:

| | eigen token | ander token |
|---|---|---|
| `hp` | 50 | `undefined` |
| `maxHp` | 50 | `undefined` |
| `ac` | eigen waarde | `undefined` |
| in plaats daarvan | — | `hpStaat: "ongedeerd"`, `hpCls: "hp-full"`, `hpPct: 100` |

`regie` en `lair` zaten niet in wat de speler kreeg — precies zoals
`_combatVoorSpeler` het hoort te doen.

**Teruggedraaid zonder sporen.** Ik heb het gevecht niet *beëindigd* maar
`combat.json` teruggezet: `DELETE /combat` stuurt de afloop naar het tafelscherm
én schrijft een verslag in het Logboek, en dat laatste is lastiger terug te
draaien dan een bestand. Nagemeten: `dm-state.json` verschilt in niets en het
Logboek staat nog op 58 regels.

> **Voor wie dit nadoet:** zet `combat.json` terug in plaats van het gevecht af
> te sluiten, tenzij je juist de afloop wilt toetsen. Scheelt een verslag dat je
> daarna moet opruimen.

## Achtste ronde (24 nov 2026) — de exports, en een stuk documentatie dat achterliep

- **Het campagneboek** geeft 200 en **35 MB** HTML. Dat is veel voor iets dat je
  in een browser opent; de moeite waard om een keer na te kijken waar die massa
  zit (vermoedelijk ingesloten beelden).
- **`/api/export` bestaat niet meer.** De snapshot — dezelfde export als
  klikbare mini-app — is op 14 okt 2026 verwijderd, met `lib/snapshot.js` erbij.
  Het testpunt sprak nog van "beide downloads"; dat is nu één.
- **CLAUDE.md liep achter.** Er stond een hele alinea over `lib/snapshot.js` en
  zijn verouderde spelersfilter, plus een regel in de projectstructuur naar een
  bestand dat er niet meer is. Bijgewerkt: wat er nog ís staat er nu, en de
  geschiedenis van het lek blijft staan als waarschuwing voor de volgende
  export.

## Negende ronde (24 nov 2026) — level-up, post en loot

**De level-up opent en rekent voor, maar ik kon hem niet afmaken.** Het tegoed
stond klaar (level 12, tegoed 1, milestone). `GET …/level-up` draagt alles wat
het scherm nodig heeft: tegoed, systeem, xp, level, species, kanMulticlassen,
multiclassOpties, multiclassVerzoek, maxLevel, methodes. De penning in de kop
gloeit en is een echte knop; het scherm toont de drie manieren met het bedrag
er al bij — **Gemiddelde +5 HP** · Gooien in de app · Zelf gooien — en schuift
na je keuze door naar `lu-features` en `lu-groeit`. De afrondknop in `lu-acties`
kreeg ik headless niet te pakken; mogelijk wacht hij op de twee openstaande
skillkeuzes die bij deze speler nog klaarstaan. **Met de hand na te lopen**, en
dan is er een undo-route voor.

**Het postpaneel** heeft precies één afzenderveld (`#post-afzender`, "Zoek een
kaartje, of typ…"), naast ontvanger (speler of hele party), onderwerp, in-world
datum, briefstijl en *Versturen*. Afgevinkt.

**Loot** kon ik niet doorlopen: de campagne heeft op dit moment geen vondsten
("Nog geen vondsten"). De knop *Onthul selectie* staat er wel. Maak er een aan,
dan is de hele keten — onthullen, claimen, afrollen, uitdelen — in één keer na
te lopen.

**Niets achtergelaten.** `dm-state.json`, `berichten.json`, `archief.json` en
`loot.json` zijn alle vier byte-voor-byte ongewijzigd, en de testspeler staat
nog op level 12.

## Tiende ronde (24 nov 2026) — level omhoog, van begin tot eind

Met toestemming zelf klaargezet in de Testgroep, en daarna alles teruggezet.

**De twee openstaande keuzes.** `GET …/keuzes` geeft per slot zijn eigen lijst:
Skillful 18 skills, Scholar 6. Iets dat er niet in staat wordt geweigerd —
`Onderwaterbasketbal` gaf **409 "Dat staat niet in de lijst"**.

**En toen pas kon de level-up.** Dat is de vondst van deze ronde: de knoppen
*Level omhoog* / *Later* verschijnen **pas als er geen keuzes meer openstaan**.
Daarom liep ik er eerder op vast. Het is goed gedrag — eerst kiezen, dan omhoog
— maar het zégt niets, en ik dacht een tijdlang dat de knop kapot was.

Daarna: level **12 → 13**, HP **50 → 55** (de "+5" die het paneel belooft bij
*Gemiddelde*), tegoed naar 0. De undo is DM-only (een speler krijgt 403) en zet
level én HP netjes terug.

**Eén echte bug gevonden en gerepareerd:** de undo gaf het **tegoed** niet
terug. Op mijlpaal kostte een teruggedraaide vergissing de speler dus zijn
level-up, en moest de DM hem opnieuw gunnen zonder dat iets dat zei. Nu merkt de
level-up aan dát er een tegoed op ging (`regel.tegoedGebruikt`) en geeft de undo
het terug — alleen dán, en niet op XP, waar het tegoed uit de XP zelf volgt.

**Alles teruggezet**, en nagemeten: `playerProfiles`, `playerHp`,
`playerKeuzes`, `playerBuffs`, `levelUps` en de groep zijn gelijk aan de
momentopname, en `loot.json`, `entities.json`, `archief.json`, `berichten.json`
en `combat.json` zijn byte-voor-byte ongewijzigd.

## Elfde ronde (24 nov 2026) — buit, weddenschap en adoptie, zelf klaargezet

Alledrie aangemaakt in de Testgroep en daarna opgeruimd. Byte-voor-byte
nagemeten: `dm-state.json`, `loot.json`, `entities.json` en `archief.json` zijn
ongewijzigd.

**De lootketen loopt helemaal rond.** Vondst aangemaakt in het venster (velden:
Naam · Check · Dungeon · Vast bedrag · Of gerold), onthuld, en dan: de lootfase
kreeg `goud {fl:1, kn:5}` uit het ingetikte **1,50** — de kommanotatie doet wat
ze belooft — met alle drie de testspelers als deelnemer en de gedeelde beurs
aan. In de Boedel van de speler stond: *"buit! Geld: 1 fl 5 kn (wordt bij
afsluiting verdeeld)"*.

**Wedden werkt, en bewaakt zichzelf.** Een weddenschap met kansen die optellen
tot 120% wordt geweigerd ("De kansen tellen op tot 120%, dat moet 100% zijn").
Met 60/40 kwam hij erin, de speler zag *De Zwarte Ridder 60% kans × 2 bij
winst*, en 0,05 inzetten haalde **5 cl** van de gedeelde beurs.

**De adoptie stond leeg omdat geen van de zes dierkaartjes `adopteerbaar` aan
had staan** — niet omdat er iets stuk is. Met die vlag op Jip verscheen hij
meteen in de kooi, met zijn prijs goed omgerekend (250 cl → `{fl:2, kn:5}`).

> **Harnasgrens:** adopteren gaat langs een `confirm()`, en daar loopt een
> headless meting op vast — net als bij het tafelscherm. Dat deel blijft
> handwerk.

## Twaalfde ronde (24 nov 2026) — met de vensters afgevangen

De `confirm()`-grens is geen grens meer: met `window.confirm = () => true` in de
meting lopen ook de bevestigde handelingen door. Daarmee alsnog:

**De adoptie.** Jip ging voor **2 fl 5 kn** van de gedeelde beurs — precies de
250 centeling die op zijn kaartje stond — en stond daarna in `/api/companions`
bij de party.

**Een gevecht van begin tot eind.** Starten · schade (`PUT
/combat/combatant/:id`: Dummy 28 → 21) · een conditie (`prone`, blijft staan) ·
de ronde omhoog (1 → 2) · afsluiten. Het Logboek kreeg zijn verslag: `soort:
"gevecht"`, *"Een schermutseling"*, netjes op de Testgroep.

> En een bijvangst die zelf een bevestiging is: de schade liep **door naar het
> blad**. Dummy's `playerHp` stond na afloop op 21/28 — het gevecht en de sheet
> zijn één administratie.

**Alles teruggezet.** `dm-state.json`, `loot.json`, `entities.json`,
`archief.json` en `combat.json` zijn alle vijf byte-voor-byte gelijk aan de
momentopname — inclusief Dummy's HP en zijn 6 tijdelijke HP.

## Dertiende ronde (24 nov 2026) — de regie van een gevecht

Blok 6 doorgelopen in de Testgroep: **how do you want to do this?**, de
omgevingseffecten en de Lair Actions. Negenenveertig metingen, allemaal goed —
op één gat na, dat hieronder staat.

**How do you want to do this?** Een gevecht met drie spelers en twee goblins.
Beurt bij de speler, één goblin naar 0: de server zette meteen `regie.voorstel`
met de juiste speler erbij en `laatste: false` (er leefde er nog een). *Vraag
het* → de vraag kwam in `regie.vraag` en het voorstel was opgeruimd; het
antwoord ("Hij slaat hem door de staldeur heen.") belandde als moment in de
regie. Wat de speler en het tafelscherm ervan zien blijft handwerk, net als het
kruisje dat een voorstel intrekt.

**De som klopt bij elk effect.** Vlammen deed 13 en dus 6 bij wie slaagde —
naar beneden afgerond — en die 6 ging eerst van zijn 5 Temporary HP af. Heilig
licht laat de hoogste Temporary HP winnen: wie al 8 had hield 8 toen er 4
binnenkwam. *Niets toepassen* liet drie HP-standen op precies hetzelfde getal
staan. En de aftelling liep 3 → 2 → 1 → weg, met op nul de explosie klaar als
effect met zijn DC 15 DEX en 6d6.

**Initiative 20 verliest gelijke stand, en dat is te zien.** Met één speler op
21 kwam de Lair Action *niet* bij het begin van de ronde, maar precies toen de
beurt onder de 20 zakte. Dezelfde regel twee rondes achter elkaar mag; een
eigen tekst verzet `lairVorige` bewust niet, en levert geen afhandelpaneel op —
er is geen mechaniek om af te handelen, alleen een moment op tafel.

### Wat eruit kwam: één veld, twee lezers

`_lairUit()` op de server leest een lair in vier vormen: `{regels}`, een kale
array, een platte string met een regel per nieuwe regel, en strings bínnen
`regels`. De encounter-editor las er maar één van — `enc.lair?.regels`. Bij een
encounter uit de tijd vóór de presets betekende dat: **nul regels in de editor
terwijl het gevecht er wél twee afvuurde**, en de eerste opslagbeurt wiste ze
stil. Nagemeten met drie proefencounters, één per vorm.

Rechtgezet met `_lairBron()` in `dm-panel.js`, dat dezelfde vier vormen leest
als de server. Grisburgh heeft op dit moment geen enkele encounter met Lair
Actions, dus er is niets kwijtgeraakt — maar het is precies het patroon uit
*Eén stand, twee lezers → één helper*.

### Opgeruimd

`combat.json`, `encounters.json` en `archief.json` staan byte-voor-byte gelijk
aan de momentopname; `dm-state.json` verschilt in geen enkele sleutel. Weg zijn:
twee Proefgoblins, vier proefencounters, de lair-regels op het lopende gevecht
en alle schade, Temporary HP en condities.

Daarnaast de **36 handmatige backupbestanden** (`*.bak.*.json`, 12 MB) uit de
campagnemap gehaald. De nachtelijke backup houdt dertig dagen bij, inclusief de
stand van vanochtend 05:15, dus ze waren alle 36 dubbelop.

> **Voor wie dit nadoet:** de DELETE op een proefencounter geeft 200 maar liep
> in drie van de vijf metingen niet af vóór het venster sloot. Reken er niet op
> dat een opruimregel aan het eind van een browsermeting ook echt draait —
> zet het bestand terug en controleer de md5.

### Nog in dezelfde ronde: rust, Hit Dice en een prijs die niets kostte

**Hit Dice volgen het klasselevel, niet het personagelevel.** Test McTestface
staat op level 12 met klasselevel 8, en krijgt dus 8d6 — dat is de regel
(`_hitDicePool` neemt `klasseLevel ?? level`), geen fout. Een d6 inzetten
gooide 2, telde zijn +1 Constitution erbij en bracht hem van 20 naar 23.

**De lange rust doet alles wat hij belooft**: HP op max, alle Hit Dice terug
(2024), in het veld gratis, in de herberg betaald, en per speler een eigen
d100-voorval.

### Wat eruit kwam: een kaal getal in een prijsveld was gratis

De herbergprijs van Grisburgh stond op `"2"`. `parsePrijs()` kent twee vormen —
de kommanotatie (`1,50`) en een bedrag met een munt erachter (`2 kn`, `5 gp`) —
en gaf op een kaal getal **null** terug. De aanroeper schrijft dan niets af, dus
de party sliep al die tijd gratis in de herberg.

Het venijn zit in de tweede lezer: de **client** leest een kaal getal wél als
hele munten. `_prijsNaarCl` in `render-campagne.js` zegt het letterlijk —
*kaal getal = hele munten* — en `_tekstNaarCl` in `dm-panel.js` doet hetzelfde.
De DM tikte dus "2", zag in zijn editor **2,00** staan, en de server rekende 0.
Dat is dezelfde fout als bij de Lair Actions eerder vandaag: één veld, twee
lezers, en alleen de stille helft had gelijk.

Rechtgezet in `parsePrijs()`: een kaal getal is florindes, net als het deel vóór
de komma. Een munt die we **niet** kennen blijft bewust null — in Grisburgh
staat bij twee winkels een Dart op `"5 kp."`, en wat de DM daar bedoelde (kn of
cl) mag de app niet raden. Die twee zijn dus nog gratis; dat is data, geen code.

Bewaakt door drie toetsen in `tests/winkel-en-rust.test.js` (*Een prijs zonder
munt erachter*): het kale getal schrijft af, de kommanotatie en een bedrag mét
munt blijven zoals ze waren, en een onbekende munt blijft nul.

**Nagemeten in de hele campagne** (`scripts/prijsscan.js`-achtige scan over
`meta.json` en `entities.json`): op die twee darts en de herbergprijs na stond
elk prijsveld goed — 0 van de 190 kaartjesprijzen en 120 van de 122
voorraadregels waren in orde.

**Nagekomen, met goedkeuring van de DM** (24 nov 2026): de twee darts op
`"5 kp."` staan nu op `"5 cl"` (backup ernaast), en de twee dode bestanden op
productie — `lib/api.js` (544 kB, een misgeplaatste kopie van 8 sep) en
`lib/snapshot.js` (74 kB, op 14 okt uit de code gehaald maar nooit van de
server) — zijn weg. Niets laadde ze in; de app geeft 200 en alle modules laden.
Het wachtwoordlek staat als eerste punt in `docs/todo.md`.

In de **Test**-campagne staan nog 24 voorwerpen (`st_vw0`…`st_vw23`, uit de
stresstest van 1 okt) met hun prijs als JSON-object in plaats van als bedrag —
die zijn daar dus gratis. Fixtures van een script dat niet meer bestaat; blijft
liggen tot iemand ze nodig heeft.

## Veertiende ronde (24 nov 2026) — de voorwerpen in het archief

Zestien punten uit blok 2 nagelopen, allemaal op de echte campagne (288
voorwerpen, alle vijf de rariteiten vertegenwoordigd). Eén echte fout, één punt
dat de app allang anders doet dan de lijst beweerde.

### Wat eruit kwam: de schadepil verdween met de tegels

Toen de archieftabbladen tegels werden (4 nov) ging de AC-pil van een harnas mee
— die kreeg zelfs een eigen plek, `.tegel-ac` — en de schadepil van een wapen
niet. De code stond er nog, maar in de **oude** `.entity-card`-renderer, die
voor dit tabblad niet meer draait. Gevolg: een Dagger toonde nergens meer zijn
1d4, en de knop die hem gooide was weg.

`_tegelWorpPillen()` tekent nu dezelfde twee pillen op de tegel: schade in het
rood, genezing in het groen met een hartje. Ze liggen linksonder boven de
naamband, tegenover de AC-pil rechts, zodat ze elkaar niet raken. Nagemeten op
een wapen zonder plaat (1d4), een wapen mét plaat (1d8 slashing over het beeld)
en een harnas (AC 14+Dex blijft waar hij lag).

### Een punt dat de oude werking beschreef

*"De eerste spreuk vult de velden"* verwachtte dat casting time, range,
components en duration van de spreuk op het voorwerp werden gekopieerd. Dat doet
de app bewust niet meer — `_scrollPickSpell` legt uit waarom: die staan in de
spreuk zelf, en sinds de koppeling een chip met een knop is, is dat één klik
verderop. Wat er wél gebeurt is bescheidener en beter: een **lege** naam en een
**lege** beschrijving krijgen een voorzet. Het punt is herschreven naar wat er
staat, en nagelopen.

### Twee dingen om te weten over de data

- **Geen enkel voorwerp in Grisburgh had een genezingsformule** — nul van de
  288, en de dertien Potions ook niet. *Potion of Healing* en *Potion of Greater
  Healing* waren dus niet te drinken in de app: `POST /items/:id/gebruik` had
  niets om te rollen. **Aangevuld op 24 nov 2026**, met toestemming van de DM en
  telkens uit de tekst van het kaartje zelf: Potion of Healing `2d4+2`, Potion of
  Greater Healing `4d4+4` (allebei *verdwijnt bij gebruik*), en Amulet of the
  Drunkard `4d4+4` met één charge die een lange rust terugzet — zijn tekst zegt
  "until the next dawn", en dat is precies waarom `dawn` als aparte stand
  verviel. *Lied van Rust* (een Blessing die alle Hit Dice maximaliseert) en de
  *Herbalism Kit* bleven met rust: die genezen niet zelf.
  Bijvangst van de meting: **een voorwerp aan iemand geven maakt het kaartje
  zichtbaar voor die party** — de Potion of Healing stond voor de Testgroep op
  verborgen en sprong op zichtbaar. Dat is logisch (je hebt het ding in handen),
  maar het staat nergens opgeschreven.
- **Geen kaartje draagt nog de markering *verloren***, dus de helft van dat
  testpunt (een kaartje dat hem al heeft houdt zijn knop) is niet te zien.

Alle proefkaartjes zijn weer weg; het aantal voorwerpen staat op 288, net als
ervoor.

### Zoeken, in dezelfde ronde

Vijf punten over zoeken nagelopen. Alles klopte; wat opviel is hoe precies de
**korte-termregel** uitpakt. `_searchScore` is strenger naarmate het woord
korter is: één letter kijkt alleen naar het begin van een naam (1000 bij een
volledige treffer, 600 bij een begin, 400 bij een woordgrens erin), twee letters
nemen de korte velden erbij (rol, volk, class, type, rariteit), en pas vanaf
drie letters wordt in alle teksten gezocht. In de praktijk: "b" geeft 21 van de
169 personages in plaats van de halve campagne.

Het globale zoekvenster groepeert **per soort** en sorteert binnen zo'n groep op
score. Daardoor kan een naamtreffer onder een tekst-treffer staan als ze in
verschillende groepen vallen (een locatie *Stoom en Staal* onder personages die
"smid" in hun tekst hebben). Dat is de bedoeling van de groepering, en binnen
één lijst — het tabblad zelf — staat de naam wél bovenaan: "brok" gaf **Brok**
eerst en Lysander, Matall en Mikail eronder.

## Vijftiende ronde (24 nov 2026) — de documenten

Elf punten uit blok 2, allemaal goed. Geen enkele fout gevonden; wel twee
punten die nog de kaart van vóór de tegels beschreven.

**Een document zonder plaat is een vel perkament.** Achttien van de 31
documenten in Grisburgh hebben geen afbeelding, en die liggen er als klein vel
in hun eigen briefstijl met de titel erop — niet als leeg beeldvlak met een
badge. De twee punten die nog om een paarse typebadge vroegen zijn herschreven:
een tegel draagt bewust geen badge (die herhaalde een rij), en de briefstijl van
het perkament zegt al wat voor stuk het is.

**De brief op ware grootte klopt tot in de voettekst.** *Eenen bespiegelingh*
(5.082 tekens) wordt vier bladen, de teller loopt mee, de pijlen en de
pijltjestoetsen doen hetzelfde, en het bladeren is gewoon `column-width: 586px`
met `column-fill: auto` — er wordt nergens tekst geknipt, dus er is ook geen
halve regel of herhaling mogelijk.

**Schrijven en kijken zijn twee tabs die niets opslaan.** Op *Zoals de speler
het ziet* verdwijnt de opmaakbalk van zestien knoppen, een andere briefstijl
verandert het voorbeeld meteen (hand → hand2) en op *Automatisch* volgt hij het
documenttype (Dreigbrief → knipsel). Na sluiten was er niets veranderd aan het
kaartje.

**Wat er niet gemeten is:** alles wat de campagne *Test* vraagt (de acht
briefstijlen, het gebed, het aanplakbiljet, de pdf-scan, het vage stuk) — daar
kan ik niet inloggen, want dat DM-wachtwoord is gehasht. En wat een **speler**
van een gecodeerde brief ziet, vraagt een tweede sessie.

### De spreuken, in dezelfde ronde

Twaalf punten, allemaal goed, en geen enkele verrassing — dit deel van de app
is af. Wat het nameten opleverde aan getallen: **523** spreuken in de
bibliotheek van Grisburgh, **33** rituals (precies wat het testpunt beloofde),
**226** met concentratie, en de vijf aangevulde spreuken staan er alle vijf met
Bigby's Hand precies één keer.

De twee stappen waarmee een spreuknaam in een statblok een knop wordt
(markeren bij het renderen, pas later koppelen als de bibliotheek geladen is)
doen wat ze moeten: bij de Druid staan drie lijstjes met zes namen als knop, en
**buiten** zo'n lijstje staat er geen enkele — "Shield" blijft daar een schild.

## Zestiende ronde (24 nov 2026) — wat de speler live ziet

Met **twee sessies tegelijk** gemeten: een spelersbrowser die naar het archief
kijkt en een DM-browser die er intussen iets verandert. Dat is de enige manier
om "komt live binnen zonder herladen" echt te toetsen, en het leverde meteen een
gat op.

### Wat eruit kwam: de speler zag niet meer dát er een geheim open stond

Op de oude kaart stond voor een speler een pil **Geheim onthuld**. Bij de
overstap naar tegels bleef die in de oude renderer achter — net als de
schadepil. Het geheim zelf stond er nog wél (op het blad *Geheimen* ín de
tegel), maar met 169 personages kun je niet elke tegel openklappen om te
ontdekken dat er iets nieuws is. En juist dáárvoor was dat merkteken er.

`_tegelGeheimMerk()` zet nu een gouden penning met een oog rechtsboven op de
tegel — alleen voor de speler, want de DM heeft daar zijn eigen oogjes. Geen
woord erbij: op 150 px is de penning genoeg en de tooltip zegt de rest.

Nagemeten in twee richtingen: op t+19s onthulde de DM het geheim en bij de
speler verscheen het merkteken (plus de toast); op t+49s draaide hij het terug
en verdween het. Beide keren zonder herladen, en een kaartje zonder onthuld
geheim heeft het merkteken niet.

> **Voor wie dit nadoet:** twee kijkfout-processen tegelijk starten werkt, maar
> reken de tijdlijnen uit vóór je iets concludeert. Een browser heeft ~10 s
> nodig om te starten en in te loggen, dus "de DM doet het op t+9s" betekent in
> de speelbrowser eerder t+19s. Twee van mijn eerste metingen leken een fout te
> tonen terwijl ik simpelweg te vroeg keek.

### En wat verder klopte

De keuzelijsten voor **Origin, Class en Alignment** zijn geen datalist maar een
eigen lijst in perkament: 59 volken, 14 classes, 10 alignments; typen filtert
("dwa" → alleen Dwarf), pijltje omlaag en Enter kiezen, en iets intikken wat er
niet in staat mag — precies wat een campagne met eigen volken nodig heeft.

## Zeventiende ronde (24 nov 2026) — Instellingen, en vijf knoppen die niets deden

### Wat eruit kwam: `initDmPanel()` gooide vijf handlers weg

De gedeelde beurs van een party was **niet aan te zetten**. De knop stond er, de
`onclick` klopte, de routes deden het (rechtstreeks aangeroepen: 200, en het
saldo kwam netjes aan) — maar klikken deed niets, zonder enige foutmelding.

De oorzaak zit in de opbouw van `dm-panel.js`. Vijf handlers hangen zichzelf op
**modulehoogte** aan `window.dmPanel` (regel 7323 zet daarvoor een leeg object
klaar), en die regels draaien bij het importeren. `initDmPanel()` draait later
en deed `window.dmPanel = { … }` — een kále toewijzing, die alle vijf weggooide:

| handler | welke knop |
|---|---|
| `beursToggle`, `beursOpslaan` | de gedeelde beurs aan/uit en het saldo bijwerken |
| `marktGebiedenOpslaan`, `marktGebiedenLeeg` | welke gebieden de Markt toont |
| `conceptBesluit` | een personage-concept goedkeuren of afwijzen |

Je zag er niets van: een inline `onclick` die struikelt op een functie die niet
bestaat schrijft alleen in de console. `initDmPanel()` vult het object nu aan
(`Object.assign`) in plaats van het te vervangen.

Bewaakt door twee toetsen in `tests/frontend-imports.test.js` (*window.dmPanel
overleeft initDmPanel*): de eerste eist `Object.assign` zolang er handlers
buiten de init worden gezet — met de kale toewijzing erin valt hij om — en de
tweede controleert dat élke `window.dmPanel.x()` uit de markup ook echt bestaat.

### En wat verder klopte

Alles rond de party-kaartjes, gemeten op een wegwerp-party die daarna weer weg
is: aanmaken, koppelen, losmaken (met een vraag die precies opsomt wat er op
zijn naam staat en wat bij de party blijft), een wachtwoord zetten en weghalen
(het slotje in de lijst gaat mee), en de beurs per party — waarbij de drie echte
party's er voor en na byte-voor-byte hetzelfde bij stonden.

> **Eén naam, vastgelegd.** Het kopje in het party-kaartje heeft vier namen
> gehad — *momenteel actief*, *Actieve spelers*, *Speelt vanavond* en
> *Waarvan actief* — en de documentatie liep achter op het scherm. Op
> 25 nov 2026 is **Waarvan actief** gekozen; dit document, CLAUDE.md en
> `docs/todo.md` zeggen nu alle drie hetzelfde als de app.

## Achttiende ronde (24 nov 2026) — de Markt en de condities

**De Markt klopt tot in de aantallen.** Negen winkels, en de gebiedsknoppen
dragen hun telling: Overal 9 · Grisburgh 6 · Luimpoort 3 · Fort Adhmaid 1 ·
Kalkwijk 1. Klikken komt daarmee overeen, en dat 6 + 3 + 1 + 1 méér is dan 9 is
precies de bedoeling: de drie winkels in Luimpoort vallen óók onder Grisburgh,
want *Gebied* op hun locatiekaartje wijst die keten omhoog. Binnenlopen bij
Bobo's Biologische Brouwsels gaf de scène met acht voorraadregels en een knop
*Markt* die echt terugbrengt. De gevel die de Markt leent kwam van Boekenwyrm,
met het bijschrift eronder.

Alle negen winkels in Grisburgh hebben een bekende winkelier, dus het
terugvalicoon voor een winkel zónder is hier nergens te zien.

**De condities staan echt op één plek.** Veertig stuks, met de Engelse
PHB-termen, een uitleg bij elke, en een terugval die een zelfverzonnen id
leesbaar laat. Eén conditie heeft bewust géén icoon: *Flying* krijgt geen merkje
maar tilt de token op met een grondschaduw — `combat-canvas.js` filtert hem
daarvoor expliciet uit de iconenrij. Dat zag er bij het meten eerst uit als een
gat; het is een keuze.

## Negentiende ronde (25 nov 2026) — de boedel van een speler

Voor het eerst de **hele drinkketen door de app heen** gelopen, als speler:
Potion of Healing in de boedel → de tegel openklappen → het vergrootknopje
(*Gebruiken, geven, aantal bijstellen*) → de groene knop **2d4+2** → HP van 24
naar 32, met de melding *"+8 HP → 32/50 — Potion of Healing"* en één drankje
minder op de stapel. Sinds de formules er gisteren in zijn gezet, werkt dat dus
end-to-end.

Twee dingen om te onthouden over de boedel sinds hij een tegelraster is: de
worpknop staat **niet** op het kaartje zelf maar in het venster erachter, en dat
venster bereik je met het vergrootknopje — de tooltip daarvan zegt precies wat
erachter zit. De weigering is netjes getrapt: een voorwerp dat niets kán geeft
eerst 400 *"Dit voorwerp doet niets bij gebruik"*, en pas een voorwerp dat wél
iets doet maar niet van jou is geeft 403 *"Dit voorwerp heb je niet."*

De speler ziet trouwens **12 van de 288** voorwerpkaartjes — de rest staat voor
zijn party op verborgen. Dat is de zichtbaarheidsfilter die doet wat hij moet.

Alles teruggezet: `dm-state.json` verschilt in geen enkele sleutel van de
momentopname.

## Twintigste ronde (25 nov 2026) — het Heldenboek en het bastion

**Het Heldenboek heeft zeven deuren**, niet vijf zoals de documentatie zei:
Classes (14, met 135 subclasses), Species (59), Backgrounds (124), Feats & Epic
Boons (277), Spells (523), Conditions (40) en Familiars (116) — en die tellingen
kloppen met `GET /progression`. Achter een class staat zijn kaart met de plaat,
de subclasses als aanvinkbare lijst ernaast (de Ranger heeft er tien, drie
pagina's van vier, elk met zijn boekcode) en de featurekaartjes eronder met hun
level in een penning.

**Een bastion van begin tot eind**, met een wegwerp-exemplaar in de Testgroep:
stichten (Bedroom cramped + Kitchen roomy, 0/4 slots), de 29 kandidaten met hun
opmerkingen, een facility mét prerequisite die je tóch mag kiezen, een
Craft-order op de Smithy, de turn afronden (regel 1 in het log, orders eraf,
teller op 0/7), een override op het aantal slots en weer terug, en opheffen —
dat laatste weigert netjes zonder bevestiging. Daarna was `bastion.json` weer
leeg en `dm-state.json` gelijk aan de momentopname.

> **Twee dingen die bij het meten als fout lazen en het niet zijn.** Een Smithy
> kent `["craft","maintain"]` en niet alleen Craft: *Maintain* kan bij elke
> facility, dus `ordersVan()` zet hem er altijd bij. En de order van een
> facility staat in het antwoord **op die facility** (`f.order`, met
> `doorNaam`), niet in een losse `orders`-map — die map is de opslag, niet de
> uitvoer.

### Het organogram, in dezelfde ronde

Drie punten, met een tijdelijke ingreep die daarna weer is teruggedraaid: van de
zeven organisaties in Grisburgh heeft er maar één leden (*Druïden van het
Amberwoud*, drie), en die is voor de Testgroep verborgen. Dus eerst gemeten dát
hij geweigerd wordt (403), toen tijdelijk zichtbaar gezet, het organogram
gebouwd, en één lid verborgen om de andere helft te zien: *"Onbekend —
Lobbyist voor milieuwetgeving"*, netjes zonder naam maar mét rol.

Daarna alles terug: de drie `party-boards/*.json` zijn byte-voor-byte gelijk aan
de momentopname en `dm-state.json` verschilt in geen enkele sleutel.

> **Waar de data dun is, zegt de meting weinig.** Een lid achter een nog niet
> onthulde geheimregel kon ik niet toetsen: er staat er in Grisburgh geen. Dat
> is geen bevinding over de app maar over de campagne — en het hoort bij het
> antwoord, want anders lijkt het punt getoetst.

### De missies, in dezelfde ronde

Een proefmissie aangemaakt, zijn status heen en weer gezet (dat is wat slepen op
het bord doet), een personage én een organisatie als gever gekoppeld, leeg
gelaten, en weer verwijderd.

> **Dat losse eindje is beslecht.** Het bord liet je een kaartje niet naar
> *Aangevraagd* slepen terwijl `PUT /quests/:id` het wél accepteerde. De DM:
> *"moet als DM ook kunnen — aanvragen kan ook aan tafel."* Dus mag het nu
> allebei: de reden om die kolom dicht te houden (er zou "aangevraagd" staan
> zonder dat iemand iets vroeg) gaat niet op als iemand het gewoon hardop zegt.

## Eenentwintigste ronde (25 nov 2026) — Unconscious was zijn bed kwijt

In `meta.condities` van Grisburgh stond één regel:

```json
{"id":"unconscious","label":"Unconscious","groep":"conditie","desc":"","icoon":"sparkle"}
```

Die regel is een **artefact**, en hij deed echt iets: `zetEigenCondities()`
schuift wat de DM invulde over de conditie uit het boek, en `icoon` was
ingevuld. Unconscious droeg dus overal een generieke `sparkle` in plaats van
zijn bed — op elk token bij een death save, in de picker van de DM en op het
spelerstabblad.

**Niemand heeft dat gekozen.** De editor is juist zorgvuldig: bij een
meegeleverde conditie begint het verborgen icoonveld **leeg** (`cond?.icoon ||
(uitBoek ? '' : 'sparkle')`), dus hij stuurde `icoon: ''`. Het was
`_conditieUit()` op de server die daar `|| 'sparkle'` van maakte. Eén keer de
editor openen en opslaan — zonder iets te wijzigen — was genoeg.

Rechtgezet aan twee kanten: de server stuurt het veld alleen nog mee als het
gevuld is (een nieuwe conditie valt aan de clientkant alsnog terug op
`sparkle`), en de regel is uit `meta.json` gehaald. Nagemeten: `COND_ICON`
staat weer op `["bed","#c0c0b8"]`, de tekst uit het boek staat er nog, en de
conditie geldt niet langer als *aangepast*.

Bewaakt door drie toetsen in `tests/condities-eigen.test.js`: een rij zonder
icoon mag het icoon uit het boek niet vervangen, een nieuwe conditie krijgt er
wél een, en een kanarie op `_conditieUit` die omvalt zodra dat `|| 'sparkle'`
terugkomt.

> **Waar dit vandaan kwam:** ik was de deur *Conditions* in Naslag aan het
> nalopen en keek eerst naar de data. Dat is de goedkoopste meting die er is —
> één regel in `meta.json` vertelde wat drie schermen lieten zien.

## Tweeëntwintigste ronde (25 nov 2026) — wijst alles nog ergens heen?

Na de conditie van gisteren nog een keer **eerst naar de data** gekeken, nu
breed: wijzen alle verwijzingen nog ergens heen? `scripts/verwijzingen-nalopen.js`
loopt ze langs — betrokkenen en hun chef, geheime verbindingen, *Verkoopt bij*,
voorraadregels, de `links` op een kaartje, het veld *Gebied*, de regels van een
encounter, de voorwerpen in een vondst, de mimic-encounter en de gever van een
missie.

**Van de 1.363 verwijzingen wijzen er 26 nergens heen — en geen enkele daarvan
is een id.** Alle harde koppelingen kloppen: elk `entityId` in een voorraad,
elke betrokkene, elke vondst, elke missiegever. Ook de beeld-ids zijn heel: van
de honderden platen in `meta.heldenboek`, de 41 naslagkaarten en alle kaartjes
wijst er geen één naar een bestand dat er niet is.

Wat er wél uitkwam zijn **namen zonder kaartje**, en die zijn in deze app geen
fout: je krijgt er een plus bij om er ter plekke een te maken. Drie groepjes:

| wat | hoe vaak | wat het is |
|---|---|---|
| *Gebied* → **Continent** | 21 locaties | de top van de gebiedsketen bestaat als woord, niet als kaartje |
| `[[Hugo II Grisburgh]]` | 2 personages | een naam uit de stamboom die nooit een kaartje kreeg |
| `[[artifexgilde]]` en `[[Dreigbrief van de Heeren van de Nacht]]` | 1 + 1 | twee die er nét naast zitten: er is wél een *Dreigbrief*, en van een artifexgilde bestaat geen organisatie |

Die laatste twee zijn het bekijken waard — een link die niets doet ziet er aan
tafel uit als een link die werkt. De 21 keer *Continent* is een keuze: of het
wordt een kaartje (dan kun je erheen klikken), of het blijft een label.

> **De goedkoopste meting die er is.** Twee rondes achter elkaar leverde een
> blik op de data meer op dan een uur klikken: eerst het icoon van Unconscious,
> nu deze 26. Een scan over een datamap vindt in één keer wat je op het scherm
> alleen tegenkomt als je toevallig dát kaartje opent.

### En de groepsvelden, die het opruimscript bewust overslaat

`scripts/wezen-opruimen.js` zegt het zelf: hij raakt alleen bakken aan die op
een **personage-id** staan, want de groepsvelden (`visibility`, `itemOwners`,
`bestiarium`) gaan over kaartjes van elke soort en "daar zou dit script te grof
zijn". Gedraaid op Grisburgh: *"Niets verweesd"* — voor zijn eigen deel klopt
dat.

Voor die groepsvelden gemeten wat hij laat liggen:

| party | zichtbaarheid | bezit | bestiarium |
|---|---|---|---|
| Orphéan en Sarbek | 4 van 369 | 1 van 23 | — |
| Cleopas, Mercule, Sharari en Lindar | 1 van 337 | 3 van 13 | — |
| Testgroep | 1 van 402 | 6 van 23 | 1 van 13 |

Twaalf regels die naar een kaartje wijzen dat niet meer bestaat. Ze doen geen
kwaad — niemand ziet ze — maar *"Cleopas bezit een voorwerp dat er niet is"*
staat wel in de data, en bij een volgende migratie is het ruis.

**Eén ervan was van mij**: de bezitsregel van mijn proefvoorwerp *ZZ Proef
Stapel* bij Cleopas, achtergebleven omdat ik het kaartje verwijderde terwijl de
eigendomsregel nog stond. Meteen opgeruimd (backup ernaast). De andere elf zijn
ouder en blijven staan tot de DM zegt wat ermee moet.

> **Les voor mezelf:** een proefkaartje verwijderen is niet hetzelfde als het
> opruimen. Wat eraan hing — bezit, zichtbaarheid — blijft achter in de
> groepsvelden. Voortaan eerst het eigendom weghalen, dan pas het kaartje.

### De echte reparatie: verwijderen ruimt nu zelf op

De DM, bij het zien van die twaalf regels: *"Vreemd als een relatie blijft
bestaan als een van de entities is verwijderd."* Precies — het script is het
opruimen van gisteren, de reparatie zit in de verwijderroute zelf.

Die route ruimde `visibility`, `secretReveals`, `deceased`, `gevangenen` en
`huurlingen` al op. Wat er niet in stond was het **bezit**: `itemOwners` en zijn
twee ladingen, plus `flavourReveals` en `tierStand`. Dat is nu toegevoegd — en
net zo belangrijk: de **prullenbak** bewaart ze, zodat terugzetten ook teruggeeft
wie het voorwerp had. Een undo die het kaartje teruggeeft maar niet het bezit is
een halve undo.

Bewaakt door twee toetsen in `tests/bezit.test.js` (*Een verwijderd kaartje laat
niets achter*), met een kanarie: haal de nieuwe bakken uit de opruimlus en de
eerste valt om met de regel die blijft staan erbij.

> **Een toets die niets toetst ziet eruit als een toets die slaagt.** De eerste
> versie las de stand via `GET /api/dm-state` — een route die niet bestaat. Het
> antwoord was een foutobject, de bak was `undefined`, en "er staat geen regel
> meer" was triviaal waar: groen vinkje, nul bewijs. De kanarie bracht het aan
> het licht, want die bleef óók groen. Nu leest de toets het bestand zelf.

En wat er al lag is opgeruimd: `wezen-opruimen.js` kent naast de bakken op een
personage-id nu ook de groepsvelden, en heeft vijftien regels weggehaald (zes
zichtbaarheid, negen bezit) verdeeld over de drie party's. Kopie ernaast,
tweede keer draaien zegt *"Niets verweesd"*, en de campagne staat nog op 288
voorwerpen en 169 personages met het bestaande bezit ongemoeid.

## Drieëntwintigste ronde (25 nov 2026) — wat de gebruiksscan niet zag

Dezelfde methode nog een keer, nu over de dátabestanden die ik nog niet had
gehad: geluiden, kaartspelden, dungeons, tafels, beelden in de sessieverslagen.
Eén ding sprong eruit, en niet waar ik het zocht.

**De scan die bepaalt of een bestand nog in gebruik is, keek in elf bestanden**
— terwijl een campagne er zesentwintig heeft. In de kop van `lib/media-usage.js`
staat dat het juist een generieke scan is "zonder veldenregister dat veroudert",
maar de lijst *bestanden* was zelf zo'n register. Wat er niet in stond telde
niet als gebruik, en `_deleteFileIfUnused()` mag weggooien wat niemand gebruikt.

Het duidelijkste gat: **`bastion.json`**. Een facility kan sinds 19 nov een
eigen plaat dragen (`f.beeldId`), en die zou als wees gelden. In Grisburgh staat
toevallig geen enkel bestand alléén daar, dus er is niets kwijt — maar de
volgende bak data erbij was weer een gat.

Nu leest hij elk `*.json` in de campagnemap, met twee uitzonderingen die allebei
een reden hebben: `media.json` is het register zelf (een id staat daar per
definitie in, dat is geen gebruik) en de kopieën (`*.bak.*`, `*.voor-*`,
`*.backup.*`) zijn bevroren verleden. Nagemeten op productie: 1.798 bestanden,
1.581 met gebruik, in 892 ms — ruim binnen wat de mediatab aankan.

Bewaakt door twee toetsen in `tests/media.test.js`, met de kanarie erbij: zet de
oude lijst terug en de eerste valt om.

### En wat de sweep verder vond (data, geen code)

| wat | aantal | wat het betekent |
|---|---|---|
| geluiden | 8 | vier standaardklanken (*win*, *loss*, *nextRound*, *nextTurn*) en de vier emotes van één personage wijzen naar bestanden die er niet zijn — die spelen dus niet |
| encounter-backdrops | 12 | een `backdropId` naar een verdwenen bestand; de backdrop is uit de editor gehaald maar het veld gaat nog wél mee het gevecht in |
| dungeondoorgang | 1 | *Pastorie van Velurut · W3: Ontvangsthal* heeft een doorgang naar een kaart die niet meer bestaat |

Geen van drieën is een fout in de app — het zijn verwijzingen die bleven staan
toen de bestanden verdwenen. Wat ermee moet is aan de DM; de scan staat in
`/tmp/sweep.js`-vorm in deze ronde beschreven en kan zo in
`scripts/verwijzingen-nalopen.js` worden opgenomen als het vaker nodig is.

### Opgeruimd, met toestemming van de DM

| wat | aantal | wat ervoor in de plaats komt |
|---|---|---|
| `standard.win`, `.loss`, `.nextRound`, `.nextTurn` | 4 | de sleutel is weg, dus de app valt terug op zijn eigen klank |
| emotes van **Sarbek** | 4 | de rijen zijn weg; hun labels staan hieronder bewaard |
| een emoterij van **Orphéan** zonder label én zonder bestand | 1 | weg |
| `backdropId` op een encounter naar een verdwenen bestand | 12 | leeggemaakt; de zes encounters met een bestáánde backdrop houden hem |
| doodlopende doorgang *Pastorie van Velurut · W3: Ontvangsthal* | 1 | de `trapNaar` is weg, de kamer blijft |

De vier emotes van Sarbek heetten **Verbazing** 😮, **Succes** 🍀, **Verwond** 🤕
en **Tjilp tjilp mofo** 🤬. Hun geluidsbestanden waren verdwenen, maar een
emoteknop verschijnt op zijn **label** (`emoteLibrary.filter(e => e.label)`) —
dus die vier knoppen stonden er en deden niets. Weghalen is dan eerlijker dan
ze laten staan; de namen staan hier zodat ze terug te zetten zijn als de
bestanden ooit opnieuw geüpload worden.

Drie backups ernaast (`sounds`, `encounters`, `dungeon-maps`). Na afloop zegt de
scan: **"Alles wijst ergens heen."**

De sweep zelf woont nu in `scripts/verwijzingen-nalopen.js` in plaats van in
`/tmp`: dat script loopt sindsdien óók de geluiden, backdrops, dungeonbeelden,
doorgangen en de beelden in de sessieverslagen na — 1.774 verwijzingen in één
keer.

## Vierentwintigste ronde (25 nov 2026) — waarden die niet in de lijst staan

Derde keer data-eerst, nu op zoek naar waarden die stil terugvallen: een
`locType` dat de app niet kent krijgt de algemene speld, een onbekende rariteit
geen kleur, een class die niet in de progressie staat een lege tijdlijn.

**De keuzelijsten kloppen helemaal.** Uit de editor zelf gelezen en naast de
data gelegd:

| veld | in de lijst | in gebruik | erbuiten |
|---|---|---|---|
| locType | 29 | 14 | 0 |
| docType | 22 | 17 | 0 |
| itemType | 27 | 16 | 0 |
| rariteit | 5 | 5 | 0 |

**In de spelersprofielen zaten er twee.** Elf profielen, twee met iets dat niet
klopt:

- **Prinses Madelief had haar Origin en Background verwisseld**: `origin:
  "Soldier"`, `background: "Orc"`. Allebei bestaande waarden — in het verkeerde
  veld. Gevolg: haar tijdlijn toonde géén species-traits (Soldier is geen volk)
  en géén background (Orc is geen achtergrond); ze miste dus allebei de blokken.
  Haar kaartje zei al `ras: Orc`, dus het is een omdraaiing en geen gok —
  omgezet, en nu staan **Adrenaline Rush, Darkvision en Relentless Endurance**
  weer op haar blad, met Soldier als achtergrond.
- **Mercule Tomes heeft helemaal geen Origin op zijn profiel**, terwijl zijn
  kaartje *Gnome* zegt. Dat is niet om te raden — zijn kaartje zegt ook
  "Wizard/Fighter" terwijl zijn profiel alleen Wizard kent, dus daar speelt
  meer. Blijft staan voor de DM.

> **Een veldnaam is een valkuil.** Mijn eerste scan keek naar `prof.ras` — dat
> veld heet op een profiel `origin`, en op een kaartje `data.ras`. De scan gaf
> dus voor iedereen "in orde" terug behalve één toevalstreffer. Een check op een
> veld dat niet bestaat is een check die altijd slaagt; dezelfde valkuil als de
> toets die een route las die er niet was.

### De spreukenboeken, in dezelfde ronde

Alle elf spelersboeken (81 regels) naast de bibliotheek van 545 gelegd. Twee
regels wijzen naar een spreuk die daar niet staat:

- **Orphéan Vanverres · "Dissonant Whispers"** op index `custom_1775822053292`.
  Die regel draagt zijn eigen tekst, dus hij leest gewoon — maar het is een
  privékopie van een spreuk die intussen wél in de bibliotheek staat
  (`dissonant-whispers`). Hij volgt dus geen latere verbetering meer.
- **Sharari Duskwalker · "Virtue"** op index `virtue`: een cantrip uit een
  ouder boek, zonder tekst.

Nagemeten met een proefregel in het boek van de testspeler: zo'n spreuk stond
in de lijst en opende op een bladzijde met alleen *"Geen beschrijving
beschikbaar."* — **de enige plek in de app waar een ontbrekende tekst geen
wegwijzer naar buiten kreeg.** Overal elders (de bibliotheek, het Heldenboek, de
tijdlijn) staat daar `window.app.bronLink`. Nu hier ook: *"Deze spreuk staat
niet in de bibliotheek van deze campagne"* met **Lees hem elders** eronder, op
allebei de paden — de lazy fetch die niets vindt, en een eigen spreuk zonder
tekst. Proefregel daarna weer weg.

### Overgenomen en omgezet, op verzoek van de DM

*"Ja graag overnemen cq wijzigen."*

- **Virtue** staat nu als eigen spreuk in de campagne (`eigen-virtue`), met
  herkomst **Overgenomen** en de vindplaats in de tekst. De werking staat er in
  eigen woorden — een samenvatting van de mechaniek, niet de prozatekst uit het
  boek. Sharari's boekregel wijst ernaar.
- **Orphéan** heeft de bibliotheekversie van *Dissonant Whispers*
  (`dissonant-whispers`) in plaats van zijn privékopie; zijn verworven-level
  (6) is meeverhuisd.

Daarna zegt de scan: **81 regels in 11 boeken, 0 onbekend.**

### En de derde keer hetzelfde patroon

Bij het nakijken van die tag bleek hij **nergens op de tegel te staan**. De
markers van een spreukkaartje — *Eigen* / *Zelf verzonnen* / *Aangepast* /
*Overgenomen*, plus Ritual, Concentration en *Naslag* — wonen in `_card()`, de
renderer van vóór de tegels.

Ritual, Concentration en de wegwijzer bleken wél bereikbaar: die staan op de
bladen van de open tegel. De **herkomst** stond nergens meer — en juist die
heeft gevolgen: het is de enige plek waar staat wat overgeschreven is uit
andermans boek en dus niet mee de deur uit mag als campagnes ooit materiaal
delen. `_herkomstMerk()` zet hem terug op de dichte tegel, onder de
levelpenning, met overgenomen materiaal in het rood.

Dat is nu **drie keer** dezelfde fout (schadepil, geheim-merkteken, herkomst).
CLAUDE.md zegt het daarom scherper: wat op de oude kaart lag hoort ergens op de
tegel terug — of bewust niet, en dan hoort dát opgeschreven te staan.

### Het paneel dat zegt wat er stuk is, was zelf stuk

Na het bestiarium (dat schóón bleek: elk signaal van de oude kaart heeft een
blad gekregen) de scan omgedraaid. Niet *wat staat er in de stylesheet dat
niemand meer uitstuurt*, maar *wat stuurt de code uit dat de stylesheet niet
kent* — `node scripts/css-nalopen.js`. Dat is de kant die kapotte schermen
vindt, want een klasse die niet bestaat zwijgt.

161 treffers, waarvan de meeste JS-haken. Eén cluster van negen was echt:
`dm-fout-*`, het foutenlogboek in Instellingen → Campagne. **Nul regels in
`theme.css`.** Nagemeten op productie: `.dm-fout-kop` stond op `display: block`,
dus soort, teller, tijd en de wegknop stonden onder elkaar, en zes meldingen
liepen in elkaar over zonder rand of achtergrond.

- [x] Instellingen → Campagne → *Wat er misging*: elke fout is een kaartje met
      een gekleurde streep links — goud als een mens het meldde, roodbruin voor
      de browser, staalblauw voor de server.
- [x] De kop staat op **één** regel: soort links, de teller als pil ernaast, de
      tijd rechts, en de wegknop helemaal rechts (nagemeten: x 1121 van 1152).
- [x] De wegknop is een **vinkje**. Hij betekent *afgehandeld*; er stonden drie
      kruisjes per regel.
- [x] *Stack* klapt open in monospace en mag zijwaarts schuiven zonder dat de
      pagina meeschuift.

### En wat er in dat logboek stond

Zes regels, en ze waren het nakijken waard:

| wat | stand |
|---|---|
| `window.dmPanel.beursToggle is not a function` (4×) | de fout van deze week — `initDmPanel()` die vijf handlers wiste. Al gerepareerd; hier stond het bewijs dat een DM hem vier keer raakte |
| `_kaartjeBeeld is not defined` (2×, server) | dezelfde dag al gerepareerd (20 nov) |
| `null is not an object (evaluating '_state.files = []')` (3×) | **nieuw, en echt** — zie hieronder |
| `Onafgehandelde belofte: Geen vondsten gekozen` | van dm-panel v438; alle vijf aanroepers vangen hem inmiddels op |
| `unsupported content encoding "br"` (10×) + `POST /.env` | geen fouten maar scanners — zie hieronder |

- [x] **De mediakiezer:** open hem, en sluit hem terwijl de lijst nog laadt. Hij
      valt niet meer om. (`close()` zet `_state = null`, en `open()` schreef daar
      ná het wachten in.) Hetzelfde in het uploadpad: sluit het venster tijdens
      een trage upload.
- [x] **Ruis blijft buiten de deur:** een `POST` met rommel in het lichaam, van
      iemand zonder sessie, komt niet meer in de lijst. Nagemeten op productie:
      400 en 415 terug, lijst bleef op zes.
- [x] **Maar van een ingelogde wél:** datzelfde verzoek mét sessiecookie komt er
      wel in. Dat is onze eigen client die onzin stuurt, en dat wil je zien.

**De valkuil die dat opleverde**, en hij is de moeite waard: `express.json()`
staat in `server.js` **vóór** de sessie-middleware, dus bij een kapot
verzoeklichaam bestaat `req.session` nog niet. De eerste versie las daaruit en
filterde daardoor *alles* weg, ook echte clientfouten. De unittoets bleef
groen — die toetst de regel, niet wie hem aanroept. Gevonden door op productie
te meten; nu bewaakt door `tests/fouten-bedrading.test.js`, dat een echt
verzoek naar een echte server stuurt. Allebei de toetsen met een kanarie
nagelopen.

### Drie mintekens zijn een rekenfout

Blok 8 ingegaan via de meting in plaats van de muis. *Een beurs in de min* leek
een opmaakdetail, maar het zat echt fout — en precies op de plek waar een speler
naar zijn geld kijkt.

`fromCl()` op de server slaat een schuld **ondertekend per onderdeel** op: 368
centelingen schuld wordt `{fl:-3, kn:-6, cl:-8}`. `formatCl` en `_muntKort`
hielden daar rekening mee (allebei met een comment erbij dat drie mintekens als
een rekenfout lezen), maar twee weergaven plakten de velden **zelf** aan elkaar:

- de beurs in de **Boedel** (`−3 Florinde · −6 Knaker · −8 Centeling`);
- de beurs in een **winkel**, dezelfde fout.

Beide lopen nu langs één nieuwe helper, `window._muntDelen(cur)`, die de
onderdelen positief teruggeeft met één vlag erbij. De derde vindplaats zat in de
gevechts-knapzak — dat is voorlopig onbereikbare code, maar hij is meegerepareerd
zodat de fout niet terugkeert als die tabs ooit terugkomen.

Nagemeten op productie: `−3 Florinde · 6 Knaker · 8 Centeling`. Bewaakt door
`tests/munten-min.test.js`, dat behalve de rekenkunde ook toetst **dát** die twee
weergaven de helper gebruiken — een regel die een weergave kan omzeilen is geen
regel. Twee kanaries nagelopen: de velden weer los afdrukken, en het teken op elk
onderdeel zetten.

En een bijvangst die in de lijst hoort: in Grisburgh staat op dit moment **geen
enkele beurs rood**, en je kunt er ook geen instellen — de twee beursroutes
klemmen op nul. Een schuld ontstaat alleen door te veel uit te geven.

### Een party verwijderen liet wél iets achter

Bij het narekenen van de terugblik viel in `chapter-visibility.json` een
party-id op dat in `dm-state.json` niet meer bestaat — een akte die dichtstond
voor een party die allang weg is. Dat bestand bleek het topje: een scan over
alle campagnebestanden op party-ids vond drie plekken waar een party buiten
`dmState.groups` woont.

| plek | wat | oordeel |
|---|---|---|
| `chapter-visibility.json` | welke aktes dicht staan | **wees** — opgeruimd |
| `dungeon-maps.json` | `reveals` (de mist), `partyAccess`, `partyCompleted` | nu schoon, maar werd ook niet opgeruimd |
| `dm-state.json → trash[].groupsState` | de stand bij een weggegooid kaartje | **hoort zo** — een bevroren verleden |

- [x] Verwijder een party die een akte dicht had staan en een dungeon bezocht:
      haar akte-instelling, haar mist, haar toegang en haar "uitgespeeld"
      verdwijnen mee. De prullenbak blijft ongemoeid.
- [x] `node scripts/wezen-opruimen.js <campagne>` meldt nu ook party's die niet
      meer bestaan, en schrijft alleen de bestanden die echt veranderen.

Op productie gedraaid: één wees opgeruimd, kopie ernaast. Daarna nagemeten dat
de terugblik nog precies hetzelfde zegt (30 en 12 verslagen).

**Eén valkuil bij het scannen zelf**, want ik liep er eerst in: zoeken op
sleutels die met `groep` beginnen vindt ook het **veld** `groep` op elk
personagekaartje — 160 valse treffers die de echte verstoppen. Het patroon moet
op het id-formaat staan (`groep1` of `groep_<cijfers>_<letters>`), niet op het
woord.

### Twee schermen, en een regel die nergens in de DOM staat

Blok 8 vraagt om een tafelscherm dat luistert terwijl de DM iets doet. Een
gevecht starten in de echte campagne stuurt naar álle spelers, dus volgens de
afspraak: een **wegwerpkopie** (nachtelijke backup → eigen map → eigen poort)
met de Testgroep erin. En één browser is genoeg — het tafelscherm is wat getoetst
wordt, de DM-handeling kan gewoon een API-aanroep zijn.

**De opening klopt.** Nagemeten na het uitlopen van de animatie: *Roll
Initiative*, party links (x 64), vijand rechts (x 924), twee Wolven samen als
"×2", twee balken, en de encounternaam ("Wolvenaanval") nergens in beeld.

Eén vals alarm onderweg, de moeite van het opschrijven waard: op de eerste foto
**overlapten de namen** elkaar. Dat leek een lay-outfout, maar het was de
instap — de leden schuiven gestaffeld binnen. Vier seconden later staat elke
naam in zijn eigen vak van 112 px, zonder botsing. *Meet ná de animatie, niet
tijdens.*

**De verteller valt niet te fotograferen.** De regel onder *RONDE N* wordt op
het **canvas** getekend en staat in geen enkele DOM; hij is drie seconden
zichtbaar, en een browser heeft zeventien seconden nodig om op te starten en in
te loggen. Twee pogingen, twee keer net te laat — en dat is dan ook geen zinnige
manier om hem te bewaken.

Dus staat hij nu in `tests/verteller.test.js`: tien toetsen op de **regels**,
want daar kan hij stil verschuiven. Dat wie er ligt wint van wie er wankelt, dat
"de vijand heeft de overhand" wint van "de party wankelt", dat drie ronden niet
dezelfde zin geven, en dat er **nooit een getal** in staat — dat is het hele
punt van dat scherm.

**En een kanarie die niet afging.** De toets voor een vage deelnemer (die geen
`hp` heeft maar een `hpPct`) bleef groen toen ik die tak uit `_hpFrac` sloopte:
zonder die tak wordt iedereen 0, en dan zegt het scherm "De party wankelt" —
precies wat mijn toets verwachtte. Hij sloeg dus aan op het kapotte gedrag.
Aangescherpt naar een vage party op **90%**, want die moet een rustige zin
krijgen en dat is onmiskenbaar iets anders. Derde keer dat deze val toeslaat
(na het niet-bestaande `GET /api/dm-state` en `prof.ras`): **een toets die op de
kapotte versie óók slaagt, toetst niets.**

### Het tafelscherm begon zonder het gevecht dat al liep

Bij het nameten van de death saves bleek de rode rand er wél te komen ná een
socket-update, maar **niet** op een scherm dat vers opstart terwijl er al iemand
op 0 ligt. CLAUDE.md belooft juist het tegenovergestelde: die rand en die
hartslag worden uit het gevecht zélf afgeleid, "dus ook na een herladen".

De oorzaak: `combat:updated` voedt twee consumenten — het gevechtsscherm
(`dmPanel.onCombatUpdated`) én de regie (`_gevechtRegie.onCombat`, die de rand
en de hartslag zet). Bij het **opstarten** haalde het tafelscherm het gevecht
wel op, maar gaf het alleen aan de eerste door. De regie hoorde er dus niets
over, en bleef zwijgen tot er toevallig een volgende update langskwam.

Dat is precies het verkeerde signaal om te missen: het zegt dat er iemand
doodgaat. En het treft de twee momenten waarop het het hardst nodig is — het
scherm dat na een haperende wifi herlaadt, en het scherm dat halverwege een
gevecht pas op tafel gelegd wordt.

- [x] Leg een tafelscherm neer terwijl er al een speler op 0 ligt: de rand is
      rood en het hart klopt, met het juiste tempo voor het aantal failures.
      *Nagemeten na de reparatie: ernst 2, 1900 ms, over het hele scherm.*

`window._displayGevechtInhalen()` is nu de enige plek die de stand ophaalt, en
hij levert aan **allebei** de kanten. Hij wordt aangeroepen vanuit `?display=1`
én vanuit `_initDisplayMode` — een scherm dat gewoon herlaadt komt namelijk niet
langs de eerste. Bewaakt door `tests/tafelscherm-gevecht.test.js`, met een
kanarie op allebei die ingangen.

### En de lairregel heet gewoon Lair Action

Stond als *De plek zelf vecht mee*. Op verzoek van de DM de gewone PHB-term —
en dat is ook wat de afspraak zegt: als de term in de PHB voorkomt, staat hij
in het Engels.

### De tweede ingang die niemand neemt

De reparatie van het gevecht legde een tweede geval bloot, in dezelfde functie.
Een tafelscherm komt op **twee** manieren in tafelmodus:

| ingang | weg | wat haalde hij in |
|---|---|---|
| `?display=1` | `_displayModeAan()` | het gevecht **en** de kist |
| het scherm lag er al en herlaadt | `localStorage` → `_initDisplayMode()` | niets |

De kist-herstelcode stond onder de eerste, mét een comment dat hij er was "voor
na een herlaadbeurt halverwege het claimen" — precies het geval dat daar níét
langs komt. Hij wérkte dus alleen in het scenario waarvoor hij niet bedoeld was.

`window._displayStandInhalen()` is nu de enige plek die de opstartstand ophaalt
— het lopende gevecht (aan allebei de kanten) én een kist die openstaat — en
allebei de ingangen roepen hem aan. Bewaakt met een kanarie op elk onderdeel.

**De les is algemener dan deze twee gevallen.** Alles wat op dat scherm staat
komt over de socket, en een socket vertelt je niets over wat er vóór je komst
gebeurde. Komt er iets bij dat een avond lang zichtbaar hoort te blijven, dan
hoort het in die ene functie — niet in de handler die hem toevallig aanzette.

**En een leesfout van mezelf**, omdat hij twee metingen lang een bug suggereerde
die er niet was: ik zocht op `.loot-cinematic`, maar de klasse heet `loot-cin`
(het **id** is `loot-cinematic`). Twee keer "kist in beeld: nee" was dus mijn
selector, niet de app. *Een selector die nergens op slaat geeft hetzelfde
antwoord als een kapotte app* — zelfde familie als de toets die op het kapotte
gedrag slaagt.

## Blok 9 nagelopen (25 nov 2026)

Het kleinste blok, en helemaal server-kant — geen browserchoreografie nodig.
Zeven van de acht punten zijn nu gemeten; alleen de **cloudflared-tunnel** blijft
open, want die moet je zelf starten.

### De paginering van een character sheet klopt

Het blad pagineert **zichzelf**: `mdBlok()` schat per tekstblok de hoogte en
`pakInBladen()` verdeelt ze, zodat "blad X van Y" niet liegt. De controle die
hier stond — print naar pdf en tel de pagina's — deed je met de hand. Daar is nu
gereedschap voor:

```bash
DM_WW='…' node scripts/afdruk.js "https://grisburgh.nl/api/party/sheets?groep=…&campagne=grisburgh" uit.pdf
```

Hij logt in, drukt af via Chrome, telt de `/Type /Page`-objecten in de pdf en
legt dat naast wat de voetteksten beloven. Gemeten:

| wat | belooft | pdf |
|---|---|---|
| Testgroep (4 personages) | 26 (4+7+6+9) | 26 ✓ |
| Orphéan, Bard 6, 16 spreuken | 8 | 8 ✓ |
| Sharari, Cleric 5, 16 spreuken | 8 | 8 ✓ |
| Test McTestface, Wizard 12 | 9 | 9 ✓ |

Alle negentien blokken staan erop (saves, skills, de drie passieve scores, HP,
attacks, cantrips, proficiencies, Class Resources & Traits, Notes, Inventory
met de beurs, spellcasting, Spell Save DC, features, de voettekst met campagne
en partyportretten).

*Valkuil bij het zoeken:* de passieve scores leken te ontbreken, maar ze staan
er als `Passive&nbsp;Perception` — met een harde spatie zodat het label niet
afbreekt. Mijn regex zocht een gewone spatie. Tweede keer vandaag dat mijn eigen
zoekpatroon een bug suggereerde.

### De backups lopen

- **Server:** cron 05:15, 31 dagen historie, 175 MB op schijf dankzij de
  hardlinks, en de sheets per party worden meegebakken.
- **Laptop:** de launchd-agent draait om 19:00 en meldt elke dag "opgehaald".
- *Niet in paniek raken van twee dingen:* de map `laatste/` draagt een oude
  datum (een map-mtime verandert alleen als er een bestand bij komt of weg
  gaat), en de bestanden erin houden de mtime die ze op de **server** hadden —
  een snapshot hardlinkt wat niet veranderde. De laptop is dus precies één nacht
  achter, en dat hoort. De rsync-fouten in `launchd.log` dateren van vóór
  14 november.

### Terugzetten werkt, en zelfs zonder herstart

In een wegwerpkopie de `dm-state.json` van **27 oktober** teruggezet over die van
25 november: de app serveerde meteen de oude stand (Rafaël 0 spreuken in plaats
van 7), en bij het terugrollen weer de nieuwe — **zonder herstart**, want
`storage.readJSON` leest per verzoek van schijf. De caches die wél in het
geheugen staan hangen aan de mtime en vergelijken met `!==`, dus een oudere
mtime verst ze net zo goed als een nieuwere.

### De media-opruiming miste de halve spreukkunst

Eén scan over 1963 bestanden duurt **750 ms**. Hij meldde er eerst **390 als
ongebruikt**, en dat was te veel om te geloven — 20% van de bibliotheek. Terecht,
want het klopte niet:

| soort | aantal | oordeel |
|---|---|---|
| `spell-img-<index>` | **165** | **in gebruik** — de plaat van een spreuk hangt aan zijn bestandsnaam |
| `media_*` | 188 | echte wezen: in de bibliotheek gezet, nooit ergens aan gehangen |
| `snd_*` | 22 | echte wezen: geluid dat losgekoppeld is |
| de rest | ~15 | het portret van een verwijderd kaartje, een concept, een dungeon |

Een spreukplaat staat op `files/spell-img-<index>` en wordt **nergens als
dataveld bewaard** — de tegel leidt hem af uit het bestáán van het bestand, en
daarom houdt `_backfillMedia` die kopieën ook bewust buiten de bibliotheek. De
scan kijkt alleen naar JSON-velden en zag ze dus allemaal als wees.

Voor de portretvideo (`{id}_video`) stond die uitzondering er al, mét toets.
Voor de spreukplaat ontbrak hij. Nu staat hij er, met een label dat de spreuk
noemt, en bewaakt door *beschermt een spreukplaat tegen wees-verwijdering* in
`tests/media.test.js` (kanarie nagelopen).

**Gevaar was er vandaag niet** — `_deleteFileIfUnused` krijgt alleen id's
waarvan net een verwijzing wegging, en niets loopt de hele bibliotheek langs.
Maar wie het antwoord leest en ernaar handelt, gooit ze weg. *Een scan die
"ongebruikt" zegt over iets dat in beeld staat, is erger dan geen scan.*

Na de reparatie: **225 ongebruikt, 42 MB.** Dat is een normale staart voor een
mediabibliotheek, en niets ervan hoeft weg.

*Let op bij het zelf meten:* `isUsed(id)` draait de hele scan opnieuw voor dat
ene id. Eén aanroep is ~40 ms en de enige aanroeper doet er precies één — maar
wie er een lus omheen zet, zoals ik eerst, meet 80 seconden en denkt dat er iets
stuk is. Gebruik `scanUsage(ids)` één keer.

## Blok 10 opgeruimd (25 nov 2026)

Blok 10 heet *Meerdere campagnes*, maar er was in de loop van het jaar van
alles bij aangegroeid dat daar niets mee te maken had: de wizard, Spotify, het
vegen, een apostrof in een knop. 26 punten zijn verhuisd naar het blok waar je
ze zou zoeken — niets veranderd aan de tekst, alleen verplaatst (1175 items
vóór en na).

| naar | wat |
|---|---|
| Blok 1 | ingelogd blijven, een lege campagne |
| Blok 2 | de plus bij een onbekende naam, verborgen verbindingen, een apostrof in een knop, kaartje-na-kaartje, spreuk-na-spreuk |
| Blok 3 | een nieuwe dungeon tekenen, vegen waar het botst |
| Blok 4 | je eigen munt, charges in je eigen party, subtabbladen, bladeren door een brief, privéberichten |
| Blok 5 | een verkoper in een herberg, voorraad aanvullen |
| Blok 6 | een SRD-monster in een gevecht |
| Blok 7 | de vijf Spotify-punten |
| Blok 8 | de kist die opengaat, gelijke beurt, tafelscherm als speler, uitloggen houdt de cijfers niet vast |

Wat blijft is wat er hoort: een verse campagne opzetten, haar adres, generiek
blijven, de helpteksten afschermen — en de vijf punten over de opstartwizard,
want die draait bij uitstek in een nieuwe campagne.

## Blok 10, de isolatiekant (25 nov 2026)

Acht van de tien isolatiepunten waren al bewaakt; ik heb ze nagelopen en
afgevinkt met de toets erbij, in plaats van ze nog eens door te klikken.

| punt | waar het bewaakt wordt |
|---|---|
| Modules: startset, uitgezet is echt weg | `tests/modules.test.js` (14 toetsen) |
| Beheer: `/campaigns` en modules alleen voor de beheerder | idem, *houdt campagnebeheer bij de beheerder* |
| Vreemde campagne = bezoeker | `campagne-isolatie`, *maakt van een DM een bezoeker* |
| Wachtwoord van een andere campagne | `dm-wachtwoord.test.js` (6 toetsen) |
| Twintig keer mis | `review-lekken.test.js`, *remt na twintig mislukte pogingen* |
| Verborgen bestanden | `waas.test.js` |
| Generiek: kaart, munten, naam, PWA | `campagne-generiek.test.js` (13 toetsen) |

### En één dat niet bewaakt wás, en stuk bleek

**Bronteksten kaal buiten de beheercampagne.** De PHB-tekst hoort alleen mee te
gaan in de campagne van de beheerder, of waar `meta.bronTeksten` het toestaat;
elders komt de structuur binnen en blijft `desc` leeg (op de SRD 5.2 na, die
onder CC BY 4.0 valt en overal mag).

Die grens hing aan de **sessie** in plaats van aan het **pad** —
`req.session?.campaignId === config.beheerCampagne`. Daarmee hing het antwoord
af van wíé er keek in plaats van wáár hij keek. Nagemeten op productie:

| campagne | `bronTeksten` | Fireball kwam binnen als |
|---|---|---|
| grisburgh | `true` | volledige tekst — klopt |
| prewett | *niet gezet* | **972 tekens — fout** |

Nu leest hij `storage.huidigeCampagne()`, en na de uitrol: prewett en waterdeep
**0** niet-SRD-teksten, grisburgh 542. De SRD-tekst van Fireball (384 tekens)
gaat overal mee, want dat is precies de bedoeling.

Bewaakt door `tests/bronteksten-kaal.test.js` (4 toetsen, kanarie nagelopen).

### Bijvangst: de bewaker las commentaar mee

`campagne-isolatie.test.js` weigert nieuwe `req.session?.campaignId` in
`routes/api.js`. Mijn toelichting bij de reparatie **noemt** dat patroon — en
daar viel de toets over. Commentaar is geen code: de bewaker slaat regels die
met `//` of `*` beginnen nu over. De kanarie (een echte terugval erbij) laat
hem nog gewoon omvallen.

## Blok 6 aangepakt (25 nov 2026)

De helft van dit blok raakt de gevechtsregie en de aktes, en daar stond al veel
onder toetsing. Nagelopen en afgevinkt met het bewijs erbij:

| punt | waar het bewaakt wordt |
|---|---|
| How do you want to do this? — voorstel | `gevecht-regie.test.js`, *een vijand die valt tijdens de beurt van een speler* |
| … — de speler | idem, *de vraag gaat alleen naar die speler, het antwoord naar tafel* |
| … — zonder speler | idem, *overslaan mag: leeg antwoord, geen moment in het verslag* |
| Loot na gevecht | `loot-events.test.js` (11 toetsen, incl. koppelen aan een kamer) |
| Stap onthullen (deels) | `akte-onthullen.test.js` (10 toetsen) |

### De importer had geen enkele toets

Dat was het echte gat. Een akte importeren is de weg waarlangs een heel
hoofdstuk binnenkomt, en er waren twee dingen misgegaan die nergens
vastlagen:

- hij **gooide de tekst weg** — hij haalde de tokens eruit en liet de `.md`
  vallen, precies waarom Obsidian tijdens het spelen nog openstond;
- bij **aanvullen** mocht bestaande tekst niet overschreven worden.

`tests/akte-importer.test.js` legt nu vier regels vast: elke `##`-kop wordt een
sectiekop in het script (op volgorde), een `[[naam]]` wordt een kaartje-stap en
een `![[bestand]]` een beeld-stap (en telt níét als naam), een naam zonder
kaartje wordt **gemeld** in plaats van stil overgeslagen, de markdown wordt
bewaard, en aanvullen laat staan wat er stond. Drie kanaries nagelopen — elk
viel op zijn eigen toets om.

*Technisch detail voor wie er verder aan werkt:* `/import/akte/apply` draait
achter de upload-middleware, dus hij leest **multipart** — ook als er geen
enkel bestand meegaat. Een gewone JSON-POST komt er niet doorheen.

### De tegenhanger van de kale bronteksten

Na de reparatie van *bronteksten kaal buiten de beheercampagne* is de vraag
meteen: heb ik daarmee niet te veel afgeknepen? De **SRD 5.2 staat onder CC BY
4.0** en mág juist overal mee — de 331 standaard-statblokken gaan bij élke
campagne compleet de deur uit. Een verse campagne zonder monsters is een
campagne waarin je geen gevecht kunt bouwen.

Nagemeten op productie: `grisburgh`, `prewett` en `waterdeep` krijgen alle drie
331 wezens, en de Guard komt er in alle drie **identiek** uit (674 tekens, met
zijn statblok). Vastgelegd in `tests/bronteksten-kaal.test.js`, met een kanarie
die `srd-monsters` uit de vrijgegeven lijst haalt.

- [x] **Aktes — namenrij** — bewaakt door `verhaal.test.js`: de namen komen uit
      de tekst, terugkerende namen worden herkend aan een eerdere akte, en een
      alias (`[[Naam|zo getoond]]`) plus een dubbele vermelding tellen als één.
- [x] **SRD-monster in een gevecht** — de data-kant staat vast (elke campagne
      krijgt de 331 wezens compleet); het intikken van "Guard" in de
      encounterbouwer blijft handwerk.

*Mijn eigen valkuil hierbij:* ik las eerst `g.armor_class` en `g.actions` uit
en kreeg `undefined` terug — het statblok zit genest onder `statblock`. Dat had
ik bijna als "de tekst is eraf geknipt" gelezen. Derde keer vandaag dat een
verkeerd geraden veldnaam een bug suggereerde; lees de vorm voor je er een
oordeel aan hangt.

### De enige knop zonder opmaak

De gatenscan uit blok 7 (`scripts/css-nalopen.js`) gaf 152 klassen die de code
uitstuurt en `theme.css` niet kent. De meeste zijn JS-haken — een klasse om een
element terug te vinden, niet om het op te maken. Gescheiden op "wordt hij
ergens opgezocht vanuit JS?" bleven er een kleine veertig over, en daarvan is
**één** categorie die echt telt: een `<button>`.

`.skill-adj-btn` — de − en + bij *Aantal:* op een trait — had geen enkele
regel. Nagemeten op productie: **9×24 px**, transparant, geen rand, geen
radius. De rij eromheen (`.trait-uses-config`), het label en de teller hebben
allemaal wél opmaak; alleen de twee knoppen niet. Je zag dus niet dat je erop
kon drukken, en op een telefoon is 9 px niet te raken.

Opgelost met de vorm van `.kk-mini`, de kleine knop die deze app elders
gebruikt: 26×26, Cinzel, perkament met een rand — en een lichte variant voor
het donkere spelersdashboard. Nagemeten na de uitrol.

- [x] **Elke knop ziet eruit als een knop** — bewaakt door *Elke knop heeft
      opmaak* in `tests/frontend-imports.test.js`. Er was er precies één; de
      toets houdt het zo.

*En nog een keer dezelfde val:* mijn kanarie bleef groen toen ik de nieuwe
CSS-regel weghaalde. Oorzaak: de bewaker las ook **CSS-commentaar**, en in mijn
eigen toelichting staat `.skill-adj-btn` letterlijk. Commentaar wordt nu eerst
gestript. Vanmiddag gebeurde precies hetzelfde bij de bewaker die
`req.session?.campaignId` weigert. **Een bewaker die de bron leest, moet eerst
het commentaar eruit halen** — anders houdt de uitleg de fout in leven.

### Is er bij de verbouwing nog een signaal zoekgeraakt?

Dat was de open vraag van gisteren, na drie keer dezelfde fout (de schadepil,
het geheim-merkteken, de herkomsttag). De omgekeerde scan — *wat staat er in
`theme.css` dat geen renderer meer uitstuurt* — gaf **1204** treffers, en dat is
geen antwoord: in een stylesheet van 33k regels is dat vooral opmaak van
features die bewust verdwenen. De eerste die ik natrok (`spell-damage-pill`)
bleek precies dat: de commit heet letterlijk *"remove pill"*, vervangen door
dobbelsteenkleur per schadesoort.

De vraag moest dus smaller. Niet "wat is dood" maar **"wat stuurde een renderer
vóór de verbouwing uit en nu niet meer"**. Dat is nu een eigen stand van het
gereedschap:

```bash
node scripts/css-nalopen.js --sinds d19b6eb~1    # de commit vóór "alles als tegels"
```

Uitkomst: **geen enkel verdwaald signaal.** Alles wat hij opgeeft is hernoemd of
bewust vervangen:

| wat | waar het heen ging |
|---|---|
| 7 × `best-card-*` | de bladen van de bestiariumtegel (gisteren al nagelopen) |
| 4 × `houding-*` | heet nu `tegel-houding-*` |
| `tegel-lint` | het lint van een favoriet werd een gouden ster (`tegel-ster.is-aan`) |
| 5 × `levelup-balk*` | de balk werd een penning in de kop, met een XP-ring |
| 6 × `player-trait-custom-form*` | dat formulier draait nu op de huisstijlblokken |

- [x] **Geen verloren signalen meer uit de tegel-overstap** — nagelopen met
      `--sinds`; alle twaalf plus de latere vondsten zijn verklaard.

*Eén valkuil in het gereedschap zelf, en hij kostte me bijna een vals alarm:*
een klasse staat vaak in een samengesteld attribuut
(`class="tegel-knop tegel-houding-knop${h ? ' heeft-houding' : ''}"`). Lees je
alleen attributen zónder `${`, dan lijken vier houding-klassen verdwenen terwijl
ze alleen hernoemd zijn. `--sinds` leest nu de letterlijke stukken tussen de
gaten.

### Twee dingen die van de speler zelf zijn

Blok 4 is grotendeels klikwerk, maar er staan twee regels in die de server
afdwingt en die stil fout kunnen gaan. Allebei hadden ze geen toets.

**Zijn aantekening.** Die staat in `player-notes.json` onder
`"<entityId>::<spelersnaam>"`. Een medespeler aan dezelfde tafel hoort hem niet
te zien; de DM wél, gegroepeerd per speler, want die leest mee met de tafel. En
de DM kan er geen schrijven namens iemand anders (403).

**Zijn charges.** Die staan per party, en de party volgt uit het **karakter** —
niet uit welke groep de DM toevallig actief heeft staan. Dat is precies de
familie die eerder toesloeg bij het bijstellen van een aantal. Getoetst met de
DM op groep 1 terwijl de speler aan de tweede tafel zit: de charge landt in
zíjn party, en in die van de DM staat niets. Een speler komt ook niet aan de
charges van een ander (403).

`tests/speler-prive.test.js`, vijf toetsen, twee kanaries nagelopen — de een
geeft de aantekening van wie dan ook terug, de ander schrijft in de actieve
groep. Allebei vallen ze op hun eigen toets om.

## Blok 5: een dienst die maar op één plek stond (25 nov 2026)

### Eerst opgeruimd: de Heeren van de Nacht

Drie punten in dit blok gingen over een dienst die in september is **opgeheven**
— compleet met de aantekening *"nu nog stuk"*. Nagekeken: er is geen sectie
meer, geen module, geen spelersroute; alleen de **briefstijl** `heeren` (de
schaduwbrief) leeft nog, want brieven die er al liggen dragen dat thema.

Die drie punten zijn geschrapt. Een testlijst die vraagt om iets wat niet meer
bestaat, kost elke ronde opnieuw tijd en zegt niets.

### En toen viel de woekeraar op

CLAUDE.md waarschuwt dat een nieuwe dienst op **drie plekken** moet landen,
anders speelt zijn sfeerloop gewoon niet:

| plek | wat hij doet |
|---|---|
| `_DIENST_SVC_KEYS` (`routes/api.js`) | de server laat de sleutel toe in `serviceAmbiance` |
| `_DIENST_AMB_LABELS` (`app.js`) | de client **vraagt** de loop zodra je die sectie opent |
| `_DIENSTEN` (`dm-panel.js`) | de rij waar de DM hem instelt |

De **woekeraar** stond alleen in de tweede. Hij is een volwaardige dienst — eigen
sectie, eigen module, eigen DM-tab — dus de client vroeg netjes om zijn loop,
maar de DM had geen rij om er een te kiezen en de server zou de sleutel
geweigerd hebben. Niet te zien: een loop die niet speelt klinkt als een dienst
zonder muziek.

Nu staat hij op alle drie de plekken, en belangrijker: `tests/diensten-drie-plekken.test.js`
houdt ze voortaan gelijk. De volgende dienst kan niet meer in twee van de drie
landen.

- [x] **Elke dienst staat op alle drie de plekken** — bewaakt, kanarie nagelopen
      (woekeraar weer uit de serverlijst halen laat hem omvallen).

*En nog een keer dezelfde val in het gereedschap:* mijn eerste lezer telde een
dienst mee die alleen in een **commentaarregel** genoemd wordt (`'facties' heeft
géén sectie-loop`). Commentaar gaat er nu eerst uit — derde bewaker vandaag waar
dat nodig bleek.

### Welke lijsten moeten het met elkaar eens zijn?

Na de woekeraar lag die vraag voor de hand, dus de andere koppelingen nagelopen:

| wat | uitkomst |
|---|---|
| modules → secties, DM-tabs, spelertabs, logtabs | **alles bestaat** (31 modules) |
| `COND_MET_PLAATJE` → de PNG's in `public/img/conditions/` | 18 om 18, **klopt** |
| `CONDITIONS` → `COND_ICON` | **39 van de 40** |

Die ene is `flying`, en het kost twee dingen tegelijk. Het canvas tekent een
merkteken alleen als er een icoon is (`if (m)`), dus een vliegend wezen droeg
géén teken. En `condGroep()` leidt de **groep** af uit de kleur in diezelfde
regel — zonder regel viel hij terug op *conditie*, terwijl hij situationeel is.
Dat is precies de indeling die het commentaar in `dm-panel.js` zegt te hebben
rechtgezet ("`flying` stond hier bij de situaties en daar bij de condities");
de hereniging via `condGroep` zette hem stilletjes terug in de verkeerde groep,
omdat de bron die hij raadpleegt voor deze ene conditie leeg was.

Nu `['bird', _SIT_STEEL]` — `bird` betekent in deze app al "dit beest vliegt",
dus dezelfde betekenis op een ander scherm. Nagemeten op productie: icoon
aanwezig, groep *situatie*, 40 om 40.

- [x] **Elke conditie draagt een merkteken** — bewaakt door *Condities* in
      `tests/frontend-imports.test.js` (elke conditie een icoon, elk icoon een
      bestaande conditie, elk symbool in de sprite). Twee kanaries nagelopen.

*Meetfout van mezelf onderweg:* mijn tweede telscript las alleen **onaangehaalde**
sleutels en meldde er elf als "zonder icoon" — die hebben gewoon
aanhalingstekens (`'bardic-inspiration':`). Vierde keer vandaag dat een te
strak patroon een probleem suggereerde dat er niet was.

## De featurelijst per sectie (25 nov 2026)

Een to-do-punt van vanochtend, dezelfde dag gebouwd. Vink je in het Heldenboek
twee of drie subclasses aan, dan liggen hun features door de hele lijst
verspreid: alles staat op level, en juist het verschil tussen die subclasses —
de reden dát je ze aanvinkt — verdwijnt in de bulk.

Onder de subclasskolom staat nu **Sorteer: op level · per sectie**. Daar
ontstaat de vraag ("ik heb er nu drie aan, laat me ze vergelijken"), dus daar
hoort het antwoord. Hij verschijnt alleen waar hij iets doet: binnen een class,
met minstens één subclass aan, en niet tijdens het zoeken — daar is relevantie
de volgorde.

- [x] Barbarian met Berserker, World Tree en Zealot aan, stand *per sectie*:
      **Barbarian 19 · Path of the Berserker 4 · Path of the World Tree 4 ·
      Path of the Zealot 5**, elk onder zijn eigen kop en binnen een sectie op
      level.
- [x] Terug op *op level*: geen koppen, precies de lijst van vroeger.
- [x] De keuze overleeft een herlaadbeurt (`localStorage`, `vdVolgorde`) en gaat
      nooit naar de server — het is een keuze van de kijker, niet van de
      campagne.

### Een valkuil die je niet ziet aankomen

De eerste versie klopte in de data maar niet op het scherm: **vier Berserker- en
vier World Tree-features stonden bóven het kopje dat ze aankondigde.** De
oorzaak zit in CSS die er met goede reden staat: het raster pakt dicht
(`grid-auto-flow: row dense`) om de gaten te vullen die een opengeklapte tegel
van 2×2 achterlaat. Een kop over de volle breedte laat óók gaten achter, en dan
trekt de browser de volgende kaartjes omhoog — de rij vóór hun eigen kop in.

In de sectie-stand gaat `dense` daarom uit. Nagemeten na de reparatie: 36
elementen, **nul kaartjes boven hun eigen kop**.

*En een meetfout van mezelf:* mijn diagnose-script sloeg het openen van de deur
over, dus het raster was leeg en ik dacht even dat de functie zelf stuk was. De
foto liet het echte probleem zien, de meting niet — precies andersom dan
gisteren bij de verteller.

## Blok 2: wie mag aan wiens karakter? (25 nov 2026)

Vijf punten uit dit blok bleken al bewaakt en zijn afgevinkt met de toets erbij:
wat een speler in de schappen ziet en niet kan kopen (`winkel-schappen`, 6
toetsen), dat elke party haar eigen schappen houdt en ze na een lange rust
verversen (idem), en dat zowel een winkel als een dienst uit de **partybeurs**
betaalt zodra die aanstaat (`winkel-en-rust`, `diensten-beurs`). Bladwijzers
staan in het spelersprofiel, en dat is aan beide kanten afgeschermd — lezen en
schrijven allebei.

### En toen de hele familie in één keer

Die laatste controle riep de bredere vraag op: **elke route met een karakter-id
in zijn pad moet weten van wie dat karakter is.** Anders komt speler A aan het
blad, de beurs, de post of de Rage van speler B — binnen dezelfde campagne, dus
de campagne-isolatie vangt dat niet.

Nagelopen: ruim veertig routes, **allemaal afgeschermd**. Geen gat. Maar de
controle komt in **zes** gedaanten voor, en dat is geen slordigheid maar
geschiedenis:

| vorm | waar |
|---|---|
| `requireDM` als middleware | de meeste DM-routes |
| `req.session.characterId !== …` | de klassieke |
| `req.characterId !== …` | `attachRole` zet dat veld óók |
| `_magRage(req, id)` | een eigen helper |
| `_playerGroupId(…) !==` | via de party van het karakter |
| `if (req.role !== 'dm') return 403` | hetzelfde DM-slot, in het lichaam |

- [x] **Geen enkele karakter-route zonder slot** — bewaakt door
      `tests/karakter-routes.test.js`. Hij vindt niets nieuws; hij voorkomt iets
      nieuws. Kanarie: een verzonnen `GET /characters/:characterId/kanarie`
      zonder controle laat hem omvallen.

Die toets heeft zelf ook een slot: hij telt hoeveel routes hij onderzocht en
valt om onder de 25. *Een toets die nul routes bekijkt slaagt altijd* — dezelfde
val als een controle op een veld dat niet bestaat, en die kwam vandaag al vier
keer langs.

## Blok 3: de kaart liet de verkeerde party zien (26 nov 2026)

Blok 3 is het minst nagelopen grote blok (11% klaar), en juist daar zit veel dat
de server afdwingt. Missies en dungeons bleken zwaar gedekt (`missies-brieven`
14 toetsen, `dungeon` 18) en zijn afgevinkt. Maar de **kaartspelden** hadden
geen enkele toets, en daar zat een lek.

### Wat er mis was

`getGroup(dmState)` zonder tweede argument is de **actieve** groep — die van de
DM. Drie routes die een speler kan bereiken gebruikten die:

| route | gevolg |
|---|---|
| `GET /map/pins` | de spelden van de party waar de DM naar kijkt |
| `GET /map/pins/available-locations` | je kunt een speld zetten op iets wat je party niet kent |
| `GET /facties` | het aanzien en de factiezichtbaarheid van een andere tafel |

In `/map/pins` stond `groupId` — de party van het **personage** — al berekend,
en werd nergens gebruikt. De bedoeling stond er dus; alleen de aansluiting niet.

### Gemeten op productie, vóór de reparatie

De actieve groep stond op de Testgroep, die bijna alles kent. Een speler van
Cleopas' party kreeg acht spelden op de hoofdkaart:

| plek | zijn party kent hem als | wat hij kreeg |
|---|---|---|
| De Coöperatie | **verborgen** | zichtbaar, mét naam |
| De Schunnige Egel | **verborgen** | zichtbaar, mét naam |
| De Tweespalt | **vaag** | zichtbaar, mét naam |
| de andere vijf | zichtbaar | klopt |

Na de reparatie: **zes spelden**, de twee verborgen weg, en De Tweespalt komt
binnen als `(zonder naam)` met stand *vague* — precies zoals het hoort.

- [x] **Kaartspelden volgen je eigen party** — bewaakt door
      `tests/kaart-per-party.test.js`, met een kanarie per route.

### De vijfde keer vandaag

De derde toets (de kiezer) sloeg **ook aan op de kapotte versie**: die route
laat alles weg waar al een speld op staat, en in mijn opzet gold dat voor élke
locatie — dus was de lijst sowieso leeg en bewees "staat er niet in" niets.
Opgelost met een plek zónder speld, die voor de ándere party zichtbaar is.
Pas toen viel de kanarie om.

*En een reeks misgrepen in de opzet zelf, het opschrijven waard omdat ze tijd
kostten:* de route heet `/map/maps` (niet `/maps`) en wil een **`label`**;
`GET /map/pins` valt zonder `mapId` terug op de eerste kaart van de campagne;
zichtbaarheid zetten gaat met **`{target}`** en altijd voor de **actieve**
groep (die route kent geen party-parameter — je wisselt dus van groep); en de
actieve groep wissel je met `PUT /groups/active`, niet `/active-group`.

## De familie afgemaakt: de actieve groep (26 nov 2026)

De kaartvondst van gisteren bleek één van elf. `getGroup(dmState)` zonder tweede
argument is de party van de **DM**; in een route die een speler kan bereiken is
dat bijna altijd fout. Twintig speler-routes gebruikten hem; na het nalopen:

| route | wat er misging |
|---|---|
| `GET /map/pins` | spelden van de verkeerde party *(gisteren)* |
| `GET /map/pins/available-locations` | je kon een speld zetten op iets wat je party niet kent *(gisteren)* |
| `GET /facties` | aanzien en factiezichtbaarheid van een andere tafel *(gisteren)* |
| `POST /map/pins` | dezelfde controle bij het plaatsen — en dat is een schrijfactie |
| `POST /entities/:type/:id/shop-reveal` | **een speler onthulde het kaartje voor de verkeerde party**: zijn eigen tafel zag het daarna nog steeds niet, en een andere tafel kreeg er stilletjes een |
| `GET /shops/:shopId/uitverkocht` | de schappen van een andere tafel leeg of vol |
| `GET /characters/:id/level-up` | je openstaande multiclassverzoek lag bij de verkeerde party |
| `POST /characters/:id/level-up` | je gegunde level verdween zodra de DM naar een andere tafel keek — of je verbruikte het tegoed van díé |
| `POST …/level-up/undo` | en gaf het aan de verkeerde terug |
| `GET /characters/:id/summons` | *van voor je rust* volgde de rustteller van een andere party |
| `POST /characters/:id/summons` | en sloeg die teller ook zo op — dus de twee vergeleken appels met peren |

Zes routes bleken wél goed (`/entities/:type` en `/:id`, `/bestiarium`,
`/items/ownership`, `/shops/:id/beschikbaar`, `/herberg`): die rekenen met
`playerGid` of met het `kijker ? … : …`-idioom.

**Twee blijven bewust op de actieve groep**, en dat is een ontwerpkeuze, geen
bug: de weddenschappen van de **Tweespalt** en de **kas van een winkel** zijn
campagnebreed en hebben één klok. Met de klok van de kíjker zou een weddenschap
anders aflopen afhankelijk van wie de pagina opent.

- [x] **Geen speler-route rekent met de party van de DM** — bewaakt door
      `tests/actieve-groep.test.js`, met de twee uitzonderingen in een lijst
      mét reden. Komt er een derde, dan valt de toets om en moet iemand
      opschrijven waarom.

Die bewaker kent ook de twee vormen die géén fout zijn: een aanroep in de
DM-tak, en de vangregel van een ternair — ook als die over twee regels staat.

## Een voorwerp dat iemand oproept (26 nov 2026)

Twee vragen van de DM: *zijn de summons bij bestaande voorwerpen bekeken?* en
*zijn DMG/PHB-voorwerpen vrij te importeren, net als het bestiarium?*

**Het antwoord op de eerste was nee.** Het aanbod in het blok *Opgeroepen* kwam
uit `bronnen/metgezellen.json`: 15 via een spreuk, 10 via een class-feature,
**nul** via een voorwerp. Wie een Figurine of Wondrous Power had, had niets —
de DM moest het wezen met de hand op de kaart zetten.

**Op de tweede: ja, de SRD-helft ligt er al.** 333 stuks uitrusting en **757
magische voorwerpen** onder CC BY, net als de 331 monsters. Bewust als *bron om
uit te putten* en niet als kaartjes: een verse campagne wordt niet volgeplempt,
de DM maakt een kaartje en kiest een preset.

### Maar die preset vulde niets

Nagemeten op productie met *Figurine of Wondrous Power (Onyx Dog)*: de knop
*Invullen* zette **alleen de naam** en meldde opgewekt "ingevuld — SRD 5.2".
Type, rariteit, beschrijving, schade, alle harnasvelden: leeg. De importeur
zocht `[name="itemType"]` terwijl een kaartjesveld `data_itemType` heet.

Na de reparatie, zelfde voorwerp: type *Wondrous item*, rariteit *Rare*,
beschrijving 1436 tekens.

### En nu komt de metgezel mee

- De bron draagt per voorwerp een `metgezel` (de tien figurines en Staff of the
  Woodlands — met de hand gekoppeld, want "a bronze griffon" is niet de naam
  die wij kennen). Alle tien statblokken staan al in `srd-monsters.json`.
- Het kaartje heeft een veld **Roept op** (plus *Hoeveel tegelijk*), dat de
  preset vanzelf vult en dat de DM ook zelf kan zetten voor eigen makelij.
- Wie het voorwerp **bezit** krijgt het wezen in zijn blok *Opgeroepen* — en
  bezit staat per party, dus het kijkt naar zijn eigen tafel.

- [x] Vul *Onyx Dog* in als preset: er staat *Roept op: Mastiff*, en de
      vervolgvraag *Hoeveel tegelijk* verschijnt zodra dat veld gevuld is.
- [x] Geef het beeldje aan een speler: hij kan de Mastiff oproepen (compleet
      statblok, één klik). Een medespeler zonder beeldje ziet hem niet en
      krijgt een 409 als hij het toch probeert.

Bewaakt door `tests/summon-voorwerp.test.js` (4 toetsen, kanarie op het bezit).

*Twee eigen misgrepen onderweg:* een `--koppel`-stand die vóór zijn eigen
gegevenslijst stond (temporal dead zone), en een kanarie die het aanbod juist
wégnam in plaats van de controle uit te zetten — die ging daardoor niet af op
de toets die hij moest bewaken.

## Een verraad is per party (26 nov 2026)

Gevonden bij het uitdenken van het aliasvoorstel, en op verzoek van de DM
meteen rechtgezet.

Een geheimregel kan de vlag `antagonist` dragen: onthult een party die regel,
dan wordt het kaartje een antagonist — rol, kant en alignment schuiven mee, en
terugdraaien zet ze terug. Maar die velden staan in **`entities.json`**, en dat
is van de hele campagne, terwijl onthullen per party gaat. Onthulde party A het
verraad, dan zag party B de rode badge en `kant: vijand` staan zonder dat ze
iets wisten.

Twee kaartjes in Grisburgh dragen die vlag, dus dit was geen theorie — het viel
alleen niet op omdat beide party's er voor die twee hetzelfde voor staan.

**De reparatie zit in de filter, niet in de schrijfkant.** De DM moet wél zien
wie hij geworden is; alleen wat een *speler* krijgt hangt af van zijn tafel.

- [x] Tafel A ontmaskert de waard: zij zien de antagonist en lezen het geheim.
- [x] Tafel B heeft niets onthuld: geen rode badge, hij staat voor hen niet aan
      de andere kant, en het geheim staat er al helemaal niet in.
- [x] `kantVoorVerraad` en `alignmentVoorVerraad` gaan naar **niemand** — dát
      die velden bestaan verklapt al dat er iets te ontmaskeren valt.
- [x] De DM kijkt niet door de spelersfilter en ziet alles.
- [x] Een antagonist die de DM zélf aanzette blijft staan: dat is een keuze,
      geen gevolg van een geheim.

`tests/verraad-per-party.test.js`, vijf toetsen, kanarie nagelopen.

### Een vleugje beweging bij een voorwerp (26 nov 2026)

Gevraagd door de DM. Per soort voorwerp één klein gebaar bij het openklappen
van de tegel; `ITEM_FX` in `render-campagne.js` koppelt type aan effect.

- [ ] **Muzieknoten bij een instrument** (ALL) — klap een Musical Instrument open: vijf noten stijgen door het beeldvlak en doven. Ze blijven **boven** de naamband — dwars door de titel leest als vuil op het scherm.
- [ ] **Elk soort zijn eigen gebaar** (ALL) — drankje → belletjes, wapen → een glans die eroverheen veegt, harnas en schild → een licht dat opkomt vanuit het midden, scroll → stofjes, Blessing en Boon → gouden motjes, ring/amulet/wondrous → twinkelingen die ter plekke opkomen. Tools en Gaming Set krijgen er géén: wat geen eigen gebaar heeft is beter af zonder.
- [ ] **Het speelt één keer** (ALL) — laat een kaartje openstaan: na een paar seconden is het stil. Een lus in een kaartje waar je in leest gaat irriteren.
- [ ] **Het zit de tekst niet in de weg** (ALL) — klik midden in het effect op de tegel: hij bladert gewoon door. Het ligt achter de tekst en vangt geen klikken.
- [ ] **Minder beweging betekent uit** (ALL) — zet in je systeem *minder beweging* aan en klap een kaartje open: er beweegt niets, en er ontbreekt ook niets — het is versiering.
- [ ] **Het effect speelt ook in het grote venster** (ALL) — vergroot een kaartje naar het detailvenster: het gebaar speelt daar óók, groter en met een ruimere baan. Het zat eerst alleen in de open tegel, en dat is precies waar de DM níét ging kijken.
- [ ] **Deeltjes over een foto zijn licht, niet donker** (ALL) — open een voorwerp met een donkere foto: de noten/belletjes zijn lichtgekleurd met een gloed, niet de inktkleur van een tegel. In inkt verdwenen ze volledig in het beeld (gemeten: dekking klopte, zichtbaarheid niet).
- [ ] **Het type-icoon rechtsboven is leesbaar** (ALL) — op een donkere foto staat het als licht perkament met een dubbele schaduw; het erfde de inktkleur en was op een bosbeeld onvindbaar.

### Wat je oproept, komt in de bibliotheek (27 nov 2026)

- [ ] **Een opgeroepen wezen staat erna in de monsterbibliotheek** (SP+DM) — laat een speler met Find Familiar een uil oproepen en kijk in Meesterkamer → Monsters: *Owl* staat erin, met zijn statblok en HP. Nog eens oproepen voegt er geen tweede toe.
- [ ] **In de bibliotheek staat het wezen, niet het koosnaampje** (DM) — noem je uil *Pluisje*: in de bibliotheek heet hij *Owl*. Anders groeit de lijst met namen die niemand terugvindt.
- [ ] **Hij staat níét in het bestiarium** (DM) — het bestiarium gaat over wat de party ontdekt heeft; een uil die je zelf oproept is je eigen beest. Hij draagt `inBestiarium: false`: wél bruikbaar in een gevecht, geen encyclopedie-item.
- [ ] **Een wezen dat de DM zelf toevoegde blijft zoals het was** (DM) — zet *Raven* in het bestiarium en laat een speler er een oproepen: er komt geen tweede Raven naast, en zijn plek in het bestiarium blijft.
- [ ] **Het logboek blijft over onthullingen gaan** (DM) — er komt geen regel in `logEntries` bij; dat is de onthulgeschiedenis van documenten, geen administratie.
- [ ] **De deur heet Summons & Animal Forms** (ALL) — in het Naslag-menu én in de kop boven de lijst. *Familiars* was te smal: een familiar is één spreuk, en hier staan ook de summons uit features en voorwerpen, de dieren van deze wereld en de CR-ladder voor Wild Shape.

### De keuzelijsten volgen de soort (27 nov 2026)

Gemeld door de DM: *"dit veld is erg verwarrend en soms ook gek (hoe kun je
proficiency in een spell hebben?)"*. Het veld *Wat laat deze feature kiezen?*
zette bij élke soort dezelfde twee keuzelijsten neer, en bood daarmee dingen aan
die in 5e niet bestaan. `_KEUZE_PASSEND` in `render-vaardigheden.js` zegt nu per
soort wat er te kiezen valt.

- [ ] **Geen proficiency bij een spreuk** (DM) — Heldenboek → een feature bewerken → *Keuze erbij* → soort **Spreuk of cantrip**: de keuzelijst met Proficiency/Expertise is er helemaal niet. Zelfde bij **Taal** en **Feat**: dat zijn dingen die je kiest, er zit geen proficiency of bonus aan.
- [ ] **Proficiency en expertise bij een skill, geen bonus** (DM) — soort **Skill** of **Gereedschap**: *Proficiency* en *Expertise* staan er, een `+1` niet. Bij **Ability score** precies omgekeerd: alleen `+1` en `+2`.
- [ ] **De skills van een class zijn alleen een bron voor een skill** (DM) — bij soort **Skill** staat *De skills van deze class* in de bronlijst; bij elke andere soort niet. Een cantrip komt niet uit de skills van je class.
- [ ] **Een keuzelijst die niets kan zeggen staat er niet** (DM) — soort **Vrije keuze**: beide lijsten verdwijnen; bij **Een vorm, met eigen vervolgkeuzes** ook de bronlijst. Een lijst waarin alleen het kale "—" overblijft laat je afvragen wat je mist.
- [ ] **Een waarde die niet meer past, gaat weg** (DM) — zet een keuze op **Skill** met *Expertise*, wissel naar **Spreuk of cantrip** en terug: het veld staat weer op "—". Zonder die opruiming bleef `expertise` stil in de data staan, op een plek waar je het niet meer weg kón halen omdat het veld er niet meer is.

### Wat een feat vraagt (27 nov 2026)

Bij het nalopen van het Prerequisite-veld (zie `docs/voorstel-prerequisites.md`)
kwamen twee dingen boven die de app als inhoud las. `_eisUit` in
`render-vaardigheden.js` is sindsdien de enige lezer van dat veld.

- [ ] **Geen plusje waar geen eis is** (ALL) — Heldenboek → Feats & Epic Boons: een feat als *Alert*, *Crafter* of *Lucky* draagt rechtsboven géén plusje. Zestien feats in het meegeleverde koppelbestand hebben letterlijk *"Geen eis"* in dat veld staan, en de tegel zette daar een teken bij dat belooft dat er verderop meer staat. Grisburgh zelf is schoon, dus kijk dit na in een **andere** campagne (Test) — die valt op dat bestand terug.
- [ ] **Een level staat als getal op de penning** (ALL) — een Epic Boon toont **19** in de penningenhoek, niet een plusje met *Prerequisite: Level 19* in de tooltip. Tik je bij een feat zelf `Level 4` in het tekstveld, dan verschijnt daar een **4**.
- [ ] **Een level naast een andere eis splitst** (DM) — vul als eis `Level 4, Strength 13` in: de penning zegt **4** en het plusje houdt *Strength 13*. Allebei dus, niet het een óf het ander.
- [ ] **Een ability score is geen level** (DM) — vul `Strength 13` in: er komt géén penning met 13 op te staan. Het getal in een eis is niet per se een level.
- [ ] **Een echte eis blijft woordelijk staan** (ALL) — *Medium armor training*, *Strength of Dexterity 13* en *Een spellcasting- of pact magic-feature* staan onveranderd in de tooltip en voluit in het venster.

### Wat een feat van je vraagt (29 nov 2026)

De prerequisite is geen zin meer maar een **lijst OF-groepen** (`public/js/eisen.js`,
zie `docs/voorstel-prerequisites.md`), nagerekend tegen je eigen blad. Overal
geldt: **voorrekenen, niet blokkeren** — er gaat hier niets op slot.

- [ ] **Op de feat staat wat hij vraagt, met een antwoord per regel** (SP) — open *Shield Master* in het Heldenboek als speler met een lage Strength: twee regels, allebei een kruisje, kop *Dit haal je nog niet*, en eronder "Je kunt hem toch kiezen — je DM beslist". Bij *Keen Mind* met Intelligence 13+ staat er een vinkje en *Je voldoet hieraan*.
- [ ] **Een komma betekent twee dingen, en de app weet welk** (ALL) — *Shield Master* ("Strength 13, Shield training") toont **twee** regels: allebei nodig. *Fey Touched* ("Intelligence, Wisdom of Charisma 13") toont er **één**: een keuze uit drie. Verwissel je die twee, dan klopt de helft van de feats niet meer.
- [ ] **De DM krijgt geen vinkjes** (DM) — dezelfde feat als DM: de eis staat er wel, de kruisjes niet. De DM kijkt naar de bibliotheek, niet naar één personage.
- [ ] **"Geen eis" staat nergens meer** (ALL) — *Alert*, *Crafter* en *Lucky* hebben helemaal geen eisblok. In een verse campagne droegen zestien feats letterlijk de woorden *Geen eis* in dat veld, en de tegel zette daar een plusje bij dat belooft dat er meer te zien is.
- [ ] **Wat we niet kunnen nagaan krijgt geen kruis** (SP) — zet bij een feat een eis die nergens op slaat ("De gunst van Vrouwe Kwartel"): er komt een grijs rondje, geen rood kruis. Een afwijzing die vaak genoeg fout zit ga je wantrouwen.
- [ ] **Bij welke classes hoort deze feat** (ALL) — *Heavily Armored* (vraagt Medium armor training) noemt onder *Via de eis* de classes die die training geven; *War Caster* de classes die casten. Dat werd eerder met een regex over het woord "armor" gedaan en kon alleen armor.

### De featkiezer op je tijdlijn (29 nov 2026)

- [ ] **Je kunt weer een feat kiezen** (SP) — Personage → Progressie, klik een *Ability Score Improvement*-tegel open en blader naar het blad **Jouw keuze**: daar staat de keuzelijst. Die was sinds de tegel-verbouwing onbereikbaar — het tegelobject droeg de keuzevlag niet meer — en er was niets te zien dat op een storing leek.
- [ ] **De lijst is gegroepeerd, niet gefilterd** (SP) — bij een personage dat niet alles haalt staan er twee kopjes: *Passen bij jou* en *Vragen nog iets van je*. Alles blijft kiesbaar; de DM beslist.
- [ ] **De eis staat in het voorbeeld** (SP) — kies een feat die je niet haalt: onder zijn naam staat *Dit vraagt hij nog van je* met een kruisje per regel, en **Bevestigen** staat er gewoon onder.
- [ ] **De knop heet Wijzigen** (SP) — bij een al gekozen feat; daar stond *Change*.

### Drie dingen in beeld (29 nov 2026)

- [ ] **Het Naslag-menu verspringt niet bij hover** (ALL) — ga met de muis langs de items: er schuift niets opzij, en *Feats & Epic Boons* blijft op één regel. Hover zette `padding-left` van 15 naar 19px, waardoor dat item ging afbreken en het menu eronder meeschoof.
- [ ] **De Spreuken-tab staat niet meer tegen de rand** (ALL) — vergelijk met Voorwerpen: de filterbalk en het eerste kaartje beginnen op dezelfde afstand (24px). Spreuken stond op 2.
- [ ] **Het icoon in de tabbalk is dat van de deur** (ALL) — sta je in *Feats & Epic Boons*, dan draagt de Naslag-knop de bliksem; in *Spells* de sterretjes; op de voorpagina het boek. Er stonden twee iconen naast elkaar die iets anders zeiden.

### Wezens met een statblok staan in het bestiarium (29 nov 2026)

Gevraagd door de DM: *"misschien is twee secties (heldenboek en archief) wat
onhandig voor dieren. Uiteindelijk gaat het om wezens met een stat block. Zet
alles maar in het bestiarium."* De 52 oproepbare wezens zijn er met
`scripts/oproepbaren-naar-bestiarium.js` in gezet (Grisburgh: 63 → 113).

- [ ] **Een familiar is gewoon een kaartje in het bestiarium** (DM) — zoek *Owl*: hij staat er, met zijn SRD-statblok, en je kunt hem bewerken zonder het bestiarium te verlaten. Datzelfde voor Cat, Raven, Bat en de andere gedaantes.
- [ ] **Op de kaart staat waardoor je hem oproept** (ALL) — open *Owl* en blader naar **Gegevens**: onderaan staat *Op te roepen met — Find Familiar · Wild Companion*. Dat is wat de oude deur in het Heldenboek als enige vertelde.
- [ ] **De balk Op te roepen** (ALL) — boven het raster staat een rij chips: *Alles · Op te roepen (52) · Spreuk (33) · Class feature (34)*. Klik op **Spreuk** en er blijven 33 wezens over. De tellers gaan over wat er in dít gezichtsveld ligt.
- [ ] **Twee onafhankelijke assen** (ALL) — zet het creature-typefilter op *Beast* én de oproep-chip op *Spreuk*: je krijgt de beesten die je met een spreuk kunt oproepen. Waren het chips in dezelfde rij, dan kon die vraag niet.
- [ ] **Een wezen zonder statblok krijgt een kaart met de reden** (DM) — *Bestial Spirit* en de andere Spirits hebben een leeg statblok en de regel dat hun cijfers van het slotniveau afhangen en in de PHB staan. Er is níéts verzonnen: geen AC, geen HP. Vul ze in zoals jij ze aan tafel gebruikt.
- [ ] **Wat je zelf had, is niet aangeraakt** (DM) — *Dire Wolf* en *Pseudodragon* stonden er al; hun statblok, beschrijving en afbeelding zijn onveranderd, er is alleen *Op te roepen met* bij gekomen. Er staat geen tweede Dire Wolf naast.
- [ ] **Spelers zien er niets van** (SP) — log in als speler en open het bestiarium: er is niets bijgekomen. Een speler ziet alleen wat zijn party ontdekt heeft, en deze vijftig staan op *onbekend*.

### De deur Summons & Animal Forms is weg (29 nov 2026)

Vervolg op de vorige ronde: *"geen losse eindjes."* Wezens met een statblok
staan in het bestiarium, dus de deur in het Heldenboek is opgeheven — met alles
wat eraan hing. Nagemeten vóór het weghalen: `meta.eigenMetgezellen`,
`eigenNaam`, `vormen`, `verdwijnt` en `entityId` waren in **alle zes**
campagnes leeg, en een eigen metgezel bereikte de spelerskiezer sowieso nooit
(alleen de route van die deur las hem). Er is dus niets weggegooid dat werkte.

- [ ] **Zes deuren, geen zeven** (ALL) — Naslag toont Classes, Species, Backgrounds, Feats & Epic Boons, Spells en Conditions. Het dropdownmenu zegt precies hetzelfde; die twee liepen eerder uit elkaar en daar is een toets voor.
- [ ] **Elke deur werkt nog** (ALL) — loop ze alle zes langs: Classes toont 13 classes met hun subclasses, Backgrounds 16, Feats & Epic Boons zijn volle lijst, Conditions 40. Geen enkele fout in de console.
- [ ] **Wild Shape wijst naar het bestiarium** (SP) — bij een Druid: de knop met een gedaante opent nu het bestiarium op dat beest, niet meer een deur in het Heldenboek.
- [ ] **Een spreuk die iets oproept wijst naar het bestiarium** (ALL) — open *Find Familiar* in de spreukenbibliotheek: de knop naar het wezen opent het bestiarium.
- [ ] **De knop *Roep op* van de speler doet het nog** (SP) — die leest zijn aanbod uit een eigen route (`GET /characters/:id/summons`) en stond los van de deur. Roep een familiar op: hij verschijnt in je blok *Opgeroepen*.

### Een summon uit de bibliotheek, in een gevecht (29 nov 2026)

Gevraagd door de DM: *"in principe hebben we het toch al in gevechtsmodus?
Daar kan iets een summon of metgezel zijn. Werkt het naar behoren?"* Niet
helemaal — het aanbod en de opslag waren het oneens.

- [ ] **De wezenlijst staat er ook bij Summon en Medestander** (DM) — open een gevecht, druk op de plus, en zet de soort op **Summon**: de keuzelijst met wezens blijft staan. Die verdween eerder zodra je iets anders dan Monster koos, en dan moest je naam, initiative en HP met de hand tikken.
- [ ] **Je keuze wordt bewaard** (DM) — kies in het opstelscherm soort **Summon**, zoek *Owl*, en voeg hem toe: hij staat in de rij met zijn AC, zijn HP én een werkende statblok-knop. Het opstelscherm bood de lijst al aan bij Summon, maar gooide je keuze bij het opslaan weg — je kreeg een naam met 1 HP en verder niets.
- [ ] **Een kaartje mag ook** (DM) — kies bij soort **Summon** een personagekaartje met een statblok: de koppeling blijft staan. `summon` ontbrak in de lijst die `entityId` meestuurt, terwijl het zoekveld kaartjes met *kant: bondgenoot* er juist bovenaan zet.
- [ ] **De AC komt mee** (DM) — via de snelle plus-knop met een wezen uit de lijst: de token toont zijn AC. Die bleef leeg, dus moest je er het statblok voor openen.
- [ ] **Bij een speler blijft de lijst weg** (DM) — zet de soort op **Speler**: geen wezenlijst. Een speler is een personage, geen wezen uit de bibliotheek.

### Prerequisites invullen en narekenen (29 nov 2026)

De eis van een feat is geen zin meer maar een lijst regels (`eisen`), in te
vullen in het bewerkformulier en nagerekend tegen het blad van de speler.
Inventaris en ontwerp: `docs/voorstel-prerequisites.md`.

**De DM-kant**

- [ ] **Eén regel per eis** (DM) — open een feat → bewerken: onder *Prerequisite* staat een rij per eis, met een soort en een waardeveld dat zich naar die soort voegt. *Eis erbij* maakt een nieuwe regel, *+ of…* hangt een alternatief aan dezelfde regel. Regels naast elkaar zijn **en**, opties binnen een regel zijn **of**.
- [ ] **Lees de tekst uit** (DM) — bij een feat met een zin (*Greater Mark of Detection*: "Mark of Detection feat"): één klik maakt er **level 4** en **een andere feat: Mark of Detection** van. De naam blijft heel; hij wordt niet bij het woord "of" doormidden geknipt.
- [ ] **De zin blijft staan** (DM) — onder de regels staat het oude tekstveld nog. Dat is wat er in het boek stond; de regels winnen bij het narekenen. Uitlezen is een **voorstel**, geen migratie: je ziet wat eruit komt vóór je opslaat.
- [ ] **Geen veld dat nergens op slaat** (DM) — zet een regel op *Kan spreuken casten*: er is geen drempelveld. Wissel van *Ability score* naar *Species*: de drempel verdwijnt en komt niet als onzichtbare waarde terug.
- [ ] **Het wordt bewaard** (DM) — vul drie regels in, sla op, open opnieuw: ze staan er nog, inclusief een ondersoort als *Elf (Wood)*.

**De spelerskant, bij het keuzemoment**

- [ ] **Wat kan en wat niet** (SP) — Personage → Progressie → een *Ability Score Improvement*-tegel → blad *Jouw keuze*: de lijst is gegroepeerd in **Passen bij jou** en **Vragen nog iets van je**. Alles blijft kiesbaar; *Bevestigen* staat er altijd.
- [ ] **Per eis een antwoord** (SP) — kies een feat die je niet haalt: elke regel krijgt een vinkje, een kruisje of een grijs rondje. Dat grijze is "dat kan de app niet nagaan" — bij een wereld-eis of een uitsluiting is dat precies waar de DM de knoop doorhakt.
- [ ] **Een Origin-feat staat niet bij wat kan** (SP) — die kun je alleen bij het maken van je personage nemen, via je background. Op een ASI-moment staat erbij: *alleen bij het maken van je personage*. Zestien feats in Grisburgh zijn Origin-feats en die stonden gewoon tussen de keuzes op level 4.
- [ ] **Een feat die je al hebt** (SP) — die zegt *je hebt hem nog niet (deze feat is niet repeatable)* met een kruis. Bij een feat die je **niet** hebt staat die regel er niet: dat zou bij 243 feats ruis zijn. Vier feats zijn wél repeatable (Skilled, Ability Score Improvement, Elemental Adept, Magic Initiate) en krijgen de regel helemaal niet.
- [ ] **Een feat zonder eis toont geen blok** (SP) — *Lucky* heeft geen enkele regel in beeld.

### De eisen in één ronde uit de tekst (29 nov 2026)

`scripts/eisen-uit-tekst.js` zet de bestaande zinnen om in regels. Gedraaid op
Grisburgh: **137 feats kregen regels**, 108 hadden geen eis, 2 bleven proza.
Backup vooraf (`progression.bak.20261129_162959.json`) en een kopie ernaast.

- [ ] **De zin staat er nog** (DM) — open *Greater Mark of Storm*: onder de regels staat nog altijd "Mark of Storm feat". De regels winnen bij het narekenen; de bron gooi je niet weg.
- [ ] **De regels kloppen** (DM) — diezelfde feat heeft twee regels: **level 4** en **een andere feat: Mark of Storm**. De naam is niet bij het woord "of" doormidden geknipt.
- [ ] **Twee hebben een hand nodig** (DM) — *Squat Nimbleness* ("Dwarf of a Small race") en *Druidic Warrior* hebben geen regels gekregen; daar staat de zin nog alleen. Het script noemt ze bij naam.
- [ ] **Twee keer draaien kan geen kwaad** (DM) — wat al regels heeft blijft zoals het is; het script meldt ze als "hebben al regels".
- [ ] **De ingebouwde eisen staan niet in het bestand** (DM) — het keuzemoment en "is hij repeatable" leidt de app elke keer vers af. Een feat die je later op *Origin* zet, krijgt dat moment dus vanzelf.

### Het eisformulier, bijgeschaafd (29 nov 2026)

Na een eerste blik op het echte scherm — het werkte, maar invullen ging nog
niet vanzelf.

- [ ] **Eén plek voor een level** (DM) — het losse veld *Prerequisite Level* is weg; **Level** is een soort in de regels. Twee plekken om hetzelfde te zeggen lopen uit elkaar. Het getal blijft in de data staan (de penning op de tegel leest het) en wordt uit de levelregel afgeleid.
- [ ] **Namen kies je** (DM) — zet een regel op *Een andere feat*: het waardeveld biedt alle feats van de campagne aan (247). Ook bij species, class, subclass en background. Een eis matcht op naam, dus één typefout maakte er stil een regel van die nergens heen wijst.
- [ ] **De "en" staat er** (DM) — tussen twee eisregels staat nu **EN**, zoals binnen een regel **of** staat. Zonder dat lazen twee regels onder elkaar even makkelijk als een keuze.
- [ ] **Een naam past** (DM) — "Scion of the Outer Planes (Good Outer Plane)" past in het veld; dat was 128px breed.

### Wat een feat oplevert (29 nov 2026)

De spiegel van de prerequisites: `geeft` op een featureregel, in te vullen in
hetzelfde formulier. Inventaris en waarom er géén parser is:
`docs/voorstel-wat-een-feature-geeft.md`.

**De DM-kant**

- [ ] **Eén rij per gave** (DM) — open een feat → bewerken → *Wat levert het op?*: *Gave erbij* maakt een rij met een soort (twaalf) en een waardeveld dat zich daarnaar voegt. Ability score krijgt een ability en een bedrag, Resistance een schadesoort, Een zintuig een naam en een bereik.
- [ ] **Het voorwaardeveld** (DM) — achter elke rij staat *alleen als…*. Vul je daar iets in ("terwijl je raast"), dan komt die gave **niet** op het spelersblad maar bij het kenmerk. Dat is hier geen randgeval: *Rage* geeft zijn resistance alleen terwijl je raast, en een parser die dat mist zet een Barbarian de hele campagne een resistance op die hij niet heeft.
- [ ] **Van soort wisselen ruimt op** (DM) — zet een rij van *Ability score* naar *Resistance*: het bedrag verdwijnt. De voorwaarde blijft wél staan; die hoort bij de gave, niet bij de soort.

**De spelerskant**

- [ ] **Je ziet wat een feat oplevert vóór je kiest** (SP) — Personage → Progressie → een ASI-tegel → *Jouw keuze* → kies een feat waar de DM gaven op zette: onder de eisen staat *Dit levert hij op*, met de voorwaardelijke gaven cursief eronder.
- [ ] **En wat het met je blad doet** (SP) — daaronder staat *Op je blad: Constitution 12 → 13 · Resistances — → Fire*. Alleen de onvoorwaardelijke; de rest krijgt de regel dat hij bij je kenmerken komt.
- [ ] **Het gebeurt pas als je het zegt** (SP) — druk op *Bevestigen*: er komt een venster met wat er zou veranderen en waar het vandaan komt, met *Doen* en *Laat maar*. Niets gaat stilletjes.
- [ ] **Niets dubbel** (SP) — een taal of resistance die je al hebt komt er niet nog eens bij, en expertise degradeert nooit naar proficiency.
- [ ] **Resistances staat op je blad** (SP) — Personage → onder *Senses*. Dat vakje was er niet, terwijl het van alles wat features opleveren de grootste groep is. Het staat ook op de printbare sheet.

### Het gaveblok, na de eerste blik (29 nov 2026)

Vier meldingen van de DM op één scherm, allemaal over hetzelfde: het formulier
stelde dezelfde vraag drie keer en liet je typen waar je wilde kiezen.

- [ ] **Eén kop voor alles wat een feat oplevert** (DM) — onder *Wat levert het op?* staan nu ook **Spreuken** en **Je mag kiezen** als kopjes. Dat waren drie losse blokken (*Wat levert het op?*, *Geeft spreuk*, *Wat laat deze feature kiezen?*) die alle drie hetzelfde beantwoordden. Een spreuk is een gave; een keuze is een gave waarvan jij de smaak kiest.
- [ ] **De keuzelijsten zijn leesbaar** (DM) — zet een rij op *Proficiency*: de twee dropdowns zijn 120–130 px breed. Ze waren tot **"P"** en **"S"** samengeknepen omdat flex de tekstvelden alle ruimte gaf.
- [ ] **Een skill kies je** (DM) — bij *Proficiency → Skill* of bij *Expertise* biedt het naamveld de achttien skills aan. Zo ook de schadesoorten bij *Resistance*, de zintuigen bij *Een zintuig* en de spreuken bij *Een spreuk*. Je tikte "Perception" met de hand, en één typefout maakte er stil een gave van die nergens naar wijst.
- [ ] **De voorwaarde heeft ruimte** (DM) — het veld *alleen als…* staat op zijn eigen regel in plaats van samengeperst naast de rest.

### Naslag draagt een medaille (29 nov 2026)

- [ ] **Overal hetzelfde teken** (ALL) — de tabknop, het menu-item *Alles*, de zoekchip, het sectielabel en de banner tonen alle vijf de medaille. Het open boek is in deze app het teken van het **Logboek**, twee knoppen verderop; Naslag droeg hem op vier van die vijf plekken.

### Vereisten en opbrengst: één venster met twee tabjes (29 nov 2026)

Vijf meldingen van de DM over hetzelfde formulier, in één ronde verwerkt.

- [ ] **Eén uitklap, twee tabjes** (DM) — open een feat → bewerken: *Vereisten en opbrengst · 2 eisen · 3 gaven*, met **Wat is vereist?** en **Wat geeft het?** als tabjes. Beide blokken zijn lang (twaalf soorten gaven, elf soorten eisen, vijf velden per rij) en vulden onder elkaar het halve formulier terwijl je er bij de meeste features niets in hoeft. De telling staat in de kop, dus je hoeft niet te openen om te weten wat erin zit.
- [ ] **Het tabje blijft staan** (DM) — voeg een gave toe: je blijft op *Wat geeft het?*. Het venster tekent zich bij elke wijziging opnieuw.
- [ ] **De termen zijn Engels** (DM) — *Ability Score · Proficiency · Expertise · Language · Speed · Sense · Resistance · Spell*. Het zijn PHB-begrippen, en die blijven Engels zoals overal in deze app. Wat géén PHB-term is (*Iets anders*, *Mag juist níét*) blijft Nederlands.
- [ ] **Een icoon per soort** (DM) — elke gaverij draagt links een teken: een hexagoon bij een Ability Score, een oog bij een Sense, een schild bij een Resistance. Twaalf regels met alleen tekst lezen als een lijst.
- [ ] **Gave en keuze hebben hun eigen kleur** (DM) — een gave is groen (iets wat je krijgt), een keuze blauw (iets waarvan jij de smaak kiest).
- [ ] **Twee keer "Soort" is weg** (DM) — het tweede veld heet nu **Soort feat**; dat gaat over wát voor feat het is (Origin, General, Dark Gift, Epic Boon), het eerste over wat je maakt.

### Het feat-formulier, na de tweede blik (29 nov 2026)

Zeven meldingen van de DM over hetzelfde scherm, in één ronde verwerkt.

- [ ] **Je tekst blijft staan bij een tabwissel** (DM) — tik iets in *Beschrijving* en druk op het andere tabje: de tekst staat er nog. Hij verdween: het venster tekent zich opnieuw en leest dan `_edit`, niet de velden, en `featTab` las het formulier niet eerst uit. Elke andere handler doet dat wel.
- [ ] **De eis staat er niet twee keer** (DM) — bij *Wereld: Ravenloft* zie je de regel **Setting · Ravenloft** en daaronder een uitklapje *Zoals het in het boek staat*. De zin stond er als tweede veld onder, met hetzelfde erin. Zolang er nog géén regels zijn staat het zinveld wél open — daar typ of plak je hem om hem te laten uitlezen.
- [ ] **De kop staat er niet twee keer** (DM) — het tabje zegt *Wat is vereist?*; het label eronder is weg.
- [ ] **Een spreukkeuze is te filteren** (DM) — zet een keuze op *Spell or Cantrip*: er verschijnen drie keuzelijsten — niveau (*Cantrip*, *Level 1* …), spell list (*Sorcerer spell list* …) en school. *"A cantrip of your choice from the Sorcerer spell list"* was tot nu niet in te stellen; je kon alleen "alles van die soort" of een eigen opsomming kiezen. Opslaan en opnieuw openen: de drie staan er nog.
- [ ] **De keuzerijen zien eruit als de gaverijen** (DM) — een icoon per soort en een blauwe rand (een gave is groen). Ze hadden geen van beide.
- [ ] **De keuzetermen zijn Engels** (DM) — *Skill · Tool · Language · Spell or Cantrip · Feat · Ability Score*. *Vrije keuze* en *Een vorm, met eigen vervolgkeuzes* blijven Nederlands: dat zijn geen PHB-termen.
- [ ] **Volgorde: gave, keuze, spell** (DM) — onder *Wat geeft het?* staan de gaven bovenaan, dan *Je mag kiezen*, dan *Spells & Cantrips*.
- [ ] **Uses per rust** (DM) — die soort heette *Resource* en dat zei niet wát je invult. Het is "hoe vaak kun je dit en wanneer komt het terug".
- [ ] **Afstanden in ft** (DM) — bij een Sense staat er *feet* in het invoerveld en *Darkvision 60 ft* in de samenvatting; daar stond "voet", als enige Nederlands tussen de PHB-termen.

### Prerequisites & Benefits (30 nov 2026)

- [ ] **De zin staat dicht** (DM) — bij een feat met regels is *Zoals het in het boek staat* een uitklapje; dicht zie je hem niet. Hij is wél bewaard, en zolang er nog géén regels zijn staat het veld open — daar plak je de zin om hem te laten uitlezen.
- [ ] **Eén lijst, drie knoppen** (DM) — benefit, keuze en spell staan in dezelfde lijst, elk met hun eigen kleur en teken (groen, blauw, paars). Onderaan staan de knoppen **Benefit · Keuze · Spell**; dat waren drie aparte secties met elk een eigen kopje.
- [ ] **Spells uit de tekst** (DM) — bij een feat waarvan de beschrijving spells tussen dubbele haken noemt staat er een knop die ze erbij zet. 145 featureteksten dragen zo'n verwijzing (651 stuks); alleen wat de spreukenbibliotheek kent komt erbij, want *Boon of Irresistible Offense* staat er ook zo.
- [ ] **De voorwaarde zit achter een plusje** (DM) — naast de prullenbak; klikken opent het veld op een tweede regel. Als vol veld nam het de halve rij in beslag terwijl het bij de meeste benefits leeg blijft. Staat er iets in, dan klapt het vanzelf open.
- [ ] **Benefits, geen opbrengst** (DM) — de kop heet *Prerequisites & Benefits*. 104 van de 124 feats met tekst schrijven letterlijk "You gain the following benefits"; *abilities* kan niet, want dat is in D&D de ability score en die staat er al als soort.
- [ ] **Sluit aan op is weg** (DM) — veertien vinkjes met klasse-iconen. Wat ze zeiden was een verkapte eis: een feat "hoort bij de Fighter" omdat hij iets vraagt wat een Fighter heeft. Dat staat nu als eis, en *Via de eis* op het kaartje leidt het daaruit af.

### Stresstest: een verzonnen feat door de hele keten (30 nov 2026)

Gedaan op een **wegwerpkopie van de productiedata** met Test McTestface
(Wizard 12, Groep 3): één feat *Proef van Claude* met twee eisen en negen
benefits, waaronder een voorwaardelijke en een zonder vakje op het blad.

- [ ] **Het kaartje toont beide** (SP) — *Wat hij vraagt* met twee kruisjes (Strength 13 bij Strength 8; Elf bij een Human) én *Dit levert hij op* met negen regels. Dat tweede blok stond er niet: de eis wel, de opbrengst niet, terwijl het Heldenboek juist de plek is waar je feats naast elkaar legt.
- [ ] **Drie soorten regel, drie standen** (SP) — vol = het landt in een vakje op je blad, gedempt = het komt bij je kenmerken (een teller, een spreuk), cursief = er zit een voorwaarde aan. **Let op:** dat hangt aan de *soort*, niet aan wat je al hebt — anders las "expertise in Stealth" als "komt bij je kenmerken" zodra je die expertise net gekregen had.
- [ ] **Bij het kiezen** (SP) — de feat staat in *Vragen nog iets van je*, met dezelfde twee kruisjes en de negen benefits, en eronder *Op je blad: Constitution 12 → 13 · …*.
- [ ] **Bevestigen vraagt eerst** (SP) — een venster met zes veranderingen, elk met zijn herkomst ("Proef van Claude, level 8"), en *Doen* / *Laat maar*.
- [ ] **En het blad klopt erna** (SP) — Constitution 13, Snelheid 40 ft, Senses *Darkvision 60 ft*, Resistances *Fire*, Druidic erbij, Stealth op expert. **Perception kwam er niet bij**: die had hij al, en dat hoort zo.

### Het venster achter een feat: drie tabbladen (30 nov 2026)

- [ ] **Open een feat met een eis** (SP/DM) — boven de tekst staan *Beschrijving · Vereisten · Abilities*, met Beschrijving open. Klik je op *Vereisten*, dan wisselt het paneel en staat elke eis op zijn eigen regel met ✓ of ✗.
- [ ] **Een feat die niets vraagt en niets oplevert krijgt géén tabbalk** (SP/DM) — dan is er één paneel, en een tabblad dat niets zegt hoort er niet te staan. Dat geldt voor 45 van de 247.
- [ ] **Het kruisje staat op het tabblad** (SP) — haal je de eis niet, dan is *Vereisten* roodbruin met een kruisje, zodat je het venster niet sluit zonder het te weten. Haal je hem wél, dan staat er niets. **Als DM hoort er nooit een kruisje te staan**: die kijkt naar de bibliotheek, niet naar één blad.
- [ ] **Een feat die alleen iets geeft** (DM) — vul bij een Origin feat (Alert, Crafter) een benefit in; hij hoort in *Abilities* te staan. Dit was lang stil kapot: het blok hing aan de vraag welke class aan de eis voldoet, en een feat zonder eis heeft daar geen antwoord op.
- [ ] **Geeft een spreuk hoort bij Abilities** (SP/DM) — en *Via de eis* bij *Vereisten*, want dat is uit de eis afgeleid.

### Wat een spreuk je aan voorwerp geeft (30 nov 2026)

- [ ] **Open Shadow Blade in de bibliotheek** (SP/DM) — onder de eigenschappen staat *Wat je krijgt · Shadow Blade* met **Schade 2d8 psychic**, **Eigenschappen Finesse · Light · Thrown** en **Hoe lang: 1 min (10 rondes), en zolang je Concentration houdt**.
- [ ] **Bigby's Hand toont AC en HP** (SP/DM) — *AC 20* en *HP gelijk aan jouw HP-maximum*. De PHB noemt hem letterlijk een object; dit is het geval waarvoor het blok bestaat.
- [ ] **Een aantal leest als een aantal** (SP/DM) — Goodberry *Hoeveel 10 stuks* en *Geneest 1*; Soul Cage *Te gebruiken 6×*; Floating Disk *Draagt 500 pond*.
- [ ] **Een spreuk die niets geeft heeft geen blok** (SP/DM) — bij Fireball staat er niets. Dertien van de 524 hebben er een; dat is de hele lijst.
- [ ] **Wat het kost staat er niet dubbel** (SP/DM) — het bedrag en of de spreuk het verbruikt staan al in de Components-regel erboven ("a gem-encrusted bowl worth 1,000+ GP, which the spell consumes"). Komt dat ooit óók in dit blok te staan, dan lopen de twee uiteen.
- [ ] **Een eigen spreuk krijgt dezelfde duur** (DM) — maak een eigen spreuk met duur *1 round*; hij hoort net zo'n afgeleide duur te krijgen als een spreuk uit de bron. Dit ging mis: eigen spreuken komen uit `spells.json` en gingen langs de verrijking heen, dus *Virtue* was de enige van de 524 zonder duur.
- [ ] **De duur rekent in rondes** (DM) — 1 minuut is tien rondes, 10 minuten honderd, een uur zeshonderd. Staat er een factor zes à acht naast, dan wordt er in turns geteld, en een turn is de beurt van één deelnemer.

### De dertien als kaartjes in het archief (30 nov 2026)

- [ ] **Ze staan in Voorwerpen** (DM) — Shadow Blade, Bigby's Hand, Goodberry en de rest staan in het archieftabblad waar alle andere voorwerpen staan. Eén deur, zoals de oproepbare wezens in het bestiarium.
- [ ] **Waar het vandaan komt is een knop** (DM/SP) — op het kaartje staat *Opgeroepen door **Bigby's Hand***, en die naam opent de spreuk. Let op dat er de **naam** staat en niet de index ("bigby s hand"): de bibliotheek laadt lui, dus de chip wordt een tel later bijgewerkt.
- [ ] **De AC en HP van het ding zelf** (DM/SP) — Bigby's Hand toont *AC 20* en *HP gelijk aan jouw HP-maximum*, Unseen Servant *AC 10* en *HP 1*. Dat is iets anders dan de AC die een harnas jóu geeft; die staat in *Base AC*.
- [ ] **Winkels kopen dit niet in** (DM) — bij alle twaalf opgeroepen kaartjes staat die noot, en de server weigert het ook als je er langs de UI om heen gaat (reden *Opgeroepen*).
- [ ] **Maar uitdelen mag bij twee** (SP) — Goodberry en Magic Stone missen de noot *blijft bij wie het heeft*, want hun eigen tekst zegt dat een ánder ze mag gebruiken ("A creature can take a Bonus Action to eat one berry", "if someone else attacks with the pebble"). De andere elf houd je zelf.
- [ ] **Het ligt nooit in een schatkist** (DM) — een loot-regel *willekeurig, van deze zeldzaamheid* mag nooit een opgeroepen voorwerp trekken. Een Flame Blade in een kist is precies waarom die knop al door tafels vervangen is.
- [ ] **De saffier is een uitzondering** (DM) — *Beschreven saffier* is geen opgeroepen ding maar een gekochte component: hij heeft een **prijs** (1000 fl), één charge, een koppeling naar Instant Summons via *Gekoppelde spreuken*, en géén verkoopverbod.
- [ ] **De prijs leest als duizend** (DM) — niet als één. `parsePrijs` leest punt én komma als decimaalteken, dus "1.000 fl" zou één florinde zijn.

### Casten geeft het voorwerp (30 nov 2026)

- [ ] **Het staat op de bladzijde** (SP) — open een spreuk die iets geeft in je spreukenboek: onder de componenten staat *Shadow Blade · 1 min (10 rondes), en zolang je Concentration houdt · komt in je boedel zodra je een slot afvinkt*.
- [ ] **Een cantrip heeft een knop** (SP) — Magic Stone gaat nooit langs een slot, dus daar staat *Roep op*. Bij een spreuk mét slot staat die knop er níét: dat zou een tweede weg naar hetzelfde zijn.
- [ ] **Een slot afvinken geeft het ding** (SP) — vink een slot af terwijl de bladzijde van Shadow Blade openstaat; er komt een melding en het kaartje staat in je Boedel. **Loslaten geeft niets** — dat is geen tweede keer casten.
- [ ] **De juiste spreuk** (SP) — de app weet alleen aan de open bladzijde wélke spreuk je cast; een bolletje hoort bij een *level*, niet bij een spreuk. Vink dus af terwijl de goede bladzijde openstaat.
- [ ] **Een stapel komt als stapel** (SP) — Magic Stone geeft **×3**, Goodberry **×10**. Niet één.
- [ ] **Charges beginnen vol** (SP) — Soul Cage komt met 6 van 6, niet met nul.
- [ ] **Het kaartje wordt zichtbaar voor je party** (DM) — dat moet, anders ligt het in je boedel zonder dat je het ziet (die filtert op wat de party mag zien). Een party die het nooit cast, ziet het kaartje nooit.
- [ ] **Twee keer oproepen onthult niets nieuws** (DM) — de tweede keer meldt de server geen onthulling meer, want er ging niets open.
- [ ] **Staat er nog geen kaartje** (SP) — dan gebeurt er niets en krijgt de speler geen foutmelding: dat is werk voor de DM (`scripts/spreukvoorwerpen-naar-kaartjes.js`).
- [ ] **De einddatum wordt meteen geschreven** (DM) — in `groups[gid].itemVervalt[charId][itemId]`, met de rondes, Concentration, de ronde waarin je castte en de ruststand. Een voorwerp zonder einddatum is afval dat niemand meer kan opruimen.

### De school van een spreuk in een spelersboek (30 nov 2026)

- [ ] **Een boek met zo'n spreuk tekent** (SP) — de bibliotheek levert de school als object (`{name: 'Illusion'}`) en zo kwam hij in het boek. `_sbSchoolLabel` deed daar `charAt(0)` op, gooide, en dan tekent het **hele** spreukenboek niet meer: je ziet een leeg boek zonder foutmelding. Gemeten op productie: negen regels, waarvan **zeven van Rafaël** — zijn complete boek.
- [ ] **Er komen geen nieuwe bij** (SP) — vraag een spreuk aan uit de bibliotheek; in `dm-state.json` hoort `school` een string te zijn.
- [ ] **Wat er al lag is recht** (DM) — `node scripts/spreukschool-rechttrekken.js <campagne>` laat zien van wie de regels zijn, `--schrijf` doet het met een kopie ernaast.

### Wat verdwijnt er? De vraag op drie momenten (30 nov 2026)

- [ ] **De rondes tellen mee in een gevecht** (DM) — zet een ronde omhoog met een opgeroepen voorwerp in de boedel; de teller gaat één omlaag. Eén ronde is **zes seconden**, dus een Shadow Blade van "1 minuut" krijgt tien tikken. Hij gaat **nooit onder nul**, tikt niet bij dezelfde ronde, en buiten een gevecht tikt hij niet — daar is geen klok.
- [ ] **Einde gevecht vraagt het** (DM) — beëindig een gevecht: er komt een venster *Het gevecht is uit* met één regel per ding, de speler erbij en de reden erachter. **Er verdwijnt niets voordat je op Doen drukt.** Dit ruimde eerder stil op.
- [ ] **Voorgevinkt is wat de app zeker weet** (DM) — "de rondes zijn om" staat voor; "hield je je Concentration?" en "nog 4 rondes" staan uit. Bij een rust: alles korter dan de rust staat voor, 24 uur niet ("hoeveel tijd er omging weet ik niet").
- [ ] **Alleen het aangevinkte verdwijnt** (DM) — vink er één van twee aan; de ander staat er daarna nog. Het bezit, de charges en de einddatum gaan samen weg, en bij een stapel de **hele** stapel.
- [ ] **De korte rust vraagt het nu ook** (DM) — die had eerder geen opruimmoment. Een uur is lang genoeg om een Flame Blade van tien minuten te laten verdwijnen.
- [ ] **De speler leest het in het rustoverzicht** (SP) — bij een lange rust staat er een regel per ding, zodat hij het niet ontdekt doordat zijn boedel leeg is.
- [ ] **Geen venster als er niets te vragen is** (DM) — een gevecht waarin niemand iets opriep geeft geen venster. Een lijst waarin alles voor de hand ligt is erger dan geen lijst.
- [ ] **De summons gaan door dezelfde vraag** (DM) — een opgeroepen wezen en een opgeroepen voorwerp stellen dezelfde vraag, dus staan ze in één lijst. Een summon zonder ingevulde duur op zijn naslagkaart komt bij een rust als **vraag** langs, niet als zekerheid.

### De eis-editor, en ASI (30 nov 2026)

- [ ] **De brontekst is weg zodra er regels staan** (DM) — open een feat met een eis: geen *Zoals het in het boek staat*, geen veld met "Wereld: Ravenloft", geen *Opnieuw uitlezen*. Bij een feat **zonder** regels staat het veld er wél — daar typ of plak je de zin om hem te laten uitlezen. De bewaarde zin raakt niet kwijt: de lezer slaat een veld over dat er niet staat.
- [ ] **Ability Score Improvement in twee vormen** (DM) — kies bij *Wat geeft het?* een **Option** van de soort *Een vorm, met eigen vervolgkeuzes*, en zet er twee in: `1 ability +2` en `2 ability +1`. Die notatie gaat heen en terug; bewerken verandert hem niet stil.
- [ ] **Een ability score gaat niet boven de 20** (SP) — met Strength 19 stelt een ASI *19 → 20* voor met de noot *niet hoger dan 20*, niet 21. Zit je al op 20, dan staat hij bij je kenmerken met *je zit al op 20*.
- [ ] **Een Epic Boon gaat tot 30** (SP) — zelfde feature, andere soort: daar is 20 geen grens. Geen invulveld; de app leidt het af uit de soort feat.
- [ ] **Geen "—" waar niets geen antwoord is** (DM) — bij *Ability Score* biedt de bonusdropdown alleen **+1** en **+2**. Bij een skill staat het streepje er wél: die mag je ook kiezen zonder dat er iets bij komt.
- [ ] **Herhaalbaar is ja of nee** (DM) — twee standen, meer niet. Bij ASI staat hij voorgevuld op **Ja**, want zijn tekst zegt "Repeatable"; die afleiding vult alleen de stand voor, wat je laat staan is je eigen keuze.
- [ ] **De rusten heten zoals in het boek** (DM) — de keuzelijst bij een teller leest *Long Rest* en *Short or Long Rest*, niet "lange rust". Een speler die op zijn blad Long Rest leest moet het kunnen opzoeken. *Niet genoemd*, *Elke turn* en *Per dag* blijven Nederlands: dat zijn geen termen uit het boek.
- [ ] **De grens staat op de regel, niet op de feat** (DM) — een *Ability Score*-benefit heeft achteraan een vakje *max 20*. Leeg = wat de soort feat zegt (20, bij een Epic Boon 30); vul je er iets in, dan wint dat voor **die regel**. Een feat met twee ability-regels kan dus twee grenzen hebben.
- [ ] **Een tabje indrukken klapt het paneel niet dicht** (DM) — ook niet bij een feat waar nog niets in staat. Dat was de val: `open` werd afgeleid uit de telling.
- [ ] **De suggestielijst volgt de soort proficiency** (DM) — zet een benefit op *Proficiency* en kies *Wapen*: je hoort géén skills meer aangeboden te krijgen.
- [ ] **Het plusje staat naast de prullenbak** (DM) — in een benefit-rij horen de twee knoppen rechts tegen elkaar te staan, met alleen de gewone tussenruimte ertussen. Stond het plusje halverwege te zweven, dan heeft meer dan één knop `margin-left: auto` en verdeelt flex de vrije ruimte tussen beide.
- [ ] **Een eigen lijst is te bewerken** (DM) — zet bij een Option de keuzelijst op *Een eigen lijst*: er hoort meteen een veld te verschijnen (*Namen, gescheiden door komma's*). Typ er namen in en laat het formulier hertekenen; de keuze én de namen blijven staan. **Dit was een klem**: het veld verscheen pas als er al namen in stonden, en typen kon alleen in dat veld — dus sprong de keuzelijst bij elke hertekening terug naar *Alles van die soort*. Alleen in de browser te zien: de lezer leest het formulier uit, dus een losse toets op de regel vangt het niet.
- [ ] **Het labelveld alleen als er iets te onderscheiden valt** (DM) — bij één Option staat het er niet; vanaf twee wel. Een label dat er al staat blijft staan, anders kun je het niet meer weghalen.

### Wat het je kost, en kiezen in plaats van intikken (1 dec 2026)

- [ ] **Een pil op het kaartje** (SP/DM) — een feature waarvan de tekst *as a Bonus Action* zegt draagt een groene pil **Bonus Action**; een Reaction is roodbruin, een Action blauw. Een feature kan er twee hebben. De tooltip zegt dat het uit de tekst komt — het is een lezing, geen vastgelegd gegeven.
- [ ] **"take the Attack action" krijgt géén pil** (DM) — 41 teksten zeggen *"when you take the Attack action, you can…"*, en dat is een voorwaarde, geen gift. Krijgt elke martial feature ineens een pil, dan is die zeef stuk.
- [ ] **Elk waardeveld biedt zijn lijst aan** (DM) — in een eis: *Class Feature* geeft de featurenamen uit de progressie, *Training* geeft Light · Medium · Heavy · Shields, *Setting* geeft de werelden die deze campagne al gebruikt, en *Mag juist níét* leent de featlijst. In een benefit: *Language* geeft de 23 talen, *Proficiency → Wapen* geeft **Simple Weapons** en **Martial Weapons** vooraan (dat is wat een feat meestal geeft), *Gereedschap* zijn eigen lijst.
- [ ] **Twee velden in één rij delen geen lijst** (DM) — elk veld heeft een eigen datalist; anders biedt het ene het lijstje van het andere aan.
- [ ] **Een getalveld krijgt geen lijst** (DM) — bij *Level* hoor je gewoon een getal te typen.

### Uses en bolletjes (1 dec 2026)

- [ ] **Hoeveel keer kies je, je tikt het niet in** (DM) — een teller-benefit heeft een keuzelijst met vijf vormen: een vast aantal, Proficiency Bonus, je level, de helft daarvan, of een ability modifier. Bij *een vast aantal* staat er een cijfervakje; bij een formule verdwijnt dat, en bij *een ability modifier* komt er een keuzelijst bij wélke.
- [ ] **De tekst leest als een zin** (DM/SP) — "Cunning Diversion (je Proficiency Bonus keer, terug bij een lange rust)" en "Iets (2×, terug bij een korte of lange rust)". Een getal krijgt een maalteken, een formule het woord *keer*.
- [ ] **Nooit nul bolletjes** (SP) — een ability modifier van −2 geeft er één, niet nul. De PHB zegt dat overal expliciet.
- [ ] **Een rust vult de bolletjes bij** (SP) — zet een tracker op *terug bij een korte rust* en vink hem af: na een korte rust is hij weer leeg. Een lange rust vult ook de korte bij; een tracker **zonder** moment blijft staan, want die regel kennen we niet. In het rustoverzicht staat per speler welke er weer vol zijn. **Dit gebeurde eerder helemaal niet**: de bolletjes bestonden, maar geen enkele rust raakte ze aan.

### Van een feat naar bolletjes op je blad (1 dec 2026)

- [ ] **Het voorbeeld toont het uitgerekende aantal** (SP) — kies een feat met een teller (Arcane Infiltrator heeft er een): onder *Dit levert hij op* staat **Bolletjes: Cunning Diversion 4×** — het getal voor **jouw** level, niet de formule. Op level 9 en 12 is dat 4, vanaf 13 een 5.
- [ ] **Het bevestigingsvenster vraagt het apart** (SP) — na het kiezen staat er onder de bladwijzigingen een kopje *Bolletjes om af te vinken* met per rij het aantal en wanneer ze terugkomen. Eén knop doet allebei.
- [ ] **Ze staan daarna op je tabblad** (SP) — als rij bolletjes die je kunt afvinken, met de feat als herkomst. En een lange rust zet ze weer leeg.
- [ ] **Een feat die álléén bolletjes geeft toont ook een venster** (SP) — anders zou er niets gebeuren bij het kiezen.
- [ ] **Een voorwaardelijke teller wordt géén rij** (DM) — zet er een *alleen als* bij (bv. "terwijl je raast"): dan hoort hij bij je kenmerken, niet bij de bolletjes. Een rij die maar soms geldt is een rij die liegt.
- [ ] **Benefits van een class feature blijven staan** (DM) — hang bij een class feature (Artificer, *Tinker's Magic*) een spell en een teller onder *Prerequisites & Benefits*, sla op en **sluit de editor**. Open hem opnieuw: beide staan er nog, en op het kaartje staat het tabblad *Abilities*. Dit ging twee keer mis aan dezelfde velden: eerst bewaarde de route ze alleen bij een feat, en daarna las de bibliotheek ze alleen bij een feat terug — dus eerst was het weg na het opslaan, en daarna leek het weg terwijl het er stond. Toets het dus aan beide kanten: wat je ziet ná het heropenen, en wat er in `progression.json` staat
- [ ] **Het vinkje "bij elk nieuw level" blijft aan** (DM) — zet het aan bij een feature (Artificer *Spellcasting*), sla op, **sluit** het venster en open hem opnieuw: het vinkje staat nog aan. Het werd bij het openen niet ingelezen, dus stond het weer uit — en de volgende opslagbeurt wiste het dan echt. Idem de actierij: een feature met een eigen *Soort Action* (Magic, Help) houdt die rij na opnieuw opslaan, in plaats van terug te vallen op wat de app uit de tekst leest
- [ ] **Een focuspunt verslepen laat de rest van een feat heel** (DM) — open een feat met een boek, een categorie en een eis, versleep in het detailvenster zijn focuspunt en kijk in de editor: boek, categorie, eis, minimumlevel, *herhaalbaar* en de spreuken staan er nog. Die opslagbeurt stuurt alleen het beeld mee, en de route wiste alles waar hij niets over hoorde
- [ ] **Elk ASI-kaartje zegt per level dat je een feat mag nemen** (DM) — open in het Heldenboek de *Ability Score Improvement* van een class: onder Options staat één feat-regel per level dat die class een ASI geeft (Fighter zes, Rogue vijf, de rest vier). Ingevuld met `node scripts/asi-featopties.js <campagne> --schrijf`; dat script laat met de hand ingerichte kaartjes met rust en meldt een class waar een ASI-level ontbreekt
- [ ] **Maar de speler krijgt die vraag één keer** (SP) — maak een personage op level 16: per ASI-level staat er één keuze (+2 op één score, +1 op twee, of een feat), niet twee. De feat-optie op zo'n kaartje levert bewust géén tweede slot op; `groeiSlots` deelt die keuze al uit, en de twee ability-vormen zijn met een Option niet uit te drukken
- [ ] **Een optie zonder eigen level staat op het level van zijn feature** (SP) — open de Progressie-tijdlijn van een Barbarian van level 3+: bij *Primal Knowledge* staat de skillkeuze, op level 3. Die stond op level 1 en was daardoor nergens te zien; idem Deft Explorer (Ranger 2), Scholar (Wizard 2) en Expertise (Ranger 9)
- [ ] **Eén terug na een Short Rest** (DM) — zet bij een Uses-benefit de oplaadregel op *Eén na een Short Rest, alles na een Long Rest* (Advanced Artifice doet dat met Flash of Genius). Vink bij de speler drie van de vier bolletjes af: een korte rust zet er één terug, een tweede korte rust nog één, en een lange rust zet hem helemaal vol. Het rustoverzicht zegt dan niet "is weer vol" maar "één terug, nog N verbruikt"
- [ ] **Een latere feature stelt een bestaande teller bij** (DM) — geef een feature op een hoger level een Uses-benefit met **dezelfde naam** als een eerdere (het naamveld biedt de bestaande tellers aan, die van dezelfde class vooraan). Bij de speler groeit die ene rij bolletjes mee — aantal én oplaadregel — in plaats van dat er een tweede naast komt, en wat al verbruikt was blijft staan
- [ ] **Attunement groeit mee met je features** (SP) — speel een Artificer: tot level 9 staat er *N/3* boven de attunement-slots, vanaf 10 *N/4*, vanaf 14 *N/5* en vanaf 18 *N/6*. Een Thief krijgt op 13 ook vier. De grens wordt afgeleid uit de features; hij staat nergens als instelling
- [ ] **Attunement hangt aan het personage, niet aan je browser** (SP) — zet je slots op je telefoon en open je blad op een ander apparaat (of in een incognitovenster): dezelfde voorwerpen staan erin. Het stond in `localStorage`, dus dat verschilde per browser en de DM zag het niet
- [ ] **Een verwijderd voorwerp laat geen slot achter** (DM) — gooi een voorwerp weg dat bij iemand attuned stond: zijn slot is leeg, de andere slots staan er nog. Terugzetten uit de prullenbak geeft ook het slot terug
- [ ] **Benefit → Attunement** (DM) — zet bij een feature de benefit *Attunement* op 5: het kaartje leest "attunement tot 5 magische voorwerpen". Het is een **totaal**, geen verhoging — twee features die het verhogen leveren de hoogste op, niet de som
- [ ] **Condition Immunity is een eigen benefit** (DM) — in de benefits-lijst staat naast *Immunity* (schadesoorten) nu *Condition Immunity*, met de condities als keuzelijst. Bij een speler verschijnt het in een eigen vakje *Condition Immunities* onder Resistances, en op het printbare blad ook. "Charmed" hoort niet meer tussen Fire en Poison te staan
- [ ] **Een voorwaardelijke immuniteit komt niet op het blad** (SP) — Aura of Courage geeft immunity voor Frightened *while in your Aura of Protection*; die hoort bij je kenmerken te staan en niet in het vakje, want hij geldt niet altijd. Idem Form of Dread (alleen in die gedaante)
- [ ] **De wapenlijst kent de vier helften** (DM) — zet een benefit op *Proficiency → Wapen*: de lijst biedt Simple/Martial Weapons vooraan, daarna Simple Melee, Simple Ranged, Martial Melee, Martial Ranged en Improvised Weapons. De Artillerist krijgt "Martial Ranged weapons" en dat was vrije tekst die niets deed
- [ ] **Naloopronde over de ingevulde benefits** (DM) — `node scripts/benefits-nalopen.js <campagne>` legt elke ingevulde waarde naast de lijst waar hij uit hoort te komen en meldt wat er niet in past. Draai hem na een ronde handmatig invullen; een waarde die in geen lijst staat komt niet op het blad en je ziet er niets van
- [ ] **Waar komt dit vakje vandaan?** (SP) — speel een Barbarian of Paladin en kijk op je blad bij Resistances: achter het label staat een schakeltje. Hoveren geeft de regels met hun bron ("resistance tegen Bludgeoning — Rage"); een voorwaardelijke staat cursief. Bij een Wizard staat er vaak géén merkje, en dat hoort: zijn features geven hun dingen via spreuken
- [ ] **Je eigen aantekening bij een vakje** (SP) — klik op het schakeltje, typ iets bij *Jouw aantekening* en bewaar: het merkje kleurt, en je tekst staat in de hover onder de herkomst. Leegmaken haalt hem weg. Een andere speler kan er niet bij (403)
- [ ] **Een ability score zegt waar hij vandaan komt** (SP) — achter de naam van een score staat hetzelfde schakeltje als bij de andere vakjes zodra een feature eraan bijdroeg. Zonder bijdrage staat er niets
- [ ] **Een spreuk uit een feature komt in je boek** (SP) — kies een feat die een spreuk geeft (Magic Initiate, Fey Touched): het voorstelvenster krijgt een kopje *In je spreukenboek*, en één klik op *Doen* zet hem erin. Een naam die de bibliotheek niet kent wordt overgeslagen in plaats van geraden
- [ ] **En je ziet waarom hij er staat** (SP) — in het spreukenboek draagt zo'n spreuk een paars merkje met zijn bron, plus wat ervoor geldt ("Eén keer per Long Rest zonder slot"). Een spreuk die je zelf uitzocht heeft geen merkje
- [ ] **Casten biedt de oproep aan** (SP) — vink een slot af bij een spreuk die iets oproept (Summon Beast, Find Familiar): er verschijnt een toast met de naam van zijn metgezel, en tikken opent het oproepvenster met hem al gekozen. Hij wordt **niet** vanzelf opgeroepen — je kiest nog een gedaante
- [ ] **Het slotniveau gaat mee** (SP) — in dat venster staat "Gecast met een slot van level N", en bij een spirit de zin uit zijn statblok erachter ("AC 11 + the spell's level"). Die zin is woordelijk uit het boek; de app rekent er niets mee. Na het oproepen is het slotniveau bij de summon bewaard
- [ ] **Een gewoon beest toont geen formule** (SP) — roep een Familiar op: er staat wel "Gecast met een slot van level N" maar geen statblokzin, want zijn AC en HP zijn gewone getallen
- [ ] **Een nieuwe DM krijgt de speciessectie zoals die hier staat** (DM) — maak een verse campagne aan en open het Heldenboek → *Species*: er staan negenenvijftig kaarten, niet dertien, en een trait als *Vampiric Bite* (Dhampir) draagt zijn Uses én zijn `1d4+Con`-worp onder *Abilities*. De beschrijving is leeg behalve waar de SRD hem heeft; daar staat de verwijzing naar buiten. En *Nog N elders* onder de kolom is verdwenen — die 48 namen zitten nu in de seed. Bijwerken na een naloopronde: `node scripts/species-seed.js [<progressie.json>] --schrijf`
- [ ] **De platen van die species komen met één knop mee** (DM) — in zo'n verse campagne staan de 274 beeld-ids níét in de seed (anders 274 gebroken plaatjes). Druk op *Heldenboek-beelden meeleveren*: de bestanden worden uit de beheercampagne gekopieerd en de verwijzing wordt op de regel geschreven, gematcht op species + featurenaam. Twee keer drukken verandert niets, en wat de campagne zelf had neergezet blijft staan
- [ ] **Een Option laat ook armor en weapons kiezen** (DM) — zet bij een feature een Option-rij op *Weapon*: de lijst biedt Simple/Martial Weapons vooraan en daarna de negenendertig wapennamen, zodat "one weapon of your choice" (Astral Knowledge) en "the scimitar" allebei kunnen. *Armor* geeft de vier categorieën — geen enkele regel geeft proficiency met één borstplaat, dus daar staan geen losse harnassen in. Er is bij deze twee géén keuzelijst *wat levert het op*: een wapen dat je aanwijst ís de proficiency
- [ ] **En die keuze landt op het blad** (SP) — maak een personage van een species met zo'n Option (of een eigen feature met een tool-keuze): wat je koos staat bij *Weapons*, *Armor* of *Tools* op je blad. Dat deed alleen een skill en een taal; een gekozen tool bleef nergens staan terwijl het vakje er al was. Geeft je class dezelfde proficiency al, dan staat hij er één keer
- [ ] **Een wapentraining als prerequisite klopt nu** (SP) — speel een Fighter en open *Fighting Initiate*: er staat geen rood kruis meer bij *Proficiency with Martial weapons*. De controle keek alleen in je harnaslijst, dus een Fighter met "Simple, Martial" kreeg daar `false` — bij precies de class die eraan voldoet. Idem Purple Dragon Commandant en Strike of the Giants. Een Wizard krijgt het kruis nog wél
- [ ] **En het veld biedt beide helften aan** (DM) — zet bij een feat een prerequisite op *Training*: de lijst geeft Light/Medium/Heavy/Shields en daarna de wapencategorieën. Zonder die lijst stond dezelfde eis in drie schrijfwijzen in de data ("Martial weapons", "Martial Weapons", "Martial Weapon"); alle drie werken nu, want de vergelijking gaat op het kernwoord. Let op dat een *Heavy Crossbow* in je wapenlijst géén heavy-armortraining oplevert
- [ ] **De extra's bij een Option lopen niet door de rest heen** (DM) — zet bij een feature een Option op *Spell or Cantrip* en klik het toverstafje aan: de acht voorwaardevinkjes staan binnen het kader, en *Alles van die soort*, het label, de knoppenbalk (+ Benefit · + Option · + Spell) en het kopje AFBEELDING staan er netjes ónder. Ze tekenden er dwars doorheen: hetzelfde blok hangt onder een benefitrij (die in rij-richting loopt) én onder een Option-rij (een kolom), en een flex-basis van 100% betekent in die tweede de volle *hoogte*
- [ ] **Een nieuwe DM krijgt de feats zoals ze hier staan** (DM) — maak een verse campagne aan en open het Heldenboek → *Feats & Epic Boons*: 209 feats en 32 boons, met hun prerequisites, benefits en keuzes erin — niet 67 kale namen. Open er een met een eis (Athlete): *Vereisten* toont level 4 en Strength of Dexterity 13+, *Abilities* zijn climb- en swimspeed. De beschrijving komt alleen waar de SRD hem heeft; dit bestand gaat ongefilterd de deur uit, dus er hoort geen boektekst in. Bijwerken: `node scripts/feats-seed.js [<progressie.json>] --schrijf`
- [ ] **En de categorie stuurt wat je op een ASI-level mag kiezen** (SP) — maak een personage van level 4+: bij de ASI-keuze staan de General feats, niet óók de Origin feats en Fighting Styles. Die soort werd afgeleid uit een kop boven de tekst, en geen enkele feat in deze campagne heeft zo'n kop — dus heette alles "general"
- [ ] **De benefitsoorten staan op volgorde van gebruik** (DM) — open de keuzelijst bij een benefit: *Spell*, *Damage / Roll* en *Uses* staan bovenaan (samen tweederde van alle benefits), *Iets anders* onderaan en *Expertise* direct achter *Proficiency*. Het is een vaste volgorde, geen teller die meeloopt — een lijst die onder je handen van plek verandert kun je niet uit je hoofd leren
- [ ] **Op een ASI staan alleen General feats** (SP) — speel een personage met een openstaande Ability Score Improvement en open de featkiezer: 145 namen, geen Origin-feats (die krijg je bij je background), geen Fighting Styles (die komen van een class-feature) en geen Dragonmarks of Dark Gifts (die horen bij het maken van je personage). Ze stónden er alle vier tussen: de Origin-feats mét een kruis, de Dark Gifts en elf van de dertien Fighting Styles zónder enige opmerking
- [ ] **En een eigen feat van de DM blijft wél staan** (DM) — maak een feat aan zonder categorie in te vullen: hij staat gewoon in de ASI-lijst. Alleen een categorie die érgens anders hoort valt weg; stil verdwijnen is erger dan te veel tonen
- [ ] **Een verkeerd moment zegt "nooit", niet "nog niet"** (SP) — open in het Heldenboek een Origin-feat als speler: bij *Vereisten* staat "alleen bij het maken van je personage, via je background". Dat is geen eis aan jouw personage maar aan de plek waar je staat, dus hij verandert niet als je levelt
- [ ] **Een Option zegt wanneer je opnieuw kiest** (DM) — zet bij een Option de keuzelijst op *Opnieuw kiezen: Long Rest* (Khoravar · Skill Versatility, Druid · Wild Shape) of *Bij een nieuw level* (elke Spellcasting-feature). Op de tijdlijn van de speler staat die zin achter de keuze; leeg blijft eenmalig. 53 features zeggen dit letterlijk in hun tekst
- [ ] **En een rustkeuze staat in het rustoverzicht** (SP) — bij *Long Rest* of *Short or Long Rest* verschijnt die keuze tijdens de rust, en wat je gekozen had is leeg: je kiest opnieuw. Bij *Bij een nieuw level* niet — dat is geen moment waarop je wakker wordt. De machinerie hiervoor was af maar onbereikbaar: er was geen veld om hem aan te zetten, en nul keuzes in de campagne droegen hem
- [ ] **Een proficiency die weer vervalt** (DM) — Githyanki · Astral Knowledge, Astral Elf · Astral Trance en Kalashtar · Severed from Dreams geven een proficiency "until the end of your next long rest". Dat is geen aparte soort benefit: zet de Option op *Opnieuw kiezen: Long Rest* en hij verdwijnt vanzelf bij de volgende rust
- [ ] **Speed is wat erbij komt** (DM) — de hint bij de benefit *Speed* zegt "erbij, bv. +10 ft", en het kaartje schrijft "+10 ft Speed". Let op bij het invullen van een species dat zijn snelheid *wordt* 35 (Wood Elf): dat is +5, niet 35
- [ ] **Een worp doet vier dingen** (DM) — zet bij een benefit *Damage / Roll* de stand op *Temporary HP* of *Verlaagt schade*: het veld voor een schadesoort verdwijnt (die bestaat daar niet), en de pil op het kaartje krijgt een blauw schildje in plaats van een dobbelsteen of een hartje. Genezing houdt zijn groene hartje. Een feature die vóór deze ronde `heelt: true` droeg staat nog gewoon op *Genezing*
- [ ] **En de tekst zegt het ook** (DM) — druk op *Worpen uit de tekst* bij een feature die Temporary HP geeft (Shifter · Shifting, Orc · Adrenaline Rush): de worp komt binnen als *Temporary HP*, niet als genezing. Tijdelijke HP stapelen niet en vullen niet aan tot je maximum, dus "genezing" op dat kaartje was onjuist
- [ ] **Welke Options komen terug?** (DM) — `node scripts/keuzes-nalopen.js [<progressie.json>] --schrijf` zet in `docs/keuzes-die-terugkomen.md` welke features in hun eigen tekst zeggen dat je opnieuw kiest, met de zin erbij en wat er nu staat. Hij vult **niets** in: welke van de twee Options een zin bedoelt, hoort een mens te beslissen
- [ ] **Advantage zegt voor wie** (DM) — zet bij een advantage-benefit het doelveld op *Jij en je party* (Kobold · Draconic Cry, Rage of the Wilds) of op *Tegen jou*: het kaartje leest "advantage op attack rolls voor jou en je party". Twaalf van de 153 advantage-zinnen gaan over anderen en vier juist tégen je; dat stond woordelijk in het bijzonderhedenveld, en daar is het geen bijzonderheid maar het verschil tussen een voordeel en een nadeel
- [ ] **De benefit Lichaam** (DM) — zet bij Elf · Trance de benefit *Lichaam* op *Slaapt niet* en nog een op *Lange rust in … uur* met 4. Alleen die twee standen (en *Houdt adem in … minuten*) krijgen een cijfervakje; "slaapt niet 4" hoort niet te kunnen. Het landt bij je kenmerken en niet in een vakje op je blad — er is geen vakje voor
- [ ] **Een Option → Feat kiest een soort** (DM) — vink bij een feat-keuze *Origin* aan (Human) en de lijst biedt alleen Origin feats aan; niets aangevinkt is *General*, wat je op een ASI mag nemen. Zonder dat kreeg je alle 241 namen, inclusief Fighting Styles en Dark Gifts die op dat moment helemaal niet mogen
- [ ] **Een benefitrij die af is, staat dicht** (DM) — open een feature met meerdere benefits (Autognome · Mechanical Nature): je ziet drie regels tekst — "resistance tegen Poison", "advantage op saving throws against being paralyzed or poisoned", "immunity voor Disease" — en niet zestien keuzelijsten. Klikken opent díé rij; de andere blijven dicht. Het is dezelfde zin die op het kaartje en op het spelersblad staat, dus wat je hier leest is meteen de controle
- [ ] **Een verse rij staat open** (DM) — druk op *+ Benefit*: de nieuwe rij staat open (je gaat hem invullen), de rest blijft dicht. Een rij die nog niets zegt ("een worp", een leeg zintuig) klapt ook niet dicht — dan zou je hem niet meer terugvinden
- [ ] **En de stand hoort bij dit ene kaartje** (DM) — klap een rij open, sluit de editor en open een ander kaartje: daar staat alles weer dicht
- [ ] **Welke benefits kun je nog aanvullen?** (DM) — `node scripts/benefits-aanvullen.js [<progressie.json>] --schrijf` zet in `docs/benefits-aanvullen.md` waar Temporary HP, schade verlagen en een advantage-doel aan raken, **alleen in species, feats en Epic Boons**. Let op: veertien van de zestien Temporary HP-regels noemen geen dobbelsteen ("equal to your Proficiency Bonus") — laat het worpveld dan leeg en zet alleen de optelling
- [ ] **Een opengeklapte benefitrij kan weer dicht** (DM) — klap een rij open en druk op het knopje met de pijltjes naar binnen: hij vat zichzelf weer samen in een zin. Dat dichtgaan ís de bevestiging — in die zin staat precies wat er bewaard is. De eerste versie kon alleen openen, en een rij die altijd open bleef las als "hij is niet opgeslagen"
- [ ] **Het moment van een Option blijft staan** (DM) — zet een Option op *Opnieuw kiezen: Long Rest*, verander daarna iets anders in dezelfde rij (het aantal bijvoorbeeld): het moment staat er nog. `_editorLees()` bouwt een keuze volledig uit het formulier op, dus wat die lezer niet opzoekt bestaat na de eerstvolgende hertekening niet meer. Idem de aangevinkte soorten feat
- [ ] **Ook een vorm kan terugkomen** (DM) — zet een Option op *Een vorm, met eigen vervolgkeuzes* (Duskling · Inner Magic: Ardor, Mobility, Vigor) en kies *Opnieuw kiezen: Long Rest*. Voeg daarna een vorm toe: het moment staat er nog. Het veld stond eerst alleen in de tak die de ándere soorten tekent, en de lezer die het formulier terugleest keerde bij een vorm al eerder terug — twee plekken, allebei precies de soort die hem nodig had
- [ ] **Een kaal getal is ook een worp** (DM) — vul bij een benefit *Damage / Roll* een getal in zonder dobbelsteen ("5 temporary hit points"): dat wordt bewaard. En tik er iets in dat de app niet kan lezen ("half je level"): de worp valt weg maar **de rij blijft staan**, zodat je ziet wat er mist. Eerder verdween bij één typefout de hele benefit — stand, optelling en schadesoort — zonder een woord
- [ ] **De vervolgkeuze van een vorm kan er weer af** (DM) — zet een Option op *Een vorm*, voeg een vorm toe en druk op *+ Option*: naast die rij staat een kruisje waarmee hij er weer af kan, en dan komt de knop *+ Option* terug. Je kon hem aanmaken en nooit meer kwijt: de vormrijen worden met `sub` getekend, en dáár staat de weghaalknop niet
- [ ] **Een lange zin duwt de rij niet uit het paneel** (DM) — open een benefit met een lange voorwaarde (Order's Resilience: "advantage op Strength saving throws — If you are within 5 feet of an ally…"): de dichte rij blijft binnen het venster, de zin wordt afgekapt met puntjes en staat voluit in de tooltip. Een rij in een grid staat standaard op `min-width: auto` en weigert dus te krimpen; met een zin op `nowrap` liep de hele rij — tekst, achtergrond én prullenbak — buiten beeld
- [ ] **Vier kleuren op de worppil** (SP) — rood is schade, groen genezing, blauw Temporary HP, geel schade verlagen. Twee standen die dezelfde kleur krijgen zijn op een kaartje niet uit elkaar te houden
- [ ] **Bij een nieuw level mag je opnieuw kiezen** (SP) — zet bij een Option *Opnieuw kiezen: Bij een nieuw level* (elke Spellcasting-feature zegt het letterlijk: "whenever you gain a Bard level, you can replace one of the spells") en maak de keuze. Ga een level omhoog: in het level-upscherm staat *"Je mag opnieuw kiezen bij … — nu: Arcana"* met een knop **Wisselen**. Hij wordt **niet leeggemaakt** — anders dan bij een rust: "je mag er één vervangen" is iets anders dan "je bent hem kwijt". En hij staat er maar één keer: de lijst met openstaande keuzes toont alleen wat nog echt openstaat
- [ ] **Het bewerkvenster van een naslagkaartje opent** (DM) — Heldenboek → *Conditions* → potlood op een conditie: het venster vult zich met de soort, de beschrijving en de afbeelding. Het bleef twee weken leeg: een opruiming haalde `_statblokElders()` weg en liet één aanroep staan, en een onbekende naam is pas bij het uitvoeren een fout — `node --check` ziet hem niet. Let op bij het zoeken: die fout kwam uit een `async` functie en stond dus niet in `window.onerror` maar in een afgewezen belofte
- [ ] **Een kaartje roept een wezen op** (DM) — zet bij een feature of feat de benefit *Roept op* met de naam van een wezen uit het bestiarium (Reanimator · Reanimated Companion). Op het spelerstabblad staat hij onder *Opgeroepen* bij **+ Roep op**, met zijn statblok uit het bestiarium; wegsturen gaat met het kruisje ernaast. Werkt los van `bronnen/metgezellen.json` — op het kaartje zelf staat wie hij oproept
- [ ] **De pil leest de stand van de worp** (DM) — Reckless Abandon (Battlerager) geeft Temporary HP: zijn pil is blauw met een schildje, niet rood met een dobbelsteen. Het kaartje in het Heldenboek las nog het oude vinkje *heelt* en kende dus maar twee van de vier standen
- [ ] **Twee losse worpen zijn geen reeks** (DM) — Battlerager Armor doet 1d4 Piercing met je Strength modifier én 3 Piercing als je iemand grijpt: dat zijn twee pillen naast elkaar, niet één met "groeit naar 3". Een trap is hetzelfde ding op een hoger level; verschilt de voorwaarde of de stand, dan is het een andere worp
- [ ] **Dezelfde keuze die meegroeit** (DM) — geef de Option van *Strange Modifications* en die van *Macabre Modifications* hetzelfde **label**: de speler ziet op level 9 één keuze met vijf vormen waaruit hij er twee kiest, niet twee keuzes. Wat hij op level 5 koos blijft staan — het slot houdt de sleutel van de eerste. Zelfde koppeling als bij een Uses-teller, waar de naam dat doet
- [ ] **Overnemen van een ander kaartje** (DM) — druk in de editor op *Overnemen*, kies een kaartje uit de zoeklijst (776 stuks, met de class of het species erachter want Bonus Proficiency bestaat vier keer) en bevestig: zijn benefits, options en spells komen erbij. Níét zijn naam, tekst, beeld of level. Het is een **kopie** — wat je daarna wijzigt raakt het origineel niet; moeten twee kaartjes juist hetzelfde blíjven zeggen, geef ze dan dezelfde naam (een Uses-teller) of hetzelfde label (een Option)
- [ ] **De oproepknop staat op de feature** (SP) — een feature met de benefit *Roept op* krijgt op je tijdlijn een groene knop met het wezen erop; klikken opent hetzelfde venster als *+ Roep op* in het summonsblok, met dat wezen al gekozen. Wegsturen gaat met het kruisje in dat blok. Hij bouwt de sleutel van het aanbod **niet** zelf na maar zoekt hem op — twee plekken die dezelfde sleutelvorm kennen lopen uiteen
- [ ] **De monster-editor lijnt rechts uit en kan verwijderen** (DM) — open een wezen in het bestiarium: onderaan staan *Verwijderen · Annuleren · Opslaan* rechts, zoals elke andere editor in de app. Bij een nieuw wezen staat er geen prullenbak (er valt nog niets weg te gooien). De gedaantelijst *Gedaantes bij het oproepen* is eruit: dat was een tweede plek waar stond wát er opgeroepen kan worden, en dat staat nu op het kaartje zelf
- [ ] **Overnemen gebeurt ín het formulier** (DM) — druk op *Overnemen*: er klapt een rij open onder de knoppen, niet een tweede venster. Kies een kaartje en bevestig: de rijen komen erbij en **het bewerkvenster blijft open**. De eerste versie opende een modal over de editor heen — die deelt hetzelfde venster, dus het hele formulier klapte dicht zonder dat er iets veranderd was
- [ ] **Body vraagt alleen een getal waar er een hoort** (DM) — zet een benefit op *Body*: bij *Slaapt niet* staat er geen cijfervakje, bij *Long Rest in … uur* en *Houdt adem in … minuten* wel. De kale `bedrag`-tak in het formulier vangt elk veld met die naam af, dus deze uitzondering hoort erbóven te staan — zelfde val als bij `ab`
- [ ] **Ademen onder water hoort bij Body** (DM) — elf features zeggen het (Triton · Amphibious, Sea Elf · Child of the Sea, Simic Hybrid, Storm Soul, Gift of the Sea). Met een getal erbij voor Vedalken, die het een uur volhoudt
- [ ] **Het oproepvenster laat zien wat je neerzet** (SP) — roep een Spirit op (Summon Aberration, Summon Beast): boven de invulvakjes staat zijn statblok — "AC 11 + the spell's level", "HP 40+10 for each spell level above 4", zijn snelheid en zijn zintuigen — plus het slot waarmee je castte. HP en AC staan er **altijd**, voorgevuld waar de app ze weet; bij een formule juist leeg, want die reken jij uit. Ze stonden er eerst alleen bij een wezen dat de app níét kende, en dat was precies verkeerd om
- [ ] **Lege statblokken aanvullen** (DM) — `node scripts/statblok-aanvullen.js <campagne-map> --schrijf` vult wat leeg staat uit de SRD en raakt niets aan wat al ingevuld is. Hij vergelijkt namen zonder spellingruis: *Grey Ooze* in de campagne vond zo *Gray Ooze* in de bron. Wat niet in de SRD staat blijft leeg en wordt gemeld — dat zijn de metgezellen, en hun AC en HP zijn formules en geen getallen

- Verse campagne, Heldenboek → een feature met een **Body**-benefit: kies *Slaapt niet* (de eerste stand) zonder iets anders aan te raken en sla op; de benefit staat er na het herladen nog, met de zin "slaapt niet" op de dichtgeklapte rij.
- Verse campagne, speler met Summon Beast in zijn boek → *Oproepen*: het venster toont **AC 11 + the spell's level** en de HP-regel boven de invulvakjes, ook al staat er geen enkel wezen in het bestiarium.
- `node scripts/oproepbaren-naar-bestiarium.js <campagne> --schrijf` in een verse campagne: 49 van de 52 oproepbare wezens komen binnen mét cijfers (30 uit de SRD, 19 uit `oproep-wezens.json`); alleen Dragon Companion en de twee Demon-regels blijven een kaart om zelf te vullen.

- Heldenboek → een feature bewerken: onder *Wat het geeft* staan vijftien aanklikbare tekens. Tik er twee aan, sla op, open opnieuw — ze staan er nog, en op het kaartje staan dezelfde twee tekens (zonder naam; de naam staat in de tooltip).
- Een feature met een gekozen Action-soort (bv. Cunning Action) toont op zijn kaartje **één** pil per soort in de kleur van de kost — geen aparte "Action"-pil ernaast. Een feature zonder gekozen soort houdt wél de kale kostpil.
- `node scripts/feature-tags.js <campagne>` zonder `--schrijf`: meldt hoeveel features tags krijgen en laat het bestand ongemoeid. Met `--schrijf` draait hij idempotent — een tweede ronde laat alles wat al tags heeft met rust.

- Progressie → open een feature die je nog nooit aanraakte: onderaan staat **Bijhouden**. Klap het open: uses, een herinnering, een eigen keuzelijst, het vinkje *Ingesteld* en een aantekening. Hetzelfde formulier als in Beheer.
- Zet bij een feature een keuzelijst (Bear/Eagle/Wolf), zet *Kies er* op 2 en kies er één: op Personage staat dat je nog mag kiezen. Kies de tweede en dat verdwijnt.
- Vink bij een feature met een eigen keuzelijst *Ingesteld* aan met *Recharge: Long Rest*, en laat de party rusten: het vinkje staat uit en de keuze staat weer open. Met *Niet vanzelf* blijft het vinkje staan.
- DM → Heldenboek → dezelfde feature: tabblad **Spelers** toont wie hem bijhoudt, met zijn stand, zijn keuze en zijn aantekening. Een speler ziet dat tabblad niet.

- Heldenboek → Conditions: de filterchips heten **Condition · Situational · Class Effect** (geen Nederlands ertussen).
- *Nieuwe condition* (niet "conditie"): de icoonkiezer staat dicht met jouw teken erop; openklappen toont de rij, en kiezen klapt hem dicht met het nieuwe teken. Een gekozen teken is duidelijk donkerder dan de rest.
- In de editor van een feature heet de tekenrij **Icoon** en de kiezer bovenaan **Soort** — nergens twee keer hetzelfde kopje, en geen vraag als kopje.
- **Een opengeklapt kaartje op een telefoon**: veeg naar links en rechts om tussen de bladen te gaan (portret → schets → beschrijving). De pijltjestoetsen doen dat bewust níét — die bladeren door de kaartjes zelf. Een veeg die begint in iets dat zelf schuift of in een invoerveld telt niet mee.
- Zodra je van het portret af bladert verdwijnen de **tekens, de levelpenningen, de actiepil en de worp**: die liggen over de plaat en hingen anders dwars door de tekst. Op het portret staan ze er wel.
- De **afspeelknop van een schets** staat onder de tekening, gecentreerd, met ruimte eronder — niet meer rechtsboven over de lucht van het tafereel.
- **Maak je venster smaller en klik op *Tekens***: het paneel klapt naar **links** open (het lijnt rechts uit met de knop) en blijft binnen beeld; de pagina mag niet horizontaal gaan schuiven. Nagemeten op 1100, 820 en 640 px.
- **Zelf een optie toevoegen**: *Iets toevoegen aan de naslag* → **Verwijzing naar elders**. Vul naam, class, "hoort bij" en eventueel een level en een tekst in; het kaartje staat meteen in de rij onder de class, en de kop telt één hoger. Weghalen gaat met het potlood op het kaartje, *Verwijderen*; dat vraagt eerst en neemt zijn plaat en aantekening mee. Hij staat in `meta.klassekeuzes` — dus in jouw campagne, niet in de code.
- **Opties van een subclass** (DM/SP): Heldenboek → Fighter → vink *Arcane Archer* aan. Onder de features ligt *Arcane Shot Options · Arcane Archer* met acht kaartjes in de kleur van de subclass, mét tekst; vink hem uit en ze zijn weg. Zo ook *Maneuvers* (Battle Master, 20), *Runes* (Rune Knight, 6), *Mutagens* (Order of the Mutant, 20, alleen namen) en *Metamagic* (Sorcerer, 10).
- Op het kaartje van zo'n subclass staat een knop met de naam van de lijst; hij opent alle opties, en een klik op een optie opent haar tekst. Vink twee subclasses aan: elke lijst blijft bij elkaar, op level én per sectie.
- **Een eigen optie bij een subclass** (DM): vink een subclass aan, druk op de plus en kies *Verwijzing naar elders*: class en subclass staan al ingevuld. Hernoem daarna de subclass: de optie ligt er nog. Verberg hem voor spelers: een speler ziet de optie niet, ook niet met zoeken.
- **Het bewerkvenster van een naslagkaartje heeft de gewone opmaakbalk** (vet, cursief, Ctrl+B, het oogje) én dezelfde tekenrij en kostvinkjes als een class feature. Typ iets, tik een teken aan: je tekst blijft staan. Geldt ook voor een condition — hetzelfde venster.
- **De Blood Curses staan als kaartjes onder de class features**, met de kop *Blood Curses* erboven en *Class features* boven de rij erboven. Ze staan altijd onderaan, ook die met prerequisite 15 of 18 — ze horen niet in de ladder van "wat krijg je wanneer". Hang er een plaat aan via het potlood: dat gaat naar `meta.naslagkaarten` en blijft staan, ook als de meegeleverde lijst later verandert.
- **Blood Hunter heeft nu een *Class table* én *Blood Curses*.** Open de class: naast elkaar staan twee knoppen. De tabel toont Hemocraft Die, Blood Curses Known en Blood Maledict per level (op 11: 1d8 · 3 · 2). *Blood Curses* toont de twaalf namen; de vier met een prerequisite dragen hun level, de rest een boekje. Klikken opent de naslagzoekopdracht — hun tekst staat in het boek en mag niet in de app.
- **De tekens zijn ook een filter.** Binnen een class staat de uitklapper **Tekens** onder *Sorteer* in de subclass-kolom, links uitgelijnd met die rij; achter *Feats & Epic Boons* en tijdens zoeken staat hij in de filterbalk naast de leveltrechter — nooit op allebei. Klik ernaast of druk Escape en hij gaat dicht. Verder: vink er één of meer aan en het raster houdt over wat minstens één van die tekens draagt. Meerdere betekent dus **of** — vink Fly, Swim, Climb en Jump aan en je leest "alles over beweging" (61 features; met *en* zouden het er nul zijn). Staat er iets aan, dan draagt de knop de tekens zelf en zegt hij "2 tekens".
- De opties tonen alleen wat er in dít gezichtsveld ligt, mét aantal, en ze **krimpen niet door je eigen keuze** — anders kun je het filter niet meer uitzetten. Achter *Feats & Epic Boons* zijn het er 29 over 241 feats (96% van de feats draagt een teken); achter *Backgrounds* verschijnt de kiezer niet, want daar draagt 1 van de 609 er een.
- Een deurwissel wist het filter; een actief filter verdwijnt nooit uit beeld, ook niet als er minder dan twee tekens over zijn.
- **Aangevinkte subclasses blijven staan.** Vink bij Barbarian twee paden aan, klik door naar een feature en kom terug: ze staan er nog. Ga naar Bard en terug: die heeft zijn eigen selectie. Het staat per class in `localStorage` (`vdSub:<class>`), dus het is van jouw browser en niet van de campagne; alles uitvinken haalt de sleutel weer weg.
- De tekenrij onder *Icoon* staat **op alfabet**: Ability Score · Advantage · Armor Class · Attunement · Body · Class Resource · Climb … · Teleport · Temporary Hit Points. Zoek *Cover* op: hij staat tussen Condition en Critical Hit, en niet ergens halverwege op frequentie. Dezelfde volgorde geldt voor de pillen op het kaartje — open *Twilight Shroud* (Cover naast Advantage) en kijk of ze er bij elke feature met dezelfde tekens hetzelfde uitzien.

- Nieuwe campagne → Heldenboek: de classes tonen hun **subclasses met features én beschrijvingen** (135 subclasses, ~700 features), niet alleen namen. Species en feats idem.
- Nieuwe campagne → Instellingen: *Heldenboek-beelden meeleveren* zegt hoeveel er te halen is; na één klik staan de platen op de kaartjes. De knop voor **teksten** verschijnt níét meer — die zitten al in de seed.

- Nieuwe campagne → Bestiarium: de **52 oproepbare wezens** staan er meteen in (49 met cijfers), zonder dat je een script of knop hoeft te draaien. Na *Heldenboek-beelden meeleveren* dragen ze ook hun plaat.

- Personage maken → stap **Uiterlijk** (optioneel): voornaamwoorden, leeftijd, lengte, gewicht, ogen, haar, huid, geloof. Vul er twee in, maak het personage af, en ze staan op zijn kaartje én op het printbare blad in de strook onder de klasseregel.
- Een veld dat je leeg liet staat **niet** op het blad — daar komen geen lege vakjes om met pen in te vullen.
- Kaartje van een personage → het veld *Aantekeningen voor de DM* stelt "Traits, Ideals, Bonds, Flaws" voor, zonder ze als losse velden af te dwingen.

- Instellingen → *Uitnodigen*: maak een link voor een nieuwe campagne, open hem in een privévenster. Je ziet **Welkom** met een wachtwoordveld (geen zwarte pagina), je kiest een wachtwoord en bent daarna DM van die campagne. De token staat niet meer in de adresbalk.

- Instellingen → Campagnes: elke campagne behalve de beheercampagne heeft een **prullenbak**. Klikken toont wat erin zit (kaartjes, spelers, party's, bestanden) en vraagt de naam over te typen; de knop blijft grijs tot hij klopt. Na weghalen staat de campagne niet meer in de lijst en is de map verplaatst naar `data/verwijderd/`.
- Probeer dezelfde DELETE met een verkeerde naam of als DM van een andere campagne: allebei geweigerd.

- Feature-editor → *Icoon*: je ziet alleen de tekens die **aanstaan**, plus een gestippelde knop **+ Teken** die de volle rij van tweeëndertig openklapt (*Minder* klapt hem dicht). Bij het volgende kaartje staat hij weer dicht.
- **En *Anders* raakt je vinkjes niet meer.** Vink *Action* aan en klik dan op *Anders*: je Action verdwijnt — dat hoort, want *Anders* betekent "deze feature kost geen action". Maar je hoeft er niet meer op te klikken om bij de tekens te komen, en dát was de bug: één vinkje met twee betekenissen die elkaar uitsloten. Zo werd het gemeld. Het veld **Roept op** staat er alleen als je het teken **Summon** aantikt. Vul je er een wezen in, dan gaat dat teken vanzelf aan; haal je Summon weg terwijl er een naam staat, dan blijft het veld zichtbaar (anders verberg je ingevulde data).
- Op een kaartje zijn de tekens even dekkend als de actiepil ernaast — niet lichter.

- Een feature met een schadeworp draagt het teken **Damage**, een genezing **Healing**, Temporary HP en Damage Reduction hun eigen teken — niet meer één vaag *Roll*. Het rode worp-pilletje staat niet meer op het Heldenboek-kaartje; op de tijdlijn (jouw blad) staat hij wél, mét je level erin.
- De feature-editor heeft geen vinkje *Elk level* meer: dat zet een speler zelf als herinnering op zijn eigen kaart.

- `node scripts/feature-tags.js <campagne> --uittekst` leest tekens uit de beschrijving van features die er nog geen hebben. Hij laat alles met een eigen teken met rust, en meldt per teken hoeveel hij erbij zette. Nalopen loont: het is een lezing van proza, geen gegeven.

- Heldenboek → een feature met drie of meer tekens: op het **dichte** kaartje staat er één tegelijk, dat elke twee seconden wisselt; de tegel springt niet. Klap hem open en ze staan er alle drie naast elkaar. De actiepil eronder blijft staan — die staat verticaal.
- Met *minder beweging* aan in je systeeminstellingen staan ze stil naast elkaar.

- Zeventien tekens komen alleen uit de tekst en hebben geen benefitsoort: **Grapple and Push · Give Disadvantage · Size · Class Resource · Initiative · Heroic Inspiration · Fly · Swim · Climb · Jump · Sleep · Reroll · Opportunity Attack · Teleport · Concentration · Cover · Critical Hit · Armor Class**. Zoek in het Heldenboek op *Feral Instinct* (Initiative naast Advantage), *Resourceful* (Heroic Inspiration) en *Power of the Wilds* (Fly).
- De laatste zeven herken je aan hun teken: *Indomitable* draagt de pijlen van **Reroll**, *Hold the Line* de gekruiste zwaarden van **Opportunity Attack**, *Moonlight Step* de punten van **Teleport**, *Starry Form* het brein van **Concentration**, *Nature's Sanctuary* het hek van **Cover**, *Improved Critical* het vizier van **Critical Hit** en *Unarmored Defense* het schild van **Armor Class**.
- **Body draagt geen bed meer maar een lichaam** (`person-standing`): het bed was van vóór de splitsing met *Sleep*, en beloofde daarna slaap. Zoek *Trance* op — die heeft nu alleen de maan van Sleep, niet allebei. *Everlasting* en *Grave Touched* houden Body wél naast Sleep: die gaan echt over voeding en lucht.
- **Damage draagt geen dobbelsteen meer** maar een `bomb`: de steen was logisch toen dat teken nog *Roll* heette, maar zegt sinds de splitsing alleen nog "er wordt gegooid". Let erop dat Healing (hart) en Damage naast elkaar nog uit elkaar te houden zijn — op elf kaartjes staan ze samen.
- **Grapple and Push** staat op *Battlerager Armor*, *Thunderbolt Strike* en *Open Hand Technique*, met de grijpende hand die ook de conditie *Grappled* draagt. **Resistance** heet nu **Resistance and Immunity** — die soort viel er altijd al onder.
- **Give Disadvantage** staat op *Warding Flare*, *Ancestral Protectors* en *Unwavering Mark* — features waarmee jij een ánder nadeel oplegt. Hij draagt `chevrons-down`, het spiegelbeeld van de `chevrons-up` van Advantage, en staat bewust **niet** op *Shell Defense* of *Pull of the Grave* (daar heb je zelf nadeel: een prijs) en al helemaal niet op *Sneak Attack*, *Rakish Audacity* of *Aspect of the Beast* — die zeggen juist dat je géén nadeel hebt.
- **Size** staat op *Giant's Might*, *Powerful Build*, *Charger* en *Grappler* — features die jouw maat veranderen of vergelijken. Hij staat bewust **niet** op de 25 features die alleen een doelwit beperken ("a Large or smaller creature"): dat is een voorwaarde, geen eigenschap, en een teken dat op een kwart van alles staat zegt niets. En al helemaal niet op *Moderately Armored* of *Defense* — daar staat **Medium armor**, en dat is armour training.
- En let op wat er bewust **niet** staat: *Rage* draagt géén Concentration-teken op grond van "you can't cast spells" — hij noemt het woord omdat hij Concentration juist verbreekt. Zelfde soort valse vangst bij *Storm Aura* (noemt total cover als uitzondering) en *Circle Forms* (draagt "Armor Class" als kopregel van een statblok). Een zeef die het kale woord pakt, haalt die drie binnen; nagemeten scheelde het aanscherpen 29→24, 34→18, 57→41, 33→19, 24→7 en 15→14.
- `--uittekst` **vult aan**: een feature die al een teken draagt krijgt het nieuwe erbij, en er gaat er nooit een af.

- Op een dicht kaartje wisselt ook de rij **binnen één actiegroep**: *Arcane Undertaker* heeft een Ability Check met History én Medicine, en die twee pillen wisselen elkaar af. De kolom met actiegroepen eronder blijft staan.
- [ ] **Kaartje groter en kleiner** (ALL) — tik in Personages op een kaartje: het groeit door in één beweging, met dezelfde plaat, en de naam en gegevens lossen onderweg in elkaar over. De buren schuiven precies met hem mee. Sluit je het, dan krimpt het net zo terug. Ligt het onderaan het scherm, dan schuift de pagina tegelijk mee en niet erna. Tik snel een ander kaartje aan terwijl het nog beweegt: niets verspringt.
- [ ] **Kaartje naar venster** (ALL) — tik op het vergrootknopje: de tegel zelf groeit uit tot het venster, en bij sluiten wordt het venster weer die tegel. Ook in Spreuken, Bestiarium, Heldenboek en Boedel. Met *minder beweging* aan staat alles er meteen.
- [ ] **Schetsen leven** (ALL) — open een feature met een schets en doe even niets: het poppetje ademt en knippert, en in de lucht beweegt iets dat bij de plek hoort (blaadjes, vonken, sterren). Bij een klap schudt de plaat even, en wie rent sleept zijn jas achter zich aan. Na afloop leeft het blaadje nog twaalf seconden door
- [ ] **Uitleg in een tekstbubbel** (ALL) — onder de tekening plopt een bubbel open met een staartje naar de held. Eindigt de zin op een vraagteken, dan is het een wolkje; op een uitroepteken een ster. De tekst past er altijd in, ook in het spreukenboek en de medaillekast
- [ ] **Teksten uit de Excel** (DM) — `python3 scripts/schets-teksten.py maak`, vul bij één regel *Jouw tekst* in, `lees <bestand>` toont precies die ene wissel, en met `--schrijf` staat hij in de bubbel
- [ ] **Venster omlaag trekken** (ALL, telefoon) — sleep een open kaartje aan de bovenkant omlaag: het volgt je vinger en het waas wordt lichter. Kort en traag veert terug, ver of met een zwiep sluit het, terug in zijn tegel. Heb je iets getypt, of sta je in de editor, dan gebeurt er niets
- [ ] **Snelle veeg** (ALL, telefoon) — een kort, snel tikje opzij bladert al naar het volgende kaartje. Duw je het blad halverwege terug, dan blijf je waar je was
- [ ] **Halverwege omkeren** (ALL) — tik een kaartje open en meteen weer dicht: het keert om vanaf waar het was, zonder te verspringen. Ook van kaartje naar venster
- [ ] **Vijanden met een gezicht** (ALL) — open een paar features met een gevecht erin: op een kerkhof staat een skelet of zombie, in een kamp een orc of goblin, in een steeg een boef. Dezelfde feature heeft altijd dezelfde vijand; vrienden blijven gewone mensen in het groen. *Channel Divinity* van de Cleric verjaagt skeletten, *Hold Person* houdt een mens vast. Valt er een om, dan ligt zijn staart plat op de grond
- [ ] **Vijand in de medaillekast** (ALL) — open een Weapon Mastery: ook daar staat een herkenbare tegenstander, die bij Topple met kop en al omvalt
- [ ] **Missie verhangen** (DM) — sleep een missie naar een andere kolom: hij zwaait uit aan zijn punaise en de rest schuift op. De speler die meekijkt ziet hetzelfde
- [ ] **Zoomen op de wereldkaart** (ALL) — dubbelklik, + en −, en *passend*: de kaart loopt naar de nieuwe stand, de spelden blijven even groot. Met het wiel gaat het direct
- [ ] **Relatiemap** (DM) — open het prikbord: eerst de kaartjes, dan lopen de draden ertussen. *Alles passend* reist ernaartoe; pak je het bord vast, dan stopt hij meteen
- [ ] **Trillen** (ALL, Android) — een Natural 20 of 1, een lakzegel dat breekt, een level-up, en het moment dat jij aan zet bent. Op een iPhone gebeurt er niets, dat kan Safari niet
- [ ] **Geluidspaneel** (ALL) — tik op het luidsprekertje in de kopbalk (op het tafelscherm staat het rechtsboven): drie schuiven en *Zet uit*. Elke schuif laat bij het loslaten horen waar hij over gaat. Na herladen staat alles nog zo, en een ander toestel heeft zijn eigen stand
- [ ] **Dobbelstenen klinken** (ALL) — gooi 1d20 en daarna 8d6: je hoort elke steen neerkomen op het moment dat hij de tafel raakt, harder als hij harder valt. Bij *3d6 Fire* laait er vuur op, een Natural 20 en een 1 hebben hun eigen klank
- [ ] **Kleine klanken** (SP) — HP eraf en erbij, geld uitgeven, een spell slot afvinken, een bladzijde omslaan, een ster zetten, een kaartje openen: elk één klank. Wisselen van tabblad, zoeken en scrollen blijven stil
- [ ] **Eén luidspreker** (DM/TAB) — met een tafelscherm aan klinken schade, beurt, ronde en condities alleen daar en zwijgt de laptop. Sluit het tafelscherm: bij de volgende klap hoor je het op de laptop. Bij een level-up met een eigen bestand klinkt er ook maar één toestel
- [ ] **Sfeer zonder bestand** (ALL) — loop de herberg, de tempel, de waarzegger, de magizoöloog, de detective, het gokhuis, de geldschieter en de markt binnen: overal klinkt iets anders, en het sterft weg als je weggaat. Bij een Long Rest buiten hoor je krekels en een vuur
- [ ] **Van de app, eigen of stil** (DM) — Geluiden → Standaardgeluiden: ▶ laat de klank van de app horen, het doorgestreepte luidsprekertje maakt hem stil (ook aan tafel), en met het luidsprekertje daarna komt hij terug. Een eigen bestand gaat altijd voor
- [ ] **Muziek erbij** (ALL, iPhone) — zet Spotify aan op je telefoon en open de app: de muziek speelt door als de app klinkt
- [ ] **Diensten als plekken** (ALL) — loop alle diensten langs op telefoon en laptop: je ziet de plaat, de persoon praat in een tekstwolk, en wat je doet ligt op een voorwerp (krijtbord, dossier, kasboek, wedbriefje, affiche, vaandel, kraam). Op een laptop staat de persoon links en blijft hij staan als je doorleest
- [ ] **De bon** (SP) — koop iets in een winkel, vraag een zegening, een onderzoek of een voorspelling: eerst een bon met prijs en wat je overhoudt. *Toch niet*, ernaast tikken of Escape kost niets. Met te weinig geld is er geen betaalknop, wel wat je tekortkomt en de weg naar de geldschieter
- [ ] **Herberg** (SP) — tik een naam aan: het antwoord komt in de tekstwolk en er gaat een bolletje af. Ook bij een kaartje met meer roddels krijg je telkens de volgende. Bestel iets: meteen *Proost!* met wat het met je deed
- [ ] **Detective en magizoöloog** (SP) — kies iemand op zijn gezicht of zoek op naam. Na een onderzoek blijft de Veldnotitie staan
- [ ] **Waarzegger** (SP) — de kaarten draaien om; wat ze zag ligt open, de rest blijft dicht
- [ ] **Wedden en lenen** (SP) — vul een inzet in: eronder staat wat je bij winst krijgt. Bij de geldschieter rekent het kasboek mee terwijl je typt. *Een deel aflossen* vraagt een bedrag en laat je op hetzelfde scherm staan
- [ ] **Winkel** (SP/DM) — de speler ziet waren met een knop, met eronder wat de winkel van je wil kopen; de DM houdt zijn tabel, en de prijzen zijn daar nu ook op de markt leesbaar
- [ ] **Verborgen missies** (SP) — open de netwerktab bij het missiebord: een verborgen missie en de notities van de DM komen er niet meer in voor
- [ ] **De waard praat, de knoppen blijven liggen** (SP, telefoon) — vraag een paar roddels en bestel iets: de tekstwolk houdt dezelfde maat en de tabjes eronder verschuiven niet. Bij een lange roddel staat *Lees verder*; die klapt open over de knoppen heen
- [ ] **Bladeren bij de detective** (SP) — er staan drie rijen gezichten met eronder *1 van 3*. De pijlen en een veeg gaan een blad verder. Typ je een naam, dan blijven alleen de treffers over. Bij de magizoöloog staan er vijf wezens per blad
- [ ] **Een dier adopteren** (SP/TAB) — na de bon gaat het hok open, loopt zijn spoor langs en valt zijn naambordje. Tik op het dier om het te aaien. Het tafelscherm speelt hetzelfde af, de rest van de party krijgt een bericht. Daarna staat jullie metgezel bij Adoptie, met zijn baasje
- [ ] **Renown** (SP) — op een vaandel staat *Nog 6 renown tot Broeder*, bij de hoogste rang *Hoogste rang bereikt*
- [ ] **Vanavond** (DM) — de meesterkamer opent op de akte van deze party, met de volgende ernaast, de party met HP-ringen, wat er wacht en welke gevechten en vondsten aan de akte hangen. Een vondst die al onthuld is staat er niet meer
- [ ] **Rusten vanaf Vanavond** (DM) — Long Rest of Short Rest doet nog niets; pas als je kiest waar, gaat de rust in
- [ ] **Snel gooien** (DM) — tik op een tafel: de uitslag staat op het briefje. Nog een tik geeft een nieuwe
- [ ] **Instellingen bewaren zichzelf** (DM) — wijzig een veld bij Herberg of Instellingen en klik ernaast: er staat *Bewaard*. Wissel meteen van tabblad en kom terug: je wijziging staat er. Vink alle manieren voor HP uit: *Niet bewaard*, met de reden
- [ ] **Een wachtwoord bewaart niet vanzelf** (DM) — typ een nieuw DM-wachtwoord en ga weg: er is niets gewijzigd. Pas *Wachtwoord wijzigen* doet het
- [ ] **Kladje van een brief** (DM) — typ een halve brief in Post, wissel van tabblad en herlaad: hij staat er nog, met *Kladje bewaard*. Na versturen of weggooien is hij leeg
- [ ] **Herladen** (DM) — herlaad in de meesterkamer: je komt terug op hetzelfde tabblad
- [ ] **Meesterkamer op de telefoon** (DM) — onderin staan Vanavond, Vragen, Aktes, Gevecht en Meer; Meer schuift de rest omhoog. Speel een akte: de balk staat boven de regie-balk en de navigatie bovenin blijft in beeld. Encounters tonen hun hele naam, Toegang is een kaartje per dienst
- [ ] **Een monster zoeken** (DM) — Gevecht, Monsters: typ een deel van een naam, *undead* of *cr 1/4*; de tegels vallen weg terwijl je typt en het veld houdt je cursor. Kies een akte erbij en alleen die monsters blijven over. Bewerk er een halverwege de lijst en sluit: je staat weer op dezelfde plek, met je zoekterm
- [ ] **Een monster dat je nog niet hebt** (DM) — zoek *owlbear* zonder dat je er een hebt: hij staat onder *Nog niet van jou, wel in de SRD 5.2*. Een tik opent het formulier al ingevuld; pas na Opslaan is hij van jou
- [ ] **Encounters op stapels** (DM) — bovenaan de encounters van de akte die deze party speelt, dan *Wat nog komt*, *Al gespeeld* en *Bij geen akte*. Zoeken op een monster geeft het gevecht waar het in zit
- [ ] **Aktes op volgorde** (DM) — de akte van nu staat groot bovenaan; wissel van party en er staat een andere. *Spelen* bij een andere akte zet díe bovenaan. Een verborgen akte draagt een rood slotje, ook als hij dicht is
- [ ] **De zoekbalk bovenin vindt de meesterkamer** (DM) — zoek een akte, een encounter, een vondst en een tafel; elk opent op zijn eigen plek. Log in als speler: de knop *Meesterkamer* en die treffers zijn er niet (SP)

## De schrijftafel van een akte (30 dec 2026)

- [ ] **Ongedaan maken** (DM): typ iets, voeg een scènebreuk in, maak een woord vet, versleep een sectie. Ctrl+Z draait het stap voor stap terug
- [ ] **Vet wordt bewaard** (DM): selecteer een woord, druk op **B**, typ niets meer en sluit. Bij opnieuw openen is het nog vet. Eerder was het weg
- [ ] **Sneltoetsen op een Mac** (DM): Alt+S zet een sectie neer in plaats van een ß. Alt+E gevolgd door een e blijft gewoon een é
- [ ] **Wifi weg** (DM): zet de wifi uit en typ door: er staat *geen verbinding*. Zet hem weer aan en typ niets: binnen een halve minuut staat er *bewaard*
- [ ] **Meteen herladen** (DM): typ een zin en herlaad direct. Open de akte: je zin staat er, met de melding dat je kladje is teruggezet
- [ ] **Twee schermen, andere regel** (DM): open dezelfde akte op laptop en iPad, schrijf op allebei ergens anders. Allebei de zinnen blijven staan
- [ ] **Twee schermen, dezelfde regel** (DM): je krijgt beide stukken te zien en kiest. Neem je die van het andere scherm, dan geeft Ctrl+Z jouw tekst terug
- [ ] **Telefoon** (DM): de tekst vult het scherm, de invoegbalk staat boven het toetsenbord, secties schuiven van links in, en sluiten kan altijd. *Lezen* toont het perkament
- [ ] **Cursor en tekst gelijk op een iPad** (DM): tik in het midden van een lange alinea en typ: de letters komen waar de cursor staat. Alleen in Chromium nagekeken
- [ ] **Kleur in de tekst** (DM): koppen, `[[namen]]`, blokken en een DC hebben elk hun kleur. Een naam zonder kaartje of een gevecht dat niet bestaat is rood onderstreept
- [ ] **Schuine streep** (DM): typ `/gev` en een half woord uit de naam van een gevecht, dan Enter. `/check DC 14 Stealth` en `/kaartje` met een nieuwe naam werken ook. Bij *en/of* gebeurt er niets
- [ ] **Rode draad** (DM): elke sectie toont wat erin zit; klik op een tekentje en je staat erbij. Hernoem een gevecht in de tekst naar iets wat niet bestaat: er komt een rood puntje en het getal onder de secties loopt op
- [ ] **Zoeken in een akte** (DM): Ctrl+F, een woord, en Enter gaat naar de volgende plek
- [ ] **Instellingen naast de tekst** (DM): open *Instellingen* bij een akte in de Meesterkamer. Het schrijfscherm gaat open met het blad ernaast; verander titel en dag en sluit zonder ergens op te slaan. Allebei staan ze er
- [ ] **Banner** (DM): kies een andere plaat en sleep het bolletje. Bovenaan zie je meteen hoe de strook eruitziet, en in het logboek staat hij net zo
- [ ] **Uit je tekst** (DM): noem een document met `[[naam]]` en open *Instellingen*: het staat er met een streepjesrand. Tik erop en het is gekoppeld. Een monster uit een gevecht van deze akte staat er vanzelf
- [ ] **Bereikbaar** (DM en speler): zet *Alles dicht*, vink de markt aan en speel de akte. De speler kan alleen nog naar de markt. De Geldschieter staat nu ook in de lijst
- [ ] **Titel van de lopende akte** (DM): hernoem de akte die je nu speelt. *Klaar om te spelen?* toont de nieuwe titel
- [ ] **De lade bij twee schermen** (DM): pas in de lade een blok aan terwijl je op een ander scherm net iets bewaarde: je krijgt een melding en de lade haalt de nieuwe tekst op

## Logboek en missiebord, opnieuw (30 dec 2026)
- [ ] **Logboek lezen** (ALL): open het Logboek: je staat meteen in de laatste akte en leest de verslagen achter elkaar, zonder venster. Kies links een andere akte; op een telefoon zit die lijst achter de knop met de naam van de akte
- [ ] **Bladeren** (ALL): onderaan een akte brengt *Hiervoor* je naar de vorige, en je begint daar bovenaan
- [ ] **Zoeken** (ALL): typ een naam: de treffers komen uit alle aktes, met een stukje tekst eromheen. Tik er een aan en je staat bij dat verslag
- [ ] **Mijn aantekening** (speler): schrijf iets onder een verslag en wacht tot er *bewaard* staat. Herlaad: het staat er nog (dat ging eerder mis). De DM krijgt één melding, niet bij elke zin
- [ ] **Melding tijdens het typen** (DM en speler): laat de DM een verslag zichtbaar maken terwijl jij je aantekening typt: je houdt je cursor
- [ ] **Platen** (DM en speler): het oogje op een plaat verbergt hem voor de spelers; bij de DM blijft hij flets staan. Tik op een plaat en je bladert door de platen van dat verslag
- [ ] **Missiebord** (DM): op een laptop passen alle zes de kolommen, en geen briefje ligt over een ander heen. Op het briefje staan de gever, de factie en de beloning
- [ ] **Aanvragen** (speler en DM): vraag een factie-missie aan via het briefje; de DM ziet hem in *Aangevraagd* met jouw naam en hoe lang geleden. *Gunnen* zet hem bij allebei in uitvoering. Loopt er al een van die factie, dan krijg je te horen waarom het niet kan
- [ ] **Een missie weggooien** (DM): open het briefje, *Verwijderen*: hij vraagt het eerst
- [ ] **Prikbord op een telefoon** (ALL): je ziet meteen alle kaartjes, en de knoppen staan op één regel
- [ ] **Dungeon op een telefoon** (DM): de kaart staat boven en de kamers eronder, en de sluitknop is te zien

## Spellcasting instellen (30 dec 2026)
- [ ] **Eigen class die cast** (DM en speler): maak in de Naslag een nieuwe class, klap *Spellcasting* open en kies Half-Caster. Zet een speler op die class: hij krijgt het spreukentabblad, slots, een DC en zijn eigen spell list
- [ ] **Subclass met magie** (DM en speler): open een Fighter-subclass, *Bewerken*, tabblad *Spellcasting*, en kies Third-Caster. Alleen wie die subclass heeft krijgt slots, een andere Fighter niet
- [ ] **Eldritch Knight, Arcane Trickster, Arcane Archer** (speler): die werken zonder dat je iets instelt. De Arcane Archer heeft één cantrip en geen slots
- [ ] **De tabel** (DM): zet op level 3 een ander aantal cantrips: de levels eronder met hetzelfde getal lopen mee en lichten kort op, en je cursor blijft waar hij is
- [ ] **Terug naar het boek** (DM): verander iets bij de Wizard, bewaar, open opnieuw en druk op *Terug naar het boek*: alles staat weer zoals het was
- [ ] **Short Rest** (DM en speler): een Warlock krijgt zijn slots terug, een Wizard niet. Bij een Wizard/Warlock komen alleen de slots van Pact Magic terug
- [ ] **Zelf een DC invullen** (speler): het uitgerekende getal staat in het lege veld. Vul een ander getal in: dat geldt, ook in het spreukenboek en bij *Jouw beurt*. Maak het leeg en de app rekent weer
- [ ] **Level omhoog en Long Rest** (speler): een Eldritch Knight van 6 naar 7 hoort dat hij een slot van level 2 krijgt; na een Long Rest leest een Wizard wat hij mag wisselen
- [ ] **Personage maken** (speler): een nieuw personage kiest uit de goede spell list, met het goede aantal

## Prikbord, kaarten en dungeons (30 dec 2026)
- [ ] **Met je vingers** (ALL, telefoon of tablet): open de kaart, een dungeon en het prikbord. Overal schuif je met één vinger, zoom je met twee en zoomt dubbeltikken in. De knop met de schuine pijltjes brengt alles weer in beeld
- [ ] **Namen bij de spelden** (ALL): je ziet de namen die passen; zoom in en er komen er bij. Geen naam ligt over een andere heen
- [ ] **Plekken** (ALL): open *Plekken*, typ een stuk van een naam en tik hem aan: de kaart gaat erheen en de speld licht op. Bij de speler heet een vage plek *Nog onbekend*
- [ ] **Een plek voorstellen** (speler en DM): kies onderaan de lijst een plek en tik op de kaart. Bij de DM staat hij bovenaan de lijst; met het vinkje staat hij er voor iedereen
- [ ] **Van kaart wisselen** (ALL): klik op de naam van de kaart en kies een andere, zonder terug te gaan naar het overzicht
- [ ] **Escape** (ALL, laptop): open vanaf de kaart een kaartje en druk op Escape: het kaartje sluit, de kaart blijft
- [ ] **Een kamer onthullen** (DM en speler): laat een speler de dungeon openhebben en onthul een kamer. Hij gaat bij de speler meteen open, met zijn naam, en die houdt zijn plek op de kaart
- [ ] **Verdiepingen en doorgangen** (speler): bij een gebouw met een kelder staan de knopjes bovenin zodra de party die kaart mag zien; de pijl in een onthulde kamer brengt je erheen
- [ ] **De mist zit in de plaat** (speler): open bij een geüploade plattegrond de afbeelding zelf (rechtsklik, in nieuw tabblad): dichte kamers zijn zwart. Na *uitgespeeld* zie je alles
- [ ] **Kamers tekenen** (DM): een polygoon sluit als je weer op het eerste punt klikt. Op een tablet tik je een kamer aan en sleep je hem daarna
- [ ] **De galerij** (ALL): onder een kaart staat het aantal plekken, onder een dungeon hoeveel kamers gezien zijn. Een getekende dungeon toont een klein plattegrondje, bij de speler alleen wat open is
- [ ] **Aantekening op het prikbord** (ALL): typ iets bij een kaartje en tik meteen op een ander. De tekst staat bij het goede kaartje
- [ ] **Samen slepen** (twee schermen): versleep allebei een ander kaartje. Beide blijven hangen waar je ze losliet, en je ziet dat van de ander verschuiven
- [ ] **Een draad** (ALL): *Draad*, tik twee kaartjes aan en typ wat ze verbindt. Tik op de draad om de kleur te veranderen
- [ ] **Bewijs ophangen** (speler): via *Kaartje* prik je ook een voorwerp of document. Wat de party niet kent staat niet in de lijst
- [ ] **Een kaartje weer verborgen** (DM en speler): zet een kaartje dat op het bord hangt op verborgen. De speler leest *Nog onbekend*, de DM de naam

## Spells uit de nieuwere boeken (30 dec 2026)
- [ ] **Drie knoppen bij elkaar** (speler): in je spreukenboek staan *Paraat*, *Concentration* en *Materiaal* in één rij onder de naam. Tik op elk: hij wisselt, en er verschuift niets behalve bij *Materiaal*, dat er een teller bij krijgt
- [ ] **Ze staan erin** (ALL): zoek in de spreukenbibliotheek op *arcana*: 26 spells, van *Aura of Evasion* tot *Zone of Amicability*. Zoek op *faerun*: 18, en *Homunculus Servant* staat er ook
- [ ] **In het kort** (ALL): open *Detonate*. Er staat een samenvatting, met de naam van het boek en een knop om de hele tekst elders te lezen
- [ ] **In het spreukenboek** (speler): vraag *Grave Ground* aan en laat de DM hem goedkeuren. In je boek staan Casting Time, Range en Duration, met de samenvatting eronder
- [ ] **Je eigen tekst** (DM): schrijf bij zo'n spell een beschrijving. Die komt in de plaats van de samenvatting; maak je hem leeg, dan is de samenvatting terug
- [ ] **Wat je oproept** (ALL): *Battle Familiar*, *Summon Dinosaur* en *Summon Plant* verwijzen naar hun wezen achter de deur Familiars, met drie vormen

## Archief (30 dec 2026)
- [ ] **De tabbladen** (ALL): boven elk tabblad staan alle tabbladen met hun aantal. Typ een naam: de aantallen worden treffers, en tik je een ander tabblad aan dan gaat je zoekwoord mee
- [ ] **Op gebied, soort of rarity** (ALL): kies naast *Op* een andere volgorde. Er komen koppen boven de groepen, een knop ernaast brengt je er meteen heen, en je keuze staat er de volgende keer nog. De strook blijft staan als je scrolt
- [ ] **Bladeren in een venster** (ALL): open een kaartje groot en blader met de pijltjes: je krijgt het volgende van het scherm, ook als alles op soort ligt
- [ ] **Nieuw** (DM en speler): maak een kaartje zichtbaar en onthul een geheim op een ander. Bij de speler staan ze op *Overzicht* onder *Nieuw voor jou*, met een rood lint op het kaartje. Open je het, dan is het lint weg; een nieuw geheim opent meteen op dat blad. De eerste keer dat een speler kijkt is niets nieuw
- [ ] **Alles gezien** (speler): de knop haalt de strook en alle linten in één keer weg
- [ ] **Nog in te vullen** (DM): lege kaartjes die je vanuit een akte maakte staan op *Overzicht*; tik erop en je vult ze in
- [ ] **Het grote venster** (ALL): bij een staand portret staat de tekst ernaast, bij een liggende plaat eronder. Wie erbij hoort staat er met zijn gezicht. Een filmpje speelt op de plaat zelf
- [ ] **Je knoppen** (DM): zichtbaarheid, houding, toestand, bewerken en je aantekeningen staan samen in de smalle kolom
- [ ] **Een document** (ALL): op het kaartje lees je de eerste regels in het juiste handschrift; een gecodeerde brief laat alleen tekens zien. De DM kan een document nu ook op *Vaag* zetten
- [ ] **Een ster op een open kaartje** (speler): klap een kaartje open en geef het een ster. Het blijft open op dezelfde plek; pas als je het dichtdoet gaat het naar de stapel. Haal je de ster eraf, dan blijft het ook staan tot het dichtgaat
- [ ] **Geen telling van wat verborgen is** (DM en speler): als DM staat er op een archieftabblad een tellertje in de bovenbalk (20/22); als speler staat het er niet, ook niet als er net iets onthuld wordt. Hetzelfde geldt voor *Ontdekt* in het logboek
- [ ] **Een vaag kaartje** (speler): tikken geeft een korte melding in plaats van niets
- [ ] **Bestiarium** (DM): ligt op naam, en op creature type, challenge of wat de party weet. Een *Large Beast* ligt bij de Beasts
- [ ] **Zegeningen & Gunsten** (ALL): in de tabbalk van het archief staat na Voorwerpen een tabblad *Zegeningen & Gunsten* met zijn eigen aantal (98 in Grisburgh). Klikken opent de voorwerpen met het filter al op Blessing en Boon, en het tabblad licht op zolang je daar staat — niet Voorwerpen. Zet je het filter zelf om, dan springt de balk terug naar Voorwerpen
- [ ] **Een enter is een witregel** (ALL): zet in de beschrijving van een feature of een kaartje twee regels onder elkaar met één enter ertussen. In het voorbeeld, op de tegel en in het venster staat er ruimte tussen — niet twee regels tegen elkaar aan. In een kop, een tabelcel of een naam blijft een afbreking gewoon een afbreking
- [ ] **Het beschrijvingsblad schuift** (ALL): open in het Heldenboek een class-feature met een lange tekst (Spellcasting van de Artificer) en blader naar *Beschrijving*. De tekst loopt niet dood in een vervaging maar heeft een schuifbalk in perkament; op de schets staat er geen
- [ ] **Een naam met een apostrof** (ALL): open *Tinker's Magic* in het Heldenboek. De knoppen onder het kaartje — schets, beschrijving, de pijltjes, vergroten — doen allemaal wat ze beloven. Gold voor elke naam met een apostrof
- [ ] **Een [[naam]] krijgt geen lexicon** (ALL): in de tekst van Spellcasting staat `[[Acid Splash]]` als knop naar het spreukenboek. Onder "Acid" staat géén stippellijn meer; "Long Rest" ernaast krijgt hem nog wel
- [ ] **Een kopje midden in een alinea** (ALL): open *Magic Item Tinker*. De vetgedrukte kopjes (*Charge Magic Item.*, *Drain Magic Item.*) hebben geen stippellijn meer onder "Charge" of "Drain"; de gewone tekst eronder krijgt zijn uitleg nog wel
- [ ] **Spellcasting laat magie zien** (ALL): speel de schets van Spellcasting af. Er worden geen spell slots meer afgeteld; je heft je hand en het teken van je eigen class staat in de lucht — een noot bij de Bard, een zon bij de Cleric, een hoed bij de Wizard
- [ ] **De knop naar het klassespel** (ALL): open in het Heldenboek een class. Naast *Class table* staat een knop naar zijn eigen spel — De rotswand bij de Barbarian (plus De medaillekast), De klokkentoren bij de Cleric, Het Pact en De kleine lettertjes bij de Warlock, De werkbank bij de Artificer. De Wizard heeft er geen en krijgt dus ook geen knop
- [ ] **Kijkstand** (DM): druk op zo'n knop terwijl je die class niet speelt. Het spel gaat gewoon open, met een personage van level 20 en niets verbruikt. Doe er iets in (sla de wand stuk, luid de klok): er komt een melding *Dit is een kijkstand — hier wordt niets bewaard*, en op je eigen blad verandert niets
- [ ] **De Artificer heeft zijn spullen** (ALL): zoek in het archief op *Crowbar*, *Tinderbox* of *Bag of Holding*. Ze staan er als voorwerpkaartje met prijs en beschrijving; *Cap of Water Breathing* en *Wand of the War Mage* staan er met alleen naam en zeldzaamheid (hun tekst staat in de DMG). De `[[ ]]` in Replicate Magic Item gaan er nu heen
- [ ] **De kop boven een class** (ALL): open in het Heldenboek een class. De zoekbalk en *Alle classes · ‹ Ranger ›* staan op één regel, en de subclasses staan op één rij eronder die opzij schuift — met een pijl aan weerskanten die verdwijnt zodra er niets meer te schuiven valt. Maak het venster smaller: de rij blijft één regel
- [ ] **De knoppen onder een klassekaart** (ALL): bij de Warlock staan er acht (Class table, Spell list, Het Pact, de vier invocation-lijsten). Ze liggen naast elkaar in een strook die zich vult, en de vier lijsten noemen hun gedeelde aanhef *Eldritch Invocations:* maar één keer — de volle naam staat in de tooltip
- [ ] **De werkbank in kijkstand** (DM): open bij Artificer *De werkbank*. Druk op Beheer, leer een plan (de **+**): het telt mee bij *gekozen*, ook al ben je geen Artificer. Sluit het beheer en druk op *Bouwen* — de minigame begint, met erboven de regel dat er niets bewaard wordt
- [ ] **De lijst met plans** (ALL): in dat beheer heet het *Plans* en *Zoek plans…*. De rijen staan recht naast elkaar, ook als een naam over twee regels loopt, en er loopt een lijn met schaduw tussen de tellers en de lijst
- [ ] **Wat een feature oproept** (ALL): open *Reanimated Companion* (Artificer › Reanimator). De `[[Reanimated Companion]]` in de tekst opent het **statblok van het wezen** en niet het kaartje waar je al op staat. Er is ook een eigen blad met dat statblok, naast Portret, Schets en Beschrijving
- [ ] **Meer dan één wezen** (ALL): een feature die uit meerdere wezens laat kiezen krijgt géén statblok-blad — daar doen de links in de tekst het werk
- [ ] **Gereedschap** (ALL): in de tekst van *Tinker's Magic* is *Tinker's Tools* een knop naar zijn voorwerpkaartje. Kent de party dat kaartje niet, dan blijft het gewone tekst (als DM is het wel een knop, met een stippellijn)
- [ ] **magic weapon is geen spell** (ALL): open *Battle Ready* (Artificer › Battle Smith). "a magic weapon" in de zin is gewone tekst; *Hunter's Mark* bij de Ranger is nog wél een knop naar het spreukenboek
- [ ] **Een opsomming met streepjes** (ALL): open *Rage* bij de Barbarian en lees de Duration. De drie manieren om je Rage te verlengen staan als opsomming met een bolletje en inspringing, niet als losse regels
- [ ] **De voorbeeldweergave klopt met de tegel** (DM): bewerk een feature en klik op het oogje. Tussen de alinea's staat een witregel en de opsomming heeft bolletjes — precies zoals op het kaartje zelf

## Een wezen kiezen bij een feature (30 dec 2026)
- [ ] **Meer wezens op een feature** (DM): bewerk een feature, tik *Summon* aan en zet bij *Roept op* drie wezens uit het bestiarium. Ze staan er als labels met een kruisje, en na opslaan en heropenen nog steeds
- [ ] **Kiezen** (SP): op die feature staat bij *Vaardigheden* een knop *Kies uit 3*. In het venster kies je het wezen; AC, HP en Speed wisselen mee, en het gekozen wezen verschijnt onder *Opgeroepen* en in een lopend gevecht
- [ ] **Eén wezen** (SP): staat er maar één, dan draagt de knop zijn naam en valt er niets te kiezen
- [ ] **Meegeleverde features** (SP): een Beast Master ziet op *Primal Companion* ook zo'n knop (*Kies uit 3*), en een Druid op *Wild Companion*. Op een feature die je nog niet hebt staat hij niet

## Gevecht en de kist, opnieuw (30 dec 2026)
- [ ] **De rij** (DM): bovenaan staat iedereen op volgorde van Initiative, goud is nu aan de beurt. Tik iemand aan, in de rij of op het veld: het paneel ernaast wisselt en er verspringt niets
- [ ] **Schade** (DM): typ een getal en druk op Enter of *Schade*. Doet een speler intussen iets, dan blijft staan wat je aan het typen was
- [ ] **Volgende beurt** (DM): onderaan staat wie nu is en wie daarna. Zet een monster op 0: het wordt grijs en slaat zijn beurt over. Een speler op 0 houdt zijn beurt, met Death Saving Throws in het paneel
- [ ] **Gelijke Initiative** (DM): start een gevecht waarin een speler en een monster evenveel hebben. De speler gaat voor, en niemand wordt overgeslagen
- [ ] **Beslist** (DM): *Gewonnen* geeft *Buit verdelen* en *Gevecht sluiten*; *Toch verder vechten* brengt je terug
- [ ] **Op een telefoon** (DM): het veld staat boven het paneel, *Volgende beurt* blijft onderin staan en geen knop valt van het scherm
- [ ] **Op tafel** (TAB): bovenaan groot wie aan zet is, onderaan de hele volgorde. Er staan geen getallen bij vijanden
- [ ] **De kist** (TAB): kies *Laat de kist zien*. Op tafel staat een dichte kist; tik erop: een sleutel schuift in het sleutelgat en draait om, het deksel zwaait open en de kaarten komen er één voor één uit. Het licht heeft de kleur van het zeldzaamste voorwerp, en zonder geld liggen er geen munten in. Zonder eigen afbeelding tekent de app een zwaard, een fles of een mantel bij de naam
- [ ] **Op je telefoon** (SP): de kist komt vanzelf in beeld, of als melding als je net iets typt. Gaat hij op tafel open, dan ook bij jou. Tik *Dit wil ik*: je portret verschijnt op tafel en bij de DM
- [ ] **Twee willen hetzelfde** (SP/TAB/DM): bij *Verdelen* rollen de getallen door en wint het hoogste. Gooien ze gelijk, dan staat er *Gelijk! Het lot kiest* met de naam
- [ ] **Niemand wil het** (DM): het blijft liggen; tik bij *Toch geven aan* op een portret en het ligt in die Boedel
- [ ] **Weggetikt** (SP): sluit de kist en ga naar *Boedel*: bovenaan staat *Er is buit*, en *Naar de kist* opent hem weer. Zolang hij dicht is staat er niet wat erin zit
- [ ] **Veel voorwerpen** (TAB): met zeven voorwerpen past alles op tafel zonder scrollen
- [ ] **Een mimic** (TAB): aan de dichte kist zie je niets. Tik erop: eerst een kier met tanden, dan ogen en een tong, en hij hapt. Ook daarna blijft hij af en toe happen. Laat je daarna een gewone kist zien, dan komt die ervoor in de plaats
- [ ] **Afbreken en herladen** (DM/TAB): *Afbreken* haalt de kist overal weg. Herlaad het tafelscherm terwijl de kist open is: hij staat er weer, meteen open
- [ ] **Een volle kist op een telefoon** (TAB/SP): vijf of meer voorwerpen staan in twee brede kolommen, met elke naam binnen zijn kaart.
- [ ] **De tong van de mimic** (TAB): hij komt achter uit de keel, door een gat in het gebit, en hangt over de rand. Hapt de kist dicht, dan is hij weg. Er drupt groen gif van de punt, en op de grond groeit een plasje.
- [ ] **Conditions op het veld** (DM/TAB): geef iemand één, twee en zes conditions. Ze staan als donkere penningen op de onderrand van het portret, de naam blijft in beeld, en wat er niet bij past telt de laatste penning (+2). Met de muis erop lees je wat het is.
- [ ] **Samen aan de beurt** (DM/TAB): bij twee of meer tegelijk staat er *zijn aan de beurt*, bij één *is aan de beurt*.
- [ ] **Roll Initiative** (TAB): de streep laat het woord *tegen* vrij, en op een iPhone of iPad staat er geen gekleurd streepje achter *Roll*.
- [ ] **Een lange rij** (TAB): zet acht of meer deelnemers in een gevecht. Onder het veld staan alle namen voluit; past het niet, dan loopt de rij door op een tweede regel. In een geopende kist ligt de tekst onderin vóór de kist.

## Stijlen per campagne (30 dec 2026)
- [ ] **Kiezen** (DM): in de campagne *Test*, *Instellingen → Campagne → Stijl*, tik *Noir*. De app ververst en is donker met rood; een regel die je net typte bij *Ondertitel* is bewaard. Hetzelfde met *Sci-fi*, en terug naar *Perkament*
- [ ] **Iedereen mee** (SP/TAB): het tafelscherm ververst vanzelf mee, een speler krijgt een melding en ziet de stijl na verversen
- [ ] **Leesbaar** (DM/SP): loop in Noir en Sci-fi langs archief, je eigen blad, spreukenboek, een dienst, missiebord, kaart en gevecht. Nergens donkere letters op donker, en geen gouden of bruine vlakken
- [ ] **Papier blijft papier** (SP): een brief, een document met tekst en een briefje op het missiebord zijn licht
- [ ] **Platen** (SP): in Noir zijn portretten en platen zwart-wit. Tik een plaat groot: dan zie je hem in kleur
- [ ] **Afdrukken** (DM): *Sheets* en het campagneboek zijn wit met donkere letters, in de letter van de stijl
- [ ] **Nieuwe campagne** (DM): de opstartwizard vraagt na de naam *Hoe ziet je wereld eruit?*; de keuze gaat in als je de wizard sluit
- [ ] **Grisburgh** (DM/SP): ziet er precies zo uit als gisteren
- [ ] **Kolomkoppen op het missiebord** (DM): maak het venster smaller. *Aangevraagd* en *In uitvoering* schuiven nergens onder het aantal of de plus
