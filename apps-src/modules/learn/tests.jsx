/* Lesson: choosing a test. */
import { useState } from 'preact/hooks';
import { tPaired, tTwoSample, summary, anovaSummary, tukeyHSD } from '../../engine/compare.js';
import { ols } from '../../engine/regression.js';
import { fixed, sig, pValue, interval } from '../../engine/format.js';
import { Callout, Seg, SelectField } from '../../ui/core.jsx';
import { ForestPlot } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { TESTS, WHAT } from '../practice/tests.js';

const P = (p) => pValue(p).report;

/* The test for each kind of outcome and each design. */
const DESIGNS = [
  { value: 'two', label: 'Two separate groups', num: 'Unpaired t-test', rank: 'Mann-Whitney U test', cat: 'Chi-square test' },
  { value: 'twice', label: 'The same people twice', num: 'Paired t-test', rank: 'Wilcoxon signed-rank test', cat: 'McNemar test' },
  { value: 'many', label: 'Three or more separate groups', num: 'One-way ANOVA', rank: 'Kruskal-Wallis test', cat: 'Chi-square test' },
  { value: 'often', label: 'The same people three times or more', num: 'Repeated-measures ANOVA', rank: 'Friedman test', cat: "Cochran's Q test" },
];
const OUTCOMES = [{ value: 'num', label: 'Numbers, symmetrical' }, { value: 'rank', label: 'Numbers, skewed' }, { value: 'cat', label: 'Yes or no, groups' }];

function Finder() {
  const [out, setOut] = useState('num');
  const [des, setDes] = useState('two');
  const name = DESIGNS.find((x) => x.value === des)[out];
  return (
    <Explore title="Find the Test">
      <Seg label="The outcome" wide value={out} onChange={setOut} options={OUTCOMES} />
      <SelectField label="What is compared" value={des} onChange={setDes} options={DESIGNS.map(({ value, label }) => ({ value, label }))} />
      <p><strong>{name}</strong>. {WHAT[name]}{name === 'Chi-square test' && des === 'two' ? " When an expected count is below 5, use Fisher's exact test." : ''}</p>
    </Explore>
  );
}

const BEFORE = [9.8, 10.4, 10.1, 11.2, 9.5, 10.9, 11.5, 10.0, 10.6, 9.9], AFTER = [10.3, 10.9, 10.4, 11.9, 10.2, 11.1, 12.0, 10.4, 11.3, 10.3];
function Pairing() {
  const p = tPaired(AFTER, BEFORE), u = tTwoSample(AFTER, BEFORE), gains = AFTER.map((v, i) => v - BEFORE[i]);
  return (
    <>
      <p>Ten girls have their haemoglobin measured before and after 100 days of iron tablets. The mean rises from {fixed(summary(BEFORE).mean, 2)} to {fixed(summary(AFTER).mean, 2)} g/dL. Every one of the ten gains, by {fixed(Math.min(...gains), 1)} to {fixed(Math.max(...gains), 1)} g/dL.</p>
      <Steps lines={[`Paired t-test: t = ${fixed(p.t, 1)}, ${P(p.p)}`, `Unpaired t-test on the same numbers: t = ${fixed(u.t, 2)}, ${P(u.p)}`]} />
      <p>The unpaired test drowns a steady gain in the differences between girls. It answers the wrong question, because it does not know that the values belong together. Pairs also arise without a "before" and an "after": matched cases and controls, two eyes of one patient, brothers and sisters.</p>
    </>
  );
}

const BLOCKS = [{ name: 'Block A', n: 24, mean: 10.4, sd: 1.3 }, { name: 'Block B', n: 24, mean: 11.0, sd: 1.2 }, { name: 'Block C', n: 24, mean: 11.6, sd: 1.4 }];
function AfterAnova() {
  const a = anovaSummary(BLOCKS), t = tukeyHSD(BLOCKS, 0.95, BLOCKS.map((b) => b.name));
  return (
    <>
      <p>Pregnant women in three blocks have mean haemoglobin {BLOCKS.map((b) => fixed(b.mean, 1)).join(', ')} g/dL (SD {BLOCKS.map((b) => fixed(b.sd, 1)).join(', ')}; 24 women in each). ANOVA gives F = {fixed(a.F, 2)}, {P(a.p)}: the means are not all equal. Tukey's method then compares the pairs and keeps the overall error at 5%.</p>
      <LessonTable numeric={[1, 2]} columns={['Pair', 'Difference (95% CI)', 'Adjusted p']} rows={t.pairs.map((x) => [`${x.a} and ${x.b}`, `${fixed(x.diff, 1)} (${interval(x.ci, 1)})`, P(x.p).replace('p = ', '').replace('p < ', '< ')])} />
      <p>Only blocks A and C can be told apart. With unequal variances use Welch's ANOVA and the Games-Howell method; after Kruskal-Wallis, Dunn's.</p>
    </>
  );
}

function SameModel() {
  const y = [...AFTER, ...BEFORE], g = [...AFTER.map(() => 1), ...BEFORE.map(() => 0)], m = ols(y.map((_, i) => [1, g[i]]), y), t = tTwoSample(AFTER, BEFORE, { equalVar: true });
  return (
    <>
      <p>Take the numbers above as two separate groups, and give the variable "iron" the value 1 or 0. A regression of haemoglobin on this variable and Student's t-test are the same calculation:</p>
      <Steps lines={[`t-test: difference ${fixed(t.diff, 3)}, t = ${fixed(t.t, 3)}, p = ${sig(t.p, 4)}`, `Regression: slope ${fixed(m.coef[1].b, 3)}, t = ${fixed(m.coef[1].t, 3)}, p = ${sig(m.coef[1].p, 4)}`]} />
      <p>ANOVA is a regression on several such variables. Add the baseline value as a predictor and you have the analysis of covariance, the usual choice for a trial with a baseline measurement. Seen this way, the question changes from "which test?" to "what belongs in the model?", which is where <LessonLink id="regression">regression</LessonLink> begins.</p>
    </>
  );
}

function Alike() {
  const items = [
    { kind: 'study', label: '1. Not inferior', short: '1', est: -0.8, lo: -3.4, hi: 1.8 },
    { kind: 'study', label: '2. Superior too', short: '2', est: 3.4, lo: 0.9, hi: 5.9 },
    { kind: 'study', label: '3. Not shown', short: '3', est: -2.6, lo: -7.2, hi: 2.0 },
    { kind: 'study', label: '4. Inferior', short: '4', est: -8.1, lo: -10.8, hi: -5.4 },
  ];
  return (
    <>
      <p>A high p-value never proves that two treatments are alike. To show that a shorter TB regimen is <em>not much worse</em>, fix in advance the largest loss you would accept, the <strong>Margin</strong>. Then look where the confidence interval lies.</p>
      <Figure caption="Difference in cure rate, new minus old, in percentage points, in four invented trials. The line marks the margin of −5. In trial 1 the whole interval lies to its right: not inferior. Trial 2 is not inferior, and superior too. Trial 3 crosses the margin and settles nothing. Trial 4 shows a loss larger than the margin.">
        <ForestPlot items={items} head="Trial" nullAt={-5} label="Four confidence intervals against a margin of minus five percentage points" />
      </Figure>
      <p>The margin needs a clinical reason in the protocol. A trial that failed to find a difference cannot be turned into one of non-inferiority afterwards.</p>
    </>
  );
}

export default lessonOf({
  id: 'tests', stage: 'analyse', bank: TESTS, title: 'Choosing a Test',
  lede: 'Three questions lead to the right test. A fourth, about independence, decides whether any of them can be trusted.',
  refs: ['kirkwood', 'lumley2002', 'fagerland2012', 'hart2001', 'blandAltman2009', 'cochranRule', 'blandAltman2011', 'blandAltman1994rep', 'leyrat2018', 'huang2016', 'piaggioNI'],
  sections: [
    {
      title: 'Three Questions',
      body: () => (
        <>
          <ol>
            <li>Is the outcome a number, or does it put people in groups (yes or no, cured or not)?</li>
            <li>How many groups or occasions are compared?</li>
            <li>Are they separate people, or the same people measured again?</li>
          </ol>
          <Finder />
          <p>Two measurements on each person, with no groups, ask for a correlation: Pearson's for a straight line, Spearman's for ranks. The time to an event, when some people have not had it yet, asks for the log-rank test.</p>
          <Check id="which" seed={2} />
        </>
      ),
    },
    { title: 'Same People or Separate People?', body: Pairing },
    {
      title: 'Read the Answer',
      body: () => (
        <>
          <p>A test gives you four things. Read them in this order:</p>
          <ol>
            <li><strong>The Effect</strong>: which group is higher, and by how much.</li>
            <li><strong>The Confidence Interval</strong>: how large or how small the effect could still be.</li>
            <li><strong>The p-Value</strong>: how easily chance alone would give such a result.</li>
            <li><strong>The Test Used</strong>: whether it suits the data.</li>
          </ol>
          <p>A paper that prints only "p {'<'} 0.05" has left out the first three.</p>
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>An unpaired test for "before and after".</li>
          <li>Many t-tests where one ANOVA was needed.</li>
          <li>A chi-square test on percentages. It needs the counts.</li>
          <li>A chi-square test in a table with expected counts below 5.</li>
          <li>A correlation to show that two methods agree. That needs <ToolLink id="agreement" preset={{ tab: 'ba' }}>limits of agreement</ToolLink>.</li>
          <li>Choosing the test after seeing which one gives the smaller p-value.</li>
        </ul>
      ),
    },
    {
      title: 'Which Assumptions Matter', depth: 'intermediate',
      body: () => (
        <>
          <ul>
            <li><strong>Independence</strong> matters most. Six readings of one patient, or forty people of one village, are not separate observations, and no test repairs that.</li>
            <li><strong>Normality</strong> matters in small samples. The t-test compares means, and in a large sample it does so well for almost any shape (Lumley and colleagues, 2002).</li>
            <li><strong>Equal Variances</strong> need not be assumed: Welch's t-test lets each group keep its own.</li>
            <li><strong>Expected Counts</strong> for the chi-square test: none below 1, and no more than a fifth of the cells below 5 (Cochran, 1954). In a 2 × 2 table all four should reach 5.</li>
          </ul>
          <Callout mark="Rank tests">
            <p>Mann-Whitney asks whether values in one group tend to be higher. It becomes a test of medians only when the two distributions have the same shape. In large samples it can turn significant for a difference in spread alone, so a t-test on a big skewed sample is often the better answer to a question about means.</p>
          </Callout>
        </>
      ),
    },
    { title: 'After ANOVA', depth: 'intermediate', body: AfterAnova },
    {
      title: 'Trials: Compare the Groups', depth: 'intermediate',
      body: () => (
        <>
          <p>"The drug group improved significantly (p = 0.01) and the control group did not (p = 0.09), so the drug works." This sentence appears in many theses, and it is wrong. The two p-values do not compare the groups. With small samples such a pattern turns up often when the drug does nothing at all.</p>
          <p>Compare the final values, or the changes, <em>between</em> the groups, with one test and one confidence interval.</p>
          <Check id="within" seed={1} />
        </>
      ),
    },
    { title: 'One Model Behind Many Tests', depth: 'advanced', body: SameModel },
    { title: 'Showing That Two Treatments Are Alike', depth: 'advanced', body: Alike },
    {
      title: 'Clusters and Repeated Readings', depth: 'advanced',
      body: () => (
        <>
          <p>When villages are randomised, or each patient gives several readings, the observations come in bundles that resemble each other. An ordinary test counts every one as new information, and its p-value comes out too small. Three ways out, from the simplest to the most flexible:</p>
          <ul>
            <li>Take one summary for each village or patient (a mean, a slope), and compare the summaries.</li>
            <li>Fit a mixed model, with a random effect for the village or the patient.</li>
            <li>Use generalised estimating equations (GEE).</li>
          </ul>
          <p>With 40 clusters or fewer, the last two need a small-sample correction, or they too give p-values that are too small. Below 20 clusters no method has much power (Leyrat and colleagues, 2018).</p>
          <p>Plan for it: the <ToolLink id="sample-size">sample size</ToolLink> of a cluster study is multiplied by the design effect.</p>
        </>
      ),
    },
  ],
});
