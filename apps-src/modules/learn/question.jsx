/* Lesson: the research question. */
import { useState } from 'preact/hooks';
import { FINER, FRAMES, questionText } from '../../engine/question.js';
import { fixed, count } from '../../engine/format.js';
import { twoProportionsPower } from '../../engine/samplesize.js';
import { Callout, RangeField, Seg, Tick } from '../../ui/core.jsx';
import { lessonOf, Explore, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { QUESTION } from '../practice/question.js';

const G = { P: 'adolescent girls in residential schools', I: 'weekly iron tablets with a talk on food', C: 'weekly iron tablets alone', O: 'haemoglobin', T: 'six months' };
const WITHOUT = { P: 'In whom? What helps girls may not help men, or people who are not anaemic.', I: 'What exactly is given, and how often?', C: 'Better than what? Haemoglobin may rise in any case.', O: 'How would you see that it works?', T: 'After a week, or after a year?' };
function LeaveOut() {
  const [on, setOn] = useState({ P: true, I: true, C: false, O: true, T: false });
  const text = questionText('pico', Object.fromEntries(Object.entries(G).map(([k, v]) => [k, on[k] ? v : '']))).replace(/\[INSERT: [^\]]+\]/g, '…'), gone = Object.keys(G).filter((k) => !on[k]);
  return (
    <Explore title="Leave Something Out">
      <div class="ticks">{Object.keys(G).map((k) => <Tick label={`${FRAMES.pico.parts.find(([id]) => id === k)[1].replace(' (optional)', '')}`} checked={on[k]} onChange={(v) => setOn({ ...on, [k]: v })} />)}</div>
      <p class="asked">{text}</p>
      {gone.length ? <ul>{gone.map((k) => <li>{WITHOUT[k]}</li>)}</ul> : <p>Now one can imagine the table that answers it. Two groups, two means, one difference.</p>}
    </Explore>
  );
}

/* The highest share, in whole per cent, that a trial with n in each group tells from 30% with 80% power. */
const lowest = (n) => { for (let q = 29; q > 0; q--) if (twoProportionsPower({ p1: 0.3, p2: q / 100, n1: n, n2: n, cc: false }) >= 0.8) return q; return 0; };
function CanItBeDone() {
  const [n, setN] = useState(40);
  const [fit, setFit] = useState(60);
  const [yes, setYes] = useState(80);
  const [m, setM] = useState(8);
  const all = Math.round((n * fit * yes * m) / 1e4), each = Math.floor(all / 2), to = each > 1 ? lowest(each) : 0;
  return (
    <Explore title="How Many Will There Be?">
      <RangeField label="Patients with the disease in a month" value={n} min={5} max={150} step={5} onInput={setN} />
      <RangeField label="Of these, who fit the criteria" value={fit} min={10} max={100} step={5} onInput={setFit} show={(v) => `${v}%`} />
      <RangeField label="Of these, who agree" value={yes} min={10} max={100} step={5} onInput={setYes} show={(v) => `${v}%`} />
      <RangeField label="Months for recruitment" value={m} min={1} max={24} onInput={setM} />
      <p>About <strong>{count(all)} patients</strong>, or {count(each)} in each of two groups. {to ? <>If 30% have the outcome with the usual care, a study of this size will probably find a fall to {to}% (80% power), and may well miss a smaller one.</> : 'That is too few to compare two groups. Ask another question, or find partners.'}</p>
    </Explore>
  );
}

/* Falls in blood pressure after 12 weeks. Two patients of the new group stop early because of a cough, and get another drug. */
const STAYED = [14, 12, 16, 10, 13, 13], STOPPED = [{ then: 4, end: 11 }, { then: 6, end: 9 }], USUAL = [8, 9, 7, 8, 6, 10, 8, 8];
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const WAYS = {
  policy: ['Treatment policy', () => mean([...STAYED, ...STOPPED.map((x) => x.end)]), 'Take the values at 12 weeks, whatever was swallowed. It tells what a doctor achieves by starting with the new drug.'],
  composite: ['Composite', () => mean([...STAYED, ...STOPPED.map(() => 0)]), 'To stop is a failure: no fall is counted. It gives side effects their weight.'],
  on: ['While on treatment', () => mean([...STAYED, ...STOPPED.map((x) => x.then)]), 'Take the last value before they stopped. It tells what the drug does for as long as it is taken.'],
  hypothetical: ['Hypothetical', () => mean(STAYED), 'What if nobody had stopped? Here the two are given the mean of the others, which is a bold assumption.'],
};
function FourAnswers() {
  const [k, setK] = useState('policy');
  const [, f, say] = WAYS[k], b = mean(USUAL);
  return (
    <Explore title="One Trial, Four Answers">
      <p>Eight patients take a new drug for high blood pressure, and eight the usual one. Two of the first stop after four weeks, because of a cough, and get something else.</p>
      <Seg label="What should count for these two?" wide value={k} onChange={setK} options={Object.entries(WAYS).map(([value, [label]]) => ({ value, label }))} />
      <LessonTable numeric={[1, 2, 3]} columns={['Mean fall (mmHg)', 'New', 'Usual', 'Gain']} rows={[[WAYS[k][0], fixed(f(), 1), fixed(b, 1), fixed(f() - b, 1)]]} />
      <p>{say}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'question', stage: 'plan', bank: QUESTION, title: 'Asking a Research Question',
  lede: 'A topic is a place. A question is a way through it, with an end.',
  refs: ['farrugia', 'richardson1995', 'thabane2009', 'haynes2006', 'morgan2018', 'munn2015', 'campbell2015', 'cooke2012', 'chalmers2014', 'robinson2011', 'ramspek2021', 'kahan2024', 'brookes2004'],
  sections: [
    { title: 'From a Topic to a Question', body: () => (<><p>"Anaemia in girls" is a topic. One could write about it for ten years. Here is a question, with its parts to switch on and off.</p><LeaveOut /><p>In 313 papers of four journals of anaesthesia, 96% did not state their question in this way (Thabane and colleagues, 2009). Yours can.</p></>) },
    {
      title: 'Five Frames',
      body: () => (
        <>
          <LessonTable columns={['You want to know', 'Frame', 'Its parts']} rows={[
            ['Does it work?', 'PICO(T)', 'Population, intervention, comparison, outcome, time'],
            ['Is it harmful, or linked?', 'PECO', 'Population, exposure, comparator, outcome'],
            ['Can the test be trusted?', 'Test accuracy', 'Population, test, reference standard, condition'],
            ['How common is it?', 'CoCoPop', 'Condition, context, population'],
            ['What is it like for them?', 'SPIDER', 'Sample, phenomenon, design, evaluation, type of research'],
          ]} />
          <Check id="kind" seed={4} />
        </>
      ),
    },
    {
      title: 'Is It Worth the Trouble?',
      body: () => (
        <>
          <p>Five letters, <strong>FINER</strong>, to hold against every idea (Farrugia and colleagues, 2010).</p>
          <LessonTable columns={['Letter', 'Ask', 'A bad sign']} rows={[
            [FINER[0][1], 'Are there enough patients, skill, time and money?', '"We hope to find 200 in a year", and last year there were 30'],
            [FINER[1][1], 'Will it keep you awake for two years?', 'You chose it because the guide had a spare title'],
            [FINER[2][1], 'Does it add to what is known, or test it?', 'A review of last year has the answer'],
            [FINER[3][1], 'Would a committee approve it? Would you take part?', 'Somebody has to go without a proven treatment'],
            [FINER[4][1], 'Who will act differently when the answer is there?', 'Nobody comes to mind'],
          ]} />
        </>
      ),
    },
    { title: 'Can It Be Done?', body: () => <CanItBeDone /> },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Beginning with a test, a machine or a data set, and looking for a question that fits it.</li>
          <li>A question without a comparison: "Does it help?"</li>
          <li>An outcome that two people would measure in two ways.</li>
          <li>Counting on every patient. Some do not fit, and some say no.</li>
          <li>Answering the question before reading what others have found.</li>
        </ul>
      ),
    },
    {
      title: 'Where Good Questions Come From', depth: 'intermediate',
      body: () => (
        <ul>
          <li>A patient who did not behave as the textbook says.</li>
          <li>A register in which one block or one month stands out.</li>
          <li>Two good papers that disagree.</li>
          <li>A programme that works on paper. Ask the ASHA where it gets stuck.</li>
          <li>The last paragraph of a systematic review: "Implications for research".</li>
        </ul>
      ),
    },
    {
      title: 'What Is Already Known?', depth: 'intermediate',
      body: () => (
        <>
          <p>New research should begin with a systematic look at the old (Chalmers and colleagues, 2014). It rarely does: the reports of 1,523 trials cited fewer than a quarter of the trials that had asked the same question before them (Robinson and Goodman, 2011).</p>
          <p>So search first. The lesson on <LessonLink id="literature">finding what is known</LessonLink> shows how. Then write the gap in three sentences: what is known, where it ends, and why the answer may be different beyond that point.</p>
          <Check id="gap" seed={2} />
        </>
      ),
    },
    { title: 'One Question at a Time', depth: 'intermediate', body: () => (<><p>Choose one primary question. The sample size, the title and the first sentence of the conclusion belong to it. Two or three secondary ones may travel along, as long as they cost the participants little.</p><Check id="many-outcomes" seed={3} /></>) },
    {
      title: 'Describe, Predict, or Explain?', depth: 'advanced',
      body: () => (
        <>
          <p>Three tasks look alike on paper, and need different studies.</p>
          <LessonTable columns={['Task', 'Example', 'What matters', 'Typical slip']} rows={[
            ['Describe', 'How many have diabetes?', 'Who is in the sample', 'Adjusting for age, and losing the real number'],
            ['Predict', 'Who will need intensive care?', 'That it works in new patients', 'Reading the items of a score as causes'],
            ['Explain', 'Does dust damage the lungs?', 'Confounding, and what comes first', 'Choosing variables by their p-values'],
          ]} />
          <p>Of 180 cohort studies in leading journals, 26% mixed up prediction and cause (Ramspek and colleagues, 2021).</p>
          <Check id="task" seed={2} />
        </>
      ),
    },
    {
      title: 'Down to a Single Number', depth: 'advanced',
      body: () => (
        <>
          <p>PICO still leaves something open. What if patients stop, switch or die?</p>
          <FourAnswers />
          <p>None of the four is wrong. Each one answers another question. So write into the protocol which effect you want to estimate, the <strong>Estimand</strong>: the population, the treatments, the outcome, what is done about such events, and the summary, such as a difference of means (Kahan and colleagues, 2024).</p>
          <Callout mark="In the tool"><p>The <ToolLink id="question">question builder</ToolLink> leads through the five frames and FINER, and drafts titles. What you enter goes on to <ToolLink id="objectives">objectives</ToolLink> and the other steps of your study.</p></Callout>
        </>
      ),
    },
  ],
});
