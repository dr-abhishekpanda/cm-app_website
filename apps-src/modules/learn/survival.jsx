/* Lesson: survival analysis. */
import { useState } from 'preact/hooks';
import { kaplanMeier, logRank } from '../../engine/survival.js';
import { fixed, count, pValue } from '../../engine/format.js';
import { MathView, Callout, RangeField } from '../../ui/core.jsx';
import { KMPlot, LinePlot } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { SURVIVAL } from '../practice/survival.js';

const pct = (x, dp = 0) => `${fixed(100 * x, dp)}%`;

/* Eight patients, worked by hand. */
const T8 = [2, 3, 4, 5, 7, 8, 10, 12], E8 = [1, 0, 1, 1, 0, 1, 0, 0], K8 = kaplanMeier(T8, E8);
function ByHand() {
  const rows = K8.steps.slice(1).map((s) => [`Month ${s.t}`, String(s.nRisk), `${s.nRisk - s.events} ÷ ${s.nRisk} = ${fixed(1 - s.events / s.nRisk, 3)}`, pct(s.S, 1)]);
  return (
    <>
      <p>Eight patients cured of an infection are followed for up to a year. Four have a relapse, in months 2, 4, 5 and 8. The others were last seen well in months 3, 7, 10 and 12. At each relapse ask: how many are still at risk, and what share of them passes this month?</p>
      <LessonTable numeric={[1, 2, 3]} columns={['Relapse', 'At risk', 'Share that passes', 'Still well']} rows={rows} />
      <p>Multiply down the column. After month 8, {pct(K8.steps[4].S)} are still well. The patient of month 3 counted for three months and then left, without pulling the curve down.</p>
    </>
  );
}

/* Two groups of twelve, invented. */
const A = { t: [5, 8, 12, 15, 18, 20, 22, 24, 24, 24, 24, 24], e: [1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0] }, B = { t: [2, 4, 5, 7, 9, 11, 12, 14, 17, 20, 24, 24], e: [1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 0] };
const KA = kaplanMeier(A.t, A.e), KB = kaplanMeier(B.t, B.e);
const LR = logRank([...A.t, ...B.t], [...A.e, ...B.e], [...A.t.map(() => 'A'), ...B.t.map(() => 'B')]);
const series = (k, x, label) => ({ label, steps: k.steps, censored: x.t.filter((_, i) => !x.e[i]), tmax: 24 });
function ReadCurves() {
  const [m, setM] = useState(12);
  const left = (x) => x.t.filter((t) => t >= m).length;
  return (
    <Explore title="Read Two Curves">
      <Figure caption="Free of a relapse, by months since the cure (invented). A tick marks a patient who was censored.">
        <KMPlot series={[series(KA, A, 'New'), series(KB, B, 'Old')]} unit="months" names label="Kaplan-Meier curves of two groups of twelve patients over 24 months; the new treatment lies above" />
      </Figure>
      <RangeField label="Look at month" value={m} min={0} max={24} onInput={setM} />
      <LessonTable numeric={[1, 2]} columns={[`Month ${m}`, 'New', 'Old']} rows={[['Free of a relapse', pct(KA.at(m).S), pct(KB.at(m).S)], ['Still at risk', String(left(A)), String(left(B))]]} />
      <p>The median, where a curve crosses 50%, is month {KB.median} with the old treatment. With the new one the curve never gets there, so there is no median to report.</p>
    </Explore>
  );
}

function Hazard() {
  const [hr, setHr] = useState(0.6);
  const lam = -Math.log(0.5) / 5, S0 = (t) => Math.exp(-lam * t), S1 = (t) => S0(t) ** hr, xs = Array.from({ length: 41 }, (_, i) => i / 4);
  return (
    <Explore title="What a Hazard Ratio Does to the Curve">
      <RangeField label="Hazard ratio, new against old" value={hr} min={0.2} max={1.5} step={0.05} onInput={setHr} show={(v) => fixed(v, 2)} />
      <Figure caption="Alive, by years, when half of the patients on the old treatment die within five years at a constant rate.">
        <LinePlot xs={xs} ys={xs.map(S1)} name="New" others={[{ ys: xs.map(S0), label: 'Old' }]} xLabel="Years" label={`Survival with a hazard ratio of ${fixed(hr, 2)}: ${pct(S1(5))} against 50% after five years`} />
      </Figure>
      <p>After five years {pct(S1(5))} are alive against 50%: {hr < 0.995 ? `a gain of ${fixed(100 * (S1(5) - 0.5), 0)} in 100` : hr > 1.005 ? `a loss of ${fixed(100 * (0.5 - S1(5)), 0)} in 100` : 'no difference'}. The median is {fixed(5 / hr, 1)} years against 5. "The rate of death is {fixed(Math.abs(100 * (1 - hr)), 0)}% {hr <= 1 ? 'lower' : 'higher'}" is right. "Patients live {fixed(Math.abs(100 * (1 - hr)), 0)}% {hr <= 1 ? 'longer' : 'shorter'}" is not.</p>
    </Explore>
  );
}

function HowManyEvents() {
  const [hr, setHr] = useState(0.7);
  const [share, setShare] = useState(30);
  const e = Math.ceil((4 * 2.8 ** 2) / Math.log(hr) ** 2 - 1e-9);
  return (
    <Explore title="Events, Not Patients">
      <RangeField label="Hazard ratio to be found" value={hr} min={0.4} max={0.9} step={0.05} onInput={setHr} show={(v) => fixed(v, 2)} />
      <RangeField label="Patients who have the event during the study" value={share} min={5} max={90} step={5} onInput={setShare} show={(v) => `${v}%`} />
      <p>It takes <strong>{count(e)} events</strong> (power 80%, 5% two-sided, two equal groups), and so about {count(Math.ceil(e / (share / 100)))} patients. The first number does not depend on how long you follow them. The second does.</p>
    </Explore>
  );
}

function Competing() {
  const [m, setM] = useState(8);
  const r = 5, xs = Array.from({ length: 41 }, (_, i) => i / 2), naive = (t) => 1 - Math.exp((-r * t) / 100), cif = (t) => (r / (r + m)) * (1 - Math.exp((-(r + m) * t) / 100));
  return (
    <Explore title="Death Comes First">
      <p>Among old people 5 in 100 a year need a new hip. How many will have one within 20 years?</p>
      <RangeField label="Deaths per 100 people a year" value={m} min={0} max={20} onInput={setM} />
      <Figure caption="Share with a hip replacement: the cumulative incidence, and 1 minus Kaplan-Meier with the dead censored.">
        <LinePlot xs={xs} ys={xs.map(cif)} name="Cumulative incidence" others={[{ ys: xs.map(naive), label: '1 minus Kaplan-Meier' }]} xLabel="Years" label={`After 20 years ${pct(cif(20))} by the cumulative incidence and ${pct(naive(20))} by 1 minus Kaplan-Meier`} />
      </Figure>
      <p>{pct(cif(20))} will have one. Kaplan-Meier says {pct(naive(20))}, because it censors the dead and so assumes that they would still need a hip.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'survival', stage: 'analyse', bank: SURVIVAL, title: 'Time to an Event',
  lede: 'Not only whether something happened, but when. How to use patients who were watched for different times, and how to read the curves in a paper.',
  refs: ['blandAltman1998km', 'blandAltman2004', 'pocock2002', 'kirkwood', 'schoenfeld', 'austin2016', 'hernan2010', 'roystonParmar2013', 'suissa2008'],
  sections: [
    {
      title: 'Two Facts for Each Patient',
      body: () => (
        <>
          <p>How long was the patient watched? And did it happen? "It" may be a death, a relapse, a cure, or the end of breastfeeding.</p>
          <LessonTable columns={['Patient', 'Time', 'Event?']} rows={[
            ['Relapse in month 9', '9 months', 'Yes'],
            ['Moved away in month 7, well', '7 months', 'No: censored'],
            ['Well when the study closed', '24 months', 'No: censored'],
          ]} />
          <p><strong>Censored</strong> means: it had not happened by then. We do not know more. Leaving such patients out, or counting them as healthy for ever, would both be wrong.</p>
          <Check id="record" seed={4} />
        </>
      ),
    },
    { title: 'The Curve by Hand', body: () => <ByHand /> },
    {
      title: 'Read the Curve in a Paper',
      body: () => (
        <>
          <ReadCurves />
          <p>The <strong>Log-Rank Test</strong> compares the curves as wholes: here {pValue(LR.p).report}. It gives no size of the effect. For that you need the hazard ratio, or the share still well at a fixed time.</p>
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Comparing the mean time of those who had the event. It leaves out everybody who did well.</li>
          <li>A chi-square test of the final numbers, when patients were watched for different times.</li>
          <li>Reading the far end of the curve, where two patients are left.</li>
          <li>Starting the clock at different points: some from the diagnosis, some from the treatment.</li>
        </ul>
      ),
    },
    {
      title: 'The Hazard Ratio', depth: 'intermediate',
      body: () => (
        <>
          <p>The <strong>Hazard</strong> is the rate at which the event strikes those who have been spared so far. Cox's model compares the hazards of two groups, adjusts for other factors, and does not need to know how the hazard itself moves.</p>
          <Hazard />
        </>
      ),
    },
    {
      title: 'Are the Hazards Proportional?', depth: 'intermediate',
      body: () => (
        <>
          <p>One ratio is a fair summary only if it stays the same over time. Look at the curves first. If they cross, or part only after a while, it does not.</p>
          <ul>
            <li>Plot ln(−ln S) against ln(time): the curves should run side by side.</li>
            <li>Test the Schoenfeld residuals. In a large study a tiny departure is "significant"; look at the plot.</li>
            <li>If it fails: give an effect for each period, or compare the survival at fixed times.</li>
          </ul>
          <Check id="crossing" seed={2} />
        </>
      ),
    },
    { title: 'How Many Patients?', depth: 'intermediate', body: () => (<><HowManyEvents /><p>This is why a trial in healthy people takes thousands of participants and years.</p></>) },
    {
      title: 'When Censoring Does Harm', depth: 'intermediate',
      body: () => (
        <>
          <p>The method assumes that those who are censored would have fared like those who stayed. A study that closes on one day is harmless. Patients who stop coming because they are dying are not. Compare the lost with the others, telephone their families, and work out the worst case: what if they had all died on the day they were lost?</p>
        </>
      ),
    },
    { title: 'Competing Risks', depth: 'advanced', body: () => (<><Competing /><p>For the causes of an event, model the cause-specific hazard. For a patient's own prognosis, model the cumulative incidence, as Fine and Gray do (Austin and colleagues, 2016).</p></>) },
    {
      title: 'Time That Cannot Kill', depth: 'advanced',
      body: () => (
        <>
          <p>"Patients who completed the treatment lived longer." Of course they did: they had to live until its end. Any group that is defined by something that happens <em>during</em> follow-up carries such <strong>Immortal Time</strong> (Suissa, 2008). Three ways out:</p>
          <ul>
            <li>Define the groups on the first day.</li>
            <li>Choose a <strong>Landmark</strong>, such as month 3: group by what has happened up to then, and count only from there.</li>
            <li>Let the variable change its value on the day it happens (a time-dependent Cox model).</li>
          </ul>
          <p>The lesson on <LessonLink id="design-chooser">study designs</LessonLink> shows it in a picture.</p>
        </>
      ),
    },
    {
      title: 'What Else Than a Hazard Ratio?', depth: 'advanced',
      body: () => (
        <>
          <p>A hazard ratio is hard to explain, and it has a flaw even in a perfect trial. The hazard in the third year is that of the survivors, and the two treatments have left different survivors. In a large trial of hormones in women the hazard ratio for heart disease was 1.8 in the first year and 0.7 after the fifth (Hernán, 2010). The hormones had not begun to protect. The women most prone to heart disease had fallen ill early.</p>
          <p>The <strong>Restricted Mean Survival Time (RMST)</strong> is the area under the curve up to a chosen date: "in the first five years patients lived for 3.9 years on average with the drug, and for 3.4 without". It needs no proportional hazards, and patients understand it (Royston and Parmar, 2013).</p>
          <MathView block html={texd`\text{RMST}(\tau) = \int_0^{\tau} S(t)\,dt`} />
          <Callout mark="In the tool"><p>The <ToolLink id="survival">survival tool</ToolLink> draws the curves with the numbers at risk, runs the log-rank test and fits Cox models from a pasted table.</p></Callout>
        </>
      ),
    },
  ],
});
