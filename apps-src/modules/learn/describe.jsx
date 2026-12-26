/* Lesson: describing data. */
import { useState } from 'preact/hooks';
import { summarise, ciMean, quantile, sortNum } from '../../engine/describe.js';
import { normal } from '../../engine/dist.js';
import { fixed, sig } from '../../engine/format.js';
import { rngFrom } from '../../engine/sampling.js';
import { MathView, Callout, RangeField, Seg } from '../../ui/core.jsx';
import { DotPlot, Histogram, QQPlot } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { DESCRIBE } from '../practice/describe.js';
import { ord } from '../practice/words.js';

const STAYS = [2, 3, 3, 4, 4, 5, 5, 6, 7, 9];

function LongStay() {
  const [last, setLast] = useState(28);
  const x = [...STAYS, last], s = summarise(x);
  return (
    <Explore title="Move One Patient">
      <RangeField label="Longest stay" value={last} min={9} max={60} onInput={setLast} show={(v) => `${v} days`} />
      <DotPlot x={x} xmin={0} xmax={62} marks={[{ x: s.mean, label: `mean ${fixed(s.mean, 1)}` }, { x: s.median, label: `median ${sig(s.median, 3)}` }]} label={`Dot plot of 11 hospital stays: mean ${fixed(s.mean, 1)} days, median ${sig(s.median, 3)} days.`} />
      <p>Mean {fixed(s.mean, 1)} days (SD {fixed(s.sd, 1)}); median {sig(s.median, 3)} days (IQR {sig(s.q1, 3)} to {sig(s.q3, 3)}).</p>
    </Explore>
  );
}

function SpreadOrPrecision() {
  const m = 10.8, sd = 1.5;
  return (
    <LessonTable numeric={[1, 2, 3]} columns={['Women', 'SD', 'SE', '95% CI of the mean']}
      rows={[25, 100, 400].map((n) => { const ci = ciMean(n, m, sd); return [String(n), fixed(sd, 1), fixed(sd / Math.sqrt(n), 3), `${fixed(ci[0], 1)} to ${fixed(ci[1], 1)}`]; })} />
  );
}

/* Two sets of 90 values with a little noise: one symmetrical, one with a long tail. */
const drawn = (() => {
  let kept = null;
  return () => {
    if (kept) return kept;
    const r = rngFrom(11);
    const z = Array.from({ length: 90 }, (_, i) => normal.ppf((i + 0.5) / 90) + 0.12 * (r() - 0.5));
    kept = { hb: z.map((v) => Number((11.4 + 1.3 * v).toFixed(1))), stay: z.map((v) => Number(Math.exp(1.5 + 0.75 * v).toFixed(1))) };
    return kept;
  };
})();
function Shapes() {
  const [which, setWhich] = useState('hb');
  const x = drawn()[which], s = summarise(x), hb = which === 'hb';
  const what = hb ? 'haemoglobin (g/dL)' : 'hospital stay (days)';
  return (
    <Explore title="Two Shapes">
      <Seg name="Variable" value={which} onChange={setWhich} options={[{ value: 'hb', label: 'Haemoglobin' }, { value: 'stay', label: 'Hospital stay' }]} />
      <Figure caption={`Histogram of ${what} in 90 people, with the normal curve that has the same mean and SD.`}><Histogram x={x} normal label={`Histogram of ${what}`} /></Figure>
      <Figure caption="Normal Q-Q plot: the points of a normal distribution follow the dashed line."><QQPlot x={x} ppf={normal.ppf} label={`Normal Q-Q plot of ${what}`} /></Figure>
      <p>Mean {fixed(s.mean, 1)}, SD {fixed(s.sd, 1)}, median {fixed(s.median, 1)}. {hb ? 'Mean and median agree, and the points keep to the line.' : 'The mean lies well above the median, the mean is less than twice the SD, and the points bend away from the line at the upper end.'}</p>
    </Explore>
  );
}

function Titres() {
  const x = [10, 20, 20, 40, 40, 80, 160, 320], s = summarise(x);
  return (
    <div>
      <p>Eight people have titres of {x.slice(0, -1).join(', ')} and {x[x.length - 1]} after a vaccine.</p>
      <Steps lines={[`Arithmetic mean: ${fixed(s.mean, 1)}, higher than six of the eight titres`, `Mean of the natural logarithms: ${fixed(Math.log(s.gmean), 3)}`, `Geometric mean: exp(${fixed(Math.log(s.gmean), 3)}) = ${fixed(s.gmean, 1)}`, `95% CI, turned back the same way: ${fixed(s.ciGmean[0], 1)} to ${fixed(s.ciGmean[1], 1)}`]} />
    </div>
  );
}

function Quartiles() {
  const s = sortNum([...STAYS, 28]);
  return <p>For the eleven stays above, SPSS gives quartiles of {sig(quantile(s, 0.25, 6), 3)} and {sig(quantile(s, 0.75, 6), 3)} days; R and Excel's QUARTILE.INC give {sig(quantile(s, 0.25, 7), 3)} and {sig(quantile(s, 0.75, 7), 3)}. Both are right: they follow different definitions. The difference fades in large samples. Name your software in the methods, and do not mix two programs in one table.</p>;
}

function MedianCI() {
  const s = summarise([...STAYS, 28]), c = s.ciMedian;
  return <p>The median of the eleven stays is {sig(s.median, 3)} days, with a 95% confidence interval from {sig(c.lo, 3)} to {sig(c.hi, 3)} days. The limits are the {ord(c.ranks[0])} and the {ord(c.ranks[1])} smallest values, picked by the binomial distribution. Ranks move in whole steps, so the true cover here is {fixed(100 * c.coverage, 1)}%. Any narrower pair would fall below 95%.</p>;
}

function FromPapers() {
  const n = 64, lo = 11.2, hi = 12.4, se = (hi - lo) / 3.92, sd = se * Math.sqrt(n), q1 = 10.6, q3 = 13.2;
  return (
    <div>
      <p>A meta-analysis needs a mean and an SD from every study, and many papers give something else.</p>
      <Steps lines={[`95% CI ${lo} to ${hi} with n = ${n}: SE = (${hi} − ${lo}) ÷ 3.92 = ${fixed(se, 3)}`, `SD = SE × √n = ${fixed(se, 3)} × ${Math.sqrt(n)} = ${fixed(sd, 2)}`, `IQR ${q1} to ${q3}: SD ≈ (${q3} − ${q1}) ÷ 1.35 = ${fixed((q3 - q1) / (2 * normal.ppf(0.75)), 2)}`]} />
      <p>The step from the IQR rests on a symmetrical distribution, and for small samples Wan and colleagues give a divisor that depends on n. For skewed data keep the median and quartiles, and pool medians or say why the study could not enter.</p>
    </div>
  );
}

export default lessonOf({
  id: 'describe', stage: 'analyse', bank: DESCRIBE, title: 'Describing Data',
  lede: 'Which summary and which figure suit a variable, what the standard deviation says that the standard error does not, and when the mean misleads.',
  refs: ['kirkwood', 'altmanSDSE', 'altmanBland1996skew', 'cole2015', 'hyndman', 'blandAltman1996ci', 'wan2014', 'sampl'],
  sections: [
    {
      title: 'The Type of Variable Decides',
      body: () => (
        <>
          <p>Ask first what kind of variable you have. The answer settles the summary, the figure and, later, the test.</p>
          <LessonTable columns={['Type', 'Example', 'Summary', 'Figure']} rows={[
            ['Nominal: names without an order', 'Blood group, block of residence', 'Number and percentage', 'Bar chart'],
            ['Ordinal: groups in an order', 'Grade of anaemia, stage of a cancer', 'Number and percentage', 'Bar chart, bars in their order'],
            ['Discrete: a count', 'Antenatal visits, episodes of fever', 'Median and IQR, or mean and SD', 'Bar chart or histogram'],
            ['Continuous: a measurement', 'Haemoglobin, birth weight', 'Mean and SD; median and IQR when skewed', 'Histogram, box plot'],
          ]} />
          <p>A number is not always a quantity. Code 3 for a source of water is a name written as a digit, and a pain score of 8 is not twice a pain score of 4.</p>
          <Check id="type" seed={4} />
        </>
      ),
    },
    {
      title: 'Mean or Median?',
      body: () => (
        <>
          <p>Eleven patients stay in a ward for 2, 3, 3, 4, 4, 5, 5, 6, 7, 9 and 28 days. One long stay pulls the mean up, while the median, the sixth value in order, does not move.</p>
          <LongStay />
          <p>Give the <strong>Mean and Standard Deviation (SD)</strong> when the distribution is roughly symmetrical. Give the <strong>Median and Interquartile Range (IQR)</strong> when it has a long tail. There is one exception to remember: for planning beds or money you still need the mean, because the mean times the number of patients gives the total.</p>
        </>
      ),
    },
    {
      title: 'Standard Deviation and Standard Error',
      body: () => (
        <>
          <p>The <strong>SD</strong> describes people: how far they lie from their mean. The <strong>Standard Error (SE)</strong> describes the mean: how far it may lie from the truth because you studied a sample. SE = SD ÷ √n, so it shrinks as the sample grows, and the SD does not.</p>
          <p>Suppose women have a mean haemoglobin of 10.8 g/dL and an SD of 1.5 g/dL:</p>
          <SpreadOrPrecision />
          <p>Describe your participants with the SD. Show the precision of an estimate with a 95% confidence interval. "10.8 ± 0.15" helps nobody: write SD or SE every time.</p>
        </>
      ),
    },
    {
      title: 'Percentages',
      body: () => (
        <ul>
          <li>Show the numbers behind it: "14 of 20 (70%)". With fewer than about 20 people, the numbers alone say more.</li>
          <li>Take the right denominator. People with no answer do not belong in it; say how many they were.</li>
          <li>Whole percentages are enough. Below 10%, one decimal helps.</li>
          <li>A rise from 40% to 50% is 10 percentage points, and a relative rise of 25%. Say which one you mean.</li>
        </ul>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Mean and SD for a hospital stay, a delay or an expense with a long tail.</li>
          <li>"±" without saying whether SD or SE follows.</li>
          <li>The mean of codes, as if "2 = tube well, 3 = river" were amounts.</li>
          <li>Percentages of a subgroup without the size of the subgroup.</li>
          <li>Six digits copied from the software: 10.8 g/dL, not 10.7834.</li>
        </ul>
      ),
    },
    {
      title: 'Is It Roughly Normal?', depth: 'intermediate',
      body: () => (
        <>
          <p>Look before you test. A histogram shows the shape, and a normal Q-Q plot shows where the data leave it.</p>
          <Shapes />
          <p>Reading somebody else's paper, you have only the summary. For a measure that cannot be negative, a mean smaller than twice the SD points to a long tail on the right (Altman and Bland, 1996).</p>
          <Callout mark="Tests of normality">
            <p>The Shapiro-Wilk test answers a question you seldom have. In 10 patients it misses strong skew, and in 3,000 it reports departures too small to matter. The shape of the data and the size of the sample decide the method. The p-value does not.</p>
          </Callout>
          <p>How much this matters for a t-test is part of <LessonLink id="tests">Choosing a Test</LessonLink>.</p>
        </>
      ),
    },
    { title: 'Quartiles Differ Between Programs', depth: 'intermediate', body: Quartiles },
    {
      title: 'How Many Digits?', depth: 'intermediate',
      body: () => (
        <>
          <p>Too many digits hide the message. Cole's rules (2015) are easy to keep:</p>
          <ul>
            <li>SD to one or two significant digits, and the mean to the same decimal place: birth weight 2,780 g (SD 410).</li>
            <li>Percentages as whole numbers, with one decimal below 10%.</li>
            <li>Ratios to two or three significant digits: 0.76, 1.05, 4.2, 11.3.</li>
            <li>Round once, at the end. Every step before it keeps all the digits.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Logarithms and the Geometric Mean', depth: 'advanced',
      body: () => (
        <>
          <p>Titres, parasite counts and many laboratory values spread by multiplication: from 20 to 40 is the same step as from 160 to 320. On a logarithmic scale such data often become symmetrical. Average the logarithms, turn the average back, and you have the <strong>Geometric Mean</strong>.</p>
          <MathView block html={texd`\bar{x}_g = \exp\left(\frac{1}{n}\sum_{i=1}^{n}\ln x_i\right)`} />
          <Titres />
          <p>The interval is wider above than below, as it should be. When two groups are compared, a difference of logarithms turns back into a <em>ratio</em> of geometric means, so write "1.8 times higher" and never "0.6 log units" alone. An SD of logarithms has no such simple meaning: give the interval or the quartiles in the original units. A value of zero has no logarithm; adding 1 to every count is common, and has to be stated.</p>
        </>
      ),
    },
    { title: 'A Confidence Interval for the Median', depth: 'advanced', body: MedianCI },
    {
      title: 'An SD From Somebody Else\'s Paper', depth: 'advanced',
      body: () => (<><FromPapers /><p>The <ToolLink id="meta-analysis">meta-analysis tool</ToolLink> takes means and SDs once you have them.</p></>),
    },
  ],
});
