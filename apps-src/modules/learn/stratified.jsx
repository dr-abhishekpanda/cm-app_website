/* Lesson: confounding, effect modification and standardisation. */
import { useState } from 'preact/hooks';
import { mhTables, directStandard, indirectStandard } from '../../engine/strat.js';
import { fixed, pValue } from '../../engine/format.js';
import { MathView, Callout, RangeField } from '../../ui/core.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { STRATIFIED } from '../practice/stratified.js';

const SMOKERS = [[80, 40], [20, 10]], OTHERS = [[5, 25], [20, 100]];

/** Boxes and arrows: nodes [{ x, y, t }], arrows [[from, to, dashed]]. */
export function Diagram({ nodes, arrows, label, width = 340, height = 150 }) {
  const box = (n) => ({ w: Math.max(64, 7.4 * n.t.length + 16), h: 28 });
  const edge = (a, b) => { // where the line from a to b leaves the box of a
    const { w, h } = box(a), dx = b.x - a.x, dy = b.y - a.y, k = Math.min(dx ? (w / 2 + 4) / Math.abs(dx) : Infinity, dy ? (h / 2 + 4) / Math.abs(dy) : Infinity);
    return [a.x + dx * k, a.y + dy * k];
  };
  return (
    <svg class="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} style="max-width:460px;margin:0 auto">
      <title>{label}</title>
      {arrows.map(([i, j, q]) => {
        const [x1, y1] = edge(nodes[i], nodes[j]), [x2, y2] = edge(nodes[j], nodes[i]), a = Math.atan2(y2 - y1, x2 - x1), p = (t, r) => `${(x2 - r * Math.cos(a + t)).toFixed(1)},${(y2 - r * Math.sin(a + t)).toFixed(1)}`;
        return (
          <g>
            <line x1={x1} y1={y1} x2={x2 - 6 * Math.cos(a)} y2={y2 - 6 * Math.sin(a)} stroke="var(--primary)" stroke-width="2" stroke-dasharray={q ? '4 4' : undefined} />
            <path d={`M${x2.toFixed(1)},${y2.toFixed(1)}L${p(0.42, 10)}L${p(-0.42, 10)}Z`} fill="var(--primary)" />
            {q ? <text class="lab" x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 7} text-anchor="middle">{q}</text> : null}
          </g>
        );
      })}
      {nodes.map((n) => { const { w, h } = box(n); return <g><rect x={n.x - w / 2} y={n.y - h / 2} width={w} height={h} rx="7" fill="var(--card)" stroke="var(--ink-faint)" /><text class="lab" x={n.x} y={n.y + 4} text-anchor="middle">{n.t}</text></g>; })}
    </svg>
  );
}

function Matches() {
  const r = mhTables([{ label: 'Smokers', t: SMOKERS }, { label: 'Others', t: OTHERS }], { design: 'case-control' });
  return (
    <>
      <p>A case-control study asks 125 patients with lung cancer and 175 controls whether they carry matches in their pocket. Of the patients 85 do, of the controls 65. The odds ratio is {fixed(r.crude.or.est, 1)}. Do matches cause cancer? Look at smokers and others apart:</p>
      <LessonTable numeric={[1, 2, 3]} columns={['Carry matches', 'Cases', 'Controls', 'Odds ratio']} rows={[
        ['Smokers: yes', '80', '40', fixed(r.strata[0].res.or.est, 1)], ['Smokers: no', '20', '10', ''], ['Others: yes', '5', '25', fixed(r.strata[1].res.or.est, 1)], ['Others: no', '20', '100', ''],
      ]} />
      <p>Within each group matches make no difference. Smokers carry matches, and smokers get lung cancer. Smoking is a <strong>Confounder</strong>: it made a link that is not there.</p>
      <Figure caption="Smoking leads to both. The question mark stands for the link under study.">
        <Diagram nodes={[{ x: 170, y: 26, t: 'Smoking' }, { x: 70, y: 120, t: 'Matches' }, { x: 265, y: 120, t: 'Lung cancer' }]} arrows={[[0, 1], [0, 2], [1, 2, '?']]} label="Smoking points to matches and to lung cancer; a dashed arrow with a question mark runs from matches to lung cancer" />
      </Figure>
    </>
  );
}

function TwoDistricts() {
  const [old, setOld] = useState(20);
  const r = [2, 30], crude = ((100 - old) * r[0] + old * r[1]) / 100, std = directStandard([{ x: r[0], n: 1000, std: 90 }, { x: r[1], n: 1000, std: 10 }]).dsr * 1000;
  return (
    <Explore title="Change the Ages, Not the Risks">
      <p>In both districts 2 of 1,000 people under 60 die in a year, and 30 of 1,000 above. In district A 10% of the people are 60 or older.</p>
      <RangeField label="People of 60 and over in district B" value={old} min={5} max={30} onInput={setOld} show={(v) => `${v}%`} />
      <LessonTable numeric={[1, 2]} columns={['Deaths per 1,000', 'District A', 'District B']} rows={[['Crude rate', '4.8', fixed(crude, 1)], ['Standardised to the ages of A', '4.8', fixed(std, 1)]]} />
      <p>{Math.abs(crude - 4.8) < 0.05 ? 'With equal ages the crude rates agree.' : `The crude rates suggest that people in B are ${crude > 4.8 ? 'worse' : 'better'} off. Nobody in B is at ${crude > 4.8 ? 'higher' : 'lower'} risk: the district has ${crude > 4.8 ? 'more' : 'fewer'} old people.`}</p>
    </Explore>
  );
}

function Miners() {
  const s = [{ n: 1800, rate: 0.0025 }, { n: 1200, rate: 0.008 }], i = indirectStandard(s, 23);
  return (
    <>
      <p>A mine has too few deaths for a rate in every age group. Turn the question round: how many deaths would there be if the miners died at the rates of the state?</p>
      <Steps lines={['Men under 40: 1,800 man-years × 2.5 per 1,000 = 4.5 deaths', 'Men of 40 and over: 1,200 man-years × 8.0 per 1,000 = 9.6 deaths', `Expected ${fixed(i.expected, 1)}, observed ${i.observed}`, `Standardised Mortality Ratio (SMR): ${i.observed} ÷ ${fixed(i.expected, 1)} × 100 = ${fixed(100 * i.smr, 0)} (95% CI ${fixed(100 * i.ci[0], 0)} to ${fixed(100 * i.ci[1], 0)}, exact)`]} />
      <p>The miners died {fixed(100 * (i.smr - 1), 0)}% more often than men of their ages in the state. Workers have to be healthy to be hired, so an SMR near 100 among them may already hide a harm.</p>
    </>
  );
}

function ThreePatterns() {
  const mod = mhTables([{ label: 'Women', t: [[30, 60], [40, 90]] }, { label: 'Men', t: [[66, 24], [44, 76]] }], { design: 'case-control' });
  return (
    <>
      <LessonTable numeric={[1, 2, 3]} columns={['Pattern', 'All', 'Women', 'Men']} rows={[['Confounding by sex', '3.4', '1.9', '2.0'], ['Effect modification by sex', fixed(mod.crude.or.est, 1), fixed(mod.strata[0].res.or.est, 1), fixed(mod.strata[1].res.or.est, 1)], ['Neither', '2.2', '2.1', '2.3']]} />
      <ul>
        <li><strong>Confounding</strong>: the groups agree with each other and differ from the whole. It is a nuisance. Pool the groups with the Mantel-Haenszel method and report the adjusted figure.</li>
        <li><strong>Effect Modification</strong>: the groups differ from each other. It is a finding. Report each group, with a test of homogeneity ({pValue(mod.bd.pTarone).report} in the second line).</li>
      </ul>
      <MathView block html={texd`OR_{MH} = \frac{\sum a_i d_i / n_i}{\sum b_i c_i / n_i}`} />
      <p>The test of homogeneity has little power in small studies. A high p-value does not prove that the effect is the same in everyone; look at the odds ratios and their intervals.</p>
    </>
  );
}

function EValue() {
  const [rr, setRr] = useState(1.8);
  const e = rr + Math.sqrt(rr * (rr - 1));
  return (
    <Explore title="The E-Value">
      <RangeField label="Relative risk after adjustment" value={rr} min={1.1} max={5} step={0.1} onInput={setRr} show={(v) => fixed(v, 1)} />
      <p><strong>E-value {fixed(e, 2)}</strong>. To explain a relative risk of {fixed(rr, 1)} away by itself, an unmeasured confounder would have to raise the risk {fixed(e, 1)} times and be {fixed(e, 1)} times as common among the exposed.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'stratified', stage: 'analyse', bank: STRATIFIED, title: 'Confounding and Standardisation',
  lede: 'How a third factor can make a link, hide one or turn it round, and how to compare populations of different ages.',
  refs: ['rothmanME', 'grimesBias', 'mantelHaenszel', 'whoStandard', 'greenlandPearl1999', 'hernan2004', 'westreich2013', 'vanderweele2017'],
  sections: [
    { title: 'A Third Factor', body: Matches },
    {
      title: 'Three Conditions',
      body: () => (
        <>
          <p>A confounder</p>
          <ol>
            <li>goes with the exposure,</li>
            <li>affects the outcome on its own account, and</li>
            <li>is not a step on the way from the exposure to the outcome.</li>
          </ol>
          <p>Age, sex, poverty and smoking meet these conditions so often that nearly every study has to think of them. Deal with them in the <strong>Design</strong> (randomise, restrict, match) or in the <strong>Analysis</strong> (stratify, standardise, use regression). Only what was measured can be adjusted for. Only randomisation takes care of the rest.</p>
          <Check id="third" seed={2} />
        </>
      ),
    },
    {
      title: 'Populations of Different Ages',
      body: () => (
        <>
          <p>Age is the confounder of public health. A place with many old people has many deaths, however healthy its people are. <strong>Direct Standardisation</strong> applies the rates of each place to the ages of one standard population:</p>
          <TwoDistricts />
          <p>A standardised rate is a tool for comparison. It is not the rate at which people die, so give the crude rate as well, and name the standard: the WHO world population, or a census of India.</p>
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Choosing confounders by their p-values. A factor confounds because of what it causes, not because its test is significant.</li>
          <li>Matching on age and sex, and then ignoring the matching.</li>
          <li>Comparing crude death rates of districts or hospitals as if they showed the quality of care.</li>
          <li>Adjusting for smoking as "yes or no", and believing that smoking has been dealt with.</li>
        </ul>
      ),
    },
    { title: 'The Other Way Round: The SMR', depth: 'intermediate', body: Miners },
    { title: 'Confounding or Effect Modification?', depth: 'intermediate', body: ThreePatterns },
    {
      title: 'What Not to Adjust For', depth: 'intermediate',
      body: () => (
        <>
          <p>Smoking in pregnancy makes babies small, and small babies die more often. Should an analysis of smoking and neonatal death adjust for birth weight? Not if you want the whole effect of smoking: birth weight is a <strong>Mediator</strong>, a step on the way.</p>
          <Figure caption="A mediator lies between. Adjusting for it blocks part of the effect.">
            <Diagram height={62} nodes={[{ x: 48, y: 30, t: 'Smoking' }, { x: 170, y: 30, t: 'Birth weight' }, { x: 296, y: 30, t: 'Death' }]} arrows={[[0, 1], [1, 2]]} label="Smoking points to birth weight, and birth weight to death" />
          </Figure>
          <Check id="mediator" seed={1} />
        </>
      ),
    },
    {
      title: 'Draw the Arrows First', depth: 'advanced',
      body: () => (
        <>
          <p>A causal diagram (a directed acyclic graph) shows what to adjust for before any data are seen. Three shapes matter:</p>
          <LessonTable columns={['Shape', 'Name', 'Adjust?']} rows={[
            ['Exposure ← C → Outcome', 'Confounder: a common cause', 'Yes'],
            ['Exposure → C → Outcome', 'Mediator: a step on the way', 'No, for the total effect'],
            ['Exposure → C ← Outcome', 'Collider: a common effect', 'Never'],
          ]} />
          <p>The collider is the surprise. Diabetes and pneumonia may have nothing to do with each other. Both bring people to hospital, though, so among patients in hospital they become linked: someone without diabetes must have been admitted for something else. Selecting on a common effect, or adjusting for it, <em>creates</em> a link. Many studies on hospital patients, on survivors and on volunteers carry this bias (Hernán and colleagues, 2004).</p>
        </>
      ),
    },
    {
      title: 'The Table 2 Fallacy', depth: 'advanced',
      body: () => (
        <>
          <p>A model is built to study smoking and tuberculosis, adjusted for age, diabetes and nutrition. Table 2 prints four adjusted odds ratios side by side, and the text calls each an "independent risk factor". Only the one for smoking was meant to be free of confounding. The others are left with whatever confounds them, and each shows only the part of its effect that does not run through the rest of the model (Westreich and Greenland, 2013).</p>
          <p>State one exposure for each model. Put the covariates in a footnote. The lesson on <LessonLink id="regression">regression</LessonLink> goes on from here.</p>
        </>
      ),
    },
    {
      title: 'How Strong Would a Hidden Confounder Have to Be?', depth: 'advanced',
      body: () => (
        <>
          <p>No observational study can prove that nothing was missed. It can say how strong the missing factor would have to be:</p>
          <EValue />
          <p>Give the E-value of the confidence limit nearer to 1 as well. Then judge: is there such a factor? For a relative risk of 1.2 a weak one is enough.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="stratified">confounding tool</ToolLink> takes one table for each group, and shows the crude, adjusted and separate figures side by side.</p></Callout>
        </>
      ),
    },
  ],
});
