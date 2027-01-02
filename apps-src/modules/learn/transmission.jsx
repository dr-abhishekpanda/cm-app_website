/* Lesson: how infections spread, and what stops them. The chain of infection, the times between, attack rates at home, the reproduction
 * number, herd immunity, carriers, elimination and eradication, the model of an epidemic, growth, and cases that infect many. */
import { useState } from 'preact/hooks';
import { DISEASES, diseaseOf, lastDay, numberWords } from '../../engine/diseases.js';
import { chanceOfNone, contactRates, epidemic, finalSize, herdThreshold, numberFromGrowth } from '../../engine/transmission.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, MathView, RangeField, Seg, SelectField } from '../../ui/core.jsx';
import { LinePlot, PercentBars, axisTop } from '../../ui/plot.jsx';
import { texd } from '../../ui/tex.js';
import { lessonOf, Explore, Figure, LessonTable, Steps, Check, ToolLink, LessonLink } from './page.jsx';
import { TRANSMISSION } from '../practice/transmission.js';

const pct = (x, k = 0) => `${fixed(100 * x, k)}%`;

const LINKS = ['Where the germ lives', 'How it gets out', 'How it travels', 'How it gets in', 'Who falls ill'];
/** One chain for each disease: the five links, and where to break it: { number of the link: how }. */
const CHAINS = [
  { id: 'typhoid', name: 'Typhoid', links: ['In people: patients, and carriers who feel well', 'With stool and urine', 'In water and food, and on hands', 'By the mouth', 'Mostly children and young adults'], weak: { 2: 'Safe water, latrines, clean hands. Nobody who carries it cooks for others.' }, say: 'The way is the weak link. Treating patients alone never ended typhoid in a town whose water pipe ran through a drain. A vaccine protects the person in the meantime.' },
  { id: 'dengue', name: 'Dengue', links: ['In people, many of them without a complaint', 'In the blood that a mosquito sucks', 'In Aedes mosquitoes, which bite by day', 'Through the skin, with the next bite', 'Anybody who has not had this type of the virus'], weak: { 2: 'Once a week, empty or cover everything that holds water around the house.' }, say: 'The mosquito is the weak link, and it breeds at home. A net over the patient, by day as well, keeps the next mosquito from picking up the virus.' },
  { id: 'measles', name: 'Measles', links: ['In people with measles, and nowhere else', 'With breath and cough, days before the rash', 'In the air of a room', 'Through the nose and the eyes', 'Nearly everybody who is not immune'], weak: { 4: 'Two doses of vaccine for every child.' }, say: 'The person is the weak link. By the time a rash shows who is ill, the class has breathed the same air for days.' },
  { id: 'tb', name: 'Tuberculosis', links: ['In people, most of whom never fall ill', 'With the cough of a patient', 'In the air, for hours in a closed room', 'Into the lungs', 'Few of those infected; more of those who are undernourished, or have HIV or diabetes'], weak: { 0: 'Find patients early, and treat them to the end.', 4: 'Food, and preventive treatment for the family.' }, say: 'The source is the weak link: a patient on the right medicines soon stops infecting others. In Jharkhand food for the family lowered new tuberculosis at home by 39% (Bhargava and colleagues, 2023).' },
  { id: 'rabies', name: 'Rabies', links: ['In dogs, in India, and in other mammals', 'With the saliva', 'With a bite, or a lick on broken skin', 'Through the wound', 'Anybody; and nearly everybody who falls ill dies'], weak: { 0: 'Vaccinate the dogs: 70 of every 100.', 3: 'Wash the wound with soap and water for 15 minutes, and begin the vaccine that day.' }, say: 'This chain breaks in two places. Vaccinated dogs protect a whole town. After a bite, washing and the vaccine, with immunoglobulin for a deep wound, still stop the virus on its way.' },
  { id: 'leptospirosis', name: 'Leptospirosis', links: ['In the kidneys of rats, cattle and other animals', 'With their urine', 'In flood water and mud', 'Through cuts in the skin, the eyes and the mouth', 'People who work in wet fields and drains'], weak: { 2: 'Boots and gloves; drains that run; no food for rats near the house.' }, say: 'The way is the weak link. One patient hardly ever infects another, so isolating the patient achieves nothing.' },
];
function ChainExplore() {
  const [id, setId] = useState('typhoid');
  const c = CHAINS.find((x) => x.id === id);
  return (
    <Explore title="Break the Chain">
      <SelectField label="Disease" value={id} onChange={setId} options={CHAINS.map((x) => ({ value: x.id, label: x.name }))} />
      <ol class="chain">{LINKS.map((l, i) => <li class={c.weak[i] ? 'weak' : undefined}><strong>{l}</strong>{c.links[i]}{c.weak[i] ? <em>Break it here. {c.weak[i]}</em> : null}</li>)}</ol>
      <p>{c.say}</p>
    </Explore>
  );
}

/** Two patients with measles: the incubation period of each, and the serial interval between them. Days from the sources of engine/diseases.js. */
function TimesFigure() {
  const m = diseaseOf('measles'), inc = m.inc.mid, gap = m.gap.mean, bIn = gap, bOn = inc + gap;
  const X = (d) => 16 + (d / 27) * 308;
  const row = (y, name, from, on) => (
    <g>
      <text class="lab" x={X(from) + (from ? 8 : 0)} y={y - 11}>{name}</text>
      <line x1={X(from)} x2={X(on)} y1={y} y2={y} stroke="var(--line)" stroke-width="8" /><line x1={X(on)} x2={X(on + 2.6)} y1={y} y2={y} stroke="var(--accent)" stroke-width="8" />
      <circle cx={X(from)} cy={y} r="5" fill="var(--primary)" />
    </g>
  );
  return (
    <svg class="plot" viewBox="0 0 340 168" role="img" aria-label={`The first patient is infected on day 0 and falls ill after ${inc} days. The second is infected on day ${fixed(bIn, 1)} and falls ill on day ${fixed(bOn, 1)}.`} style="max-width:520px;margin:0 auto">
      {row(34, 'First patient: incubation period', 0, inc)}{row(126, 'Second patient', bIn, bOn)}
      <line x1={X(bIn)} x2={X(bIn)} y1="40" y2="120" stroke="var(--primary)" stroke-width="1.5" stroke-dasharray="4 3" />
      <path d={`M${X(inc)},46V80H${X(bOn)}V118`} fill="none" stroke="var(--ink-soft)" stroke-width="1.2" />
      <text class="lab" x={(X(inc) + X(bOn)) / 2} y="74" text-anchor="middle">serial interval</text>
      {[0, 7, 14, 21].map((d) => <text class="tick" x={X(d)} y="160" text-anchor="middle">{d}</text>)}<text class="tick" x={X(25.4)} y="160" text-anchor="middle">days</text>
    </svg>
  );
}

const NIPAH = [{ name: 'Wife or husband', cases: 8, contacts: 56 }, { name: 'Other family', cases: 7, contacts: 547 }, { name: 'Other contacts', cases: 18, contacts: 1996 }];
function AtHome() {
  const r = contactRates(NIPAH);
  return <Figure caption="Nipah in Bangladesh, 2001 to 2014: contacts who were infected, with 95% CI (Nikolay and colleagues, 2019)."><PercentBars max={40} items={r.map((g) => ({ label: g.name, pct: 100 * g.rate, ci: g.ci.map((v) => 100 * v) }))} label={r.map((g) => `${g.name} ${pct(g.rate, 1)}`).join(', ')} /></Figure>;
}

function Generations() {
  const [r0, setR0] = useState(2), [immune, setImmune] = useState(0);
  const R = r0 * (1 - immune / 100), rows = Array.from({ length: 6 }, (_, g) => R ** g), say = (x) => (x >= 10 || Math.abs(x - Math.round(x)) < 0.005 ? count(Math.round(x)) : fixed(x, x < 0.095 ? 2 : 1));
  return (
    <Explore title="One Case, Five Generations">
      <RangeField label="People infected by one case, with nobody immune (R₀)" value={r0} min={1} max={16} step={0.5} onInput={setR0} show={(v) => fixed(v, 1)} />
      <RangeField label="People who are immune" value={immune} min={0} max={95} step={5} onInput={setImmune} show={(v) => `${v}%`} />
      <div class="gens" role="img" aria-label={`Cases in each generation: ${rows.map(say).join(', ')}`}>
        {rows.map((n, g) => <div><span>{g ? `Generation ${g}` : 'First case'}</span><span class="dots">{Array.from({ length: Math.min(60, Math.round(n)) }, () => <i />)}{n > 60 ? <span>…</span> : null}</span><span class="num">{say(n)}</span></div>)}
      </div>
      <p>Each case infects <strong>{fixed(R, 2)}</strong> others. {R > 1.005 ? `The outbreak grows. It would stop growing with ${pct(herdThreshold(r0))} immune.` : R > 0.995 ? 'The disease neither grows nor dies out.' : 'The outbreak dies out by itself.'}</p>
    </Explore>
  );
}

const needed = (r) => (r.mid !== undefined ? pct(herdThreshold(r.mid)) : r.lo !== undefined ? `${pct(herdThreshold(r.lo))} to ${pct(herdThreshold(r.hi))}` : `below ${pct(herdThreshold(r.hi))}`);

function TownEpidemic() {
  const [r0, setR0] = useState(2.5), [cut, setCut] = useState(40), [to, setTo] = useState('stay');
  const base = { n: 10000, r0, latent: 2, infectious: 5, seeds: 5 }, free = epidemic(base), held = epidemic({ ...base, measure: { from: 20, ...(to === 'stay' ? {} : { to: 60 }), cut: cut / 100 } });
  const n = Math.min(240, Math.max(free.cases.length, held.cases.length)), xs = Array.from({ length: n }, (_, i) => i), ys = (c) => xs.map((i) => c[i] ?? 0), top = axisTop(Math.max(free.peak.n, held.peak.n));
  return (
    <Explore title="A Town of 10,000 People">
      <RangeField label="R₀" value={r0} min={1.2} max={6} step={0.1} onInput={setR0} show={(v) => fixed(v, 1)} />
      <RangeField label="From day 20 on, contacts are fewer by" value={cut} min={0} max={80} step={5} onInput={setCut} show={(v) => `${v}%`} />
      <Seg label="The measure" value={to} onChange={setTo} options={[{ value: 'stay', label: 'Is kept' }, { value: 'end', label: 'Ends on day 60' }]} />
      <Figure caption="New infections a day."><LinePlot xs={xs} ys={ys(free.cases)} name="Nothing is done" others={[{ ys: ys(held.cases), label: 'With fewer contacts' }]} yMax={top} yFmt={(v) => count(Math.round(v))} xLabel="Day" label={`New infections a day: at most ${count(Math.round(free.peak.n))} if nothing is done, at most ${count(Math.round(held.peak.n))} with fewer contacts`} /></Figure>
      <p>If nothing is done, {pct(free.share)} are infected, and the worst day brings {count(Math.round(free.peak.n))} new infections. With fewer contacts it is {pct(held.share)}, and {count(Math.round(held.peak.n))} on the worst day.{to === 'end' && held.share > 0.9 * free.share && cut >= 20 ? ' The measure ended too early: enough people were left to infect, and the epidemic went on.' : ''}</p>
      <p class="small">For no disease in particular: 2 days until a person infects others, then 5 days of infecting them.</p>
    </Explore>
  );
}

function Speed() {
  const T = 4, r = Math.LN2 / T, R = numberFromGrowth(r, 2, 5);
  return (
    <Steps lines={[`Doubling every ${T} days: r = 0.693 ÷ ${T} = ${fixed(r, 3)}, or ${pct(Math.exp(r) - 1)} more each day`, 'Time until a person infects others: 2 days; infecting them: 5 days', `R = (1 + ${fixed(r, 3)} × 2) × (1 + ${fixed(r, 3)} × 5) = ${fixed(R, 1)}`, `Halving instead of doubling in ${T} days: R = ${fixed(numberFromGrowth(-r, 2, 5), 1)}`]} />
  );
}

function FewInfectMany() {
  const [k, setK] = useState('0.1'), [seeds, setSeeds] = useState(1);
  const R = 2.5, q = chanceOfNone(R, seeds, k === 'same' ? Infinity : Number(k));
  return (
    <Explore title="Will It Take Off?">
      <p>In a town where nobody is immune each case infects 2.5 others on average. How unequal are the cases?</p>
      <Seg label="Cases differ" value={k} onChange={setK} options={[{ value: 'same', label: 'Hardly' }, { value: '1', label: 'Somewhat' }, { value: '0.1', label: 'Greatly' }]} />
      <RangeField label="Infected travellers who arrive" value={seeds} min={1} max={20} onInput={setSeeds} />
      <p><strong>{pct(1 - q)}</strong> is the chance of a large outbreak. {k === '0.1' ? 'Most cases infect nobody, and a few infect ten or more. Most arrivals come to nothing, and when one does catch on it goes fast.' : k === 'same' ? 'Almost every case infects somebody, so nearly any arrival starts an outbreak.' : 'Some cases infect nobody, and some infect several.'}</p>
      <p class="small">A negative binomial distribution with k = {k === 'same' ? '∞' : k}. The smaller k, the more unequal the cases. For SARS in 2003 it was about 0.16 (Lloyd-Smith and colleagues, 2005).</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'transmission', stage: 'analyse', bank: TRANSMISSION, title: 'How Infections Spread, and What Stops Them',
  lede: 'Every infection needs a place to live, a way to travel and somebody who is not immune. Find the weakest of these, and you know what to do.',
  refs: ['fine1993', 'fine2011', 'dowdle1998', 'guerra2017', 'vink2014', 'lessler2009', 'aggarwal1994', 'nikolay2019', 'arunkumar2019', 'coleman1996', 'whoRabies2018', 'ma2018', 'xu2023', 'bhargava2023', 'seaPolio2014', 'tetanusIndia2015', 'pandey2025', 'kermack1927', 'wallinga2007', 'lloydSmith2005'],
  sections: [
    {
      title: 'A Chain With Weak Links',
      body: () => (
        <>
          <p>An infection needs a place to live, a way out of it, a way to travel, a way in, and somebody who is not immune. Take away one of the five, and it stops. Which one is easiest to take away differs from disease to disease.</p>
          <ChainExplore />
          <p>In the end there are three places to act. The <strong>Source</strong>: find patients, treat them, keep them apart, vaccinate the dogs. The <strong>Way</strong>: water, latrines, mosquitoes, fresh air. The <strong>Person</strong>: vaccines, nets, food, medicines that prevent.</p>
          <Check id="link" seed={3} />
        </>
      ),
    },
    {
      title: 'How Long Between?',
      body: () => (
        <>
          <p>The <strong>Incubation Period</strong> runs from the infection to the first symptom. The <strong>Serial Interval</strong> runs from the first symptom of one patient to the first symptom of the next.</p>
          <Figure caption="Measles, in round figures. The second patient (lower line) was infected before the first one fell ill."><TimesFigure /></Figure>
          <p>Three uses come up in every outbreak:</p>
          <ul>
            <li><strong>To find the day of infection.</strong> Count back from the first patient by the shortest incubation period, and from the middle of the outbreak by the usual one. The <ToolLink id="outbreak">outbreak tool</ToolLink> does it for you.</li>
            <li><strong>To know how long to watch.</strong> A contact who is still well when the longest incubation period is over is safe. For Nipah in Kerala that was {lastDay(diseaseOf('nipah'))} days. For hepatitis E it is two months.</li>
            <li><strong>To find out who infected whom.</strong> In Kanpur in 1991, 22 people fell ill within two weeks of the first patient in their family. Hepatitis E takes longer than that. They had not caught it at home: all had drunk the same water (Aggarwal and Naik, 1994).</li>
          </ul>
          <Check id="watch" seed={2} />
        </>
      ),
    },
    {
      title: 'Who Catches It at Home?',
      body: () => (
        <>
          <p>The <strong>Secondary Attack Rate</strong> says how easily a disease passes from one person to those around. Count the contacts who were not immune, and those of them who fall ill within the longest incubation period:</p>
          <Steps lines={['A family of 7. One child brings measles home, and two others have been vaccinated.', 'Who could catch it: 7 − 1 − 2 = 4', 'Who does, within the next three weeks: 3', `Secondary attack rate: 3 ÷ 4 = ${pct(3 / 4)}`]} />
          <p>Leave the first patient out, above and below the line. He or she did not catch it at home.</p>
          <p>Compare groups of contacts, and the rate shows how a disease travels. Nipah struck the husband or wife far more often than the rest of the family:</p>
          <AtHome />
          <p>The risk rose with the hours spent beside the patient, and with contact with body fluids. Whoever nurses a patient needs gloves and a mask first.</p>
          <Check id="sar" seed={4} />
        </>
      ),
    },
    {
      title: 'One Case Infects How Many?',
      body: () => (
        <>
          <p>The basic reproduction number, <strong>R₀</strong>, is the number of people whom one case infects when nobody is immune. As people become immune it falls to the effective number, <strong>R</strong>. Everything depends on whether R is above 1 or below it.</p>
          <Generations />
          <p>R₀ belongs to a germ in a place, and not to the germ alone. For measles one reads 12 to 18, and careful estimates run from 3.7 to 203 (Guerra and colleagues, 2017). For tuberculosis they run from {numberWords(diseaseOf('tb').r).replace(' to ', ' in the Netherlands to ')} in China (Ma and colleagues, 2018).</p>
          <Check id="r" seed={2} />
        </>
      ),
    },
    {
      title: 'When Enough People Are Immune',
      body: () => (
        <>
          <p>Once each case infects less than one other person, the disease dies out, and those who are not immune are protected too. The share that has to be immune is 1 − 1 ÷ R₀:</p>
          <LessonTable columns={['Disease', 'R₀', 'Immune share needed']} numeric={[1, 2]} rows={DISEASES.filter((d) => d.vaccine).map((d) => [d.name, numberWords(d.r), needed(d.r)])} />
          <p>No neighbour can protect you from tetanus. The germ comes from the soil and not from people, so everybody needs the vaccine. In rabies the herd is the dogs: four outbreaks had an R₀ of 1.6 to 2.3, which asks for 39% to 57% immune (Coleman and Dye, 1996). The WHO asks for 70%, and so leaves a margin.</p>
          <p>The formula takes it that people mix evenly. They do not. The <LessonLink id="vaccines">lesson on vaccines</LessonLink> shows what follows from that, and what coverage a vaccine needs when it protects only some of those who get it.</p>
          <Check id="no-herd" seed={1} />
        </>
      ),
    },
    {
      title: 'People Who Spread It Without Knowing',
      body: () => (
        <>
          <p>A <strong>Carrier</strong> harbours the germ and passes it on without being ill.</p>
          <LessonTable columns={['Carrier', 'When', 'For example']} rows={[['Incubatory', 'Before falling ill', 'COVID-19, measles, hepatitis A'], ['Convalescent', 'After getting well, for weeks', 'Typhoid, cholera, diphtheria'], ['Chronic', 'For months or years', 'Typhoid, hepatitis B'], ['Healthy', 'Never ill at all', 'Polio, cholera, meningococcal disease']]} />
          <p>Carriers decide what isolation can do. With the Omicron variant of COVID-19 symptoms took {diseaseOf('covid').inc.mid} days to come, and the next person fell ill {diseaseOf('covid').gap.mean} days after the first. People who waited for symptoms had passed it on already.</p>
          <p>Nipah is the opposite. Of 1,863 contacts without symptoms in Bangladesh none had been infected. Where only the ill infect others, keeping them apart and protecting those who nurse them can end an outbreak, as it did in Kerala in 2018.</p>
          <Check id="carrier" seed={3} />
        </>
      ),
    },
    {
      title: 'Control, Elimination, Eradication',
      body: () => (
        <>
          <p>These words are promises, and each promises something else (Dowdle, 1998):</p>
          <LessonTable columns={['Word', 'It promises', 'For example']} rows={[
            ['Control', 'Fewer cases, down to what a place can accept. The work goes on.', 'Diarrhoea, dengue'],
            ['Elimination of a disease', 'No more cases in an area. The germ may still be there, and the work goes on.', 'Tetanus of the newborn'],
            ['Elimination of an infection', 'No more infections in an area. The work goes on, because the germ can come back.', 'Wild polio in India: the last case in January 2011, and certified with the region in March 2014'],
            ['Eradication', 'No infection anywhere in the world. The work can stop.', 'Smallpox'],
          ]} />
          <p>Programmes also speak of <strong>Elimination as a Public Health Problem</strong>. It means a low number, and not zero. For kala-azar the number is less than 1 case in 10,000 people a year in every block. India got there in 2023 (Pandey and colleagues, 2025). For tetanus of the newborn it is less than 1 in 1,000 live births in every district, and India got there in 2015.</p>
          <p>Only some diseases can be eradicated at all. The germ must need people to live, and there must be a tool that works and a test that finds the last cases. Rabies fails on the first count, and tetanus too.</p>
          <Check id="goal" seed={5} />
        </>
      ),
    },
    {
      title: 'An Epidemic Ends Before Everybody Has Had It', depth: 'intermediate',
      body: () => (
        <>
          <p>Each case leaves fewer people to infect. When so many are immune that R falls to 1, new cases begin to fall. Those who are ill by then still infect others, and the epidemic runs on past the threshold. With an R₀ of 2 the turning point comes at {pct(herdThreshold(2))}, and {pct(finalSize(2))} are infected in the end.</p>
          <TownEpidemic />
          <p>Fewer contacts do three things: the peak comes later, it is lower, and fewer are infected in all. The first two give hospitals time and beds. Your own numbers go into the <ToolLink id="transmission" preset={{ tab: 'epidemic' }}>tool for epidemics</ToolLink>, with beds.</p>
          <Check id="bend" seed={2} />
        </>
      ),
    },
    {
      title: 'Reading the Speed', depth: 'intermediate',
      body: () => (
        <>
          <p>At the beginning of an epidemic cases grow by the same share every day. Three numbers say the same thing in different ways: the growth rate r, the doubling time, and R. To get from the speed to R one has to know how long the steps take:</p>
          <MathView block html={texd`R = (1 + r \times T_{latent})(1 + r \times T_{infectious})`} />
          <Speed />
          <p>The same speed can therefore come from a high R with slow steps, or from a low R with fast ones. The formula holds for a model in which both times vary in the simplest way (Wallinga and Lipsitch, 2007). With other times it gives other numbers, so report r and the doubling time as well. They come from the data alone.</p>
          <Check id="doubling" seed={3} />
        </>
      ),
    },
    {
      title: 'When a Few Infect Many', depth: 'advanced',
      body: () => (
        <>
          <p>An R of 2.5 is an average. It can hide ten cases of whom nine infect nobody and one infects 25.</p>
          <FewInfectMany />
          <p>Such diseases are open to attack where they are strong. Find the events: the wedding, the choir, the crowded ward. Asking where a patient <em>caught</em> it finds them better than asking whom he has met since.</p>
        </>
      ),
    },
    {
      title: 'What the Simple Model Leaves Out', depth: 'advanced',
      body: () => (
        <>
          <ul>
            <li><strong>Who meets whom.</strong> Children meet children, and a hamlet keeps to itself. Coverage of 95% in the district and 40% in one hamlet means an outbreak in the hamlet.</li>
            <li><strong>Behaviour.</strong> People stay at home when they are afraid, whatever the rule says. A model with fixed contacts makes the peak too high.</li>
            <li><strong>Immunity that fades</strong>, births and arrivals. They bring an infection back, and a closed model cannot.</li>
            <li><strong>Cases that are never found.</strong> They bend every number that is fitted to reports.</li>
          </ul>
          <p>Kermack and McKendrick saw the main thing in 1927: an epidemic ends before the last susceptible person is infected. Use a model to compare two plans under the same assumptions. Do not use it to say how many will be ill on the first of June.</p>
          <Callout mark="When you report one"><p>Give the values you put in, where each came from, and what happens at the ends of their ranges. A single curve without them is an opinion.</p></Callout>
          <Check id="takes-off" seed={2} />
        </>
      ),
    },
  ],
});
