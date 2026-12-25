"""Reference values for engine/grade.js, worked out another way.

Run from apps-src:  python3 -I tools/refgen/grade_ref.py   (needs scipy)

Risks with the intervention: from cells of a 2 x 2 table for the risk ratio and the odds ratio, and from
a constant hazard over the follow-up for the hazard ratio. The optimal information size: the usual
two-proportion formula with the pooled variance. Published: absolute effects printed in Cochrane reviews.
Writes tests/ref/grade.json."""
import json, math
from scipy.optimize import brentq
from scipy.stats import norm

def with_rr(p0, rr): return p0 * rr
def with_or(p0, o):  # the risk whose odds are o times the baseline odds, found by search
    if p0 in (0, 1): return p0
    return brentq(lambda p: math.log(p / (1 - p)) - math.log(p0 / (1 - p0)) - math.log(o), 1e-15, 1 - 1e-15, xtol=1e-16)
def with_hr(p0, h):  # hazard rate that gives p0 over one unit of time, multiplied by h
    rate = -math.log1p(-p0)
    return -math.expm1(-rate * h)
F = {'RR': with_rr, 'OR': with_or, 'HR': with_hr}
risks = [[m, e, p, F[m](p, e)] for m in F for e in (0.2, 0.55, 0.84, 1, 1.17, 2.23, 5.74, 12.43) for p in (0.00111, 0.02, 0.115, 0.234, 0.5, 0.8) if not (m == 'RR' and p * e > 1)]

def ois(p2, rrr=0.25, alpha=0.05, power=0.8):
    p1 = p2 * (1 - rrr); pb = (p1 + p2) / 2; za, zb = norm.isf(alpha / 2), norm.ppf(power)
    n = (za * math.sqrt(2 * pb * (1 - pb)) + zb * math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p1 - p2) ** 2
    return 2 * math.ceil(n)

# measure, estimate, limits, baseline, per, what the review prints [effect or risk, lower, upper], and the tolerance:
# half a unit where the printed baseline gives the row exactly, one unit where the baseline itself is printed rounded.
published = [
    # Undernutrition and tuberculosis disease (CD015890.pub2, table 1). The baseline is given as 111 per 100,000 (footnote); the
    # hazard ratio and odds ratio rows are those of 111 per 1,000, to the last digit. The risk ratio row uses 110 per 100,000.
    ['HR', 2.23, 1.83, 2.72, 111, 1000, 'diff', [120, 83, 163], 0.51], ['HR', 2.02, 1.74, 2.34, 111, 1000, 'diff', [101, 74, 130], 0.51], ['HR', 12.43, 5.74, 26.91, 111, 1000, 'diff', [657, 380, 847], 0.51],
    ['OR', 1.56, 1.13, 2.17, 111, 1000, 'diff', [52, 13, 102], 0.51], ['RR', 1.96, 1.73, 2.21, 110, 100000, 'diff', [105, 80, 133], 1],
    # House modifications and malaria (CD013398.pub4 and pub3, table 1).
    ['RR', 0.68, 0.57, 0.82, 115, 1000, 'risk', [78, 65, 94], 1], ['RR', 0.70, 0.55, 0.89, 131, 1000, 'risk', [92, 72, 117], 1],
    ['RR', 0.84, 0.60, 1.17, 234, 1000, 'risk', [196, 140, 274], 1], ['RR', 0.61, 0.42, 0.89, 211, 1000, 'risk', [128, 88, 187], 1],
]
json.dump({'risks': risks, 'ois': [[p, ois(p)] for p in (0.01, 0.05, 0.115, 0.131, 0.3, 0.6)], 'published': published}, open('tests/ref/grade.json', 'w'), indent=0)
print(len(risks), 'risks;', [ois(p) for p in (0.01, 0.05, 0.115, 0.131, 0.3, 0.6)])
