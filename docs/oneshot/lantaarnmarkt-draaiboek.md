# De Lantaarnmarkt — draaiboek

Een one-shot die tegelijk een testronde is. De speeltekst staat in
[`lantaarnmarkt-akte.md`](lantaarnmarkt-akte.md).
Hier staat wat je vooraf klaarzet en welke functie waar langskomt.

**Voor wie:** 4 personages van level 5 (ze eindigen op 6) · **Duur:** 4 tot 5 uur
· **Waar:** de campagne `Test`, niet Grisburgh.

## Het idee

Eén nacht per jaar verschijnt in de mist een markt waar alles te koop is.
Marktmeester Olle Dooven vraagt de party een gestolen kasboek terug te halen
voor de laatste van dertien kaarsen dooft. In werkelijkheid is hij Sybrand Waal,
de schout die vijftig jaar geleden de namen van zijn dorp verkocht in ruil voor
een markt die nooit eindigt. De "dief" probeert die namen te bevrijden.

Drie keuzes in de opzet zijn er voor de app:

- **De markt ís het dienstenmenu.** Elke dienst is een kraam. Niemand hoeft uit
  te leggen waarom er op één avond een tempel, een gokhuis en een detective zijn.
- **Per kaars bezoekt iedereen één kraam, tegelijk, op zijn eigen telefoon.**
  Vier spelers maal drie kaarsen is twaalf bezoeken, dus alle acht kramen komen
  aan bod. Het is meteen de zwaarste test van de realtime updates.
- **Een nacht slapen kost maar twee kaarsen.** Rente, loon van een huurling,
  wisselend winkelassortiment en de Bastion Turn tellen allemaal lange rusten.
  Met twee lange rusten zie je ze alle vier bewegen.

## Verloop

| Tijd | Scène | Kaarsen over | Wat er gebeurt |
|---|---|---|---|
| 0:00 | De uitnodiging | 8 | Terugblik, verzegelde brief, aankomst |
| 0:15 | De poort van mist | 8 | Olle, de entree, de opdracht |
| 0:30 | Acht kaarsen | 8 → 5 | Drie rondes langs de kramen, duel in het strijdperk |
| 1:30 | De Lekke Emmer | 5 → 3 | Huurling, gevangene, prikbord, lange rust |
| 2:00 | Het Pandhuis | 3 | Dungeon, eerste gevecht, buit, mimic |
| 3:00 | Het meisje met het boek | 3 → 1 | Korte rust, diepere verdieping, de keuze, level omhoog |
| 3:30 | De dertiende lantaarn | 1 → 0 | Ontmaskering en eindgevecht |
| 4:15 | Dageraad | — | Buit, bastion, stemronde, afsluiting |

De korte rust kost één kaars, het gesprek met Fenna de andere.

**Loop je uit?** Schrap het duel, daarna de mimic. Niet schrappen: de lange rust
in de herberg en de ontmaskering. Daar hangen de meeste functies aan.

## Wie is wie

| Naam | Soort | Wat je instelt |
|---|---|---|
| Olle Dooven | personage | Pseudoniem van Sybrand Waal. Geheimregel met de vinkjes *verklapt wie dit werkelijk is* en *antagonist* |
| Sybrand Waal | personage, antagonist | Verborgen. Statblok Mage, plus een tweede gedaante (*zonder lantaarn*, lagere AC) |
| Fenna Rietveld | personage | Twee geheimen: ze heeft het boek, en haar oma ontkwam aan Veenwijk |
| Aagje Rietveld | personage | Verborgen tot de dageraad |
| Krelis Vos | personage | Een roddel, een geheim (hij hielp Fenna). Kan gevangen worden |
| Brechtje IJzerhand | personage | Huurling, loon 2 gouden munten per nacht. Statblok Guard |
| Griet Nachtegaal | personage, verkoper | Winkel met wisselend assortiment, koopt ook in |
| Toon Schuddebeurs | personage | Waard van de herberg |
| Vrouwe Mistel · Isidoor Snoek · Doctor Pluim · Berend Pandt | personages | Gezicht van waarzegger, detective, magizoöloog en geldschieter |
| De Lichtdraagster | god | Eén zegen, één eed, één vloek |
| Het Kaarsengilde | organisatie en factie | Olle als leider, vijf leden met rollen, zodat het organogram iets toont |
| De Ongetelden | organisatie en factie | Verborgen. Fenna hoort erbij via een **geheime verbinding** |
| Veenwijk · De Lekke Emmer · Het Halve Oog · Het Pandhuis | locaties | Speld van Veenwijk op de kaart; De Lekke Emmer en het gokhuis in gebied Veenwijk |

## Wat elke kraam weet

Zo wordt een rondje diensten een onderzoek. Drie aanwijzingen zijn genoeg.

| Kraam | Dienst | Aanwijzing |
|---|---|---|
| Griet Nachtegaal | Markt | Verkoopt een oude prent van Veenwijk, met de schout erop. Hij draagt Olles sleutelbos |
| Toon Schuddebeurs | Herberg | Roddel: "Olle eet nooit. Vijftig jaar, en nooit een korst." |
| Vrouwe Mistel | Waarzegger | De harde kern van de voorspelling is de naam *Sybrand* |
| Het Halve Oog | Gokhuis | Er staat een weddenschap open: *haalt de markt de ochtend?* Olle zette zelf in op nee |
| De Lichtdraagster | Tempel | Op de kniebank staan namen gekrast. Eén is weggevijld |
| Doctor Pluim | Magizoöloog | Onderzoek naar de Shadow: "Zo'n beest is een schaduw die iemand kwijt is." |
| Isidoor Snoek | Detective | Rapport over Olle: voor de vloed bestaat er niemand met die naam |
| Berend Pandt | Geldschieter | Het onderpand dat hij doorverkoopt gaat naar de kelder |

## Klaarzetten

**Eén opdracht zet alles klaar**, op beeld, geluid en Spotify na:

```bash
node scripts/oneshot-vullen.js Test                       # zeg wat er zou gebeuren
node scripts/oneshot-vullen.js Test --schrijf             # vullen
node scripts/oneshot-vullen.js Test --opnieuw --schrijf   # terug naar het begin, voor een tweede ronde
node scripts/oneshot-vullen.js Test --weg --schrijf       # alles weer eruit
```

Op de server draai je hem vanuit de werkkopie, met de live data erbij. Scripts
gaan namelijk niet mee in een uitrol:

```bash
cd ~/grisburgh-dev && GRISBURGH_DATA_DIR=/var/www/grisburgh/data \
  node scripts/oneshot-vullen.js Test --schrijf
```

Onderaan staat het wachtwoord voor de spelers. Alles krijgt een eigen party en
een id dat met `lm_` begint; je andere party's en kaartjes blijven zoals ze zijn.
De diensten en modules van de campagne worden tijdelijk vervangen en komen met
`--weg` terug. Verander je in de tussentijd iets aan die diensten, dan vervalt
dat bij het opruimen (het script zegt het, en de kopie staat ernaast). Portretten
die je zelf aan een kaartje hangt blijven bewaard.

**Zelf nog doen**

| Wat | Waar |
|---|---|
| Geluiden *Marktgeroezemoes* en *Klokslag*, precies zo genoemd | Meesterkamer → Geluiden |
| Afspeellijst *Lantaarnmarkt* (vraagt Premium) | Spotify, koppelen bij Instellingen → Muziek |
| Portretten, als je ze wilt | Op de kaartjes |

**Drie dingen om te weten**

- **Bijna alles begint verborgen.** De kramen vullen zich als je in de tekst op
  het oogje achter een naam klikt. Vergeet Griet niet: zonder haar is de Markt leeg.
- **De detective vraagt jou wat hij vindt.** Olle heeft twee geheimen. Kies het
  eerste, over de vloed; het tweede is de ontknoping.
- **De Ongetelden** zet je zelf zichtbaar in de Facties-tab, zodra Fenna haar
  verhaal vertelt.

Er staan drie aktes. De eerste draagt het verslag voor de Terugblik. De laatste,
*De laatste kaars*, hoort leeg te zijn: de waarzegger voorziet altijd de
**volgende** akte, en zonder die weigert ze.

**Het eindgevecht.** Fireball en Cone of Cold van Sybrand zijn op level 5
gevaarlijk. Laat hem pas in ronde 2 een van de twee casten, en gebruik er hooguit
één. Te zwaar voor je tafel? Kies **vóór** het gevecht op zijn kaartje de gedaante
*Zonder lantaarn*: zijn AC zakt naar 12. Zijn HP staat in de encounter vast op 81;
die verlaag je daar.

**Wil je het importeren testen?** Doe dat in een lege campagne met de `.md`: dan
maak je de kaartjes met de plus en stel je de gevechten zelf bij.

**De party.** Vier personages van level 5, die samen de meeste klassekrachten raken:

| Personage | Waarom |
|---|---|
| Hilde Steenbreker, Barbarian | Rage op het tafelscherm |
| Broeder Tijs, Cleric | Genezen, Channel Divinity, voorbereide spreuken |
| Ottilie Inktvis, Wizard | Find Familiar, material components, Arcane Recovery |
| Linde Moerasvoet, Druid | Wild Shape, met keuze van omgeving |

De gedeelde beurs staat aan, met 60 goud: genoeg om te kiezen, te weinig voor
alles. Wil je de personagemaker testen, laat dan één speler vooraf zelf een
personage scheppen en keur het goed.

## Welke functie waar

Vink af wat je gezien hebt. Een bevinding gaat in de tabel van
[`testronde.md`](../testronde.md).

### Voor de sessie
- [ ] Personagemaker, met portret en eigen emotes
- [ ] Akte importeren, plaatshouders maken, *na te kijken* loopt terug naar nul
- [ ] Modules aanzetten; wat uit staat is bij de speler helemaal weg

### De uitnodiging en de poort
- [ ] Tafelscherm in sfeerstand · Terugblik · verzegelde brief
- [ ] Voorleestekst staat alleen op het tafelscherm
- [ ] Kaartje vaag tonen en daarna onthullen · speld op de kaart
- [ ] Geluid in herhaling · Spotify
- [ ] Missie op *Beschikbaar*, speler vraagt hem aan
- [ ] Houding verzetten: de glans over Olles kaartje verandert

### Acht kaarsen
- [ ] Vier spelers tegelijk in vier diensten, zonder te verversen
- [ ] Markt doorzoeken, kopen, iets verkopen met een bod dat de DM bijstelt
- [ ] Roddel, drankje met Temporary HP · zegening, en één speler die een eed zweert
- [ ] Voorspelling · rapport van de detective · gerucht verspreiden
- [ ] Wezen onderzoeken, dier adopteren · wedden, inschrijven, uitbetalen
- [ ] Lening aanvragen en goedkeuren
- [ ] Tabel in de tekst rollen en bewaren als tafel

### De Lekke Emmer
- [ ] Huurling inhuren · Krelis gevangen zetten, tralies over zijn portret
- [ ] Prikbord met draad en notitie · organogram van Het Kaarsengilde
- [ ] Lange rust: eigen voorval per speler, prijs van de overnachting afgeschreven
- [ ] Na de rust: rente gegroeid, loon betaald, winkel ververst, Hit Dice terug

### Het Pandhuis
- [ ] Kamers onthullen, verdieping wisselen, mist blijft per party
- [ ] Gevecht: overgang, opening, rondes, camera, condities, AC pas na onderzoek
- [ ] Klassekrachten: Rage, Channel Divinity, Wild Shape · familiar in de beurtvolgorde
- [ ] Omgevingseffect vijandig (stenen, gif) en gunstig (bron, zegen)
- [ ] Buit: kist, claimen, afrollen · mimic
- [ ] Voorwerp gebruiken, geven aan een ander, tafel op de Wand of Wonder rollen
- [ ] Brief gecodeerd tonen en laten ontcijferen
- [ ] Korte rust met Hit Dice · level omhoog, met nieuwe spreukkeuze

### De dertiende lantaarn
- [ ] Alias valt samen op het tafelscherm, één keer
- [ ] Olle wordt antagonist, alleen voor deze party
- [ ] Andere gedaante van Sybrand kiezen
- [ ] Lair Action op initiative 20 · aftelling loopt per ronde
- [ ] Concentration, death saves, rode rand
- [ ] *How do you want to do this?* · afloop · wat verdwijnt er

### Dageraad
- [ ] Missies voltooid, renown en nieuwe rang
- [ ] Bastion stichten, facility bouwen, order voorstellen, Bastion Turn
- [ ] Metgezel oproepen met de figurine
- [ ] Stemronde: anoniem, winnaar krijgt Heroic Inspiration
- [ ] Brief in het postvak · genadeslag en gevechtsverslag in het Logboek
- [ ] Pauze, character sheets printen, campagneboek exporteren

### Kan alleen als het zo uitkomt
- [ ] Een personage sterft: hij verschijnt bij de gevallenen
- [ ] Een schuld loopt tot het plafond · een eed wordt verbroken en een vloek volgt
- [ ] Multiclassen bij de level-up · een spreuk aanvragen uit de bibliotheek

### Past niet in een verhaal
Test je apart: XP in plaats van milestone, meerdere party's en campagnes naast
elkaar, wachtwoorden, de opstartwizard, de backups, installeren als app, en eigen
classes, feats en spreuken maken in de naslag.
