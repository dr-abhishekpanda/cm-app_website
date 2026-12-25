"""Reference values for engine/project.js, written another way.

Amounts in words: num2words (en_IN). Months of field work: a diary, in which the teams go to one place after
another, day by day, instead of the formula. Budgets: exact fractions, rounded half up to a rupee.
Run: python3 -I tools/refgen/project_ref.py   (needs num2words)
"""
import json, math, random
from fractions import Fraction as Fr
from pathlib import Path
from num2words import num2words

random.seed(20261226)
OUT = Path(__file__).resolve().parents[2] / 'tests' / 'ref' / 'project.json'


def words(n):
    w = num2words(n, lang='en_IN')
    w = w.replace(',', '')
    # num2words writes "one lakh and five" and "one hundred and five"; both keep "and" before the last part below a hundred.
    return w


def diary(n, nr, places, workers, per_day, lost):
    """Team-days until everybody has been approached. One team can stand for all: the days are only shared out later."""
    approach = 0
    while approach * (100 - Fr(nr)) < 100 * n:
        approach += 1
    capacity = workers * Fr(per_day)
    clean = 0
    for share in ([Fr(approach, min(places, approach))] * min(places, approach) if places else [Fr(approach)]):
        left = share
        while left > 0:
            left -= capacity
            clean += 1
    days = 0
    while days * (100 - Fr(lost)) < 100 * clean:
        days += 1
    return approach, clean, days


def half_up(x):
    return math.floor(x + Fr(1, 2))


def budget(b):
    y = b['years']
    amounts, by_head = [], {}
    for l in b['lines']:
        row = []
        for k in range(y):
            q = Fr(str(l['qty'][k])) if l['qty'][k] != '' else Fr(0)
            x = Fr(str(l['rate'])) * q * (Fr(str(l['n'])) if l['head'] == 'staff' else 1)
            if l['head'] == 'staff':
                x *= (1 + Fr(str(b['rise'])) / 100) ** k
            row.append(half_up(x))
        amounts.append(row)
        h = by_head.setdefault(l['head'], [0] * y)
        for k in range(y):
            h[k] += row[k]
    direct = [sum(r[k] for r in amounts) for k in range(y)]
    cont = [half_up(d * Fr(str(b['cont'])) / 100) for d in direct]
    base = [direct[k] + cont[k] - (by_head.get('equipment', [0] * y)[k] if b['base'] == 'noequip' else 0) for k in range(y)]
    over = [half_up(x * Fr(str(b['over'])) / 100) for x in base]
    total = [direct[k] + cont[k] + over[k] for k in range(y)]
    return {'lines': amounts, 'heads': by_head, 'direct': direct, 'cont': cont, 'over': over, 'total': total, 'grand': sum(total)}


numbers = list(range(0, 131)) + [200, 999, 1000, 1001, 1010, 1100, 9999, 10000, 21000, 99999, 100000, 100001, 485210, 999999, 1000000, 9999999, 10000000, 10000001, 123456789, 999999999]
numbers += [random.randrange(1, 10 ** random.randrange(2, 10)) for _ in range(200)]

fields = []
for _ in range(120):
    q = dict(n=random.choice([30, 96, 200, 385, 1200, 2500]), nr=random.choice([0, 5, 10, 12.5, 20]), places=random.choice([0, 1, 7, 30, 60, 300]), workers=random.choice([1, 2, 3, 4]),
             per_day=random.choice([0.5, 1, 2.5, 5, 8, 20]), lost=random.choice([0, 5, 10, 15, 33]))
    approach, clean, days = diary(**q)
    fields.append({**q, 'approach': approach, 'clean': clean, 'team_days': days})

budgets = []
for _ in range(60):
    y = random.randrange(1, 6)
    b = dict(years=y, rise=random.choice([0, 5, 7.5, 10]), cont=random.choice([0, 3, 5, 10]), over=random.choice([0, 5, 8, 15]), base=random.choice(['all', 'noequip']), lines=[])
    for i in range(random.randrange(1, 12)):
        head = random.choice(['staff', 'recurring', 'travel', 'equipment'])
        b['lines'].append(dict(head=head, item=f'Item {i}', rate=random.choice([20000, 31000, 1234.5, 12.75, 85, 7, 99999]), n=random.randrange(1, 6) if head == 'staff' else 1,
                               qty=[random.choice([1, 2, 2.5, 6, 12, 385]) if random.random() > 0.25 else '' for _ in range(y)]))
        if all(x == '' for x in b['lines'][-1]['qty']):
            b['lines'][-1]['qty'][0] = 1
    budgets.append({'budget': b, 'want': budget(b)})

OUT.write_text(json.dumps({'made_by': 'tools/refgen/project_ref.py; num2words en_IN', 'words': [[n, words(n)] for n in numbers], 'fields': fields, 'budgets': budgets}, separators=(',', ':')))
print(OUT.name, len(numbers), 'numbers', len(fields), 'field plans', len(budgets), 'budgets')
