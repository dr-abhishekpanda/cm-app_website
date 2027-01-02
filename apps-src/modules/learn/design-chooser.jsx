/* Lesson: choosing a study design. */
import { useState } from 'preact/hooks';
import { fixed } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { lessonOf, Explore, Figure, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { DESIGNS_BANK } from '../practice/design-chooser.js';

const NAMES = {
  rct: ['Randomised controlled trial', 'Chance makes the groups alike, in what you know and in what you do not.'],
  quasi: ['Non-randomised controlled study', 'The groups were made by somebody\'s choice, and may have differed from the start.'],
  desc: ['Descriptive study', 'A case report, a case series or a survey of how common something is. It raises questions and does not test them.'],
  cohort: ['Cohort study', 'It gives incidence and relative risk, and shows which came first.'],
  cc: ['Case-control study', 'It is quick, suits rare diseases, and gives an odds ratio.'],
  cross: ['Cross-sectional study', 'It gives prevalence, and cannot show which came first.'],
};

/** Where a study starts and which way it looks. */
function Direction({ kind }) {
  const box = (x, t, on) => <g><rect x={x} y="20" width="112" height="36" rx="8" fill={on ? 'var(--ok-tint)' : 'var(--card)'} stroke={on ? 'var(--primary)' : 'var(--ink-faint)'} stroke-width={on ? 2 : 1} /><text class="lab" x={x + 56} y="42" text-anchor="middle">{t}</text></g>;
  const back = kind === 'cc', same = kind === 'cross';
  return (
    <svg class="plot" viewBox="0 0 340 78" role="img" aria-label={same ? 'Exposure and outcome are measured together' : back ? 'The study starts from the outcome and looks back at the exposure' : 'The study starts from the exposure and looks forward to the outcome'} style="max-width:440px;margin:0 auto">
      {box(4, 'Exposure', !back)}{box(224, 'Outcome', back || same)}
      {same ? <text class="lab" x="170" y="42" text-anchor="middle">same day</text> : (
        <g><line x1={back ? 218 : 122} x2={back ? 132 : 208} y1="38" y2="38" stroke="var(--primary)" stroke-width="2.4" /><path d={back ? 'M122,38L134,32V44Z' : 'M218,38L206,32V44Z'} fill="var(--primary)" /></g>
      )}
      <text class="tick" x={same ? 170 : back ? 280 : 60} y="74" text-anchor="middle">{same ? 'one look at both' : 'starts here'}</text>
    </svg>
  );
}

function Ladder() {
  const [who, setWho] = useState('self');
  const [chance, setChance] = useState('yes');
  const [cmp, setCmp] = useState('yes');
  const [from, setFrom] = useState('cohort');
  const kind = who === 'team' ? (chance === 'yes' ? 'rct' : 'quasi') : cmp === 'no' ? 'desc' : from;
  return (
    <Explore title="Name the Design">
      <Seg label="Who decided on the exposure?" wide value={who} onChange={setWho} options={[{ value: 'team', label: 'The investigators' }, { value: 'self', label: 'Nobody: it came about' }]} />
      {who === 'team' ? <Seg label="By chance?" value={chance} onChange={setChance} options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} /> : (
        <>
          <Seg label="Is there a comparison group?" value={cmp} onChange={setCmp} options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} />
          {cmp === 'yes' ? <Seg label="Where does the study start?" wide value={from} onChange={setFrom} options={[{ value: 'cohort', label: 'Exposure' }, { value: 'cc', label: 'Outcome' }, { value: 'cross', label: 'Both at once' }]} /> : null}
        </>
      )}
      <p><strong>{NAMES[kind][0]}</strong>. {NAMES[kind][1]}</p>
      {['cohort', 'cc', 'cross', 'rct', 'quasi'].includes(kind) ? <Figure><Direction kind={kind} /></Figure> : null}
    </Explore>
  );
}

function Mean() {
  const [r, setR] = useState(0.6);
  const m = 30, hi = 55, next = m + r * (hi - m);
  return (
    <Explore title="Do Nothing, and Watch Them Improve">
      <p>The villages of a block have {m} malaria cases per 1,000 on average in any year. You pick the worst ten, which had {hi} last year.</p>
      <RangeField label="Correlation of one year with the next" value={r} min={0} max={1} step={0.05} onInput={setR} show={(v) => fixed(v, 2)} />
      <p>This year they will have about <strong>{fixed(next, 0)} per 1,000</strong>, a fall of {fixed(hi - next, 0)}, without any programme. Part of their bad year was bad luck, and luck does not repeat itself.</p>
    </Explore>
  );
}

/** Two patients: one who lives to get the drug, one who dies before. */
function ImmortalFigure() {
  const X = (d) => 20 + d * 3;
  return (
    <svg class="plot" viewBox="0 0 340 132" role="img" aria-label="Patient A gets the drug on day 40 and lives; patient B dies on day 25, before any prescription, and is counted among those without the drug" style="max-width:500px;margin:0 auto">
      <text class="lab" x="20" y="16">A: drug on day 40, counted as a user</text>
      <line x1={X(0)} x2={X(40)} y1="30" y2="30" stroke="var(--accent)" stroke-width="8" /><line x1={X(40)} x2={X(100)} y1="30" y2="30" stroke="var(--primary)" stroke-width="8" />
      <text class="tick" x={X(20)} y="48" text-anchor="middle">could not have died</text>
      <text class="lab" x="20" y="72">B: dies on day 25, counted as a non-user</text>
      <line x1={X(0)} x2={X(25)} y1="86" y2="86" stroke="var(--ink-faint)" stroke-width="8" /><path d={`M${X(25) - 5},81L${X(25) + 5},91M${X(25) - 5},91L${X(25) + 5},81`} stroke="var(--ink)" stroke-width="2.4" />
      <line class="axis" x1={X(0)} x2={X(100)} y1="108" y2="108" />
      {[0, 25, 40, 100].map((d) => <text class="tick" x={X(d)} y="124" text-anchor="middle">{d}</text>)}
    </svg>
  );
}

export default lessonOf({
  id: 'design-chooser', stage: 'design', bank: DESIGNS_BANK, title: 'Choosing a Study Design',
  lede: 'Two questions name any design. The question you want to answer decides which one to take, and each brings its own biases along.',
  refs: ['grimesOverview', 'grimesDescriptive', 'grimesCohort', 'schulzCC', 'grimesBias', 'strobe', 'blandAltman1994mean', 'suissa2008', 'hernanRobins2016', 'bernalITS'],
  sections: [
    {
      title: 'Two Questions Name It',
      body: () => (
        <>
          <p>Who decided on the exposure? And which way does the study look? With these two questions Grimes and Schulz (2002) sort nearly every study in medicine.</p>
          <Ladder />
          <p>The calendar does not matter. A study of old records that starts from the exposure is still a cohort, a retrospective one.</p>
        </>
      ),
    },
    {
      title: 'Which Question, Which Design?',
      body: () => (
        <>
          <LessonTable columns={['Question', 'Design', 'Because']} rows={[
            ['How common is it?', 'Cross-sectional survey', 'One look at a random sample is enough'],
            ['What causes a rare disease?', 'Case-control', 'A cohort would hold hardly any cases'],
            ['What does a rare exposure do?', 'Cohort', 'Start from the exposed, and count every outcome'],
            ['Does a treatment work?', 'Randomised trial', 'Only chance makes the groups alike'],
            ['Did a new law help?', 'Interrupted time series', 'The months before give the comparison'],
          ]} />
          <Check id="name" seed={7} />
        </>
      ),
    },
    {
      title: 'Strengths and Weaknesses',
      body: () => (
        <LessonTable columns={['Design', 'Strong', 'Weak']} rows={[
          ['Cross-sectional', 'Quick, cheap, gives prevalence', 'Which came first? Misses short illnesses'],
          ['Case-control', 'Rare diseases, few people, many exposures', 'Choice of controls, memory, no risks'],
          ['Cohort', 'Incidence, order in time, many outcomes', 'Long, costly, people get lost'],
          ['Randomised trial', 'Causes, unknown confounders', 'Costly, selected patients, not always ethical'],
        ]} />
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Calling any comparison of sick and well people a case-control study. In a survey that measured both on one day it is cross-sectional.</li>
          <li>"Prospective" and "retrospective" in place of the name of the design.</li>
          <li>Alternate patients, called "randomised".</li>
          <li>Conclusions about persons from figures about states: the <strong>Ecological Fallacy</strong>.</li>
        </ul>
      ),
    },
    {
      title: 'Three Families of Bias', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['Family', 'It comes in', 'Example']} rows={[
            ['Selection', 'When people enter, or are lost', 'Migrant workers who fall ill go home and vanish from the cohort'],
            ['Information', 'When things are measured', 'Mothers of sick babies remember more tablets'],
            ['Confounding', 'With the exposure itself', 'People who carry matches also smoke'],
          ]} />
          <p>A larger sample cures none of them. It gives the wrong answer with a narrower interval. The first two have to be prevented in the design. Confounding can also be dealt with in the analysis, as far as it was measured: see <LessonLink id="stratified">Confounding and Standardisation</LessonLink>.</p>
        </>
      ),
    },
    {
      title: 'Controls, the Hard Part', depth: 'intermediate',
      body: () => (
        <>
          <p>Controls are not "healthy people". They show how common the exposure is <em>among the people from whom the cases came</em>. Ask of each person: had they fallen ill, would they have become a case in this study? If yes, they can be a control.</p>
          <ul>
            <li>Neighbours share the place, and also its exposures.</li>
            <li>Patients with other diseases share the way to the hospital. Leave out diseases that the exposure causes.</li>
            <li>In a cohort with stored samples, choose controls from the cohort: the <strong>Nested Case-Control Study</strong> avoids most of the trouble.</li>
            <li>Take new cases. Old ones are those who survived.</li>
          </ul>
        </>
      ),
    },
    { title: 'Before and After', depth: 'intermediate', body: () => (<><p>A programme starts where the need is greatest, and a year later things are better. They nearly always are:</p><Mean /><p>This is <strong>Regression to the Mean</strong> (Bland and Altman, 1994). It flatters every programme that chooses the worst villages, the highest blood pressures or the lowest marks. A comparison group chosen in the same way shows what the programme added.</p></>) },
    {
      title: 'Immortal Time', depth: 'advanced',
      body: () => (
        <>
          <p>Hospital records show that patients who were given a drug after discharge died less often. Look at how the groups were made:</p>
          <Figure caption="To become a user, a patient had to live until the prescription. The orange days cannot contain a death, and they are counted in favour of the drug."><ImmortalFigure /></Figure>
          <p>A drug that does nothing looks like a life-saver (Suissa, 2008). Start the clock for both groups at the moment when treatment is decided, or let each patient's days count as untreated until the drug begins.</p>
        </>
      ),
    },
    {
      title: 'Copy the Trial You Cannot Do', depth: 'advanced',
      body: () => (
        <>
          <p>Before you analyse records, write the protocol of the randomised trial that would answer your question. Then copy it, part by part, from the data (Hernán and Robins, 2016):</p>
          <LessonTable columns={['Part of the trial', 'In the records']} rows={[
            ['Who may enter', 'The same criteria, known at the start and not from the future'],
            ['Treatment strategies', 'Start the drug now, or do not start it. Leave out those already on it'],
            ['Assignment', 'As if random, after adjustment for what drove the choice'],
            ['Time zero', 'Eligibility, treatment and follow-up begin on the same day'],
            ['Analysis', 'Everybody stays in the group of the first day'],
          ]} />
          <p>Check the fourth line first. Where the three do not begin together, immortal time and patients already on the drug slip in.</p>
        </>
      ),
    },
    {
      title: 'Experiments That Nobody Planned', depth: 'advanced',
      body: () => (
        <>
          <ul>
            <li><strong>Interrupted Time Series</strong>: a law starts on one day. The trend before it is the comparison. Look for a change of level and of slope, for seasons, and for anything else that began on that day.</li>
            <li><strong>Regression Discontinuity</strong>: a rule treats everybody below a line. Babies of 1,790 g and 1,810 g are alike in all but the rule.</li>
            <li><strong>Case-Crossover</strong>: each patient is compared with himself an hour or a day earlier. It suits short exposures and sudden events.</li>
            <li><strong>Difference in Differences</strong>: two states, two periods. It rests on the belief that both would have moved in parallel, which the years before can support.</li>
          </ul>
          <Callout mark="In the tool"><p>The <ToolLink id="design-chooser">design chooser</ToolLink> goes through these questions with you, for a study you plan or one you read.</p></Callout>
        </>
      ),
    },
  ],
});
