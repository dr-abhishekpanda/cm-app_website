/* Lesson: agreement and reliability. */
import { useState } from 'preact/hooks';
import { cohenKappa, blandAltman } from '../../engine/agreement.js';
import { fixed } from '../../engine/format.js';
import { MathView, Callout, RangeField } from '../../ui/core.jsx';
import { BlandAltmanPlot, LinePlot } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink } from './page.jsx';
import { AGREEMENT } from '../practice/agreement.js';

const pct = (x, dp = 0) => `${fixed(100 * x, dp)}%`, neg = (x, dp) => `${x < 0 ? '−' : ''}${fixed(Math.abs(x), dp)}`;
const FILMS = [[40, 10], [6, 64]], K = cohenKappa(FILMS);

/* Blood pressure of twenty people by two devices, invented. */
const OLD = [98, 104, 107, 111, 114, 116, 119, 121, 124, 126, 128, 131, 134, 138, 141, 146, 150, 157, 164, 172], NOISE = [2, -3, 1, 4, -2, -5, 3, 0, 5, -1, -4, 2, 6, -3, 1, -2, 4, -6, 3, -1];
const corr = (x, y) => { const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n; let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return a / Math.sqrt(b * c); };

function Devices() {
  const [shift, setShift] = useState(6);
  const y = OLD.map((v, i) => v + NOISE[i] + shift), r = blandAltman(y, OLD);
  return (
    <Explore title="Spoil the New Device">
      <RangeField label="Added to every reading of the new device" value={shift} min={0} max={30} onInput={setShift} show={(v) => `${v} mmHg`} />
      <Figure caption="Each point is a person: the mean of the two readings, and the difference, new minus old (invented).">
        <BlandAltmanPlot avg={r.avg} diff={r.diff} bias={r.bias} loa={r.loa} yLabel="Difference (mmHg)" label={`Bland-Altman plot with a bias of ${neg(r.bias, 1)} and limits of agreement from ${neg(r.loa[0], 1)} to ${neg(r.loa[1], 1)} mmHg`} />
      </Figure>
      <LessonTable numeric={[1]} columns={['What the paper reports', 'Value']} rows={[['Correlation between the devices', fixed(corr(OLD, y), 2)], ['Mean difference (bias)', `${neg(r.bias, 1)} mmHg`], ['Limits of agreement', `${neg(r.loa[0], 1)} to ${neg(r.loa[1], 1)} mmHg`]]} />
      <p>The correlation does not notice anything. The bias does.</p>
    </Explore>
  );
}

/** Two readers who each find 90% of what is there and call 5% of the healthy ill, making their mistakes apart. */
const readers = (p, se = 0.9, sp = 0.95) => { const a = p * se * se + (1 - p) * (1 - sp) ** 2, d = p * (1 - se) ** 2 + (1 - p) * sp * sp, y = p * se + (1 - p) * (1 - sp), pe = y * y + (1 - y) ** 2; return { po: a + d, k: (a + d - pe) / (1 - pe) }; };
function Paradox() {
  const [p, setP] = useState(20);
  const xs = Array.from({ length: 99 }, (_, i) => i + 1), now = readers(p / 100);
  return (
    <Explore title="Same Readers, Rarer Disease">
      <p>Two readers never change: each finds 90% of the shadows, and sees one in 5% of clean films.</p>
      <RangeField label="Films with a shadow" value={p} min={1} max={99} onInput={setP} show={(v) => `${v}%`} />
      <Figure caption="Kappa and the share of films on which they agree, by how common the shadow is.">
        <LinePlot xs={xs} ys={xs.map((x) => readers(x / 100).k)} name="Kappa" others={[{ ys: xs.map((x) => readers(x / 100).po), label: 'Agreement' }]} yFmt={(v) => fixed(v, 2)} xLabel="Films with a shadow (%)" mark={{ x: p, y: now.k, label: fixed(now.k, 2) }} label={`With a shadow on ${p}% of films kappa is ${fixed(now.k, 2)} and the agreement ${pct(now.po)}`} />
      </Figure>
      <p>They agree on {pct(now.po)} of the films, and kappa is <strong>{fixed(now.k, 2)}</strong>. Two studies with the same readers can print very different kappas.</p>
    </Explore>
  );
}

function Alpha() {
  const [k, setK] = useState(8);
  const [r, setR] = useState(0.3);
  const a = (n) => (n * r) / (1 + (n - 1) * r), xs = Array.from({ length: 39 }, (_, i) => i + 2);
  return (
    <Explore title="A Longer Scale Has a Higher Alpha">
      <RangeField label="Items" value={k} min={2} max={40} onInput={setK} />
      <RangeField label="Mean correlation between two items" value={r} min={0.05} max={0.8} step={0.05} onInput={setR} show={(v) => fixed(v, 2)} />
      <Figure caption="Cronbach's alpha by the number of items, for items that are alike."><LinePlot xs={xs} ys={xs.map(a)} yFmt={(v) => fixed(v, 2)} xLabel="Items" mark={{ x: k, y: a(k), label: fixed(a(k), 2) }} label={`Alpha is ${fixed(a(k), 2)} with ${k} items`} /></Figure>
      <p>{k} items with a correlation of {fixed(r, 2)} give an alpha of <strong>{fixed(a(k), 2)}</strong>. Set the items to 40 and the correlation to 0.10: hardly related questions reach {fixed(4 / 4.9, 2)}.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'agreement', stage: 'analyse', bank: AGREEMENT, title: 'Do They Agree?',
  lede: 'Two readers of one film, two devices on one arm, two doctors and one grade. How to measure agreement, and why a high correlation is not enough.',
  refs: ['cohen60', 'landisKoch', 'cohen68', 'blandAltman86', 'blandAltman99', 'giavarina2015', 'kooLi', 'feinstein1990', 'byrt1993', 'blandAltman1997alpha', 'tavakol', 'grras'],
  sections: [
    {
      title: 'Two Readers, 120 Films',
      body: () => (
        <>
          <LessonTable numeric={[1, 2, 3]} columns={['First reader', 'Second: shadow', 'Second: none', 'Total']} rows={[['Shadow', '40', '10', '50'], ['None', '6', '64', '70'], ['Total', '46', '74', '120']]} />
          <p>They agree on 40 + 64 = 104 films, or {pct(K.po, 1)}. That sounds good. But two people who said "shadow" as often as these two, and never looked at the film, would agree on {pct(K.pe, 1)}. <strong>Kappa</strong> asks how much of the rest they achieved:</p>
          <MathView block html={texd`\kappa = \frac{\text{seen} - \text{chance}}{1 - \text{chance}}`} />
          <Steps lines={[`Kappa: (${fixed(K.po, 3)} − ${fixed(K.pe, 3)}) ÷ (1 − ${fixed(K.pe, 3)}) = ${fixed(K.kappa, 2)} (95% CI ${fixed(K.ci[0], 2)} to ${fixed(K.ci[1], 2)})`]} />
          <p>0 is chance, 1 is perfect. Landis and Koch (1977) call 0.41 to 0.60 moderate, 0.61 to 0.80 substantial, and more almost perfect. The names are a convention. A mistake in a blood group and a mistake in a skin type do not deserve the same scale.</p>
          <Check id="kappa" seed={3} />
        </>
      ),
    },
    {
      title: 'Which Method?',
      body: () => (
        <LessonTable columns={['You compare', 'Example', 'Method']} rows={[
          ['Categories without an order', 'Cause of death, by two doctors', 'Cohen\'s kappa'],
          ['Categories with an order', 'Mild, moderate, severe', 'Weighted kappa'],
          ['Two devices, in units', 'Two blood pressure cuffs', 'Bland and Altman: bias and limits of agreement'],
          ['Several raters, a measurement', 'Three nurses measure an arm', 'Intraclass correlation (ICC)'],
          ['Questions to be added up', 'Ten items on stigma', 'Cronbach\'s alpha'],
        ]} />
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>A correlation, or a paired t-test, as proof of agreement.</li>
          <li>"Kappa is significant (p &lt; 0.001)". It only says that they do better than dice.</li>
          <li>Readers who knew what the other had written.</li>
          <li>"Reliable" for "right". Two readers can share the same mistake.</li>
          <li>A test sample of clear cases only. Doubtful ones are where people differ.</li>
        </ul>
      ),
    },
    { title: 'Two Devices', depth: 'intermediate', body: () => (<><p>Plot the difference against the mean of the two readings. The mean difference is the <strong>Bias</strong>. Bias ± 1.96 standard deviations are the <strong>Limits of Agreement</strong>: 95 of 100 people should lie between them.</p><Devices /><p>Whether the limits are narrow enough is no statistical question. Decide before the study which difference would change a treatment. Look at the shape too: if the points climb or fan out, one bias and one pair of limits do not fit all.</p></>) },
    {
      title: 'The ICC, and Its Forms', depth: 'intermediate',
      body: () => (
        <>
          <p>The ICC is the share of all variation that lies between people, and not between readings of one person. It has several forms, and they give different numbers for the same data. Three questions find yours:</p>
          <LessonTable columns={['Question', 'If yes', 'If no']} rows={[
            ['Do the raters stand for others like them?', 'Random effects', 'Mixed effects'],
            ['Is a steady error of one rater a problem?', 'Absolute agreement', 'Consistency'],
            ['Will one person measure in the main study?', 'Single rater', 'Mean of k raters'],
          ]} />
          <p>Koo and Li (2016) call an ICC below 0.50 poor, up to 0.75 moderate, up to 0.90 good, and more excellent. Judge by the interval. An ICC of 0.84 from 20 patients may be anything from moderate to excellent.</p>
          <Check id="icc-form" seed={5} />
        </>
      ),
    },
    { title: 'Grades With an Order', depth: 'intermediate', body: () => <p>Between "mild" and "severe" lies more than between "mild" and "moderate". <strong>Weighted Kappa</strong> gives credit for near misses, with linear or quadratic weights. Name the weights in the paper. Quadratic weights give the higher figure as a rule, and nearly the same one as an ICC.</p> },
    { title: 'High Agreement, Low Kappa', depth: 'advanced', body: () => (<><Paradox /><p>Feinstein and Cicchetti described this in 1990. Print the whole table, and give the agreement on "yes" and on "no" apart from each other: 2a ÷ (2a + b + c), and 2d ÷ (2d + b + c).</p></>) },
    { title: 'What Alpha Does Not Say', depth: 'advanced', body: () => (<><Alpha /><p>Alpha does not show that a scale has one dimension, that it is valid, or that a person would answer the same next week. For those questions there are factor analysis, comparison with a standard, and a second round.</p></>) },
    {
      title: 'Error in Units', depth: 'advanced',
      body: () => (
        <>
          <p>An ICC has no unit, and depends on how much the people differ. The same nurse with the same cuff gets a high ICC in a hospital and a low one among healthy recruits. The <strong>Standard Error of Measurement (SEM)</strong> stays the same:</p>
          <MathView block html={texd`\text{SEM} = SD \times \sqrt{1 - ICC}`} />
          <Steps lines={['A pain score: SD 10 points, ICC 0.84', `SEM: 10 × √0.16 = ${fixed(4, 1)} points`, `Smallest change beyond error in one patient: 1.96 × √2 × 4 = ${fixed(1.96 * Math.SQRT2 * 4, 1)} points`]} />
          <p>A patient whose score falls by 6 points may be better, or may have had a good morning.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="agreement">agreement tool</ToolLink> works out kappa (plain, weighted, for several raters), all six forms of the ICC, limits of agreement and alpha, each with its interval.</p></Callout>
        </>
      ),
    },
  ],
});
