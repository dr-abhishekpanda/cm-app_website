/* Lesson: objectives, hypotheses and variables. The readings are invented. */
import { useState } from 'preact/hooks';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { lessonOf, Explore, Figure, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { OBJECTIVES } from '../practice/objectives.js';

const VERBS = {
  estimate: ['Estimate', 'To estimate the prevalence of stunting among children under five in the tribal blocks', 'A survey with a good sample', 'None. Say how precise the answer should be', 'A percentage with its confidence interval'],
  compare: ['Compare', 'To compare haemoglobin after six months between girls who get tablets with a talk on food and girls who get tablets alone', 'A trial', 'That the two groups do not differ', 'A difference with its confidence interval, and a p-value'],
  associate: ['Associate', 'To determine whether work in the mines is associated with chronic bronchitis among men aged 30 and over', 'A cohort, case-control or cross-sectional study', 'That there is no association', 'An odds ratio or risk ratio, adjusted for confounders'],
  assess: ['Assess a test', 'To assess the sensitivity and specificity of palmar pallor for anaemia, against venous haemoglobin', 'A study of diagnostic accuracy', 'None. Say how precise the answer should be', 'Two percentages, each with its confidence interval'],
  explore: ['Explore', 'To explore what holds families back from calling the ambulance', 'A qualitative study', 'None. There is nothing to test yet', 'Themes, with quotations'],
};
function Verbs() {
  const [k, setK] = useState('estimate');
  const [, text, design, h0, result] = VERBS[k];
  return (
    <Explore title="What Does the Verb Promise?">
      <Seg label="To …" wide value={k} onChange={setK} options={Object.entries(VERBS).map(([value, [label]]) => ({ value, label }))} />
      <p class="asked">{text}.</p>
      <LessonTable columns={['It promises', 'Here']} rows={[['A design', design], ['A null hypothesis', h0], ['A result', result]]} />
    </Explore>
  );
}

/* First and second reading of 24 adults; two are on tablets. */
const READ = [[118, 114], [142, 132], [126, 124], [151, 146], [138, 134], [144, 134], [122, 118], [160, 154], [131, 127], [128, 126, 1], [146, 140], [119, 121], [135, 131], [141, 135], [124, 120], [133, 129], [170, 162], [127, 125], [136, 130, 1], [115, 117], [143, 137], [129, 127], [132, 130], [121, 119]];
const DEFS = {
  first: ['First reading 140 or more', ([a]) => a >= 140, 'People are nervous at the first reading. Some would not be counted at the second.'],
  mean: ['Mean of two readings 140 or more', ([a, b]) => (a + b) / 2 >= 140, 'Steadier. But two people whose tablets work have disappeared.'],
  tablets: ['The same, or on tablets', ([a, b, t]) => (a + b) / 2 >= 140 || t === 1, 'They have the disease, and it is under control.'],
  lower: ['Mean 130 or more, or on tablets', ([a, b, t]) => (a + b) / 2 >= 130 || t === 1, 'A lower limit, as some guidelines have it, and twice as many patients overnight.'],
};
function WhoCounts() {
  const [k, setK] = useState('first');
  const [name, f, say] = DEFS[k], yes = READ.map(f), n = yes.filter(Boolean).length;
  return (
    <Explore title="How Many Have High Blood Pressure?">
      <div class="field"><label for="ob-def">Definition (systolic, mmHg)</label><select id="ob-def" value={k} onChange={(e) => setK(e.currentTarget.value)}>{Object.entries(DEFS).map(([v, [label]]) => <option value={v}>{label}</option>)}</select></div>
      <Figure>
        <svg class="plot" viewBox="0 0 320 84" role="img" aria-label={`${n} of 24 adults have high blood pressure by this definition: ${name.toLowerCase()}`} style="max-width:480px;margin:0 auto">
          {READ.map(([a, b, t], i) => <g><circle cx={16 + 26 * (i % 12)} cy={20 + 40 * Math.floor(i / 12)} r="11" fill={yes[i] ? 'var(--primary)' : 'var(--card)'} stroke={t ? 'var(--accent)' : 'var(--ink-soft)'} stroke-width={t ? 2.6 : 1} /><title>{`${a}, then ${b}${t ? ', on tablets' : ''}`}</title></g>)}
        </svg>
      </Figure>
      <p><strong>{n} of 24, or {fixed((100 * n) / 24, 0)}%.</strong> {say} <span class="small">(Orange ring: on tablets.)</span></p>
    </Explore>
  );
}

function Crowded() {
  const [n, setN] = useState(300);
  const [k, setK] = useState(2);
  const CUTS = [['sex', 2], ['age in four groups', 4], ['block (five)', 5], ['tribe (three)', 3]], used = CUTS.slice(0, k), cells = used.reduce((a, [, x]) => a * x, 1), each = n / cells;
  return (
    <Explore title="How Many Are in Each Cell?">
      <RangeField label="People in the survey" value={n} min={100} max={1500} step={50} onInput={setN} show={count} />
      <RangeField label="Split by" value={k} min={1} max={4} onInput={setK} show={(v) => CUTS.slice(0, v).map(([t]) => t).join(', ')} />
      <p>{used.map(([, x]) => x).join(' × ')}{k > 1 ? ` = ${cells}` : ''} cells, with about <strong>{fixed(each, each < 10 ? 1 : 0)} people</strong> in each. {each < 10 ? 'A percentage of so few is a game of dice.' : each < 50 ? `One person more or less moves the percentage by ${fixed(100 / each, 0)} points.` : 'That will do.'}</p>
    </Explore>
  );
}

function Several() {
  const [k, setK] = useState(3);
  return (
    <Explore title="Several Primary Outcomes">
      <RangeField label="Primary outcomes, each with a power of 90%" value={k} min={1} max={6} onInput={setK} />
      <LessonTable numeric={[1]} columns={['Rule', 'Chance']} rows={[['All must succeed: power of the trial', `${fixed(100 * 0.9 ** k, 0)}%`], ['One is enough: a useless drug "works"', `${fixed(100 * (1 - 0.95 ** k), 0)}%`]]} />
      <p>{k === 1 ? 'One outcome, and nothing to worry about.' : 'The first rule costs patients. The second needs a correction, or an order in which the outcomes are tested. (Both are worked out for outcomes that are independent.)'}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'objectives', stage: 'plan', bank: OBJECTIVES, title: 'Objectives, Hypotheses and Variables',
  lede: 'The question is a wish. The objective is a promise, and the variables are how you keep it.',
  refs: ['farrugia', 'bjerke2017', 'blandAltman1994sided', 'kerr1998', 'altmanRoyston2006', 'piaggioNI', 'strobe', 'consort2025'],
  sections: [
    { title: 'A Verb That Promises Something', body: () => (<><Verbs /><p>"To study", "to look into" and "to understand" promise nothing. "To prove" promises too much. And "to reduce anaemia" is a programme, not a study.</p><Check id="complete" seed={2} /></>) },
    {
      title: 'Aim, Objective, Activity',
      body: () => (
        <LessonTable columns={['', 'Says', 'Example']} rows={[
          ['Aim', 'Where you want to get to one day', 'To lower deaths from snakebite in the district'],
          ['Objective', 'What this study will find out', 'To estimate the time from bite to antivenom among patients admitted in 2027'],
          ['Activity', 'What you will do on Monday', 'To copy the times from the emergency register'],
        ]} />
      ),
    },
    { title: 'Draw the Line Exactly', body: () => (<><p>Everybody knows what high blood pressure is. Here are 24 adults, each with two readings.</p><WhoCounts /><p>Nothing has changed but the words. An <strong>Operational Definition</strong> says what is measured, with what, how often, and where the line runs. Use an accepted one, and cite it.</p></>) },
    {
      title: 'Every Variable Has a Role',
      body: () => (
        <>
          <LessonTable columns={['Role', 'It is', 'Example']} rows={[
            ['Outcome', 'What you want to explain or change', 'Birth weight'],
            ['Exposure or intervention', 'What may change it', 'Cooking with wood'],
            ['Confounder', 'Linked with both, and not a step between them', 'Poverty'],
            ['Descriptive', 'Says who the people are', 'Age, sex, block'],
          ]} />
          <p>A variable without a role should leave the form. How to tell a confounder from a step on the way is in the lesson on <LessonLink id="stratified">confounding</LessonLink>.</p>
          <Check id="role" seed={3} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Twelve objectives for one thesis.</li>
          <li>An objective that no variable on the form can answer.</li>
          <li>"Risk factors" and "effects" from a survey made on a single day.</li>
          <li>Age in groups, when the years could have been asked.</li>
          <li>A hypothesis for a study that only estimates.</li>
        </ul>
      ),
    },
    {
      title: 'When You Need a Hypothesis', depth: 'intermediate',
      body: () => (
        <>
          <p>Only where something is compared. The <strong>Null Hypothesis</strong> says that there is no difference in the population, the alternative that there is one. Test in both directions: a new treatment can be worse, and you would want to know (Bland and Altman, 1994).</p>
          <Check id="null" seed={2} />
          <p>What a p-value then says, and what it does not, is in the lesson on <LessonLink id="p-values">p-values</LessonLink>.</p>
        </>
      ),
    },
    { title: 'Write It Down Raw', depth: 'intermediate', body: () => (<><p>Record the reading and not the group, age in years and not the age group, weight and height and not the index. Groups can be made later, in two minutes, and changed in one. To cut a measurement in two at the start costs as much as to lose a third of the people (Altman and Royston, 2006).</p><Check id="raw" seed={1} /></>) },
    { title: 'Draw the Empty Tables First', depth: 'intermediate', body: () => (<><p>For each objective draw the table that will answer it, with all its rows and columns and no numbers. You will see at once which variable is missing, and which is not needed. And you will see how many people you can afford to split.</p><Crowded /></>) },
    { title: 'Two Promises at Once', depth: 'advanced', body: () => (<><Several /><Check id="in-order" seed={2} /></>) },
    {
      title: 'Not Worse, or the Same', depth: 'advanced',
      body: () => (
        <>
          <p>"Equally good" needs a <strong>Margin</strong>: how much worse would still be acceptable? The null hypothesis is then turned round. It says that the new treatment is worse by that much or more, and the study tries to reject it (Piaggio and colleagues, 2012). How to read such a result is in the lesson on <LessonLink id="trials">trials</LessonLink>.</p>
          <Check id="ni-null" seed={1} />
        </>
      ),
    },
    {
      title: 'Prophets After the Event', depth: 'advanced',
      body: () => (
        <>
          <p>After the results are in, a hypothesis that fits them is written in five minutes. Kerr (1998) gave this a name: <strong>HARKing</strong>, hypothesising after the results are known. It is not wrong to look around in the data. It is wrong to sell what you found there as what you had expected.</p>
          <p>The remedy is cheap. Put a date on your objectives: in the protocol, at the ethics committee, in the registry. Call everything else exploratory.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="objectives">objectives tool</ToolLink> drafts objectives and hypotheses from your question, and starts the list of variables with role, type, unit and definition. The list goes on to <ToolLink id="data-management">data management</ToolLink>.</p></Callout>
        </>
      ),
    },
  ],
});
