#!/usr/bin/env python3
"""Independent answers to the calculated practice questions (needs numpy and scipy).

    node tools/refgen/practice_input.mjs | python3 -I tools/refgen/practice_ref.py > tests/ref/practice.json

The app sends only the numbers printed in each question; every answer here is worked out again with SciPy
or from the definition, without a look at the app's own formula. The script stops at a question it does not know."""
import json
import math
import sys

import numpy as np
from scipy import stats

ANSWER = {}


def answers(bank):
    def add(f):
        ANSWER[f"{bank}:{f.__name__.replace('_', '-')}"] = f
        return f
    return add


# ------------------------------------------------------------ describing data
d = answers('describe')


@d
def mean(x): return np.mean(x)
@d
def median(x): return np.median(x)
@d
def percent(k, n): return 100 * k / n
@d
def points(a, b): return b - a
@d
def iqr(q1, q3): return q3 - q1
@d
def se(s, n): return math.sqrt(s * s / n)
@d
def ci_mean(n, m, s): return stats.t.interval(0.95, n - 1, loc=m, scale=s / math.sqrt(n))[0]
@d
def below(m, s, x): return 100 * stats.norm.cdf(x, m, s)
@d
def ref_range(m, s): return m + 1.96 * s
@d
def z(m, s, x): return (x - m) / s
@d
def weighted(n1, m1, n2, m2): return np.average([m1, m2], weights=[n1, n2])
@d
def cv(m, s): return 100 * s / m
@d
def gmean(x): return stats.gmean(x)
@d
def sd_from_ci(n, lo, hi): return math.sqrt(n) * (hi - lo) / 3.92
@d
def sd_from_iqr(q1, q3): return (q3 - q1) / (stats.norm.ppf(0.75) - stats.norm.ppf(0.25))
@d
def pooled(n1, s1, n2, s2): return math.sqrt(np.average([s1 ** 2, s2 ** 2], weights=[n1 - 1, n2 - 1]))
@d
def sd_change(s1, s2, r):
    cov = np.array([[s1 ** 2, r * s1 * s2], [r * s1 * s2, s2 ** 2]]); w = np.array([-1, 1])
    return math.sqrt(w @ cov @ w)
@d
def log_ratio(a, b): return 10 ** a / 10 ** b


# ------------------------------------------------------------------ p-values
d = answers('p-values')


@d
def df_table(r, c): return stats.chi2_contingency(np.arange(1, r * c + 1).reshape(r, c), correction=False).dof
@d
def df_t(paired, n1, n2):
    if paired:
        return n1 - 1
    return stats.ttest_ind(np.arange(n1), np.arange(n2)).df
@d
def paired_p(t, df): return 2 * stats.t.sf(t, df)
@d
def chi_p(x, df): return stats.chi2.sf(x, df)
@d
def f_p(F, d1, d2): return stats.f.sf(F, d1, d2)
@d
def z_p(z): return 2 * stats.norm.sf(z)
@d
def crit_t(a, df): return stats.t.ppf(1 - a / 2, df)
@d
def family(k): return 100 * stats.binom.sf(0, k, 0.05)
@d
def bonferroni(k, p): return min(1.0, k * p)
@d
def holm(p, at):
    order = np.argsort(p); adj = np.empty(len(p)); top = 0.0
    for rank, i in enumerate(order):
        top = max(top, min(1.0, (len(p) - rank) * p[i])); adj[i] = top
    return adj[at]
@d
def false_share(prior, power):
    h = prior / 100; true = h * power / 100; false = (1 - h) * 0.05
    return 100 * false / (true + false)
@d
def p_from_ci(est, lo, hi):
    s = (math.log(hi) - math.log(lo)) / (2 * 1.96)
    return 2 * stats.norm.sf(abs(math.log(est)) / s)
@d
def two_estimates(a, b, sa, sb): return (a - b) / math.sqrt(sa ** 2 + sb ** 2)


# --------------------------------------------------------- choosing a test
d = answers('tests')


@d
def expected(a, b, c, e): return stats.contingency.expected_freq(np.array([[a, b], [c, e]]))[0, 0]
@d
def chi(a, b, c, e): return stats.chi2_contingency(np.array([[a, b], [c, e]]), correction=False).statistic
@d
def r_square(r): return round(100 * r * r)
@d
def t_value(n1, n2, m1, m2, s1, s2): return stats.ttest_ind_from_stats(m1, s1, n1, m2, s2, n2, equal_var=False).statistic
@d
def cohen(diff, s1, s2): return diff / math.sqrt((s1 * s1 + s2 * s2) / 2)
@d
def pairs(k): return math.comb(k, 2)
@d
def mcnemar(b, c): return stats.chisquare([b, c]).statistic
@d
def f_table(k, n, ssb, ssw): return (ssb / (k - 1)) / (ssw / (n - k))
@d
def eta(ssb, ssw): return 100 * ssb / (ssb + ssw)
@d
def superiority(n1, n2, U): return U / (n1 * n2)
@d
def welch_df(n1, n2, s1, s2): return stats.ttest_ind_from_stats(1, s1, n1, 0, s2, n2, equal_var=False).df if hasattr(stats.ttest_ind_from_stats(1, s1, n1, 0, s2, n2, equal_var=False), 'df') else welch(n1, n2, s1, s2)
def welch(n1, n2, s1, s2):
    a, b = s1 ** 2 / n1, s2 ** 2 / n2
    return 1 / ((a / (a + b)) ** 2 / (n1 - 1) + (b / (a + b)) ** 2 / (n2 - 1))
@d
def r_interval(n, r): return math.tanh(math.atanh(r) - 1.96 / math.sqrt(n - 3))


# ------------------------------------------------------ sample size and power
# The questions fix z at 1.96 and 0.84, as printed tables do.
d = answers('sample-size')
ZA, ZB = 1.96, 0.84


def up(x): return math.ceil(x - 1e-9)


@d
def prevalence(p, L): return up(ZA ** 2 * (p / 100) * (1 - p / 100) / (L / 100) ** 2)
@d
def refusals(n, r): return up(n / (1 - r / 100))
@d
def halve(p, L): return prevalence(p, L)
@d
def margin(n, p): return 100 * ZA * math.sqrt((p / 100) * (1 - p / 100) / n)
@d
def relative(p, L): return prevalence(p, L)
@d
def deff(m, icc): return 1 + (m - 1) * icc
@d
def cluster_survey(n, de, r): return up(n * de / (1 - r / 100))
@d
def effective(k, m, icc):
    # The variance of the mean of all people, from the correlation matrix of one village
    c = np.full((m, m), icc); np.fill_diagonal(c, 1.0)
    return 1 / (c.sum() / m ** 2 / k)
@d
def two_means(sd, diff): return up((ZA + ZB) ** 2 * (sd ** 2 + sd ** 2) / diff ** 2)
@d
def two_props(p1, p2):
    a, b = p1 / 100, p2 / 100
    return up((ZA + ZB) ** 2 * (a * (1 - a) + b * (1 - b)) / (a - b) ** 2)
@d
def finite(N, n0): return up(n0 * N / (N + n0 - 1))
@d
def sensitivity(se, L, prev): return up(ZA ** 2 * (se / 100) * (1 - se / 100) / (L / 100) ** 2 / (prev / 100))
@d
def paired(s, r, diff):
    v = np.array([-1, 1]) @ np.array([[s * s, r * s * s], [r * s * s, s * s]]) @ np.array([-1, 1])
    return up((ZA + ZB) ** 2 * v / diff ** 2)
@d
def or_to_p(p0, **k):
    odds = p0 / (100 - p0) * k['or']
    return 100 * odds / (1 + odds)
@d
def events(hr): return up((ZA + ZB) ** 2 / (0.25 * math.log(hr) ** 2))
@d
def villages(n, m, icc): return up(n * (1 + (m - 1) * icc) / m)
@d
def controls(n, r):
    # Equal information: 1/n1 + 1/(r n1) = 2/n
    return up((1 + 1 / r) / (2 / n))
@d
def non_inferiority(p, m): return up((ZA + ZB) ** 2 * 2 * (p / 100) * (1 - p / 100) / (m / 100) ** 2)


if __name__ == '__main__':
    out = []
    for c in json.load(sys.stdin):
        f = ANSWER.get(f"{c['bank']}:{c['item']}")
        if f is None:
            sys.exit(f"No independent answer for {c['bank']}:{c['item']}")
        out.append({'bank': c['bank'], 'item': c['item'], 'seed': c['seed'], 'answer': float(f(**c['given']))})
    print('{"made": "scipy %s", "cases": [\n%s\n]}' % (__import__('scipy').__version__, ',\n'.join(json.dumps(x) for x in out)))
