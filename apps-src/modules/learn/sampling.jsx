/* Lesson: sampling and randomisation. */
import { useMemo, useState } from 'preact/hooks';
import { simpleRandom, systematic, allocateStrata, ppsSystematic, allocationList, rngFrom } from '../../engine/sampling.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { SAMPLING_BANK } from '../practice/sampling.js';

const pct = (x, dp = 0) => `${fixed(100 * x, dp)}%`;

/* 120 houses: ten hamlets of twelve, the first four houses of each up on the hill. Invented; 36 houses have a case. */
const ILL = [3, 0, 7, 1, 9, 2, 4, 1, 6, 3], ROWS = 12, HILL = 4, N = 120, n = 24;
const isIll = (i) => i % ROWS < ILL[Math.floor(i / ROWS)], onHill = (i) => i % ROWS < HILL;
const HOUSES = Array.from({ length: N }, (_, i) => i), UP = HOUSES.filter(onHill), DOWN = HOUSES.filter((i) => !onHill(i));
const SHARE = allocateStrata([{ label: 'hill', size: UP.length }, { label: 'plain', size: DOWN.length }], n).map((x) => x.n);
function drawHouses(how, seed) {
  const rng = rngFrom(seed);
  if (how === 'simple') return simpleRandom(N, n, rng).map((i) => i - 1);
  if (how === 'systematic') return systematic(N, n, rng).units.map((i) => i - 1);
  if (how === 'strata') return [...simpleRandom(UP.length, SHARE[0], rng).map((i) => UP[i - 1]), ...simpleRandom(DOWN.length, SHARE[1], rng).map((i) => DOWN[i - 1])];
  return simpleRandom(ILL.length, n / ROWS, rng).flatMap((c) => Array.from({ length: ROWS }, (_, r) => (c - 1) * ROWS + r));
}
const HOW = {
  simple: ['Simple', 'Each of the 120 houses has the same chance, and so has every set of 24.'],
  systematic: ['Systematic', 'Every fifth house, from a start drawn by lot. It needs no numbers on the doors.'],
  strata: ['Stratified', `The hill and the plain are drawn apart: ${SHARE[0]} of 40 houses above, ${SHARE[1]} of 80 below. Most cases live on the hill, so it helps to have exactly the right share of it.`],
  cluster: ['Cluster', 'Two hamlets are drawn, and every house in them is visited. Little walking, but the houses of one hamlet are alike.'],
};
function FourWays() {
  const [how, setHow] = useState('simple');
  const [seed, setSeed] = useState(3);
  const got = new Set(drawHouses(how, seed)), ill = [...got].filter(isIll).length;
  const many = useMemo(() => Array.from({ length: 400 }, (_, s) => drawHouses(how, 1000 + s).filter(isIll).length).sort((a, b) => a - b), [how]);
  const bars = Array.from({ length: n + 1 }, (_, k) => many.filter((x) => x === k).length), top = Math.max(...bars);
  return (
    <Explore title="Draw 24 Houses of 120">
      <Seg label="How" wide value={how} onChange={setHow} options={Object.entries(HOW).map(([value, [label]]) => ({ value, label }))} />
      <p>{HOW[how][1]}</p>
      <Figure caption="Ten hamlets, side by side; the four upper houses of each stand on the hill. Filled: in the sample. Orange: a house with a case (36 of 120, or 30%).">
        <svg class="plot" viewBox="0 0 340 196" role="img" aria-label={`${ill} of the 24 houses drawn have a case`} style="max-width:500px;margin:0 auto">
          <line x1="14" x2="326" y1="66" y2="66" stroke="var(--ink-faint)" stroke-dasharray="3 4" />
          {HOUSES.map((i) => { const on = got.has(i), sick = isIll(i); return <circle cx={35 + 30 * Math.floor(i / ROWS)} cy={12 + 15.4 * (i % ROWS)} r="5" fill={on ? (sick ? 'var(--accent)' : 'var(--primary)') : 'none'} stroke={sick ? 'var(--accent)' : 'var(--ink-faint)'} stroke-width={sick ? 1.8 : 1.1} />; })}
        </svg>
      </Figure>
      <p>This sample: {ill} of 24, or <strong>{pct(ill / n)}</strong>. The truth is 30%.</p>
      <p><button type="button" class="btn ghost small" onClick={() => setSeed(seed + 1)}>Draw again</button></p>
      <Figure caption={`The share of houses with a case in 400 such samples. 95 of 100 lie between ${pct(many[10] / n)} and ${pct(many[389] / n)}.`}>
        <svg class="plot" viewBox="0 0 340 92" role="img" aria-label={`400 samples: 95 of 100 give between ${pct(many[10] / n)} and ${pct(many[389] / n)}`} style="max-width:500px;margin:0 auto">
          {bars.map((b, k) => <rect x={20 + k * 12.2} y={66 - (58 * b) / top} width="10.6" height={(58 * b) / top} fill="var(--primary)" />)}
          <line class="axis" x1="18" x2="326" y1="66" y2="66" /><line class="mark" x1={25.3 + 7.2 * 12.2} x2={25.3 + 7.2 * 12.2} y1="4" y2="66" />
          {[0, 6, 12, 18, 24].map((k) => <text class="tick" x={25.3 + k * 12.2} y="82" text-anchor="middle">{pct(k / n)}</text>)}
        </svg>
      </Figure>
    </Explore>
  );
}

const TOWNS = [['Amba', 900], ['Bela', 2400], ['Chhata', 600], ['Dhoba', 1500], ['Enda', 3100], ['Falsa', 700], ['Gopa', 1800], ['Hatta', 1000]].map(([label, size]) => ({ label, size }));
function BySize() {
  const [start, setStart] = useState(1700);
  const r = ppsSystematic(TOWNS, 4, null, { start });
  return (
    <Explore title="Four Villages of Eight, by Size">
      <p>{count(r.total)} people live in eight villages. Four villages are drawn: {count(r.total)} ÷ 4 = an interval of {count(r.si)}.</p>
      <RangeField label="Random start" value={start} min={1} max={r.si} onInput={setStart} show={(v) => count(v)} />
      <LessonTable numeric={[1, 2, 3]} columns={['Village', 'People', 'Cumulated', 'Hit by']} rows={r.rows.map((x) => [x.hits ? <strong>{x.label}</strong> : <span>{x.label}</span>, count(x.size), count(x.cum), x.points.map((p) => count(p)).join(' and ') || '–'])} />
      <p>Enda, with 3,100 people, is larger than the interval. No start can miss it, and some hit it twice. A village that is hit twice gets two groups of people.</p>
    </Explore>
  );
}

function Refusers() {
  const [r, setR] = useState(75);
  const [p, setP] = useState(12);
  const [q, setQ] = useState(20);
  const t = (r * p + (100 - r) * q) / 100;
  return (
    <Explore title="What the Missing Would Have Said">
      <RangeField label="Took part" value={r} min={30} max={100} onInput={setR} show={(v) => `${v}%`} />
      <RangeField label="Smokers among those who took part" value={p} min={0} max={50} onInput={setP} show={(v) => `${v}%`} />
      <RangeField label="Smokers among the others" value={q} min={0} max={50} onInput={setQ} show={(v) => `${v}%`} />
      <p>In truth {fixed(t, 1)}% smoke, and the survey says {p}%. It is <strong>{fixed(Math.abs(t - p), 1)} points {t > p ? 'too low' : t < p ? 'too high' : 'off'}</strong>, with a hundred people or with a hundred thousand. A high response rate limits the damage; so does a small difference between the two groups.</p>
    </Explore>
  );
}

const ARMS = [{ name: 'A', ratio: 1 }, { name: 'B', ratio: 1 }];
function GuessNext() {
  const [how, setHow] = useState('4');
  const [seed, setSeed] = useState(7);
  const rows = how === '0' ? allocationList(24, ARMS, rngFrom(seed), { method: 'simple' }) : allocationList(24, ARMS, rngFrom(seed), { blockSizes: [Number(how)] });
  const sure = rows.map((x, i) => { if (!x.blockSize) return false; const before = rows.slice(0, i).filter((y) => y.block === x.block && y.arm === x.arm).length, other = rows.slice(0, i).filter((y) => y.block === x.block && y.arm !== x.arm).length; return other === x.blockSize / 2 && before < x.blockSize / 2; });
  const a = rows.filter((x) => x.arm === 'A').length, step = Number(how) || 1;
  return (
    <Explore title="Could the Doctor Guess the Next One?">
      <Seg label="Blocks" wide value={how} onChange={setHow} options={[{ value: '0', label: 'None' }, { value: '2', label: 'Of 2' }, { value: '4', label: 'Of 4' }, { value: '6', label: 'Of 6' }]} />
      <div class="allot" role="img" aria-label={`The list: ${rows.map((x) => x.arm).join(' ')}`}>{Array.from({ length: 24 / step }, (_, b) => <span>{rows.slice(b * step, (b + 1) * step).map((x, i) => <b class={sure[b * step + i] ? 'sure' : undefined}>{x.arm}</b>)}</span>)}</div>
      <p>{how === '0' ? `Nobody can foresee a simple random list. But here ${a} patients get A and ${24 - a} get B.` : `Each block holds as many A as B. Someone who knows the block size, and who saw what the others got, could foresee ${sure.filter(Boolean).length} of the 24 (marked).`}</p>
      <p><button type="button" class="btn ghost small" onClick={() => setSeed(seed + 1)}>Another list</button></p>
    </Explore>
  );
}

function BigAndWrong() {
  const [e, setE] = useState(30);
  const [b, setB] = useState(4);
  const size = Math.round(10 ** (2 + e / 20) / 10) * 10, p = 0.3, se = 100 * Math.sqrt((p * (1 - p)) / size), all = Math.hypot(se, b), worth = (1e4 * p * (1 - p)) / all ** 2;
  return (
    <Explore title="A Large Sample That Leans">
      <RangeField label="People in the sample" value={e} min={0} max={60} onInput={setE} show={() => count(size)} />
      <RangeField label="Bias (points too low)" value={b} min={0} max={10} step={0.5} onInput={setB} show={(v) => fixed(v, 1)} />
      <p>Random error: {fixed(se, 2)} points. With the bias: {fixed(all, 2)} points. The sample of {count(size)} tells as much as an honest random sample of <strong>{count(Math.round(worth))}</strong>.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'sampling', stage: 'design', bank: SAMPLING_BANK, title: 'Sampling and Randomisation',
  lede: 'Two lotteries that are often taken for one. The first decides who is asked, the second who is treated.',
  refs: ['bennett1991', 'tyrer2016', 'galea2007', 'altmanBland1999', 'schulzGeneration2002', 'schulzConcealment2002', 'schulz1995', 'doig2005', 'altmanBland2005min', 'magnani2005'],
  sections: [
    {
      title: 'Whom Does the Sample Speak For?',
      body: () => (
        <>
          <p>Follow the people of a study from the top to the bottom. At each step somebody is lost.</p>
          <LessonTable columns={['Step', 'Example', 'Who is lost here']} rows={[
            ['Target population', 'All adults of a block', '–'],
            ['Sampling frame', 'Those on the voters\' list', 'New arrivals, people without papers'],
            ['Sample', '600 names drawn by lot', 'Nobody in particular: chance decides'],
            ['Participants', '510 who agreed', 'The busy, the shy, the sick, the absent'],
          ]} />
          <p>Chance works only in the third line. The other two need thought, and a sentence in the limitations.</p>
          <Check id="frame" seed={2} />
        </>
      ),
    },
    { title: 'Four Ways to Draw Lots', body: () => <FourWays /> },
    {
      title: 'Which One?',
      body: () => (
        <LessonTable columns={['Method', 'Take it when', 'Beware of']} rows={[
          ['Simple random', 'There is a complete list', 'Long walks between houses'],
          ['Systematic', 'People come in a queue or stand in a row', 'A rhythm in the list: every 7th day is a Monday'],
          ['Stratified', 'A small group needs its own estimate', 'Forgetting the weights afterwards'],
          ['Cluster', 'There is no list, and distances are long', 'Too few clusters. People of one village are alike'],
        ]} />
      ),
    },
    {
      title: 'Two Different Lotteries',
      body: () => (
        <>
          <LessonTable columns={['', 'Random sampling', 'Random allocation']} rows={[
            ['Decides', 'Who is asked', 'Who gets which treatment'],
            ['Found in', 'Surveys', 'Trials'],
            ['Gives you', 'A result that holds for the population', 'Groups that are alike'],
          ]} />
          <p>Most trials take volunteers. Their result may not hold for everybody, and the comparison is fair all the same. Most surveys have no allocation at all.</p>
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>"Randomly selected", for whoever was there.</li>
          <li>Going to the next house when one refuses.</li>
          <li>Patients of a hospital, as if they were the people of a district.</li>
          <li>A cluster survey analysed like a simple random sample: its intervals are too narrow.</li>
          <li>Alternate patients, or odd and even dates, called randomisation.</li>
        </ul>
      ),
    },
    { title: 'Clusters, Drawn by Size', depth: 'intermediate', body: () => (<><p>If every village had the same chance, people in large villages would be missed too often. Write the populations one below the other, add them up, and walk down the sum in equal steps (Bennett and colleagues, 1991).</p><BySize /><p>Then take the same number of people in each village drawn. A large village is hit more often, and a person in it is picked less often. The two cancel out, and everybody has the same chance.</p></>) },
    { title: 'Those Who Say No', depth: 'intermediate', body: () => (<><Refusers /><p>Go back two or three times, at other hours. Ask those who refuse one or two short questions. Compare age and sex with the census. And report how many were drawn, found, asked and examined. Fewer people take part than thirty years ago (Galea and Tracy, 2007).</p></>) },
    {
      title: 'A List Nobody Can Guess', depth: 'intermediate',
      body: () => (
        <>
          <p>A good allocation list keeps the groups about equal, and cannot be foreseen. The two wishes pull against each other.</p>
          <GuessNext />
          <p>Mix block sizes at random, and do not tell the sites. Above all hide the list itself: a telephone or web service, or opaque, sealed, numbered envelopes. Where this <strong>Allocation Concealment</strong> was poor, trials in childbirth exaggerated odds ratios by 41% (Schulz and colleagues, 1995).</p>
          <Check id="fourth" seed={3} />
        </>
      ),
    },
    {
      title: 'Weights', depth: 'advanced',
      body: () => (
        <>
          <p>If people had different chances of being drawn, those with a small chance stand for more others. The weight is one divided by the chance:</p>
          <Steps lines={['10 of 40 villages, then 25 of 250 households: chance = 10/40 × 25/250 = 0.025', 'Weight = 1 ÷ 0.025 = 40 households', 'A tribe, 5% of the district: prevalence 30%. The rest: 10%', 'District = 0.05 × 30% + 0.95 × 10% = 11.0%, and not 20%']} />
          <p>One adult per house is a common trap. In a house with five adults each had a fifth of the chance, so the one who was drawn needs a weight of five.</p>
        </>
      ),
    },
    { title: 'Large and Wrong', depth: 'advanced', body: () => (<><BigAndWrong /><p>A confidence interval knows only the random error. Online polls and registers with many thousands of people have narrow intervals, and may be far off.</p></>) },
    {
      title: 'People on No List', depth: 'advanced',
      body: () => (
        <>
          <p>For people who hide, or move, two methods try to come close to a random sample. Magnani and colleagues (2005) compare them with others:</p>
          <ul>
            <li><strong>Respondent-Driven Sampling</strong>: a few first people each get two or three coupons for others like them, who get coupons in turn. After several waves the start matters little. People with many acquaintances are reached more easily, and get smaller weights.</li>
            <li><strong>Time-Location Sampling</strong>: list the places and hours where they meet, and draw from this list.</li>
          </ul>
          <p>A plain snowball has no weights and no limit on coupons. It is fit for finding people to talk to, and unfit for a prevalence.</p>
        </>
      ),
    },
    {
      title: 'Balance in Small Trials', depth: 'advanced',
      body: () => (
        <>
          <p>With 60 patients, chance may put most severe cases into one group. Stratify by one or two strong factors, with blocks inside each. For more factors use <strong>Minimisation</strong>: each new patient goes where the groups become most alike, not always but with a chance of, say, 80% (Altman and Bland, 2005). Put the factors into the analysis too.</p>
          <p>Whole villages instead of patients? Then see <LessonLink id="stepped-wedge">stepped-wedge trials</LessonLink> and the lesson on <LessonLink id="sample-size">sample size</LessonLink>.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="sampling">sampling tool</ToolLink> draws the numbers, picks clusters by size from your own list, and makes allocation lists with a seed, so that anyone can check them.</p></Callout>
        </>
      ),
    },
  ],
});
