/* Lesson: sample size and power. */
import { useState } from 'preact/hooks';
import { estimateProportion, twoMeans, twoMeansPower, designEffect } from '../../engine/samplesize.js';
import { normal } from '../../engine/dist.js';
import { fixed, count, pValue } from '../../engine/format.js';
import { MathView, Callout, RangeField } from '../../ui/core.jsx';
import { LinePlot } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink } from './page.jsx';
import { SAMPLE_SIZE } from '../practice/sample-size.js';

const n0 = (p, d) => estimateProportion({ p: p / 100, d: d / 100 }).n;

function Survey() {
  const [p, setP] = useState(50);
  const [L, setL] = useState(5);
  const xs = Array.from({ length: 33 }, (_, i) => 2 + i * 0.25), n = Math.ceil(n0(p, L));
  return (
    <Explore title="Change the Margin">
      <RangeField label="Expected prevalence" value={p} min={5} max={95} step={5} onInput={setP} show={(v) => `${v}%`} />
      <RangeField label="Margin of error" value={L} min={2} max={10} step={0.5} onInput={setL} show={(v) => `${v} percentage points`} />
      <Figure caption="People needed in a simple random sample, by margin of error (percentage points), with 95% confidence.">
        <LinePlot xs={xs} ys={xs.map((x) => n0(p, x))} yMax={2400} yFmt={(v) => count(v)} xLabel="Margin of error" mark={{ x: L, y: Math.min(2400, n), label: count(n) }} label={`Sample size against margin of error for a prevalence of ${p}%; at ${L} points ${count(n)} people`} />
      </Figure>
      <p><strong>{count(n)} people</strong> for {p}% ± {L} points. Half the margin would need {count(Math.ceil(n0(p, L / 2)))}: four times as many.</p>
    </Explore>
  );
}

function Power() {
  const [n, setN] = useState(40);
  const [diff, setDiff] = useState(0.6);
  const sd = 1.5, xs = Array.from({ length: 60 }, (_, i) => 5 + i * 5), pw = (m, dd = diff) => twoMeansPower({ sd, diff: dd, n1: m, n2: m });
  const need = Math.ceil(twoMeans({ sd, diff }).n1t);
  return (
    <Explore title="Power of a Trial">
      <RangeField label="True difference in haemoglobin" value={diff} min={0.2} max={1.2} step={0.1} onInput={setDiff} show={(v) => `${fixed(v, 1)} g/dL`} />
      <RangeField label="Girls in each group" value={n} min={5} max={300} step={5} onInput={setN} />
      <Figure caption="Chance of a significant result (two-sided t-test at 5%) by the number of girls in each group, with an SD of 1.5 g/dL. The dashed line marks 80%.">
        <LinePlot xs={xs} ys={xs.map((m) => pw(m))} target={0.8} xLabel="Girls in each group" mark={{ x: n, y: pw(n), label: `${fixed(100 * pw(n), 0)}%` }} label={`Power against group size; ${n} in each group give ${fixed(100 * pw(n), 0)}%`} />
      </Figure>
      <p>{n} girls in each group find a difference of {fixed(diff, 1)} g/dL in {fixed(100 * pw(n), 0)} of 100 such trials. For 80% the trial needs <strong>{count(need)}</strong> in each group.</p>
    </Explore>
  );
}

function Clusters() {
  const all = (m) => Math.ceil(385 * designEffect(m, 0.05)), villages = (m) => Math.ceil((385 * designEffect(m, 0.05)) / m);
  const rows = [10, 20, 40, 80].map((m) => [String(m), fixed(designEffect(m, 0.05), 2), count(all(m)), String(villages(m))]);
  return (
    <>
      <p>People of one village resemble each other in food, water, work and health. The <strong>Intracluster Correlation (ICC)</strong> says how much, and the <strong>Design Effect</strong> says what it costs:</p>
      <MathView block html={texd`\text{Design effect} = 1 + (m - 1)\,\rho`} />
      <p>Here m is the number of people taken from each cluster and {'ρ'} is the ICC. For a survey that would need 385 people by simple random sampling, with an ICC of 0.05:</p>
      <LessonTable numeric={[1, 2, 3]} columns={['People from each village', 'Design effect', 'People in all', 'Villages']} rows={rows} />
      <p>Going from 40 to 80 people in each village adds {count(all(80) - all(40))} people to the survey and saves only {villages(40) - villages(80)} villages. Many small clusters beat a few large ones. Take the ICC from an earlier study of the same outcome, and name the study. "Design effect 2" without a reason is a habit.</p>
    </>
  );
}

function Observed() {
  const rows = [0.01, 0.05, 0.2, 0.5].map((p) => { const z = normal.isf(p / 2); return [pValue(p).report, `${fixed(100 * (normal.cdf(z - 1.96) + normal.cdf(-z - 1.96)), 0)}%`]; });
  return (
    <>
      <p>After a trial without a significant result, someone asks: "What was the power?" Worked out from the difference that was observed, power is a translation of the p-value and adds nothing:</p>
      <LessonTable numeric={[1]} columns={['Result of the test', '"Observed power"']} rows={rows} />
      <p>A result that just misses 0.05 always has an observed power of about 50%. Give the <strong>Confidence Interval</strong> of the difference. If it still includes effects that would matter, the trial has not settled the question; if it excludes them, it has (Goodman and Berlin, 1994).</p>
    </>
  );
}

export default lessonOf({
  id: 'sample-size', stage: 'design', bank: SAMPLE_SIZE, title: 'Sample Size and Power',
  lede: 'How many people a study needs, where the inputs come from, and how to write it down so that an ethics committee can check it.',
  refs: ['lwanga', 'charan', 'noordzij2010', 'schulzGrimes2005', 'killip', 'goodman1994', 'peduzzi', 'rileyPred', 'brookes2004'],
  sections: [
    {
      title: 'What You Promise',
      body: () => (
        <>
          <p>A sample size is a promise. A survey promises <strong>Precision</strong>: an estimate within so many points of the truth. A comparison promises <strong>Power</strong>: a good chance of finding a difference that matters, if there is one. Decide first which of the two your study promises, because the formulas have little in common.</p>
          <LessonTable columns={['Study', 'You decide', 'You look up']} rows={[
            ['Estimate a proportion', 'Margin of error, confidence level', 'Expected proportion'],
            ['Estimate a mean', 'Margin of error, confidence level', 'Standard deviation'],
            ['Compare two proportions', 'Difference that matters, power, significance level', 'Proportion in the usual-care group'],
            ['Compare two means', 'Difference that matters, power, significance level', 'Standard deviation'],
          ]} />
        </>
      ),
    },
    {
      title: 'A Survey, Step by Step',
      body: () => (
        <>
          <p>You want the prevalence of anaemia in adolescent girls. An earlier survey found about 60%, and you can accept a margin of 5 percentage points with 95% confidence.</p>
          <MathView block html={texd`n = \frac{z^2\,p\,(1-p)}{d^2} = \frac{1.96^2 \times 0.60 \times 0.40}{0.05^2}`} />
          <Steps lines={[`Simple random sample: ${fixed(n0(60, 5), 1)}, rounded up to ${Math.ceil(n0(60, 5))}`, `Clusters, design effect 1.5: ${Math.ceil(n0(60, 5))} × 1.5 = ${fixed(Math.ceil(n0(60, 5)) * 1.5, 1)}`, `10% may refuse or be absent: ÷ 0.90 = ${fixed((Math.ceil(n0(60, 5)) * 1.5) / 0.9, 1)}`, `Girls to select: ${Math.ceil((Math.ceil(n0(60, 5)) * 1.5) / 0.9)}`]} />
          <p>Divide by 0.90 for the girls who will be missing. Adding 10% falls short, because the 10% is lost from the larger number.</p>
          <Survey />
          <Callout mark="4pq ÷ L²"><p>Textbooks round 1.96 to 2 and write n = 4pq ÷ L². The result is about 4% larger, and safe. Say which form you used.</p></Callout>
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>A margin of 5 points for a condition that affects 2%. The estimate "2% ± 5" says nothing. Take a margin well below the prevalence.</li>
          <li>The formula for a survey used for a comparison of two groups.</li>
          <li>The number for one group reported as the total.</li>
          <li>"30 is enough". No design makes that true in general.</li>
          <li>A sample size fitted, after the fact, to the patients who came.</li>
        </ul>
      ),
    },
    {
      title: 'Comparing Two Groups', depth: 'intermediate',
      body: () => (
        <>
          <p>For two means with the same standard deviation, the number in each group is</p>
          <MathView block html={texd`n = \frac{2\,(z_{\alpha/2} + z_{\beta})^2\,\sigma^2}{\delta^2}`} />
          <p>With 80% power and a two-sided test at 5%, the top is 15.7 {'σ²'}. The difference {'δ'} stands below, squared: halve it, and the trial grows four times. Choose the smallest difference that would change practice. It is a clinical judgement, and no pilot study can make it for you.</p>
          <Power />
        </>
      ),
    },
    { title: 'Clusters Cost People', depth: 'intermediate', body: Clusters },
    {
      title: 'Write It So That It Can Be Checked', depth: 'intermediate',
      body: () => (
        <>
          <p>A reader should be able to repeat the calculation from one sentence:</p>
          <blockquote>"To detect a difference of 0.6 g/dL in mean haemoglobin between the two groups, with a standard deviation of 1.5 g/dL [INSERT: source], 80% power and a two-sided significance level of 5%, {Math.ceil(twoMeans({ sd: 1.5, diff: 0.6 }).n1t)} girls are needed in each group. Allowing for a loss of 10%, {Math.ceil(Math.ceil(twoMeans({ sd: 1.5, diff: 0.6 }).n1t) / 0.9)} will be enrolled in each."</blockquote>
          <p>The <ToolLink id="sample-size">sample size tool</ToolLink> writes this sentence for 17 designs, with the inputs that you gave it.</p>
          <Check id="missing-input" seed={1} />
        </>
      ),
    },
    { title: 'Power After the Study', depth: 'advanced', body: Observed },
    {
      title: 'When the Formula Is Not Enough', depth: 'advanced',
      body: () => (
        <ul>
          <li><strong>Survival</strong>: the events count, and patients only bring them. A hazard ratio of 0.70 needs about 247 events for 80% power, whatever the number enrolled.</li>
          <li><strong>Prediction Models</strong>: "ten events for each variable" is a rule of thumb from simulations of the 1990s. Riley and colleagues (2020) give criteria that also guard against overfitting.</li>
          <li><strong>Subgroups</strong>: to find an interaction as large as the main effect, a trial needs about four times the sample (Brookes and colleagues, 2004). Plan for it, or call subgroup results exploratory.</li>
          <li><strong>Several Primary Outcomes</strong>: share the 5% between them, or require all of them, and say which in the protocol.</li>
          <li><strong>Few Patients Exist</strong>: for a rare disease, start from the number available and report the precision it will give. An honest small study can enter a meta-analysis later.</li>
        </ul>
      ),
    },
  ],
});
