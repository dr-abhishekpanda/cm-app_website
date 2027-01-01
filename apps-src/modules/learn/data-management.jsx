/* Lesson: data management. All people and values are invented. */
import { useState } from 'preact/hooks';
import { mulberry32 } from '../../engine/random.js';
import { fixed, count } from '../../engine/format.js';
import { Callout, RangeField, Seg, Tick } from '../../ui/core.jsx';
import { lessonOf, Explore, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { DATA_MANAGEMENT } from '../practice/data-management.js';

const SHEETS = {
  came: ['As it came', ['Name and village', 'Sex', 'BP', 'Hb', 'Date'], [['R. Naik, Amba', 'M', '130/80', '12.1 g', '3/4/26'], ['Sita (Bela)', 'female', '146-92', '10,8', '04.04.2026'], ['her husband', 'm', 'high', '–', '5 April'], ['Mina, same', 'F', '118/76', '121', '3/4/26']],
    'Any person can read this, and no program. What is the mean haemoglobin? Is the third of April meant, or the fourth of March? And everybody who sees the sheet knows who has high blood pressure.'],
  should: ['As it should be', ['id', 'village', 'sex', 'sbp', 'dbp', 'hb', 'visit'], [['001', '1', '1', '130', '80', '12.1', '2026-04-03'], ['002', '2', '2', '146', '92', '10.8', '2026-04-04'], ['003', '2', '1', '', '', '', '2026-04-05'], ['004', '2', '2', '118', '76', '12.1', '2026-04-03']],
    'One row for each person, one column for each variable, one fact in each cell. Codes stand in the codebook (1 = male, 2 = female), and so do the units. The 121 was looked up on the form. What nobody measured is empty.'],
};
function TwoSheets() {
  const [k, setK] = useState('came');
  const [, columns, rows, say] = SHEETS[k];
  return (
    <Explore title="The Same Four People">
      <Seg label="The sheet" wide value={k} onChange={setK} options={Object.entries(SHEETS).map(([value, [label]]) => ({ value, label }))} />
      <LessonTable sheet={`The sheet ${k === 'came' ? 'as it came' : 'as it should be'}`} columns={columns} rows={rows} />
      <p>{say}</p>
    </Explore>
  );
}

const ROWS = [['101', 34, 'F', 2, 11.4], ['102', 29, 'M', 3, 13.0], ['103', 210, 'F', 1, 10.2], ['104', 41, 'F', 4, 9.8], ['105', 37, 'F', 0, 118], ['106', 52, 'M', '', 14.1], ['104', 45, 'F', 2, 12.0], ['108', 19, 'F', 6, 10.9]];
const CHECKS = {
  none: ['None', () => '', 'How many do you find? There are five.'],
  range: ['Range', (r) => (r[1] > 110 ? 'Age 210' : r[4] > 20 ? 'Hb 118' : ''), 'Two values lie outside what is possible. They may be 21 and 11.8. The form will tell.'],
  logic: ['Logic', (r) => (r[2] === 'M' && r[3] > 0 ? 'Man, 3 pregnancies' : r[1] < 20 && r[3] > 5 ? '19 years, 6 pregnancies' : ''), 'Each value is possible, but not both together. The second one is only unlikely. Ask, and do not change it on your own.'],
  twice: ['Twice', (r, i) => (ROWS.some((x, j) => j !== i && x[0] === r[0]) ? 'Number used twice' : ''), 'Two women have got the same number. Compare the forms, and give one of them a new one.'],
};
function Hunt() {
  const [k, setK] = useState('none');
  const [, f, say] = CHECKS[k];
  return (
    <Explore title="Find the Mistakes">
      <Seg label="Check" wide value={k} onChange={setK} options={Object.entries(CHECKS).map(([value, [label]]) => ({ value, label }))} />
      <div class="tablewrap"><table class="table compact wrap1">
        <thead><tr>{['No.', 'Age', 'Sex', 'Preg.', 'Hb'].map((c, i) => <th scope="col" class={i % 2 || i === 4 ? 'num' : undefined}>{c}</th>)}</tr></thead>
        <tbody>{ROWS.map((r, i) => { const hit = f(r, i); return <tr class={hit ? 'hit' : undefined}><th scope="row">{r[0]}</th><td class="num">{r[1]}</td><td>{r[2]}</td><td class="num">{r[3]}</td><td class="num">{fixed(r[4], r[4] > 20 ? 0 : 1)}</td></tr>; })}</tbody>
      </table></div>
      {k === 'none' ? null : <ul>{[...new Set(ROWS.map((r, i) => [r[0], f(r, i)]).filter(([, t]) => t).map(([id, t]) => `No. ${id}: ${t[0].toLowerCase()}${t.slice(1)}`))].map((t) => <li>{t}</li>)}</ul>}
      <p>{say}</p>
    </Explore>
  );
}

function Gaps() {
  const [p, setP] = useState(4);
  const [k, setK] = useState(10);
  const left = (1 - p / 100) ** k;
  return (
    <Explore title="A Little Is Missing Everywhere">
      <RangeField label="Missing in each variable" value={p} min={0} max={20} onInput={setP} show={(v) => `${v}%`} />
      <RangeField label="Variables in the analysis" value={k} min={1} max={25} onInput={setK} />
      <p>Only <strong>{fixed(100 * left, 0)}%</strong> of the people have no gap, or {count(Math.round(500 * left))} of 500. A program that drops every incomplete row uses these, and says so in small print.</p>
    </Explore>
  );
}

function FillMean() {
  const [obs, setObs] = useState(70);
  const sd = 12, sdNow = sd * Math.sqrt((obs - 1) / 99), honest = (1.96 * sd) / Math.sqrt(obs), naive = (1.96 * sdNow) / 10;
  return (
    <Explore title="Filling the Gaps With the Mean">
      <RangeField label="Of 100 people, those with a value" value={obs} min={30} max={100} step={5} onInput={setObs} />
      <LessonTable numeric={[1, 2]} columns={['', 'Real values only', 'Gaps filled']} rows={[['People', String(obs), '100'], ['SD', fixed(sd, 1), fixed(sdNow, 1)], ['Half the width of the 95% CI', fixed(honest, 1), fixed(naive, 1)]]} />
      <p>{obs === 100 ? 'Nothing was missing.' : `The interval has become ${fixed(100 * (1 - naive / honest), 0)}% narrower, although nobody has learnt anything.`}</p>
    </Explore>
  );
}

/* 120 invented people: village (6), age, sex, work (6). */
const PEOPLE = (() => { const r = mulberry32(2026); return Array.from({ length: 120 }, () => ({ village: Math.floor(r() * 6), age: 18 + Math.floor(r() * 60), sex: r() < 0.5 ? 1 : 2, work: Math.floor(r() ** 2 * 6) })); })();
function WhoIsThis() {
  const [on, setOn] = useState({ sex: true, village: true, work: false });
  const [age, setAge] = useState('years');
  const key = (x) => [on.sex && x.sex, on.village && x.village, on.work && x.work, age === 'years' ? x.age : age === 'tens' ? Math.floor(x.age / 10) : ''].join('|');
  const groups = new Map(); PEOPLE.forEach((x) => groups.set(key(x), (groups.get(key(x)) || 0) + 1));
  const alone = [...groups.values()].filter((n) => n === 1).length, k = Math.min(...groups.values());
  return (
    <Explore title="Without Names, and Still Known">
      <p>A file with 120 people is to be shared. The names have been taken out. What else shall stay in?</p>
      <div class="ticks"><Tick label="Sex" checked={on.sex} onChange={(v) => setOn({ ...on, sex: v })} /><Tick label="Village (six)" checked={on.village} onChange={(v) => setOn({ ...on, village: v })} /><Tick label="Work (six kinds)" checked={on.work} onChange={(v) => setOn({ ...on, work: v })} /></div>
      <Seg label="Age" wide value={age} onChange={setAge} options={[{ value: 'years', label: 'In years' }, { value: 'tens', label: 'In tens' }, { value: 'no', label: 'Left out' }]} />
      <p><strong>{alone === 0 ? 'Nobody' : `${alone} of 120`}</strong> {alone < 2 ? 'is' : 'are'} alone with this combination. {alone ? 'A neighbour who knows that much about them can read the rest as well.' : `Everybody is hidden among at least ${k} people who look alike.`}</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'data-management', stage: 'prepare', bank: DATA_MANAGEMENT, title: 'Clean Data From the Start',
  lede: 'An hour spent on the form saves a week with the computer, and sometimes the study.',
  refs: ['vandenBroeck2005', 'krishnankutty2012', 'day1998', 'goldberg2008', 'harris2009', 'altmanBland2007', 'sterne2009', 'white2011', 'abeysooriya2021', 'hrynaszkiewicz2010', 'elEmam2011', 'wilkinson2016'],
  sections: [
    { title: 'A Sheet for Computers', body: () => (<><TwoSheets /><Check id="one-cell" seed={2} /></>) },
    {
      title: 'Settle It Before the First Form',
      body: () => (
        <LessonTable columns={['What', 'Do', 'Not']} rows={[
          ['Answers', 'A list to choose from, with codes', 'Free text: M, male, Male, purush'],
          ['Missing', 'An empty cell, or a code that is declared', '0, or 99 in a column for age'],
          ['Does not apply', 'A code of its own', 'The same as missing'],
          ['Dates', '2026-04-03', '3/4/26'],
          ['Units', 'One for each variable, in the codebook', 'g/dL on some days, g/L on others'],
          ['Names of variables', 'hb, sbp, visit_date', 'Haemoglobin (in g/dL!!)'],
        ]} />
      ),
    },
    {
      title: 'Secrets and Copies',
      body: () => (
        <>
          <p>Each person gets a number. The list that joins names and numbers lies somewhere else, locked, and only two people have the key.</p>
          <p>Then three copies: the computer, a second disk, and one in another building. Protect each of them with a password. And open the copy once, to see that it is not empty.</p>
          <Check id="names" seed={1} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Writing in the margin: "see other sheet".</li>
          <li>Yellow for "check again". The colour is gone as soon as another program opens the file.</li>
          <li>Changing the only copy, without a note.</li>
          <li>Looking at the data for the first time when all of them are in.</li>
          <li>Throwing out values because they are large.</li>
        </ul>
      ),
    },
    { title: 'Three Simple Checks', depth: 'intermediate', body: () => (<><Hunt /><p>Do this every week, while the team can still walk back to the house. Screen, find the reason, correct: in this order, and with a note for each change (Van den Broeck and colleagues, 2005).</p></>) },
    {
      title: 'Typed Twice, or Not at All', depth: 'intermediate',
      body: () => (
        <>
          <p>In several research databases of one centre, double entry showed differences in 2.3% to 26.9% (Goldberg and colleagues, 2008). So it is worth looking. But not every slip matters. In a simulation simple range checks found the errors that changed conclusions, and the others did little harm (Day and colleagues, 1998).</p>
          <p>Best of all is a form on a tablet that refuses an age of 210 on the spot. Programs such as REDCap (Harris and colleagues, 2009), ODK and KoboToolbox do this.</p>
          <Check id="double-entry" seed={2} />
        </>
      ),
    },
    { title: 'Small Gaps Add Up', depth: 'intermediate', body: () => <Gaps /> },
    { title: 'A Letter to Yourself', depth: 'intermediate', body: () => (<><p>In two years you will have forgotten what "q7 = 2" means. The <strong>Codebook</strong> is a letter to the person that you will be then: name, question, type, unit, codes, limits, and the code for missing.</p><Check id="codebook" seed={3} /></>) },
    {
      title: 'Why Is It Missing?', depth: 'advanced',
      body: () => (
        <>
          <LessonTable columns={['The gap depends on', 'Name', 'What to do']} rows={[
            ['Nothing at all: a tube broke', 'Missing completely at random', 'You lose people, and no truth'],
            ['Things that you know, such as age', 'Missing at random', 'Multiple imputation, with these things in the model'],
            ['The missing value itself: heavy drinkers skip the question', 'Missing not at random', 'Show how the result changes under different assumptions'],
          ]} />
          <p>The data cannot tell you which one it is (Altman and Bland, 2007). You have to think about the people.</p>
          <FillMean />
          <p><strong>Multiple Imputation</strong> fills each gap several times with plausible values, analyses each file, and puts the results together, so that the doubt remains visible. It is good, and it is easily done badly (Sterne and colleagues, 2009). As many files as there are per cent of incomplete people is a common rule (White and colleagues, 2011).</p>
        </>
      ),
    },
    { title: 'Who Is This?', depth: 'advanced', body: () => (<><WhoIsThis /><p>A file with three or more such clues should be looked at by somebody else before it is shared (Hrynaszkiewicz and colleagues, 2010). How dangerous it really is, nobody knows well: most known attacks were on small files that had not been prepared by any standard (El Emam and colleagues, 2011).</p></>) },
    {
      title: 'Data That Live On', depth: 'advanced',
      body: () => (
        <>
          <ul>
            <li><strong>Never touch the original.</strong> Clean with a script, so that every step can be read and run again.</li>
            <li><strong>Ask for consent in time.</strong> Whether data may be shared is decided on the consent form. See the lesson on <LessonLink id="ethics">ethics</LessonLink>.</li>
            <li><strong>Make them FAIR.</strong> Findable, accessible, interoperable, reusable (Wilkinson and colleagues, 2016). That does not mean open to everybody.</li>
            <li><strong>Mind the spreadsheet.</strong> It turns 1-2 into a date. In 30.9% of the papers with gene lists in spreadsheets some names had been changed like this (Abeysooriya and colleagues, 2021).</li>
          </ul>
          <Callout mark="In the tool"><p>The <ToolLink id="data-management">data tool</ToolLink> builds the codebook, makes forms for REDCap, ODK and KoboToolbox or for paper out of it, and checks your data against it.</p></Callout>
        </>
      ),
    },
  ],
});
