/* Lesson: regression. */
import { useState } from 'preact/hooks';
import { ols, logistic } from '../../engine/regression.js';
import { normal } from '../../engine/dist.js';
import { fixed, count } from '../../engine/format.js';
import { MathView, Callout, RangeField } from '../../ui/core.jsx';
import { LinePlot } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { REGRESSION } from '../practice/regression.js';

const AGE = [12, 15, 18, 22, 26, 30, 34, 38, 42, 47, 52, 58], KG = [9.1, 9.9, 9.8, 11.3, 11.6, 12.9, 12.6, 14.2, 14.0, 15.9, 15.7, 17.4];
const FIT = ols(AGE.map((x) => [1, x]), KG), B0 = FIT.coef[0].b, B1 = FIT.coef[1].b;
const sumSq = (a, b) => AGE.reduce((s, x, i) => s + (KG[i] - a - b * x) ** 2, 0), LEAST = sumSq(B0, B1);

function LineFigure({ a, b }) {
  const W = 340, H = 210, X = (v) => 38 + ((v - 6) / 58) * 292, Y = (v) => 172 - ((v - 6) / 14) * 156, y = (x) => a + b * x, clip = (v) => Math.max(6, Math.min(20, v));
  const ends = [6, 64].map((x) => (b > 0 ? Math.max(6, Math.min(64, x)) : x)).map((x) => { const v = y(x); if (v >= 6 && v <= 20) return [x, v]; const e = clip(v); return b ? [(e - a) / b, e] : [x, e]; });
  return (
    <svg class="plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Weight against age of twelve children, with the line weight = ${fixed(a, 1)} + ${fixed(b, 2)} × age`} style="max-width:520px;margin:0 auto">
      {[8, 12, 16, 20].map((v) => <g><line class="grid" x1="38" x2="330" y1={Y(v)} y2={Y(v)} /><text class="tick" x="32" y={Y(v) + 4} text-anchor="end">{v}</text></g>)}
      {AGE.map((x, i) => <line x1={X(x)} x2={X(x)} y1={Y(KG[i])} y2={Y(clip(y(x)))} stroke="var(--accent)" stroke-width="1.5" />)}
      <line x1={X(ends[0][0])} y1={Y(ends[0][1])} x2={X(ends[1][0])} y2={Y(ends[1][1])} stroke="var(--primary)" stroke-width="2.4" />
      {AGE.map((x, i) => <circle cx={X(x)} cy={Y(KG[i])} r="3.6" fill="var(--ink)" />)}
      <line class="axis" x1="38" x2="330" y1="172" y2="172" />
      {[12, 24, 36, 48, 60].map((v) => <text class="tick" x={X(v)} y="188" text-anchor="middle">{v}</text>)}
      <text class="lab" x="184" y="205" text-anchor="middle">Age (months); weight in kg on the left</text>
    </svg>
  );
}

function DrawLine() {
  const [a, setA] = useState(9);
  const [b, setB] = useState(0.1);
  const s = sumSq(a, b), near = s < 1.03 * LEAST;
  return (
    <Explore title="Draw the Line Yourself">
      <RangeField label="Start (weight at age 0)" value={a} min={4} max={12} step={0.1} onInput={setA} show={(v) => `${fixed(v, 1)} kg`} />
      <RangeField label="Slope" value={b} min={0} max={0.35} step={0.01} onInput={setB} show={(v) => `${fixed(v, 2)} kg a month`} />
      <Figure caption="Twelve children (invented). The orange lines are the residuals: how far each child lies from your line."><LineFigure a={a} b={b} /></Figure>
      <p>Sum of the squared residuals: <strong>{fixed(s, 1)}</strong>. The smallest possible is {fixed(LEAST, 1)}. {near ? 'This is the line that the software finds: the method of least squares.' : 'Move the line until the orange lines are short.'}</p>
      <p><button type="button" class="btn ghost small" onClick={() => { setA(Math.round(10 * B0) / 10); setB(Math.round(100 * B1) / 100); }}>Show the best line</button></p>
    </Explore>
  );
}

function RiskCurve() {
  const [or, setOr] = useState(1.8);
  const p40 = 0.05, L = (age) => Math.log(p40 / (1 - p40)) + (Math.log(or) * (age - 40)) / 10, risk = (age) => 1 / (1 + Math.exp(-L(age))), xs = Array.from({ length: 61 }, (_, i) => 20 + i);
  return (
    <Explore title="One Odds Ratio, Many Risks">
      <RangeField label="Odds ratio for ten years of age" value={or} min={1} max={4} step={0.1} onInput={setOr} show={(v) => fixed(v, 1)} />
      <Figure caption="Risk by age from a logistic model, set so that 5% are ill at the age of 40."><LinePlot xs={xs} ys={xs.map(risk)} xLabel="Age (years)" mark={{ x: 70, y: risk(70), label: `${fixed(100 * risk(70), 0)}%` }} label={`Risk rising from 5% at 40 to ${fixed(100 * risk(70), 0)}% at 70 years`} /></Figure>
      <p>From 40 to 50 the risk goes from 5% to {fixed(100 * risk(50), 1)}%, and from 60 to 70 from {fixed(100 * risk(60), 1)}% to {fixed(100 * risk(70), 1)}%. The odds ratio is {fixed(or, 1)} each time. The curve bends so that no risk falls below 0% or rises above 100%, as a straight line would.</p>
    </Explore>
  );
}

/* The matches of the lesson on confounding: [carries matches, smokes, ill, how many]. */
const MATCHES = [[1, 1, 1, 80], [0, 1, 1, 20], [1, 1, 0, 40], [0, 1, 0, 10], [1, 0, 1, 5], [0, 0, 1, 20], [1, 0, 0, 25], [0, 0, 0, 100]];
let models = null;
function matchModels() {
  if (!models) {
    const rows = MATCHES.flatMap(([m, s, y, n]) => Array.from({ length: n }, () => [m, s, y])), y = rows.map((r) => r[2]);
    const or = (X, j) => { const c = logistic(X, y).coef[j]; return `${fixed(Math.exp(c.b), 1)} (${fixed(Math.exp(c.b - 1.96 * c.se), 1)} to ${fixed(Math.exp(c.b + 1.96 * c.se), 1)})`; };
    const both = rows.map((r) => [1, r[0], r[1]]);
    models = [['Carries matches', or(rows.map((r) => [1, r[0]]), 1), or(both, 1)], ['Smokes', or(rows.map((r) => [1, r[1]]), 1), or(both, 2)]];
  }
  return models;
}

function HowMany() {
  const [n, setN] = useState(300);
  const [p, setP] = useState(20);
  const e = Math.round((n * p) / 100), least = Math.min(e, n - e);
  return (
    <Explore title="How Many Variables Can the Data Carry?">
      <RangeField label="People" value={n} min={50} max={1000} step={10} onInput={setN} show={(v) => count(v)} />
      <RangeField label="Share with the outcome" value={p} min={2} max={98} onInput={setP} show={(v) => `${v}%`} />
      <p>{count(e)} people have the outcome and {count(n - e)} do not. The smaller group decides: about <strong>{Math.floor(least / 10)} {Math.floor(least / 10) === 1 ? 'variable' : 'variables'}</strong>, at ten events for each.</p>
    </Explore>
  );
}

/** Share of the information about a slope that is left when a normal variable is cut at one point. */
const kept = (q) => normal.pdf(normal.ppf(q)) ** 2 / (q * (1 - q));
function CutCost() {
  const [q, setQ] = useState(50);
  const xs = Array.from({ length: 91 }, (_, i) => 5 + i), k = kept(q / 100);
  return (
    <Explore title="The Price of a Cut">
      <RangeField label="Share of people below the cut" value={q} min={5} max={95} onInput={setQ} show={(v) => `${v}%`} />
      <Figure caption="Information kept about a straight-line relation, for a normal variable cut into two groups."><LinePlot xs={xs} ys={xs.map((x) => kept(x / 100))} xLabel="Share of people below the cut (%)" mark={{ x: q, y: k, label: `${fixed(100 * k, 0)}%` }} label={`With ${q}% below the cut, ${fixed(100 * k, 0)}% of the information is kept`} /></Figure>
      <p>It is as if <strong>{fixed(100 * (1 - k), 0)}% of the participants</strong> had been thrown away after the field work.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'regression', stage: 'analyse', bank: REGRESSION, title: 'Regression',
  lede: 'One outcome, several explanations at once. What the slope and the odds ratio say, what "adjusted" means, and how a model goes wrong.',
  refs: ['kirkwood', 'hosmer', 'hidalgo2013', 'vanSmeden2016', 'vittinghoff2007', 'altmanRoyston2006', 'roystonCut2006', 'heinze2018', 'westreich2013', 'blandAltman1994rep'],
  sections: [
    {
      title: 'A Line Through the Points',
      body: () => (
        <>
          <p>How much heavier is a child who is a month older? Put a line through the points, and read its slope.</p>
          <DrawLine />
          <p>The best line says: weight = {fixed(B0, 1)} + {fixed(B1, 2)} × age in months. Children who are a year apart differ by {fixed(12 * B1, 1)} kg on average. The first number, the <strong>Intercept</strong>, is the weight at age 0. Nobody of that age was weighed, so do not read anything into it.</p>
          <Check id="change" seed={5} />
        </>
      ),
    },
    {
      title: 'Yes or No as the Outcome',
      body: () => (
        <>
          <p>Ill or well, home or hospital, dead or alive: for such outcomes use <strong>Logistic Regression</strong>. It works with the logarithm of the odds, and its result is an odds ratio: exp(coefficient).</p>
          <RiskCurve />
          <p>An odds ratio is not a relative risk. When the outcome is common the two lie far apart: see <LessonLink id="measures">Frequency, Association and Impact</LessonLink>.</p>
        </>
      ),
    },
    {
      title: 'The Outcome Chooses the Model',
      body: () => (
        <LessonTable columns={['Outcome', 'Regression', 'You report']} rows={[
          ['A measurement', 'Linear', 'Difference between means'],
          ['Yes or no', 'Logistic', 'Odds ratio'],
          ['Time until an event', 'Cox', 'Hazard ratio'],
          ['A count over a period', 'Poisson', 'Rate ratio'],
        ]} />
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Predicting outside the range that was studied.</li>
          <li>Reading "significant" as "important". Look at the slope and its interval.</li>
          <li>Giving an odds ratio without its unit: per year, per ten years?</li>
          <li>Codes as numbers: "1 = river, 2 = well, 3 = tap" is a name, and no quantity.</li>
          <li>Testing whether the outcome is normal. The <strong>Residuals</strong> matter.</li>
        </ul>
      ),
    },
    {
      title: 'Adjusted for What?', depth: 'intermediate',
      body: () => (
        <>
          <p>Do people who carry matches get lung cancer? The data are those of the <LessonLink id="stratified">lesson on confounding</LessonLink>: 125 patients and 175 controls.</p>
          <LessonTable columns={['Odds ratio (95% CI)', 'Alone in the model', 'Both in the model']} rows={matchModels()} />
          <p>With smoking in the model the link with matches is gone. "Adjusted for smoking" means: a comparison between people with and without matches <em>who smoke alike</em>. The model does for many variables at once what stratification does for one or two.</p>
          <Check id="adjusted" seed={3} />
        </>
      ),
    },
    {
      title: 'Categories', depth: 'intermediate',
      body: () => (
        <>
          <p>A variable with four categories needs three yes-or-no variables. The one left out is the <strong>Reference</strong>. Choose a group that is large and makes sense to compare with. A tiny reference group makes every interval wide.</p>
          <p>Give one p-value for the variable as a whole before you look at single categories.</p>
        </>
      ),
    },
    {
      title: 'How Many Variables?', depth: 'intermediate',
      body: () => (
        <>
          <HowMany />
          <p>The rule of ten is a rule of thumb. Simulations have found cases where fewer do well and cases where ten are not enough (Vittinghoff and McCulloch, 2007; van Smeden and colleagues, 2016). Decide before the analysis which variables matter most.</p>
        </>
      ),
    },
    {
      title: 'Look at the Model', depth: 'intermediate',
      body: () => (
        <LessonTable columns={['Look at', 'You hope to see', 'If not']} rows={[
          ['Residuals against predicted values', 'A cloud without shape', 'A curve: add a term. A funnel: use standard errors that allow for it, or a logarithm'],
          ['Each measurement against the outcome', 'Nearly a straight line', 'A spline, or a few groups fixed beforehand'],
          ['Influence of single people', 'Nobody moves the line alone', 'Check the entry. Report the result with and without'],
          ['Variance inflation factors', 'Below about 5', 'Two variables say the same thing. Keep one'],
        ]} />
      ),
    },
    {
      title: 'Do Not Cut a Measurement in Two', depth: 'advanced',
      body: () => (
        <>
          <p>"Age above or below 45" is easy to read and expensive.</p>
          <CutCost />
          <p>A cut also leaves confounding behind, and one chosen because it gives the best p-value is a bias of its own (Royston and colleagues, 2006). Keep the measurement in the model. Use groups for the table that describes the people.</p>
        </>
      ),
    },
    {
      title: 'When the Effect Differs', depth: 'advanced',
      body: () => (
        <>
          <p>An <strong>Interaction</strong> term lets the effect of one variable depend on another:</p>
          <MathView block html={texd`\begin{aligned} \ln(\text{odds}) = {} & -4.0 + 0.5\,\text{smoker} \\ & + 0.4\,\text{diabetic} + 0.6\,\text{both} \end{aligned}`} />
          <p>"Both" is 1 for a diabetic who smokes, and 0 for everybody else.</p>
          <LessonTable numeric={[1, 2]} columns={['Odds ratio against neither', 'No diabetes', 'Diabetes']} rows={[['Does not smoke', '1', fixed(Math.exp(0.4), 2)], ['Smokes', fixed(Math.exp(0.5), 2), fixed(Math.exp(1.5), 2)]]} />
          <p>Smoking multiplies the odds by {fixed(Math.exp(0.5), 2)} in people without diabetes and by {fixed(Math.exp(1.1), 2)} in those with it. In such a model the coefficient "0.5" is the effect in people <em>without</em> diabetes, and not a general effect. Show the four figures, and test the interaction itself.</p>
        </>
      ),
    },
    {
      title: 'To Explain or to Predict?', depth: 'advanced',
      body: () => (
        <>
          <LessonTable columns={['', 'To explain', 'To predict']} rows={[
            ['Question', 'What does this one factor do?', 'Who will fall ill?'],
            ['Variables', 'Common causes, chosen from a diagram', 'Whatever predicts, and is known in time'],
            ['Judge it by', 'Freedom from confounding', 'Discrimination and calibration in new patients'],
            ['Never', 'Read every line of the table as an effect', 'Read the coefficients as causes'],
          ]} />
          <p>Choosing variables by their p-values serves neither aim. It throws out weak confounders and keeps lucky findings, and the intervals do not know that a choice was made (Heinze and colleagues, 2018). The "never" on the left is the <strong>Table 2 Fallacy</strong> (Westreich and Greenland, 2013).</p>
          <Check id="purpose" seed={4} />
        </>
      ),
    },
    {
      title: 'People in Groups, People Seen Twice', depth: 'advanced',
      body: () => (
        <>
          <p>Pupils of one school, eyes of one patient, visits of one mother: they resemble each other. An ordinary model takes every row for a new piece of evidence, and its intervals are too narrow. Bland and Altman (1994) warn that repeated measurements of a few people, thrown together, can look "significant" when there is no relation at all. Use a <strong>Mixed Model</strong>, or generalised estimating equations when there are many groups.</p>
          <Callout mark="In the tool"><p>The <ToolLink id="regression">regression tool</ToolLink> fits linear and logistic models, crude and adjusted, with their checks, and writes the results as sentences and a table. Cox models are in the <ToolLink id="survival">survival tool</ToolLink>.</p></Callout>
        </>
      ),
    },
  ],
});
