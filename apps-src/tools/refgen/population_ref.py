#!/usr/bin/env python3
"""Reference values for engine/prevention.js and for twoLists in engine/sources.js, from programs that share nothing with them:
the two strategies by numerical integration over the distribution of blood pressure; the two lists from exact fractions, with the
quantile of SciPy; and, printed only, how often the interval holds the true number in a simulation.

    python3 -I tools/refgen/population_ref.py > tests/ref/population.json      (needs numpy, scipy)
"""
import json
import math
import sys
from fractions import Fraction

import numpy as np
from scipy import stats
from scipy.integrate import quad

out = {'source': 'SciPy quad over the normal density; fractions and scipy.stats.norm for the two lists', 'strategies': [], 'lists': []}


def risk(x, floor, per):
    return 2 ** (max(x, floor) / per - floor / per)


def whole(f, mean, sd, points):
    """Integrate f over the density, piece by piece between the points where it bends."""
    edges = [mean - 12 * sd] + sorted(p for p in points if abs(p - mean) < 12 * sd) + [mean + 16 * sd]
    return sum(quad(lambda x: f(x) * stats.norm.pdf(x, mean, sd), lo, hi, epsabs=1e-14, epsrel=1e-12, limit=200)[0] for lo, hi in zip(edges, edges[1:]))


for mean, sd, cut, shift, treated, drop, floor, per in [
    (126, 18, 140, 3, 0.5, 10, 115, 20), (126, 18, 140, 10, 1, 25, 115, 20), (122, 15, 140, 2, 0.145, 10, 115, 20), (135, 20, 160, 5, 0.8, 12, 115, 20), (118, 14, 130, 1, 0.3, 15, 115, 17),
]:
    now = whole(lambda x: risk(x, floor, per), mean, sd, [floor, cut])
    lower = whole(lambda x: risk(x - shift, floor, per), mean, sd, [floor + shift, cut])
    above = whole(lambda x: risk(x, floor, per) * (x >= cut), mean, sd, [floor, cut])
    high = whole(lambda x: (treated * risk(x - drop, floor, per) + (1 - treated) * risk(x, floor, per)) if x >= cut else risk(x, floor, per), mean, sd, [floor, cut])
    out['strategies'].append({'in': {'mean': mean, 'sd': sd, 'cut': cut, 'shift': shift, 'treated': treated, 'drop': drop, 'floor': floor, 'per': per},
                              'people': float(stats.norm(mean, sd).sf(cut)), 'deaths': above / now, 'everybody': 1 - lower / now, 'highRisk': 1 - high / now})


def lists(a, b, m, conf=0.95):
    total = Fraction((a + 1) * (b + 1), m + 1) - 1
    var = Fraction((a + 1) * (b + 1) * (a - m) * (b - m), (m + 1) * (m + 1) * (m + 2))
    known = a + b - m
    f0 = total - known
    if f0 == 0:
        return float(total), math.sqrt(var), [known, known]
    spread = math.exp(stats.norm.ppf(0.5 + conf / 2) * math.sqrt(math.log(1 + float(var / (f0 * f0)))))
    return float(total), math.sqrt(var), [known + float(f0) / spread, known + float(f0) * spread]


for a, b, m in [(9, 21, 6), (8, 113, 3), (120, 95, 60), (40, 40, 40), (15, 22, 0), (300, 210, 180), (1200, 640, 510)]:
    total, se, ci = lists(a, b, m)
    out['lists'].append({'a': a, 'b': b, 'both': m, 'total': total, 'se': se, 'ci': ci})

rng = np.random.default_rng(3)
for N, p1, p2 in [(30, 0.3, 0.7), (200, 0.5, 0.4), (200, 0.2, 0.3), (1000, 0.7, 0.6)]:
    held = n = 0
    mean = 0.0
    for _ in range(4000):
        x, y = rng.random(N) < p1, rng.random(N) < p2
        t, _, ci = lists(int(x.sum()), int(y.sum()), int((x & y).sum()))
        held += ci[0] <= N <= ci[1]
        mean += t
        n += 1
    print(f'{N} people, lists of {p1:.0%} and {p2:.0%}: mean estimate {mean / n:.1f}, interval holds {held / n:.1%}', file=sys.stderr)

json.dump(out, sys.stdout, indent=1)
print()
