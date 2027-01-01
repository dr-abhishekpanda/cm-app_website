/* Lesson: certainty of evidence (GRADE). The reviews are invented. */
import { useState } from 'preact/hooks';
import { CERTAINTY, MEANING, rate, absolute, imprecisionHint } from '../../engine/grade.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Seg, Tick } from '../../ui/core.jsx';
import { useWidth } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { GRADE_BANK } from '../practice/grade.js';

const SAY = { 4: (x) => `The tablet ${x.s}.`, 3: (x) => `The tablet probably ${x.s}.`, 2: (x) => `The tablet may ${x.i}.`, 1: () => 'It is very uncertain whether the tablet changes the number of relapses.' };
const SIZE = { large: ['Large', { s: 'halves the number of relapses', i: 'halve the number of relapses' }], small: ['Small', { s: 'slightly lowers the number of relapses', i: 'slightly lower the number of relapses' }], none: ['None', { s: 'makes little or no difference to the number of relapses', i: 'make little or no difference to the number of relapses' }] };
function Both() {
  const [size, setSize] = useState('large');
  const [level, setLevel] = useState('2');
  return (
    <Explore title="How Much, and How Sure?">
      <Seg label="Effect" wide value={size} onChange={setSize} options={Object.entries(SIZE).map(([value, [label]]) => ({ value, label }))} />
      <Seg label="Certainty of the evidence" wide value={level} onChange={setLevel} options={[4, 3, 2, 1].map((v) => ({ value: String(v), label: CERTAINTY[v] }))} />
      <p class="asked">{SAY[level](SIZE[size][1])}</p>
      <p class="small">{MEANING[level]}</p>
    </Explore>
  );
}

const DOWNS = [['rob', 'Risk of bias'], ['inc', 'Inconsistency'], ['ind', 'Indirectness'], ['imp', 'Imprecision'], ['pub', 'Publication bias']], UPS = [['large', 'The effect is large'], ['dose', 'The more, the stronger the effect'], ['conf', 'Confounding would hide the effect']];
function Ladder() {
  const [design, setDesign] = useState('rct');
  const [on, setOn] = useState({ imp: 1 });
  const pick = (id) => (v) => setOn({ ...on, [id]: v ? 1 : 0 }), up = design === 'nrsi' ? Object.fromEntries(UPS.map(([id]) => [id, on[id]])) : {}, q = rate({ design, down: Object.fromEntries(DOWNS.map(([id]) => [id, on[id]])), up });
  return (
    <Explore title="Up and Down the Ladder">
      <Seg label="The studies" wide value={design} onChange={setDesign} options={[{ value: 'rct', label: 'Randomised trials' }, { value: 'nrsi', label: 'Cohorts' }]} />
      <p><strong>One level down for</strong></p>
      <div class="ticks">{DOWNS.map(([id, label]) => <Tick label={label} checked={!!on[id]} onChange={pick(id)} />)}</div>
      {design === 'nrsi' ? <><p><strong>One level up, as</strong></p><div class="ticks">{UPS.map(([id, label]) => <Tick label={label} checked={!!on[id]} onChange={pick(id)} />)}</div></> : null}
      <ol class="ladder" aria-label={`Certainty: ${q.label}`}>{[4, 3, 2, 1].map((v) => <li class={v === q.level ? 'here' : undefined}>{CERTAINTY[v]}{v === q.start ? <span class="small"> (start)</span> : null}{v === q.level ? <span class="vh"> (here)</span> : null}</li>)}</ol>
      {q.on && q.off ? <p class="small">Go up only when there is no reason to go down.</p> : null}
    </Explore>
  );
}

function People() {
  const [rr, setRr] = useState(0.75);
  const rows = [['Healthy, aged 30', 4], ['High blood pressure, aged 60', 60], ['After a first stroke', 240]].map(([who, b]) => { const a = absolute({ measure: 'RR', est: rr, lo: rr, hi: rr, base: b }); return [who, String(b), fixed(-a.diff, -a.diff < 10 ? 1 : 0), -a.diff > 0.05 ? count(Math.ceil(1000 / -a.diff - 1e-9)) : '–']; });
  return (
    <Explore title="One Ratio, Three People">
      <RangeField label="Risk ratio for a stroke, with the tablet" value={rr} min={0.5} max={1} step={0.05} onInput={setRr} show={(v) => fixed(v, 2)} />
      <LessonTable numeric={[1, 2, 3]} caption="Strokes among 1,000 such people without the tablet, and how many fewer with it" columns={['Who', 'Without', 'Fewer', 'NNT']} rows={rows} />
      <p>{rr === 1 ? 'No effect for anybody.' : 'The ratio is the same for all three. What it is worth to them is not. NNT says how many have to take the tablet to prevent one stroke. GRADE wants such numbers for each kind of patient.'}</p>
    </Explore>
  );
}

const MID = 20;
function Wide() {
  const [d, setD] = useState(-35);
  const [w, setW] = useState(25);
  const [ref, width] = useWidth();
  const lo = d - w, hi = d + w, X = (v) => width / 2 + (Math.max(-90, Math.min(90, v)) * (width - 24)) / 188, say = (v) => (v === 0 ? 'no difference' : `${Math.abs(v)} ${v < 0 ? 'fewer' : 'more'}`);
  const hint = imprecisionHint({ measure: 'RD', design: 'rct', est: String(d), lo: String(lo), hi: String(hi), mid: String(MID), per: 1000 });
  return (
    <Explore title="Where Does the Interval End?">
      <RangeField label="Deaths per 1,000, with against without" value={d} min={-60} max={20} step={5} onInput={setD} show={say} />
      <RangeField label="The interval reaches to each side" value={w} min={5} max={60} step={5} onInput={setW} />
      <Figure caption={`Shaded: the difference is smaller than ${MID} per 1,000, and would not matter to the patients.`}>
        <div class="plotbox" ref={ref}><svg class="plot" viewBox={`0 0 ${width} 78`} role="img" aria-label={`From ${say(lo)} to ${say(hi)}; what matters begins at ${MID}`}>
          <rect x={X(-MID)} y="8" width={X(MID) - X(-MID)} height="40" fill="var(--line-soft)" /><line x1={X(0)} x2={X(0)} y1="8" y2="52" stroke="var(--ink-soft)" stroke-width="1.2" />
          <line x1={X(lo)} x2={X(hi)} y1="28" y2="28" stroke="var(--primary)" stroke-width="3" /><circle cx={X(d)} cy="28" r="5.5" fill="var(--primary)" />
          <line class="axis" x1="6" x2={width - 6} y1="52" y2="52" />{[-80, -40, 0, 40, 80].map((v) => <text class="tick" x={X(v)} y="68" text-anchor="middle">{v < 0 ? `−${-v}` : v}</text>)}
        </svg></div>
      </Figure>
      <p>{hint.text}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'grade', stage: 'synthesise', bank: GRADE_BANK, title: 'How Sure Are We? GRADE',
  lede: 'An effect is one thing. How far it can be trusted is another.',
  refs: ['guyattGrade2008', 'coreGrade1', 'coreGrade2', 'coreGrade3', 'coreGrade4', 'coreGrade6', 'guyattImprecision', 'grade9', 'grade18', 'grade26', 'gradeNarrative', 'andrews2013', 'alexander2014', 'alexander2016', 'fleming2016', 'howick2022', 'smithPell2003'],
  sections: [
    { title: 'Two Questions, Not One', body: () => (<><Both /><p>A large effect can rest on sand, and a small one on rock. Readers hear the size, and seldom the doubt. So say both, in one sentence.</p><Check id="two-things" seed={1} /></>) },
    { title: 'Start High, Go Down', body: () => (<><Ladder /><p>Trials begin at the top, cohorts at the third step. Then each serious doubt takes a level off, and a very serious one two. Rate each <strong>outcome</strong> for itself: deaths, pain, side effects.</p><Check id="levels" seed={4} /></>) },
    {
      title: 'Five Reasons to Doubt',
      body: () => (
        <>
          <LessonTable columns={['Reason', 'Ask', 'For example']} rows={[
            ['Risk of bias', 'Were the studies done well?', 'In four of five trials the allocation was not hidden'],
            ['Inconsistency', 'Do they agree?', 'Two trials show harm, three benefit, and nobody knows why'],
            ['Indirectness', 'Do they answer my question?', 'I ask about children, and they studied adults'],
            ['Imprecision', 'Are there enough people?', 'From 40 fewer to 10 more deaths per 1,000'],
            ['Publication bias', 'Is something missing?', 'Four registered trials have no results'],
          ]} />
          <p>The first is the matter of <LessonLink id="appraisal">critical appraisal</LessonLink>.</p>
          <Check id="reason" seed={3} />
        </>
      ),
    },
    {
      title: 'Words That Everybody Hears Alike',
      body: () => (
        <>
          <LessonTable columns={['Certainty', 'Say']} rows={[['High', 'Zinc shortens diarrhoea'], ['Moderate', 'Zinc probably shortens diarrhoea'], ['Low', 'Zinc may shorten diarrhoea'], ['Very low', 'It is very uncertain whether zinc shortens diarrhoea']]} />
          <p>"May" and "probably" are no matter of style here. They stand for a level (Santesso and colleagues, 2020).</p>
          <Check id="words" seed={2} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>One rating for the whole review.</li>
          <li>A small p-value taken for high certainty.</li>
          <li>Levels taken off without a reason in a footnote.</li>
          <li>Taking off twice for the same flaw.</li>
          <li>"Low certainty" read as "does not work".</li>
        </ul>
      ),
    },
    { title: 'From the Ratio to People', depth: 'intermediate', body: () => (<><People /><p>The ratio comes from the trials. The risk without treatment comes from a register or a cohort of people like yours.</p><Check id="two-risks" seed={2} /></>) },
    { title: 'Is the Interval Too Wide?', depth: 'intermediate', body: () => (<><Wide /><p>So the question is not whether the interval touches zero. It is whether you would decide differently at its two ends. Ask patients what difference would be worth the trouble.</p><p>And beware of a wonderful effect in 200 patients. Ask how many a sound trial would have needed (Guyatt and colleagues, 2011).</p><Check id="imprecise" seed={2} /></>) },
    {
      title: 'When It Goes Up', depth: 'intermediate',
      body: () => (
        <>
          <p>Nobody has randomised people to jump with a parachute or without. Smith and Pell (2003) searched for such trials, and found none. Yet we are sure.</p>
          <p>Well-done cohorts can go up for a large effect (one level for twice the risk, two for five times), for an effect that grows with the dose, or if all likely confounding would have hidden it.</p>
          <Check id="rate-up" seed={2} />
        </>
      ),
    },
    {
      title: 'One Table for the Reader', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable caption="A summary of findings. The review is invented." columns={['Outcome', 'Without', 'With', 'Certainty', 'In words']} rows={[
            ['Deaths within a year', '90 per 1,000', '72 per 1,000', 'Moderate (imprecision)', 'The tablet probably prevents deaths'],
            ['Dizziness', '40 per 1,000', '110 per 1,000', 'High', 'The tablet makes 70 more in 1,000 dizzy'],
            ['Back at work', '500 per 1,000', '520 per 1,000', 'Low (bias, indirectness)', 'It may make little difference'],
          ]} />
          <p>At most seven outcomes, the important ones first, harms among them. And write down which ones are important before you know the results.</p>
          <Check id="table-row" seed={1} />
        </>
      ),
    },
    {
      title: 'Where Cohorts Start', depth: 'advanced',
      body: () => (
        <>
          <p>There are two ways. Without a closer look at confounding, cohorts start at low. If every study was judged with ROBINS-I, they start at high, and the confounding then takes off one, two or three levels (Schünemann and colleagues, 2019). Most end in the same place. The second way tells you why.</p>
          <p>For a prevalence, or for the course of a disease, good surveys and cohorts start at high. There a trial would answer nothing.</p>
          <Check id="robins" seed={1} />
        </>
      ),
    },
    {
      title: 'From Evidence to a Recommendation', depth: 'advanced',
      body: () => (
        <>
          <p>Certainty is only one of the things that a panel weighs (Andrews and colleagues, 2013):</p>
          <ul>
            <li>the balance of benefit and harm;</li>
            <li>the certainty of the evidence;</li>
            <li>what patients value, and how much they differ in this;</li>
            <li>what it costs.</li>
          </ul>
          <p>A <strong>strong</strong> recommendation means: nearly everybody would want it. A <strong>conditional</strong> one means: talk about it first. Strong words on weak evidence should be rare. Of 289 strong recommendations of the WHO 55.5% rested on low or very low certainty (Alexander and colleagues, 2014).</p>
          <Check id="strong-low" seed={1} />
        </>
      ),
    },
    {
      title: 'How Often Is It High?', depth: 'advanced',
      body: () => (
        <>
          <LessonTable numeric={[1]} caption="The first primary outcome of 608 Cochrane reviews (Fleming and colleagues, 2016)" columns={['Certainty', 'Share of the reviews']} rows={[['High', '13.5%'], ['Moderate', '30.8%'], ['Low', '31.7%'], ['Very low', '24.0%']]} />
          <p>In another sample 87 of 1,567 treatments, or 5.6%, had evidence of high certainty for a benefit (Howick and colleagues, 2022). This is no reason to despair of medicine. It is a reason to say what one does not know.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="grade">GRADE tool</ToolLink> takes results from the <ToolLink id="meta-analysis">meta-analysis</ToolLink>, turns them into people per 1,000, gives hints for each reason, and writes the table and the sentences for Word.</p></Callout>
        </>
      ),
    },
  ],
});
