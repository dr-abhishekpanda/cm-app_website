/* Lesson: the journal and its reviewers. The invitation, the journals and the citations are invented. */
import { useState } from 'preact/hooks';
import { fixed } from '../../engine/format.js';
import { mulberry32 } from '../../engine/random.js';
import { PROMOTION } from '../../engine/authors.js';
import { CARE_LIST, OPEN_CHARGES } from '../../engine/peer.js';
import { Callout, RangeField } from '../../ui/core.jsx';
import { BarPlot } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, TapLines, Check, ToolLink, LessonLink } from './page.jsx';
import { PUBLISHING_BANK } from '../practice/publishing.js';

const MAIL = [
  ['From: editor.globalmed@gmail.com', 'A journal has an address of its own. Free ones are a warning.', true],
  ['Greetings! Dear eminent researcher,', 'It praises you, and does not know your name.', true],
  ['Our journal appears four times a year.', 'That is usual.', false],
  ['We welcome papers on medicine, engineering, law and poetry.', 'Who should review all this?', true],
  ['Our strict peer review takes 72 hours.', 'Two readers, and a decision, within three days? Usually it takes weeks.', true],
  ['Articles are free for everybody, under a Creative Commons licence.', 'So are those of many good journals.', false],
  ['Impact factor 6.2 (Global Science Index).', 'Invented indexes sell invented numbers. Look for the journal in the index itself.', true],
  ['The fee is only 90 US dollars if you submit this week.', 'Haste, and a very low price. In the study of 2017 such journals asked for 100 dollars, and sound ones for 1,865.', true],
  ['The names of our editors and their institutes are on our website.', 'Good. Write to one of them, and ask.', false],
];

const PAPERS = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 6, 7, 9, 12];
function Mean() {
  const [star, setStar] = useState(20);
  const xs = [...PAPERS, star].sort((a, b) => b - a), sum = xs.reduce((a, b) => a + b, 0), m = sum / xs.length, over = xs.filter((x) => x >= m).length, mid = xs[10];
  return (
    <Explore title="Twenty Papers of One Journal">
      <RangeField label="Citations of its best-known paper" value={star} min={0} max={200} step={5} onInput={setStar} />
      <Figure caption="Citations of each paper. Orange: those that reach the mean.">
        <BarPlot ks={xs} ps={xs} hot={(x) => x >= m} label={`Citations of twenty papers, from ${xs[0]} to ${xs[19]}`} />
      </Figure>
      <p>The mean is <strong>{fixed(m, 1)}</strong>, and an impact factor is such a mean. {over === 1 ? 'One paper reaches' : `${over} papers reach`} it. Half of all papers were cited {mid} times or less.</p>
    </Explore>
  );
}

function Tries() {
  const [p, setP] = useState(30);
  const [k, setK] = useState(3);
  const v = 1 - (1 - p / 100) ** k;
  return (
    <Explore title="One After the Other">
      <RangeField label="Papers like yours that such a journal takes" value={p} min={5} max={80} step={5} onInput={setP} show={(x) => `${x}%`} />
      <RangeField label="Journals on your list" value={k} min={1} max={8} onInput={setK} />
      <p>All refuse with a chance of {fixed(100 * (1 - v), 0)}%. One of them takes the paper with <strong>{fixed(100 * v, 0)}%</strong>. {p <= 30 && k === 1 ? 'So a refusal is what you should expect, and you need a second name on the list.' : ''}</p>
    </Explore>
  );
}

const FAULTS = ['Groups were not formed by lot', 'The sample is too small', 'A third was lost', 'The outcome was changed', 'The wrong test', 'The percentages do not add up', 'The abstract claims more than the table', 'Ill people were asked differently', 'The source says something else'];
const SEEN = (() => { const r = mulberry32(1755); return Array.from({ length: 8 }, () => FAULTS.map(() => r() < 0.29)); })();
function Reviewers() {
  const [k, setK] = useState(2);
  const hit = FAULTS.map((_, i) => SEEN.slice(0, k).some((x) => x[i])), n = hit.filter(Boolean).length;
  return (
    <Explore title="Nine Faults in One Paper">
      <RangeField label="Reviewers" value={k} min={1} max={8} onInput={setK} />
      <ul class="found">{FAULTS.map((f, i) => <li class={hit[i] ? 'yes' : undefined}>{f}<span>{hit[i] ? 'found' : 'missed'}</span></li>)}</ul>
      <p>{k === 1 ? 'One reviewer' : `${k} reviewers`}: <strong>{n} of 9</strong> found. Here each finds a fault with a chance of 29%, as in the trial below.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'publishing', stage: 'report', bank: PUBLISHING_BANK, title: 'From the Journal to the Reply',
  lede: 'Choose the readers first, and then the journal. And take a reviewer as the first careful reader.',
  refs: ['shamseer2017', 'grudniewicz2019', 'moher2017', 'dhaliwalTheses2010', 'noble2017', 'icmje2026', 'seglen1997', 'ray2000', 'bordage2001', 'nmcFaculty2025', 'ugcJournals2025', 'onosApc', 'schroter2008', 'godlee1998', 'hopewellReview2014', 'janda2022', 'fang2012'],
  sections: [
    {
      title: 'Who Should Read It?',
      body: () => (
        <>
          <ol>
            <li>Look at your own references. Which journals come up most?</li>
            <li>Has the journal published work like yours in the last two years?</li>
            <li>Is it in the index that your institute asks for? Look there, and not on its website.</li>
            <li>What does it cost, and how long does it take?</li>
            <li>Write three names on a list: first, second, third.</li>
          </ol>
          <p>A paper on home visits in Odisha may do more good in a journal that every health officer reads than in a famous one. But do send it: of 160 theses from a medical college in Delhi only 48 became a paper (Dhaliwal and colleagues, 2010).</p>
          <Check id="first-question" seed={1} />
        </>
      ),
    },
    {
      title: 'A Friendly Invitation',
      body: () => (
        <>
          <Explore title="Six Warnings in Nine Lines"><TapLines ask="This mail came yesterday. Tap what makes you suspicious." items={MAIL} all="All six. Delete the mail." /></Explore>
          <p>A predatory journal takes the money, and gives no review. Your work is then published, and lost. Of 1,907 papers in journals that were probably of this kind 27% came from India, more than from any other country (Moher and colleagues, 2017).</p>
          <Check id="warning" seed={2} />
        </>
      ),
    },
    {
      title: 'What Happens After "Submit"',
      body: () => (
        <>
          <LessonTable columns={['Step', 'Who', 'What you do']} rows={[
            ['First look', 'The editor: does it fit, is it complete?', 'Wait. A quick no is no shame'], ['Review', 'Two or three people who know the field', 'Wait. After three months ask politely'], ['Decision', 'The editor', 'Read it, and sleep over it'],
            ['Revision', 'You', 'Answer every point'], ['Proofs', 'The publisher', 'Check names and tables, within two days'],
          ]} />
          <p>One paper, one journal at a time.</p>
          <Check id="major-revision" seed={1} />
        </>
      ),
    },
    {
      title: 'An Answer to Every Point',
      body: () => (
        <>
          <LessonTable columns={['The reviewer', 'Your answer', 'In the paper']} rows={[
            ['"How many refused?"', 'Thank you. This was missing.', '"Of 480 households 68 refused" (page 5)'], ['"The sample is small."', 'We agree, and now say what it could show.', '"We could only have seen a difference of 25 points" (page 11)'], ['"Why no test for trend?"', 'We had planned to compare two groups only, and keep to it.', 'No change'],
          ]} />
          <p>Number the points. Leave none out. Thank once, and not in every line.</p>
          <Check id="tone" seed={2} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Choosing by the impact factor alone.</li>
          <li>Sending the paper without reading the instructions.</li>
          <li>Two journals at the same time.</li>
          <li>Answering on the day on which the letter came.</li>
          <li>Giving up after the first refusal.</li>
        </ul>
      ),
    },
    {
      title: 'Who Pays?', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['Way', 'The reader', 'The author']} rows={[['Subscription', 'pays, or the library does', 'pays nothing'], ['Gold', 'reads free', 'pays a charge'], ['Green', 'reads the manuscript in an archive', 'pays nothing'], ['Diamond', 'reads free', 'pays nothing']]} />
          <p>{OPEN_CHARGES}</p>
          <Check id="charge" seed={2} />
        </>
      ),
    },
    { title: 'The Mean of a Journal', depth: 'intermediate', body: () => (<><Mean /><p>The more cited half of a journal's papers is cited ten times as often as the other half (Seglen, 1997). So the number tells something about the journal, and next to nothing about a paper, or its author.</p><Check id="impact-factor" seed={2} /></>) },
    {
      title: 'When They Say No', depth: 'intermediate',
      body: () => (
        <>
          <Tries />
          <p>Of 350 papers that the Annals of Internal Medicine had refused 69% appeared elsewhere, on average after 18 months (Ray and colleagues, 2000). What reviewers of medical education disliked most: wrong or incomplete statistics, and conclusions that went too far (Bordage, 2001). Both can be repaired before you send it.</p>
          <Check id="rejected" seed={1} />
        </>
      ),
    },
    {
      title: 'Papers for a Promotion', depth: 'intermediate',
      body: () => (
        <>
          <p>{PROMOTION}</p>
          <p>{CARE_LIST} Both rules can change. Look them up before you choose, and do not change the order of the authors to suit them.</p>
          <Check id="promotion" seed={2} />
        </>
      ),
    },
    {
      title: 'How Much Does a Reviewer See?', depth: 'advanced',
      body: () => (
        <>
          <Reviewers />
          <p>The BMJ put nine major faults into three papers, and sent them to 607 reviewers. For the first paper they found 2.6 on average, and training hardly helped (Schroter and colleagues, 2008). So "peer-reviewed" is not "right". And what a reviewer has missed is still your mistake.</p>
          <Check id="found-by-one" seed={2} />
        </>
      ),
    },
    { title: 'When the Reviewer Is Wrong', depth: 'advanced', body: () => (<><p>It happens. Reviewers of 93 trials asked 15 times for analyses that nobody had planned (Hopewell and colleagues, 2014). Say no with a reason, in two sentences, and with a source. If you do the analysis all the same, mark it as an afterthought. If the tone was rude, the editor knows it already.</p><Check id="disagree" seed={2} /></>) },
    {
      title: 'Before the Review: Preprints', depth: 'advanced',
      body: () => (
        <>
          <p>A preprint is on the web within days, and nobody has reviewed it. It gives you a date, and comments. It can also carry a mistake into the newspapers. Of 1,399 clinical preprints 77% had become articles two years later. Of those that were compared 96% had kept their conclusion (Janda and colleagues, 2022).</p>
          <Check id="preprint" seed={1} />
        </>
      ),
    },
    {
      title: 'Putting Things Right', depth: 'advanced',
      body: () => (
        <>
          <p>A paper is not finished when it has appeared. If you find a mistake, write to the editor: a correction if the result stands, a retraction if it falls. Of 2,047 retracted papers 67% had been withdrawn for misconduct, and 21% for an honest error (Fang and colleagues, 2012). The second kind deserves respect.</p>
          <Check id="cites-retracted" seed={1} />
          <Callout mark="In the tool"><p>The <ToolLink id="publishing">publishing tool</ToolLink> sets journals side by side with your word count, writes the cover letter, and takes the decision letter apart, so that every point gets its answer. Before that, the <LessonLink id="proof">last check</LessonLink>.</p></Callout>
        </>
      ),
    },
  ],
});
