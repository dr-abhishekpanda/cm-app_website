/* Lesson: checking a draft. The draft is invented, and its mistakes were put in on purpose. */
import { useState } from 'preact/hooks';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { BarPlot, useWidth, niceTicks } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, Steps, TapLines, Check, ToolLink, LessonLink } from './page.jsx';
import { PROOF_BANK } from '../practice/proof.js';

const DRAFT = [
  ['We drew 480 households, and 412 women took part (86%).', '412 ÷ 480 = 86%.', false],
  ['Of the 412 women 178 were anaemic (34%).', '178 ÷ 412 = 43%. Two digits were exchanged.', true],
  ['Anaemia was mild in 96, moderate in 70 and severe in 12.', '96 + 70 + 12 = 178, as in the line before.', false],
  ['The mean haemoglobin was 11.2 g/dL (SD 1.6).', 'A usual mean, a usual spread, the right unit.', false],
  ['In the hills it was 0.9 g/dL lower than in the plain (95% CI 0.2 to 1.2).', 'The middle of 0.2 and 1.2 is 0.7. Estimate or limit is wrong.', true],
  ['Tea after meals was linked to anaemia (odds ratio 1.8, 95% CI 1.2 to 2.7, p = 0.21).', 'The interval leaves out 1, so p must be below 0.05.', true],
  ['Twelve of the women had been pregnant before, on average 2.47 times.', '12 × 2.47 = 29.6. Pregnancies are whole: 2.42 or 2.50 would be possible.', true],
  ['Abstract: Of 421 women 43% were anaemic.', 'The text has 412 women.', true],
];

/* Means that are possible with n whole numbers, near the one that was reported. */
function Grim() {
  const [n, setN] = useState(18);
  const [m100, setM] = useState(347);
  const [ref, width] = useWidth();
  const m = m100 / 100, t = Math.round(m * n), ok = Math.abs(fixed(t / n, 2) - fixed(m, 2)) < 1e-9, below = Math.floor(m * n + 1e-9), span = 0.16;
  const X = (v) => 10 + ((v - (m - span)) / (2 * span)) * (width - 20), ks = Array.from({ length: Math.ceil(2 * span * n) + 2 }, (_, i) => Math.ceil((m - span) * n) + i).filter((k) => k / n <= m + span);
  return (
    <Explore title="Is This Mean Possible?">
      <p>Each woman tells how many children she has.</p>
      <RangeField label="Women" value={n} min={5} max={120} onInput={setN} />
      <RangeField label="Mean in the draft" value={m100} min={100} max={600} onInput={setM} show={(v) => fixed(v / 100, 2)} />
      <Figure caption="Lines: the means that can occur. Orange: the one in the draft.">
        <div class="plotbox" ref={ref}><svg class="plot" viewBox={`0 0 ${width} 70`} role="img" aria-label={`Means that are possible with ${n} whole numbers between ${fixed(m - span, 2)} and ${fixed(m + span, 2)}`}>
          {ks.map((k) => <line x1={X(k / n)} x2={X(k / n)} y1="10" y2="44" stroke="var(--primary)" stroke-width="2" />)}
          <line class="axis" x1="10" x2={width - 10} y1="44" y2="44" /><circle cx={X(m)} cy="27" r="6" fill="var(--accent)" />
          {niceTicks(m - span, m + span, 4).map((v) => <text class="tick" x={X(v)} y="62" text-anchor="middle">{fixed(v, 2)}</text>)}
        </svg></div>
      </Figure>
      <p>{fixed(m, 2)} × {n} = {fixed(m * n, 2)}. {ok ? <><strong>Possible:</strong> {t} ÷ {n} = {fixed(t / n, 2)}.</> : <><strong>Not possible.</strong> {below} children would give {fixed(below / n, 2)}, and {below + 1} give {fixed((below + 1) / n, 2)}.</>} {n > 100 ? 'With more than 100 people every mean of two decimals is possible, and the test says nothing.' : ''}</p>
    </Explore>
  );
}

function Middle() {
  const [kind, setKind] = useState('ratio');
  const [lo, setLo] = useState(1.2);
  const [hi, setHi] = useState(4.8);
  const low = Math.min(lo, hi - 0.1), plain = (low + hi) / 2, root = Math.sqrt(low * hi), v = kind === 'ratio' ? root : plain;
  return (
    <Explore title="Which Estimate Belongs to This Interval?">
      <Seg label="The result is" wide value={kind} onChange={setKind} options={[{ value: 'ratio', label: 'A ratio' }, { value: 'difference', label: 'A difference' }]} />
      <RangeField label="Lower limit" value={low} min={0.2} max={5} step={0.1} onInput={setLo} show={(x) => fixed(x, 1)} />
      <RangeField label="Upper limit" value={hi} min={0.5} max={10} step={0.1} onInput={setHi} show={(x) => fixed(x, 1)} />
      <Steps lines={kind === 'ratio' ? [`√(${fixed(low, 1)} × ${fixed(hi, 1)}) = ${fixed(root, 2)}`] : [`(${fixed(low, 1)} + ${fixed(hi, 1)}) ÷ 2 = ${fixed(plain, 2)}`]} />
      <p>The estimate should be near <strong>{fixed(v, 2)}</strong>. {kind === 'ratio' ? `The plain middle, ${fixed(plain, 2)}, would be too high.` : 'Small deviations come from rounding.'}</p>
    </Explore>
  );
}

function Spread() {
  const [m10, setM] = useState(40);
  const m = m10 / 10, top = (m - 1) / 4, sd = Math.sqrt((5 - m) * (m - 1));
  return (
    <Explore title="The Widest Spread">
      <p>Patients give 1 to 5 points.</p>
      <RangeField label="Mean" value={m10} min={10} max={50} onInput={setM} show={(v) => fixed(v / 10, 1)} />
      <BarPlot ks={[1, 2, 3, 4, 5]} ps={[1 - top, 0, 0, 0, top]} hot={() => true} label={`${fixed(100 * (1 - top), 0)}% give 1 point, ${fixed(100 * top, 0)}% give 5 points, and nobody gives 2, 3 or 4`} />
      <p>The spread is widest when nobody is in the middle: {fixed(100 * (1 - top), 0)}% give 1 point, and {fixed(100 * top, 0)}% give 5. Then the SD is <strong>{fixed(sd, 1)}</strong>. A larger one cannot occur with this mean.</p>
    </Explore>
  );
}

function Enough() {
  const [q, setQ] = useState(2);
  const [n, setN] = useState(40);
  const v = 1 - (1 - q / 100) ** n;
  return (
    <Explore title="One Mistake Is Enough">
      <RangeField label="Mistakes in 100 numbers" value={q} min={1} max={10} onInput={setQ} />
      <RangeField label="Numbers in the paper" value={n} min={5} max={200} step={5} onInput={setN} show={count} />
      <p>At least one is wrong with a chance of <strong>{v > 0.995 ? 'more than 99%' : `${fixed(100 * v, 0)}%`}</strong>.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'proof', stage: 'report', bank: PROOF_BANK, title: 'Before You Send It',
  lede: 'Every paper has mistakes. Find yours before a reviewer does.',
  refs: ['sampl', 'assel2019', 'cole2015', 'pitkin1999', 'grim2017', 'statcheck', 'garcia2004', 'jergas2015', 'hidalgo2013', 'davies1998', 'aboumatarNotice'],
  sections: [
    { title: 'Add It Up Again', body: () => (<><Explore title="Eight Sentences, Five Mistakes"><TapLines ask="Tap the ones that cannot be right. You may calculate." items={DRAFT} all="All five. A reviewer needs ten minutes for this." /></Explore><Check id="percent" seed={2} /></>) },
    {
      title: 'One Number in Five Places',
      body: () => (
        <>
          <p>The same number stands in the abstract, in the text, in a table, in a figure and in the cover letter. Then the data are cleaned once more, and four of the five are changed.</p>
          <p>In six leading journals between 18% and 68% of the abstracts had numbers that differed from the paper, or were not in it at all (Pitkin and colleagues, 1999). Write the abstract last. Copy, and do not type.</p>
          <Check id="abstract-differs" seed={1} />
        </>
      ),
    },
    {
      title: 'Have You Ever Seen Such a Patient?',
      body: () => (
        <>
          <LessonTable columns={['In the draft', 'Probably', 'Ask']} rows={[
            ['Haemoglobin 112 g/dL', '11.2 g/dL, or 112 g/L', 'Which unit?'], ['Birth weight 2.9 g', '2.9 kg', 'Which unit?'], ['BMI 242', '24.2', 'Where is the decimal point?'], ['Age 199 years', '19, or 99', 'Who typed it?'],
          ]} />
          <Check id="impossible" seed={3} />
        </>
      ),
    },
    {
      title: 'One Language, One Tense',
      body: () => (
        <>
          <LessonTable columns={['Look for', 'And write']} rows={[
            ['anaemia, and anemia', 'One of them, everywhere'], ['"Patients will be asked"', '"Patients were asked": the study is over'], ['PW, SHG, THR', 'The words themselves'], ['"Figure 3" before "Figure 2"', 'In the order in which they are named'], ['"The first study of its kind"', 'What is new in it'],
          ]} />
          <Check id="spelling" seed={2} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Checking the words, and not the numbers.</li>
          <li>Correcting a number in the text, and not in the table.</li>
          <li>Percentages of 12 patients.</li>
          <li>"Data not shown."</li>
          <li>Reading the draft on the evening before the deadline.</li>
        </ul>
      ),
    },
    { title: 'People Are Whole', depth: 'intermediate', body: () => (<><Grim /><p>Brown and Heathers (2017) called this the GRIM test. They could use it on 71 papers in psychology. In 36 of them at least one mean was impossible. It works for percentages as well: 47.5% of 30 patients do not exist.</p><Check id="grim" seed={3} /></>) },
    { title: 'Where Is the Middle?', depth: 'intermediate', body: () => (<><Middle /><Check id="middle-ratio" seed={2} /></>) },
    {
      title: 'Do p and Interval Agree?', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['The 95% interval', 'So p is']} rows={[['leaves out 0 (a difference) or 1 (a ratio)', 'below 0.05'], ['includes it', 'above 0.05'], ['ends at it', 'about 0.05']]} />
          <p>If they disagree, one of the two was copied wrongly. How to get p from an interval is in the lesson on <LessonLink id="results-text">writing up results</LessonLink>.</p>
          <Check id="p-and-interval" seed={2} />
        </>
      ),
    },
    {
      title: 'Words With a Fixed Meaning', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['Word', 'Means', 'Often used for']} rows={[
            ['Incidence', 'New cases in a time', 'Prevalence'], ['Multivariate', 'Several outcomes at once', 'Multivariable: one outcome, several explanations'], ['Odds', 'Ill to healthy, 1 to 3', 'Risk: ill of all, 1 in 4'], ['Correlation', 'A coefficient of two measurements', 'Any connection'], ['Significant', 'p below the limit that was set', 'Large, or important'],
          ]} />
          <Check id="one-word" seed={2} />
        </>
      ),
    },
    { title: 'A Spread That Cannot Be', depth: 'advanced', body: () => (<><Spread /><p>The same holds for the other end: if everybody gave the same answer, the SD is 0, and no t-test is possible.</p><Check id="largest-sd" seed={2} /></>) },
    {
      title: 'How Often Is It Wrong?', depth: 'advanced',
      body: () => (
        <>
          <LessonTable columns={['Looked at', 'Found']} rows={[
            ['p-values in Nature and the BMJ, 2001', '11 to 12% did not fit their test (García-Berthou, 2004)'], ['250,000 p-values of psychology', 'At least one misfit in half of the papers (Nuijten, 2016)'], ['Quotations in medical papers, 28 studies', 'One in four with an error, one in eight with a major one (Jergas, 2015)'],
          ]} />
          <Enough />
          <p>More care is not enough. Let a script write the numbers, and give the draft to somebody who has not seen it.</p>
          <Check id="one-error" seed={2} />
        </>
      ),
    },
    { title: 'What the Source Really Says', depth: 'advanced', body: () => (<><p>A claim travels from paper to paper, and nobody opens the first one. Print your list of references. Put a tick beside each that you have read yourself, and beside the page on which it says what you say.</p><Check id="quoted-wrongly" seed={1} /></>) },
    {
      title: 'What No Program Can See', depth: 'advanced',
      body: () => (
        <>
          <p>All numbers can fit together, and still be wrong: two groups exchanged, a file of last month, a question that was understood in another way. Here only knowledge of the field helps, and a co-author who asks.</p>
          <p>If a chatbot has polished the text, compare it with your own, line by line. "Was linked to" easily becomes "leads to".</p>
          <Check id="polished" seed={1} />
          <Callout mark="In the tool"><p>The <ToolLink id="proof">draft check</ToolLink> reads your text in the browser, and sends it nowhere. It works out percentages, sums, p-values and intervals again, and marks words that editors stumble over. It finds what does not fit. What is right, you must find in your data.</p></Callout>
        </>
      ),
    },
  ],
});
