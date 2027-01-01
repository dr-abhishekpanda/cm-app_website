/* Lesson: writing the paper. The sentences and the study are invented. */
import { useState } from 'preact/hooks';
import { MATCHING } from '../../engine/authors.js';
import { Callout, Seg, Tick } from '../../ui/core.jsx';
import { lessonOf, Explore, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { WRITING_BANK } from '../practice/writing.js';

/* One long sentence in parts: [as it was, shorter]. A part without a shorter form stays. */
const LONG = [
  ['Due to the fact that', 'As'], ['a majority of the women', 'most women'], ['were in possession of a mobile phone,', 'had a phone,'], ['it was possible for our team to', 'we could'], ['conduct interviews with them', 'interview them'],
  ['in the course of the month of June', 'in June'], ['without the necessity of', 'without'], ['undertaking visits to their homes.', 'home visits.'],
];
const words = (s) => s.split(/\s+/).filter(Boolean).length;
function Shorter() {
  const [cut, setCut] = useState([]);
  const now = LONG.map((p, i) => p[cut.includes(i) ? 1 : 0]), n = words(now.join(' ')), first = words(LONG.map((p) => p[0]).join(' '));
  return (
    <Explore title="Take Words Away">
      <p class="small">Tap a part to shorten it.</p>
      <p class="parts">{LONG.map((p, i) => <button type="button" aria-pressed={cut.includes(i) ? 'true' : 'false'} onClick={() => setCut(cut.includes(i) ? cut.filter((x) => x !== i) : [...cut, i])}>{now[i]}</button>)}</p>
      <p aria-live="polite"><strong>{n} words</strong>{n < first ? ` instead of ${first}.` : '.'} {cut.length === LONG.length ? 'Nothing is lost. The sentence can be read aloud in one breath.' : ''}</p>
    </Explore>
  );
}

const TOPICS = {
  iron: ['Iron tablets', 'Iron tablets prevent anaemia in pregnancy, and every centre has them.', 'In the hill villages only one woman in three takes them for 90 days. Nobody has asked the others why.', 'We interviewed 28 women who had stopped.'],
  dust: ['Dust', 'Dust of stone crushers causes silicosis, and a mask protects.', 'How many workers of this district are ill is not known, as they are seen by no doctor.', 'We X-rayed all 312 workers of nine crushers.'],
  snake: ['Snake bite', 'Antivenom saves lives if it is given early.', 'In our hospital patients come after seven hours. Where they lose the time has never been studied.', 'We traced the way of 140 patients from the bite to the first vial.'],
};
function Intro() {
  const [t, setT] = useState('iron');
  const [, known, unknown, aim] = TOPICS[t];
  return (
    <Explore title="Three Steps">
      <Seg label="Topic" wide value={t} onChange={setT} options={Object.entries(TOPICS).map(([value, [label]]) => ({ value, label }))} />
      <ol class="ladder told"><li><strong>Known:</strong> {known}</li><li><strong>Not known:</strong> {unknown}</li><li class="here">This study: {aim}</li></ol>
      <p>Whoever reads the second step wants the third.</p>
    </Explore>
  );
}

const FOUR = [['work', 'Did a substantial part: idea, design, data or analysis'], ['wrote', 'Wrote the draft, or revised it'], ['approved', 'Approved the last version'], ['answers', 'Answers for the whole work']];
function Author() {
  const [on, setOn] = useState({ work: true });
  const miss = FOUR.filter(([k]) => !on[k]);
  return (
    <Explore title="Author, or Not?">
      <p>She collected all the data, in 40 villages.</p>
      <div class="ticks column">{FOUR.map(([k, label]) => <Tick label={label} checked={on[k]} onChange={(v) => setOn({ ...on, [k]: v })} />)}</div>
      <p>{!miss.length ? <><strong>An author.</strong> It does not matter whether she is a nurse, a student or a professor.</> : on.work ? <><strong>Not yet.</strong> Send her the draft, and give her time. Whoever did the work must get the chance to do the rest.</> : <><strong>Not an author.</strong> Thank her at the end, if she agrees.</>}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'writing', stage: 'report', bank: WRITING_BANK, title: 'Writing the Paper',
  lede: 'Four parts, four questions. Say one thing in each sentence, and the truth in all of them.',
  refs: ['docherty1999', 'icmje2026', 'strobeEE', 'terRiet2013', 'wislar2011', 'shahHonorary2018', 'dhaliwal2006', 'alpi2021', 'mcnutt2018', 'gamer', 'plaven2017', 'ugcPlagiarism2018'],
  sections: [
    {
      title: 'Four Questions',
      body: () => (
        <>
          <LessonTable columns={['Part', 'Answers', 'Length']} rows={[
            ['Introduction', 'Why did you begin?', 'Three paragraphs'], ['Methods', 'What did you do?', 'As long as needed'], ['Results', 'What did you find?', 'Around the tables'], ['Discussion', 'What does it mean?', 'Five paragraphs'],
          ]} />
          <p>Do not write in this order. Begin with the tables. Then write the results, the methods, the introduction and the discussion. Abstract and title come last.</p>
          <Check id="where" seed={3} />
        </>
      ),
    },
    { title: 'Why Did You Begin?', body: () => (<><Intro /><p>No history of the disease, and no definition that every reader knows. The first page ends with what you asked.</p><Check id="end-of-intro" seed={1} /></>) },
    { title: 'Fewer Words', body: () => (<><Shorter /><p>One thought in each sentence. Say who did it: "We measured", not "measurements were undertaken". Then read the page aloud. Where you stumble, the reader does.</p><Check id="shorter" seed={2} /></>) },
    { title: 'Who Is an Author?', body: () => (<><Author /><p>These are the four conditions of the editors of medical journals (ICMJE). Money, a room, a signature or a famous name are none of them.</p><Check id="author-or-not" seed={4} /></>) },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>An introduction of three pages.</li>
          <li>Results in the discussion, and discussion in the results.</li>
          <li>Repeating a whole table in words.</li>
          <li>A conclusion that the study does not carry.</li>
          <li>Talking about the order of names on the last day.</li>
        </ul>
      ),
    },
    {
      title: 'Five Paragraphs of Discussion', depth: 'intermediate',
      body: () => (
        <>
          <ol>
            <li><strong>The answer</strong> to your question, in two sentences.</li>
            <li><strong>Strengths and weaknesses</strong> of your study.</li>
            <li><strong>Other studies:</strong> where do they differ, and why?</li>
            <li><strong>Meaning:</strong> what should somebody do now?</li>
            <li><strong>Open questions,</strong> as precise as your own was.</li>
          </ol>
          <p>Docherty and Smith proposed this order in 1999. It leaves no room for a walk through the whole subject.</p>
          <Check id="discussion-opens" seed={1} />
        </>
      ),
    },
    {
      title: 'A Limitation That Helps', depth: 'intermediate',
      body: () => (
        <>
          <p>What was the flaw? In which direction does it pull? How far?</p>
          <LessonTable columns={['Empty', 'Useful']} rows={[
            ['"The sample was small."', '"With 60 patients in each group we could only have seen a difference of about 25 points."'], ['"Recall bias is possible."', '"Ill workers remember dust better, so the true link may be weaker."'], ['"It was done in one hospital."', '"Our patients come late. In a clinic the fever would be lower."'],
          ]} />
          <p>In 300 papers of 2007 more than a quarter named no limitation at all (ter Riet and colleagues, 2013).</p>
          <Check id="useful-limit" seed={1} />
        </>
      ),
    },
    {
      title: 'The Line That Most People Read', depth: 'intermediate',
      body: () => (
        <>
          <p>The title is an address. Put into it whom you studied, what, where, and the design: "Anaemia in pregnant women of 30 tribal villages in Odisha: a cross-sectional study". No question mark, no alarm, no short forms.</p>
          <p>Then make the abstract from sentences of the paper. What is not in the paper cannot be in the abstract.</p>
          <Check id="title" seed={2} />
        </>
      ),
    },
    { title: 'Cite What You Have Read', depth: 'intermediate', body: () => (<><p>A reference is a promise: I have read this, and it says what I say. Cite the one who found it, and not the one who repeated it. Thirty good references are better than ninety from other people's lists. How to keep them is in the lesson on <LessonLink id="literature">finding what is known</LessonLink>.</p><Check id="source" seed={1} /></>) },
    {
      title: 'Names Too Many, Names Too Few', depth: 'advanced',
      body: () => (
        <>
          <LessonTable columns={['Asked', 'Found']} rows={[
            ['Authors in six leading journals, 2008', '18% of papers with a guest, 8% with a ghost (Wislar, 2011)'], ['First authors in Indian journals, 2012 to 2013', '60% of papers with a guest, by the four conditions (Shah, 2018; 27% had answered)'], ['Teachers of a medical college in Delhi', '44% could name a source for the conditions, 39% had had a conflict (Dhaliwal, 2006)'],
          ]} />
          <p>A <strong>guest</strong> is named, and did not do the work. A <strong>ghost</strong> did it, and is not named. Both mislead the reader. Write down at the first meeting who will do what, and in which order the names will stand. Look at it again when things change.</p>
          <Check id="four-conditions" seed={2} />
        </>
      ),
    },
    {
      title: 'A Chatbot at Your Desk', depth: 'advanced',
      body: () => (
        <>
          <LessonTable columns={['It may', 'It may not']} rows={[
            ['Shorten a paragraph of yours', 'Invent a reference, a number or a result'], ['Ask the questions of a reviewer', 'Be named as an author'], ['Put your English right', 'Get data of patients, or a paper that you review'],
          ]} />
          <p>Say in the paper which tool you used, for what, and that you checked the result. Journals want this in different places: in the methods, in the thanks, or in a statement of its own. You answer for every word.</p>
          <Check id="chatbot" seed={2} />
        </>
      ),
    },
    {
      title: 'Whose Words Are These?', depth: 'advanced',
      body: () => (
        <>
          <p>Words of others stand in quotation marks, with their source. Ideas of others stand in your words, with their source. Your own earlier words need a source as well.</p>
          <LessonTable caption="Matching text in a thesis, by the UGC regulations of 2018" columns={['Share', 'What follows']} rows={MATCHING} />
          <p>Quoted text with its source, references and standard terms are not counted. Your university may be stricter. And a low share proves nothing: a stolen idea in new words is theft, too.</p>
          <Check id="similarity" seed={1} />
          <Callout mark="In the tool"><p>The <ToolLink id="writing">writing tool</ToolLink> makes a first version from your study plan and your results, with a question for every item of the guideline. It keeps the list of authors and their roles, and writes the statements that journals want. The sentences must be yours. Then the <LessonLink id="proof">last check</LessonLink>.</p></Callout>
        </>
      ),
    },
  ],
});
