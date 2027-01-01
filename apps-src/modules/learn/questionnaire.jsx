/* Lesson: questionnaires. Items, answers and numbers are invented. */
import { useState } from 'preact/hooks';
import { ADAPTATION, cviItem } from '../../engine/questionnaire.js';
import { mulberry32 } from '../../engine/random.js';
import { fixed } from '../../engine/format.js';
import { Callout, RangeField } from '../../ui/core.jsx';
import { lessonOf, Explore, Figure, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { QUESTIONNAIRE } from '../practice/questionnaire.js';

const BAD = [
  ['Are the staff friendly and competent?', 'Two questions in one. Whoever finds them friendly only is stuck.', 'Two questions: "How did the staff treat you?" and "Did they answer your questions?"'],
  ['Don\'t you think that every mother should breastfeed?', 'It leads. Who would say no?', '"What has your baby been given to drink or eat since yesterday morning?"'],
  ['Do you often have headaches?', 'Vague. "Often" is every day for one, and twice a year for another.', '"On how many of the last 30 days did you have a headache?"'],
  ['Have you had dyspnoea on exertion?', 'Hard words.', '"Do you get out of breath when you climb a hill or carry water?"'],
  ['Is it untrue that you never miss a dose?', 'Two negatives. Nobody knows what "no" means here.', '"On how many of the last seven days did you forget your tablet?"'],
  ['What do you earn?', 'In a month or a year? You or the family? In money, or also in rice?', '"In the last 12 months, how much money did all members of this household earn together, from work, sales, pensions and help?"'],
];
function WhatIsWrong() {
  const [k, setK] = useState(0);
  const [seen, setSeen] = useState(false);
  const [q, fault, good] = BAD[k], go = (i) => { setK((i + BAD.length) % BAD.length); setSeen(false); };
  return (
    <Explore title="What Is Wrong With It?">
      <p class="asked">"{q}"</p>
      {seen ? <><p><strong>{fault}</strong></p><p>Better: {good}</p></> : <p class="small">Say it aloud before you look.</p>}
      <div class="btn-row">{seen ? null : <button type="button" class="btn primary small" onClick={() => setSeen(true)}>Show</button>}<button type="button" class="btn ghost small" onClick={() => go(k + 1)}>Next question ({k + 1} of {BAD.length})</button></div>
    </Explore>
  );
}

function Experts() {
  const [n, setN] = useState(8);
  const [a, setA] = useState(6);
  const A = Math.min(a, n), r = cviItem(A, n);
  return (
    <Explore title="Do the Experts Agree?">
      <RangeField label="Experts" value={n} min={3} max={12} onInput={setN} />
      <RangeField label="Of these, who call the item relevant (3 or 4 of 4)" value={A} min={0} max={n} onInput={setA} />
      <p>The index of the item is {A} ÷ {n} = <strong>{fixed(r.icvi, 2)}</strong>. {r.keep ? 'It may stay (0.78 or more).' : 'Below 0.78: read what the experts wrote, and change the item or drop it.'}</p>
      <p class="small">With few experts some of the agreement is luck. Without it {r.kstar <= 0 ? 'nothing is left.' : <>{fixed(r.kstar, 2)} is left. Polit and colleagues (2007) call this {r.rating.toLowerCase()}{!r.keep && r.kstar >= 0.6 ? '. Two rules, two answers: read the comments of the experts before you decide' : ''}.</>}</p>
    </Explore>
  );
}

function Archery() {
  const [bias, setBias] = useState(0);
  const [spread, setSpread] = useState(3);
  const r = mulberry32(11), pts = Array.from({ length: 12 }, () => { const u = Math.sqrt(-2 * Math.log(1 - r())), v = 2 * Math.PI * r(); return [u * Math.cos(v), u * Math.sin(v)]; });
  const off = bias >= 4, loose = spread >= 5;
  return (
    <Explore title="Twelve Arrows">
      <RangeField label="All arrows pulled to one side (systematic error)" value={bias} min={0} max={10} onInput={setBias} />
      <RangeField label="A shaking hand (random error)" value={spread} min={1} max={10} onInput={setSpread} />
      <Figure>
        <svg class="plot" viewBox="0 0 240 180" role="img" aria-label={`Twelve arrows, ${off ? 'off the centre' : 'around the centre'} and ${loose ? 'widely spread' : 'close together'}`} style="max-width:340px;margin:0 auto">
          {[80, 56, 32, 10].map((x, i) => <circle cx="110" cy="90" r={x} fill={i === 3 ? 'var(--accent-tint)' : 'none'} stroke={i === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width="1.4" />)}
          {pts.map(([x, y]) => <circle cx={Math.min(234, 110 + 7.5 * bias + 3.2 * spread * x)} cy={Math.max(5, Math.min(175, 90 - 2.5 * bias + 3.2 * spread * y))} r="4" fill="var(--primary)" />)}
        </svg>
      </Figure>
      <p><strong>{off ? (loose ? 'Neither valid nor reliable.' : 'Reliable, but not valid.') : loose ? 'Valid on average, but not reliable.' : 'Valid and reliable.'}</strong> {off && !loose ? 'The most dangerous of the four, because it looks so good.' : !off && loose ? 'The mean of many shots is right. A single one cannot be trusted.' : ''}</p>
    </Explore>
  );
}

function OneItem() {
  const [h, setH] = useState(25);
  const [l, setL] = useState(11);
  const n = 30, diff = (100 * (h + l)) / (2 * n), disc = (h - l) / n;
  return (
    <Explore title="One Question of a Knowledge Test">
      <RangeField label={`Right among the best ${n}`} value={h} min={0} max={n} onInput={setH} />
      <RangeField label={`Right among the weakest ${n}`} value={l} min={0} max={n} onInput={setL} />
      <LessonTable numeric={[1]} columns={['Index', 'Value']} rows={[['Difficulty: share who got it right', `${fixed(diff, 0)}%`], ['Discrimination: (best − weakest) ÷ 30', `${disc < 0 ? '−' : ''}${fixed(Math.abs(disc), 2)}`]]} />
      <p>{disc < 0 ? 'The weak do better than the good. Look at the key: it is probably wrong, or the question misleads those who know most.' : diff > 70 ? 'Easy. Good for the start of a test, and of little use for telling people apart.' : diff < 30 ? 'Hard. Was it taught at all?' : disc >= 0.25 ? 'A good question: neither easy nor hard, and the good ones do better.' : 'It hardly tells good from weak. Read it again.'}</p>
    </Explore>
  );
}

function Coin() {
  const [truth, setTruth] = useState(20);
  const [n, setN] = useState(400);
  const p = truth / 100, yes = 0.5 + p / 2, se = 2 * Math.sqrt((yes * (1 - yes)) / n), plain = Math.sqrt((p * (1 - p)) / n);
  return (
    <Explore title="A Coin Keeps the Secret">
      <p>"Did you ever take home medicines from the hospital store?" Each nurse tosses a coin and shows it to nobody. Heads: say "yes", whatever is true. Tails: say the truth.</p>
      <RangeField label="Who really did" value={truth} min={5} max={60} onInput={setTruth} show={(v) => `${v}%`} />
      <RangeField label="Nurses asked" value={n} min={100} max={2000} step={100} onInput={setN} />
      <p>About {fixed(100 * yes, 0)}% will say "yes": 50% because of the coin, and {fixed(50 * p, 0)}% of those with tails. So take off 50, and double the rest: <strong>{fixed(200 * (yes - 0.5), 0)}%</strong>. Nobody knows who.</p>
      <p>The secret has a price. The 95% confidence interval reaches {fixed(196 * se, 1)} points to either side. If all had answered openly and truthfully, it would be {fixed(196 * plain, 1)}.</p>
    </Explore>
  );
}

const SHORT = { I: 'At least two people translate, each on their own', II: 'The two versions are merged into one', III: 'At least two others translate it back, without having seen the original', IV: 'A committee compares everything', V: 'People like the participants try it, and say what each item meant to them' };

export default lessonOf({
  id: 'questionnaire', stage: 'prepare', bank: QUESTIONNAIRE, title: 'Questionnaires That Work',
  lede: 'Anybody can write twenty questions. The art is that two people who mean the same give the same answer.',
  refs: ['artino2014', 'boynton2004', 'choi2005', 'beaton2000', 'lynn1986', 'politBeckOwen2007', 'lawshe1975', 'kjellsson2014', 'tourangeau2007', 'warner1965', 'hingorjo2012', 'terwee2007', 'tavakol'],
  sections: [
    { title: 'Good Questions', body: () => (<><WhatIsWrong /><p>Choi and Pak (2005) list 48 ways in which a questionnaire can go wrong. Most of them come down to four rules: one thing at a time, in the words of the people, about something that happened, in a stated period.</p></>) },
    {
      title: 'Answers That Fit',
      body: () => (
        <>
          <p>Every person should find a box, and only one. "20 to 30, 30 to 40" has two for somebody who is 30, and none for somebody who is 45. Ask the question openly in the pilot, and make the boxes out of what you hear.</p>
          <Check id="missing-option" seed={2} />
        </>
      ),
    },
    {
      title: 'Before You Write Your Own',
      body: () => (
        <>
          <p>Somebody may have done it. For depression, quality of life, knowledge of diabetes and a thousand other things there are instruments that have been tested, some of them in Odia or Hindi. Use them as they are, ask for permission, and cite them. Your results can then be compared with those of others.</p>
          <p>For your own questions, the order matters. Begin with what is easy and fits the topic. Put income, sex and other delicate matters towards the end. And count the minutes.</p>
          <Check id="hours" seed={3} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Asking what people know, in order to learn what they do.</li>
          <li>Questions "because it would be interesting", which no table needs.</li>
          <li>Explaining a question differently to each person.</li>
          <li>Changing two items of a validated scale, and still calling it validated.</li>
          <li>Trying it out on colleagues only.</li>
        </ul>
      ),
    },
    { title: 'Into Another Language', depth: 'intermediate', body: () => (<><LessonTable columns={['Step', 'What happens']} rows={ADAPTATION.slice(0, 5).map((x) => [x.name, SHORT[x.stage]])} /><p>So say Beaton and colleagues (2000). The way back is not a formality. It shows where the meaning was lost.</p></>) },
    { title: 'Ask Experts, Then Ask People', depth: 'intermediate', body: () => (<><Experts /><p>Experts tell you whether the right things are asked. They cannot tell you whether people understand. For this sit down with five or ten people like your participants, let them answer, and ask after each question: "What did you think of when you heard this?"</p><Check id="cognitive" seed={2} /></>) },
    {
      title: 'How Far Back Can People Remember?', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['Event', 'Period', 'Why']} rows={[
            ['Meals', 'The last 24 hours', 'Nobody remembers last Tuesday\'s lunch'],
            ['Tablets, smoking, headache', 'The last 7 or 30 days', 'Frequent, and soon forgotten'],
            ['Diarrhoea of a child', 'The last two weeks', 'The period that the NFHS uses, so you can compare'],
            ['Admission to hospital', 'The last 12 months', 'Rare, and hard to forget'],
          ]} />
          <p>A long period catches more, and loses more. And not everybody forgets alike: the longer the period, the more the error depends on things such as schooling (Kjellsson and colleagues, 2014). Help people with dates that they know: "since Nuakhai".</p>
        </>
      ),
    },
    { title: 'Valid and Reliable', depth: 'intermediate', body: () => (<><Archery /><p>How to measure reliability, with kappa, ICC or alpha, is in the lesson on <LessonLink id="agreement">agreement</LessonLink>.</p></>) },
    { title: 'Testing a Test', depth: 'advanced', body: () => (<><OneItem /><p>A question on which everybody succeeds, or everybody fails, tells you nothing about the differences between people. In a paper of 50 questions, Hingorjo and Jaleel (2012) took 30% to 70% as a good difficulty, and 0.25 or more as a good discrimination.</p></>) },
    { title: 'When Nobody Would Say So', depth: 'advanced', body: () => (<><p>People edit what they say when they are ashamed or afraid (Tourangeau and Yan, 2007). Privacy helps. So does a question on paper or through headphones instead of a face. And there is a trick, from an idea of Warner (1965):</p><Coin /></>) },
    {
      title: 'What a Score Hides', depth: 'advanced',
      body: () => (
        <>
          <ul>
            <li><strong>Ceiling and floor.</strong> If many reach the best score at the start, no improvement can show.</li>
            <li><strong>Several things in one sum.</strong> A factor analysis shows whether the items hang together as one dimension or as three. Explore with one sample, and confirm with another.</li>
            <li><strong>Missing items.</strong> The manual says how many may be missing. An empty item is not a zero.</li>
            <li><strong>Other people, other meaning.</strong> The same score need not mean the same in men and women, or in town and village.</li>
          </ul>
          <Check id="alpha-one" seed={1} />
          <Callout mark="In the tool"><p>The <ToolLink id="questionnaire">questionnaire tool</ToolLink> checks the wording of your items, works out content validity from the ratings of your experts, leads through a translation, and exports the form.</p></Callout>
        </>
      ),
    },
  ],
});
