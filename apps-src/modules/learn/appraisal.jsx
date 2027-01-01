/* Lesson: critical appraisal. The studies and their numbers are invented. */
import { useState } from 'preact/hooks';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Tick } from '../../ui/core.jsx';
import { lessonOf, Explore, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { APPRAISAL_BANK } from '../practice/appraisal.js';

const pct = (x, dp = 0) => `${fixed(100 * x, dp)}%`;

function Useless() {
  const [on, setOn] = useState({ steer: false, lost: false, judge: false });
  // 100 patients in each group, 20 relapses in each: the drug does nothing.
  const e0 = on.steer ? 23 : 20, left = on.lost ? 4 : 0, n1 = 100 - left, e1 = ((on.steer ? 17 : 20) - left) * (on.judge ? 0.85 : 1), p1 = e1 / n1, p0 = e0 / 100;
  const flip = (k) => (v) => setOn({ ...on, [k]: v }), any = on.steer || on.lost || on.judge;
  return (
    <Explore title="A Drug That Does Nothing">
      <p>Two groups of 100 patients. In truth 20 of each have a relapse. Now let the study be a little careless.</p>
      <div class="ticks column">
        <Tick label="The doctor knows what comes next, and sends some of the sicker patients to the old drug" checked={on.steer} onChange={flip('steer')} />
        <Tick label="Four patients with a relapse have left the new drug, and are not counted" checked={on.lost} onChange={flip('lost')} />
        <Tick label="Whoever judges the relapses hopes for the new drug, and overlooks some" checked={on.judge} onChange={flip('judge')} />
      </div>
      <LessonTable numeric={[1, 2]} columns={['', 'New drug', 'Old drug']} rows={[['Relapses in the paper', pct(p1, 1), pct(p0, 1)]]} />
      <p>{any ? <>The new drug seems to prevent <strong>{pct(1 - p1 / p0)} of the relapses</strong>. It still does nothing.</> : 'No flaw, and no effect.'}</p>
    </Explore>
  );
}

const TRIALS = [['Amba', { hidden: 1, blind: 0, lost: 1, report: 0 }], ['Bela', { hidden: 0, blind: 1, lost: 0, report: 1 }], ['Chandpur', { hidden: 1, blind: 1, lost: 0, report: 0 }]];
const ITEMS = [['hidden', 'The allocation was hidden', 'Hidden'], ['blind', 'The outcome was judged blind', 'Judged blind'], ['lost', 'Hardly anybody was lost', 'Hardly any lost'], ['report', 'The report is long and tidy', 'Tidy report']];
function Scale() {
  const [w, setW] = useState({ hidden: 2, blind: 1, lost: 2, report: 1 });
  const sum = (x) => ITEMS.reduce((t, [k]) => t + w[k] * x[k], 0), top = Math.max(...TRIALS.map(([, x]) => sum(x))), best = TRIALS.filter(([, x]) => sum(x) === top).map(([n]) => n);
  return (
    <Explore title="Make Your Own Scale">
      <p>Three trials, each with its weak spots. How many points is each item worth?</p>
      {ITEMS.map(([k, label]) => <RangeField label={label} value={w[k]} min={0} max={5} onInput={(v) => setW({ ...w, [k]: v })} show={(v) => `${v} ${v === 1 ? 'point' : 'points'}`} />)}
      <LessonTable numeric={[1, 2, 3]} columns={['Trial', ...TRIALS.map(([n]) => n)]} rows={[...ITEMS.map(([k, , short]) => [short, ...TRIALS.map(([, x]) => (x[k] ? 'yes' : 'no'))]), ['Points', ...TRIALS.map(([, x]) => <strong>{sum(x)}</strong>)]]} />
      <p>{top === 0 ? 'Nothing counts, and all are equal.' : best.length === 1 ? <>The best trial is <strong>{best[0]}</strong>. Change a slider, and it is another one.</> : `${best.join(' and ')} share the first place.`} The trials have not changed.</p>
    </Explore>
  );
}

function Lost() {
  const [L, setL] = useState(8);
  const e1 = 12, e0 = 22, n = 100;
  return (
    <Explore title="What If They Have Died?">
      <p>100 patients got the new drug, and {e1} are known to have died. Of 100 with the old one {e0} died.</p>
      <RangeField label="Lost in the new group" value={L} min={0} max={30} onInput={setL} />
      <LessonTable numeric={[1, 2]} columns={['The lost ones', 'New drug', 'Old drug']} rows={[['are left out', pct(e1 / (n - L), 1), pct(e0 / n, 1)], ['are all alive', pct(e1 / n, 1), pct(e0 / n, 1)], ['have all died', pct((e1 + L) / n, 1), pct(e0 / n, 1)]]} />
      <p>{e1 + L < e0 ? 'Even in the worst case fewer died with the new drug. The missing patients cannot turn the result round.' : e1 + L === e0 ? 'In the worst case the groups are level.' : 'In the worst case more died with the new drug. The result depends on people of whom nobody knows anything.'}</p>
    </Explore>
  );
}

function Immortal() {
  const [s, setS] = useState(30);
  const T = 90, risk = 0.3, h = -Math.log(1 - risk) / T, by = (t) => 1 - Math.exp(-h * t);
  // Half of 1,000 patients would begin the tablet on day s, if they are still alive.
  const early = 500 * by(s), all = 500 * by(T), withN = 500 - early, withD = all - early, noN = 500 + early, noD = all + early, rr = (withD / withN) / (noD / noN);
  return (
    <Explore title="A Tablet Against Death">
      <p>1,000 patients leave the hospital after a heart attack, and 300 of them die within 90 days. For 500 a tablet is planned that does nothing. They get it only if they are still alive on that day.</p>
      <RangeField label="Day on which the tablet is begun" value={s} min={0} max={80} step={5} onInput={setS} />
      <LessonTable numeric={[1, 2]} columns={['In the register', 'Patients', 'Died']} rows={[['"With tablets"', count(Math.round(withN)), `${count(Math.round(withD))} (${pct(withD / withN)})`], ['"Without tablets"', count(Math.round(noN)), `${count(Math.round(noD))} (${pct(noD / noN)})`]]} />
      <p>{s === 0 ? 'Begun on the first day, the tablet shows what it can do: nothing.' : <>The register reports <strong>{pct(1 - rr)} fewer deaths</strong> with the tablet. {count(Math.round(early))} patients died before they could get it, and were counted on the other side.</>}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'appraisal', stage: 'synthesise', bank: APPRAISAL_BANK, title: 'Critical Appraisal',
  lede: 'A paper is a witness. Listen, ask, and do not believe everything.',
  refs: ['greenhalgh1997', 'guyatt1993', 'schulz1995', 'savovic2012', 'page2016', 'moustgaard2020', 'juni1999', 'rob2', 'robinsI', 'robinsE', 'quadas3', 'probastAI', 'amstar2', 'minozzi2020', 'boutronSpin2010', 'lundh2017', 'altmanAbsence', 'suissa2008', 'hernanRobins2016'],
  sections: [
    {
      title: 'Three Questions',
      body: () => (
        <>
          <LessonTable columns={['Ask', 'Look at', 'For example']} rows={[
            ['Is it true?', 'The methods', 'Were the groups alike, treated alike and judged alike? Who is missing?'],
            ['How large is it?', 'The main result and its interval', 'What does it mean for 1,000 patients?'],
            ['For whom?', 'The first table', 'Is there a reason why it should be different here?'],
          ]} />
          <p>Ten minutes are enough for a first look: the last sentences of the introduction, the methods, the main table. Write your own conclusion. Then read that of the authors.</p>
          <Check id="three-questions" seed={4} />
        </>
      ),
    },
    { title: 'How a Useless Drug Looks Good', body: () => (<><Useless /><p>Each flaw is small, and together they make a success. This is <strong>Bias</strong>: an error that always pulls to the same side. More patients do not cure it. They only make you surer of the wrong answer.</p><Check id="bias-name" seed={3} /></>) },
    {
      title: 'How Much Is It?',
      body: () => (
        <>
          <Steps lines={['Stroke: 30 of 1,000 with the old tablet, 24 of 1,000 with the new one', 'Relative: 1 − 24 ÷ 30 = 20% fewer', 'Absolute: 30 − 24 = 6 fewer in 1,000', 'Number needed to treat: 1,000 ÷ 6 = 167']} />
          <p>Advertisements prefer the first number, patients need the second. And look at the interval: would you act in the same way at both of its ends?</p>
          <Check id="nnt" seed={2} />
        </>
      ),
    },
    {
      title: 'A Tool for Each Design',
      body: () => (
        <>
          <LessonTable columns={['Study', 'Tool', 'Look there first']} rows={[
            ['Randomised trial', 'RoB 2', 'Hidden allocation, missing patients'],
            ['Cohort, treatment', 'ROBINS-I', 'Why did some get it, and others not?'],
            ['Cohort, exposure', 'ROBINS-E', 'Confounding, and how the exposure was measured'],
            ['Accuracy of a test', 'QUADAS-3', 'Who was tested, and against which standard?'],
            ['Prediction model', 'PROBAST+AI', 'Too few events, and no test in new patients'],
            ['Systematic review', 'AMSTAR 2', 'Protocol, search, and what was left out'],
          ]} />
          <p>For surveys, case series and qualitative studies the JBI has checklists.</p>
          <Check id="which-tool" seed={2} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Reading the abstract, and nothing else.</li>
          <li>"It was peer-reviewed, so it is right."</li>
          <li>Judging how well it is written, and not what was done.</li>
          <li>Throwing a study away for any flaw. Ask in which direction it pulls, and how far.</li>
          <li>Being strict only with results that one does not like.</li>
        </ul>
      ),
    },
    { title: 'No Marks Out of Ten', depth: 'intermediate', body: () => (<><Scale /><p>Jüni and colleagues (1999) did this in earnest, with 25 published scales and 17 trials of heparin. With six scales the good trials showed no advantage, with seven others only the good ones did. So name the flaws, one by one, and leave the sum out.</p></>) },
    {
      title: 'Five Doors for Bias', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['Domain of RoB 2', 'Ask']} rows={[
            ['The randomisation', 'Could anybody know or change what came next?'],
            ['The treatment as given', 'Did knowing it change the care? Was everybody analysed in the group as randomised?'],
            ['Missing data', 'Would the result be the same with those who are missing?'],
            ['The measurement', 'Could knowing the treatment have changed what was written down?'],
            ['The choice of the result', 'Was this outcome, at this time, planned?'],
          ]} />
          <p>Judge each <strong>result</strong>, not the trial: deaths and pain can have different risks in the same study. The worst domain decides.</p>
          <Check id="overall" seed={3} />
        </>
      ),
    },
    { title: 'The Patients Who Are Missing', depth: 'intermediate', body: () => (<><Lost /><p>There is no percentage below which losses are harmless. Hold their number against the number of events.</p><Check id="worst-case" seed={2} /></>) },
    {
      title: 'Spin, and Who Pays', depth: 'intermediate',
      body: () => (
        <>
          <p>The result was not significant, and the abstract sounds like a success. Boutron and colleagues (2010) read 72 such trials. In 58% the conclusion of the abstract had <strong>Spin</strong>: it spoke of other outcomes or of a subgroup, or claimed a benefit all the same.</p>
          <p>Money leaves traces, too. Studies paid by the maker reach favourable conclusions 1.34 times as often, and the usual tools find no flaw that would explain it (Lundh and colleagues, 2017). So ask what the drug was compared with, and at which dose.</p>
          <Check id="spin" seed={1} />
        </>
      ),
    },
    {
      title: 'How Much Do Flaws Matter?', depth: 'advanced',
      body: () => (
        <>
          <LessonTable columns={['Study', 'Trials', 'Flaw', 'Odds ratios']} rows={[
            ['Schulz 1995', '250', 'Allocation not well hidden', 'Exaggerated by 41%'],
            ['Savović 2012', '1,973', 'Allocation not well hidden, or unclear', 'Exaggerated by 7%'],
            ['Savović 2012', '1,973', 'Not double-blind, or unclear', 'Exaggerated by 13%'],
            ['Moustgaard 2020', '1,153', 'Not double-blind', 'No difference on average'],
          ]} />
          <p>The first studies found much, the later and larger ones less. The bias is greatest where the outcome is a matter of opinion, and hardly to be seen for deaths. An average says little about the one trial on your table.</p>
          <Check id="correct-for" seed={2} />
        </>
      ),
    },
    { title: 'The Trial That Nobody Did', depth: 'advanced', body: () => (<><p>For a cohort, imagine the trial that would answer the same question (Hernán and Robins, 2016). Who could enter? When does the clock start? Then look where the cohort differs from it. Often it is the clock.</p><Immortal /><p>This is <strong>Immortal Time Bias</strong> (Suissa, 2008). Confounding is the other great difference. It has a <LessonLink id="stratified">lesson of its own</LessonLink>.</p><Check id="immortal-sum" seed={1} /></>) },
    {
      title: 'Two Readers', depth: 'advanced',
      body: () => (
        <>
          <p>Four experienced people judged 70 trials with RoB 2. It took them 28 minutes for each result, and they hardly agreed: kappa 0.16 (Minozzi and colleagues, 2020). The tool is not to blame alone. It asks for judgement.</p>
          <p>So write down for your topic what "high risk" means. Try the rules on three studies. Then judge in pairs, each alone, and talk. How to measure agreement is in the lesson on <LessonLink id="agreement">agreement</LessonLink>.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="appraisal">appraisal tool</ToolLink> has nineteen forms, draws the figure for all studies, compares two reviewers, and writes the methods and results as a Word file.</p></Callout>
        </>
      ),
    },
  ],
});
