#!/usr/bin/env python3
"""De teksten in de schetsen, in Excel en weer terug.

  python3 scripts/schets-teksten.py maak [schetsteksten.xlsx]          maakt de Excel
  python3 scripts/schets-teksten.py lees <bestand.xlsx>                toont wat er verandert
  python3 scripts/schets-teksten.py lees <bestand.xlsx> --schrijf      schrijft public/js/schetsteksten.js

Je vult alleen de kolom 'Jouw tekst' in. Leeg betekent: laat staan. De koppeling
loopt op de grijze kolom rechts, dus sorteren en filteren kan geen kwaad.
Vraagt openpyxl (pip install openpyxl).
"""
import json, os, re, subprocess, sys, tempfile
from openpyxl import Workbook, load_workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation

HIER = os.path.dirname(os.path.abspath(__file__))
DOEL = os.path.join(HIER, '..', 'public', 'js', 'schetsteksten.js')
TABS = [('Class', 'Class features'), ('Subclass', 'Subclass features'), ('Species', 'Species traits'), ('Feats', 'Feats en Epic Boons'), ('Spells', 'Spells'), ('Wapens', 'Wapens')]
KOP = ['Van', 'Naam', 'Waar staat het?', 'Tekst nu', 'Jouw tekst', 'Past het?', 'Koppeling (niet wijzigen)', 'Oorspronkelijk (niet wijzigen)']
# Zoveel tekens passen er op volle grootte. Tot MAX wordt de tekst kleiner, daarboven te klein om te lezen.
VOL = {'Bubbel': 30, 'In de plaat': 24}; MAX = {'Bubbel': 42, 'In de plaat': 40}

def teksten():
    f = tempfile.mktemp(suffix='.json')
    try:
        subprocess.run(['node', os.path.join(HIER, 'schets-teksten.mjs'), f], check=True)
        return json.load(open(f, encoding='utf-8'))
    finally:
        if os.path.exists(f): os.remove(f)

def maak(pad):
    alles, wb = teksten(), Workbook()
    F = lambda **k: Font(name='Arial', size=k.pop('size', 10), **k)
    vul = lambda c: PatternFill('solid', fgColor=c)
    dun = Side(style='thin', color='E3D6BA')
    u = wb.active; u.title = 'Uitleg'; u.sheet_view.showGridLines = False; u.column_dimensions['A'].width = 3; u.column_dimensions['B'].width = 26; u.column_dimensions['C'].width = 78
    regels = [('Teksten in de schetsen', None), (None, None), ('Zo werkt het', None),
      ('1. Vul in', 'Typ je nieuwe tekst in de gele kolom "Jouw tekst". Laat je hem leeg, dan blijft staan wat er stond.'),
      ('2. Sorteer gerust', 'Filteren en sorteren kan geen kwaad. Verander alleen de twee grijze kolommen rechts niet: daarmee vind ik de schets terug.'),
      ('3. Geef terug', 'Stuur het bestand terug in de chat. Eén tabblad of tien regels is ook prima.'), (None, None), ('Goed om te weten', None),
      ('Bubbel', f'De uitleg onder de tekening. Tot {VOL["Bubbel"]} tekens op volle grootte, tot {MAX["Bubbel"]} iets kleiner.'),
      ('In de plaat', f'Een roep of een woord in de tekening zelf. Hoe korter hoe beter: tot {VOL["In de plaat"]} tekens.'),
      ('Vorm van de bubbel', 'Eindig met een ? en het wordt een denkwolkje. Eindig met een ! en het wordt een ster. Anders is het een gewone bubbel.'),
      ('Voorbeeld', 'Tekst nu: "Slot open, als Bonus Action".  Jouw tekst: "Klik! Open in een Bonus Action"'), (None, None), ('Hoeveel', None)]
    for i, (a, b) in enumerate(regels, 2):
        if a: u.cell(i, 2, a).font = F(size=16 if i == 2 else 10, bold=True, color='7A1D12' if b is None else '33200C')
        if b: u.cell(i, 3, b).font = F(color='33200C')
        for k in (2, 3): u.cell(i, k).alignment = Alignment(wrap_text=True, vertical='top')
    r = len(regels) + 2
    for k, t in enumerate(['Tabblad', 'Aangepast van het totaal']): u.cell(r, k + 2, t).font = F(bold=True, color='6D5330')
    for groep, tab in TABS:
        rijen = sorted([x for x in alles if x['groep'] == groep], key=lambda x: (x['van'] == 'Elke class', x['van'], x['naam'], not x['bubbel']))
        ws = wb.create_sheet(tab); ws.append(KOP)
        for i, x in enumerate(rijen, 2):
            soort = 'Bubbel' if x['bubbel'] else 'In de plaat'
            for k, v in enumerate([x['van'], x['naam'], soort, x['nu'], None, None, x['id'], x['oud']], 1):
                c = ws.cell(i, k)
                # Tekst die met = begint is geen formule.
                c.value = v; c.data_type = 's' if isinstance(v, str) else c.data_type
                c.font = F(color='9A9A9A' if k > 6 else '33200C'); c.alignment = Alignment(vertical='top', wrap_text=k in (1, 2, 4, 5)); c.border = Border(bottom=dun)
            ws.cell(i, 5).fill = vul('FFF6CC')
            ws.cell(i, 6).value = f'=IF(LEN(E{i})=0,"",IF(LEN(E{i})<=IF(C{i}="Bubbel",{VOL["Bubbel"]},{VOL["In de plaat"]}),"past",IF(LEN(E{i})<=IF(C{i}="Bubbel",{MAX["Bubbel"]},{MAX["In de plaat"]}),"wordt kleiner","te lang")))'
        for k, b in zip('ABCDEFGH', [24, 30, 15, 40, 40, 14, 30, 30]): ws.column_dimensions[k].width = b
        for c in ws[1]: c.font = F(bold=True, color='FFFFFF'); c.fill = vul('7A1D12' if c.column < 7 else '9A9A9A'); c.alignment = Alignment(vertical='center', wrap_text=True)
        ws.row_dimensions[1].height = 30; ws.freeze_panes = 'C2'; n = max(2, len(rijen) + 1); ws.auto_filter.ref = f'A1:H{n}'
        for t, k in (('past', 'DDEBC8'), ('wordt kleiner', 'FFE3B0'), ('te lang', 'F4B8AC')): ws.conditional_formatting.add(f'F2:F{n}', FormulaRule(formula=[f'$F2="{t}"'], fill=vul(k)))
        r += 1; u.cell(r, 2, tab).font = F(); u.cell(r, 3).value = f"=COUNTA('{tab}'!E2:E{n})&\" van \"&COUNTA('{tab}'!D2:D{n})"; u.cell(r, 3).font = F()
    wb.save(pad); print(f'{len(alles)} teksten in {pad}')

def lees(pad, schrijf):
    kent = {(x['id'], x['oud']): x for x in teksten()}
    bestaand = json.loads(re.search(r'TEKSTEN = (\{.*\});', open(DOEL, encoding='utf-8').read(), re.S)[1])
    wissels, vreemd, lang = [], [], []
    for ws in load_workbook(pad).worksheets:
        kop = [str(c.value or '') for c in ws[1]]
        if 'Jouw tekst' not in kop: continue
        k = {n: kop.index(n) for n in KOP if n in kop}
        for rij in ws.iter_rows(min_row=2, values_only=True):
            nieuw = rij[k['Jouw tekst']]
            if nieuw is None or not str(nieuw).strip(): continue
            nieuw, id_, oud = ' '.join(str(nieuw).split()), rij[k[KOP[6]]], rij[k[KOP[7]]]
            x = kent.get((id_, oud))
            if not x: vreemd.append((ws.title, rij[1], nieuw)); continue
            if nieuw == x['nu']: continue
            if len(nieuw) > MAX['Bubbel' if x['bubbel'] else 'In de plaat']: lang.append((x['naam'], nieuw, len(nieuw)))
            wissels.append((x, nieuw))
    for x, nieuw in wissels:
        print(f"  {x['naam']} ({x['van']}): {x['nu']}  ->  {nieuw}")
        if nieuw == x['oud']: bestaand.get(x['id'], {}).pop(x['oud'], None)
        else: bestaand.setdefault(x['id'], {})[x['oud']] = nieuw
    for t in vreemd: print('  ONBEKEND (koppeling gewijzigd?):', *t, sep=' | ')
    for t in lang: print('  TE LANG:', *t, sep=' | ')
    print(f'{len(wissels)} aan te passen, {len(vreemd)} onbekend, {len(lang)} te lang')
    if schrijf and wissels:
        s = open(DOEL, encoding='utf-8').read(); tekst = json.dumps({k: v for k, v in sorted(bestaand.items()) if v}, ensure_ascii=False, indent=2)
        open(DOEL, 'w', encoding='utf-8').write(re.sub(r'TEKSTEN = \{.*\};', lambda _: f'TEKSTEN = {tekst};', s, flags=re.S)); print('Geschreven. Hoog nu de versies op (scripts/versies-ophogen.js).')

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['maak']: maak(a[1] if len(a) > 1 else 'schetsteksten.xlsx')
    elif a[:1] == ['lees'] and len(a) > 1: lees(a[1], '--schrijf' in a)
    else: print(__doc__)
