# Voorstel: Three-Dragon Ante in de herberg

Status: idee, nog niets gebouwd (29 dec 2026).

## Het spel in het kort
Een potje bestaat uit een paar ronden om de pot. In elke ronde:

1. **Inzet.** Iedereen legt een kaart dicht neer. De hoogste bepaalt hoeveel elke speler in de pot doet.
2. **Drie draken.** Om de beurt speel je een kaart open, drie keer. Is jouw kaart gelijk aan of lager dan die van de speler voor je, dan gaat zijn kracht af.
3. **De pot.** Wie de sterkste drie heeft wint. Drie van een kleur of drie gelijke geven een bonus.

Dat maakt een lage kaart net zo spannend als een hoge: hoog wint de pot, laag doet iets.

## Hoe het in de app komt
- Een derde tab bij de herberg, *Speeltafel*, als eigen onderdeel dat de DM aan- of uitzet.
- Je hand staat op je telefoon, het tafelscherm toont wat open ligt, de pot en wie er aan de beurt is.
- De server deelt en is scheidsrechter. Andermans hand gaat nooit de deur uit.
- Tegen elkaar of tegen NPC's. Een NPC heeft een speelstijl (voorzichtig, roekeloos, bluffer) en een zin bij wat er gebeurt.
- Een vast aantal ronden, zodat een potje een kwartier duurt en niet de hele avond.
- Inzet via `_deductCurrency`, met een maximum dat de DM instelt, of om niets.

## Wat we niet overnemen
Het bestaande kaartspel is van Wizards of the Coast. De naam staat als gaming set in de SRD, de kaartteksten en tekeningen
niet. De tien drakenkleuren zijn SRD; de krachten schrijven we zelf en de kaarten tekenen we zelf.

## Volgorde
1. Regels als los bestand (`public/js/` of `lib/`) zonder scherm, met toetsen die hele potjes spelen. Een NPC die altijd wint of
   verliest valt daar door de mand.
2. Speeltafel tegen een of meer NPC's.
3. Tegen elkaar, met het tafelscherm.

## Open
- Om echt geld of om fiches?
- Mag het ook buiten de herberg, bijvoorbeeld bij het kampvuur?
