/* Lesson: reading a p-value. */
import { useState } from 'preact/hooks';
import { studentT, normal } from '../../engine/dist.js';
import { fixed, sig, pValue } from '../../engine/format.js';
import { MathView, Callout, RangeField } from '../../ui/core.jsx';
import { DensityPlot, ForestPlot } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, Steps, Check, ToolLink } from './page.jsx';
import { P_VALUES } from '../practice/p-values.js';

const DF = 18;

function Tails() {
  const [t, setT] = useState(2.1);
  const p = studentT.twoSided(t, DF), crit = studentT.isf(0.025, DF);
  return (
    <Explore title="Move the Statistic">
      <RangeField label="t" value={t} min={0} max={4} step={0.05} onInput={setT} show={(v) => fixed(v, 2)} />
      <Figure caption={`Distribution of t with ${DF} degrees of freedom when the null hypothesis is true. The shaded tails are the p-value.`}>
        <DensityPlot pdf={(x) => studentT.pdf(x, DF)} xmin={-4.5} xmax={4.5} regions={[{ from: -4.5, to: -t, hot: true }, { from: t, to: 4.5, hot: true }]} marks={[{ x: t, label: `t = ${fixed(t, 2)}` }]} label={`Density of t with ${DF} degrees of freedom; two tails beyond ${fixed(t, 2)} hold ${sig(p, 3)}`} />
      </Figure>
      <p>Two-sided {pValue(p).report}. The critical value for 5% is {fixed(crit, 3)}: beyond it the tails hold less than 0.05.</p>
    </Explore>
  );
}

function ThreeTrials() {
  const items = [
    { kind: 'study', label: 'Trial A, 24 patients', short: 'A: 24', est: 5, lo: -3.2, hi: 13.2, weight: 1 },
    { kind: 'study', label: 'Trial B, 900 patients', short: 'B: 900', est: 0.4, lo: -0.9, hi: 1.7, weight: 1 },
    { kind: 'study', label: 'Trial C, 220 patients', short: 'C: 220', est: 4, lo: 1.2, hi: 6.8, weight: 1 },
  ];
  const ps = items.map((r) => normal.twoSided(r.est / ((r.hi - r.lo) / 3.92)));
  return (
    <>
      <Figure caption={`Fall in blood pressure (mmHg) with a new drug in three invented trials, with 95% confidence intervals. p-values: A ${sig(ps[0], 2)}, B ${sig(ps[1], 2)}, C ${sig(ps[2], 2)}.`}>
        <ForestPlot items={items.map(({ weight, ...r }) => r)} head="Trial" nullAt={0} label="Three confidence intervals against no effect" />
      </Figure>
      <p>A and B are both "not significant", and they say opposite things. Trial B has ruled out any fall above 2 mmHg: a real negative result. Trial A has ruled out almost nothing, not even a fall of 13 mmHg. Only the interval shows the difference.</p>
    </>
  );
}

function Family() {
  const [k, setK] = useState(10);
  return (
    <Explore title="Count the Tests">
      <RangeField label="Independent tests, all at 5%" value={k} min={1} max={40} onInput={setK} />
      <p>Chance of at least one false positive: <strong>{fixed(100 * (1 - 0.95 ** k), 0)}%</strong>. Bonferroni would ask each test for p {'<'} {sig(0.05 / k, 2)}.</p>
    </Explore>
  );
}

function FalseShare() {
  const [prior, setPrior] = useState(10);
  const tp = prior * 0.8, fp = (100 - prior) * 0.05;
  return (
    <Explore title="How Likely Was the Idea?">
      <RangeField label="Ideas that are true, of 100 tested" value={prior} min={1} max={60} onInput={setPrior} />
      <Steps lines={[`True ideas found, at 80% power: ${fixed(tp, 1)}`, `Wrong ideas that come out significant, at 5%: ${fixed(fp, 1)}`, `False among the significant: ${fixed(fp, 1)} ÷ ${fixed(tp + fp, 1)} = ${fixed((100 * fp) / (tp + fp), 0)}%`]} />
    </Explore>
  );
}

function Subgroups() {
  const a = 6.2, sa = 2.1, b = 2.9, sb = 2.2, z = (a - b) / Math.hypot(sa, sb);
  return (
    <>
      <p>A drug lowers blood pressure by {a} mmHg in men ({pValue(normal.twoSided(a / sa)).report}) and by {b} mmHg in women ({pValue(normal.twoSided(b / sb)).report}). Does it work better in men? The two p-values cannot say. Test the difference:</p>
      <Steps lines={[`Difference: ${a} − ${b} = ${fixed(a - b, 1)} mmHg`, `SE of the difference: √(${sa}² + ${sb}²) = ${fixed(Math.hypot(sa, sb), 2)}`, `z = ${fixed(z, 2)}, ${pValue(normal.twoSided(z)).report}`]} />
      <p>There is no good evidence that men and women respond differently.</p>
    </>
  );
}

export default lessonOf({
  id: 'p-values', stage: 'analyse', bank: P_VALUES, title: 'Reading a p-Value',
  lede: 'What a p-value measures, what it does not, and how to report one so that a reader can judge the finding.',
  refs: ['kirkwood', 'asa', 'altmanAbsence', 'greenland2016', 'sterne2001', 'blandAltman1994sided', 'altmanPfromCI', 'altmanBland2003', 'blandAltman1995bonf', 'ioannidis2005'],
  sections: [
    {
      title: 'The Idea',
      body: () => (
        <>
          <p>Every test of significance starts from a <strong>Null Hypothesis</strong>: no difference, no association. The test turns the data into one number, such as t, {'χ²'} or F. The <strong>p-Value</strong> is the probability of a number at least as extreme as the one observed, <em>if the null hypothesis were true</em>.</p>
          <p>A small p-value means that the data would be unusual if nothing were going on. How large the effect is, or whether it matters, is another question.</p>
        </>
      ),
    },
    {
      title: 'A Worked Example',
      body: () => (
        <>
          <p>A PHC measures haemoglobin in 19 pregnant women and compares their mean with a reference value. The one-sample t-test gives t = 2.10 with 18 degrees of freedom.</p>
          <MathView block html={texd`p = 2\,P\left(T_{18} \ge 2.10\right)`} />
          <Tails />
          <p>At t = 2.10 the p-value is {fixed(studentT.twoSided(2.1, DF), 4)}, just above 0.05. A p of 0.050 and a p of 0.049 describe almost the same evidence. Report the exact value with the effect and its confidence interval, and let the reader see both.</p>
        </>
      ),
    },
    {
      title: 'What a p-Value Is Not',
      body: () => (
        <>
          <ul>
            <li>It is not the probability that the null hypothesis is true.</li>
            <li>It is not the probability that the result "happened by chance".</li>
            <li>A p above 0.05 does not show that there is no effect. Absence of evidence is not evidence of absence.</li>
            <li>A p below 0.05 does not make an effect large, useful or causal.</li>
          </ul>
          <Check id="meaning" seed={3} />
        </>
      ),
    },
    {
      title: 'Significance Level and Critical Values', depth: 'intermediate',
      body: () => (
        <>
          <p>The significance level {'α'} is chosen before the data are seen. The usual 0.05 is a convention. A result is called statistically significant when p {'<'} {'α'}, which is the same as the statistic passing the critical value.</p>
          <h3>One Side or Two</h3>
          <p>Use a two-sided test unless the protocol fixed the direction in advance, and an effect the other way would have been treated as no effect. Switching to one side after seeing the data halves the p-value and misleads the reader.</p>
          <h3>In the Paper</h3>
          <ul>
            <li>Give the exact value to two or three decimals (p = 0.032), and p {'<'} 0.001 below that. Never p = 0.000.</li>
            <li>Put it beside the effect: "mean difference 0.6 g/dL (95% CI 0.1 to 1.1), p = 0.018".</li>
            <li>Name the test, and say how many sides it had.</li>
          </ul>
        </>
      ),
    },
    { title: 'Reading "Not Significant"', depth: 'intermediate', body: ThreeTrials },
    {
      title: 'Many Tests', depth: 'advanced',
      body: () => (
        <>
          <p>Each extra test at {'α'} = 0.05 brings its own 5% chance of a false positive. With k independent tests the chance of at least one is</p>
          <MathView block html={texd`1 - (1 - \alpha)^{k}`} />
          <Family />
          <p>Name one primary outcome in the protocol. For a family of tests use Holm's method, which never does worse than Bonferroni's. Testing every pair of variables in a dataset and reporting the significant ones is a sure way to false findings.</p>
        </>
      ),
    },
    {
      title: 'Comparing Two p-Values', depth: 'advanced', body: Subgroups,
    },
    {
      title: 'Why Significant Findings Fail to Repeat', depth: 'advanced',
      body: () => (
        <>
          <p>The share of false results among the significant ones depends on how many of the ideas tested were true to begin with. Take a power of 80% and tests at 5%:</p>
          <FalseShare />
          <p>Low power, selective reporting and many teams on the same question push the share higher (Ioannidis, 2005). A surprising finding needs more than one p-value just below 0.05.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="p-values">p-value tool</ToolLink> turns any t, z, {'χ²'} or F into a p-value, and gives the critical value beside it.</p></Callout>
        </>
      ),
    },
  ],
});
