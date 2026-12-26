/* Lesson: diagnostic accuracy. */
import { useState } from 'preact/hooks';
import { postTest } from '../../engine/diag.js';
import { normal } from '../../engine/dist.js';
import { fixed, count } from '../../engine/format.js';
import { MathView, Callout, RangeField } from '../../ui/core.jsx';
import { LinePlot, RocPlot } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink } from './page.jsx';
import { DIAGNOSTIC } from '../practice/diagnostic.js';

const T = { tp: 90, fn: 10, fp: 40, tn: 360 };
const pct = (x, k = 0) => `${fixed(100 * x, k)}%`;

/** A thousand people as dots: with the disease and found, missed, false alarms, and rightly cleared. */
function Thousand({ se, sp, prev }) {
  const D = Math.round(1000 * prev), tp = Math.round(D * se), fp = Math.round((1000 - D) * (1 - sp)), cls = (i) => (i < tp ? 'tp' : i < D ? 'fn' : i < D + fp ? 'fp' : 'tn');
  const fill = { tp: 'var(--primary)', fn: 'none', fp: 'var(--accent)', tn: 'var(--line)' };
  return (
    <svg class="plot" viewBox="0 0 400 206" role="img" aria-label={`Of 1,000 people ${tp} have the disease and test positive, ${D - tp} have it and test negative, ${fp} are false positives and ${1000 - D - fp} are true negatives`}>
      {Array.from({ length: 1000 }, (_, i) => { const k = cls(i); return <circle cx={4 + (i % 50) * 8} cy={4 + Math.floor(i / 50) * 10.4} r={k === 'fn' ? 2.7 : 3.1} fill={fill[k]} stroke={k === 'fn' ? 'var(--danger)' : 'none'} stroke-width="1.5" />; })}
    </svg>
  );
}
const Key = ({ items }) => <p class="small keyline">{items.map(([c, t, ring]) => <span><i style={ring ? `background:none;border:2px solid ${c}` : `background:${c}`} />{t}</span>)}</p>;

function Prevalence() {
  const [prev, setPrev] = useState(20);
  const [se, setSe] = useState(90);
  const [sp, setSp] = useState(90);
  const D = Math.round(10 * prev), tp = Math.round((D * se) / 100), fp = Math.round(((1000 - D) * (100 - sp)) / 100), tn = 1000 - D - fp, fn = D - tp;
  return (
    <Explore title="A Thousand People">
      <RangeField label="Prevalence" value={prev} min={0.5} max={60} step={0.5} onInput={setPrev} show={(v) => `${v}%`} />
      <RangeField label="Sensitivity" value={se} min={50} max={100} onInput={setSe} show={(v) => `${v}%`} />
      <RangeField label="Specificity" value={sp} min={50} max={100} onInput={setSp} show={(v) => `${v}%`} />
      <Figure><Thousand se={se / 100} sp={sp / 100} prev={prev / 100} /></Figure>
      <Key items={[['var(--primary)', `${tp} found`], ['var(--danger)', `${fn} missed`, true], ['var(--accent)', `${fp} false alarms`], ['var(--line)', `${tn} cleared`]]} />
      <p>{tp + fp} people test positive, and {tp} of them have the disease: a positive predictive value of <strong>{tp + fp ? pct(tp / (tp + fp)) : 'none'}</strong>. A negative result is right in {tn + fn ? pct(tn / (tn + fn), 1) : 'none'}.</p>
    </Explore>
  );
}

function Fagan() {
  const [p, setP] = useState(30);
  const [lr, setLr] = useState(9);
  const after = postTest(p / 100, lr), LRS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 9, 20, 50];
  return (
    <Explore title="Before and After the Test">
      <RangeField label="Probability before the test" value={p} min={1} max={90} onInput={setP} show={(v) => `${v}%`} />
      <RangeField label="Likelihood ratio of the result" value={LRS.indexOf(lr)} min={0} max={LRS.length - 1} onInput={(i) => setLr(LRS[i])} show={(i) => String(LRS[i])} />
      <p>Probability after the test: <strong>{pct(after)}</strong>. {lr >= 10 || lr <= 0.1 ? 'A result this strong usually settles the matter.' : lr > 0.5 && lr < 2 ? 'A result like this changes nothing: do not order the test for it.' : 'The result moves the probability, and may need another test beside it.'}</p>
    </Explore>
  );
}

/** Two groups on one scale, and a cut-off between them. */
function Humps({ cut, gap }) {
  const W = 400, H = 136, lo = -3.2, hi = gap + 3.2, X = (v) => ((v - lo) / (hi - lo)) * W, Y = (y) => H - 14 - y * 240, xs = Array.from({ length: 121 }, (_, i) => lo + ((hi - lo) * i) / 120);
  const line = (m) => xs.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(normal.pdf(x - m)).toFixed(1)}`).join('');
  const area = (m) => { const a = xs.filter((x) => x >= cut); return a.length ? `M${X(cut).toFixed(1)},${Y(0)}L${[cut, ...a].map((x) => `${X(x).toFixed(1)},${Y(normal.pdf(x - m)).toFixed(1)}`).join('L')}L${W},${Y(0)}Z` : ''; };
  return (
    <svg class="plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Two overlapping distributions, people without and with the disease, and the cut-off; the shaded parts test positive">
      <path d={area(0)} fill="var(--accent)" opacity=".45" /><path d={area(gap)} fill="var(--primary)" opacity=".3" />
      <path d={line(0)} fill="none" stroke="var(--accent)" stroke-width="2" /><path d={line(gap)} fill="none" stroke="var(--primary)" stroke-width="2" />
      <line class="axis" x1="0" x2={W} y1={Y(0)} y2={Y(0)} /><line x1={X(cut)} x2={X(cut)} y1="18" y2={Y(0)} stroke="var(--ink)" stroke-width="1.5" />
      <text class="lab" x={Math.max(34, Math.min(W - 34, X(cut)))} y="12" text-anchor="middle">cut-off</text>
    </svg>
  );
}
function Roc() {
  const [cut, setCut] = useState(1);
  const [gap, setGap] = useState(2);
  const se = normal.sf(cut - gap), fpr = normal.sf(cut), auc = normal.cdf(gap / Math.SQRT2), xs = Array.from({ length: 101 }, (_, i) => i / 100);
  return (
    <Explore title="Move the Cut-Off">
      <RangeField label="Cut-off" value={cut} min={-2} max={5} step={0.1} onInput={setCut} show={(v) => fixed(v, 1)} />
      <RangeField label="Distance between the two groups" value={gap} min={0} max={4} step={0.2} onInput={setGap} show={(v) => `${fixed(v, 1)} SD`} />
      <Figure caption="People without the disease on the left, with the disease on the right. Everybody beyond the cut-off tests positive."><Humps cut={cut} gap={gap} /></Figure>
      <Figure caption="The ROC curve: sensitivity against 1 − specificity over all cut-offs. The dot is the cut-off above, and the diagonal is a coin toss.">
        <RocPlot curves={[{ path: xs.map((f) => [f, f === 0 ? 0 : f === 1 ? 1 : normal.sf(normal.isf(f) - gap)]) }]} marks={[{ fpr, tpr: se, label: 'cut-off' }]} label={`ROC curve with an area of ${fixed(auc, 2)}; at the cut-off the sensitivity is ${pct(se)} and the specificity ${pct(1 - fpr)}`} />
      </Figure>
      <p>Sensitivity {pct(se)}, specificity {pct(1 - fpr)}. The <strong>Area Under the Curve (AUC)</strong> is {fixed(auc, 2)}, and the cut-off does not change it. Only a better test, with groups further apart, does.</p>
    </Explore>
  );
}

/** Net benefit of a well-calibrated score (its groups 1.9 SD apart) and of treating everybody, where 10% have the disease. */
const NB = (() => {
  const prev = 0.1, D = 1.9, odds = (t) => t / (1 - t);
  const at = (t) => { const x = Math.log(odds(t) / odds(prev)) / D + D / 2; return { tp: prev * normal.sf(x - D), fp: (1 - prev) * normal.sf(x) }; };
  const nb = ({ tp, fp }, t) => tp - fp * odds(t), all = { tp: prev, fp: 1 - prev }, xs = Array.from({ length: 40 }, (_, i) => i + 1);
  return { at, nb, all, xs, model: xs.map((x) => nb(at(x / 100), x / 100)), everybody: xs.map((x) => { const v = nb(all, x / 100); return v < -1e-9 ? null : Math.max(0, v); }) };
})();
function Benefit() {
  const n = 1000, t = 0.1, m = NB.at(t), tp = Math.round(n * m.tp), fp = Math.round(n * m.fp);
  return (
    <>
      <p>A test with a high AUC can still be useless, if no result would change what you do. Start from the action. If you would treat at a risk of 10%, then one treated patient is worth nine false alarms, and the <strong>Net Benefit</strong> counts them so:</p>
      <MathView block html={texd`\text{Net benefit} = \frac{TP}{n} - \frac{FP}{n} \times \frac{p_t}{1 - p_t}`} />
      <Steps lines={[`Use the score (${tp} true and ${fp} false positives in ${count(n)}): ${fixed(NB.nb({ tp: tp / n, fp: fp / n }, t), 3)}`, `Treat everybody (100 and 900): ${fixed(NB.nb(NB.all, t), 3)}`, 'Treat nobody: 0']} />
      <Figure caption="Net benefit by the risk at which you would treat, for a score with an AUC of 0.91 and a disease that 10% have.">
        <LinePlot xs={NB.xs} ys={NB.model} name="Use the score" others={[{ ys: NB.everybody, label: 'Treat everybody' }]} yMax={0.1} yFmt={(v) => fixed(v, 3)} xLabel="Threshold risk (%)" label="Net benefit against the threshold: the score lies above treating everybody, which reaches zero at 10%" />
      </Figure>
      <p>A model earns its place where its net benefit lies above both simple rules, over the thresholds that patients and doctors would accept (Vickers and Elkin, 2006).</p>
    </>
  );
}

export default lessonOf({
  id: 'diagnostic', stage: 'analyse', bank: DIAGNOSTIC, title: 'How Good Is a Test?',
  lede: 'What sensitivity and specificity promise, why a positive result may mean little, and how to use a test at the bedside and in a village.',
  refs: ['altmanBland94a', 'altmanBland94b', 'altmanBland94c', 'deeksAltman', 'ransohoff', 'leeflang', 'ewald', 'stard', 'vickers2006'],
  sections: [
    {
      title: 'Four Numbers From One Table',
      body: () => (
        <>
          <p>A rapid test for tuberculosis is compared with culture in 500 patients with a cough. Culture is the <strong>Reference Standard</strong>: it stands for the truth.</p>
          <LessonTable numeric={[1, 2, 3]} columns={['Rapid test', 'TB', 'No TB', 'Total']} rows={[['Positive', '90', '40', '130'], ['Negative', '10', '360', '370'], ['Total', '100', '400', '500']]} />
          <Steps lines={[`Sensitivity: 90 of 100 with TB test positive = ${pct(T.tp / (T.tp + T.fn))}`, `Specificity: 360 of 400 without TB test negative = ${pct(T.tn / (T.tn + T.fp))}`, `Positive predictive value: 90 of 130 positives have TB = ${pct(T.tp / (T.tp + T.fp))}`, `Negative predictive value: 360 of 370 negatives are free of TB = ${pct(T.tn / (T.tn + T.fn))}`]} />
          <p>Sensitivity and specificity run <em>down</em> the columns: they start from the truth. Predictive values run <em>across</em> the rows: they start from the result, which is what the doctor has in hand.</p>
          <Check id="name" seed={6} />
        </>
      ),
    },
    {
      title: 'Prevalence Changes the Meaning',
      body: () => (
        <>
          <p>Take the same test from the clinic to a village. The test has not changed; the people have.</p>
          <Prevalence />
          <p>Bring the prevalence down to 1%. Most positives are now false alarms, although the test is as good as before. This is why a positive screening test is never a diagnosis, and why it needs a second, more specific test.</p>
        </>
      ),
    },
    {
      title: 'Which Quality Do You Need?',
      body: () => (
        <ul>
          <li><strong>Sensitivity</strong>, when a missed patient is the greater harm: blood banks, newborn screening, a red-flag question in triage. A negative result of a very sensitive test helps to rule the disease out.</li>
          <li><strong>Specificity</strong>, when a false alarm is the greater harm: before surgery, before toxic treatment, before telling someone that they have HIV. A positive result of a very specific test helps to rule the disease in.</li>
        </ul>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Reading "sensitivity 95%" as "95% of positives have the disease".</li>
          <li>Taking the predictive values of a paper to a place with another prevalence.</li>
          <li>Reporting "accuracy 98%" for a disease that 2% have. Calling everybody healthy does as well.</li>
          <li>Comparing sick patients with healthy volunteers, and calling it a clinical study.</li>
        </ul>
      ),
    },
    {
      title: 'Likelihood Ratios', depth: 'intermediate',
      body: () => (
        <>
          <p>A <strong>Likelihood Ratio (LR)</strong> says how much a result shifts the odds of disease. For a positive result it is sensitivity ÷ (1 − specificity), and for a negative one (1 − sensitivity) ÷ specificity. In the table above: 0.90 ÷ 0.10 = 9, and 0.10 ÷ 0.90 = 0.11.</p>
          <MathView block html={texd`\text{Odds after} = \text{Odds before} \times LR`} />
          <Fagan />
          <p>Likelihood ratios also work for tests with more than two results. Give one for each level ("trace", "1+", "2+"), and nothing is lost to a cut-off.</p>
        </>
      ),
    },
    { title: 'Cut-Offs and the ROC Curve', depth: 'intermediate', body: Roc },
    {
      title: 'How Accuracy Studies Mislead', depth: 'intermediate',
      body: () => (
        <LessonTable columns={['What happened', 'Name', 'Effect']} rows={[
          ['Advanced cases against healthy people', 'Spectrum bias', 'Both figures too high'],
          ['Only positives get the reference standard', 'Partial verification', 'Sensitivity too high, specificity too low'],
          ['The reader of one test knew the other', 'Review bias', 'Agreement too good'],
          ['The new test is part of the reference standard', 'Incorporation bias', 'Both figures too high'],
          ['The reference standard itself makes mistakes', 'Imperfect standard', 'Usually both too low, when the errors are independent'],
        ]} />
      ),
    },
    {
      title: 'Is Sensitivity a Fixed Property?', depth: 'advanced',
      body: () => (
        <>
          <p>Textbooks say that sensitivity and specificity do not depend on prevalence. By arithmetic they need not. In practice both vary from place to place, because the patients do: a referral hospital sees advanced disease, a health centre early disease. In 23 meta-analyses sensitivity or specificity moved by up to 40 percentage points between the settings with the lowest and the highest prevalence (Leeflang and colleagues, 2013). Use figures from a setting like your own.</p>
          <p>Accuracy also shrinks when a cut-off meets new patients. The "best" cut-off of one sample uses its chance features, which matters most in studies with fewer than 50 patients who have the disease (Ewald, 2006). Fix the cut-off before the study, or test it on other patients.</p>
        </>
      ),
    },
    { title: 'Accuracy Is Not Usefulness', depth: 'advanced', body: Benefit },
    {
      title: 'Discrimination and Calibration', depth: 'advanced',
      body: () => (
        <>
          <p>A risk score has two duties. It should put patients in the right order (<strong>Discrimination</strong>, the AUC), and a risk of 20% should mean 20 in 100 (<strong>Calibration</strong>). A score made elsewhere often keeps the first and loses the second, because the disease is rarer or more common here. Plot the observed risk against the predicted one before you use it, and recalibrate on local data.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="diagnostic">diagnostic tool</ToolLink> works out these measures with confidence intervals, at any prevalence, and compares two tests on the same patients.</p></Callout>
        </>
      ),
    },
  ],
});
