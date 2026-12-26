/* Lesson: vaccines and screening programmes. */
import { useState } from 'preact/hooks';
import { screeningMethod } from '../../engine/vaccine.js';
import { combineTests } from '../../engine/diag.js';
import { fixed, count } from '../../engine/format.js';
import { MathView, Callout, RangeField, Seg } from '../../ui/core.jsx';
import { LinePlot, PercentBars } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink } from './page.jsx';
import { VACCINES } from '../practice/vaccines.js';

const pct = (x, k = 0) => `${fixed(100 * x, k)}%`;

function MostCases() {
  const [cov, setCov] = useState(95);
  const [ve, setVe] = useState(85);
  const ar = 0.5, u = 1000 - 10 * cov, cu = u * ar, cv = 10 * cov * ar * (1 - ve / 100), share = cv / (cu + cv || 1);
  return (
    <Explore title="A School of 1,000 Pupils">
      <RangeField label="Pupils vaccinated" value={cov} min={50} max={100} onInput={setCov} show={(v) => `${v}%`} />
      <RangeField label="Vaccine effectiveness" value={ve} min={50} max={99} onInput={setVe} show={(v) => `${v}%`} />
      <Figure caption="Share of pupils who fall ill, when half of the unvaccinated do."><PercentBars items={[{ label: 'Unvaccinated', pct: 100 * ar }, { label: 'Vaccinated', pct: 100 * ar * (1 - ve / 100) }]} label="Attack rates in the unvaccinated and the vaccinated" /></Figure>
      <p>{fixed(cu, 0)} cases among {fixed(u, 0)} unvaccinated pupils, {fixed(cv, 0)} among {fixed(10 * cov, 0)} vaccinated. <strong>{pct(share)} of the cases are vaccinated</strong>{share > 0.5 ? ', and the vaccine works exactly as it should' : ''}.</p>
    </Explore>
  );
}

function Herd() {
  const [r0, setR0] = useState(4);
  const [e, setE] = useState(90);
  const need = 1 - 1 / r0, cov = need / (e / 100), xs = Array.from({ length: 72 }, (_, i) => 1 + i * 0.25);
  return (
    <Explore title="How Many Have to Be Immune?">
      <RangeField label="People infected by one case, with nobody immune (R₀)" value={r0} min={1.5} max={18} step={0.5} onInput={setR0} show={(v) => fixed(v, 1)} />
      <RangeField label="Protected by the vaccine" value={e} min={50} max={99} onInput={setE} show={(v) => `${v}% of those who get it`} />
      <Figure caption="Share of the population that has to be immune, by R₀."><LinePlot xs={xs} ys={xs.map((x) => 1 - 1 / x)} xLabel="R₀" mark={{ x: r0, y: need, label: pct(need) }} label={`At an R0 of ${r0} the threshold is ${pct(need)}`} /></Figure>
      <p>{pct(need)} immune, which needs a coverage of <strong>{cov > 1 ? 'more than 100%: this vaccine, given once, cannot do it alone' : pct(cov)}</strong>.</p>
    </Explore>
  );
}

function CoverageMethod() {
  const s = screeningMethod(54, 90, 0.85);
  return (
    <>
      <p>An outbreak is running, and there is no time for a study. You know that 54 of 90 cases had been vaccinated, and that 85% of children of this age are. Farrington's screening method compares the two odds:</p>
      <MathView block html={texd`VE = 1 - \frac{PCV}{1 - PCV} \times \frac{1 - PPV}{PPV}`} />
      <Steps lines={[`Cases vaccinated (PCV): 54 ÷ 90 = ${pct(s.pcv)}; population vaccinated (PPV): 85%`, `VE = 1 − (0.60 ÷ 0.40) × (0.15 ÷ 0.85) = ${pct(s.est)} (95% CI ${pct(s.ci[0])} to ${pct(s.ci[1])})`]} />
      <p>Everything hangs on the coverage. If it were 80% in this village in place of 85%, the answer would be {pct(screeningMethod(54, 90, 0.8).est)}. Take the coverage of the same ages and the same place, and count only cases old enough to have been vaccinated.</p>
    </>
  );
}

function TwoTests() {
  const [how, setHow] = useState('serial');
  const c = combineTests({ se1: 0.9, sp1: 0.9, se2: 0.85, sp2: 0.95 })[how], D = 200, H = 9800, tp = D * c.se, fp = H * (1 - c.sp);
  return (
    <Explore title="Two Tests, Two Ways">
      <Seg name="Strategy" value={how} onChange={setHow} options={[{ value: 'serial', label: 'In series' }, { value: 'parallel', label: 'In parallel' }]} />
      <p>{how === 'serial' ? 'Only those positive on the first test get the second, and both must be positive.' : 'Everybody gets both tests, and one positive result is enough.'} The first test has a sensitivity and a specificity of 90%, the second of 85% and 95%.</p>
      <Steps lines={[`Together: sensitivity ${pct(c.se, 1)}, specificity ${pct(c.sp, 1)}`, `In 10,000 people, 200 of them with the disease: ${fixed(tp, 0)} found, ${fixed(D - tp, 0)} missed, ${count(fp)} false alarms`, `Of those positive, ${pct(tp / (tp + fp))} have the disease`]} />
    </Explore>
  );
}

/** Lead time: the same life with and without screening. */
function LeadFigure() {
  const X = (y) => 34 + ((y - 58) / 9) * 290;
  const row = (y, name, from) => (
    <g>
      <text class="lab" x="34" y={y - 12}>{name}</text>
      <line x1={X(58)} x2={X(65)} y1={y} y2={y} stroke="var(--line)" stroke-width="7" /><line x1={X(from)} x2={X(65)} y1={y} y2={y} stroke="var(--primary)" stroke-width="7" />
      <circle cx={X(from)} cy={y} r="6" fill="var(--accent)" /><path d={`M${X(65) - 5},${y - 5}L${X(65) + 5},${y + 5}M${X(65) - 5},${y + 5}L${X(65) + 5},${y - 5}`} stroke="var(--ink)" stroke-width="2.2" />
    </g>
  );
  return (
    <svg class="plot" viewBox="0 0 340 130" role="img" aria-label="Two lives that end at 65: the diagnosis comes at 60 with screening and at 63 without" style="max-width:480px;margin:0 auto">
      {row(34, 'With screening: 5 years of known disease', 60)}{row(84, 'Without: 2 years', 63)}
      {[58, 60, 63, 65].map((a) => <text class="tick" x={X(a)} y="116" text-anchor="middle">{a}</text>)}
      <text class="tick" x={X(66.4)} y="116" text-anchor="middle">age</text>
    </svg>
  );
}

export default lessonOf({
  id: 'vaccines', stage: 'analyse', bank: VACCINES, title: 'Vaccines and Screening Programmes',
  lede: 'Two promises made to healthy people: that a vaccine protects them, and that a test finds disease in time. How each is measured, and how each can mislead.',
  refs: ['orenstein', 'farrington', 'halloran1999', 'fine2011', 'jacksonNelson', 'andermann2008', 'grimesScreening', 'cebul', 'welchBlack2010'],
  sections: [
    {
      title: 'What Effectiveness Means',
      body: () => (
        <>
          <p>In an outbreak 12 of 600 vaccinated and 60 of 300 unvaccinated children get measles. The attack rates are 2% and 20%, a relative risk of 0.10. The vaccine took away the other 90%:</p>
          <MathView block html={texd`VE = 1 - RR = 1 - 0.10 = 90\%`} />
          <p>It is called <strong>Efficacy</strong> in a trial, under the best conditions, and <strong>Effectiveness</strong> in ordinary use, with real cold chains and real delays. Neither says how many people fall ill. That depends on how much of the disease there is.</p>
          <Check id="ve" seed={3} />
        </>
      ),
    },
    {
      title: '"Most of the Cases Were Vaccinated"',
      body: () => (
        <>
          <p>Newspapers love this sentence, and it is often true. When nearly everybody is vaccinated, most cases come from the vaccinated, because there is hardly anyone else.</p>
          <MostCases />
        </>
      ),
    },
    {
      title: 'When Is Screening Worth It?',
      body: () => (
        <>
          <p>A patient who comes with a complaint asks for help. A person who is screened was well, and we asked them to come. The standard is higher. Wilson and Jungner's conditions, set out for the WHO in 1968, still hold in short:</p>
          <ul>
            <li>an important disease, with a silent stage long enough to find it in,</li>
            <li>a simple test that people accept,</li>
            <li>a treatment that does more good early than late, and</li>
            <li>a health service that can take care of everybody who tests positive.</li>
          </ul>
          <p>The last one is easily forgotten. A camp that measures blood sugar and sends 900 people away with a slip of paper has not screened anyone.</p>
        </>
      ),
    },
    {
      title: 'Why Screening Looks Better Than It Is',
      body: () => (
        <>
          <Figure caption="Lead time. The dot is the diagnosis, the cross is death at 65 in both cases. Survival after diagnosis has more than doubled, and nobody has lived a day longer."><LeadFigure /></Figure>
          <ul>
            <li><strong>Lead-Time Bias</strong>: the clock starts earlier.</li>
            <li><strong>Length Bias</strong>: slow tumours are there to be found, while fast ones appear between two rounds.</li>
            <li><strong>Overdiagnosis</strong>: some tumours found would never have troubled the patient, who is now a cancer patient for nothing.</li>
            <li><strong>Volunteers</strong>: people who come are healthier than people who do not.</li>
          </ul>
          <p>One measure escapes all four: deaths from the disease among everybody <em>invited</em>, compared with a group chosen at random that was not.</p>
        </>
      ),
    },
    { title: 'Herd Immunity', depth: 'intermediate', body: () => (<><p>An immune person protects others by not passing the disease on. When each case infects less than one other person on average, the disease declines. For that a share of 1 − 1 ÷ R₀ has to be immune:</p><Herd /><p>The formula assumes that people mix like molecules in a gas. They do not. A district with 95% coverage and one hamlet with 40% has an outbreak waiting in that hamlet (Fine and colleagues, 2011).</p></>) },
    { title: 'Effectiveness Without a Study', depth: 'intermediate', body: CoverageMethod },
    { title: 'Two Tests, in Series or in Parallel', depth: 'intermediate', body: TwoTests },
    {
      title: 'Direct, Indirect and Total Effects', depth: 'advanced',
      body: () => (
        <>
          <p>A trial that randomises people within a village sees only the <strong>Direct</strong> effect, because the unvaccinated beside them share the herd protection. Randomise whole villages, and four comparisons open up (Halloran and colleagues, 1999):</p>
          <LessonTable columns={['Effect', 'Compare', 'With']} rows={[
            ['Direct', 'Vaccinated in vaccine villages', 'Unvaccinated in the same villages'],
            ['Indirect', 'Unvaccinated in vaccine villages', 'Everybody in control villages'],
            ['Total', 'Vaccinated in vaccine villages', 'Everybody in control villages'],
            ['Overall', 'Everybody in vaccine villages', 'Everybody in control villages'],
          ]} />
          <p>A programme manager wants the overall effect. A parent wants the total.</p>
        </>
      ),
    },
    {
      title: 'What Bends Vaccine Studies', depth: 'advanced',
      body: () => (
        <>
          <ul>
            <li><strong>The Healthy Vaccinee</strong>: frail people are vaccinated less often. If a vaccine seems to prevent deaths in months without the disease, confounding is speaking.</li>
            <li><strong>Waning</strong>: protection fades, so give it by time since the dose. The unvaccinated at highest risk fall ill first and leave the comparison, which looks like waning too.</li>
            <li><strong>Test-Negative Studies</strong>: cases and controls both sought care and were tested, which removes one bias. They need a test with few false negatives, and a vaccine that does not affect the other causes of the same symptoms (Jackson and Nelson, 2013).</li>
            <li><strong>Records</strong>: a child whose card is lost counts as unvaccinated, and the vaccine looks worse.</li>
          </ul>
          <Callout mark="In the tool"><p>The <ToolLink id="vaccines">vaccine and screening tool</ToolLink> works from cohorts, person-time, case-control, matched and test-negative studies, and plans the yield of a screening programme.</p></Callout>
        </>
      ),
    },
  ],
});
