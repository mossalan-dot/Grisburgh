# Wat een feat of feature oplevert

> *"Lees de ingevulde feats en features maar. Wat geeft het? En hoe is dat te
> verwerken op het spelerstabblad?"*

Gemeten op Grisburgh, 29 nov 2026: **2.088 featureregels**, waarvan 1.954 met
tekst. Class 254, subclass 702, species 276, background 609, feat 215, boon 32.

## Wat er gestructureerd in staat: bijna niets

| veld | op hoeveel regels |
|---|---|
| `geeftSpreuk` | 23 |
| `keuze` (wat je mag kiezen) | 43 |
| al de rest | — staat in de lopende tekst |

Alles wat een feature *geeft* zit dus in proza, op twee velden na.

## Wat die teksten geven

Geteld per **zin**, en apart gezet of er een voorwaarde in diezelfde zin staat
(*while*, *when*, *if*, *until*, *once per*):

| wat | zonder voorwaarde | met voorwaarde | past op het blad in |
|---|---|---|---|
| ability score +N | 78 | 2 | `str` … `cha` |
| resistance | 60 | 26 | **nergens — dit veld bestaat niet** |
| proficiency | 45 | 20 | `skillProfs` / `toolProfs` / `weaponProfs` / `armorProfs` |
| extra beweging (klim/zwem/vlieg) | 25 | 30 | `extraSpeeds` |
| darkvision | 22 | 8 | `senses` |
| expertise | 12 | — | `skillProfs` (waarde `expert`) |
| taal | 9 | — | `languages` |
| snelheid | 8 | 6 | `speed` |
| HP-maximum | 2 | — | — |
| een spreuk | 123 zinnen (23 velden) | | `playerSpells` |
| een bron/teller | 114 | | `playerTraits` / `playerTrackers` |
| een worp (`2d6`) | 196 | | niets — dat lees je aan tafel |

## **De tekst valt hier níét te lezen** — anders dan bij de prerequisites

Bij de eisen haalde een parser er 98% uit. Hier zou hetzelfde recept stuklopen,
om drie redenen die alle drie in de data zitten:

1. **Vals alarm.** Het patroon voor een ability-verhoging raakt 86 regels, maar
   daar zitten *"increase your size"*, *"increase your sturdiness"* en
   *"increase your powers of perception"* tussen. De echte zijn een stuk minder.
2. **De voorwaarde staat vaak niet in de zin maar in de feature.** *Rage* zegt
   "You have Resistance to Bludgeoning, Piercing, and Slashing damage" — als zin
   onvoorwaardelijk, in werkelijkheid alleen terwijl je raast. Een parser zet
   daar een blijvende resistance op het blad. Hetzelfde bij *Totem Spirit*,
   *Rage of the Gods* en *Power of the Wilds*.
3. **196 regels dragen een dobbelsteen.** Dat is mechaniek om aan tafel te
   lezen, geen waarde om te bewaren.

Dus: **geen knop "lees de tekst uit" en geen migratiescript.** De DM zegt wat
een feature geeft, bewust — en dat is hier de goedkopere weg, want fout
toegepaste bonussen merk je pas aan tafel.

## Voorstel: `geeft`, de spiegel van `eisen`

Een platte lijst op de featureregel (géén OF-groepen: *krijgen* is geen keuze —
mag je kiezen, dan is dat `keuze`, en dat veld bestaat al):

```js
geeft: [
  { soort: 'ability',     ab: 'str', bedrag: 1 },
  { soort: 'proficiency', wat: 'skill', naam: 'Athletics' },
  { soort: 'taal',        naam: 'Druidic' },
  { soort: 'zintuig',     naam: 'Darkvision', bereik: 60 },
  { soort: 'resistance',  schade: 'Bludgeoning', mits: 'terwijl je raast' },
]
```

`mits` is het belangrijkste veld, want het is het **meest voorkomende geval**.
Staat het gevuld, dan wordt er niets op het blad gezet: het komt als regel bij
het kenmerk te staan, zoals de app nu al met conditie-teksten doet.

### Op het spelerstabblad

Het blad heeft de vakjes al — `skillProfs` (met `prof`/`expert` als waarde),
`toolProfs`, `weaponProfs`, `armorProfs`, `languages`, `senses`, `extraSpeeds`,
`speed` en de zes abilities. Eén ontbreekt: **resistances**, en dat is met 60
onvoorwaardelijke vermeldingen juist de grootste groep.

Toepassen gaat langs de weg die er al ligt: `_syncNewFeaturesToTraits` in
`render-progressie.js` schrijft bij een level-up de **namen** van nieuwe
features naar het blad en onthoudt in `localStorage` tot welk level het is
bijgewerkt. Daar komt het toepassen van `geeft` naast.

Drie regels die daarbij horen:

- **Nooit stil overschrijven.** Het blad is van de speler en de DM. Een
  toegepaste bonus komt erbij met zijn herkomst ("+1 Strength — Ability Score
  Improvement, level 4"), en is terug te draaien.
- **Alleen bij een nieuw level of een bevestigde feat**, niet bij elke
  hertekening — anders telt dezelfde +1 er elke keer bij.
- **Voorrekenen boven toepassen.** Bij twijfel toont de app wat er zou moeten
  gebeuren en laat de DM tekenen, zoals bij de missiebeloning en de winkelprijs.

## Wat dit kost, en de vraag die eerst beantwoord moet

2.088 regels met de hand voorzien van `geeft` gebeurt niet. Maar dat hoeft ook
niet: de vakjes op het blad worden nú met de hand getypt, en het meeste daarvan
komt op **level 1** uit class, species en background — dat vult de DM toch al
één keer in bij het maken van een personage.

Waar het wél elke keer schuurt is bij de **feats** (215) en bij de handvol
class- en subclass-features die iets blijvends geven. Dat is de verstandige
eerste ronde; de rest kan erbij groeien zoals de DM hem tegenkomt.
