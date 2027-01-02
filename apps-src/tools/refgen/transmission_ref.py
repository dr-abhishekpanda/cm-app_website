#!/usr/bin/env python3
"""Reference values for engine/transmission.js, from programs that share nothing with it: the SEIR model by SciPy's LSODA at tight
tolerances, the final size and the chance of no outbreak by bisection (and by simulation as a check, printed only), growth by
statsmodels' Poisson GLM.

    python3 -I tools/refgen/transmission_ref.py > tests/ref/transmission.json      (needs numpy, scipy, statsmodels)
"""
import json
import sys

import numpy as np
import statsmodels.api as sm
from scipy.integrate import solve_ivp
from scipy.optimize import bisect
from scipy import stats

out = {'source': 'SciPy solve_ivp (LSODA, rtol 1e-11), scipy.optimize.bisect, statsmodels GLM Poisson', 'size': [], 'none': [], 'seir': [], 'growth': []}

for R in [1.05, 1.28, 1.5, 2, 2.5, 3.28, 5, 8.2, 15]:
    out['size'].append([R, bisect(lambda z: z - 1 + np.exp(-R * z), 1 - 1 / R, 1, xtol=1e-14)])

for R, seeds, k in [(1.5, 1, 1), (1.5, 3, 1), (2.5, 1, 0.1), (2.5, 1, 0.5), (3, 5, 0.16), (2, 1, None), (15, 2, 0.23), (1.2, 10, 0.3)]:
    gen = (lambda q: np.exp(-R * (1 - q))) if k is None else (lambda q: (1 + R * (1 - q) / k) ** -k)
    q = bisect(lambda x: gen(x) - x, 0, 1 - 1e-9, xtol=1e-14)
    out['none'].append([R, seeds, k, q ** seeds])
    if k is not None and seeds == 1:  # a branching process, simulated
        rng, dead = np.random.default_rng(1), 0
        for _ in range(20000):
            x = 1
            while 0 < x < 400:
                x = rng.negative_binomial(k * x, k / (k + R))
            dead += x == 0
        print(f'R {R}, k {k}: {q:.4f}, simulated {dead / 20000:.4f}', file=sys.stderr)


def seir(c):
    """Integrate piece by piece, so that the solver never steps over the day on which a measure begins or ends."""
    n, r0, L, D = c['n'], c['r0'], c['latent'], c['infectious']
    m, seeds = c.get('measure'), c.get('seeds', 1)
    S0 = n * (1 - c.get('immune', 0)) - seeds
    y = [S0, seeds] if L == 0 else [S0, 0, seeds]

    def rhs(beta):
        if L == 0:
            return lambda t, v: [-beta * v[0] * v[1] / n, beta * v[0] * v[1] / n - v[1] / D]
        return lambda t, v: [-beta * v[0] * v[2] / n, beta * v[0] * v[2] / n - v[1] / L, v[1] / L - v[2] / D]
    rows, day = [[S0, 0, seeds]], 0
    while day < c.get('most', 1095):
        v = rows[-1]
        if v[1] + v[2] < 0.5:
            break
        on = m and day >= m['from'] and not (m.get('to') is not None and day >= m['to'])
        beta = r0 / D * (1 - m['cut'] if on else 1)
        res = solve_ivp(rhs(beta), (day, day + 1), y, method='LSODA', rtol=1e-11, atol=1e-9)
        y = res.y[:, -1]
        day += 1
        rows.append([y[0], 0 if L == 0 else y[1], y[1] if L == 0 else y[2]])
    S = np.array([r[0] for r in rows])
    new, ill = -np.diff(S), np.array([r[2] for r in rows])
    return {'days': day, 'infected': S0 + seeds - S[-1], 'peakDay': int(np.argmax(new)) + 1, 'peak': new.max(), 'illDay': int(np.argmax(ill)), 'ill': ill.max(),
            'total': [float(S0 + seeds - S[i]) for i in range(0, len(S), max(1, len(S) // 12))], 'every': max(1, len(S) // 12)}


cases = [
    dict(n=1000, r0=2, latent=0, infectious=5), dict(n=10000, r0=2.5, latent=3, infectious=4, seeds=5), dict(n=100000, r0=1.28, latent=1.5, infectious=2, seeds=10),
    dict(n=2000, r0=15, latent=9, infectious=5, immune=0.85), dict(n=2000, r0=15, latent=9, infectious=5, immune=0.95), dict(n=50000, r0=3, latent=2, infectious=3, seeds=3, measure={'from': 20, 'cut': 0.5}),
    dict(n=50000, r0=3, latent=2, infectious=3, seeds=3, measure={'from': 20, 'to': 50, 'cut': 0.7}), dict(n=2000000, r0=8.2, latent=1.5, infectious=2, seeds=20, immune=0.3, measure={'from': 7, 'to': 28, 'cut': 0.4}),
    dict(n=500, r0=0.8, latent=2, infectious=4, seeds=3), dict(n=300, r0=18, latent=0, infectious=0.5, seeds=1), dict(n=100000, r0=1.1, latent=10, infectious=10, seeds=50, most=400),
]
for c in cases:
    out['seir'].append({'in': c, 'out': seir(c)})

rng = np.random.default_rng(7)
series = [([2, 3, 5, 8, 12, 20, 31], 1), ([1, 0, 2, 3, 2, 6, 9, 11, 19, 24], 1), ([40, 33, 30, 21, 18, 11, 9], 7), ([5, 9, 4, 8, 6, 7, 5, 9], 1), ([0, 0, 1, 2, 30, 4, 80], 1), ([3, 250, 9000], 1),
          ([int(v) for v in rng.poisson(6 * np.exp(0.12 * np.arange(21)))], 1), ([int(v) for v in rng.negative_binomial(3, 3 / (3 + 20 * np.exp(-0.05 * np.arange(15))))], 1)]
for y, step in series:
    t = np.arange(len(y)) * step
    fit = sm.GLM(np.array(y), sm.add_constant(t), family=sm.families.Poisson()).fit(tol=1e-14, maxiter=300)
    phi = fit.pearson_chi2 / (len(y) - 2)
    se = np.sqrt(fit.cov_params()[1][1] * max(1, phi))
    q = stats.t.isf(0.025, len(y) - 2)
    out['growth'].append({'y': y, 'step': step, 'r': fit.params[1], 'se': se, 'phi': phi, 'ci': [fit.params[1] - q * se, fit.params[1] + q * se], 'last': float(fit.fittedvalues[-1])})
print(json.dumps(out, indent=1))
