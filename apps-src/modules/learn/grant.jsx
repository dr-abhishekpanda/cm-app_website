/* Lesson: timeline and budget. Projects and prices are invented. */
import { useState } from 'preact/hooks';
import { draftTasks, fieldPlan, readTasks } from '../../engine/project.js';
import { rupees } from '../../engine/economics.js';
import { normal } from '../../engine/dist.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { LinePlot } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { GRANT } from '../practice/grant.js';

const R = (x) => rupees(x, true), mon = (x) => `${fixed(x, 1)} ${Math.abs(x - 1) < 0.05 ? 'month' : 'months'}`;

function Field() {
  const [n, setN] = useState(800);
  const [nr, setNr] = useState(15);
  const [teams, setTeams] = useState(2);
  const [day, setDay] = useState(6);
  const p = fieldPlan({ mode: 'visit', n, nr, places: NaN, teams, workers: 2, perDay: day, days: 20, lost: 20, follow: 0, within: NaN });
  return (
    <Explore title="From House to House">
      <RangeField label="People to be examined" value={n} min={100} max={3000} step={100} onInput={setN} show={count} />
      <RangeField label="Away, or not willing" value={nr} min={0} max={50} step={5} onInput={setNr} show={(v) => `${v}%`} />
      <RangeField label="Teams of two" value={teams} min={1} max={8} onInput={setTeams} />
      <RangeField label="People that one worker manages in a day" value={day} min={2} max={15} onInput={setDay} />
      <p>{count(p.approach)} people have to be visited. That makes {count(p.teamDays)} days of work for one team, with a fifth added for rain, festivals and second visits. With {teams} {teams === 1 ? 'team' : 'teams'} and 20 working days a month it takes <strong>{mon(p.months)}</strong>.</p>
    </Explore>
  );
}

/** Bars on a scale of months. Rows: { name, from, n, hot }, the first month is 1. The words say what the bars show. */
const Bars = ({ rows, length }) => (
  <ul class="bars">
    {rows.map((r) => (
      <li class={r.hot ? 'hot' : undefined}><span class="bn">{r.name}</span><span class="bm">{r.n === 1 ? `Month ${r.from}` : `Months ${r.from} to ${r.from + r.n - 1}`}</span><span class="bt" aria-hidden="true"><i style={`left:${(100 * (r.from - 1)) / length}%;width:${(100 * r.n) / length}%`} /></span></li>
    ))}
  </ul>
);

const TYPES = { visit: 'Survey', trial: 'Trial', records: 'Records' };
function Gantt() {
  const [type, setType] = useState('visit');
  const [collect, setCollect] = useState(4);
  const { tasks, length } = readTasks(draftTasks(type, { collect, follow: type === 'trial' ? 3 : 0 }));
  return (
    <Explore title="A First Draft">
      <Seg label="Study" wide value={type} onChange={setType} options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} />
      <RangeField label="Months of data collection" value={collect} min={1} max={12} onInput={setCollect} />
      <Figure caption={type === 'trial' ? 'Orange: with participants. Each is followed for three months.' : 'Orange: with participants or their data.'}>
        <Bars length={length} rows={tasks.map((t) => ({ name: t.name, from: t.from, n: t.n, hot: ['pilot', 'collect', 'follow'].includes(t.kind) }))} />
      </Figure>
      <p>{collect === 1 ? 'One month' : `${collect} months`} of data collection {collect === 1 ? 'makes' : 'make'} a project of <strong>{length} months</strong>. The rest is approval, preparation, cleaning, analysis and writing.</p>
    </Explore>
  );
}

const long = (x) => (x > 24 ? `${fixed(x / 12, 1)} years` : mon(x));
function Vanishing() {
  const [said, setSaid] = useState(40);
  const [real, setReal] = useState(30);
  const N = 200, rate = (said * real) / 100, xs = Array.from({ length: 97 }, (_, i) => i / 4), line = (r) => xs.map((x) => (x * r <= N + 1e-9 ? x * r : null));
  return (
    <Explore title="Where Have All the Patients Gone?">
      <RangeField label="Patients a month, as the doctor says" value={said} min={5} max={80} step={5} onInput={setSaid} />
      <RangeField label="Of these, who fit and agree" value={real} min={5} max={100} step={5} onInput={setReal} show={(v) => `${v}%`} />
      <LinePlot xs={xs} ys={line(said)} name="As promised" others={[{ ys: line(rate), label: 'As it is' }]} yMax={N} yFmt={(v) => count(v)} xLabel="Months" label={`Patients enrolled by month, up to 200: ${said} a month as promised, ${fixed(rate, 0)} a month in truth`} />
      <p>200 patients: promised within {long(N / said)}, and reached after <strong>{long(N / rate)}</strong>.</p>
    </Explore>
  );
}

function Chain() {
  const [a, setA] = useState(4);
  const [b, setB] = useState(3);
  const before = 2, field = 4, longer = Math.max(a, b), total = before + longer + field;
  return (
    <Explore title="What Holds Up What?">
      <RangeField label="Ethics approval" value={a} min={1} max={10} onInput={setA} show={(v) => mon(v).replace('.0', '')} />
      <RangeField label="Questionnaire: write, translate, test" value={b} min={1} max={10} onInput={setB} show={(v) => mon(v).replace('.0', '')} />
      <Figure caption="Orange: the longest chain.">
        <Bars length={total} rows={[{ name: 'Protocol', from: 1, n: before, hot: true }, { name: 'Ethics approval', from: before + 1, n: a, hot: a >= b }, { name: 'Questionnaire', from: before + 1, n: b, hot: b >= a }, { name: 'Field work', from: before + longer + 1, n: field, hot: true }]} />
      </Figure>
      <p><strong>{total} months</strong> in all. {a === b ? 'Both chains are equally long. A delay of either one delays everything.' : `${a > b ? 'The questionnaire' : 'The approval'} may be ${Math.abs(a - b)} ${Math.abs(a - b) === 1 ? 'month' : 'months'} late without any harm. A day lost on ${a > b ? 'the approval' : 'the questionnaire'} is lost for the project.`}</p>
    </Explore>
  );
}

function Behind() {
  const [s, setS] = useState(70);
  const xs = Array.from({ length: 37 }, (_, i) => 10 + 2.5 * i), pw = (x) => normal.cdf(2.8 * Math.sqrt(x / 100) - 1.96);
  return (
    <Explore title="What Is Left of the Power?">
      <RangeField label="Enrolled, of the planned number" value={s} min={10} max={100} step={5} onInput={setS} show={(v) => `${v}%`} />
      <LinePlot xs={xs} ys={xs.map(pw)} target={0.8} mark={{ x: s, y: pw(s), label: `${fixed(100 * pw(s), 0)}%` }} xLabel="Enrolled (% of plan)" label={`Power by the share of patients enrolled: ${fixed(100 * pw(s), 0)}% with ${s}% of them`} />
      <p>Planned with 80%, the trial now has a power of <strong>{fixed(100 * pw(s), 0)}%</strong>. {s < 70 ? 'It may still be worth finishing, as a later meta-analysis will take it up. But it will probably not answer the question alone.' : ''}</p>
    </Explore>
  );
}

function Teams() {
  const [fix, setFix] = useState(80000);
  const team = 90000, train = 60000, work = 12, xs = [1, 2, 3, 4, 5, 6, 7, 8], cost = (k) => (work / k) * fix + work * team + k * train, best = xs.reduce((a, k) => (cost(k) < cost(a) ? k : a), 1);
  return (
    <Explore title="One Team for a Year, or Four for a Season?">
      <p>The field work is enough for one team for 12 months. A team costs {R(team)} a month, and {R(train)} once for its training.</p>
      <RangeField label="Office, car and coordinator, a month" value={fix} min={10000} max={200000} step={10000} onInput={setFix} show={R} />
      <LessonTable numeric={[1, 2]} columns={['Teams', 'Months', 'Cost']} rows={[1, 2, 3, 4, 6].map((k) => [k === best ? <strong>{k}</strong> : String(k), fixed(work / k, work % k ? 1 : 0), R(cost(k))])} />
      <p>Cheapest with {best} {best === 1 ? 'team' : 'teams'}. The more the office costs, the more it pays to be quick. But somebody has to supervise them all.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'grant', stage: 'prepare', bank: GRANT, title: 'Timeline and Budget',
  lede: 'Everything takes longer than one thinks. This can be planned.',
  refs: ['patilBudget', 'shettyIEC', 'walters2017', 'sully2013', 'carlisle2015', 'bogin2022', 'parker2026', 'donovan2002', 'eldridge2016', 'icmr2017'],
  sections: [
    { title: 'How Long Will the Field Work Take?', body: () => <Field /> },
    { title: 'Side by Side on One Page', body: () => (<><Gantt /><p>A chart like this is named after Henry Gantt. It shows three things at a glance: what runs side by side, what has to wait, and where there is no air left.</p><Check id="last-month" seed={2} /></>) },
    {
      title: 'What Will It Cost?',
      body: () => (
        <>
          <LessonTable columns={['Head', 'For example', 'How to reckon']} rows={[
            ['Staff', 'Field investigators, technician, data entry', 'Pay × people × months'],
            ['Recurring costs', 'Tests, printing, training, lost wages of participants', 'Price × people × (1 + waste)'],
            ['Travel', 'Jeep, bus, daily allowance', 'Price × days in the field'],
            ['Equipment', 'Haemoglobin meter, tablet', 'Price × teams. Who keeps it afterwards?'],
          ]} />
          <p>The days and the people come from the field work above. So do the time first, and the money after it. The heads are those that Indian funders ask for, under slightly different names (Patil, 2019).</p>
          <Check id="kits" seed={3} />
        </>
      ),
    },
    {
      title: 'A Reason for Every Line',
      body: () => (
        <>
          <p>The person who reads your budget was not there when you made it. "Two investigators, as per norms" says nothing. "800 interviews, 10 a day, 20 days a month: two people for four months" can be checked in one's head.</p>
          <Check id="reason" seed={1} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Two weeks for the ethics committee.</li>
          <li>Data collection until the last month.</li>
          <li>Field work in the monsoon, or during the rice harvest.</li>
          <li>As many tests as there are people, and not one more.</li>
          <li>Believing everybody who says: "No problem, we have plenty of such patients."</li>
        </ul>
      ),
    },
    {
      title: 'The Patients Disappear', depth: 'intermediate',
      body: () => (
        <>
          <p>As soon as a study begins, the patients are gone. They come back when it is over. This is known as <strong>Lasagna's Law</strong> (Bogin, 2022).</p>
          <Vanishing />
          <p>In 151 British trials the median was 0.92 participants for each centre in a month, and 56% of the trials reached their target (Walters and colleagues, 2017). So count for a month before you begin: who came, who fitted, who would have agreed.</p>
          <Check id="what-helps" seed={1} />
        </>
      ),
    },
    {
      title: 'From the Direct Costs to the Total', depth: 'intermediate',
      body: () => (
        <>
          <Steps lines={['Staff ₹ 9,00,000 + recurring ₹ 4,00,000 + travel ₹ 2,00,000 + equipment ₹ 1,00,000 = ₹ 16,00,000', 'Contingency 5%: ₹ 80,000, together ₹ 16,80,000', 'Overheads of the institution 10%: ₹ 1,68,000', 'Total: ₹ 18,48,000']} />
          <p>In a project of several years the pay rises. Say by how much, and why. And read the rules of the funder before you begin: some do not pay for equipment beyond a share, for foreign travel, or for the salary of the investigators.</p>
          <Check id="rise" seed={2} />
        </>
      ),
    },
    {
      title: 'What the Calendar Knows', depth: 'intermediate',
      body: () => (
        <>
          <ul>
            <li><strong>The committee.</strong> It meets on certain days. At a large hospital in Mumbai it took 102 days, as a median, from submission to approval (Shetty and colleagues, 2024).</li>
            <li><strong>The rain.</strong> From June to September some villages cannot be reached, and those who can walk are in the fields.</li>
            <li><strong>Festivals, harvest, examinations, elections.</strong> Write them into the plan before you promise a date.</li>
            <li><strong>The season of the disease.</strong> A survey of malaria in February finds another truth than one in October.</li>
          </ul>
          <Check id="season" seed={2} />
        </>
      ),
    },
    { title: 'The Longest Chain', depth: 'advanced', body: () => (<><Chain /><p>This is the <strong>Critical Path</strong>. Know it by heart, and put your most reliable person on it.</p><Check id="chain" seed={3} /></>) },
    { title: 'When It Falls Behind', depth: 'advanced', body: () => (<><Behind /><p>So look at the numbers every month, and not at the end. Keep a log of everybody who was screened. It tells at which step people are lost: nobody asked them, they did not fit, or they said no. In one trial the recruiters were listened to, and their words changed. The share who agreed to be randomised rose from 40% to 70% (Donovan and colleagues, 2002).</p></>) },
    { title: 'Time Is Money, Exactly', depth: 'advanced', body: () => <Teams /> },
    {
      title: 'A Pilot That Decides', depth: 'advanced',
      body: () => (
        <>
          <p>A pilot tries out the trial, and not the treatment (Eldridge and colleagues, 2016). Write down beforehand what you will do with its result.</p>
          <LessonTable columns={['', 'Go on', 'Change something', 'Stop']} rows={[['Of those asked, who agree', '60% and more', '30% to 59%', 'Under 30%'], ['Who come to the last visit', '85% and more', '70% to 84%', 'Under 70%']]} caption="Limits made up for one trial." />
          <Callout mark="In the tool"><p>The <ToolLink id="grant">timeline and budget tool</ToolLink> works out the field work, drafts the chart with its dates and warns of the monsoon, and adds up the budget, with a Word file for the application and an Excel file for the accounts. How many people you need is a matter for the lesson on <LessonLink id="sample-size">sample size</LessonLink>.</p></Callout>
        </>
      ),
    },
  ],
});
