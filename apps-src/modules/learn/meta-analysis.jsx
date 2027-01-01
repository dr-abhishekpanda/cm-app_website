/* Lesson: meta-analysis. The trials are invented. */
import { useState } from 'preact/hooks';
import { pool } from '../../engine/meta.js';
import { mulberry32 } from '../../engine/random.js';
import { normal } from '../../engine/dist.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { ForestPlot, FunnelPlot } from '../../ui/plot.jsx';
import { lessonOf, Explore, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { META_BANK } from '../practice/meta-analysis.js';

const pct = (x, dp = 0) => `${fixed(100 * x, dp)}%`, rr = (x) => fixed(Math.exp(x), 2), f2 = (x) => fixed(x, 2);
const row = (label, y, se, weight) => ({ kind: 'study', label, est: Math.exp(y), lo: Math.exp(y - 1.96 * se), hi: Math.exp(y + 1.96 * se), ...(weight === undefined ? {} : { weight }) });
const whole = (label, y, ci, extra = {}) => ({ kind: 'pooled', label, est: Math.exp(y), lo: Math.exp(ci[0]), hi: Math.exp(ci[1]), ...extra });
const SIDES = ['drug better', 'drug worse'];

function AddUp() {
  const [k, setK] = useState(3);
  // Two trials with 400 patients each. In both the risks are equal: 20% in severe and 4% in mild cases.
  const big = Math.round((400 * k) / (k + 1)), small = 400 - big, sick = 0.2, mild = 0.04, n = (x, m) => `${fixed(x, 0)}/${m}`;
  const a = big * sick, b = small * sick, c = small * mild, d = big * mild, p1 = (a + c) / 400, p0 = (b + d) / 400;
  return (
    <Explore title="Two Trials in One Pot">
      <RangeField label="Severe cases on the new drug, for each one on the old" value={k} min={1} max={9} onInput={setK} />
      <LessonTable numeric={[1, 2, 3]} caption="Died, of all in the group" columns={['Trial', 'New', 'Old', 'Ratio']} rows={[['Severe cases', n(a, big), n(b, small), '1.00'], ['Mild cases', n(c, small), n(d, big), '1.00'], ['Added up', n(a + c, 400), n(b + d, 400), <strong>{f2(p1 / p0)}</strong>]]} />
      <p>{k === 1 ? 'Equal groups in both trials, and the sum is right.' : `In each trial the drug does nothing. Added up, ${pct(p1, 1)} die with the new one and ${pct(p0, 1)} with the old. But most of its patients were severe cases.`}</p>
    </Explore>
  );
}

/* Eight trials in the order of their years: logarithm of the risk ratio, and its standard error. */
const YEARS = [[1996, -0.62, 0.42], [1999, 0.1, 0.38], [2003, -0.35, 0.3], [2006, -0.08, 0.28], [2010, -0.3, 0.24], [2014, -0.24, 0.17], [2018, -0.18, 0.13], [2022, -0.22, 0.09]];
const PART = {
  square: ['Square', 'The estimate of one trial. The larger the square, the greater its weight.'], line: ['Line', 'The 95% confidence interval. The trial of 1996 knows little: its line is long. If a line crosses the middle, the trial alone is undecided.'],
  diamond: ['Diamond', 'The result of all trials together. Its corners left and right are the limits of its interval.'], middle: ['Middle', 'No effect: a risk ratio of 1. For a difference it would stand at 0.'],
};
function Reading() {
  const [k, setK] = useState('square');
  const use = YEARS.slice(0, 5), fit = pool(use.map((x) => x[1]), use.map((x) => x[2] ** 2));
  return (
    <Explore title="What Is What?">
      <Seg label="Show me the" wide value={k} onChange={setK} options={Object.entries(PART).map(([value, [label]]) => ({ value, label }))} />
      <p>{PART[k][1]}</p>
      <div class={`fpart fp-${k}`}><ForestPlot head="Trial" axis="log" nullAt={1} sides={SIDES} fmt={f2} tickFmt={(v) => String(v)} label="Forest plot of five trials with the pooled result" items={[...use.map(([y, e, s], i) => row(`Trial ${y}`, e, s, fit.weightsFE[i])), whole('All five', fit.fe, fit.ciFE)]} /></div>
    </Explore>
  );
}

function OneMore() {
  const [k, setK] = useState(3);
  const use = YEARS.slice(0, k), fit = pool(use.map((x) => x[1]), use.map((x) => x[2] ** 2)), first = YEARS.findIndex((_, i) => { const u = YEARS.slice(0, i + 1), g = pool(u.map((x) => x[1]), u.map((x) => x[2] ** 2)); return g.ciFE[1] < 0; }) + 1;
  return (
    <Explore title="One Trial After the Other">
      <RangeField label="Trials so far" value={k} min={1} max={8} onInput={setK} show={(v) => `${v}, up to ${YEARS[v - 1][0]}`} />
      <ForestPlot head="Trial" axis="log" nullAt={1} sides={SIDES} fmt={f2} tickFmt={(v) => String(v)} label={`Forest plot of the first ${k} trials and their pooled result`} items={[...use.map(([y, e, s], i) => row(`Trial ${y}`, e, s, fit.weightsFE[i])), whole('Together', fit.fe, fit.ciFE)]} />
      <p>Together: risk ratio <strong>{rr(fit.fe)}</strong> (95% CI {rr(fit.ciFE[0])} to {rr(fit.ciFE[1])}). {k < first ? 'Undecided so far.' : k === first ? `From here on the interval leaves out 1, although ${use.some((x) => x[1] + 1.96 * x[2] < 0) ? 'hardly any' : 'no'} trial shows it alone.` : 'The answer stays the same, and only the diamond becomes narrower.'}</p>
    </Explore>
  );
}

/* How far each of eight trials lies from the mean: by its own true effect, and by chance. */
const OWN = [-1.3, 0.9, -0.4, 1.5, 0.2, -0.9, 0.6, -0.6], LUCK = [0.5, -1.1, 0.9, 0.1, -0.6, 1.2, -0.3, -0.7];
function Spread() {
  const [tau, setTau] = useState(0.2);
  const [n, setN] = useState(200);
  const se = 2 / Math.sqrt(0.2 * n), y = OWN.map((u, i) => -0.25 + tau * u + se * LUCK[i]), fit = pool(y, y.map(() => se * se));
  return (
    <Explore title="Chance, or a Real Difference?">
      <RangeField label="True effects differ by (tau)" value={tau} min={0} max={0.6} step={0.05} onInput={setTau} show={f2} />
      <RangeField label="Patients in each trial" value={n} min={50} max={4000} step={50} onInput={setN} show={count} />
      <ForestPlot head="Trial" axis="log" nullAt={1} fmt={f2} tickFmt={(v) => String(v)} label="Forest plot of eight trials with their pooled result and the prediction interval" items={[...y.map((e, i) => row(`Trial ${i + 1}`, e, se)), whole('Mean effect', fit.re, fit.ciRE, { pi: fit.pi.map(Math.exp) })]} />
      <p>I² is <strong>{pct(fit.I2)}</strong>. In the next place like these the risk ratio is expected between <strong>{rr(fit.pi[0])} and {rr(fit.pi[1])}</strong> (the dashed line).</p>
      <p class="small">Leave tau where it is, and raise the number of patients: I² climbs towards 100%, and the effects lie no further apart.</p>
    </Explore>
  );
}

const GIANT = [['Amba', -0.55, 0.3], ['Bela', -0.7, 0.36], ['Chandpur', -0.45, 0.27], ['Dhanra', -0.6, 0.33], ['Ekta', -0.5, 0.25], ['Giant', 0.02, 0.05]];
function Giant() {
  const [m, setM] = useState('common');
  const fit = pool(GIANT.map((x) => x[1]), GIANT.map((x) => x[2] ** 2)), w = m === 'common' ? fit.weightsFE : fit.weightsRE, y = m === 'common' ? fit.fe : fit.re, ci = m === 'common' ? fit.ciFE : fit.ciRE;
  return (
    <Explore title="Five Dwarfs and a Giant">
      <Seg label="Model" wide value={m} onChange={setM} options={[{ value: 'common', label: 'Common effect' }, { value: 'random', label: 'Random effects' }]} />
      <ForestPlot head="Trial" axis="log" nullAt={1} sides={SIDES} fmt={f2} tickFmt={(v) => String(v)} label={`Forest plot with the weights of the ${m === 'common' ? 'common-effect' : 'random-effects'} model`} items={[...GIANT.map(([l, e, s], i) => row(l, e, s, w[i])), whole('Pooled', y, ci)]} />
      <p>The giant gets <strong>{pct(w[5])} of the weight</strong>, and the pooled risk ratio is {rr(y)}. {m === 'common' ? 'This model asks: what is the one effect? The giant knows best.' : 'This model asks: what is the mean of many effects? The giant is one voice of six. So small trials gain weight, also when they are poor.'}</p>
    </Explore>
  );
}

/* Thirty invented trials of a drug that does nothing. */
const THIRTY = (() => { const r = mulberry32(365); return Array.from({ length: 30 }, () => { const se = 0.08 + 0.37 * r() ** 0.75; return { se, y: se * normal.ppf(0.02 + 0.96 * r()) }; }); })();
function Drawer() {
  const [share, setShare] = useState(0);
  // The trials that would be held back first: small, and without a benefit.
  const back = THIRTY.map((t, i) => ({ i, t })).filter(({ t }) => t.se > 0.14 && t.y > -0.6 * t.se).sort((a, b) => b.t.y / b.t.se - a.t.y / a.t.se).map(({ i }) => i), hidden = new Set(back.slice(0, Math.round((share / 100) * back.length)));
  const out = THIRTY.filter((_, i) => !hidden.has(i)), fit = pool(out.map((t) => t.y), out.map((t) => t.se ** 2)), ci = `(95% CI ${rr(fit.ciRE[0])} to ${rr(fit.ciRE[1])})`;
  return (
    <Explore title="What Stays in the Drawer">
      <RangeField label="Small trials without a benefit that are never published" value={share} min={0} max={100} step={10} onInput={setShare} show={(v) => `${v}%`} />
      <FunnelPlot y={out.map((t) => t.y)} se={out.map((t) => t.se)} centre={fit.re} scale="log" xLabel="Risk ratio" label={`Funnel plot of ${out.length} published trials`} />
      <p>{hidden.size ? <>{out.length} of 30 trials are published. The same drug now has a risk ratio of <strong>{rr(fit.re)}</strong> {ci}{fit.ciRE[1] < 0 ? ', and seems to work' : ''}. Look at the corner at the foot on the right.</> : <>A drug that does nothing. All 30 trials are published: risk ratio <strong>{rr(fit.re)}</strong> {ci}. Large trials stand at the top, small ones spread at the foot, to both sides alike.</>}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'meta-analysis', stage: 'synthesise', bank: META_BANK, title: 'Meta-Analysis',
  lede: 'Many small voices, one chorus. First find out whether they sing the same song.',
  refs: ['lewis2001', 'cochraneHandbook', 'borensteinI2', 'rucker2008', 'higginsI2', 'riley2011', 'intHoutPI', 'inthout', 'borensteinHiggins', 'gotzsche2007', 'sterne11', 'sterneEgger2001', 'turner2008', 'bradburn', 'lau1992', 'dersimonian'],
  sections: [
    { title: 'Why Not Simply Add Up?', body: () => (<><AddUp /><p>So each trial first compares like with like. Only the comparisons are put together, and each patient stays with the trial that he belongs to.</p><Check id="add-up" seed={2} /></>) },
    { title: 'How to Read a Forest Plot', body: () => (<><Reading /><Check id="on-its-own" seed={3} /></>) },
    {
      title: 'Heavy and Light',
      body: () => (
        <>
          <p>A trial that knows more should count for more. Its weight is 1 ÷ SE².</p>
          <Steps lines={['Trial A: 4 mmHg (SE 1), weight 1 ÷ 1² = 1', 'Trial B: 8 mmHg (SE 2), weight 1 ÷ 2² = 0.25', 'Together: (1 × 4 + 0.25 × 8) ÷ 1.25 = 4.8 mmHg']} />
          <p>The result lies nearer to the trial that is more precise. Neither the year nor the journal nor the size of the effect gives any weight.</p>
          <Check id="heaviest" seed={2} />
        </>
      ),
    },
    { title: 'One Trial More', body: () => (<><OneMore /><Check id="why" seed={1} /></>) },
    {
      title: 'What May Be Pooled?',
      body: () => (
        <>
          <LessonTable columns={['Must be alike', 'Alike enough', 'Not alike']} rows={[
            ['People', 'Adults with malaria, in three countries', 'Adults with malaria, and pregnant women without'],
            ['Treatment', 'The same drug, 5 or 7 days', 'A drug, and a bed net'],
            ['Comparison', 'Placebo, or no treatment', 'Placebo in some, another drug in others'],
            ['Outcome', 'Deaths within four weeks', 'Deaths, and days of fever'],
          ]} />
          <p>The program will pool anything. Whether the mean has a meaning is for you to decide, and to decide in the protocol.</p>
          <Check id="pool-or-not" seed={1} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Counting how many trials are "significant".</li>
          <li>Typing the standard error into the column for the standard deviation.</li>
          <li>Choosing the model after a look at I².</li>
          <li>A funnel plot with five studies.</li>
          <li>Pooling poor trials, and calling the result strong evidence.</li>
        </ul>
      ),
    },
    { title: 'Do They Tell the Same Story?', depth: 'intermediate', body: () => (<><Spread /><p><strong>I²</strong> is the share of the scatter that is more than chance. It is not the distance between the effects (Borenstein and colleagues, 2017). For this give tau, or better the <strong>Prediction Interval</strong>.</p><Check id="i2" seed={2} /></>) },
    { title: 'One Effect, or Many?', depth: 'intermediate', body: () => (<><Giant /><p>Choose by the question. Are the trials copies of each other, or do places, doses and patients differ? In health programmes they nearly always do.</p><p>With few trials the usual random-effects interval is too narrow. The Hartung-Knapp method allows for this (IntHout and colleagues, 2014), and the result is often: we do not know yet.</p><Check id="few" seed={1} /></>) },
    {
      title: 'Why Do They Differ?', depth: 'intermediate',
      body: () => (
        <>
          <p>Ask whether the effect differs between subgroups of trials: children and adults, high dose and low. Three rules:</p>
          <ul>
            <li>Name the subgroups in the protocol, and only a few.</li>
            <li>Test the <strong>difference</strong> between them. Two p-values, one on each side of 0.05, show nothing.</li>
            <li>It remains a comparison between trials, and not between people who were randomised.</li>
          </ul>
          <Check id="subgroup" seed={2} />
        </>
      ),
    },
    {
      title: 'From the Paper to the Table', depth: 'intermediate',
      body: () => (
        <>
          <p>A risk ratio of 0.80 (95% CI 0.64 to 1.00) is enough to enter a trial:</p>
          <Steps lines={['ln 0.80 = −0.223', 'SE = (ln 1.00 − ln 0.64) ÷ 3.92 = (0 + 0.446) ÷ 3.92 = 0.114', 'Weight = 1 ÷ 0.114² = 77']} />
          <p>Let two people do this on their own. Gøtzsche and colleagues (2007) repeated it for 27 published meta-analyses of means, with two trials of each. In 17 they found mistakes: wrong numbers of patients, wrong standard deviations, a wrong sign.</p>
          <Check id="se-from-ci" seed={2} />
        </>
      ),
    },
    {
      title: 'In the Next Hospital', depth: 'advanced',
      body: () => (
        <>
          <p>The diamond tells where the mean effect lies. Your hospital is not the mean. What may happen there is told by the prediction interval, which adds the spread between the places.</p>
          <p>It sobers. Of 479 significant Cochrane meta-analyses with some heterogeneity, 72% had a prediction interval that included no effect or the opposite (IntHout and colleagues, 2016).</p>
          <Check id="prediction" seed={2} />
        </>
      ),
    },
    { title: 'The Studies That Are Missing', depth: 'advanced', body: () => (<><Drawer /><p>An empty corner has other explanations, too: small trials are often done less carefully, or in sicker patients. With fewer than ten studies do not even look (Sterne and colleagues, 2011).</p><p>The drawer is real. Of 74 trials of antidepressants known to the American drug agency, 51% were positive. In the journals it seemed to be 94%, and the effect was a third larger (Turner and colleagues, 2008). So search the registries.</p><Check id="drawer" seed={2} /></>) },
    {
      title: 'Rare Events', depth: 'advanced',
      body: () => (
        <>
          <p>No death in one group: the odds ratio cannot be worked out. Many programs then add half a death to each cell. When there are only a few deaths in all, these halves decide the result.</p>
          <p>Mantel-Haenszel without a correction, or the method of Peto, do without them (Bradburn and colleagues, 2007). And do not drop the trials without events: say how many people they had.</p>
          <Check id="rare" seed={1} />
        </>
      ),
    },
    {
      title: 'Trials That Nobody Needed', depth: 'advanced',
      body: () => (
        <>
          <p>In 1973 eight trials with 2,432 patients showed that streptokinase saves lives after a heart attack. Nobody added them up at the time. Another 25 trials followed, with 34,542 patients, until 1988 (Lau and colleagues, 1992).</p>
          <p>This is the best reason for a meta-analysis: to know when to stop asking. How sure one can be of its result is the question of <LessonLink id="grade">GRADE</LessonLink>.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="meta-analysis">meta-analysis tool</ToolLink> pools ratios, means, proportions and published estimates, with both models, Hartung-Knapp, prediction interval, subgroups, and the two plots.</p></Callout>
        </>
      ),
    },
  ],
});
