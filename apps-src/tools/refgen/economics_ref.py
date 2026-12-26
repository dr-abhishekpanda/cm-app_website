"""Reference values for engine/economics.js, worked out by other routes: yearly costs with exact fractions
and a loan schedule; the frontier from the range of thresholds at which each option has the highest net
benefit; trials with scipy's Welch test on each person's net benefit, and the limits of the ratio as the
roots of its p-value; DALYs and QALYs by numerical integration; a bootstrap with numpy.
Needs numpy and scipy.   python3 tools/refgen/economics_ref.py [folder with the two articles' tables]

The disability weights are read from the tables of Nomura 2021 (Popul Health Metr 19:21, which prints the
2013 weights) and Salomon 2012 (Lancet 380:2129), saved as text; without them the old values are kept."""
import json
import math
import os
import re
import sys
from fractions import Fraction as F

import numpy as np
from scipy import integrate, optimize, stats

rng = np.random.default_rng(20261226)
out = {}
here = os.path.dirname(os.path.abspath(__file__))
target = os.path.join(here, "..", "..", "tests", "ref", "economics.json")


def pick(xs):
    return xs[int(rng.integers(len(xs)))]


# ---------------------------------------------------------------- the cost of a service
def annual(price, r, n):
    """The equal payment at the end of each year that clears a loan of this price, by bisection on the balance."""
    lo, hi = F(0), F(price) * (1 + r) + 1
    for _ in range(90):
        mid = (lo + hi) / 2
        left = F(price)
        for _ in range(n):
            left = left * (1 + r) - mid
        lo, hi = (mid, hi) if left > 0 else (lo, mid)
        lo, hi = lo.limit_denominator(10 ** 24), hi.limit_denominator(10 ** 24)
    return (lo + hi) / 2


out["annual"] = [[p, str(r), n, float(annual(p, F(r), n))] for p, r, n in
                 [(100000, "3/100", 5), (1500000, "3/100", 8), (2500000, "3/100", 30), (45000, "1/20", 3), (7000000, "1/10", 60), (900, "3/200", 1)]]
KINDS = ["staff", "supply", "capital", "overhead", "patient"]
costs = []
for _ in range(40):
    rate = pick([0, 3, 5, 10])
    r = F(rate, 100)
    lines, total = [], {k: F(0) for k in KINDS}
    for _ in range(int(rng.integers(1, 12))):
        kind = pick(KINDS)
        qty, price, share = int(rng.integers(1, 400)), F(int(rng.integers(50, 900000)), 100), int(rng.integers(1, 101))
        life = int(rng.integers(1, 21))
        amount = qty * price * F(share, 100)
        if kind == "capital":
            amount = amount * r / (1 - (1 + r) ** -life) if r else amount / life
        total[kind] += amount
        lines.append({"kind": kind, "name": "x", "qty": str(qty), "price": f"{float(price):.2f}", "share": str(share), "life": str(life)})
    served = int(rng.integers(1, 20000))
    both = bool(rng.integers(2))
    whole = sum(v for k, v in total.items() if both or k != "patient")
    fixed = sum(total[k] for k in ("staff", "capital", "overhead"))
    moves = whole - fixed
    costs.append({"in": {"rate": str(rate), "served": str(served), "view": "both" if both else "payer", "lines": lines}, "total": float(whole), "unit": float(whole / served),
                  "kinds": {k: float(v) for k, v in total.items()}, "fewer": float((fixed + moves * F(3, 4)) / (served * F(3, 4)))})
out["costs"] = costs

# ---------------------------------------------------------------- the frontier
sets = []
for i in range(300):
    n = int(rng.integers(2, 9))
    small = i % 3 == 0  # a coarse grid, for ties, equal costs and points in line
    cost = [int(rng.integers(0, 6)) * 100 if small else int(rng.integers(100, 9000)) for _ in range(n)]
    eff = [F(int(rng.integers(0, 6)), 10) if small else F(int(rng.integers(0, 2000)), 1000) for _ in range(n)]
    fewer = bool(rng.integers(2))
    if i % 3 == 1:  # dearer options that do more, with falling returns, for long frontiers
        eff = [F(round((c ** 0.5) * 10 + float(rng.normal(0, 25))), 1000) for c in cost]
        eff = [F(3, 1) - x for x in eff] if fewer else eff
    e = [-x if fewer else x for x in eff]
    front = []
    for a in range(n):
        if any(cost[b] == cost[a] and e[b] == e[a] for b in range(a)):
            continue  # the same as an earlier option
        lo, hi = F(0), None
        ok = True
        for b in range(n):
            if e[a] > e[b]:
                lo = max(lo, F(cost[a] - cost[b]) / (e[a] - e[b]))
            elif e[a] < e[b]:
                top = F(cost[b] - cost[a]) / (e[b] - e[a])
                hi = top if hi is None else min(hi, top)
            elif cost[b] < cost[a]:
                ok = False
        if ok and (hi is None or (lo <= hi and hi > 0)):
            front.append((lo, a))
    front.sort(key=lambda t: (e[t[1]], t[0]))
    k = F(int(rng.integers(0, 20000)))
    best = max(k * e[a] - cost[a] for a in range(n))
    sets.append({"options": [[cost[a], str(float(eff[a]))] for a in range(n)], "fewer": fewer, "front": [a for _, a in front], "icer": [None if j == 0 else float(lo) for j, (lo, _) in enumerate(front)], "wtp": float(k), "best": float(best)})
out["frontier"] = sets

# ---------------------------------------------------------------- costs and effects of a trial
trials = []
for i in range(24):
    na, nb = int(rng.integers(12, 160)), int(rng.integers(12, 160))
    fewer = i % 4 == 3
    def arm(n, m, e, s):
        z = rng.normal(size=n)
        c = np.round(np.exp(np.log(m) + 0.6 * z))
        x = np.round(e + s * (0.4 * z * (1 if i % 2 else -1) + rng.normal(size=n)), 3)
        return c, x
    ca, ea = arm(na, float(rng.uniform(800, 5000)), float(rng.uniform(0.5, 0.9)), 0.15)
    cb, eb = arm(nb, float(rng.uniform(800, 5000)), float(rng.uniform(0.5, 0.9)), 0.12)
    s = -1 if fewer else 1
    test = lambda k: stats.ttest_ind(k * s * ea - ca, k * s * eb - cb, equal_var=False)
    net = []
    for k in (0.0, 2500.0, 20000.0, 212307.0):
        t = test(k)
        ci = t.confidence_interval(0.95)
        net.append([k, float((k * s * ea - ca).mean() - (k * s * eb - cb).mean()), float(ci.low), float(ci.high), float(t.df), float(stats.ttest_ind(k * s * ea - ca, k * s * eb - cb, equal_var=False, alternative="less").pvalue)])
    te = stats.ttest_ind(ea, eb, equal_var=False)
    limits = None
    if te.pvalue < 0.05:
        icer = (ca.mean() - cb.mean()) / (s * (ea.mean() - eb.mean()))
        g = lambda k: test(k).pvalue - 0.05
        limits = []
        for side in (-1, 1):
            w = max(abs(icer), 1.0) * 1e-3
            while g(icer + side * w) > 0:
                w *= 1.3
            limits.append(float(optimize.brentq(g, icer, icer + side * w, xtol=1e-10, rtol=1e-14)))
    tc, tw = stats.ttest_ind(ca, cb, equal_var=False).confidence_interval(0.95), te.confidence_interval(0.95)
    # The same arm from its summary numbers.
    summary = [{"n": len(c), "mc": float(c.mean()), "sc": float(c.std(ddof=1)), "me": float(x.mean()), "se": float(x.std(ddof=1)), "r": float(np.corrcoef(c, x)[0, 1])} for c, x in ((ca, ea), (cb, eb))]
    trials.append({"a": {"c": ca.tolist(), "e": ea.tolist()}, "b": {"c": cb.tolist(), "e": eb.tolist()}, "fewer": fewer, "summary": summary, "net": net, "limits": limits, "cost": [float(tc.low), float(tc.high)], "effect": sorted([float(s * tw.low), float(s * tw.high)])})
out["trials"] = trials
t = trials[0]
ca, ea, cb, eb = (np.array(x) for x in (t["a"]["c"], t["a"]["e"], t["b"]["c"], t["b"]["e"]))
B = 100000
ia, ib = rng.integers(len(ca), size=(B, len(ca))), rng.integers(len(cb), size=(B, len(cb)))
dc, de = ca[ia].mean(axis=1) - cb[ib].mean(axis=1), ea[ia].mean(axis=1) - eb[ib].mean(axis=1)
out["boot"] = {"share": [[k, float((k * de - dc > 0).mean())] for k in (2500.0, 20000.0, 212307.0)], "se": [float(dc.std()), float(de.std())],
               "quarters": {"better": float(((de >= 0) & (dc <= 0)).mean()), "dearer": float(((de >= 0) & (dc > 0)).mean()), "cheaper": float(((de < 0) & (dc < 0)).mean()), "worse": float(((de < 0) & (dc >= 0)).mean())}}

# ---------------------------------------------------------------- DALYs and QALYs
daly = []
for L in (0.02, 1.0, 7.5, 30.0, 61.4, 80.0, 86.0):
    for a in (0.0, 0.5, 10.0, 25.0, 60.0):
        for r in (0.0, 0.03, 0.05):
            whole = integrate.quad(lambda x: math.exp(-r * x), 0, L, epsabs=1e-13, epsrel=1e-13)[0]
            aged = integrate.quad(lambda x: 0.1658 * x * math.exp(-0.04 * x) * math.exp(-r * (x - a)), a, a + L, epsabs=1e-13, epsrel=1e-13)[0]
            daly.append([L, a, r, whole, aged])
out["daly"] = daly
qaly = []
for _ in range(30):
    n = int(rng.integers(2, 8))
    months = [0] + sorted(int(x) for x in rng.choice(np.arange(1, 72), size=n - 1, replace=False))
    u = [round(float(x), 3) for x in rng.uniform(-0.2, 1, size=n)]
    r = pick([0.0, 0.03, 0.05])
    f = lambda m: np.interp(m, months, u) / 12 / (1 + r) ** math.floor(m / 12)
    cuts = sorted(set(months) | set(range(0, months[-1] + 1, 12)))
    whole = sum(integrate.quad(f, lo + 1e-12, hi - 1e-12, epsabs=1e-13, epsrel=1e-13)[0] for lo, hi in zip(cuts, cuts[1:]))
    qaly.append([months, u, r, whole])
out["qaly"] = qaly

# ---------------------------------------------------------------- disability weights and norms, from the articles
old = json.load(open(target)) if os.path.exists(target) else {}
folder = sys.argv[1] if len(sys.argv) > 1 else None
if folder:
    num = lambda s: float(s.replace("\u00b7", "."))
    plain = lambda s: s.strip().replace("\u2019", "'").replace("\u2013", "-").replace("\u201c", '"').replace("\u201d", '"')
    w = {}
    text = open(os.path.join(folder, "dw1.txt")).read()
    for line in text[text.index("Table 2 Estimated Japanese"):].split("\n"):
        f = line.split("\t")
        m = re.match(r"^\s*([\d.\u00b7]+)\s*\(", f[3]) if len(f) > 3 else None
        if m and f[0].strip().isdigit():
            w[f[0].strip()] = [plain(f[1]), num(m.group(1))]
    text = open(os.path.join(folder, "dw0.txt")).read()
    k = 0
    for line in text[text.index("Table 2: Disability weights for 220"):].split("\n"):
        f = line.split("\t")
        m = re.match(r"^\s*([\d.\u00b7]+)\s*\(", f[1]) if len(f) > 1 else None
        if m:
            k += 1
            w[f"g{k}"] = [plain(f[0]), num(m.group(1))]
    out["weights"] = w
else:
    out["weights"] = old.get("weights", {})

json.dump(out, open(target, "w"), separators=(",", ":"), ensure_ascii=False)
print({k: len(v) for k, v in out.items()}, os.path.getsize(target), "bytes")
