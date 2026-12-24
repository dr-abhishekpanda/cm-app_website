"""Reference values for stepped-wedge trials (tests/ref/stepped.json).

The variance of the intervention effect is worked out by generalised least squares on individual
measurements, one row each, with a dummy for every period: a different route from the app, which
works on the means of each cluster in each period. Searches are plain loops, and detectable effects
come from a root finder. Run from apps-src: python3 -I tools/refgen/stepped_ref.py (needs numpy, scipy)
"""
import json
from math import sqrt
from pathlib import Path

import numpy as np
from scipy.optimize import brentq
from scipy.stats import norm, t as tdist


def rows_of(steps, before, per, gap):
    """One row per step: 0 without the intervention, 1 with it, nan where nothing is analysed."""
    T = before + (steps - 1) * per + max(per, gap + 1)
    X = np.zeros((steps, T))
    for s in range(steps):
        start = before + s * per
        X[s, start:] = 1
        X[s, start:start + gap] = np.nan
    return X


def corr(T, cac, fade):
    return np.array([[1.0 if i == j else (cac ** abs(i - j) if fade else cac) for j in range(T)] for i in range(T)])


def individual_variance(X, sizes, m, between, unit, cac, iac, fade):
    """unit: variance of one measurement within a cluster and period; m measurements in each cell."""
    T = X.shape[1]
    per = np.repeat(np.arange(T), m)
    who = np.tile(np.arange(m), T)
    same = who[:, None] == who[None, :]
    now = per[:, None] == per[None, :]
    S = between * corr(T, cac, fade)[np.ix_(per, per)] + unit * (same & now) + unit * iac * (same & ~now)
    M = np.zeros((T + 1, T + 1))
    for x, n in zip(X, sizes):
        if not n:
            continue
        xi = x[per]
        k = ~np.isnan(xi)
        Z = np.hstack([np.eye(T)[per][k], xi[k][:, None]])
        M += n * Z.T @ np.linalg.solve(S[np.ix_(k, k)], Z)
    return float(np.linalg.inv(M)[T, T])


def mean_variance(X, sizes, between, within, cac=1.0, iac=0.0, fade=False):
    T = X.shape[1]
    V = between * corr(T, cac, fade) + within * ((1 - iac) * np.eye(T) + iac)
    M = np.zeros((T + 1, T + 1))
    for x, n in zip(X, sizes):
        k = ~np.isnan(x)
        Z = np.hstack([np.eye(T)[k], x[k][:, None]])
        M += n * Z.T @ np.linalg.solve(V[np.ix_(k, k)], Z)
    return float(np.linalg.inv(M)[T, T])


def spread(I, S):
    """As equal as possible; what is left over goes to the first step, the last, the second, the second last..."""
    out = [I // S] * S
    order = []
    a, b = 0, S - 1
    while a <= b:
        order += [a] if a == b else [a, b]
        a, b = a + 1, b - 1
    for i in order[: I % S]:
        out[i] += 1
    return out


def model(o):
    if o['kind'] == 'prop':
        v = (o['p0'] * (1 - o['p0']) + o['p1'] * (1 - o['p1'])) / 2
        return o['p1'] - o['p0'], o['icc'] * v, (1 - o['icc']) * v
    if o['kind'] == 'mean':
        v = o['sd'] ** 2
        return o['diff'], o['icc'] * v, (1 - o['icc']) * v
    return o['r1'] - o['r0'], o['k'] ** 2 * (o['r0'] ** 2 + o['r1'] ** 2) / 2, (o['r0'] + o['r1']) / 2


def degrees(test, clusters, cells, T):
    """None for the normal distribution; cluster-periods - periods - 1 for a mixed model; clusters - periods - 1 for GEE."""
    return None if test == 'z' else cells - T - 1 if test == 't' else clusters - T - 1


def power(delta, v, alpha, df=None):
    d = abs(delta) / sqrt(v)
    if df is None:
        return float(norm.cdf(d - norm.isf(alpha / 2)))
    return float(tdist.cdf(d - tdist.isf(alpha / 2, df), df)) if df > 0 else float('nan')


rng = np.random.default_rng(20261224)
out = {'variance': [], 'power': [], 'clusters': [], 'people': [], 'detect': []}

for i in range(48):
    S = int(rng.integers(2, 7)); before = int(rng.integers(1, 4)); per = int(rng.integers(1, 3)); gap = int(rng.integers(0, 2))
    X = rows_of(S, before, per, gap)
    m = int(rng.integers(1, 6)); sizes = [int(x) for x in rng.integers(1, 5, S)]
    between = float(np.round(rng.uniform(0.01, 0.6), 4)); unit = float(np.round(rng.uniform(0.3, 2.5), 4))
    cac = 1.0 if i % 6 == 0 else float(np.round(rng.uniform(0.05, 0.98), 3)); iac = 0.0 if i % 2 else float(np.round(rng.uniform(0.1, 0.95), 3)); fade = bool(i % 3 == 1)
    v = individual_variance(X, sizes, m, between, unit, cac, iac, fade)
    if v > 1e9:  # two steps with a period left out after each: no period has clusters in both conditions, so nothing separates the effect from time
        v = float('nan')
    else:
        assert abs(v / mean_variance(X, sizes, between, unit / m, cac, iac, fade) - 1) < 1e-9
    out['variance'].append({'steps': S, 'before': before, 'per': per, 'gap': gap, 'sizes': sizes, 'between': between, 'within': unit / m, 'cac': cac, 'iac': iac, 'fade': fade, 'v': v})

outcomes = [
    {'kind': 'prop', 'p0': 0.40, 'p1': 0.50, 'icc': 0.05}, {'kind': 'prop', 'p0': 0.12, 'p1': 0.08, 'icc': 0.01}, {'kind': 'prop', 'p0': 0.65, 'p1': 0.80, 'icc': 0.15},
    {'kind': 'mean', 'diff': 0.4, 'sd': 1.6, 'icc': 0.03}, {'kind': 'mean', 'diff': -5, 'sd': 18, 'icc': 0.10},
    {'kind': 'rate', 'r0': 0.020, 'r1': 0.012, 'k': 0.25}, {'kind': 'rate', 'r0': 0.15, 'r1': 0.21, 'k': 0.4},
    {'kind': 'prop', 'p0': 0.40, 'p1': 0.45, 'icc': 0.2}, {'kind': 'rate', 'r0': 0.02, 'r1': 0.03, 'k': 1.2},
]
shapes = [(3, 1, 1, 0), (4, 1, 1, 0), (5, 2, 1, 1), (4, 1, 2, 1), (6, 1, 1, 0)]
for j, o in enumerate(outcomes):
    delta, between, unit = model(o)
    for h, (S, before, per, gap) in enumerate(shapes):
        X = rows_of(S, before, per, gap); T = X.shape[1]
        cac = [0.8, 1.0, 0.9, 0.6, 0.8][h]; fade = h == 2; iac = 0.6 if (h == 3 and o['kind'] != 'rate') else 0.0
        alpha = 0.01 if h == 4 else 0.05; target = 0.9 if h == 1 else 0.8
        base = {'outcome': o, 'steps': S, 'before': before, 'per': per, 'gap': gap, 'cac': cac, 'iac': iac, 'fade': fade, 'alpha': alpha}
        m = [40, 75, 150][(j + h) % 3] if o['kind'] != 'rate' else [500, 1200][h % 2]
        within = unit / m
        var = lambda I, w=within: mean_variance(X, spread(I, S), between, w, cac, iac, fade)
        I = S * 3 + (j + h) % S
        cells = int((~np.isnan(X[0])).sum())
        by = {t: degrees(t, I, I * cells, T) for t in ('z', 't', 'gee')}
        out['power'].append({**base, 'm': m, 'clusters': I, 'sizes': spread(I, S), 'v': var(I), 'df': by, 'by': {t: power(delta, var(I), alpha, d) for t, d in by.items()}})
        for test in ('z', 't', 'gee'):
            n = S
            while n <= 2000:
                df = degrees(test, n, n * cells, T)
                if (df is None or df > 0) and power(delta, var(n), alpha, df) >= target:
                    break
                n += 1
            out['clusters'].append({**base, 'm': m, 'power': target, 'test': test, 'clusters': n if n <= 2000 else None})
        test = ('z', 't')[(j + h) % 2]
        I2 = S * (6 if j % 2 else 2)
        far = mean_variance(X, spread(I2, S), between, 1e-14, cac, 0.0, fade)
        d2 = degrees(test, I2, I2 * cells, T)
        lim = power(delta, far, alpha, d2)
        need = None
        if lim > target + 1e-6:
            hi = 1
            while power(delta, var(I2, unit / hi), alpha, d2) < target:
                hi *= 2
            lo = hi // 2
            while hi - lo > 1:
                mid = (lo + hi) // 2
                lo, hi = (lo, mid) if power(delta, var(I2, unit / mid), alpha, d2) >= target else (mid, hi)
            need = hi
        out['people'].append({**base, 'clusters': I2, 'power': target, 'test': test, 'm': need, 'limit': lim})
        # the smallest effect in the same direction with the target power
        sign = 1 if delta > 0 else -1
        def gap_at(d):
            q = dict(o)
            if o['kind'] == 'prop': q['p1'] = o['p0'] + sign * d
            elif o['kind'] == 'mean': q['diff'] = sign * d
            else: q['r1'] = o['r0'] + sign * d
            dd, b2, u2 = model(q)
            return power(dd, mean_variance(X, spread(I, S), b2, u2 / m, cac, iac, fade), alpha, by[test]) - target
        top = {'prop': (1 - o['p0'] if sign > 0 else o['p0']) if o['kind'] == 'prop' else 0, 'mean': 1e3 * o.get('sd', 0), 'rate': o.get('r0', 0) * (50 if sign > 0 else 1)}[o['kind']] * (1 - 1e-9)
        found = brentq(gap_at, 1e-9 * top, top, xtol=1e-13, rtol=1e-13) if gap_at(top) > 0 else None
        out['detect'].append({**base, 'm': m, 'clusters': I, 'power': target, 'test': test, 'effect': None if found is None else sign * found})

# rates that vary so much from cluster to cluster that no rise can be detected
for I in (3, 4):
    X = rows_of(3, 1, 1, 0)
    def reach(r1):
        dd, b2, u2 = model({'kind': 'rate', 'r0': 0.02, 'r1': r1, 'k': 1.2})
        return power(dd, mean_variance(X, spread(I, 3), b2, u2 / 1000, 0.2), 0.05)
    top = max(reach(0.02 * f) for f in np.geomspace(1.001, 1e6, 400))
    assert top < 0.8
    out['detect'].append({'outcome': {'kind': 'rate', 'r0': 0.02, 'r1': 0.03, 'k': 1.2}, 'steps': 3, 'before': 1, 'per': 1, 'gap': 0, 'cac': 0.2, 'iac': 0.0, 'fade': False, 'alpha': 0.05, 'm': 1000, 'clusters': I, 'power': 0.8, 'test': 'z', 'effect': None})


def tidy(x):
    if isinstance(x, dict):
        return {k: tidy(v) for k, v in x.items()}
    if isinstance(x, list):
        return [tidy(v) for v in x]
    return None if isinstance(x, float) and np.isnan(x) else x


path = Path(__file__).resolve().parents[2] / 'tests' / 'ref' / 'stepped.json'
path.write_text(json.dumps(tidy(out), indent=1) + '\n')
print({k: len(v) for k, v in out.items()}, 'people not reachable:', sum(x['m'] is None for x in out['people']), 'effects not detectable:', sum(x['effect'] is None for x in out['detect']), 'clusters:', [x['clusters'] for x in out['clusters']][:20])
