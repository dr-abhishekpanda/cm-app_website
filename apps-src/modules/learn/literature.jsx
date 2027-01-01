/* Lesson: searching the literature. Searches, counts and studies are invented. */
import { useState } from 'preact/hooks';
import { buildSearch } from '../../engine/literature.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink } from './page.jsx';
import { LITERATURE } from '../practice/literature.js';

const A = 640, B = 520, AB = 130;
const SAY = { AND: [AB, 'Both words have to be there.'], OR: [A + B - AB, 'One of the two is enough. Those with both count once.'], NOT: [A - AB, 'Everything that mentions pregnancy is gone, also papers on women before, during and after it.'] };
function Circles() {
  const [op, setOp] = useState('AND');
  const [n, say] = SAY[op], on = 'var(--primary)';
  return (
    <Explore title="Two Words, Three Operators">
      <Seg label="Anaemia … pregnancy" wide value={op} onChange={setOp} options={['AND', 'OR', 'NOT'].map((value) => ({ value, label: value }))} />
      <Figure>
        <svg class="plot" viewBox="0 0 320 160" role="img" aria-label={`Two circles that overlap. Anaemia ${op} pregnancy: ${count(n)} papers`} style="max-width:440px;margin:0 auto">
          <defs><clipPath id="lit-b"><circle cx="200" cy="74" r="62" /></clipPath><mask id="lit-nb"><rect width="320" height="160" fill="#fff" /><circle cx="200" cy="74" r="62" fill="#000" /></mask></defs>
          {op === 'OR' ? <g fill={on} opacity=".22"><circle cx="120" cy="74" r="62" mask="url(#lit-nb)" /><circle cx="200" cy="74" r="62" /></g> : op === 'AND' ? <circle cx="120" cy="74" r="62" clip-path="url(#lit-b)" fill={on} opacity=".22" /> : <circle cx="120" cy="74" r="62" mask="url(#lit-nb)" fill={on} opacity=".22" />}
          <circle cx="120" cy="74" r="62" fill="none" stroke={on} stroke-width="1.8" /><circle cx="200" cy="74" r="62" fill="none" stroke="var(--accent)" stroke-width="1.8" />
          <text class="lab" x="96" y="78" text-anchor="middle">{A - AB}</text><text class="lab" x="160" y="78" text-anchor="middle">{AB}</text><text class="lab" x="226" y="78" text-anchor="middle">{B - AB}</text>
          <text class="lab" x="100" y="154" text-anchor="middle">anaemia</text><text class="lab" x="222" y="154" text-anchor="middle">pregnancy</text>
        </svg>
      </Figure>
      <p><strong>{count(n)} papers.</strong> {say}</p>
    </Explore>
  );
}

const STAGES = [
  ['As it comes to mind', [['health worker', ''], ['hand washing', '']]],
  ['With other words for the same', [['health worker\nhealthcare worker\nnurse\ndoctor', ''], ['hand washing\nhandwashing\nhand hygiene\nhand disinfection', '']]],
  ['With any ending', [['health worker*\nhealthcare worker*\nnurse*\ndoctor*\nphysician*', ''], ['hand wash*\nhandwash*\nhand hygiene\nhand disinfect*', '']]],
  ['With headings', [['health worker*\nhealthcare worker*\nnurse*\ndoctor*\nphysician*', 'Health Personnel'], ['hand wash*\nhandwash*\nhand hygiene\nhand disinfect*', 'Hand Hygiene']]],
];
const GAINS = ['Two phrases. Most papers call it something else.', 'Everything that is joined by OR stands for one concept. AND joins the concepts.', 'The star stands for any ending, such as nurses and nursing.', 'The heading Health Personnel brings its narrower headings along, such as nurses and physicians.'];
function Build() {
  const [k, setK] = useState(0);
  const text = buildSearch(STAGES[k][1].map(([terms, mesh]) => ({ label: '', terms, mesh, field: 'tiab', meshMode: 'explode', on: true }))).query;
  return (
    <Explore title="Do Health Workers Wash Their Hands?">
      <RangeField label="The search" value={k} min={0} max={3} onInput={setK} show={(v) => STAGES[v][0].toLowerCase()} />
      <pre class="code query">{text}</pre>
      <p>{GAINS[k]}</p>
    </Explore>
  );
}

const WIDTH = [['Words in the title only', 18, 60], ['Words in title and abstract', 34, 310], ['With synonyms and both spellings', 47, 980], ['With headings as well', 53, 2400], ['Hardly any second concept', 55, 9800]], ALL = 56;
function Wider() {
  const [k, setK] = useState(2);
  const [name, rel, n] = WIDTH[k], hours = (n * 30 * 2) / 3600;
  return (
    <Explore title="Cast the Net Wider">
      <p>{ALL} studies answer the question. Nobody knows this yet.</p>
      <RangeField label="The search" value={k} min={0} max={4} onInput={setK} show={(v) => WIDTH[v][0].toLowerCase()} />
      <LessonTable numeric={[1]} columns={['', name]} rows={[['Records found', count(n)], ['Relevant ones among them', `${rel} of ${ALL}`], ['Sensitivity: what share is caught', `${fixed((100 * rel) / ALL, 0)}%`], ['Precision: what share is relevant', `${fixed((100 * rel) / n, 1)}%`], ['To read for each relevant one', fixed(n / rel, 0)], ['Hours for two readers, 30 seconds each', fixed(hours, hours < 10 ? 1 : 0)]]} />
      <p>{k < 2 ? 'Good enough for a first look. A systematic review would miss a third of its studies or more.' : k < 4 ? 'This is where systematic reviews live: much to read, and little lost.' : `Two more studies than before, for ${count(Math.round(((n - WIDTH[3][2]) * 60) / 3600))} more hours.`}</p>
    </Explore>
  );
}

function StillOut() {
  const [a, setA] = useState(40);
  const [b, setB] = useState(30);
  const [s, setS] = useState(24);
  const both = Math.min(s, a, b), N = (a * b) / both, found = a + b - both;
  return (
    <Explore title="How Many Are Still Out There?">
      <RangeField label="Found by the first search" value={a} min={10} max={80} onInput={setA} />
      <RangeField label="Found by the second, made independently" value={b} min={10} max={80} onInput={setB} />
      <RangeField label="Found by both" value={both} min={5} max={Math.min(a, b)} onInput={setS} />
      <p>Together they found {found}. The second search met {both} of the first one's {a}, so it seems to catch {fixed((100 * both) / a, 0)}% of what there is. Its {b} are then {fixed((100 * both) / a, 0)}% of about <strong>{fixed(N, 0)}</strong>, and {Math.max(0, Math.round(N) - found)} are still missing.</p>
    </Explore>
  );
}

function Eyes() {
  const [s, setS] = useState(87);
  const n = 60, one = (n * (100 - s)) / 100, two = n * (1 - s / 100) ** 2;
  return (
    <Explore title="One Pair of Eyes, or Two?">
      <RangeField label="Relevant abstracts that a reader recognises" value={s} min={60} max={99} onInput={setS} show={(v) => `${v}%`} />
      <p>Of {n} relevant studies one reader misses {fixed(one, 1)}. Two who read independently, and keep what either of them wants, miss {fixed(two, 1)}.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'literature', stage: 'plan', bank: LITERATURE, title: 'Finding What Is Known',
  lede: 'Your question has probably been asked before. Find out by whom, and with what result.',
  refs: ['grewal2016', 'bramer2018', 'bramer2017', 'cochraneHandbook', 'pubmedHelp', 'cochraneRct', 'hopewell2007', 'spoor1996', 'gartlehner2020', 'waffenschmidt2019', 'press2015', 'prismaS', 'prisma2020', 'waltersWilder2023', 'bhattacharyya2023'],
  sections: [
    {
      title: 'Three Ways to Search',
      body: () => (
        <LessonTable columns={['Search', 'It answers', 'Time', 'Where to start']} rows={[
          ['A first look', 'What is this about? What words do they use?', 'An hour', 'A textbook, then one recent review'],
          ['A focused search', 'What is known about my question?', 'A few days', 'PubMed, the Cochrane Library, and the references of the best papers'],
          ['A systematic search', 'What has every study found?', 'Months', 'A protocol, several databases, and a second pair of eyes'],
        ]} />
      ),
    },
    { title: 'AND, OR, NOT', body: () => (<><Circles /><Check id="or-count" seed={3} /></>) },
    { title: 'Words and Headings', body: () => (<><p>Authors use their own words. Librarians give each paper fixed headings, the <strong>MeSH</strong> terms. A good search uses both, because each finds what the other misses.</p><Build /></>) },
    {
      title: 'Where to Look',
      body: () => (
        <LessonTable columns={['Source', 'What it holds', 'Access']} rows={[
          ['PubMed', 'Biomedical journals of the world', 'Free'],
          ['Cochrane Library', 'Systematic reviews, and a register of trials', 'Ask whether your country or college has access'],
          ['Google Scholar', 'Nearly everything, in an order that nobody can explain', 'Free'],
          ['Embase, Scopus, Web of Science', 'Journals beyond PubMed, more of them from Europe and Asia', 'By subscription'],
          ['CTRI and the WHO registry portal', 'Trials that are planned, running or finished', 'Free'],
          ['Shodhganga', 'Theses of Indian universities', 'Free'],
          ['Ministries, NFHS, WHO', 'Reports and figures', 'Free'],
        ]} />
      ),
    },
    {
      title: 'Check Every Reference Yourself',
      body: () => (
        <>
          <p>Chatbots write references that look real. In a test of 2023 more than half of those by one model did not exist, and nearly one in five by its successor (Walters and Wilder, 2023). Newer ones do better, and nobody can promise you that the next one is right. Open every paper. Read at least the abstract, the methods and the table that you cite.</p>
          <Check id="machine-refs" seed={1} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Typing the whole question into the box, as one sentence.</li>
          <li>Joining synonyms with AND.</li>
          <li>Searching only for "haemoglobin", and losing every American paper.</li>
          <li>Stopping at the first page of Google Scholar.</li>
          <li>Citing a paper from the list of references of another one, unread.</li>
        </ul>
      ),
    },
    { title: 'Catch More, Read More', depth: 'intermediate', body: () => (<><Wider /><p>Leave the outcome out of the search. Many abstracts do not mention what else was measured.</p></>) },
    {
      title: 'Beyond the Databases', depth: 'intermediate',
      body: () => (
        <>
          <ul>
            <li><strong>Backward</strong>: read the references of the best papers.</li>
            <li><strong>Forward</strong>: see who has cited them since.</li>
            <li><strong>Grey Literature</strong>: theses, reports, registries, conference abstracts.</li>
          </ul>
          <p>The last one is not a luxury. Published trials showed effects that were 9% greater, on average, than those of unpublished ones (Hopewell and colleagues, 2007). The <ToolLink id="meta-analysis">meta-analysis tool</ToolLink> looks for signs of such gaps.</p>
          <Check id="grey" seed={1} />
        </>
      ),
    },
    {
      title: 'Sort and Count', depth: 'intermediate',
      body: () => (
        <>
          <p>Put everything into a reference manager, remove the duplicates, and write down the numbers on the way. They go into the flow diagram of PRISMA.</p>
          <Steps lines={['Records found: 1,240 + 1,610 + 380 = 3,230', 'Duplicates removed: 870. Left to screen: 2,360', 'Put aside by title and abstract: 2,245. Left to read in full: 115', 'Put aside with a reason: 84. Studies included: 31']} />
          <Check id="duplicates" seed={4} />
        </>
      ),
    },
    { title: 'How Many Did We Miss?', depth: 'advanced', body: () => (<><p>Biologists count fish in a pond by catching them twice. Spoor and colleagues (1996) did the same with papers.</p><StillOut /><p>It works only if the two searches are independent. Papers that are hard to find for both make the estimate too low.</p></>) },
    { title: 'Two Pairs of Eyes', depth: 'advanced', body: () => (<><Eyes /><p>In a trial with 280 people who screened 2,000 abstracts, one reader alone missed 13% of the relevant studies, and two missed 3% (Gartlehner and colleagues, 2020). Practice helps as well: in an earlier review the median was 3% for experienced readers, and 13% for the others (Waffenschmidt and colleagues, 2019).</p></>) },
    {
      title: 'So That Others Can Repeat It', depth: 'advanced',
      body: () => (
        <>
          <p>Let somebody check the search before you run it: PRESS lists what to look for. Then report it as PRISMA-S asks, with every line, for every database, and with the date.</p>
          <Check id="report" seed={2} />
          <Callout mark="In the tool"><p>The <ToolLink id="literature">literature tool</ToolLink> builds the search from your concepts, adds British and American spellings, checks it, opens it in PubMed, and turns an export into a clean list of references without duplicates.</p></Callout>
        </>
      ),
    },
  ],
});
