#!/usr/bin/env python3
"""Independent answers to the calculated practice questions (needs numpy and scipy).

    node tools/refgen/practice_input.mjs | python3 -I tools/refgen/practice_ref.py > tests/ref/practice.json

The app sends only the numbers printed in each question; every answer here is worked out again with SciPy
or from the definition, without a look at the app's own formula. The script stops at a question it does not know."""
import json
import math
import sys
from fractions import Fraction

import numpy as np
from scipy import stats
from scipy.integrate import trapezoid
from scipy.optimize import brentq

ANSWER = {}


def answers(bank):
    """Files the functions that follow under their bank. Two banks may use one name, so no answer calls another: helpers stand alone."""
    def add(f):
        ANSWER[f"{bank}:{f.__name__.replace('_', '-')}"] = f
        return None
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
def survey_n(p, L): return up(ZA ** 2 * (p / 100) * (1 - p / 100) / (L / 100) ** 2)


@d
def prevalence(p, L): return survey_n(p, L)
@d
def refusals(n, r): return up(n / (1 - r / 100))
@d
def halve(p, L): return survey_n(p, L)
@d
def margin(n, p): return 100 * ZA * math.sqrt((p / 100) * (1 - p / 100) / n)
@d
def relative(p, L): return survey_n(p, L)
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


# ------------------------------------------ frequency, association and impact
d = answers('measures')


@d
def prevalence(x, n): return 1000 * x / n
@d
def incidence(fresh, n): return 1000 * fresh / n
@d
def relative_risk(a, b, c, e): return stats.contingency.relative_risk(a, a + b, c, c + e).relative_risk
@d
def odds_ratio(a, b, c, d): return stats.contingency.odds_ratio([[a, b], [c, d]], kind='sample').statistic
@d
def attributable(a, n1, c, n0): return 100 * (a / n1 - c / n0)
@d
def nnt(p0, p1): return math.ceil(1 / ((p0 - p1) / 100) - 1e-9)
@d
def fatality(deaths, cases): return 100 * deaths / cases
@d
def person_time(x, t): return 100 * x / math.fsum(t)
@d
def rate_ratio(a, t1, c, t0): return (a / t1) / (c / t0)
@d
def paf(pe, rr):
    # Share of the cases that would not arise if the exposed had the risk of the others
    p = pe / 100; crude = p * rr + (1 - p)
    return 100 * (crude - 1) / crude
@d
def af_exposed(rr): return 100 * (1 - 1 / rr)
@d
def or_to_rr(p0, **k):
    o = p0 / (100 - p0) * k['or']
    return (o / (1 + o)) / (p0 / 100)
@d
def pool(inc, months): return inc * months / 12
@d
def matched(f, g): return f / g
@d
def rr_limits(a, n1, c, n0): return math.exp(math.log((a / n1) / (c / n0)) - 1.96 * math.sqrt((1 - a / n1) / a + (1 - c / n0) / c))
@d
def or_limits(a, b, c, d): return math.exp(math.log(a) + math.log(d) - math.log(b) - math.log(c) + 1.96 * math.sqrt(sum(1 / x for x in (a, b, c, d))))
@d
def rate_to_risk(r, y): return 100 * stats.expon(scale=1000 / r).cdf(y)
@d
def miettinen(pc, rr): return pc * (1 - 1 / rr)


# -------------------------------------------- confounding and standardisation
d = answers('stratified')


@d
def crude_rate(n1, r1, n2, r2): return np.average([r1, r2], weights=[n1, n2])
@d
def direct(w, r1, r2): return np.average([r1, r2], weights=[w, 100 - w])
@d
def expected(n1, r1, n2, r2, y): return y * np.dot([n1, n2], [r1 / 1000, r2 / 1000])
@d
def smr(o, e): return 100 * o / e
@d
def mh(s):
    from statsmodels.stats.contingency_tables import StratifiedTable
    return StratifiedTable([np.array([[x['a'], x['b']], [x['c'], x['d']]], dtype=float) for x in s]).oddsratio_pooled
@d
def change(crude, adj): return 100 * (crude / adj - 1)
@d
def direct_three(w, r): return np.average(r, weights=w)
@d
def e_value(rr): return rr + math.sqrt(rr * rr - rr)
@d
def smr_limit(o, e): return 100 * stats.gamma.ppf(0.025, o) / e


# ------------------------------------------------------- diagnostic accuracy
d = answers('diagnostic')


def four(tp, fp, fn, tn, k):
    return 100 * {'se': tp / (tp + fn), 'sp': tn / (tn + fp), 'ppv': tp / (tp + fp), 'npv': tn / (tn + fn)}[k]


@d
def accuracy(tp, fp, fn, tn, D, H, k): return four(tp, fp, fn, tn, k)
@d
def predictive(tp, fp, fn, tn, D, H, k): return four(tp, fp, fn, tn, k)
@d
def false_alarms(N, p, sp): return N * (1 - p / 100) * (1 - sp / 100)
@d
def missed(D, se): return D * (1 - se / 100)
def bayes_ppv(se, sp, p): return p * se / (p * se + (1 - p) * (1 - sp))
@d
def bayes(se, sp, p): return 100 * bayes_ppv(se / 100, sp / 100, p / 100)
@d
def lr_plus(se, sp): return (se / 100) / (1 - sp / 100)
@d
def lr_minus(se, sp): return (1 - se / 100) / (sp / 100)
@d
def post_test(p, lr): p /= 100; return 100 * p * lr / (p * lr + 1 - p)
@d
def dor(se, sp): return (se / (100 - se)) * (sp / (100 - sp))
@d
def chain(p, l1, l2): p /= 100; return 100 * p * l1 * l2 / (p * l1 * l2 + 1 - p)
@d
def net_benefit(n, tp, fp, pt): return (tp - fp * (pt / 100) / (1 - pt / 100)) / n
@d
def threshold(r): return round(100 / (1 + r))


# ------------------------------------------------ what epidemiology is for
d = answers('epidemiology')


@d
def times(a, na, b, nb): return stats.contingency.relative_risk(b, nb, a, na).relative_risk
@d
def hidden(n, known): return float(Fraction(n - known, known))
@d
def cut_deaths(s): return -100 * math.expm1(-s * math.log(2) / 20)
@d
def low_risk_share(hi, r1, lo, r0): return 100 * float(Fraction(lo * r0, lo * r0 + hi * r1))
@d
def high_risk_gain(hi, r1, reach, rrr): return float(Fraction(hi * r1 * reach * rrr, 1000 * 100 * 100))
@d
def controlled(n, ctl): return 100 * ctl / n
@d
def did(a0, a1, b0, b1): return np.diff(np.diff([[a1, a0], [b1, b0]], axis=1), axis=0)[0, 0] * -1
@d
def two_causes(n, a, b): return n - (n - a) - (n - b)
@d
def shift_or_treat(h, reach, s): return -100 * math.expm1(-s * math.log(2) / 20) + h * reach / 100 * math.expm1(-math.log(2) / 2)


# ------------------------------------------------- the spread of infections
d = answers('transmission')


@d
def watch(day, hi): return sum([day, hi])
@d
def sar(n, index, immune, ill): return 100 * float(Fraction(ill, n - index - immune))
@d
def r(r0, im): return r0 * (100 - im) / 100
@d
def generations(r, g): return int(np.prod([r] * g))
@d
def target(pop, cases): return float(Fraction(cases * 10000, pop))
@d
def coverage(r0, prior, e): return 100 * brentq(lambda c: r0 * (1 - prior / 100 - (1 - prior / 100) * c * e / 100) - 1, 0, 5)
@d
def doubling(g): return brentq(lambda t: (1 + g / 100) ** t - 2, 0.1, 100)
@d
def project(n, t, T): return n * 2 ** (t / T)
@d
def cut(r): return 100 * brentq(lambda c: r * (1 - c) - 1, 0, 1)
@d
def ve_contacts(a1, n1, a0, n0): return 100 * (1 - stats.contingency.relative_risk(a1, n1, a0, n0).relative_risk)
@d
def dogs(n, have, e): return brentq(lambda x: have / 100 * n + x * e / 100 - 0.7 * n, 0, n)
@d
def growth_r(T, L, D):
    """The R at which the fastest growing solution of the linear SEIR model grows at ln 2 / T."""
    def rate(R): return max(np.linalg.eigvals(np.array([[-1 / L, R / D], [1 / L, -1 / D]])).real)
    return brentq(lambda R: rate(R) - math.log(2) / T, 1, 200)
@d
def final_r(z): return brentq(lambda R: 1 - math.exp(-R * z / 100) - z / 100, 1e-6, 50)
@d
def takes_off(r, n): return 100 * (1 - stats.binom.pmf(n, n, 1 / r))
@d
def hamlet(r0, c, e): return r0 * (1 - c * e / 1e4)


# ------------------------------------------- sources of health data in India
d = answers('data-sources')


@d
def expected(people, cbr, half): return float(Fraction(people * cbr, 1000) * Fraction(11, 10) * (Fraction(1, 2) if half else 1))
@d
def coverage(people, cbr, got): return 100 * float(Fraction(got * 1000, people * cbr))
@d
def gates(n, a, b, c): return float(np.prod([n, a / 100, b / 100, c / 100]))
@d
def back(seen, a, b): return brentq(lambda x: x * a / 100 * b / 100 - seen, 0, 1e6)
@d
def units(u0, c0, u1, c1): return 100 * (float(Fraction(c1 * u0, u1 * c0)) - 1)
@d
def bill(x, mean): return float(np.mean(x) if mean else np.median(x))
@d
def sentinel(N, p1, p0): return N * p1 / 100 - N * p0 / 100
@d
def swing(p, n, deff): return 100 * 1.96 * np.sqrt(deff) * stats.binom(n, p / 100).std() / n
@d
def chance(n): return 2 * stats.poisson(n).std()
@d
def infants(people, cbr, imr): return float(Fraction(people * cbr * (1000 - imr), 10 ** 6))
@d
def two_lists(a, b, both): return float(Fraction(a * b, both))
@d
def complete(b, both): return 100 * both / b
@d
def projected(old, g, cases): return 1e5 * cases / (old * (100 + g) / 100)


# ---------------------------------------------------- vaccines and screening
d = answers('vaccines')


@d
def ve(a1, n1, a0, n0): return 100 * (1 - stats.contingency.relative_risk(a1, n1, a0, n0).relative_risk)
@d
def herd(r): return 100 * (r - 1) / r
@d
def finds(N, p, se): return N * p / 100 * se / 100
@d
def screening_method(pcv, ppv): return 100 * (1 - (pcv * (100 - ppv)) / ((100 - pcv) * ppv))
@d
def critical(r, e): return 100 * ((r - 1) / r) / (e / 100)
@d
def nnv(ar, ve): return math.ceil(1000 * 100 / (ar * ve) - 1e-9)
@d
def series(s1, s2, par): return 100 * (s1 / 100 + s2 / 100 - s1 * s2 / 1e4) if par else s1 * s2 / 100
@d
def programme_ppv(N, p, se, sp): return N * (p / 100 * se / 100 + (1 - p / 100) * (1 - sp / 100))
@d
def or_ve(a, b, c, d): return 100 * (1 - stats.contingency.odds_ratio([[a, b], [c, d]], kind='sample').statistic)
@d
def indirect(u0, u1, v1, total): return 100 * (1 - (v1 if total else u1) / u0)
@d
def nns(m, rr): return math.ceil(1000 / (m * (1 - rr)) - 1e-9)
@d
def post_serial(p, a, b):
    q = bayes_ppv(a[0] / 100, a[1] / 100, p / 100)
    return 100 * bayes_ppv(b[0] / 100, b[1] / 100, q)


# ---------------------------------------------------------------- outbreaks
d = answers('outbreak')


@d
def attack(x, n): return 100 * x / n
@d
def secondary(h, people, im, s): return 100 * s / (people - h - im)
@d
def median(x): return np.median(x)
@d
def food_ratio(a, ate, c, **k): return stats.contingency.relative_risk(a, ate, c, k['not']).relative_risk
@d
def explained(a, T): return 100 * a / T
@d
def final_size(ar):
    from scipy.optimize import brentq
    z = ar / 100
    return brentq(lambda r: 1 - math.exp(-r * z) - z, 0.5, 20)
@d
def doubling(a, b, t): return t / math.log2(b / a)
@d
def r_now(r0, im): return r0 * (100 - im) / 100


# ------------------------------------------------------------- study designs
d = answers('design-chooser')


@d
def lost(n, f): return 100 * (1 - f / n)
@d
def to_the_mean(m, hi, r): return m + r * (hi - m)


# ---------------------------------------------------------------- regression
d = answers('regression')


@d
def predict(a, b, x): return np.polyval([b, a], x)
@d
def change(b, g): return np.polyval([b, 0], g)
@d
def exp_b(b): return np.exp(b)
@d
def residual(o, p): return o - p
@d
def zero_one(a, b): return np.dot([1, 1], [a, b])
@d
def per_ten(r): return math.exp(10 * math.log(r))
@d
def probability(b0, b1, b2):
    from scipy.special import expit
    return 100 * expit(b0 + b1 + b2)
@d
def limits(b, se, low): return np.exp(np.add(b, np.multiply([-1.96, 1.96], se)))[0 if low else 1]
@d
def events(n, e): return min(e, n - e) // 10
@d
def dummies(k): return np.linalg.matrix_rank(np.column_stack([np.ones(k), np.eye(k)])) - 1
@d
def reference(a, b, g): return (1 if g else b) / a
@d
def units(b, k): return k * b * 1000
@d
def interaction(b1, b2, b3):
    x = np.array([[1, 1, 1], [0, 1, 0]]) @ np.array([b1, b2, b3])   # smoker and non-smoker, both with diabetes
    return math.exp(x[0] - x[1])
@d
def log_outcome(b): return 100 * math.expm1(b)
@d
def adjusted_r2(n, k, r2): return 1 - ((1 - r2) / (n - k - 1)) / (1 / (n - 1))
@d
def complete(k, m): return 100 * stats.binom(k, m / 100).pmf(0)


# --------------------------------------------------------- survival analysis
d = answers('survival')


@d
def product(n, d): return 100 * np.prod([1 - b / a for a, b in zip(n, d)])
@d
def at_risk(n, e, c): return n - (e + c)
@d
def median(t, s): return next(a for a, b in zip(t, s) if b <= 50)
@d
def expected(a, b, k): return stats.hypergeom(a + b, a, k).mean()
@d
def ratio(oa, ea, ob, eb): return (oa * eb) / (ob * ea)
@d
def years(b, k): return math.exp(b) ** k
@d
def from_hr(s, h): return 100 * math.exp(h * math.log(s))
@d
def constant(r, y): return 100 * stats.expon(scale=100 / r).sf(y)
@d
def medians(m, h): return stats.expon(scale=(m / math.log(2)) / h).median()
@d
def incidence(r, m, t):
    from scipy.integrate import quad
    return 100 * quad(lambda u: (r / 100) * math.exp(-(r + m) * u / 100), 0, t)[0]
@d
def events_needed(h): return up(4 * 2.8 ** 2 / math.log(h) ** 2)
@d
def restricted_mean(t1, t2, s1, s2, T):
    from scipy.integrate import quad
    return quad(lambda u: 1 if u < t1 else s1 if u < t2 else s2, 0, T, points=[t1, t2])[0]


# ------------------------------------------------- agreement and reliability
d = answers('agreement')


def rated(a, b, c, d):
    """The table as two lists of readings, 1 for yes."""
    return [1] * (a + b) + [0] * (c + d), [1] * a + [0] * b + [1] * c + [0] * d


@d
def percent(a, b, c, d): x, y = rated(a, b, c, d); return 100 * np.mean(np.equal(x, y))
@d
def chance(a, b, c, d): x, y = rated(a, b, c, d); return 100 * (np.mean(x) * np.mean(y) + (1 - np.mean(x)) * (1 - np.mean(y)))
@d
def kappa(o, e): return (o - e) / (100 - e)
@d
def bias(a, b): return np.mean(np.subtract(b, a))
@d
def kappa_table(a, b, c, d):
    from statsmodels.stats.inter_rater import cohens_kappa
    return cohens_kappa([[a, b], [c, d]], return_results=False)
@d
def limits(m, s, hi): return m + (1.96 if hi else -1.96) * s
@d
def interval(k, se): return np.subtract(k, np.multiply(1.96, se))
@d
def positive(a, b, c, e, pos):
    # The mean of the two conditional agreements, weighted by how often each reader says so (Dice)
    from scipy.spatial.distance import dice
    x, y = rated(a, b, c, e)
    x, y = (x, y) if pos else ([1 - v for v in x], [1 - v for v in y])
    return 100 * (1 - dice(np.array(x, bool), np.array(y, bool)))
@d
def pabak(o): return (o / 100 - 0.5) / 0.5
@d
def more_items(a, f): r = a / (5 - 4 * a); k = 5 * f; return k * r / (1 + (k - 1) * r)   # through the mean correlation of two items
@d
def sem(s, r): return math.sqrt(s * s - r * s * s)
@d
def smallest_change(e): return 1.96 * math.hypot(e, e)
@d
def limit_error(s, n): return math.sqrt(3 * s * s / n)


# ---------------------------------------------------------------- sampling
d = answers('sampling')
@d
def interval(N, n): return np.diff(np.linspace(0, N, n + 1)).mean()
@d
def next(k, s, i): return np.arange(s, s + i * k, k)[-1]
del next   # the built-in one is used above
@d
def share(n, size, N): return stats.hypergeom(N, size, n).mean()
@d
def chance(n, N): return 100 * stats.hypergeom(N, 1, n).pmf(1)
@d
def size_interval(N, m): return np.diff(np.linspace(0, N, m + 1))[0]
@d
def response(n, e, t): return 100 / ((n - e) / t)
@d
def refusers(r, p, q): return np.average([p, q], weights=[r, 100 - r])
@d
def per_cluster(n, f, m): return up(n * f / m)
@d
def weight(m, M, h, H): return 1 / (np.divide(m, M) * np.divide(h, H))
@d
def weighted(w, p, q): return np.average([p, q], weights=[w, 100 - w])
@d
def total_error(n, p, b): return math.hypot(100 * stats.binom(n, p / 100).std() / n, b)

# ------------------------------------------------- trials and operational research
d = answers('trials')
@d
def difference(a, n1, c, n0): return -100 * np.subtract(a / n1, c / n0)
@d
def relative(p1, p0): return -100 * math.expm1(math.log(p1 / p0))
@d
def flow(all, x, r): return (all - (x + r)) // 2
@d
def as_randomised(n, x, a, b): return 100 * np.average([a / (n - x), b / x], weights=[n - x, x])
@d
def many_tests(k): return 100 * stats.binom(k, 0.05).sf(0)
@d
def subgroups(a, b, s, t): return (a - b) / math.hypot(s, t)
@d
def dilution(e, a, b): return e * ((100 - a) / 100 - b / 100)   # difference in the share treated, times the effect

# ------------------------------------------------------- stepped-wedge trials
d = answers('stepped-wedge')
def stairs(s): return np.triu(np.ones((s, s + 1)), 1)   # steps down, periods across
@d
def periods(s): return stairs(s).shape[1]
@d
def first(s, k): return np.argmax(stairs(s)[k - 1]) + 1
@d
def cells(s, c): return np.repeat(stairs(s), c, axis=0).sum()
@d
def both(a1, a2, b1, b2): return np.linalg.solve([[1, 0, 0, 0], [1, 1, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1]], [b1, b2, a1, a2])[3]
@d
def people(s, c, m): return np.full((s * c, s + 1), m).sum()
@d
def trend(s, g): x = stairs(s); y = g * np.tile(np.arange(s + 1), (s, 1)); return y[x == 1].mean() - y[x == 0].mean()

# --------------------------------------------------------- qualitative research
d = answers('qualitative')
@d
def hours(n, m, f): return sum(m * f for _ in range(n)) / 60
@d
def heard(p, n): return 100 * stats.binom(n, p / 100).sf(0)
@d
def new_information(b, x): return 100 * x / b
@d
def how_many(p):
    n = 1
    while stats.binom(n, p / 100).sf(0) < 0.95: n += 1
    return n

# ------------------------------------------------------- costs and effects
d = answers('economics')
@d
def icer(c0, c1, n0, n1): return np.polyfit([n0, n1], [c0, c1], 1)[0]
@d
def unit_cost(f, v, n): return (f + n * v) / n
@d
def qaly_simple(y, u): return trapezoid([u, u], [0, y])
@d
def annual(p, n): return p / round(sum(1.03 ** -t for t in range(1, n + 1)), 2)   # the factor as printed in the question
@d
def discount(x, t): return x * math.exp(-t * math.log(1.03))
@d
def daly(n, dw, y, k, L): return np.dot([k, n], [L, dw * y])
@d
def net_benefit(q, wtp, c): return q * wtp - c
@d
def area(a, b, c): return trapezoid([a, b, c], [0, 0.5, 1])
@d
def chain(c1, c2, e1, e2): return np.polyfit([e1, e2], [c1, c2], 1)[0]
@d
def budget(people, prev, take, c): return people / 1000 * prev * take / 100 * c / 1e5
@d
def stream(x): return np.polyval([x, x, x], 1 / 1.03)


# ------------------------------------------------------ the research question
d = answers('question')
@d
def join(n, p, q, m): return m * np.prod([n, p / 100, q / 100])
@d
def months(need, n, p, q):
    k, had = 0, 0.0
    while had < need - 1e-9: k += 1; had += n * p * q / 1e4
    return k
@d
def events(n, r): return stats.binom(n, r / 100).mean()
@d
def interaction(n): return n * (math.hypot(1, 1) * 2 ** 0.5) ** 2   # half the people in each difference, and two differences

# ------------------------------------------------- searching the literature
d = answers('literature')
@d
def or_count(a, b, both): return len(set(range(a)) | set(range(a - both, a - both + b)))
@d
def sensitivity(all, got): return np.mean([1] * got + [0] * (all - got)) * 100
@d
def precision(n, rel): return 100 / (n / rel)
@d
def to_read(n, rel): return 1 / (rel / n)
@d
def duplicates(a, b, c, out): return sum([a, b, c]) - out
@d
def hours(n, s): return 2 * n * s / 60 / 60
@d
def capture(a, b, both): return a / (both / b)
@d
def missed_by_one(n, s): return stats.binom(n, 1 - s / 100).mean()
@d
def two_readers(s): return 100 * stats.binom(2, s / 100).sf(0)

# ------------------------------------ objectives, hypotheses and variables
d = answers('objectives')
@d
def bmi(w, h): return w * (100 / h) ** 2
@d
def cells(n, a, b, c): return n / np.zeros((a, b, c)).size
@d
def unit(mg): return mg / 18
@d
def both_needed(a, b): return 100 * np.prod([a / 100, b / 100])

# --------------------------------------------------------- questionnaires
d = answers('questionnaire')
@d
def hours(q, s, n): return n * (q * s / 60) / 60
@d
def icvi(N, A): return np.mean([1] * A + [0] * (N - A))
@d
def cvr(ne, N): return 2 * ne / N - 1
@d
def reverse(a, b, c): return sum([a, b, [5, 4, 3, 2, 1][c - 1]])
@d
def prorate(k, miss, got): return got + miss * got / (k - miss)
@d
def difficulty(n, h, l): return 100 * np.mean([h / n, l / n])
@d
def discrimination(n, h, l): return np.subtract(h / n, l / n)
@d
def coin(yes): return 100 * (1 - 2 * (1 - yes / 100))   # every "no" comes from tails and a true no

# --------------------------------------------------------- data management
d = answers('data-management')
@d
def entry_time(n, f, s): return n * (f * s / 60) / 60
@d
def double_entry(n, e): return 100 * e / n
@d
def complete_rows(p, k): return 100 * stats.binom(k, p / 100).pmf(0)
@d
def not_applicable(n, na, miss): return 100 * miss / (n - na)
@d
def mean_fill(obs, sd):
    x = stats.norm.ppf((np.arange(obs) + 0.5) / obs); x = sd * (x - x.mean()) / x.std(ddof=1)
    return np.concatenate([x, np.zeros(100 - obs)]).std(ddof=1)   # values with this SD, and the gaps filled with their mean
@d
def smallest_group(xs): return sorted(xs)[0]

# ------------------------------------------------- ethics and registration
d = answers('ethics')
@d
def harmed(n, r): return stats.binom(n, r / 100).mean()

# ------------------------------------------------------ timeline and budget
d = answers('grant')
@d
def staff_cost(p, n, m): return np.full((n, m), p).sum()
@d
def kits(n, w, box): return up(up(n + n * w / 100) / box)
@d
def last_month(b, n, f): return list(range(b, b + n + f))[-1]
@d
def approach(n, r): return up(100 * n / (100 - r))
@d
def field_months(n, teams, w, per, days): return n / per / w / teams / days
@d
def pace(N, m, got): return m / (got / N)
@d
def rise(p, r): return sum(p * (1 + r / 100) ** (i // 12) for i in range(24))
@d
def overheads(x, c, o): y = x + x * c / 100; return y + y * o / 100
@d
def per_person(x, n): return x / n
@d
def chain(a, b, c, e): return max(a + b + e, a + c + e)
@d
def slack(b, c): return b - c
@d
def three_point(a, m, b): return np.average([a, m, b], weights=[1, 4, 1])
@d
def sites(N, r, m): return up(N / r / m)
@d
def power_left(s): return 100 * stats.norm.cdf(2.8 * math.sqrt(s / 100) - 1.96)
@d
def one_or_two(f, t, m): return f * m / 2   # the work of the teams costs the same; half of the fixed costs are saved


# ------------------------------------------------------ critical appraisal
d = answers('appraisal')
@d
def nnt(p0, p1): return up(1 / (p0 / 1000 - p1 / 1000))
@d
def worst_case(n, e, lost): return 100 * np.mean([1] * (e + lost) + [0] * (n - e - lost))
@d
def lost_and_events(n, analysed): return 100 - 100 * analysed / n
@d
def immortal_sum(n, early, late): w = n - early; return late / w / ((2 * early + late) / (2 * n - w))
@d
def correct_for(**k): return math.exp(math.log(k['or']) - math.log(0.9))

# ---------------------------------------------------------- meta-analysis
d = answers('meta-analysis')
@d
def add_up(e1, n1, c1, m1, e2, n2, c2, m2): return np.divide(*(np.array([e1 + e2, c1 + c2]) / np.array([n1 + n2, m1 + m2])))
@d
def per_thousand(rr, b): return b - rr * b
@d
def se_from_ci(lo, hi): return math.log(hi / lo) / (2 * 1.96)
@d
def weight(a, b): return 100 * b ** 2 / (a ** 2 + b ** 2)
@d
def pool_two(y1, y2, s1, s2): return np.average([y1, y2], weights=[s1 ** -2, s2 ** -2])
@d
def i2(k, q): return 100 * (1 - (k - 1) / q)
@d
def prediction(m, se, tau, t): return m - t * math.hypot(tau, se)
@d
def drawer(pos, turned, **k): return 100 * (1 - k['as'] / (pos + turned + k['as']))

# ----------------------------------------------------- certainty of evidence
d = answers('grade')
@d
def absolute(rr, b): return 1000 * (b / 1000 - rr * b / 1000)
@d
def two_risks(rr, lo, hi): return (hi - rr * hi) - (lo - rr * lo)
@d
def upper_limit(b, hi): return hi * b - b
@d
def table_row(b, w): return b - w
@d
def odds_to_risk(p, **k): o = p / (1 - p) * k['or']; return 1000 * (p - o / (1 + o))

# ------------------------------------------------ results in words and tables
d = answers('results-text')
@d
def percent(x, n): return 100 * np.mean([1] * x + [0] * (n - x))
@d
def points(a, b): return b - a
@d
def denominator(n, miss, x): return 100 / ((n - miss) / x)
@d
def sd_from_se(n, se): return se * n ** 0.5
@d
def ci_limit(m, se): return m - 1.96 * se
@d
def recount(x, n): return x / n * 100
@d
def smd(a, b, s1, s2): return (b - a) / np.sqrt(np.mean([s1 ** 2, s2 ** 2]))
@d
def z_from_ci(m, lo, hi): return 2 * 1.96 * m / (hi - lo)
@d
def round_late(a, b): return math.exp(math.log(a) - math.log(b))

# ------------------------------------------------------ reading code (run here in Python)
d = answers('code-export')
@d
def count_below(xs, c): return int((np.array(xs) < c).sum())
@d
def mean_narm(xs): return np.nanmean(xs + [np.nan])
@d
def steps(a, b): x = a; y = x + b; x = -1; return y
@d
def merge(v): return sum(1 for i, k in enumerate(v) for _ in range(k))
@d
def filter_rows(age, sex): return sum(a >= 18 and s == 'F' for a, s in zip(age, sex))
@d
def mean_of_ones(xs): return round(100 * float(np.mean(xs)), 10)
@d
def reference(**k): return k['or'] ** -1
@d
def by_hand(a, b, c, d): return (a / b) / (c / d)
@d
def obtained(g, r): return 100 * (r / 100) / (g / 100)
@d
def pays_off(c, w, r):
    k = 0
    while k * c < w + k * r: k += 1
    return k

# ---------------------------------------------------------------- reporting
d = answers('reporting')
@d
def flow_allocated(a, b, c, e): return len(set(range(a)) - set(range(b)) - set(range(b, b + c)) - set(range(b + c, b + c + e)))
@d
def flow_analysed(n, l1, l2): return 100 * np.mean([0] * (l1 + l2) + [1] * (2 * n - l1 - l2))
@d
def response(n, shut, no): return 100 * np.mean([0] * shut + [0] * no + [1] * (n - shut - no))
@d
def undeclared(p, rep, add):
    protocol, paper = set(range(p)), set(range(rep)) | set(range(100, 100 + add))
    return len(protocol ^ paper)
@d
def prisma_flow(**k): return k['all'] - sum(v for name, v in k.items() if name != 'all')
@d
def explain_gap(n, n1, n2): return 2 * n - (n1 + n2)
@d
def times_better(x1, n1, x0, n0): return float(Fraction(x1, n1) / Fraction(x0, n0))
@d
def prompt_effect(a, b, s): return a / s - b / s
@d
def chain(a, b, c): return 100 * np.prod([a / 100, b / 100, c / 100])

# -------------------------------------------------------------------- proof
d = answers('proof')
@d
def percent(x, n): return 100 * np.mean([1] * x + [0] * (n - x))
@d
def total(a, b, c): return int(np.sum([a, b, c]))
@d
def grim(shown, n):
    sums = np.arange(0, 10 * n + 1)
    return sums[np.argmin(np.abs(sums / n - shown))] / n
@d
def middle_difference(lo, hi): return np.mean([lo, hi])
@d
def middle_ratio(lo, hi): return np.exp(np.mean(np.log([lo, hi])))
@d
def chi_p(x): return stats.chi2.sf(x, 1)
@d
def largest_sd(lo, hi, m):
    # All answers at the two ends, in the proportion that gives this mean.
    w = (m - lo) / (hi - lo)
    return np.sqrt(w * (hi - m) ** 2 + (1 - w) * (lo - m) ** 2)
@d
def t_p(t, df): return 2 * stats.t.sf(t, df)
@d
def df_missing(a, b, df): return a + b - (df + 2)
@d
def one_error(q, n): return 100 * stats.binom.sf(0, n, q / 100)

# ------------------------------------------------------------------ writing
d = answers('writing')
@d
def cut(**k): return 100 * (1 - k['max'] / k['now'])
@d
def sentence_length(xs): return np.mean(xs)
@d
def four_conditions(rows): return int(np.all(np.array(rows) == 1, axis=1).sum())
@d
def honorary(x, n):
    v = np.array([1] * x + [0] * (n - x))
    return 100 * (v.mean() - 1.96 * v.std() / math.sqrt(n))

# --------------------------------------------------------------- publishing
d = answers('publishing')
@d
def charge(usd, rate): return usd * rate + 0.18 * usd * rate
@d
def above_the_mean(xs): return int(np.sum(np.array(xs) >= np.sum(xs) / len(xs)))
@d
def impact_factor(n1, n2, c): return c / sum([n1, n2])
@d
def one_of_three(p, k): return 100 * stats.binom.sf(0, k, p / 100)
@d
def found_by_one(p, k): return 100 * stats.binom.pmf(0, k, p)


if __name__ == '__main__':
    out = []
    for c in json.load(sys.stdin):
        f = ANSWER.get(f"{c['bank']}:{c['item']}")
        if f is None:
            sys.exit(f"No independent answer for {c['bank']}:{c['item']}")
        out.append({'bank': c['bank'], 'item': c['item'], 'seed': c['seed'], 'answer': float(f(**c['given']))})
    print('{"made": "scipy %s", "cases": [\n%s\n]}' % (__import__('scipy').__version__, ',\n'.join(json.dumps(x) for x in out)))
