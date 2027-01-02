/* Lesson: stepped-wedge trials. */
import { useState } from 'preact/hooks';
import { planStepped, rollout, powerPct } from '../../engine/stepped.js';
import { invSPD, solveSPD, zeros } from '../../engine/linalg.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField } from '../../ui/core.jsx';
import { lessonOf, Explore, Figure, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { STEPPED_BANK } from '../practice/stepped-wedge.js';

const neg = (x, dp = 1) => `${x < -0.5 * 10 ** -dp ? '−' : ''}${fixed(Math.abs(x), dp)}`;

/** Steps down, periods across; a filled field has the intervention. */
function Stairs({ steps, mark }) {
  const T = steps + 1, w = 250 / T, h = Math.min(26, 150 / steps);
  return (
    <svg class="plot" viewBox={`0 0 340 ${steps * h + 40}`} role="img" aria-label={`${steps} steps over ${T} periods: the first step has the intervention from period 2, the last from period ${T}`} style="max-width:520px;margin:0 auto">
      {Array.from({ length: steps }, (_, s) => <g><text class="lab" x="72" y={h * s + h / 2 + 8} text-anchor="end">Step {s + 1}</text>{Array.from({ length: T }, (__, j) => <rect x={80 + w * j} y={4 + h * s} width={w - 3} height={h - 3} rx="3" fill={j > s ? 'var(--primary)' : 'var(--card)'} stroke="var(--line)" opacity={mark === undefined || mark === j ? 1 : 0.35} />)}</g>)}
      {Array.from({ length: T }, (_, j) => <text class="tick" x={80 + w * j + w / 2 - 1.5} y={steps * h + 18} text-anchor="middle">{j + 1}</text>)}
      <text class="lab" x="205" y={steps * h + 36} text-anchor="middle">Period</text>
    </svg>
  );
}

function RollOut() {
  const [steps, setSteps] = useState(4);
  const [j, setJ] = useState(3);
  const now = Math.min(j, steps + 1);
  return (
    <Explore title="From Nobody to Everybody">
      <RangeField label="Steps" value={steps} min={2} max={7} onInput={setSteps} />
      <RangeField label="Look at period" value={now} min={1} max={steps + 1} onInput={setJ} />
      <Figure caption="Filled: with the intervention. Lots decide which clusters belong to which step."><Stairs steps={steps} mark={now - 1} /></Figure>
      <p>{now === 1 ? 'Nobody has it yet.' : now === steps + 1 ? 'Everybody has it. In this period there is nobody left to compare with.' : `The clusters of ${now - 1} of the ${steps} steps have it, and the others are still waiting. This is the fair comparison: same period, and the groups made by lot.`}</p>
    </Explore>
  );
}

function TimeMoves() {
  const [g, setG] = useState(3);
  const [e, setE] = useState(0);
  return (
    <Explore title="What the Calendar Does">
      <p>Four steps, five periods. The share of children who are fully immunised rises everywhere, with or without the programme.</p>
      <RangeField label="Rise from one period to the next, everywhere" value={g} min={0} max={6} step={0.5} onInput={setG} show={(v) => `${fixed(v, 1)} points`} />
      <RangeField label="What the programme really adds" value={e} min={0} max={15} onInput={setE} show={(v) => `${v} points`} />
      <LessonTable numeric={[1]} columns={['Comparison', 'It shows']} rows={[['All periods with it against all without', `${fixed(e + 2 * g, 1)} points`], ['With against without, in the same period', `${fixed(e, 1)} points`]]} />
      <p>The periods with the programme lie two periods later on average, so the first line takes {fixed(2 * g, 1)} points of ordinary progress for an effect.</p>
    </Explore>
  );
}

function Power() {
  const [per, setPer] = useState(4);
  const [m, setM] = useState(20);
  const [icc, setIcc] = useState(5);
  const ask = (steps, cac) => planStepped({ find: 'power', outcome: { kind: 'prop', p0: 0.5, p1: 0.6, icc: icc / 100 }, steps, before: 1, per: 1, gap: 0, clusters: 4 * per, m, cac, iac: 0, same: false, fade: false, alpha: 0.05, power: 0.8, test: 't' });
  const a = ask(4, 1), b = ask(4, 0.7);
  return (
    <Explore title="Will 50% to 60% Be Seen?">
      <RangeField label="Clusters at each of four steps" value={per} min={1} max={12} onInput={setPer} />
      <RangeField label="People in each cluster in each period" value={m} min={5} max={100} step={5} onInput={setM} />
      <RangeField label="ICC" value={icc} min={0} max={20} onInput={setIcc} show={(v) => fixed(v / 100, 2)} />
      <p>{4 * per} clusters, {count(4 * per * 5 * m)} measurements: the power is <strong>{powerPct(a.power)}</strong>. If the clusters drift over time (autocorrelation 0.7), it is {powerPct(b.power)}.</p>
    </Explore>
  );
}

/** What a model with one constant effect finds when the true effect depends on the periods since the change. Four steps, one cluster each. */
function constantEffect(effect, between = 0.05, within = 0.02) {
  const rows = rollout({ steps: 4 }).rows, T = 5, M = zeros(T + 1, T + 1), r = Array(T + 1).fill(0);
  const Vi = invSPD(Array.from({ length: T }, (_, i) => Array.from({ length: T }, (__, j) => between + (i === j ? within : 0))));
  rows.forEach((x, s) => {
    const mu = x.map((v, j) => (v ? effect[j - s - 1] : 0));
    for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) { const w = Vi[i][j]; M[i][j] += w; M[i][T] += w * x[j]; M[T][i] += w * x[j]; M[T][T] += w * x[i] * x[j]; r[i] += w * mu[j]; r[T] += w * x[i] * mu[j]; }
  });
  return solveSPD(M, r)[T];
}
const SLOW = { 1: [10, 10, 10, 10], 2: [5, 10, 10, 10], 3: [0, 5, 10, 10], 4: [0, 0, 5, 10], 5: [-4, 0, 6, 10] };
const SAY = { 1: 'At once', 2: 'After one period', 3: 'After two periods', 4: 'After three periods', 5: 'Worse at first, then better' };
function Grows() {
  const [k, setK] = useState(3);
  const e = SLOW[k], mean = e.reduce((a, b) => a + b, 0) / 4, got = constantEffect(e);
  return (
    <Explore title="A Programme That Needs Time">
      <RangeField label="The full effect of 10 points comes" value={k} min={1} max={5} onInput={setK} show={(v) => SAY[v].toLowerCase()} />
      <LessonTable numeric={[1, 2, 3, 4]} columns={['Periods since the change', '1', '2', '3', '4']} rows={[['True effect', ...e.map((v) => neg(v, 0))]]} />
      <p>The average over the four periods is {neg(mean, 1)} points. A model that believes in one constant effect finds <strong>{neg(got, 1)} points</strong>{k === 1 ? ', as it should.' : got < 0 ? ': it says that the programme does harm.' : '.'}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'stepped-wedge', stage: 'design', bank: STEPPED_BANK, title: 'Stepped-Wedge Trials',
  lede: 'A programme that reaches every place in the end, in an order drawn by lot. A roll-out becomes a trial, if you mind the calendar.',
  refs: ['hemmingSW', 'hemmingSWReport', 'husseyHughes2007', 'hemmingTaljaard2020', 'hooper2016', 'kasza2019', 'taljaard2016', 'copas2015', 'kenny2022', 'peiris2019'],
  sections: [
    { title: 'A Roll-Out Becomes a Trial', body: () => (<><p>Trainers can reach four health centres a month. There are sixteen. Somebody has to be first. Let the lots decide, measure all sixteen in every period, and you have a <strong>Stepped-Wedge Trial</strong>.</p><RollOut /></>) },
    {
      title: 'When to Choose It',
      body: () => (
        <>
          <LessonTable columns={['', 'Good reason', 'Poor reason']} rows={[
            ['Roll-out', 'It has to be gradual, and will happen anyway', 'It sounds modern'],
            ['Evidence', 'The intervention is known to work elsewhere', '"All get it, so it is ethical", although nobody knows whether it helps'],
            ['Effect', 'It shows within one period', 'It needs years'],
            ['Measuring', 'Routine records can be used', 'Each round is a costly survey'],
          ]} />
          <p>In India SMARThealth was tested in this way in 18 primary health centres, where ASHAs used an app to find people at high risk of heart disease (Peiris and colleagues, 2019).</p>
          <Check id="good-reason" seed={2} />
        </>
      ),
    },
    { title: 'Time Moves Too', body: () => <TimeMoves /> },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Letting the keen places go first.</li>
          <li>Comparing "before" with "after", without the period in the model.</li>
          <li>Moving a centre that started late to its real date in the main analysis.</li>
          <li>Six clusters in three steps, and a p-value from a standard model.</li>
          <li>Calling it ethical because everybody gets it in the end.</li>
        </ul>
      ),
    },
    {
      title: 'Two Comparisons in One', depth: 'intermediate',
      body: () => (
        <>
          <p>The estimate draws on two sources. Each cluster is compared <em>with itself</em>, before and after its change. And in each period clusters with the intervention are compared <em>with clusters that still wait</em>. The model of Hussey and Hughes (2007) combines them: a term for each period, a random effect for each cluster, and the intervention.</p>
          <Check id="both" seed={4} />
        </>
      ),
    },
    { title: 'How Many Clusters?', depth: 'intermediate', body: () => (<><Power /><p>Move the ICC. In a parallel trial a high ICC ruins the power. Here it does much less harm, because each cluster is its own control.</p></>) },
    {
      title: 'Plan for Trouble', depth: 'intermediate',
      body: () => (
        <ul>
          <li><strong>Training takes time.</strong> Leave a transition period out of the analysis, and say so beforehand.</li>
          <li><strong>Centres start late.</strong> Analyse them from the date that the lots gave them, and report the delays.</li>
          <li><strong>Staff know the group.</strong> Take all eligible people from a list, so that nobody can choose whom to enrol.</li>
          <li><strong>News travels.</strong> Waiting centres hear of the new method. Ask them what has already reached them.</li>
        </ul>
      ),
    },
    { title: 'When the Effect Needs Time', depth: 'advanced', body: () => (<><Grows /><p>The simple model gives some of the later periods a negative weight (Kenny and colleagues, 2022). If an effect may grow or fade, let it depend on the time since the change, and name in the protocol which summary you will report: the average, or the value at the end.</p></>) },
    {
      title: 'Few Clusters, Drifting Clusters', depth: 'advanced',
      body: () => (
        <>
          <p>Standard models need many clusters. With few, their p-values tend to be too small, and lots for six or eight places can leave the steps very unequal (Taljaard and colleagues, 2016). Use a correction for small samples or a permutation test, and plan for more.</p>
          <p>A calculation with the ICC alone also assumes that a cluster stays as it is. In truth two patients of one clinic are more alike in the same month than a year apart. The <strong>Cluster Autocorrelation</strong> says how much of the likeness is left. At 1 the sample size is too small for most real places. Published values run from about 0.3 to 0.9, and 0.8 is often used. Try lower ones as well (Kasza and colleagues, 2019).</p>
        </>
      ),
    },
    {
      title: 'Or a Parallel Trial?', depth: 'advanced',
      body: () => (
        <>
          <p>Could half of the clusters start at once? Then a <strong>Parallel Cluster Trial</strong> is simpler, sooner and safer: it does not lean on a model of time, and the others can get the programme afterwards. Where it is feasible, Hemming and Taljaard (2020) expect it to be the better choice. The stepped wedge earns its place when a roll-out has to be gradual, or when nobody will take part without the promise of the programme.</p>
          <p>More on clusters and design effects is in the lesson on <LessonLink id="sample-size">sample size</LessonLink>.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="stepped-wedge">stepped-wedge tool</ToolLink> works out clusters, people or power, draws the roll-out with its dates, and puts your own list of clusters into a random order.</p></Callout>
        </>
      ),
    },
  ],
});
