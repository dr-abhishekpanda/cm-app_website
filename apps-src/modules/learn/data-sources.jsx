/* Lesson: sources of health data in India. The kinds of sources, what is lost between an illness and a report, expected numbers, how to read
 * a figure, why two sources differ, means and medians, sentinel sites, crude rates, small areas, two lists, and estimates from models. */
import { useState } from 'preact/hooks';
import { STATE_RATES, expectedNumbers, ratesOf, twoLists } from '../../engine/sources.js';
import { proportion, twoByTwo } from '../../engine/epi.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, SelectField } from '../../ui/core.jsx';
import { PercentBars } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, Hundred, TapLines, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { DATA_SOURCES } from '../practice/data-sources.js';

const pct = (x, k = 0) => `${fixed(100 * x, k)}%`;
const round = (x) => count(Math.round(x));

function Funnel() {
  const [v, setV] = useState({ care: 60, unit: 50, test: 60, entry: 90 });
  const set = (k) => (x) => setV({ ...v, [k]: x }), share = (v.care * v.unit * v.test * v.entry) / 1e8, seen = Math.round(100 * share), more = Math.min(100, v.test + 30), share2 = (v.care * v.unit * more * v.entry) / 1e8;
  return (
    <Explore title="A Hundred Patients With Dengue">
      <RangeField label="Go to a doctor or a health worker" value={v.care} min={10} max={100} step={5} onInput={set('care')} show={(x) => `${x}%`} />
      <RangeField label="Of these, go where cases are reported" value={v.unit} min={10} max={100} step={5} onInput={set('unit')} show={(x) => `${x}%`} />
      <RangeField label="Of these, have the right test" value={v.test} min={10} max={100} step={5} onInput={set('test')} show={(x) => `${x}%`} />
      <RangeField label="Of these, are entered in the portal" value={v.entry} min={10} max={100} step={5} onInput={set('entry')} show={(x) => `${x}%`} />
      <Figure caption="Every 100 people with dengue. Coloured: those in the report."><Hundred parts={[[seen, 'yes']]} label={`${seen} of 100 patients are in the report`} /></Figure>
      <p><strong>{seen} of 100</strong> are in the report{seen > 0 ? `: one in ${fixed(1 / share, share > 0.2 ? 1 : 0)}` : ''}. {more > v.test ? <>Next year a camp tests {more}% in place of {v.test}%. The report then shows {fixed(100 * (share2 / share - 1), 0)}% more dengue, and the town has not one patient more.</> : 'Lower the share that is tested, and watch the report fall while the disease stays as it was.'}</p>
    </Explore>
  );
}

function Expected() {
  const [state, setState] = useState('Odisha'), [people, setPeople] = useState(5000);
  const r = ratesOf(state, 1), e = expectedNumbers({ people, ...r });
  return (
    <Explore title="What Should Be in the Register?">
      <SelectField label="State (rural areas)" value={state} onChange={setState} options={STATE_RATES.map((s) => ({ value: s.name, label: s.name }))} />
      <RangeField label="People in your area" value={people} min={1000} max={100000} step={1000} onInput={setPeople} show={count} />
      <p>At a birth rate of {r.cbr} per 1,000 expect about <strong>{round(e.births)} births</strong> and {round(e.pregnancies)} pregnancies in a year, and {round(e.register)} pregnant women on the register today. {round(e.infants)} children will reach their first birthday.</p>
      <p class="small">Rates of the SRS Statistical Report 2024.</p>
    </Explore>
  );
}

const LINES = [
  ['The infant mortality rate of our district was 31 in 2024 (SRS).', 'The SRS speaks for India and its States. Nobody publishes a yearly infant mortality rate for a district.', true],
  ['In 2024 the infant mortality rate of Odisha was 28 per 1,000 live births (SRS).', 'Who, where, when, out of how many, and from which source: it is all there.', false],
  ['Anaemia in women rose between NFHS-5 and NFHS-6.', 'NFHS-6 did not measure haemoglobin.', true],
  ['In 2025 a stay in hospital cost a family Rs\u00a034,064 on average, so half of them paid more than that.', 'Half paid more than the median, and that was Rs\u00a011,285. The mean is no middle.', true],
  ['Our block registered 92 pregnancies last year, 84% of the 110 expected at the birth rate of the State.', 'The denominator is an estimate, and the line says so.', false],
  ['Notified patients with tuberculosis rose by a fifth after the campaign, so the disease is spreading.', 'More patients were found. That was the aim of the campaign.', true],
  ['Of the deaths registered in India in 2024, a doctor had certified the cause of 23.1% (MCCD).', 'It says of what the share was taken: of registered deaths, and not of all deaths.', false],
  ['The crude death rate is 7.3 per 1,000 in Kerala and 5.9 in Bihar, so people in Kerala are less healthy.', 'Kerala has many more old people. Compare rates of the same age, or standardise.', true],
];

function Rounds() {
  const [n, setN] = useState(80);
  const a = Math.round(0.6 * n), b = Math.round(0.7 * n), p1 = proportion(a, n), p2 = proportion(b, n), rd = twoByTwo([[b, n - b], [a, n - a]]).rd, lo = 100 * rd.newcombe[0], hi = 100 * rd.newcombe[1], sure = lo > 0;
  const bar = (label, p) => ({ label, pct: 100 * p.p, ci: p.ci.map((x) => 100 * x) });
  return (
    <Explore title="Did Coverage Rise?">
      <p>In one round of a survey 60% of the children of a district were fully immunised, in the next round 70%.</p>
      <RangeField label="Children asked about in each round" value={n} min={50} max={1000} step={10} onInput={setN} show={count} />
      <Figure caption="Coverage with its 95% CI."><PercentBars items={[bar('First round', p1), bar('Second round', p2)]} label={`First round ${pct(p1.p)}, second round ${pct(p2.p)}`} /></Figure>
      <p>A rise of {fixed(100 * rd.est, 0)} points, with a 95% CI from {fixed(lo, 0)} to {fixed(hi, 0)}. {sure ? 'Coverage rose. By how much is less sure.' : 'It may have risen, or stayed, or fallen a little.'}</p>
    </Explore>
  );
}

function TwoListsTry() {
  const [v, setV] = useState({ a: 9, b: 21, both: 6 });
  const fit = (x) => ({ ...x, both: Math.min(x.both, x.a, x.b) }), r = twoLists(v);
  return (
    <Explore title="Deaths in the Factories">
      <p>In 2017 the police of Dadra and Nagar Haveli had records of 9 fatal injuries in factories, and the hospitals of 21. Six were in both (Yadav, 2019). How many were there?</p>
      <RangeField label="In the police records" value={v.a} min={1} max={60} onInput={(a) => setV(fit({ ...v, a }))} />
      <RangeField label="In the hospital records" value={v.b} min={1} max={60} onInput={(b) => setV(fit({ ...v, b }))} />
      <RangeField label="In both" value={v.both} min={1} max={Math.max(1, Math.min(v.a, v.b))} onInput={(both) => setV(fit({ ...v, both }))} />
      <Steps lines={[`Of ${v.b} in the hospitals the police knew ${v.both}: ${pct(v.both / v.b)}`, `If the police knew that share of all, there were ${v.a} × ${v.b} ÷ ${v.both} = ${fixed(r.simple, 1)}`, `Chapman's formula, better for short lists: ${fixed(r.total, 1)}, with a 95% CI from ${fixed(r.ci[0], 0)} to ${fixed(r.ci[1], 0)}`, `Known from either list: ${r.known}. In neither: about ${fixed(r.missed, 0)}`]} />
    </Explore>
  );
}

export default lessonOf({
  id: 'data-sources', stage: 'plan', bank: DATA_SOURCES, title: 'Sources of Health Data in India',
  lede: 'Somebody has counted much of what you want to know. Which source to open, whom it leaves out, and what to ask of a figure before you repeat it.',
  refs: ['srs2024', 'nfhs6', 'raoGupta2020', 'dandona2016', 'sharma2016', 'jaacks2024', 'dandona2006', 'rai2023', 'mohfwAnc2010', 'sen2002', 'hook1995', 'iwgCapture1995', 'injuriesDnh2019', 'gbdIndia2017', 'gather2016'],
  sections: [
    {
      title: 'Somebody May Have Counted Already',
      body: () => (
        <>
          <p>Before you knock on a single door, ask whether the figure exists. Eight kinds of sources are kept up in India, each good at something else:</p>
          <LessonTable columns={['Kind', 'For example', 'Good for', 'Weak in']} rows={[
            ['A count of everybody', 'The Census', 'Denominators, down to the village', 'The years between two counts'],
            ['Registration by law', 'Births and deaths (CRS), causes of death (MCCD)', 'Real events, day by day', 'Events that nobody registered'],
            ['A sample followed all year', 'The Sample Registration System (SRS)', 'Birth and death rates of a State, every year', 'Districts'],
            ['A survey of households', 'NFHS, NSS', 'Everybody at home, whether they use a health centre or not', 'Small areas, and the years in between'],
            ['Reports of health services', 'HMIS, Poshan Tracker', 'Every centre, every month', 'Those who never came'],
            ['Surveillance', 'IDSP on the IHIP portal', 'Seeing a change early', 'The true number of cases'],
            ['A register of patients', 'Ni-kshay, cancer registries', 'Each patient, with the outcome', 'Patients who were never found'],
            ['An estimate', 'Global Burden of Disease', 'Every disease, State and year', 'Places without data of their own'],
          ]} />
          <p>The <ToolLink id="data-sources">tool</ToolLink> tells you which of them has your figure for your area, in which edition, and how to cite it.</p>
          <Check id="which" seed={3} />
        </>
      ),
    },
    {
      title: 'From an Illness to a Number in a Report',
      body: () => (
        <>
          <p>A patient gets into a report only by passing several gates. Some stay at home, some go to a private clinic that reports nothing, some are never tested, and some are never typed in.</p>
          <Funnel />
          <p>So a rise can mean more disease, or more care, or more tests, or a clerk who came back from leave. Ask how many units reported, and how many were tested, before you call it an outbreak. An illness that people only <em>report</em> plays another trick: where care is near and people know more, they report more of it (Sen, 2002).</p>
          <Check id="gates" seed={2} />
        </>
      ),
    },
    {
      title: 'How Many Should There Be?',
      body: () => (
        <>
          <p>A register with 46 pregnant women tells you little until you know how many there should be. Births can be worked out from the number of people. The guideline of the Ministry of Health and Family Welfare (2010) does it for a sub-centre:</p>
          <Steps lines={['5,000 people, and 25 births a year for every 1,000 people: 125 births', 'One pregnancy in ten more, for those that end early: 125 + 13 = 138', 'On the register at any time, half a year of pregnancies: 138 ÷ 2 = 69']} />
          <Expected />
          <p>If far fewer are on the register, somebody is missing. If more are, women were counted twice, or came from elsewhere, or the number of people is too low. Coverage above 100% is always a message about the denominator.</p>
          <Check id="expected" seed={2} />
        </>
      ),
    },
    {
      title: 'Ask Five Things of Every Figure',
      body: () => (
        <>
          <p><strong>Who</strong> was counted, and who was left out? <strong>Where? When? What</strong> counted as a case? And <strong>out of how many?</strong> A figure that cannot answer all five is not ready to be used.</p>
          <Explore title="Eight Lines From a Report"><TapLines ask="Five of them claim something that the source cannot carry. Tap the ones that do." items={LINES} all="All five. Each had a real source, and a conclusion that the source does not allow." /></Explore>
        </>
      ),
    },
    {
      title: 'Two Sources, Two Answers',
      body: () => (
        <>
          <p>In September 2023 the Poshan Tracker showed 14 percentage points less underweight in young children than NFHS-5 had found a few years earlier (Jaacks and colleagues, 2024). Is one of them wrong? They did not do the same thing:</p>
          <LessonTable columns={['', 'The survey', 'The tracker']} rows={[
            ['Which children', 'Those of households drawn by lot', 'Those enrolled at an anganwadi'],
            ['Who measured', 'Trained teams', 'Hundreds of thousands of workers, on many kinds of scales'],
            ['When', 'Over two years', 'In one month'],
          ]} />
          <p>Each is good for something. The level comes from the survey. Where to go tomorrow, and to which child, comes from the tracker.</p>
          <p>Registers and people can disagree as well. In Haryana what the health worker had written and what the women said differed in 41% for iron and folic acid tablets, and in 2% for tetanus injections (Sharma and colleagues, 2016). An injection is an event that both remember.</p>
          <Check id="differ" seed={2} />
        </>
      ),
    },
    {
      title: 'The Mean Bill and the Usual Bill', depth: 'intermediate',
      body: () => (
        <>
          <p>In the National Sample Survey of 2025 a stay in hospital cost a family Rs{'\u00a0'}34,064 on average. Half of them paid Rs{'\u00a0'}11,285 or less. Both figures are right. A few very large bills pull the <strong>Mean</strong> up to three times the <strong>Median</strong>.</p>
          <p>Use the median to say what a family has to expect. Use the mean for the budget: multiplied by the number of stays it gives the whole sum, which a median never does.</p>
          <Check id="bill" seed={2} />
        </>
      ),
    },
    {
      title: 'Who Comes to a Sentinel Site?', depth: 'intermediate',
      body: () => (
        <>
          <p>For years India worked out the number of people with HIV from women at the antenatal clinics of certain public hospitals, and from a few other groups. Then a team tested a sample of the whole population of one district, Guntur (Dandona and colleagues, 2006). The usual method gave 1,12,635 people with HIV. The survey gave 45,942.</p>
          <Figure caption="Pregnant women with HIV in Guntur, by where they went for care."><PercentBars max={4} items={[{ label: 'Sentinel sites', pct: 3.61 }, { label: 'Anywhere else', pct: 1.08 }]} label="HIV in 3.61% of women who went to the sentinel hospitals and in 1.08% of the others" /></Figure>
          <p>Private doctors had sent women with HIV to the large public hospitals, and poorer women went there in any case. The sites were honest and the women in them were not like the rest.</p>
          <p>A sentinel site is good at one thing. If the same people keep coming to the same place, it shows the <strong>Trend</strong>. Do not read a level from it.</p>
          <Check id="sentinel" seed={3} />
        </>
      ),
    },
    {
      title: 'Small Areas Swing', depth: 'intermediate',
      body: () => (
        <>
          <p>NFHS-6 visited about 950 households in each district. By a rough sum that makes 80 children who are one year old, the age at which immunisation is counted. See what 80 children can tell:</p>
          <Rounds />
          <p>The children were drawn in clusters, village by village, so the true interval is wider still. Two rounds of a survey in one district seldom prove a change. For that, look at the State, or do a <LessonLink id="sampling">survey of your own</LessonLink>.</p>
          <Check id="swing" seed={2} />
        </>
      ),
    },
    {
      title: 'Two Lists, One Estimate', depth: 'advanced',
      body: () => (
        <>
          <p>No list is complete. Two incomplete lists, made without each other, can still tell how many are missing from both. Zoologists do it with fish: catch some, mark them, let them go, and see how many of the next catch carry a mark.</p>
          <TwoListsTry />
          <p>An early use of it in health was in India, for deaths in an area near Calcutta. The Sample Registration System works in the same spirit to this day: a resident notes births and deaths all year, a supervisor comes every six months and asks again, and the two lists are matched name by name.</p>
          <p>The estimate stands on three legs. The lists were made independently. Every match was found. Nobody came or went in the meantime. If a hospital tells the police of each death, the first leg breaks, both lists hold the same people, and the estimate is too low. Your own two lists go into the <ToolLink id="data-sources" preset={{ tab: 'lists' }}>tool</ToolLink>.</p>
          <Check id="two-lists" seed={2} />
        </>
      ),
    },
    {
      title: 'Numbers That Come From a Model', depth: 'advanced',
      body: () => (
        <>
          <p>The Global Burden of Disease study has a figure for every disease, every State and every year since 1990. Nobody counted all that. Where data are thin, a model fills in from other places, other years, and what usually goes with the disease.</p>
          <ul>
            <li>Ask whether there were any data from your State. If not, the figure is the model speaking.</li>
            <li>Quote the uncertainty interval with the figure. It is often wide, and it does not hold the error of the model itself.</li>
            <li>Take a whole series from one edition. Each edition works out all earlier years again, so a figure from the edition of 2021 beside one from that of 2023 shows a change of method.</li>
            <li>Never test the model with its own output. If low income went into the estimate of anaemia, a link between the two is no discovery.</li>
          </ul>
          <p>The GATHER statement lists 18 things that authors of such estimates must lay open (Stevens and colleagues, 2016). Look for it in the methods.</p>
          <Callout mark="For your district"><p>A district figure can be the figure of the State, cut into pieces. Before a plan is built on it, find out how it was made.</p></Callout>
          <Check id="model" seed={2} />
        </>
      ),
    },
  ],
});
