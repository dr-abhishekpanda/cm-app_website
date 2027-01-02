/* Lesson: what epidemiology is for. A count with its denominator; time, place and person; the uses of epidemiology; the part of a disease
 * that nobody sees; levels of prevention; high risk or everybody; and the way from a pattern to a cause. */
import { useState } from 'preact/hooks';
import { fixed, count } from '../../engine/format.js';
import { twoStrategies, whoDies } from '../../engine/prevention.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { PercentBars } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, Hundred, Check, ToolLink, LessonLink } from './page.jsx';
import { EPIDEMIOLOGY } from '../practice/epidemiology.js';

const pct = (x, k = 0) => `${fixed(100 * x, k)}%`;

function TwoVillages() {
  const [up, setUp] = useState(900), [low, setLow] = useState(150);
  const a = 36 / up, b = 15 / low, top = Math.max(a, b), close = Math.abs(a - b) < 0.1 * top, max = top > 0.2 ? 40 : top > 0.08 ? 20 : 8;
  return (
    <Explore title="Which Village Needs the Team?">
      <p>Last week 36 children had diarrhoea in the upper village and 15 in the lower one. There is one team. How many children live in each?</p>
      <RangeField label="Children in the upper village" value={up} min={100} max={1500} step={50} onInput={setUp} show={count} />
      <RangeField label="Children in the lower village" value={low} min={50} max={1500} step={50} onInput={setLow} show={count} />
      <Figure caption="Children who had diarrhoea, of every 100 in the village."><PercentBars max={max} items={[{ label: 'Upper village', pct: 100 * a }, { label: 'Lower village', pct: 100 * b }]} label={`Attack rates: ${pct(a, 1)} in the upper and ${pct(b, 1)} in the lower village`} /></Figure>
      <p>{close ? 'The two rates are about the same.' : <>A child in the <strong>{a > b ? 'upper' : 'lower'} village</strong> was {fixed(top / Math.min(a, b), 1)} times as likely to fall ill. Something is wrong there.</>} The rate says where to look for a cause. The number says how many packets of ORS to take along.</p>
    </Explore>
  );
}

/* Naik 1992: 420 houses in seven wards of Kanpur, 3,666 people, December 1990 to April 1991. */
const KANPUR = {
  time: { rows: [['December', 'The first patients'], ['February', 'First peak. Sewage had got into the river water.'], ['April', 'Second peak. One reservoir had too little chlorine.']], say: 'Two peaks, two months apart. One event does not do that: look for two.' },
  place: { bars: [['River and wells', 5.6], ['Wells only', 1.2]], more: [['Tap only', 7.8], ['Tap and pump', 6.8], ['Hand pump only', 4.3]], say: 'Wards that got river water mixed with well water had almost five times as much jaundice. Inside them it was worst in the houses that drank only from the tap.' },
  person: { bars: [['Men and boys', 5.3], ['Women and girls', 3.3]], more: [['Adults', 4.26], ['Under 10 years', 1.29]], say: 'Adults were hit harder than children. Hepatitis A would have struck the children, and none of 41 patients had hepatitis A or B.' },
};
function Kanpur() {
  const [view, setView] = useState('place');
  const k = KANPUR[view], bars = (list, label) => <PercentBars max={10} items={list.map(([l, v]) => ({ label: l, pct: v }))} label={label} />;
  return (
    <Explore title="Kanpur, 1991: One Epidemic, Three Views">
      <Seg label="Look at it by" value={view} onChange={setView} options={[{ value: 'time', label: 'Time' }, { value: 'place', label: 'Place' }, { value: 'person', label: 'Person' }]} />
      {k.rows ? <LessonTable columns={['Month', 'What happened']} rows={k.rows} /> : (
        <>
          <Figure caption={view === 'place' ? 'Jaundice by the water of the ward.' : 'Jaundice by sex.'}>{bars(k.bars, `Jaundice: ${k.bars.map(([l, v]) => `${l} ${v}%`).join(', ')}`)}</Figure>
          <Figure caption={view === 'place' ? 'In the wards with river water: by where the house took its water.' : 'Jaundice by age.'}>{bars(k.more, `Jaundice: ${k.more.map(([l, v]) => `${l} ${v}%`).join(', ')}`)}</Figure>
        </>
      )}
      <p>{k.say}</p>
    </Explore>
  );
}

/* Amarchand 2023: 3,017 of 10,593 adults had hypertension; of these 840 knew, 438 were on treatment, 379 were controlled. */
const H = { all: 3017, knew: 840, treated: 438, controlled: 379 };
function Iceberg() {
  const c = Math.round((100 * H.controlled) / H.all), t = Math.round((100 * H.treated) / H.all), k = Math.round((100 * H.knew) / H.all);
  const key = [['var(--primary)', `${c} have it under control`], ['var(--info)', `${t - c} are treated, and it is still high`], ['var(--accent)', `${k - t} know it and are not treated`], ['var(--line)', `${100 - k} do not know that they have it`]];
  return (
    <Figure caption="Every 100 adults of India with hypertension, 2017-18 (Amarchand and colleagues, 2023).">
      <Hundred parts={[[c, 'yes'], [t - c, 'part'], [k - t, 'no']]} label={`Of 100 adults with hypertension ${key.map((x) => x[1]).join(', ')}`} />
      <ul class="plotlegend">{key.map(([colour, text]) => <li><span class="key" style={`background:${colour}`} />{text}</li>)}</ul>
    </Figure>
  );
}

const TOWN = { mean: 126, sd: 18, cut: 140 };
function Strategies() {
  const [shift, setShift] = useState(3), [treated, setTreated] = useState(50);
  const w = whoDies(TOWN), s = twoStrategies({ ...TOWN, shift, treated: treated / 100, drop: 10 });
  return (
    <Explore title="A Town of Adults">
      <p>Of every 100 adults {fixed(100 * w.people, 0)} have a systolic pressure of 140 mmHg or more. They carry a high risk, and <strong>{pct(w.deaths)} of the deaths</strong> from heart disease and stroke come from them. The other {pct(1 - w.deaths)} come from people whom every clinic would send home as normal. What helps more?</p>
      <RangeField label="Find and treat those at 140 or more" value={treated} min={0} max={100} step={5} onInput={setTreated} show={(v) => `${v}% of them`} />
      <RangeField label="Lower the pressure of everybody" value={shift} min={0} max={10} onInput={setShift} show={(v) => `by ${v} mmHg`} />
      <Figure caption="Deaths prevented, of all deaths from heart disease and stroke in the town."><PercentBars max={40} items={[{ label: 'Treat high risk', pct: 100 * s.highRisk }, { label: 'Everybody', pct: 100 * s.everybody }]} label={`Deaths prevented: ${pct(s.highRisk, 1)} by treating those at high risk, ${pct(s.everybody, 1)} by lowering the pressure of everybody`} /></Figure>
      <p class="small">An invented town. The pressure follows a normal distribution, with a mean of {TOWN.mean} and a standard deviation of {TOWN.sd} mmHg. Each 20 mmHg from 115 on doubles the risk, as in a million adults aged 40 to 69 (Lewington and colleagues, 2002). Treatment takes off 10 mmHg.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'epidemiology', stage: 'plan', bank: EPIDEMIOLOGY, title: 'What Epidemiology Is For',
  lede: 'It counts the ill among all who could have been, finds the pattern, looks for the cause, and shows a district where its work does most.',
  refs: ['morris1955', 'rose1985', 'hill1965', 'naik1992', 'madras1959', 'sooch1965', 'shrivastava2017', 'bhargava2023', 'amarchand2023', 'lewington2002', 'arunkumar2019', 'ncvbdcKala', 'rothman1976', 'dye1988', 'hernanRobins2016'],
  sections: [
    {
      title: 'The Doctor of a Whole Community',
      body: () => (
        <>
          <p>A clinician asks what is wrong with this patient. An epidemiologist asks how many are ill in the village, who they are, where and when they fell ill, and why they did when their neighbours did not.</p>
          <p>Every answer begins with two numbers: those who are ill, and those who could have been. The first is the <strong>Numerator</strong>, the second the <strong>Denominator</strong>. A ward full of patients has no denominator. That is why a busy hospital cannot tell you whether a disease is common.</p>
          <TwoVillages />
          <Check id="times" seed={2} />
        </>
      ),
    },
    {
      title: 'When, Where and Who',
      body: () => (
        <>
          <p>In the winter of 1990 to 1991 jaundice ran through Kanpur. A team drew 420 houses by lot in seven wards, went there and counted. It had struck 3.8% of the people, which makes about 79,000 patients in the city (Naik and colleagues, 1992). Look at the same epidemic in three ways:</p>
          <Kanpur />
          <p>It was hepatitis E, carried by the water. None of the three views proves that. Together they told the city where to look, and every investigation begins with them: <strong>Time, Place and Person</strong>. The <ToolLink id="outbreak">outbreak tool</ToolLink> draws all three from your line list.</p>
        </>
      ),
    },
    {
      title: 'Seven Uses',
      body: () => (
        <>
          <p>In 1955 Jerry Morris listed what epidemiology can do. The list has aged well, and India has an example for each line:</p>
          <LessonTable columns={['Use', 'In India']} rows={[
            ['Follow a disease through the years', 'Kala-azar in Bihar: 7,615 cases in 2014, 207 in 2025.'],
            ['Find out what a community suffers from', 'The survey of every house in a village that students have adopted. This is a community diagnosis.'],
            ['See how health services work', 'Of 100 adults with hypertension 28 knew of it, and 13 had it under control (2017-18).'],
            ['Tell a person his or her chances', 'In Jharkhand, people who shared a house with a tuberculosis patient: 1.3 in 100 fell ill with it each year.'],
            ['Complete the picture of a disease', 'Nipah is known for what it does to the brain. In Kerala in 2018, 20 of 23 patients had trouble with breathing or cough as well.'],
            ['Tell one illness from another', 'Muzaffarpur, 2014: children with seizures, as every summer. No germ was found, but most had too little sugar in the blood.'],
            ['Search for causes', 'The same children had eaten litchis the day before far more often than other patients, and had more often gone without an evening meal.'],
          ]} />
          <Check id="use" seed={4} />
        </>
      ),
    },
    {
      title: 'Two Studies That Became Programmes',
      body: () => (
        <>
          <p><strong>Madras.</strong> In the 1950s tuberculosis was treated in a sanatorium, with rest, good food and nurses. India had some 25 lakh patients with active disease, and 23,000 beds. A study in Madras gave some patients their medicines at home for a year, and others the same medicines in a sanatorium (Tuberculosis Chemotherapy Centre, 1959). Those at home did about as well. From then on treatment could go to where the patients were.</p>
          <p><strong>Kangra.</strong> In this valley below the Himalaya many people had a goitre. For five years some parts of it got salt with iodine, and another got plain salt (Sooch and Ramalingaswami, 1965). Goitre became strikingly rarer where the salt had iodine. Where it had none, nothing changed.</p>
          <p>Neither study looked for a new drug. Each put a question about a whole population, compared like with like, and ended in a programme that is running today.</p>
        </>
      ),
    },
    {
      title: 'The Part Under the Water',
      body: () => (
        <>
          <p>Patients who come to a hospital are the tip of an iceberg. Under the water are those who feel ill and stay at home, those who carry the disease without feeling it, and those who will fall ill next year.</p>
          <Iceberg />
          <p>Count only the patients of a clinic, and you describe the clinic. The hidden part is found by going from house to house. A few diseases have hardly any: almost everybody infected with measles or rabies shows it.</p>
          <Check id="hidden" seed={3} />
        </>
      ),
    },
    {
      title: 'Where to Stop a Disease',
      body: () => (
        <>
          <p>Prevention can begin at four points, one after the other in the life of a disease.</p>
          <LessonTable columns={['Prevention', 'At this point', 'For example']} rows={[
            ['Primordial', 'Not even the risk factor is there.', 'Streets on which children can walk to school; less salt in packaged food.'],
            ['Primary', 'The risk is there, the disease is not.', 'Vaccines, iodised salt, bed nets, help with giving up tobacco.'],
            ['Secondary', 'The disease has begun, often without a sign.', 'Screening for cancer of the cervix; a test for everybody who has coughed for two weeks.'],
            ['Tertiary', 'The damage is done.', 'Exercises after a stroke; shoes that protect a foot without feeling.'],
          ]} />
          <p>Textbooks add how it is done. Health promotion and specific protection belong to primary prevention, early diagnosis and treatment to secondary, limiting disability and rehabilitation to tertiary.</p>
          <p>Always say of what. Tablets for high blood pressure are secondary prevention of hypertension, and primary prevention of a stroke.</p>
          <Check id="level" seed={6} />
        </>
      ),
    },
    {
      title: 'Those at High Risk, or Everybody?', depth: 'intermediate',
      body: () => (
        <>
          <p>A few people at high risk often have fewer heart attacks between them than the many at a slightly raised risk. Geoffrey Rose drew two strategies from this (1985): look for those at high risk and treat them, or move the whole population a little.</p>
          <Strategies />
          <p>The first helps those who need it most, year after year, and leaves the cause where it was. The second removes the cause, and each person who eats less salt will hardly ever know what was gained. Rose called that the <strong>Prevention Paradox</strong>. A programme needs both.</p>
          <Check id="cut-deaths" seed={2} />
        </>
      ),
    },
    {
      title: 'From a Pattern to a Cause', depth: 'intermediate',
      body: () => (
        <>
          <p>A pattern gives an idea. Comparing people tests it, and a trial tests it best. In 1965 Austin Bradford Hill named nine things to look at before calling a link a cause:</p>
          <LessonTable columns={['Look at', 'And ask']} rows={[
            ['Strength', 'How many times as often does it happen with the exposure?'], ['Consistency', 'Do others find the same, in other places and in other ways?'], ['Specificity', 'Does this exposure go with this disease, and not with everything?'],
            ['Time', 'Did the exposure come first?'], ['Gradient', 'Does more of it do more?'], ['Plausibility', 'Does it fit what is known of the body?'],
            ['Coherence', 'Does anything else that we know of the disease speak against it?'], ['Experiment', 'Does the disease become rarer when the exposure is taken away?'], ['Analogy', 'Has something like it done the same?'],
          ]} />
          <p>One of them cannot be missing: the cause comes before the effect. The other eight make a cause more or less likely, and none proves it. First ask whether chance, bias or <LessonLink id="stratified">confounding</LessonLink> explains the link.</p>
          <p>In Muzaffarpur a good deal came together. Children who fell ill had 9.6 times the odds of having eaten litchis in the day before, so strength and time were there. The effect was larger in children who had missed their evening meal. Litchis hold toxins that lower the blood sugar, and traces of them were in the urine of 48 of 73 patients and of none of 15 controls.</p>
          <Check id="hill" seed={5} />
        </>
      ),
    },
    {
      title: 'Sick People and Sick Populations', depth: 'advanced',
      body: () => (
        <>
          <p>Suppose that everybody in a country smoked twenty cigarettes a day. Every study inside it would find that lung cancer runs in families. It would be right, and it would miss the cause (Rose, 1985).</p>
          <p>A study sees only what differs between the people in it. Where all the salt of a valley lacks iodine, a comparison of villagers with and without a goitre shows who is more easily affected. It cannot show why the valley has goitre. Kangra found out because one part of the valley got something else.</p>
          <p>So there are two questions, and each needs its own comparison. Why did <em>this person</em> fall ill? Compare people. Why does <em>this population</em> have so much of it? Compare populations, or the same one over time, and mind the traps of <LessonLink id="design-chooser">ecological studies</LessonLink>.</p>
        </>
      ),
    },
    {
      title: 'What Would Have Happened Otherwise?', depth: 'advanced',
      body: () => (
        <>
          <p>Kala-azar in Bihar fell by {pct(1 - 207 / 7615)} between 2014 and 2025. How much of that did spraying, early diagnosis and treatment do? The disease has come in great waves before. Assam had three between 1875 and 1950, with 20 to 45 years in between, and a model explains their timing without any outside cause (Dye and Wolpert, 1988). Some of the fall may have come by itself.</p>
          <p>An effect is a comparison: what happened, against what <em>would have happened to the same people</em> otherwise. The second is never seen, and every design finds something to stand in for it.</p>
          <ul>
            <li>A <strong>Trial</strong> lets chance form two groups that are alike in everything else.</li>
            <li>A <strong>Cohort</strong> or a case-control study looks for people who are alike in what was measured, and adjusts.</li>
            <li><strong>Before and After</strong> takes the past, and trusts that nothing else changed.</li>
            <li>With a <strong>Comparison Area</strong> one asks whether the change was larger where the programme worked.</li>
          </ul>
          <Callout mark="Try this"><p>Write down the trial that you would do if you could: who, what against what, from which day on, for how long. Then hold your data against it. Most faults show at once (Hernán and Robins, 2016).</p></Callout>
        </>
      ),
    },
    {
      title: 'Causes Work Together', depth: 'advanced',
      body: () => (
        <>
          <p>Food kills no bacillus. Yet in Jharkhand families of tuberculosis patients who were given food had 39% less new tuberculosis over two years (Bhargava and colleagues, 2023). The bacillus is a cause of each of these cases, and for many of them hunger was another.</p>
          <p>Rothman (1976) pictures a case as the work of several causes that come together, such as a germ, a weak body and a closed room. Take away any one of them, and this case does not happen. Two things follow:</p>
          <ul>
            <li>You need not know every cause to prevent a disease.</li>
            <li>The shares that are put down to single causes may add up to more than 100%. A case that needs two causes is counted under both, and would be prevented by removing either.</li>
          </ul>
          <p>How strong a cause looks depends on the others. Where nobody is undernourished, more food would prevent little tuberculosis.</p>
          <Check id="sum-over" seed={2} />
        </>
      ),
    },
  ],
});
