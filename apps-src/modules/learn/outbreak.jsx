/* Lesson: investigating an outbreak. */
import { useState } from 'preact/hooks';
import { epiCurve, foodTable } from '../../engine/outbreak.js';
import { fixed, ratio } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { EpiCurvePlot, LinePlot } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { OUTBREAK } from '../practice/outbreak.js';

const pct = (x, k = 0) => `${fixed(100 * x, k)}%`;
const DAY = 86400000, START = Date.UTC(2026, 6, 1);
const SHAPES = {
  point: { label: 'Point source', n: [1, 8, 17, 12, 6, 3, 1], say: 'One steep rise and a slower fall, all inside one incubation period. Everybody was exposed at about the same time: a feast, a tanker of milk.' },
  cont: { label: 'Continuous source', n: [1, 3, 5, 4, 6, 5, 4, 6, 5, 7, 5, 4, 6, 4, 2, 1], say: 'A plateau. The source stays in place, a leaking pipe or a carrier in a kitchen, and the cases go on until it is closed.' },
  prop: { label: 'Person to person', n: [1, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 0, 0, 0, 0, 1, 3, 5, 3, 1, 0, 0, 1, 4, 9, 11, 7, 3, 1], say: 'Waves about one incubation period apart, each larger than the last, until those at risk run out or control begins. Later waves run into each other.' },
};
function Curves() {
  const [k, setK] = useState('point');
  const s = SHAPES[k], events = s.n.flatMap((c, i) => Array.from({ length: c }, () => ({ t: START + i * DAY })));
  return (
    <Explore title="Three Shapes">
      <Seg name="Shape" wide value={k} onChange={setK} options={Object.entries(SHAPES).map(([value, x]) => ({ value, label: x.label }))} />
      <Figure caption="Invented outbreaks: cases by date of onset."><EpiCurvePlot curve={epiCurve(events, { unit: 'day', width: 1 })} label={`Epidemic curve, ${s.label.toLowerCase()}: ${events.length} cases by day of onset`} /></Figure>
      <p>{s.say}</p>
    </Explore>
  );
}

const MENU = [{ name: 'Chicken curry', a: 38, b: 52, c: 10, d: 20 }, { name: 'Rice', a: 44, b: 66, c: 4, d: 6 }, { name: 'Raita', a: 45, b: 25, c: 3, d: 47 }, { name: 'Salad', a: 36, b: 30, c: 12, d: 42 }];
function Menu() {
  const t = foodTable(MENU).rows;
  return (
    <>
      <p>Of 120 wedding guests 48 fell ill. Ask every guest what he or she ate, the well ones too, and compare for each dish:</p>
      <LessonTable numeric={[1, 2, 3]} columns={['Food', 'Ill, ate it', 'Ill, did not', 'Ratio']} rows={t.map((r) => [r.name, pct(r.arAte), pct(r.arNot), ratio(r.ratio)])} />
      <p>The source should have a <strong>high</strong> attack rate among those who ate it, a <strong>low</strong> one among those who did not, and should explain <strong>most</strong> of the cases. Raita does all three: {pct(t[0].shareOfCases)} of the patients had eaten it. The three who say that they had not may have forgotten, or used the same spoon.</p>
    </>
  );
}

function Growth() {
  const [r0, setR0] = useState(2.5);
  // The share infected in the end solves AR = 1 − exp(−R₀ × AR).
  const size = (r) => { let x = 0.99; for (let i = 0; i < 400; i++) x = 1 - Math.exp(-r * x); return r <= 1 ? 0 : x; };
  const xs = Array.from({ length: 56 }, (_, i) => 0.5 + i * 0.1);
  return (
    <Explore title="An Epidemic Left Alone">
      <RangeField label="R₀" value={r0} min={0.8} max={6} step={0.1} onInput={setR0} show={(v) => fixed(v, 1)} />
      <Figure caption="Share of the people infected by the end, in a population that mixes evenly, with nobody immune at the start."><LinePlot xs={xs} ys={xs.map(size)} xLabel="R₀" mark={{ x: r0, y: size(r0), label: pct(size(r0)) }} label={`Final size ${pct(size(r0))} at an R0 of ${fixed(r0, 1)}`} /></Figure>
      <p>{r0 <= 1 ? 'Each case infects less than one other, and the chain breaks.' : `The herd immunity threshold is ${pct(1 - 1 / r0)}, and the epidemic goes on to ${pct(size(r0))}. It does not stop at the threshold: it only begins to slow down there.`}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'outbreak', stage: 'analyse', bank: OUTBREAK, title: 'Investigating an Outbreak',
  lede: 'From the first telephone call to the closed well: what to do at once, what the curve tells, and how to find the source.',
  refs: ['reingold', 'whoFoodborne', 'cdcEpiCurve', 'cdcExposure', 'sartwell', 'delamater2019', 'ghani2005', 'lloydSmith2005'],
  sections: [
    {
      title: 'Is It an Outbreak?',
      body: () => (
        <>
          <p>An <strong>Outbreak</strong> is more cases than expected, in one place and time. So you need to know what is expected: last month, the same month in other years, the wards around. For a disease that has gone, such as polio, one case is enough.</p>
          <p>A rise in the register is not yet an outbreak. A new laboratory, a new reporting form, a camp or a festival that fills the town can all make the number jump.</p>
          <Check id="is-it" seed={2} />
        </>
      ),
    },
    {
      title: 'The Steps, Many at Once',
      body: () => (
        <>
          <ol>
            <li>Verify the diagnosis, and confirm the outbreak.</li>
            <li>Write a case definition, look for cases, and keep a line list.</li>
            <li>Describe them by time, place and person.</li>
            <li>Think of explanations, and test them.</li>
            <li>Control the source and the spread. Tell the people, and write the report.</li>
          </ol>
          <Callout mark="Control comes first"><p>The list ends with control, and the work begins with it. If a well is suspected, close it today and give people other water. Three days without a well are a nuisance. Three days of waiting for the culture can cost lives.</p></Callout>
        </>
      ),
    },
    {
      title: 'The Case Definition',
      body: () => (
        <>
          <p>It names <strong>signs, people, place and time</strong>, and any health worker can apply it: "three or more loose stools within 24 hours, in a resident of Ward 4, since 10 June". Start wide, so that no case is lost, and grade the cases:</p>
          <LessonTable columns={['Grade', 'Example: measles', 'Use']} rows={[['Suspected', 'Fever with a rash', 'Finding cases'], ['Probable', 'The same, and contact with a confirmed case', 'Counting them'], ['Confirmed', 'IgM antibodies or PCR positive', 'Testing a hypothesis']]} />
          <p>Never put the suspected cause into the definition. If only people who drank from the canal can be cases, the canal will be found guilty.</p>
        </>
      ),
    },
    { title: 'Read the Curve', body: Curves },
    { title: 'Find the Source', body: Menu },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Asking only the sick what they ate. Without the well guests there is no comparison.</li>
          <li>Blaming the food that most patients ate. At most weddings that is the rice.</li>
          <li>A curve by the date of the report. Use the date of onset.</li>
          <li>Joining the bars of a curve that has gaps, or choosing bars as wide as the whole outbreak.</li>
        </ul>
      ),
    },
    {
      title: 'When Were They Exposed?', depth: 'intermediate',
      body: () => (
        <>
          <p>For a point source, count back from the curve. Hepatitis A takes about 15 to 50 days. The first patient fell ill on 1 August and the last on 20 August:</p>
          <Steps lines={['Shortest period back from the first case: 1 August − 15 days = 17 July', 'Longest period back from the last case: 20 August − 50 days = 1 July', 'Exposure: between 1 and 17 July']} />
          <p>From the peak, count back one average period. Bars should be about a quarter of the average incubation period wide: hours for a staphylococcal toxin, days for typhoid. Incubation periods are skewed to the right, so describe them with the median (Sartwell, 1950).</p>
        </>
      ),
    },
    {
      title: 'Cohort or Case-Control?', depth: 'intermediate',
      body: () => (
        <>
          <p>A wedding has a guest list and a hostel has a roll. Where everybody who was exposed can be named, question them all: a <strong>Cohort</strong>, with attack rates and a relative risk. Where cases are scattered over a town, nobody can say who was exposed. Compare the cases with well neighbours: a <strong>Case-Control Study</strong>, with an odds ratio.</p>
          <p>Two dishes often come to the table together, and both seem guilty. Look at people who ate only one of them:</p>
          <Check id="two-foods" seed={3} title="Which Dish?" />
          <p>This is confounding, and <LessonLink id="stratified">the lesson on confounding</LessonLink> deals with it at length.</p>
        </>
      ),
    },
    {
      title: 'Where an Epidemic Ends', depth: 'advanced',
      body: () => (
        <>
          <p>The <strong>Basic Reproduction Number (R₀)</strong> is the number of people whom one case infects on average, with nobody immune. It belongs to a disease <em>in a population</em>: crowding, contact and season go into it. A figure from another country and another decade is a hint, not a constant (Delamater and colleagues, 2019).</p>
          <Growth />
        </>
      ),
    },
    {
      title: 'Numbers That Are Still Growing', depth: 'advanced',
      body: () => (
        <>
          <ul>
            <li><strong>The Last Bars</strong> of the curve are too low, because yesterday's patients have not come yet. Shade them, and do not announce a peak from them.</li>
            <li><strong>Case Fatality</strong> looks too low early on, because deaths trail behind cases. Use patients whose illness has ended (Ghani and colleagues, 2005). Missed mild cases push it the other way.</li>
            <li><strong>Doubling Time</strong> reflects testing as well as spread. If tests double, so may the cases.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Averages Hide Superspreading', depth: 'advanced',
      body: () => (
        <>
          <p>With R = 2, does each case infect two others? Contact tracing for eight diseases, SARS among them, shows a very uneven pattern: a few cases infect many people, and many infect few or none (Lloyd-Smith and colleagues, 2005). Two consequences follow. Many introductions die out by themselves. And control works best at the places where many are infected at once: closed rooms, crowds, wards. Ask each case where he or she was infected, as well as whom they met afterwards.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="outbreak">outbreak tool</ToolLink> draws the curve from a line list, marks the period of exposure, and ranks the foods.</p></Callout>
        </>
      ),
    },
  ],
});
