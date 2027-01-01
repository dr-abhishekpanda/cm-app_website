/* Lesson: costs and cost-effectiveness. The programmes and prices are invented. */
import { useState } from 'preact/hooks';
import { LOSS, WEIGHTS, WTP_INDIA, WTP_SOURCE, annuity, bestAt, frontier, fromSummary, percent, qalys, rupees, trialCE } from '../../engine/economics.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField } from '../../ui/core.jsx';
import { LinePlot } from '../../ui/plot.jsx';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { ECONOMICS } from '../practice/economics.js';

const R = (x) => rupees(x, true), range = (a, b, by) => Array.from({ length: Math.round((b - a) / by) + 1 }, (_, i) => a + i * by);

function Busy() {
  const [n, setN] = useState(3000);
  const fix = 600000, each = 80, cost = (x) => fix / x + each, xs = range(500, 12000, 100);
  return (
    <Explore title="A Quiet Clinic and a Busy One">
      <p>Staff, building and machines cost {R(fix)} a year, whoever comes. Each visit uses up {R(each)} of drugs and supplies.</p>
      <RangeField label="Visits in a year" value={n} min={500} max={12000} step={500} onInput={setN} show={count} />
      <LinePlot xs={xs} ys={xs.map(cost)} mark={{ x: n, y: cost(n), label: R(cost(n)) }} yMax={1400} yFmt={(v) => count(v)} xLabel="Visits in a year" label={`Cost of one visit in rupees: ${R(cost(n))} with ${count(n)} visits; it falls as more people come`} />
      <p>One visit costs <strong>{R(cost(n))}</strong>: {R(fix / n)} for what is there anyway, and {R(each)} for what it uses up. Never quote a unit cost without the number served.</p>
    </Explore>
  );
}

/** The cost-effectiveness plane: effect to the right, cost upwards, and the line of the threshold. */
function Plane({ de, dc, wtp, E = 0.4, C = 80000 }) {
  const X = (e) => 150 + (e / E) * 142, Y = (c) => 112 - (c / C) * 98, worth = de * wtp > dc, edge = Math.min(E, C / wtp), steep = edge < E;
  const end = (x, y, t, right) => <text class="tick" x={x} y={y} text-anchor={right ? 'end' : 'start'}>{t}</text>;
  return (
    <svg class="plot" viewBox="0 0 300 250" role="img" aria-label={`${fixed(Math.abs(de), 2)} QALYs ${de < 0 ? 'fewer' : 'more'} and ${R(Math.abs(dc))} ${dc < 0 ? 'less' : 'more'} for each patient: ${worth ? 'below' : 'above'} the line of ${R(wtp)} per QALY`} style="max-width:460px;margin:0 auto">
      <path d={`M${X(-edge)},${Y(-edge * wtp)}L${X(edge)},${Y(edge * wtp)}${steep ? `L${X(E)},${Y(C)}` : ''}L${X(E)},${Y(-C)}L${steep ? '' : `${X(-E)},${Y(-C)}L`}${X(-edge)},${Y(-edge * wtp)}Z`} fill="var(--ok-tint)" />
      <line class="axis" x1="8" x2="292" y1="112" y2="112" /><line class="axis" x1="150" x2="150" y1="14" y2="210" />
      <line x1={X(-edge)} y1={Y(-edge * wtp)} x2={X(edge)} y2={Y(edge * wtp)} stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4" />
      {end(8, 106, 'Less health')}{end(290, 106, 'More health', true)}{end(144, 24, 'Dearer', true)}{end(156, 207, 'Cheaper')}
      <circle cx={X(de)} cy={Y(dc)} r="6.5" fill={worth ? 'var(--primary)' : 'var(--accent)'} stroke="var(--card)" stroke-width="2" />
      <line x1="54" x2="82" y1="234" y2="234" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4" /><text class="tick" x="88" y="238">{R(wtp)} for one QALY</text>
    </svg>
  );
}
function Four() {
  const [dc, setDc] = useState(30000);
  const [de, setDe] = useState(0.2);
  const [wtp, setWtp] = useState(240000);
  const ratio = dc / de, worth = de * wtp > dc;
  const say = de === 0 && dc === 0 ? 'No difference at all.' : de >= 0 && dc <= 0 ? 'More health for no more money: take it. No ratio is needed.' : de <= 0 && dc >= 0 ? 'No more health, and no cheaper: leave it. No ratio is needed.'
    : de > 0 ? `Each extra QALY costs ${R(ratio)}. That is ${worth ? 'less' : 'more'} than the ${R(wtp)} that it is held to be worth, so the new treatment is ${worth ? 'good value' : 'too dear at this price'}.` : `It saves ${R(ratio)} for each QALY that is lost. ${worth ? 'That is more than a QALY is held to be worth: the money could do more good elsewhere.' : 'That is less than a QALY is held to be worth, so the saving does not pay for the loss.'}`;
  return (
    <Explore title="Where Does the New Treatment Lie?">
      <RangeField label="Extra cost for each patient" value={dc} min={-60000} max={80000} step={5000} onInput={setDc} show={R} />
      <RangeField label="Extra QALYs for each patient" value={de} min={-0.3} max={0.4} step={0.05} onInput={(v) => setDe(Math.round(v * 100) / 100)} show={(v) => `${v < -0.001 ? '−' : ''}${fixed(Math.abs(v), 2)}`} />
      <RangeField label="What one QALY is worth" value={wtp} min={100000} max={500000} step={20000} onInput={setWtp} show={R} />
      <Figure caption={`Shaded: worth its cost. The edges are at ${R(80000)} and 0.4 QALYs.`}><Plane de={de} dc={dc} wtp={wtp} /></Figure>
      <p>{say}</p>
    </Explore>
  );
}

function Later() {
  const [n, setN] = useState(10);
  const [r, setR] = useState(3);
  const A = 100000, now = A / (1 + r / 100) ** n, year = A / annuity(r / 100, n);
  return (
    <Explore title={`${R(A)}, Now or Later`}>
      <RangeField label="Years" value={n} min={1} max={30} onInput={setN} />
      <RangeField label="Discount rate" value={r} min={0} max={10} onInput={setR} show={(v) => `${v}%`} />
      <LessonTable numeric={[1]} columns={['', 'Worth']} rows={[[`A bill of ${R(A)} that falls due in ${n} ${n === 1 ? 'year' : 'years'}, today`, R(now)], [`A machine of ${R(A)} that lasts ${n} ${n === 1 ? 'year' : 'years'}, for each year`, R(year)], ['The same machine, if the price is simply divided', R(A / n)]]} />
      <p>{r === 0 ? 'Without discounting, money is worth the same whenever it is paid.' : `Discounting does not mean inflation. It says that ${R(A)} in hand could be put to use for ${n} ${n === 1 ? 'year' : 'years'}.`}</p>
    </Explore>
  );
}

function Area() {
  const [half, setHalf] = useState(0.7);
  const [end, setEnd] = useState(0.8);
  const t = [0, 6, 12], a = [0.5, half, end], b = [0.5, 0.55, 0.6], xs = range(0, 12, 0.5), at = (u) => xs.map((x) => (x <= 6 ? u[0] + ((u[1] - u[0]) * x) / 6 : u[1] + ((u[2] - u[1]) * (x - 6)) / 6)), qa = qalys(t, a), qb = qalys(t, b);
  return (
    <Explore title="The Year After a Knee Operation">
      <RangeField label="Quality of life after six months" value={half} min={0.3} max={1} step={0.05} onInput={setHalf} show={(v) => fixed(v, 2)} />
      <RangeField label="Quality of life after twelve months" value={end} min={0.3} max={1} step={0.05} onInput={setEnd} show={(v) => fixed(v, 2)} />
      <LinePlot xs={xs} ys={at(a)} name="Operation" others={[{ ys: at(b), label: 'Exercises' }]} yMax={1} yFmt={(v) => fixed(v, 2)} xLabel="Months" label={`Quality of life over a year: with the operation 0.5, ${fixed(half, 2)} and ${fixed(end, 2)}; with exercises 0.5, 0.55 and 0.60`} />
      <p>The area under the line is what counts: {fixed(qa, 2)} QALYs with the operation and {fixed(qb, 2)} with exercises. {Math.abs(qa - qb) < 0.005 ? 'No difference.' : `The operation ${qa > qb ? 'gains' : 'loses'} ${fixed(Math.abs(qa - qb), 2)} QALYs, as much as ${count(Math.round(365 * Math.abs(qa - qb)))} days in full health.`}</p>
    </Explore>
  );
}

const AGES = LOSS.find(([, ages]) => ages === '25 to 29'), PAIN = WEIGHTS.flatMap(([, xs]) => xs).find(([, name]) => name === 'Low back pain, moderate');
function Lost() {
  const [deaths, setDeaths] = useState(4);
  const [people, setPeople] = useState(3000);
  const yll = deaths * AGES[2], yld = people * PAIN[2], max = Math.max(yll, yld, 1), bar = (v, y, name, c) => <g><text class="lab" x="0" y={y + 11}>{name}</text><rect x="0" y={y + 17} width={(250 * v) / max} height="18" rx="3" fill={c} /><text class="lab" x={(250 * v) / max + 8} y={y + 31}>{count(Math.round(v))} DALYs</text></g>;
  return (
    <Explore title="Snakebite and Back Pain">
      <RangeField label="Snakebite: deaths at 25 to 29 in a year" value={deaths} min={0} max={20} onInput={setDeaths} />
      <RangeField label="Low back pain: people living with it" value={people} min={0} max={20000} step={500} onInput={setPeople} show={count} />
      <Figure><svg class="plot" viewBox="0 0 350 96" role="img" aria-label={`Snakebite ${count(Math.round(yll))} DALYs, low back pain ${count(Math.round(yld))} DALYs`} style="max-width:540px;margin:0 auto">{bar(yll, 0, 'Snakebite', 'var(--accent)')}{bar(yld, 50, 'Low back pain', 'var(--primary)')}</svg></Figure>
      <p>A death at this age costs {fixed(AGES[2], 1)} years, by the standard of WHO. A year with moderate back pain counts as {fixed(PAIN[2], 3)} of a year, by the weights of the Global Burden of Disease study. So one death weighs as much as {count(Math.round(AGES[2] / PAIN[2]))} people in pain for a year. Whether that is just is a question for us, and not for the formula.</p>
    </Explore>
  );
}

const WORDS = { first: 'The start', dominated: 'Out: dearer, and no better', extended: 'Out: a mix of its neighbours does better', same: 'The same as another' };
function Chain() {
  const [b, setB] = useState(260000);
  const [wtp, setWtp] = useState(200000);
  const f = frontier([{ i: 0, name: 'No programme', cost: 0, effect: 0 }, { i: 1, name: 'A: leaflets', cost: 80000, effect: 1 }, { i: 2, name: 'B: reminders', cost: b, effect: 2 }, { i: 3, name: 'C: home visits', cost: 480000, effect: 4 }]), best = bestAt(f, wtp);
  return (
    <Explore title="Four Ways to Remind">
      <p>Four programmes for the same 1,000 patients with hypertension.</p>
      <RangeField label="Cost of B" value={b} min={60000} max={480000} step={20000} onInput={setB} show={R} />
      <RangeField label="What one QALY is worth" value={wtp} min={20000} max={300000} step={20000} onInput={setWtp} show={R} />
      <LessonTable blocks columns={['Option', 'Cost', 'QALYs', 'Each extra QALY costs']} rows={f.rows.map((x) => [x === best ? <strong>{x.name}</strong> : x.name, R(x.cost), String(x.effect), x.status === 'next' ? `${R(x.icer)} (against ${x.from.split(':')[0]})` : WORDS[x.status]])} />
      <p>At {R(wtp)} per QALY the best buy is <strong>{best.name}</strong>. Go up the list as long as the next step costs less than a QALY is worth.</p>
    </Explore>
  );
}

function Sure() {
  const [n, setN] = useState(100);
  const [wtp, setWtp] = useState(240000);
  const r = trialCE(fromSummary({ n, mc: 48000, sc: 40000, me: 0.72, se: 0.35, r: 0 }), fromSummary({ n, mc: 30000, sc: 30000, me: 0.6, se: 0.35, r: 0 })), xs = range(0, 500000, 10000);
  return (
    <Explore title="How Likely Is It Worth Its Cost?">
      <p>In a trial the new treatment costs {R(r.dc)} more and gains {fixed(r.de, 2)} QALYs: {R(r.icer)} for each.</p>
      <RangeField label="Patients in each group" value={n} min={20} max={600} step={20} onInput={setN} />
      <RangeField label="What one QALY is worth" value={wtp} min={0} max={500000} step={20000} onInput={setWtp} show={R} />
      <LinePlot xs={xs.map((x) => x / 1e5)} ys={xs.map((x) => r.net(x).p)} mark={{ x: wtp / 1e5, y: r.net(wtp).p, label: percent(r.net(wtp).p) }} yMax={1} xLabel="Worth of one QALY, in lakh rupees" label={`Acceptability curve: at ${R(wtp)} per QALY the new treatment is worth its cost with a probability of ${percent(r.net(wtp).p)}`} />
      <p>At {R(wtp)} per QALY the new treatment is the better buy with a probability of <strong>{percent(r.net(wtp).p)}</strong>. The 95% interval of the ratio {r.limits ? `runs from ${r.limits[0] < 0 ? 'below zero' : R(r.limits[0])} to ${R(r.limits[1])}` : 'has no end, because the trial cannot even say for certain that there is a gain'}.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'economics', stage: 'analyse', bank: ECONOMICS, title: 'Costs and Cost-Effectiveness',
  lede: 'Money spent on one thing cannot be spent on another. Ask what it buys.',
  refs: ['sharma2023', 'cheers2022', 'prinja2016', 'chsi2020', 'dhrArise2026', 'chugh2026', 'paulden2020', 'stinnett1998', 'devleesschauwer2014b', 'whoGhe2026', 'salomon2015', 'manca2005', 'jyani2022', 'jyani2023', 'willan1996', 'briggs1997', 'fenwick2005'],
  sections: [
    { title: 'What Does It Cost?', body: () => <Busy /> },
    {
      title: 'What to Count',
      body: () => (
        <>
          <LessonTable columns={['Cost', 'Examples', 'Often forgotten']} rows={[
            ['Staff', 'Doctors, nurses, drivers', 'The hours that they give beside other work. Staff made up 53% of the cost of primary health centres in north India (Prinja and colleagues, 2016)'],
            ['Supplies', 'Drugs, kits, forms', 'What is wasted or expires'],
            ['Buildings and equipment', 'Rooms, machines, training', 'Gifts, and what was paid for long ago'],
            ['Overheads', 'Electricity, rent, administration', 'The share of a large hospital'],
            ['What patients pay', 'Fares, food, medicines from outside', 'Lost wages'],
          ]} />
          <p>Say whose costs you count. The Indian reference case asks for two views: the health system alone, and the health system together with the patients (Sharma and colleagues, 2023).</p>
          <Check id="gift" seed={1} />
        </>
      ),
    },
    {
      title: 'What Does More Money Buy?',
      body: () => (
        <>
          <Steps lines={['Extra cost: ₹ 9,00,000 − ₹ 6,00,000 = ₹ 3,00,000', 'Extra cases of tuberculosis found: 110 − 50 = 60', 'Each extra case costs ₹ 3,00,000 ÷ 60 = ₹ 5,000']} />
          <p>This is the <strong>Incremental Cost-Effectiveness Ratio (ICER)</strong>: two differences, against what is done now. An average cost for each case would hide that the first 50 were found without the new programme.</p>
          <Check id="icer" seed={5} />
        </>
      ),
    },
    {
      title: 'Four Kinds of Study',
      body: () => (
        <LessonTable columns={['Study', 'Effect', 'Good for']} rows={[
          ['Cost analysis', 'None', 'Budgets, and packages'],
          ['Cost-effectiveness', 'Cases found, lives saved', 'Two ways to the same goal'],
          ['Cost-utility', 'QALYs or DALYs', 'Comparing care for different diseases'],
          ['Cost-benefit', 'Rupees', 'Health against roads or schools. It puts a price on life, and many object'],
        ]} />
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>"The staff are paid anyway."</li>
          <li>Dividing the whole cost by the whole effect, and calling it an ICER.</li>
          <li>Comparing with no treatment, when there is one.</li>
          <li>Reporting a negative ICER without the two differences.</li>
          <li>Taking "cost-effective" for "cheap", or for "we can afford it".</li>
        </ul>
      ),
    },
    { title: 'Now or Later', depth: 'intermediate', body: () => (<><Later /><p>In India 3% a year is usual, for costs and for health effects, with 0% to 5% in the sensitivity analysis (Sharma and colleagues, 2023). For a vaccine that prevents cancer after thirty years, this choice can decide everything.</p></>) },
    { title: 'Years of Full Health: QALYs', depth: 'intermediate', body: () => (<><Area /><p>The quality of life comes from a questionnaire such as the EQ-5D-5L, turned into one number by the values of the people of the country. India has had its own set of values since 2022 (Jyani and colleagues, 2022).</p></>) },
    { title: 'Years Lost: DALYs', depth: 'intermediate', body: () => (<><p>A DALY looks from the other side: health that was lost. <strong>DALYs = Years of Life Lost + Years Lived with Disability.</strong></p><Lost /><Check id="daly" seed={3} /></>) },
    {
      title: 'Is It Worth It?', depth: 'intermediate',
      body: () => (
        <>
          <Four />
          <p>Who says what a QALY is worth? India's national threshold study recommends one GDP per head, about <strong>{rupees(WTP_INDIA)}</strong>, as the base ({WTP_SOURCE}). Name your threshold and its year, and show the result for others.</p>
          <p>Instead of a ratio you can report the <strong>Net Monetary Benefit</strong>: extra QALYs × the worth of one, less the extra cost. Above zero means worth it. It can be averaged, adjusted and given a confidence interval, which is awkward with a ratio (Stinnett and Mullahy, 1998).</p>
          <Check id="net-benefit" seed={2} />
        </>
      ),
    },
    { title: 'Several Options at Once', depth: 'advanced', body: () => (<><Chain /><p>Move the cost of B. When it is dearer than C and does less, it is <strong>dominated</strong>. Before that comes a stretch where B is neither dearer nor worse than both others, and is still never the best buy. This is <strong>extended dominance</strong>.</p></>) },
    {
      title: 'How Sure Are We?', depth: 'advanced',
      body: () => (
        <>
          <Sure />
          <p>Costs are skewed, and the ratio of two uncertain differences has no simple standard error. Use Fieller's method or a bootstrap (Willan and O'Brien, 1996; Briggs and colleagues, 1997). For a model, draw all inputs at random many times: a <strong>probabilistic sensitivity analysis</strong>.</p>
          <p>If the quality of life differs at the start, adjust for it (Manca and colleagues, 2005). It works like the adjustment for a baseline value in the lesson on <LessonLink id="regression">regression</LessonLink>.</p>
        </>
      ),
    },
    {
      title: 'Good Value, and Still Too Dear', depth: 'advanced',
      body: () => (
        <>
          <p>Cost-effectiveness looks at one patient. The ministry has to pay for all of them. A <strong>Budget Impact Analysis</strong> says how the bill changes each year: people with the disease × the share who will get the new treatment × the extra cost, less what is saved elsewhere.</p>
          <Check id="budget" seed={4} />
          <Callout mark="In the tool"><p>The <ToolLink id="economics">cost tool</ToolLink> adds up the cost of a service, compares up to eight options, analyses costs and effects from a trial, works out DALYs and QALYs, and writes the methods and the checklist of CHEERS 2022.</p></Callout>
        </>
      ),
    },
  ],
});
