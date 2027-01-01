/* Lesson: results in words and tables. The studies and their numbers are invented. */
import { useState } from 'preact/hooks';
import { normal } from '../../engine/dist.js';
import { fixed } from '../../engine/format.js';
import { Callout, RangeField, Tick } from '../../ui/core.jsx';
import { ForestPlot } from '../../ui/plot.jsx';
import { lessonOf, Explore, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { RESULTS_BANK } from '../practice/results-text.js';

const neg = (x, dp = 1) => `${x < -1e-9 ? '−' : ''}${fixed(Math.abs(x), dp)}`;

const PART = [['n', 'How many', 'Of how many? 12% of 25 patients are three people.'], ['size', 'How large', 'By how much? The reader has to do the sum.'], ['ci', 'How precise', 'How sure is this? It could be 1 point or 20.'], ['p', 'The test', 'Nothing is lost that the interval does not say.']];
function LeaveOut() {
  const [on, setOn] = useState({ n: true, size: true, ci: false, p: true });
  const extra = [on.size ? 'difference 10 points' : '', on.ci ? '95% CI 3 to 17' : '', on.p ? 'p = 0.008' : ''].filter(Boolean).join(', ');
  return (
    <Explore title="One Result, More or Less">
      <div class="ticks">{PART.map(([k, label]) => <Tick label={label} checked={on[k]} onChange={(v) => setOn({ ...on, [k]: v })} />)}</div>
      <p class="asked">Infections were less frequent with the new dressing ({on.n ? '24 of 200, 12%' : '12%'}) than with the old ({on.n ? '44 of 200, 22%' : '22%'}){extra ? `; ${extra}` : ''}.</p>
      {PART.every(([k]) => on[k]) ? <p>Everything is there, in one sentence.</p> : <ul>{PART.filter(([k]) => !on[k]).map(([, label, say]) => <li><strong>{label}:</strong> {say}</li>)}</ul>}
    </Explore>
  );
}

const DRAFT = [['Age, years', '43.2857 ± 12.4312', '44.1029 ± 11.9024'], ['Women', '54%', '49%'], ['Days in hospital', '6 (SD 9)', '7 (SD 11)'], ['Hypertension', '38 (38%)', '41 (45%)'], ['Smokers, p = 0.000', '61 (61%)', '35 (34%)']];
const FAULTS = [
  [0, 'Four decimals for an age in whole years. Two digits for the SD are enough, and the mean to the same place.'], [0, '±, and nobody says of what: a standard deviation, or a standard error?'], [1, 'A percentage without the number of women. The reader cannot check it.'],
  [2, 'The SD is larger than the mean, and nobody stays less than 0 days: a few stayed very long. Give the median and the quartiles.'], [3, '41 of 102 is 40%, and not 45%.'], [4, 'A p-value is never zero: p < 0.001. And in a trial it has no place in this table.'],
];
function Faults() {
  const [k, setK] = useState(0);
  const now = FAULTS[k - 1];
  return (
    <Explore title="Six Faults in Five Lines">
      <div class="tablewrap"><table class="table compact wrap1 wrapall">
        <thead><tr><th scope="col">Patients</th><th scope="col">New drug (n = 100)</th><th scope="col">Old drug (n = 102)</th></tr></thead>
        <tbody>{DRAFT.map((r, i) => <tr class={now && now[0] === i ? 'hit' : undefined}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
      </table></div>
      <p aria-live="polite">{k === 0 ? 'Look for them before you go on.' : now ? now[1] : ''}</p>
      <div class="btn-row"><button type="button" class="btn primary small" onClick={() => setK(k >= FAULTS.length ? 0 : k + 1)}>{k === 0 ? 'Show the first' : k >= FAULTS.length ? 'Start again' : `Next (${k} of ${FAULTS.length})`}</button></div>
    </Explore>
  );
}

function SdSe() {
  const [n, setN] = useState(25);
  const m = 11.2, sd = 1.5, se = sd / Math.sqrt(n), row = (label, w) => ({ kind: 'study', label, short: label, est: m, lo: m - 1.96 * w, hi: m + 1.96 * w });
  return (
    <Explore title="Two Kinds of Uncertainty">
      <RangeField label="Women measured" value={n} min={9} max={900} step={1} onInput={setN} />
      <ForestPlot head="" col="Mean (95% range)" nullAt={null} fmt={(v) => fixed(v, 1)} label="The spread of the women, and the interval of the mean" items={[row('The women', sd), row('The mean', se)]} />
      <p>Mean haemoglobin 11.2 g/dL. SD <strong>1.5</strong>: the women differ, however many you measure. SE <strong>{fixed(se, 2)}</strong>: how well you know their mean. It shrinks with every woman.</p>
    </Explore>
  );
}

function Fit() {
  const [m, setM] = useState(3);
  const [lo, setLo] = useState(0.6);
  const low = Math.min(lo, m - 0.2), se = (m - low) / 1.96, z = m / se, p = 2 * normal.sf(Math.abs(z));
  return (
    <Explore title="Work the p-Value Out Again">
      <p>A paper gives a difference and its interval. The p-value is hidden in them.</p>
      <RangeField label="Difference" value={m} min={1} max={10} step={0.5} onInput={setM} show={(v) => fixed(v, 1)} />
      <RangeField label="Lower limit of the 95% CI" value={low} min={-5} max={9.8} step={0.2} onInput={setLo} show={(v) => neg(v, 1)} />
      <Steps lines={[`SE = (${fixed(m, 1)} ${low < 0 ? '+' : '−'} ${fixed(Math.abs(low), 1)}) ÷ 1.96 = ${fixed(se, 2)}`, `z = ${fixed(m, 1)} ÷ ${fixed(se, 2)} = ${fixed(z, 2)}`, `p ${p < 0.001 ? '< 0.001' : `= ${fixed(p, 3)}`}`]} />
      <p>{Math.abs(low) < 0.05 ? 'The interval ends at zero, and p is 0.05. They are two sides of one coin.' : low > 0 ? 'The interval leaves out zero, so p is below 0.05. If the paper says p = 0.20, one of its numbers is wrong.' : 'The interval includes zero, so p is above 0.05. If the paper says p = 0.01, one of its numbers is wrong.'}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'results-text', stage: 'report', bank: RESULTS_BANK, title: 'Saying What You Found',
  lede: 'Results are for readers. Give them the number, its size and its doubt, and let them think.',
  refs: ['sampl', 'cole2015', 'coleRuleOfFour', 'altmanSDSE', 'nagele2003', 'altmanAbsence', 'knol2012', 'westreich2013', 'statcheck', 'strobeEE', 'kirkwood'],
  sections: [
    { title: 'One Result, One Sentence', body: () => (<><p>Who, how many, in which direction, how large, how precise.</p><LeaveOut /><p>Begin with what was found, and not with the test: "Infections were less frequent", not "The chi-square test showed".</p><Check id="sentence" seed={2} /></>) },
    { title: 'The First Table', body: () => (<><p>Table 1 shows who took part. Here is a draft.</p><Faults /></>) },
    {
      title: 'How Many Digits?',
      body: () => (
        <>
          <LessonTable columns={['Number', 'Rule', 'Write']} rows={[
            ['Percentage', 'Whole; one decimal below 10%', '27%, 5.3%'],
            ['Mean and SD', 'Two digits for the SD, the mean to the same place', '43 (SD 12); 3.32 (SD 0.57) kg'],
            ['Risk or odds ratio', 'Two digits if the first is 4 or more, otherwise three', '0.76, 1.05, 11.3, 55'],
            ['p-value', 'One digit that counts, and never zero', '0.4, 0.03, < 0.001'],
          ]} />
          <p>These are the rules of Cole (2015). Round once, at the very end, and calculate with all digits. Your journal may have rules of its own.</p>
          <Check id="digits" seed={2} />
        </>
      ),
    },
    {
      title: 'Sentence, Table or Figure?',
      body: () => (
        <>
          <LessonTable columns={['You have', 'Use']} rows={[['One to three numbers', 'A sentence'], ['Many exact numbers, to be looked up', 'A table'], ['A shape: a trend, a comparison of many, a curve', 'A figure']]} />
          <p>Say each thing once. The text names the main point of a table, and does not read it aloud.</p>
          <Check id="form" seed={3} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>p-values without the numbers that they belong to.</li>
          <li>Percentages without saying of how many.</li>
          <li>Explanations in the results. They belong in the discussion.</li>
          <li>Reporting only what was "significant".</li>
          <li>Numbers in the abstract that differ from those in the table.</li>
        </ul>
      ),
    },
    { title: 'SD or SE?', depth: 'intermediate', body: () => (<><SdSe /><p>To describe people, give the SD. For a result, give the confidence interval. In four journals of anaesthesia 23% of the papers gave the SE where the SD belonged (Nagele, 2003): it makes everything look tidier.</p><Check id="sd-from-se" seed={2} /></>) },
    {
      title: 'Words That Claim Too Much', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['Draft', 'What is wrong', 'Better']} rows={[
            ['"Tobacco increases blood pressure"', 'It was a survey', 'Tobacco users had higher blood pressure'],
            ['"There was no difference"', 'The interval runs from −3 to 11', 'We found no clear difference (4 points, 95% CI −3 to 11)'],
            ['"A trend towards significance"', 'A p-value does not move', '8% fewer admissions (95% CI −1 to 17; p = 0.08)'],
            ['"Highly significant"', 'It sounds like large', 'Say how large'],
          ]} />
          <Check id="no-difference" seed={1} />
        </>
      ),
    },
    {
      title: 'Percentages of What?', depth: 'intermediate',
      body: () => (
        <>
          <Steps lines={['240 women asked, 30 did not answer, 63 said yes', 'Of all: 63 ÷ 240 = 26%', 'Of those who answered: 63 ÷ 210 = 30%']} />
          <p>Both are right, and they say different things. Write "63 of 210 (30%); 30 did not answer". The same holds for change: from 20% to 25% is 5 <strong>points</strong>, and a quarter more.</p>
          <Check id="denominator" seed={3} />
        </>
      ),
    },
    {
      title: 'No p-Values for the Start', depth: 'advanced',
      body: () => (
        <>
          <p>In a randomised trial the groups were made by lot. So every difference in Table 1 is due to chance, and a test that asks for chance asks for nothing (Knol and colleagues, 2012). Look instead at how large a difference is:</p>
          <Steps lines={['Mean age 54 (SD 12) and 51 (SD 10)', 'Standardised difference = 3 ÷ √((12² + 10²) ÷ 2) = 3 ÷ 11.0 = 0.27']} />
          <p>In a cohort the same number tells how unlike the groups are, before and after adjustment.</p>
          <Check id="smd" seed={2} />
        </>
      ),
    },
    {
      title: 'One Model, One Question', depth: 'advanced',
      body: () => (
        <>
          <p>A model for the effect of dust is adjusted for smoking. Its odds ratio for smoking is no result of the study: nobody has asked what confounds smoking. To read every line of the table as an effect is the <strong>Table 2 Fallacy</strong> (Westreich and Greenland, 2013). Report the exposure, crude and adjusted, and say for what. More is in the lesson on <LessonLink id="regression">regression</LessonLink>.</p>
          <Check id="table-two" seed={1} />
        </>
      ),
    },
    { title: 'Do the Numbers Fit Together?', depth: 'advanced', body: () => (<><Fit /><p>A computer did this for more than 250,000 p-values from psychology. In half of the papers at least one did not fit, and in one of eight the error may have changed the conclusion (Nuijten and colleagues, 2016). Find yours before a reviewer does.</p><Check id="z-from-ci" seed={2} /><Callout mark="In the tool"><p>The <ToolLink id="results-text">results tool</ToolLink> makes Table 1 from your data, and gathers the sentences and tables of all other tools for Word. The <ToolLink id="proof">final check</ToolLink> reads a finished draft, and holds its numbers against each other.</p></Callout></>) },
  ],
});
