/* Lesson: code that somebody else can run. The survey is invented; the numbers of the COPD trial are those of its two papers. */
import { useMemo, useState } from 'preact/hooks';
import { mulberry32 } from '../../engine/random.js';
import { fixed } from '../../engine/format.js';
import { Callout, RangeField, Seg } from '../../ui/core.jsx';
import { lessonOf, Explore, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { CODE_BANK } from '../practice/code-export.js';

/* Each line in R and in Python, and what it prints. Both were run on the same made-up file. */
const SCRIPT = [
  [['d <- read.csv("survey.csv")'], ['d = pd.read_csv("survey.csv")'], 'Opens the file with the survey of pregnant women, and calls the data d.'],
  [['nrow(d)', '[1] 412'], ['print(len(d))', '412'], 'How many rows? Compare this with the number of forms.'],
  [['d$anaemic <- d$hb < 11'], ['d["anaemic"] = d["hb"] < 11'], 'Makes a new column. It is true for every woman whose haemoglobin is below 11 g/dL.'],
  [['table(d$village, d$anaemic)', '        FALSE TRUE\n  hill     98  104\n  plain   139   71'], ['t = pd.crosstab(d["village"], d["anaemic"]); print(t)', 'anaemic  False  True\nvillage\nhill        98   104\nplain      139    71'], 'Counts the women in the hills and in the plain, without anaemia and with it.'],
  [['chisq.test(d$village, d$anaemic, correct = FALSE)$p.value', '[1] 0.0002851799'], ['print(chi2_contingency(t, correction=False).pvalue)', '0.00028517988373937756'], 'Tests whether anaemia is as common in the hills as in the plain. It is not.'],
];
function LineByLine() {
  const [lang, setLang] = useState('r');
  const [k, setK] = useState(0);
  const at = lang === 'r' ? 0 : 1;
  return (
    <Explore title="Five Lines">
      <Seg label="Language" wide value={lang} onChange={setLang} options={[{ value: 'r', label: 'R' }, { value: 'py', label: 'Python' }]} />
      <p class="small">Tap a line.</p>
      <ol class="codelines">{SCRIPT.map((l, i) => <li><button type="button" aria-pressed={k === i ? 'true' : 'false'} onClick={() => setK(i)}><code>{l[at][0]}</code></button></li>)}</ol>
      <div aria-live="polite">{SCRIPT[k][at][1] ? <pre class="code out" tabIndex={0} aria-label="What the program prints">{SCRIPT[k][at][1]}</pre> : null}<p>{SCRIPT[k][2]}</p></div>
    </Explore>
  );
}

const BROKEN = [
  ['mean(d$hb', 'Error: unexpected end of input', 'The bracket was never closed.', 'mean(d$hb)'], ['d <- read.csv(survey.csv)', "Error: object 'survey.csv' not found", 'The name of a file stands in quotation marks. Without them R looks for a thing of this name.', 'd <- read.csv("survey.csv")'],
  ['subset(d, sex = "F")', "extra argument 'sex' will be disregarded (only a warning)", 'One = names something, two == compare. R keeps everybody, and goes on.', 'subset(d, sex == "F")'], ['mean(d$HB)', 'NA, with a warning', 'R tells capital letters from small ones. There is no column HB.', 'mean(d$hb)'],
  ['table(d$village d$anaemic)', 'Error: unexpected symbol', 'A comma is missing between the two.', 'table(d$village, d$anaemic)'], ['mean(d$hb)', 'NA', 'Some women have no value. Decide what to do with them, and say it in the paper.', 'mean(d$hb, na.rm = TRUE)'],
];
function Broken() {
  const [k, setK] = useState(0);
  const [seen, setSeen] = useState(false);
  const [bad, says, why, good] = BROKEN[k];
  return (
    <Explore title="What Is Wrong With This Line?">
      <pre class="code" tabIndex={0} aria-label="A line of R">{bad}</pre>
      <p>R says: {says}.</p>
      {seen ? <><p><strong>{why}</strong></p><pre class="code" tabIndex={0} aria-label="The corrected line">{good}</pre></> : null}
      <div class="btn-row">{seen ? null : <button type="button" class="btn primary small" onClick={() => setSeen(true)}>Show</button>}<button type="button" class="btn ghost small" onClick={() => { setK((k + 1) % BROKEN.length); setSeen(false); }}>Next line ({k + 1} of {BROKEN.length})</button></div>
    </Explore>
  );
}

const STAY = [2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 9, 11, 14, 15, 21];
function Seeds() {
  const [seed, setSeed] = useState(7);
  const [b, setB] = useState('200');
  const [lo, hi] = useMemo(() => {
    const r = mulberry32(seed * 7919), n = STAY.length, B = Number(b), ms = Array.from({ length: B }, () => { let t = 0; for (let i = 0; i < n; i++) t += STAY[Math.floor(r() * n)]; return t / n; }).sort((x, y) => x - y);
    return [ms[Math.floor(0.025 * B)], ms[Math.ceil(0.975 * B) - 1]];
  }, [seed, b]);
  return (
    <Explore title="Random, and Yet the Same">
      <p>18 patients stayed {fixed(STAY.reduce((x, y) => x + y, 0) / STAY.length, 1)} days on average. The interval is found by drawing them again and again at random (a bootstrap).</p>
      <RangeField label="set.seed" value={seed} min={1} max={20} onInput={setSeed} />
      <Seg label="How many draws?" wide value={b} onChange={setB} options={[{ value: '200', label: '200' }, { value: '10000', label: '10,000' }]} />
      <p>95% CI <strong>{fixed(lo, 2)} to {fixed(hi, 2)}</strong> days. Another seed gives other numbers. Come back to {seed}, and these are here again. With more draws the seed matters less.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'code-export', stage: 'report', bank: CODE_BANK, title: 'An Analysis That Runs Again',
  lede: 'A script is a recipe that the computer can cook. This is how to read one, run one, and trust one.',
  refs: ['sandve2013', 'wilson2017', 'peng2011', 'goodman2016', 'aboumatar2019', 'aboumatarNotice', 'stodden2018', 'trisovic2022', 'hamilton2023'],
  sections: [
    { title: 'Clicks Leave No Trace', body: () => (<><p>Who was left out? Which test was it? In what order? After three months nobody knows. A script is the analysis itself, written down. Change one line, and all tables are new.</p><Check id="why" seed={2} /></>) },
    { title: 'Read It Line by Line', body: () => (<><LineByLine /><Check id="line" seed={3} /></>) },
    {
      title: 'Run It Yourself',
      body: () => (
        <>
          <ol>
            <li>Install R, and then RStudio. Both are free.</li>
            <li>Make one folder. Put the data and the script into it.</li>
            <li>Open the script from this folder.</li>
            <li>Run it from the first line to the last.</li>
            <li>Compare the numbers with those that you have already.</li>
          </ol>
          <p>The last step is the most important one. If two ways lead to the same number, both are probably right.</p>
        </>
      ),
    },
    { title: 'When It Stops', body: () => (<><p>Error messages are blunt, and they help. Read the last line, and search for its words.</p><Broken /><Check id="error" seed={2} /></>) },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>Correcting the data by hand, and forgetting what was corrected.</li>
          <li>Saving the cleaned data over the original.</li>
          <li>Running lines here and there, and not from the top.</li>
          <li>Copying a script without knowing what each line does.</li>
          <li>Typing results into the paper that the script could have written.</li>
        </ul>
      ),
    },
    {
      title: 'One Folder for Everything', depth: 'intermediate',
      body: () => (
        <>
          <LessonTable columns={['Folder', 'What is in it', 'Rule']} rows={[
            ['data_raw', 'The data as they came', 'Nobody ever changes them'],
            ['data_clean', 'What the first script made of them', 'Can be thrown away and made again'],
            ['scripts', '01_clean, 02_table1, 03_models', 'The numbers give the order'],
            ['output', 'Tables and figures', 'Made by scripts only'],
            ['README', 'Ten lines: what, who, when, how', 'Written for a stranger'],
          ]} />
          <p>Write the way to a file from this folder, and not from the top of your own disk.</p>
          <Check id="path" seed={1} />
        </>
      ),
    },
    { title: 'The Same Numbers Twice', depth: 'intermediate', body: () => (<><Seeds /><p>Write down the versions of the program and its packages as well. A default that changes in an update can change a result.</p><Check id="seed" seed={2} /></>) },
    {
      title: 'Count the Rows', depth: 'intermediate',
      body: () => (
        <>
          <p>The worst mistakes give no error. A merge doubles some patients, a filter loses others, and the program is content. So print the number of rows after every step, and write beside it what you expect.</p>
          <Check id="merge" seed={2} />
          <Check id="reference" seed={1} title="And the Reference Group" />
        </>
      ),
    },
    {
      title: 'Two Groups, Exchanged', depth: 'advanced',
      body: () => (
        <>
          <LessonTable caption="A trial of a programme for patients with COPD, in two papers of the same authors" columns={['', 'Paper of 2018', 'Paper of 2019']} rows={[
            ['Hospital visits for each patient, with the programme', '0.72', '1.40'],
            ['Without it', '1.40', '0.72'],
            ['Conclusion', 'Significantly fewer', 'Significantly more'],
          ]} />
          <p>The numbers are the same, and the groups were exchanged. The first paper was retracted and replaced (Aboumatar and colleagues, 2019). Somebody had looked again, and said so: this is how science should work.</p>
          <p>Protect yourself. Print a table of old against new codes each time you recode. Try the script on made-up data whose answer you know. And let a second person read it.</p>
          <Check id="by-hand" seed={2} />
        </>
      ),
    },
    {
      title: 'Who Can Repeat It?', depth: 'advanced',
      body: () => (
        <>
          <LessonTable columns={['Asked', 'Found']} rows={[
            ['204 papers in Science, whose authors had to share', 'Data and code for 44%, the results again for 26% (Stodden, 2018)'],
            ['More than 9,000 R files, run again', '74% stopped with an error (Trisovic, 2022)'],
            ['Medical papers since 2016', 'Code in the open for fewer than 1 in 200 (Hamilton, 2023)'],
          ]} />
          <p><strong>Reproducible</strong> means that the same data and code give the same numbers. It is the least that one can ask, and no proof that they are right. Whether a new study finds the same is another question (Goodman and colleagues, 2016).</p>
          <Check id="obtained" seed={2} />
        </>
      ),
    },
    {
      title: 'Code From a Chatbot', depth: 'advanced',
      body: () => (
        <>
          <p>It writes a script in seconds, and explains errors patiently. It also invents functions, takes another test than you think, and never doubts itself. Use it like a fast student: read every line, run it on data whose answer you know, and ask why.</p>
          <p>Do not give it data of patients. Say in the paper that you used it, and for what. You answer for the result.</p>
          <Check id="chatbot" seed={1} />
          <Callout mark="In the tool"><p>Most results in this app have their script in R and Python below them. The <ToolLink id="code-export">code export</ToolLink> gathers the scripts of all your analyses, with the data that they read. They were tested against the results of the app. What to check in the data first is in the lesson on <LessonLink id="data-management">data management</LessonLink>.</p></Callout>
        </>
      ),
    },
  ],
});
