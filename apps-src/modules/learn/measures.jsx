/* Lesson: frequency, association and impact. */
import { useState } from 'preact/hooks';
import { twoByTwo, personTime, matchedPairs } from '../../engine/epi.js';
import { fixed, count, ratio } from '../../engine/format.js';
import { MathView, Callout, RangeField } from '../../ui/core.jsx';
import { LinePlot, PercentBars } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { MEASURES } from '../practice/measures.js';

/** The pool: new cases flow in, cures and deaths flow out, and the level is the prevalence. */
function PoolFigure({ level, inflow }) {
  // The pool is full at 55%, the most that the two sliders can give.
  const h = Math.max(1.5, 76 * Math.min(1, level / 0.55)), w = (2 + 10 * Math.min(1, inflow / 60)).toFixed(1), pipe = { fill: 'none', stroke: 'var(--primary)', 'stroke-width': w };
  return (
    <svg class="plot" viewBox="0 0 340 132" role="img" aria-label={`A pool that new cases enter and that cures and deaths leave; its level is the prevalence, ${fixed(100 * level, 1)}%`} style="max-width:460px;margin:0 auto">
      <path d={`M20,20H140V${(106 - h).toFixed(1)}`} {...pipe} />
      <text class="lab" x="20" y="48">New cases:</text><text class="lab" x="20" y="62">incidence</text>
      <rect x="116" y={106 - h} width="108" height={h} fill="var(--primary)" opacity="0.32" />
      <path d="M116,32V106H224V32" fill="none" stroke="var(--ink-soft)" stroke-width="2" />
      <text class="lab" x="170" y="124" text-anchor="middle">Prevalence {fixed(100 * level, 1)}%</text>
      <path d="M225,97H322" {...pipe} />
      <text class="lab" x="236" y="70">Cured, died,</text><text class="lab" x="236" y="84">moved away</text>
    </svg>
  );
}

function Pool() {
  const [inc, setInc] = useState(20);
  const [years, setYears] = useState(5);
  const x = (inc / 1000) * years, p = x / (1 + x);
  return (
    <Explore title="Fill the Pool">
      <RangeField label="New cases per 1,000 a year" value={inc} min={1} max={60} onInput={setInc} />
      <RangeField label="Duration of the disease" value={years} min={0.5} max={20} step={0.5} onInput={setYears} show={(v) => `${v} years`} />
      <Figure><PoolFigure level={p} inflow={inc} /></Figure>
      <p>With {inc} new cases per 1,000 healthy people a year, each lasting {years} years, about {fixed(1000 * p, 0)} in 1,000 people have the disease at any time. A drug that keeps patients alive without curing them raises the prevalence. That is good news, and the incidence has not moved.</p>
    </Explore>
  );
}

const T = [[48, 252], [24, 276]];
function Strength() {
  const r = twoByTwo(T, { design: 'cohort' }), p1 = T[0][0] / 300, p0 = T[1][0] / 300;
  return (
    <>
      <p>A cohort follows 300 pregnant women who chew tobacco and 300 who do not. Low birth weight occurs in {T[0][0]} and {T[1][0]} babies.</p>
      <LessonTable numeric={[1, 2, 3]} columns={['Tobacco', 'Low weight', 'Normal weight', 'Risk']} rows={[['Chews', '48', '252', `${fixed(100 * p1, 0)}%`], ['Does not chew', '24', '276', `${fixed(100 * p0, 0)}%`]]} />
      <Steps lines={[`Relative risk: ${fixed(100 * p1, 0)} ÷ ${fixed(100 * p0, 0)} = ${fixed(p1 / p0, 1)}`, `Odds ratio: (48 × 276) ÷ (252 × 24) = ${fixed(r.or.est, 2)}`]} />
      <p>The <strong>Relative Risk (RR)</strong> says that the risk is doubled. A case-control study cannot give it, because the investigator decides how many cases and how many controls there are. Its measure is the <strong>Odds Ratio (OR)</strong>, which comes close to the relative risk when the disease is rare.</p>
      <p>Read a ratio against 1: above it the exposure goes with more disease, below it with less. An RR of 0.7 means a risk that is 30% lower.</p>
    </>
  );
}

function Benefit() {
  const [base, setBase] = useState(20);
  const rr = 0.75, treated = base * rr, arr = base - treated;
  return (
    <Explore title="Same Relative Risk, Different Benefit">
      <RangeField label="Risk without the drug" value={base} min={1} max={60} onInput={setBase} show={(v) => `${v}%`} />
      <Figure caption="Risk of a stroke in ten years without and with a drug whose relative risk is always 0.75."><PercentBars items={[{ label: 'Without', pct: base }, { label: 'With', pct: treated }]} label={`Risk without the drug ${base}%, with it ${fixed(treated, 1)}%`} /></Figure>
      <p>Strokes prevented among 100 patients: {fixed(arr, 1)}. <strong>Number Needed to Treat (NNT)</strong>: {count(Math.ceil(100 / arr - 1e-9))}.</p>
    </Explore>
  );
}

function OddsAndRisk() {
  const [p0, setP0] = useState(40);
  const or = 3, rr = (p) => or / (1 - p / 100 + (p / 100) * or), xs = Array.from({ length: 80 }, (_, i) => i + 1);
  return (
    <Explore title="An Odds Ratio of 3">
      <RangeField label="Risk in the unexposed" value={p0} min={1} max={80} onInput={setP0} show={(v) => `${v}%`} />
      <Figure caption="The relative risk behind an odds ratio of 3, by the risk in the unexposed (%)."><LinePlot xs={xs} ys={xs.map(rr)} yMax={3} yFmt={(v) => fixed(v, 2)} xLabel="Risk in the unexposed (%)" mark={{ x: p0, y: rr(p0), label: `RR ${fixed(rr(p0), 2)}` }} label={`Relative risk ${fixed(rr(p0), 2)} at a baseline risk of ${p0}%`} /></Figure>
      <p>At a risk of {p0}% an odds ratio of 3 is a relative risk of {fixed(rr(p0), 2)}. {p0 <= 5 ? 'For a rare disease the two agree.' : `Calling it "three times the risk" would be wrong.`}</p>
    </Explore>
  );
}

function PersonYears() {
  const a = personTime(36, 3000, 15, 2500);
  return (
    <>
      <p>People join late, move away or die, so they are watched for different times. Divide the cases by the time at risk, in <strong>Person-Years</strong>:</p>
      <Steps lines={['Villages without nets: 36 cases ÷ 3,000 person-years = 12.0 per 1,000 person-years', 'Villages with nets: 15 cases ÷ 2,500 person-years = 6.0 per 1,000 person-years', `Rate ratio: ${fixed(a.irr.est, 2)} (95% CI ${ratio(a.irr.exact[0])} to ${ratio(a.irr.exact[1])}, exact)`]} />
      <p>A rate is not a risk. A rate of 0.10 a year gives a risk of {fixed(100 * (1 - Math.exp(-0.5)), 0)}% in five years, less than 50%, because those who fall ill are no longer at risk: risk = 1 − exp(−rate × time).</p>
    </>
  );
}

function Population() {
  const [pe, setPe] = useState(30);
  const [rr, setRr] = useState(2);
  const x = (pe / 100) * (rr - 1), paf = x / (1 + x);
  return (
    <Explore title="How Much Would Disappear?">
      <RangeField label="People exposed" value={pe} min={1} max={90} onInput={setPe} show={(v) => `${v}%`} />
      <RangeField label="Relative risk" value={rr} min={1.1} max={10} step={0.1} onInput={setRr} show={(v) => fixed(v, 1)} />
      <p><strong>Population Attributable Fraction (PAF)</strong>: {fixed(100 * paf, 0)}% of all cases. Among the exposed cases alone the share is {fixed((100 * (rr - 1)) / rr, 0)}%.</p>
    </Explore>
  );
}

function Pairs() {
  const m = matchedPairs(28, 36, 12, 44);
  return (
    <>
      <p>A matched case-control study compares each case with its own control, so the table holds pairs. In 120 pairs, both smoke in 28, neither in 44, only the case in 36 and only the control in 12. The pairs that agree say nothing about smoking.</p>
      <Steps lines={[`Odds ratio: 36 ÷ 12 = ${fixed(m.or.est, 1)} (95% CI ${ratio(m.or.exact[0])} to ${ratio(m.or.exact[1])}, exact)`]} />
      <p>Break the pairs and treat them as 120 cases and 120 controls, and the odds ratio is {fixed(((28 + 36) * (12 + 44)) / ((36 + 44) * (28 + 12)) * 1, 2)}: nearer to 1, and wrong. Matching in the design needs matching in the analysis: McNemar's test, or conditional logistic regression.</p>
    </>
  );
}

export default lessonOf({
  id: 'measures', stage: 'analyse', bank: MEASURES, title: 'Frequency, Association and Impact',
  lede: 'Three questions about a disease: how common it is, how strongly it goes with a cause, and how much would disappear without that cause.',
  refs: ['rothmanME', 'jewell', 'zhangYu1998', 'zou2004', 'barros2003', 'rockhill', 'laupacis', 'altmanNNT', 'rose2001'],
  sections: [
    {
      title: 'Three Questions, Three Families',
      body: () => (
        <>
          <LessonTable columns={['Question', 'Measures', 'Example']} rows={[
            ['How common is it?', 'Incidence, prevalence', '62 of 1,000 adults have diabetes'],
            ['How strong is the link?', 'Relative risk, odds ratio, rate ratio', 'Smokers have twice the risk of tuberculosis'],
            ['How much would go away?', 'Attributable risk, attributable fraction, number needed to treat', 'A third of the cases would not occur without tobacco'],
          ]} />
          <p>A ratio tells about causes. A difference tells about people. A programme manager needs the second, and papers often give only the first.</p>
        </>
      ),
    },
    {
      title: 'How Common?',
      body: () => (
        <>
          <p><strong>Incidence</strong> counts new cases over a period, among people who could still get the disease. <strong>Prevalence</strong> counts everybody who has it at one moment. Incidence is the tap, prevalence the level in the pool:</p>
          <Pool />
          <Check id="name" seed={5} />
        </>
      ),
    },
    { title: 'How Strong?', body: Strength },
    {
      title: 'How Much Would Go Away?',
      body: () => (
        <>
          <p>Subtract the risks in place of dividing them. In the tobacco example, 16% − 8% = 8%: of every 100 babies of women who chew, 8 are small because of it, if tobacco is the cause. For a treatment the same difference is the <strong>Absolute Risk Reduction</strong>, and 100 divided by it is the number of patients to treat for one of them to gain.</p>
          <Benefit />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Calling a prevalence an incidence. A single survey cannot count new cases.</li>
          <li>Reading an odds ratio of 3 as "three times the risk" when the outcome is common.</li>
          <li>A relative risk from a case-control study.</li>
          <li>A relative reduction without the risk it started from. "Cut by half" may mean from 2 in 1,00,000 to 1.</li>
          <li>Writing that an exposure "causes" the cases when the study shows an association.</li>
        </ul>
      ),
    },
    { title: 'Odds Are Not Risks', depth: 'intermediate', body: OddsAndRisk },
    { title: 'Time at Risk', depth: 'intermediate', body: PersonYears },
    {
      title: 'The Share of the Whole Population', depth: 'intermediate',
      body: () => (
        <>
          <p>A strong cause that few people meet does less harm than a weak one that everybody meets. Geoffrey Rose built a theory of prevention on this. Levin's formula puts the two together:</p>
          <MathView block html={texd`\mathrm{PAF} = \frac{P_e\,(RR - 1)}{1 + P_e\,(RR - 1)}`} />
          <Population />
          <p>The fraction holds only if the link is causal and free of confounding, and it says what would happen if the exposure had never been, not what stopping it tomorrow would do.</p>
        </>
      ),
    },
    { title: 'Matched Pairs', depth: 'advanced', body: Pairs },
    {
      title: 'Limits of the Population Fraction', depth: 'advanced',
      body: () => (
        <>
          <ul>
            <li>Levin's formula needs the crude relative risk. With an adjusted one use Miettinen's form, which starts from the exposure of the <em>cases</em>: {'P'}c × (RR − 1) ÷ RR (Rockhill and colleagues, 1998).</li>
            <li>Fractions for several causes may add to more than 100%, because one case can need several causes together.</li>
            <li>A fraction for "low income" or "low education" is easy to calculate and hard to act on. Say which change you have in mind.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Which Ratio for a Survey?', depth: 'advanced',
      body: () => (
        <>
          <p>A cross-sectional study with a common outcome, analysed by logistic regression, gives an odds ratio far from the <strong>Prevalence Ratio</strong> that readers think they see. Poisson regression with robust variance, or a log-binomial model, gives the prevalence ratio itself and still adjusts for confounders (Zou, 2004; Barros and Hirakata, 2003).</p>
          <Callout mark="A trap">
            <p>The odds ratio also moves when a strong predictor of the outcome enters the model, even without any confounding. Do not take such a change as proof of confounding; <LessonLink id="stratified">the lesson on confounding</LessonLink> shows how to judge it.</p>
          </Callout>
          <p>The <ToolLink id="measures">tool</ToolLink> offers only the measures that a design supports, with exact intervals for small numbers.</p>
        </>
      ),
    },
  ],
});
