/* Lesson: qualitative and mixed methods. The quotations are invented. */
import { useState } from 'preact/hooks';
import { heard } from '../../engine/qualitative.js';
import { fixed } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { LinePlot } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { QUALITATIVE } from '../practice/qualitative.js';

const ASK = {
  closed: ['Did you go to the hospital for the birth?', '"No."', 'The talk is over. One word, and no reason.'],
  leading: ['Did you stay at home because you were afraid of the hospital?', '"Yes, sir, I was afraid."', 'Was she? She may only have been polite. The reason is yours, not hers.'],
  open: ['Tell me about the day your child was born. What happened, from the first pains on?', '"It was evening. My mother-in-law called the dai first, because she lives next door. Then my husband went to ask for the auto, but the man wanted 800 rupees at night…"', 'She tells of the dai, the night and the fare, and nobody had asked about any of them.'],
};
function Turn() {
  const [k, setK] = useState('closed');
  const [q, a, say] = ASK[k];
  return (
    <Explore title="One Topic, Three Questions">
      <Seg label="Ask it as" wide value={k} onChange={setK} options={[{ value: 'closed', label: 'Closed' }, { value: 'leading', label: 'Leading' }, { value: 'open', label: 'Open' }]} />
      <dl class="talk"><dt>You</dt><dd>{q}</dd><dt>Mother</dt><dd>{a}</dd></dl>
      <p>{say}</p>
    </Explore>
  );
}

function HowMany() {
  const [p, setP] = useState(20);
  const [n, setN] = useState(10);
  const xs = Array.from({ length: 41 }, (_, i) => i), got = 100 * heard(n, p / 100), need = Math.ceil(Math.log(0.05) / Math.log(1 - p / 100) - 1e-9);
  return (
    <Explore title="Will You Hear It?">
      <RangeField label="Share of the group who hold the view" value={p} min={5} max={60} step={5} onInput={setP} show={(v) => `${v}%`} />
      <RangeField label="Interviews" value={n} min={1} max={40} onInput={setN} />
      <LinePlot xs={xs} ys={xs.map((x) => 100 * heard(x, p / 100))} mark={{ x: n, y: got, label: `${n} ${n === 1 ? 'interview' : 'interviews'}` }} yMax={100} yFmt={(v) => `${fixed(v, 0)}%`} xLabel="Interviews" label={`The chance of hearing a view held by ${p}% at least once rises with the number of interviews; it is ${fixed(got, 0)}% after ${n}`} />
      <p>A view held by {p}% of the group is heard at least once with a chance of <strong>{fixed(got, 0)}%</strong>. For 95%, {need} interviews are needed.</p>
      <p class="small">This holds for people picked at random who say what they think. You choose people on purpose, so that rare views turn up sooner.</p>
    </Explore>
  );
}

const TALK = [
  ['"The doctor is free. The auto is not."', 'Fare', 0],
  ['"If I go, I lose the day\'s wage. So does my husband."', 'Lost wages', 0],
  ['"At home my mother-in-law is with me. There I lay alone."', 'Alone in hospital', 1],
  ['"Who would have fed the two small ones?"', 'Children at home', 0],
  ['"The sister shouted at the woman in the next bed."', 'Harsh words', 1],
  ['"They did not tell me what the injection was for."', 'Nothing explained', 1],
];
const THEMES = ['Free care costs more than the family can spare', 'The hospital is safe for the body, but not for the person'];
const WORK = [['talk', 'Listen'], ['codes', 'Code'], ['groups', 'Sort'], ['themes', 'Name']];
function Themes() {
  const [step, setStep] = useState('talk');
  const at = WORK.findIndex(([k]) => k === step), card = ([q, c]) => <li><span>{q}</span>{at ? <strong>{c}</strong> : null}</li>;
  return (
    <Explore title="From Talk to Themes">
      <p>Six mothers, all of whom gave birth at home, were asked what happened.</p>
      <Seg label="Step" wide value={step} onChange={setStep} options={WORK.map(([value, label]) => ({ value, label }))} />
      {at < 2 ? <ul class="quotes">{TALK.map(card)}</ul> : [0, 1].map((g) => <div><h4>{at === 3 ? THEMES[g] : `Group ${g + 1}`}</h4><ul class="quotes">{TALK.filter((x) => x[2] === g).map(card)}</ul></div>)}
      <p>{['Read everything twice before you mark anything.', 'A code is a short label for one thing that was said. Stay close to the words.', 'Codes that belong together form a group. Move them about until the groups hold.', 'A theme is a sentence with a point. "Distance" or "behaviour of staff" would only name a topic.'][at]}</p>
    </Explore>
  );
}

const DESIGNS = {
  explanatory: ['Survey', 'Interviews', 'then', 'A survey shows that coverage is lowest in one block. Interviews there ask why. The numbers decide whom to interview, and about what.'],
  exploratory: ['Interviews', 'Survey', 'then', 'Little is known, or no questionnaire fits. What mothers say in interviews becomes the items of a questionnaire for many.'],
  convergent: ['Survey', 'Interviews', 'and', 'Both are done in the same weeks. Their results are laid side by side, topic by topic: do they agree, add to each other, or clash?'],
};
function Mixed() {
  const [k, setK] = useState('explanatory');
  const [a, b, how, say] = DESIGNS[k], box = (x, y, t, strong) => <g><rect x={x} y={y} width="92" height="34" rx="6" fill={strong ? 'var(--ok-tint)' : 'var(--card)'} stroke="var(--primary)" stroke-width="1.2" /><text class="lab" x={x + 46} y={y + 21} text-anchor="middle">{t}</text></g>;
  const arrow = (x1, y1, x2, y2) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ink-soft)" stroke-width="1.6" marker-end="url(#mm-arrow)" />;
  return (
    <Explore title="Which Comes First?">
      <Seg label="Design" wide value={k} onChange={setK} options={[{ value: 'explanatory', label: 'Numbers first' }, { value: 'exploratory', label: 'Words first' }, { value: 'convergent', label: 'Both at once' }]} />
      <Figure>
        <svg class="plot" viewBox="0 0 320 100" role="img" aria-label={how === 'then' ? `${a}, then ${b.toLowerCase()}, then the meaning of both` : `${a} and ${b.toLowerCase()} at the same time, then the meaning of both`} style="max-width:480px;margin:0 auto">
          <defs><marker id="mm-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--ink-soft)" /></marker></defs>
          {how === 'then' ? <>{box(2, 33, a)}{arrow(95, 50, 113, 50)}{box(114, 33, b)}{arrow(207, 50, 225, 50)}</> : <>{box(30, 6, a)}{box(30, 60, b)}{arrow(123, 26, 224, 44)}{arrow(123, 76, 224, 56)}</>}
          {box(226, 33, 'Meaning', true)}
        </svg>
      </Figure>
      <p>{say}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'qualitative', stage: 'design', bank: QUALITATIVE, title: 'Qualitative and Mixed Methods',
  lede: 'A survey tells you how many. Somebody still has to ask why, and listen to the answer.',
  refs: ['korstjens2017', 'moser2018', 'korstjens2018', 'dejonckheere2019', 'kallio2016', 'hennink2022', 'guest2020', 'malterud2016', 'braunClarke2006', 'braunClarke2021', 'kiger2020', 'gale2013', 'fetters2013', 'guetterman2015', 'coreq', 'srqr'],
  sections: [
    {
      title: 'What Numbers Cannot Tell',
      body: () => (
        <>
          <p>In one village many mothers give birth at home. The hospital is 9 km away, the ambulance is free, and so is the care. A survey can count the home births. It cannot say what went on in those homes.</p>
          <LessonTable columns={['You ask', 'You need', 'You get']} rows={[
            ['How many? How often? Is it linked?', 'A survey or another quantitative study', 'Shares and differences, with their uncertainty'],
            ['Why? How? What does it mean to them?', 'A qualitative study', 'Reasons, in people\'s own words, and how they hang together'],
          ]} />
          <Check id="which-question" seed={2} />
        </>
      ),
    },
    {
      title: 'Three Ways to Learn',
      body: () => (
        <LessonTable columns={['Method', 'Choose it for', 'Mind this']} rows={[
          ['In-depth interview', 'Private or painful matters, and one person\'s story', 'A quiet place, and time'],
          ['Focus group discussion', 'Shared views, and how people argue about them', 'Six to twelve equals. Nobody in the room whom the others fear'],
          ['Observation', 'What people do, which may differ from what they say', 'Being watched changes behaviour. Stay long enough'],
        ]} />
      ),
    },
    { title: 'Ask for a Story', body: () => (<><Turn /><p>Then follow up. "What happened next?" "You said that it was not proper. What do you mean by that?" And wait. Silence is a good question.</p></>) },
    { title: 'Whom to Ask', body: () => (<><p>You are looking for the range of reasons, and not for their shares. So choose people who have something to tell, and who differ in what might matter: age, distance, number of children. This is <strong>Purposive Sampling</strong>.</p><Check id="whom" seed={1} /></>) },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Reporting percentages of 15 people who were chosen on purpose.</li>
          <li>Interviewing only those who come to the clinic, about why others do not come.</li>
          <li>The treating doctor asks her own patients how good the care is.</li>
          <li>Calling a topic ("distance") a theme.</li>
          <li>Writing "saturation was reached" without showing it.</li>
        </ul>
      ),
    },
    {
      title: 'How Many Interviews?', depth: 'intermediate',
      body: () => (
        <>
          <HowMany />
          <p>In studies that tested it, hardly anything new came after <strong>9 to 17 interviews</strong>, or <strong>4 to 8 focus groups</strong>, when the participants were fairly alike and the aim was narrow (Hennink and Kaiser, 2022). With two very different groups, plan for this number in each.</p>
          <p>Malterud and colleagues (2016) ask another question: how much does each interview tell? They call it <strong>Information Power</strong>. A narrow aim, participants who know the matter from within, a theory to lean on and rich talk all mean that fewer people are enough.</p>
        </>
      ),
    },
    { title: 'Making Sense of It', depth: 'intermediate', body: () => <Themes /> },
    {
      title: 'Can One Believe It?', depth: 'intermediate',
      body: () => (
        <>
          <p>There is no p-value here. Trust rests on what you did, and on telling it (Korstjens and Moser, 2018).</p>
          <LessonTable columns={['Question', 'Name', 'What helps']} rows={[
            ['Is this what people meant?', 'Credibility', 'Time in the field, several sources, taking the findings back to participants'],
            ['Could it hold elsewhere?', 'Transferability', 'A close description of the place and the people, so that readers can judge'],
            ['Could another follow the path?', 'Dependability and confirmability', 'A dated record of every decision on sampling, codes and themes'],
            ['What did you bring with you?', 'Reflexivity', 'Notes on who you were to the participants, and what you expected'],
          ]} />
          <Check id="trust" seed={3} />
        </>
      ),
    },
    {
      title: 'Five Approaches', depth: 'advanced',
      body: () => (
        <>
          <LessonTable columns={['Approach', 'It asks', 'It gives']} rows={[
            ['Qualitative description', 'What do people think, do or need?', 'Themes, close to their own words'],
            ['Phenomenology', 'What is it like to live through this?', 'The heart of an experience'],
            ['Grounded theory', 'How does this come about?', 'A theory of a process, built from the data'],
            ['Ethnography', 'How does this group live or work?', 'A picture of a culture, from the inside'],
            ['Case study', 'What happened here?', 'One case, from several sides'],
          ]} />
          <p>For most questions from a programme or a clinic the first is enough, and it is honest to say so. Do not write "grounded theory" when you mean "we read the interviews and found themes".</p>
        </>
      ),
    },
    {
      title: 'Two Coders, or One Good Reader?', depth: 'advanced',
      body: () => (
        <>
          <p>There are two schools, and they should not be mixed by accident.</p>
          <LessonTable columns={['', 'With a codebook', 'Reflexive']} rows={[
            ['The idea', 'The codes are fixed, and anybody trained should apply them alike', 'The reading of the researcher is the tool'],
            ['A second person', 'Codes the same text. Agreement is measured', 'Questions the reading, and enriches it'],
            ['Kappa', 'Makes sense', 'Does not fit'],
            ['Saturation', 'Can be shown in numbers', 'Is doubted as a goal (Braun and Clarke, 2021)'],
          ]} />
          <p>How to work out agreement between coders is in the lesson on <LessonLink id="agreement">agreement</LessonLink>.</p>
        </>
      ),
    },
    {
      title: 'Words and Numbers Together', depth: 'advanced',
      body: () => (
        <>
          <Mixed />
          <p>The two parts must meet. The usual place is a <strong>Joint Display</strong>: one table, with a row for each topic, the number, the words, and what they say together (Guetterman and colleagues, 2015).</p>
          <LessonTable columns={['Topic', 'Survey', 'Interviews', 'Together']} rows={[
            ['Cost', '71% say that the birth was free', '"The doctor is free. The auto is not."', 'The survey asked about the bill only. Ask about the fare as well'],
            ['Respect', '92% were satisfied', '"The sister shouted at the woman in the next bed."', 'They clash. Who handed out the forms?'],
          ]} caption="Invented results." />
          <Callout mark="In the tool"><p>The <ToolLink id="qualitative">qualitative tool</ToolLink> builds a topic guide, plans the number of interviews, checks saturation from your own counts, and drafts the methods with the items that COREQ and SRQR ask for.</p></Callout>
        </>
      ),
    },
  ],
});
