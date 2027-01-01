/* Lesson: trials and operational research. */
import { useState } from 'preact/hooks';
import { fixed } from '../../engine/format.js';
import { Callout, RangeField } from '../../ui/core.jsx';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { TRIALS_BANK } from '../practice/trials.js';

const pct = (x, dp = 0) => `${fixed(100 * x, dp)}%`, neg = (x, dp = 1) => `${x < -1e-9 ? '−' : ''}${fixed(Math.abs(x), dp)}`;

function Anyway() {
  const [base, setBase] = useState(70);
  const [gain, setGain] = useState(0);
  const withDrug = Math.min(100, base + gain);
  return (
    <Explore title="A Syrup for Coughs">
      <RangeField label="Well after a week without any syrup" value={base} min={10} max={95} onInput={setBase} show={(v) => `${v}%`} />
      <RangeField label="What the syrup adds" value={gain} min={0} max={30} onInput={setGain} show={(v) => `${v} points`} />
      <Figure>
        <svg class="plot" viewBox="0 0 340 92" role="img" aria-label={`${withDrug}% are well with the syrup and ${base}% without it`} style="max-width:480px;margin:0 auto">
          {[['With', withDrug, 'var(--primary)'], ['Without', base, 'var(--ink-faint)']].map(([name, v, c], i) => <g><text class="lab" x="64" y={28 + 36 * i} text-anchor="end">{name}</text><rect x="72" y={12 + 36 * i} width={2.1 * v} height="24" rx="3" fill={c} /><text class="lab" x={78 + 2.1 * v} y={28 + 36 * i}>{v}%</text></g>)}
        </svg>
      </Figure>
      <p>"{withDrug} of 100 patients got better!" says the maker. The control group says: the syrup helped <strong>{withDrug - base} of 100</strong>.</p>
    </Explore>
  );
}

function TooIll() {
  const [x, setX] = useState(15);
  const all = 0.1, risky = 0.3, per = (all - (x / 100) * risky) / (1 - x / 100);
  const tablets = (all + (x / 100) * risky) / (1 + x / 100);
  return (
    <Explore title="An Operation That Does Nothing">
      <p>An operation has no effect at all: 10 of 100 patients die with it, and 10 of 100 with tablets. Some patients of the surgery group are too ill for it. They get tablets, and 30 of 100 of them die.</p>
      <RangeField label="Too ill for the operation" value={x} min={0} max={30} onInput={setX} show={(v) => `${v}%`} />
      <LessonTable numeric={[1, 2]} columns={['Analysis', 'Surgery', 'Tablets']} rows={[['As randomised', pct(all, 1), pct(all, 1)], ['Only those who followed the plan', pct(per, 1), pct(all, 1)], ['By the treatment received', pct(per, 1), pct(tablets, 1)]]} />
      <p>{x === 0 ? 'Everybody followed the plan, and all three agree.' : `The second line seems to show that the operation cuts deaths by ${fixed(100 * (1 - per / all), 0)}%. It only shows that the illest were not operated.`}</p>
    </Explore>
  );
}

const MARGIN = 10;
function NotWorse() {
  const [d, setD] = useState(-3);
  const [w, setW] = useState(5);
  const lo = d - w, hi = d + w, X = (v) => 170 + v * 6.2;
  const say = lo > 0 ? ['Better', 'The whole interval lies above 0.'] : lo > -MARGIN ? ['Not worse than the margin allows', `The worst value that the data allow is ${neg(lo)} points, inside the margin of −${MARGIN}.`] : hi < -MARGIN ? ['Worse than the margin allows', 'Even the best value of the interval lies beyond the margin.'] : ['Open', `The interval reaches ${neg(lo)} points, beyond the margin of −${MARGIN}. The new course may be too much worse, or may not.`];
  return (
    <Explore title="Is the Short Course as Good?">
      <RangeField label="Cure, new minus usual" value={d} min={-15} max={10} step={0.5} onInput={setD} show={(v) => `${neg(v)} points`} />
      <RangeField label="Half the width of the confidence interval" value={w} min={1} max={12} step={0.5} onInput={setW} show={(v) => `${fixed(v, 1)} points`} />
      <Figure caption={`The margin was set at ${MARGIN} points before the trial.`}>
        <svg class="plot" viewBox="0 0 340 84" role="img" aria-label={`Difference ${neg(d)} points, from ${neg(lo)} to ${neg(hi)}; margin −${MARGIN}`} style="max-width:520px;margin:0 auto">
          <rect x="6" y="8" width={X(-MARGIN) - 6} height="42" fill="var(--accent-tint)" />
          <line x1={X(-MARGIN)} x2={X(-MARGIN)} y1="8" y2="54" stroke="var(--accent)" stroke-width="1.6" stroke-dasharray="4 3" /><line x1={X(0)} x2={X(0)} y1="8" y2="54" stroke="var(--ink-soft)" stroke-width="1.2" />
          <line x1={X(Math.max(-26, lo))} x2={X(Math.min(26, hi))} y1="29" y2="29" stroke="var(--primary)" stroke-width="3" /><circle cx={X(d)} cy="29" r="5.5" fill="var(--primary)" />
          <line class="axis" x1="6" x2="334" y1="54" y2="54" />{[-20, -10, 0, 10, 20].map((v) => <text class="tick" x={X(v)} y="70" text-anchor="middle">{neg(v, 0)}</text>)}
          <text class="tick" x="6" y="82">new is worse</text><text class="tick" x="334" y="82" text-anchor="end">new is better</text>
        </svg>
      </Figure>
      <p><strong>{say[0]}.</strong> {say[1]}</p>
    </Explore>
  );
}

/** The chance (%) that a useless treatment is "significant" at 5% at one of k equally spaced looks (Armitage, McPherson and Rowe; integrated again in Python). */
const LOOKS = [5.0, 8.3, 10.7, 12.6, 14.2, 15.5, 16.6, 17.6, 18.5, 19.3, 20.1, 20.8];
function Looks() {
  const [k, setK] = useState(5);
  return (
    <Explore title="How Often Did You Look?">
      <RangeField label="Looks at the data, each tested at 5%" value={k} min={1} max={12} onInput={setK} />
      <p>A useless treatment will seem to work in <strong>{fixed(LOOKS[k - 1], k === 1 ? 0 : 1)} of 100 trials</strong>{k === 1 ? ', as intended.' : ', if you stop at the first p < 0.05.'}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'trials', stage: 'design', bank: TRIALS_BANK, title: 'Trials and Operational Research',
  lede: 'How to compare two treatments fairly, and how to find out whether a good one reaches the people it is meant for.',
  refs: ['consort2025', 'schulzConcealment2002', 'schulzBlinding2002', 'schulzSlippages2002', 'hollis1999', 'blandAltman2011', 'assmann2000', 'piaggioNI', 'precis2', 'schulzInterim2005', 'bassler2010', 'chan2004', 'proctor2011', 'curran2012'],
  sections: [
    { title: 'Why a Control Group?', body: () => (<><Anyway /><p>And why chance? If the doctor chooses, the new drug goes to those who seem likely to do well, or to those who are desperate. Lots make the groups alike in everything, also in what nobody has thought of. Nothing else can do that.</p></>) },
    {
      title: 'Six Decisions Before the First Patient',
      body: () => (
        <>
          <LessonTable columns={['Decide', 'Good', 'Poor']} rows={[
            ['Who may enter', 'Women with a haemoglobin of 7 to 9.9 g/dL', 'Suitable patients'],
            ['Compared with', 'The best proven treatment', 'Nothing, or too low a dose'],
            ['Primary outcome', 'Haemoglobin after 12 weeks', 'Improvement'],
            ['How many', 'Enough to find the smallest difference that matters', 'As many as come'],
            ['Hiding the list', 'A telephone or web service', 'Odd and even dates'],
            ['Who is blind', 'At least those who measure', '"Double-blind", without saying who'],
          ]} />
          <p>Write them into the protocol, get the approval of the ethics committee, and register the trial with the <strong>Clinical Trials Registry-India (CTRI)</strong> before the first participant is enrolled.</p>
          <Check id="primary" seed={3} />
        </>
      ),
    },
    {
      title: 'Read the Result',
      body: () => (
        <>
          <Steps lines={['Wound infection: 24 of 200 with the new dressing, 40 of 200 with the old', 'Risks: 12.0% and 20.0%', 'Absolute difference: 8.0 points, or 8 fewer in 100 patients', 'Relative reduction: 1 − 12 ÷ 20 = 40%', 'Number needed to treat: 100 ÷ 8 = 12.5, so 13']} />
          <p>"Down by 40%" and "down by 8 in 100" are the same result. Give both, with a confidence interval. Then ask whether your patients are like those in the trial.</p>
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Testing each group against its own start, and not the groups against each other.</li>
          <li>p-values in Table 1. After randomisation every difference is chance.</li>
          <li>Dropping patients who did not take their tablets.</li>
          <li>Choosing the primary outcome when the results are in.</li>
          <li>"No significant difference" taken for "equally good".</li>
        </ul>
      ),
    },
    { title: 'Analyse as Randomised', depth: 'intermediate', body: () => (<><p>Once a patient is randomised, he or she stays in that group until the last page: the <strong>Intention to Treat</strong>. Here is why.</p><TooIll /><p>Of 119 reports that spoke of an intention to treat in 1997, 15 had not analysed everybody as randomised, and three in four had gaps in the main outcome (Hollis and Campbell, 1999). Say how many, and what you did about them.</p></>) },
    { title: 'Not Worse', depth: 'intermediate', body: () => (<><p>A shorter, cheaper or safer treatment need not be better. It is enough if it is not much worse. How much is "much"? That is the <strong>Margin</strong>, and it is set before the trial.</p><NotWorse /><p>Here intention to treat is not the cautious choice: patients who do not take their drug make the groups alike. Analyse per protocol as well, and expect both to agree.</p></>) },
    {
      title: 'Can It Work, or Does It Work?', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['', 'Explanatory', 'Pragmatic']} rows={[
            ['Question', 'Can it work, under the best conditions?', 'Does it work, in ordinary practice?'],
            ['Patients', 'One disease, no others', 'Everybody who would get it'],
            ['Care', 'A research nurse watches each dose', 'The staff on duty'],
            ['Outcome', 'A laboratory value', 'Something that patients notice'],
          ]} />
          <p>Most trials lie in between. PRECIS-2 gives nine marks from 1 to 5 and draws them as a wheel, which the tool does for you.</p>
        </>
      ),
    },
    { title: 'Looking Early', depth: 'advanced', body: () => (<><Looks /><p>Looks can be planned. The methods of O'Brien and Fleming, or Peto, ask for a very small p-value at the early ones, and keep the total at 5% (Schulz and Grimes, 2005). Even then a trial that stops early for benefit tends to stop on a random high. In 91 such trials the relative risks were 0.71 times those of other trials of the same questions (Bassler and colleagues, 2010).</p></>) },
    {
      title: 'The Outcome That Changed', depth: 'advanced',
      body: () => (
        <>
          <p>Chan and colleagues (2004) laid the protocols of 102 Danish trials beside their papers. In 62% at least one primary outcome had been changed, brought in or left out, and significant results were more often reported in full. The paper will not always tell you. The registry will: compare the two before you believe an abstract.</p>
          <p>The same goes for subgroups. "It works in women, not in men" needs a test of the <em>difference</em> between women and men, and a protocol that named the subgroup.</p>
          <Check id="subgroups" seed={2} />
        </>
      ),
    },
    {
      title: 'Does It Reach the People?', depth: 'advanced',
      body: () => (
        <>
          <p>A treatment that cures 95% and reaches 30% cures 29% of those who need it. <strong>Operational and Implementation Research</strong> asks about the second number. Proctor and colleagues (2011) name eight outcomes, among them:</p>
          <LessonTable columns={['Outcome', 'In a screening programme']} rows={[
            ['Acceptability', 'Do women find it agreeable?'],
            ['Adoption', 'How many health centres decide to start?'],
            ['Fidelity', 'Is it done as the manual says?'],
            ['Penetration (reach)', 'How many of those entitled are screened?'],
            ['Cost', 'What does it take to run it?'],
            ['Sustainability', 'Does it go on when the project has ended?'],
          ]} />
          <p>A <strong>Hybrid Trial</strong> studies both at once. Type 1 asks mainly whether the treatment works, type 3 mainly how to bring it into practice, and type 2 both (Curran and colleagues, 2012). When whole health centres change one after the other, see <LessonLink id="stepped-wedge">stepped-wedge trials</LessonLink>.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="trials">trials tool</ToolLink> has the CONSORT 2025 checklist, a flow diagram that checks its own numbers, the PRECIS-2 wheel, TIDieR, and indicators for operational research.</p></Callout>
        </>
      ),
    },
  ],
});
