/* The results of a class: the slips of the students, or answers typed from paper, become marks, a list of what to teach again,
 * and figures for each question. The names stay in the memory of this page and are not stored. */
import { useMemo, useState } from 'preact/hooks';
import { makeTest, slipText, testCode } from '../../engine/classtest.js';
import { LIMITS, classResult, classSheets, readClass, remarkOf } from '../../engine/itemanalysis.js';
import { dice, unmark } from '../../engine/practice.js';
import { fixed } from '../../engine/format.js';
import { xlsxBytes, XLSX_TYPE } from '../../engine/xlsx.js';
import { Callout, Field, PageHead, Seg, TextField, downloadText, useGrow, useId } from '../../ui/core.jsx';
import { DataTable, Disclose, Refs, Stats } from '../../ui/results.jsx';
import { BarPlot } from '../../ui/plot.jsx';
import { REFS } from '../refs.js';
import { QuestionTable, line } from './page.jsx';

const pct = (p) => `${fixed(100 * p, 0)}%`;
const FLAG = { look: ['Look again', 'amber'], teach: ['Teach again', 'amber'], easy: ['Most know it', 'ink'], fine: ['Works well', 'teal'] };
const NAMES = 'Asha Bikash Chandini Deepak Esha Farhan Gitanjali Harish Ipsita Jyoti Kabir Lipika Manas Nisha Omkar Pooja Rahul Sujata Tanmay Usha Varun Yasmin Abhilash Bharati Dinesh Himani Kiran Laxmi Mohit Rekha Sagar Tulasi'.split(' ');

/** An invented class of 32, to see what the page shows: a test of four topics that this app has. */
function exampleText(banks) {
  const topics = ['measures', 'stratified', 'diagnostic', 'design-chooser', 'describe', 'tests'].filter((t) => banks[t]).slice(0, 4);
  const test = { depths: ['basic', 'intermediate'], n: 20, draw: 77, topics }, code = testCode(test), qs = makeTest(banks, test), d = dice(2027);
  if (!qs) return '';
  const hard = qs.map(() => d.num(0.15, 0.95, 2)), trap = qs.map((q) => (q.options ? d.pick(q.options.filter((o) => !q.answer.includes(o))) : ''));
  return NAMES.map((name, i) => {
    const skill = d.num(-0.35, 0.35, 2);
    const given = Object.fromEntries(qs.map((q, j) => {
      if (d.yes(0.03)) return [q.no, null];
      if (d.yes(Math.min(0.97, Math.max(0.05, hard[j] + skill)))) return [q.no, q.options ? q.answer : q.answer.toFixed((q.dp ?? 0) + 1)];
      if (!q.options) return [q.no, (q.slips && q.slips.length ? q.slips[0].value : q.answer * 2).toFixed(1)];
      const w = d.yes(0.6) ? trap[j] : d.pick(q.options.filter((o) => !q.answer.includes(o)));
      return [q.no, q.kind === 'multi' ? [w] : w];
    }));
    return slipText({ code, name, roll: String(i + 1), questions: qs, given, minutes: d.int(9, 20) });
  }).join('\n\n');
}

function Item({ x, titles, n }) {
  const [word, tone] = FLAG[x.flag], stem = unmark(x.q.stem);
  return (
    <Disclose title={<span class="itemhead"><span class="s">{x.no}. {stem.length > 70 ? `${stem.slice(0, 68).replace(/\s+\S*$/, '')}…` : stem}</span> <span class="r">{pct(x.p)} right <span class={`pill ${tone}`}>{word}</span></span></span>}>
      <p>{line(x.q.stem)}</p>
      {x.q.table ? <QuestionTable {...x.q.table} /> : null}
      <p><strong>{line(x.q.ask)}</strong></p>
      <ul class="chosen">
        {x.options.filter((o, i) => x.q.options || i < 6 || o.right).map((o) => <li class={o.right ? 'right' : undefined}><span class="b" style={`width:${Math.round(100 * o.share)}%`} aria-hidden="true" /><span class="t">{line(o.text)}{o.right ? ' (right)' : ''}</span><span class="n">{o.n}</span></li>)}
        {x.blank ? <li><span class="b" style={`width:${Math.round((100 * x.blank) / n)}%`} aria-hidden="true" /><span class="t">No answer</span><span class="n">{x.blank}</span></li> : null}
      </ul>
      {x.wrong?.note ? <p>{x.wrong.text}: {x.wrong.note}</p> : null}
      <p>{x.say}</p>
      <p class="small">{titles[x.topic]}.{x.d !== null ? ` Discrimination ${fixed(x.d, 2)}` : ''}{x.r !== null ? `, correlation with the other questions ${fixed(x.r, 2)}` : ''}{x.idle ? `. ${x.idle === 1 ? 'One wrong option was' : `${x.idle} wrong options were`} chosen by fewer than ${pct(LIMITS.working)}` : ''}.</p>
    </Disclose>
  );
}

export function ClassResults({ banks, titles, modules, crumbs }) {
  const [text, setText] = useState(''), [code, setCode] = useState(''), [order, setOrder] = useState('weak'), [msg, setMsg] = useState('');
  const id = useId('slips'), box = useGrow(text, 260);
  const c = useMemo(() => readClass(text, { banks, makeTest, code }), [text, code]), r = useMemo(() => (c.questions && c.rows.length ? classResult(c.questions, c.rows) : null), [c]);
  const put = (t) => { setText(t); setMsg(''); };
  const openFile = async (e) => { const el = e.currentTarget, all = await Promise.all([...el.files].map((f) => f.text())); el.value = ''; put([text, ...all].filter(Boolean).join('\n')); };
  const save = () => { const file = `class-${c.code.toLowerCase()}.xlsx`; setMsg(downloadText(file, xlsxBytes(classSheets(r, { code: c.code, title: 'Class test', titles }), { title: `Class test ${c.code}` }), XLSX_TYPE) ? `Saved ${file}, with the marks, the questions and every answer.` : 'This browser did not allow the download.'); };
  const lesson = (x) => modules.some((m) => m.id === x && m.lesson && m.status === 'ready');
  const nothing = text.trim() && !r, others = c.codes.filter((x) => x.code !== c.code);
  const items = r ? [...r.items].sort((a, b) => (order === 'weak' ? a.p - b.p : a.no - b.no)) : [];
  return (
    <div>
      <PageHead crumbs={crumbs} title="Results of a Class" lede="Paste the slips of your students, or type the answers from paper. You get the marks, and what to teach again." />
      <section class="panel stack" aria-labelledby="cr-h">
        <h2 id="cr-h">Slips or Answers</h2>
        <Field label="Slips, an exported chat, or lines typed from paper" id={id} long>
          <textarea id={id} ref={box} rows={5} value={text} spellcheck={false} onInput={(e) => put(e.currentTarget.value)} placeholder={'Class test 1PK8-1X00-000V\nName: …'} />
        </Field>
        <div class="btn-row">
          <label class="btn ghost small filebtn">Open a file<input type="file" accept=".txt,.csv,text/plain,text/csv" multiple onChange={openFile} /></label>
          {text ? <button type="button" class="btn ghost small" onClick={() => put('')}>Empty the box</button> : <button type="button" class="btn ghost small" onClick={() => put(exampleText(banks))}>Show an invented class</button>}
        </div>
        <TextField label="Code of the test" value={code} onInput={setCode} error={c.error && code ? c.error : undefined} placeholder="1PK8-1X00-000V" hint="Only for answers typed from paper, or when the slips belong to several tests" />
        <Disclose title="How to collect them"><div class="stack">
          <p><strong>From phones.</strong> At the end of the test each student presses "Send by WhatsApp" or "Copy the slip". Ask for a message to you, or for an answer in a form, and not for one in the group: everybody would read the marks. Then paste all slips here, or export the chat without media, and open the file.</p>
          <p><strong>From paper.</strong> One line for each student: the roll number, the letter of the paper if there were several, and the answers in the order of that paper, with "-" where there is none. Such as: <code>23 B a c ad 12.5 -</code></p>
          <p>A slip shows when it was changed by mistake or carelessly. Somebody who tries hard can forge one. Where the marks count, use paper in the hall.</p>
        </div></Disclose>
        {nothing ? <Callout kind="warn"><p>{c.error || (c.problems.length ? 'No line fits this test.' : 'No slips found. For answers typed from paper, give the code of the test too.')}</p></Callout> : null}
        {c.problems.length ? <Callout kind="warn"><p>Not used: {c.problems.slice(0, 5).join('. ')}{c.problems.length > 5 ? `. And ${c.problems.length - 5} more` : ''}.</p></Callout> : null}
        {r && others.length ? <Callout><p>These are the results of test {c.code}. The text also holds {others.map((x) => `${x.n} of test ${x.code}`).join(', ')}: type that code to see them.</p></Callout> : null}
        <p class="small">The names stay on this page. Nothing is kept or sent, and when you leave, the box is empty again.</p>
      </section>
      {r ? (
        <>
          <div class="split">
            <section class="panel stack" aria-labelledby="cm-h">
              <h2 id="cm-h">{r.n === 1 ? 'One Student' : `${r.n} Students`}</h2>
              <Stats items={[['Mean', `${fixed(r.mean, 1)} of ${r.k} (${pct(r.mean / r.k)})`], r.sd !== null && ['Standard deviation', fixed(r.sd, 1)], ['Lowest and highest', `${Math.min(...r.totals)} and ${Math.max(...r.totals)}`], r.kr20 !== null && ['Reliability (KR-20)', fixed(r.kr20, 2)]]} />
              <BarPlot ks={Array.from({ length: r.k + 1 }, (_, i) => i)} ps={Array.from({ length: r.k + 1 }, (_, i) => r.totals.filter((t) => t === i).length)} label="How many students had each mark" />
              <p class="small">Each bar is a mark, from 0 to {r.k}, and its height the number of students.</p>
              {r.n < LIMITS.steady ? <Callout mark="Few students"><p>With fewer than {LIMITS.steady} students the figures for single questions swing by chance. {r.n < LIMITS.groups ? `Below ${LIMITS.groups} the best and the weakest are not compared.` : 'Read them as a hint.'}</p></Callout> : null}
              <div class="btn-row"><button type="button" class="btn primary" onClick={save}>Marks and questions (Excel)</button></div>
              {msg ? <p class="small" role="status">{msg}</p> : null}
            </section>
            <section class="panel stack" aria-labelledby="ct-h">
              <h2 id="ct-h">What to Teach Again</h2>
              <ul class="chosen topics">
                {r.topics.map((t) => <li><span class="b" style={`width:${Math.round(100 * t.p)}%`} aria-hidden="true" /><span class="t">{titles[t.id]}{lesson(t.id) ? <> <a href={`#/learn/${t.id}`} target="_blank" rel="noopener">Lesson</a></> : null}</span><span class="n">{pct(t.p)}</span></li>)}
              </ul>
              <p class="small">The share of right answers, by topic. The lessons open beside this page.</p>
            </section>
          </div>
          <section class="panel stack" aria-labelledby="cq-h">
            <h2 id="cq-h">Question by Question</h2>
            <Seg name="Order of the questions" value={order} onChange={setOrder} options={[{ value: 'weak', label: 'Hardest first' }, { value: 'paper', label: 'As on the paper' }]} />
            <div class="stack tight">{items.map((x) => <Item key={x.no} x={x} titles={titles} n={r.n} />)}</div>
            <p class="small">"Teach again" stands where fewer than half were right. Discrimination is the share of right answers in the best third of the class less that in the weakest third. Examiners look for {pct(LIMITS.hard)} to {pct(LIMITS.easy)} right and a discrimination of {fixed(LIMITS.good, 2)} or more, as in the papers below; "Look again" stands where it is less, or where the weakest did better than the best.</p>
          </section>
          <section class="panel stack" aria-labelledby="cs-h">
            <h2 id="cs-h">Marks</h2>
            {r.students.some(remarkOf) ? (
              <div>
                <p class="flush">To look at before the marks count:</p>
                <ul class="rules">{r.students.filter(remarkOf).map((s) => <li><strong>{[s.roll, s.name].filter(Boolean).join(' ') || 'A slip'}</strong>: {remarkOf(s)}.</li>)}</ul>
              </div>
            ) : null}
            <Disclose title="The marks of every student" open={r.n <= 40}><DataTable wrap="all" add={false} numeric={[2, 3]} columns={['Roll number', 'Name', 'Marks', '%']} rows={r.students.map((s) => [s.roll || '–', s.name || '–', s.right, s.score])} /></Disclose>
            <h3>References</h3>
            <Refs ids={['gajjar2014', 'hingorjo2012', 'tarrant2009', 'tavakol2011', 'downing2004']} refs={REFS} />
          </section>
        </>
      ) : null}
    </div>
  );
}
