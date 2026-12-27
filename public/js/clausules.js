// De tekst van een contract met je patron. Hier staat alles wat er op papier komt en in
// welke volgorde; het scherm staat in lettertjes.js. De teksten zijn van onszelf en
// hebben geen gevolgen in het spel. Een contract volgt uit zijn zaad: zelfde zaad, zelfde papier.
import { reeks } from './sigil.js?v=4';

// Artikelen die bij elke patron kunnen staan.
export const ARTIKELEN = [
  'Onder ‘ziel’ wordt verstaan: de ziel, met alle toebehoren, losse eindjes en dromen die nog niet gebruikt zijn.',
  'Dit contract geldt in dit leven, in het volgende, en in elk leven waarin u denkt dat u ervan af bent.',
  'Vragen over artikel 4 kunt u stellen onder artikel 9. Artikel 9 is komen te vervallen.',
  'Regen geldt niet als overmacht. Vuur ook niet. Vooral vuur niet.',
  'De Warlock doet afstand van het recht om te zeggen: ‘dat heb ik niet gelezen’.',
  'Klachten worden behandeld in de dertiende maand van het jaar.',
  'Waar ‘eeuwig’ staat, wordt eeuwig bedoeld. Waar ‘even’ staat trouwens ook.',
  'De patron is niet aansprakelijk voor schade aan personen, paarden, plankenvloeren en goede bedoelingen.',
  'Door dit artikel te lezen bent u akkoord gegaan met het vorige.',
  'Dit artikel is met opzet leeg gelaten, op deze zin na.',
  'Spreken twee artikelen elkaar tegen, dan geldt het artikel dat voor u het slechtst uitpakt.',
  'De Warlock verklaart nuchter te zijn, of in elk geval nuchter genoeg om een pen vast te houden.',
  'Een dag telt vierentwintig uur, tenzij de patron haast heeft.',
  'Reisgenoten zijn geen partij bij dit contract, maar mogen altijd meebetalen.',
  'Huisdieren, familiars en gezworen vijanden vallen buiten de dekking.',
  'Een belofte die u in uw slaap doet, telt voor de helft. Een belofte die u in ónze slaap doet, telt dubbel.',
  'Voor elk artikel dat u overslaat, voegen wij er twee toe.',
];

export const VINK = [
  'Ik heb alle artikelen hierboven gelezen en begrepen.',
  'Ik heb geen ander contract lopen met een macht van gelijke of hogere rang.',
  'Ik teken uit vrije wil, voor zover die nog van mij is.',
  'Ik weet wat ik doe.',
  'Ik vertel dit niet aan de Cleric.',
  'Ik ben geen jurist en ik ken er ook geen.',
  'Ik neem geen familie mee naar de afrekening.',
  'Ik heb het woord ‘onherroepelijk’ opgezocht.',
];
// `nee` is het antwoord dat ervandoor gaat.
export const WIJK = [
  { vraag: 'Gaat u akkoord met alles wat hierboven staat?', ja: 'Ja', nee: 'Nee' },
  { vraag: 'Wilt u een afschrift van dit contract?', ja: 'Nee, dank u', nee: 'Ja, graag' },
  { vraag: 'Wilt u eerst overleggen met uw reisgenoten?', ja: 'Niet nodig', nee: 'Ja, even' },
  { vraag: 'Mogen wij u ’s nachts benaderen over andere aanbiedingen?', ja: 'Vooruit', nee: 'Liever niet' },
];
export const SCHRAP = [
  ['De Warlock staat het eerstgeboren kind af.', 'De Warlock staat de eerstgeboren geit af.'],
  ['De patron mag de stem van de Warlock lenen, zo vaak hij wil.', 'Alleen om te zingen, en alleen in bad.'],
  ['De Warlock brengt elke volle maan een offer van bloed.', 'Een offer van stoofvlees, goed gekruid.'],
  ['De Warlock slaapt voortaan met beide ogen open.', 'Met één oog open.'],
  ['Alle bezittingen van de Warlock vallen toe aan de patron.', 'Alle bezittingen onder het bed.'],
  ['De Warlock roept elke ochtend driemaal de naam van de patron.', 'Eén keer, en gapen mag.'],
];
// De kleine lettertjes met het addertje; het laatste stuk is wat er geschrapt wordt.
export const ADDER = [
  ['Onverminderd het bepaalde in de voorgaande leden, en behoudens voor zover elders anders is overeengekomen, stilzwijgend is aangenomen of in een droom is toegezegd, vervalt bij het verstrijken van de termijn, die ingaat op een door de patron te bepalen moment in het verleden, aan de patron de naam, de stem en het spiegelbeeld van de Warlock,', 'alsmede de schaduw, tot in het zevende geslacht.'],
  ['Kosten, waaronder begrepen maar niet beperkt tot kaarsen, krijt, zwavel, papier, het openen en het sluiten van poorten, de reistijd van gezanten zonder benen en het schoonmaken achteraf, komen voor rekening van de partij die als laatste ademhaalt, met dien verstande dat de patron niet ademt,', 'en dat de rente ingaat op de dag van uw geboorte.'],
  ['Indien enige bepaling van dit contract nietig, vernietigbaar of vernietigd blijkt, wordt zij geacht te zijn vervangen door een bepaling die de strekking ervan zo dicht mogelijk nadert maar meer pijn doet, een en ander naar redelijkheid, waarbij onder redelijkheid wordt verstaan wat de patron daaronder verstaat,', 'en waarbij het ontbijt vervalt.'],
  ['De Warlock vrijwaart de patron van aanspraken van derden, vierden en vijfden, waaronder goden, halfgoden, erfgenamen, bodes met slecht nieuws en iedereen die beweert de Warlock van vroeger te kennen, ongeacht of die aanspraken gegrond, ongegrond of begraven zijn,', 'en verhuist op eerste verzoek naar de kelder.'],
];

// Per patron: drie eigen artikelen, wat hij als onderpand wil, wat hij zegt als je begint,
// als je iets schrapt en als het zegel erop zit.
const EIGEN = {
  Fiend: { art: ['De temperatuur in het hiernamaals wordt in overleg bepaald. Het overleg is al geweest.', 'De Warlock blust geen kaarsen, haardvuren of brandende tavernes. Die zijn van ons.', 'Een zwavellucht in de kleding valt onder normale slijtage.'], pand: ['Eén herinnering aan sneeuw', 'De linkerhelft van uw schaduw', 'Een goede daad die u nog zou doen'], hoi: 'Kom verder. Pas op, de stoel is heet.', au: 'Jammer. Dat was mijn lievelingsartikel.', slot: 'Altijd een genoegen, zaken met u te doen.' },
  Archfey: { art: ['Een beloftetje telt als een belofte. Een knipoog telt als twee.', 'De Warlock weigert nooit een dans, ook niet als er geen muziek is.', 'Tijd die u in de Feywild doorbrengt, wordt naar boven afgerond op een eeuw.'], pand: ['De kleur van uw lievelingsjas', 'Uw eerstvolgende niesbui', 'De naam van iemand die u vergeten bent'], hoi: 'O, wat enig! U kunt schrijven!', au: 'Wat bent u toch grappig als u bang bent.', slot: 'Heerlijk. Nu zijn wij bevriend. Voor altijd.' },
  Celestial: { art: ['De Warlock straalt op gepaste tijden, en dimt tijdens het slapen.', 'Zonsopgangen zijn verplicht. Uitslapen kan op aanvraag; de aanvraag wordt afgewezen.', 'Goede daden worden geteld. Slechte ook, maar met een zucht.'], pand: ['Eén leugentje om bestwil', 'Uw recht om te mopperen vóór het ontbijt', 'Een halve aureool, later te leveren'], hoi: 'Vrees niet. Lees het wel even goed door.', au: 'Wij noteren uw bezwaar. In het licht.', slot: 'Ga in het licht. En sta rechtop.' },
  'Great Old One': { art: ['Dit artikel bestaat al langer dan u, en weet wat u gisteren droomde.', 'De Warlock kijkt niet achter het woord ‘achter’.', 'Hoeken van meer dan 360 graden zijn voor eigen risico.'], pand: ['Een getal tussen drie en vier', 'De stilte na uw volgende zin', 'Eén droom, ongeopend'], hoi: 'U heeft dit al getekend. U weet het alleen nog niet.', au: 'Dat stond er nooit. Dat staat er altijd.', slot: 'Uw antwoord was ons bekend.' },
  Fathomless: { art: ['De Warlock wordt nooit meer helemaal droog. Dat is geen dreigement, dat is service.', 'Wat zinkt is van ons. Wat drijft, is uitstel.', 'Zout in de wond valt onder de standaardzorg.'], pand: ['Het geluid van één golf', 'Uw laatste droge sok', 'Een traan, zout, ongebruikt'], hoi: 'Diep ademhalen. Het is de laatste gratis.', au: 'Het spoelt vanzelf wel weer aan.', slot: 'De diepte heeft u gehoord.' },
  Hexblade: { art: ['De Warlock poetst het wapen elke dag. Het wapen zegt wanneer het genoeg is.', 'Raakt u het wapen kwijt, dan zoekt het wapen u.', 'Een duel wordt nooit afgezegd, hooguit gewonnen.'], pand: ['Eén litteken naar keuze', 'De scherpte van uw tong', 'Een wapen dat u ooit verloor'], hoi: 'Wees kort. Ik ben scherp vandaag.', au: 'Netjes gesneden.', slot: 'Getekend en geslepen.' },
  Undead: { art: ['Overlijden maakt geen eind aan dit contract. Zie het als het eind van uw proeftijd.', 'De Warlock schrikt niet van een koude hand op de schouder.', 'Begrafeniskosten worden één keer vergoed, niet bij herhaling.'], pand: ['Eén hartslag', 'De warmte van uw linkerhand', 'Een plek op het kerkhof, met uitzicht'], hoi: 'Neem de tijd. Ik heb er genoeg.', au: 'Ook goed. Uiteindelijk krijg ik alles.', slot: 'Wij wachten wel. Dat kunnen wij goed.' },
  Vestige: { art: ['De patron is vergeten wie de patron was. De Warlock helpt zoeken.', 'Een god zonder tempel neemt ook genoegen met een schuurtje.', 'Eén gebed per dag volstaat. Neuriën mag ook.'], pand: ['Een oude naam', 'Een kaarsje, opgebrand', 'Eén regel uit een vergeten lied'], hoi: 'O. Iemand. Ga zitten, ga zitten.', au: 'Dat had ik ook niet verwacht te krijgen.', slot: 'Iemand heeft aan mij gedacht.' },
  Genie: { art: ['Een wens is een wens zodra u hem hardop zegt. ‘Ik wou dat het ophield met regenen’ telt mee.', 'De Warlock wrijft nergens over zonder toestemming.', 'De binnenkant van de lamp is privéterrein. Voeten vegen.'], pand: ['De wens die u nooit uitsprak', 'Een kussen, met kwastjes', 'Het laatste woord'], hoi: 'Uw wens is mijn papierwerk.', au: 'Zoals u wenst. Dat was er één.', slot: 'Uw wens is genoteerd. In drievoud.' },
  '': { art: ['Wie de patron is, doet er niet toe. Dat u het vraagt wel.', 'De patron leest mee. Ook nu.', 'Namen noemen wij niet. De uwe kennen wij al.'], pand: ['Een geheim dat u zelf nog niet kent', 'De tweede helft van deze zin', 'Een blik over uw schouder'], hoi: 'Wij verwachtten u.', au: 'Dat onthouden wij.', slot: 'Wij spreken elkaar nog.' },
};
export const stem = (naam) => EIGEN[naam] || EIGEN[''];

const SOORTEN = ['vink', 'wijk', 'vinken', 'adder', 'schrap', 'paraaf', 'duim'];
/**
 * Een contract: een lijst blokken, artikelen en plekken om in te vullen door elkaar, met
 * als laatste altijd de handtekening. `stappen` is hoeveel plekken daarvoor komen.
 */
export function maakContract({ patron = '', stappen = 3, zaad = '1' }) {
  const los = reeks(`contract ${zaad}`), hussel = (l) => l.map(x => [los(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const s = stem(patron), art = hussel([...s.art, ...hussel(ARTIKELEN).slice(0, 12)]), vinken = hussel(VINK), uit = [];
  // De eerste is altijd er een van de patron zelf: dan weet je meteen met wie je te maken hebt.
  const i = art.findIndex(a => s.art.includes(a)); art.unshift(...art.splice(i, 1));
  const soorten = hussel(SOORTEN).slice(0, stappen); if (stappen > 2) soorten[1 + Math.floor(los() * (stappen - 1))] = 'onderpand';
  let nr = 1, bij = 0;
  const kop = () => { const k = `${nr}${bij ? 'abcdefg'[bij - 1] : ''}`, w = los(); if (bij && bij < 3 && w < .6) bij++; else if (!bij && w < .16) bij = 1; else { bij = 0; nr += w > .82 ? 2 + Math.floor(los() * 9) : 1; } return k; };
  const veld = {
    vink: () => ({ tekst: vinken.pop() }), vinken: () => ({ regels: [vinken.pop(), vinken.pop(), vinken.pop()], los: Math.floor(los() * 2) }),
    wijk: () => hussel(WIJK)[0], adder: () => { const [voor, weg] = hussel(ADDER)[0]; return { voor, weg }; },
    schrap: () => { const [oud, nieuw] = hussel(SCHRAP)[0]; return { oud, nieuw }; },
    paraaf: () => ({}), duim: () => ({}), onderpand: () => ({ keuzes: s.pand }), hand: () => ({}),
  };
  for (const soort of [...soorten, 'hand']) {
    const n = (stappen > 2 ? 2 : 1) + (los() < .4 ? 1 : 0);
    for (let k = 0; k < n && art.length; k++) uit.push({ soort: 'artikel', nr: kop(), tekst: art.shift() });
    uit.push({ soort: 'veld', veld: soort, nr: soort === 'hand' ? '' : kop(), ...veld[soort]() });
  }
  return { blokken: uit, el: 19 + stappen * 7 + Math.floor(los() * 9), bijlage: stappen > 2 ? 1 + Math.floor(los() * (stappen - 1)) : 0 };
}
