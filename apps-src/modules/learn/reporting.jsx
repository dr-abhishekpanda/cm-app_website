/* Lesson: reporting a study so that others can use it. The studies in the figures are invented. */
import { useState } from 'preact/hooks';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Tick } from '../../ui/core.jsx';
import { lessonOf, Explore, Figure, LessonTable, Hundred, Check, ToolLink, LessonLink } from './page.jsx';
import { REPORTING_BANK } from '../practice/reporting.js';

const ASKS = [
  ['who', 'Who', 'Who were these workers, and who had trained them?'], ['where', 'Where', 'At home, at the centre, or in the market?'],
  ['what', 'With what', 'What did they say or show?'], ['much', 'How much', 'Once, or every week? For a minute, or an hour?'], ['well', 'How well', 'Did it really happen as planned?'],
];
function Stranger() {
  const [on, setOn] = useState({});
  const open = ASKS.filter(([k]) => !on[k]);
  return (
    <Explore title="Could a Stranger Do It Again?">
      <p class="small">Tick what the paper tells.</p>
      <div class="ticks">{ASKS.map(([k, label]) => <Tick label={label} checked={on[k]} onChange={(v) => setOn({ ...on, [k]: v })} />)}</div>
      <p class="asked">{on.who ? 'ASHAs, trained for two days,' : 'Health workers'} counselled pregnant women{on.where ? ' at home' : ''}{on.what ? ' with a picture book on food and tablets' : ''}{on.much ? ', four times for 20 minutes each' : ''}.{on.well ? ' A supervisor saw every tenth visit; 86% of the visits took place.' : ''}</p>
      {open.length ? <ul>{open.map(([, , q]) => <li>{q}</li>)}</ul> : <p>Now another district can copy the programme, and a reviewer can judge it.</p>}
    </Explore>
  );
}

function Flow() {
  const [refused, setRefused] = useState(45);
  const [lost, setLost] = useState(20);
  const seen = 640, unfit = 115, all = seen - unfit - refused, a = Math.ceil(all / 2), b = all - a, lostB = 12, left = all - lost - lostB;
  return (
    <Explore title="Where Did They Go?">
      <RangeField label="Refused" value={refused} min={0} max={200} step={5} onInput={setRefused} />
      <RangeField label="Lost from the new treatment" value={lost} min={0} max={80} onInput={setLost} />
      <div class="cflow" role="group" aria-label="Flow diagram of a trial">
        <div class="cf one"><strong>Assessed: {count(seen)}</strong><span>Not eligible {unfit}, refused {refused}</span></div>
        <div class="cf one split"><strong>Randomised: {all}</strong></div>
        <div class="cf left"><strong>New: {a}</strong><span>Lost {lost}</span></div><div class="cf right"><strong>Old: {b}</strong><span>Lost {lostB}</span></div>
        <div class="cf"><strong>Analysed: {a - lost}</strong></div><div class="cf"><strong>Analysed: {b - lostB}</strong></div>
      </div>
      <p>Of those assessed {fixed((100 * all) / seen, 0)}% entered the trial, and of these {fixed((100 * left) / all, 0)}% were seen at the end. {lost > 2.5 * lostB ? 'Many more left the new treatment. Why?' : lost < lostB / 2.5 ? 'Many more left the old treatment. Why?' : 'The two groups lost about the same share.'}</p>
    </Explore>
  );
}

function Lost() {
  const [a, setA] = useState(85);
  const [b, setB] = useState(55);
  const [c, setC] = useState(45);
  const p = [a, (a * b) / 100, (a * b * c) / 10000].map(Math.round);
  return (
    <Explore title="100 Studies">
      <p class="small">Move the sliders to what you believe.</p>
      <RangeField label="Are finished" value={a} min={10} max={100} step={5} onInput={setA} show={(v) => `${v}%`} />
      <RangeField label="Of these, are published" value={b} min={10} max={100} step={5} onInput={setB} show={(v) => `${v}%`} />
      <RangeField label="Of these, say enough" value={c} min={10} max={100} step={5} onInput={setC} show={(v) => `${v}%`} />
      <Figure caption="Green: others can use it. Orange: published, but not usable. Grey: never published.">
        <Hundred parts={[[p[2], 'yes'], [p[1] - p[2], 'no']]} label={`${p[2]} of 100 studies can be used, ${p[1] - p[2]} are published but not usable, ${100 - p[1]} were never published`} />
      </Figure>
      <p><strong>{p[2]} of 100</strong> are of use to somebody. The last step costs the least: it is done at your desk.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'reporting', stage: 'report', bank: REPORTING_BANK, title: 'So That Others Can Use It',
  lede: 'A study is of use only if a stranger can understand it, judge it, and do it again.',
  refs: ['strobe', 'strobeEE', 'consort2025', 'prisma2020', 'tidier', 'hoffmann2013', 'compare2019', 'mathieu2009', 'turnerConsort2012', 'dechartres2017', 'cobweb2015', 'daCosta2011', 'glasziouReports2014'],
  sections: [
    { title: 'What a Stranger Needs', body: () => (<><Stranger /><p>In the head of the author all this is clear. That is why it is missing in the paper.</p><Check id="what-is-missing" seed={2} /></>) },
    {
      title: 'One List for Each Design',
      body: () => (
        <>
          <LessonTable columns={['Your study', 'Guideline', 'Often forgotten']} rows={[
            ['Survey, cohort, case-control', 'STROBE', 'How many refused, and who they were'], ['Randomised trial', 'CONSORT 2025', 'How the allocation was hidden'], ['Systematic review', 'PRISMA 2020', 'The full search of each database'],
            ['Accuracy of a test', 'STARD 2015', 'Whether the second test was read blind'], ['Prediction model', 'TRIPOD+AI', 'The whole formula'], ['Interviews, groups', 'COREQ or SRQR', 'Who asked, and how the themes arose'], ['One patient', 'CARE', 'Consent, and the patient\'s own view'],
          ]} />
          <p>Protocols have lists of their own: SPIRIT for trials, PRISMA-P for reviews. The EQUATOR Network collects them all.</p>
          <Check id="which" seed={4} />
        </>
      ),
    },
    {
      title: 'Before, and Not After',
      body: () => (
        <>
          <ol>
            <li>Open the list while you plan. Some items must be written down in the field.</li>
            <li>Open it again when you write.</li>
            <li>Put the page beside each item.</li>
            <li>If something was not done, say so.</li>
          </ol>
          <Check id="not-done" seed={1} />
        </>
      ),
    },
    { title: 'Every Person Is Somewhere', body: () => (<><Flow /><p>Draw this figure for a survey as well: drawn, met, agreed, analysed.</p><Check id="flow-analysed" seed={2} /></>) },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Filling in the checklist on the day of submission.</li>
          <li>"Yes" beside every item, and no page.</li>
          <li>Copying the examples of the guideline into the paper.</li>
          <li>Three numbers for the same sample.</li>
          <li>"Lost to follow-up", without a reason.</li>
        </ul>
      ),
    },
    {
      title: 'Describe What You Gave', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['TIDieR asks', 'For example']} rows={[
            ['Why', 'Women stop the tablets because of nausea'], ['What, and with what', 'A talk with a picture book (in the supplement)'], ['Who', 'ASHAs, after two days of training'], ['How and where', 'Alone with the woman, at her home'],
            ['When and how much', 'In months 4, 5, 6 and 8, for 20 minutes'], ['Changes', 'From June in groups, because of the floods'], ['How well', '86% of the visits took place'],
          ]} />
          <p>Hoffmann and colleagues (2013) read 137 such treatments in six leading journals. 39% were described well enough to be repeated. After letters to the authors it was 59%. The others stayed a secret.</p>
          <Check id="intervention" seed={2} />
        </>
      ),
    },
    {
      title: 'Registered, and Reported', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable caption="One trial, read twice" columns={['Outcome', 'Registry', 'Paper']} rows={[
            ['Deaths within 28 days', 'Primary', 'One line, without numbers'], ['Days in hospital', 'Secondary', 'Primary'], ['Side effects', 'Secondary', 'Not there'], ['Well-being', 'Not there', 'In the abstract'],
          ]} />
          <p>Goldacre and colleagues (2019) compared all trials of six weeks in five leading journals. In 58 of 67 something did not fit. Each paper had on average five outcomes that nobody had announced, without a word about it. Outcomes may change. Then say when, and why.</p>
          <Check id="undeclared" seed={2} />
        </>
      ),
    },
    { title: 'The Way of the Papers', depth: 'intermediate', body: () => (<><p>In a review the papers are the patients. PRISMA asks for the same figure: found, duplicates, left out by the abstract, not obtained, left out after reading (with reasons), included.</p><Check id="prisma-flow" seed={2} /></>) },
    {
      title: 'The Part That Everybody Reads', depth: 'intermediate',
      body: () => (
        <>
          <p>An abstract is a small paper, and for many readers the only one. It needs the design, the people, the number in each group, the main result with its interval, harms, the number in the registry, and who paid.</p>
          <Check id="abstract-line" seed={2} />
        </>
      ),
    },
    {
      title: 'A List Is No Scale', depth: 'advanced',
      body: () => (
        <>
          <p>A paper can tell honestly that its sample was badly chosen. It then gets every point, and is still biased. Of 19 reviews that used STROBE ten took it as a mark for quality (da Costa and colleagues, 2011). How to judge a study is in the lesson on <LessonLink id="appraisal">critical appraisal</LessonLink>.</p>
          <Check id="not-a-scale" seed={1} />
        </>
      ),
    },
    {
      title: 'Do Checklists Help?', depth: 'advanced',
      body: () => (
        <>
          <LessonTable columns={['Compared', 'Found']} rows={[
            ['Trials in journals that ask for CONSORT, and in others', 'Hidden allocation described in 45%, and in 22% (Turner, 2012)'],
            ['20,920 trials: those of 1986 to 1990, and those of 2011 to 2014', 'Making of the random list unclear in 69%, and in 31% (Dechartres, 2017)'],
            ['Students of public health, with reminders and without', 'Completeness 7.1 of 10, and 5.0 (Barnes, 2015)'],
          ]} />
          <p>The first two are comparisons without randomisation. The third is a trial, though a small one.</p>
          <Check id="why-no-proof" seed={1} />
        </>
      ),
    },
    { title: 'What Gets Lost', depth: 'advanced', body: () => (<><Lost /><Check id="chain" seed={2} /></>) },
    {
      title: 'What Is New in CONSORT 2025', depth: 'advanced',
      body: () => (
        <>
          <p>The new list has 30 items. Seven were added, three revised and one removed (Hopewell and colleagues, 2025). It now begins with <strong>Open Science</strong>: registration, protocol and analysis plan, data and code, money and interests. It asks how patients took part in the planning. And it wants the treatment described so that others can repeat it.</p>
          <Check id="consort-new" seed={1} />
          <Callout mark="In the tool"><p>The <ToolLink id="reporting">reporting tool</ToolLink> finds the list for your design, reads a draft for what it leaves out, and draws the PRISMA figure. What should be in each part of a paper is in the lesson on <LessonLink id="writing">writing</LessonLink>.</p></Callout>
        </>
      ),
    },
  ],
});
