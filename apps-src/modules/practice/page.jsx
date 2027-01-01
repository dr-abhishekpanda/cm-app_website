/* The page of a practice set, the same for every bank: a question at a time, marked with the full working, a review at the
 * end, and for teachers the code of the set, a link to it and a question paper. The questions come from engine/practice.js. */
import { useState, useEffect, useMemo, useRef } from 'preact/hooks';
import { DEPTHS, DEPTH_NAME, PER_SET, codeOf, readCode, newNumber, makeSet, mark, howTo, answerText, givenText, scoreOf, readRecord, paperBlocks, unmark } from '../../engine/practice.js';
import { docxBytes, DOCX_TYPE } from '../../engine/docx.js';
import { PageHead, NumberField, TextField, Seg, Callout, CopyButton, store, useSettings, downloadText, useId } from '../../ui/core.jsx';
import { Disclose } from '../../ui/results.jsx';
import { STAGES } from '../stages.js';

/** "p = 0.03" stays on one line. */
const plain = (t) => t.replace(/\b(p|n|r|R²) ([=<>]) (?=[\d.])/g, '$1\u00a0$2\u00a0');
/** What stands between « and » is a piece of code. */
export const line = (t) => (String(t).includes('«') ? String(t).split(/«([^»]*)»/).map((x, i) => (i % 2 ? <code>{x}</code> : plain(x))) : plain(String(t)));

/** A small table inside a question. */
export function QuestionTable({ columns, rows }) {
  return (
    <div class="tablewrap">
      <table class="table compact">
        <thead><tr>{columns.map((c, i) => <th scope="col" class={i ? 'num' : undefined}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr>{r.map((c, i) => (i ? <td class="num">{c}</td> : <th scope="row">{c}</th>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** The question itself: the stem, its table, and the options or the box for a number. Once it is marked (`done`), the right answer shows. */
export function QuestionBody({ q, given, onGive, done, err = '' }) {
  const name = useId('ans');
  const many = q.kind === 'multi', chosen = done ? done.given : given;
  const isOn = (o) => (many ? Array.isArray(chosen) && chosen.includes(o) : chosen === o);
  const isRight = (o) => (many ? q.answer.includes(o) : q.answer === o);
  return (
    <>
      <p class="stem">{line(q.stem)}</p>
      {q.table ? <QuestionTable {...q.table} /> : null}
      {q.options ? (
        <fieldset class="anslist">
          <legend>{line(q.ask)}{many ? <span class="small"> Tick all that apply.</span> : null}</legend>
          {q.options.map((o) => (
            <label class={`ans${done ? (isRight(o) ? ' right' : isOn(o) ? ' wrong' : ' off') : ''}`}>
              <input type={many ? 'checkbox' : 'radio'} name={name} value={o} checked={isOn(o)} disabled={!!done}
                onChange={(e) => onGive(many ? (e.currentTarget.checked ? [...given, o] : given.filter((x) => x !== o)) : o)} />
              <span>{line(o)}{done && isRight(o) ? <span class="vh"> (right answer)</span> : null}</span>
            </label>
          ))}
          {err ? <p class="err" role="alert">{err}</p> : null}
        </fieldset>
      ) : (
        <div>
          <p class="ask">{line(q.ask)}</p>
          {done ? (done.shown || done.given === null ? null : <p>Your answer: <strong>{givenText(q, done.given)}</strong></p>) : (
            <div class="ansbox"><NumberField label={q.label || (q.kind === 'p' ? 'p-value' : `Your answer${q.unit ? ` (${q.unit})` : ''}`)} value={given}
              onInput={onGive} error={err} hint={howTo(q)} inputMode={q.kind === 'p' ? 'text' : 'decimal'} /></div>
          )}
        </div>
      )}
    </>
  );
}

/** One question with its answer box and, once answered, the marking and the working. `done` is its mark: { given, ok, note, shown }. */
export function QuestionCard({ q, heading, done, onMark, children }) {
  const [given, setGiven] = useState(q.kind === 'multi' ? [] : '');
  const [err, setErr] = useState('');
  const form = useRef(null), box = useRef(null), wasDone = useRef(!!done);
  const submit = (e) => {
    e.preventDefault();
    if (done) return;
    const r = mark(q, given);
    if (r.error) { setErr(r.error); return; }
    setErr('');
    onMark({ given, ok: r.ok, note: r.note });
  };
  // Once marked: the button for the next question takes the focus, which also closes the keyboard of a phone, and the working comes into view.
  useEffect(() => {
    if (!done || wasDone.current) return;
    const go = form.current?.querySelector('.go');
    if (go) go.focus({ preventScroll: true }); else document.activeElement?.blur?.();
    box.current?.scrollIntoView({ block: 'nearest' });
  }, [!!done]);
  return (
    <form class="question" onSubmit={submit} ref={form}>
      {heading}
      <QuestionBody q={q} given={given} onGive={(v) => { setErr(''); setGiven(v); }} done={done} err={err} />
      {!done ? (
        <div class="btn-row">
          <button type="submit" class="btn primary">Check</button>
          <button type="button" class="btn ghost" onClick={() => onMark({ given: null, ok: false, note: '', shown: true })}>Show the answer</button>
        </div>
      ) : null}
      <div class="feedback" aria-live="polite" ref={box}>
        {done ? (
          <Callout kind={done.ok || done.shown ? 'info' : 'warn'} mark={done.ok ? 'Correct' : done.shown ? 'Answer' : 'Not quite'}>
            {done.note ? <p>{done.note}</p> : null}
            {done.ok && q.options ? null : <p><strong>{done.shown ? '' : 'Answer: '}{answerText(q)}</strong></p>}
            {q.solution.map((t) => <p>{line(t)}</p>)}
          </Callout>
        ) : null}
      </div>
      {done ? children : null}
    </form>
  );
}

/** Dots for the questions of a round: right, wrong, still to come. */
const Dots = ({ marks, n, at }) => <span class="dots" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i class={marks[i] ? (marks[i].ok ? 'yes' : 'no') : i === at ? 'now' : ''} />)}</span>;

/** A round of questions, one at a time. */
function Round({ questions, marks, setMarks, title, onEnd }) {
  const n = questions.length;
  const [at, setAt] = useState(Math.min(marks.length, n - 1));
  const head = useRef(null);
  const next = () => {
    if (at + 1 >= n) { onEnd(); return; }
    setAt(at + 1);
    setTimeout(() => { head.current?.focus({ preventScroll: true }); head.current?.scrollIntoView({ block: 'nearest' }); }, 0);
  };
  const right = marks.filter((m) => m.ok).length;
  return (
    <QuestionCard key={at} q={questions[at]} done={marks[at]} onMark={(m) => setMarks([...marks.slice(0, at), m])}
      heading={(
        <div class="qtop">
          <h2 class="qhead" ref={head} tabIndex={-1}>{title} {at + 1} of {n}</h2>
          <span class="score"><Dots marks={marks} n={n} at={at} /> {marks.length ? `${right} of ${marks.length} right` : ''}</span>
        </div>
      )}>
      <div class="btn-row"><button type="button" class="btn primary go" onClick={next}>{at + 1 >= n ? 'See your result' : 'Next question'} <span class="arw">{'→'}</span></button></div>
    </QuestionCard>
  );
}

/** Questions to look at again, each behind its first words. With marks: what was answered; without: the options too, for the teacher. */
export const QuestionList = ({ questions, marks = null }) => (
  <ol class="review">
    {questions.map((q, i) => (
      <li class={marks ? (marks[i].ok ? 'yes' : 'no') : undefined}>
        <Disclose title={<span>{marks ? <span class="vh">{marks[i].ok ? 'Right: ' : 'Wrong: '}</span> : null}{q.stem.length > 90 ? `${unmark(q.stem).slice(0, 88).replace(/\s+\S*$/, '')}…` : unmark(q.stem)}</span>}>
          <p>{line(q.stem)}</p>
          {q.table ? <QuestionTable {...q.table} /> : null}
          <p><strong>{line(q.ask)}</strong></p>
          {marks ? <p>Your answer: {givenText(q, marks[i].given)}. {marks[i].ok ? '' : <span>Right answer: <strong>{answerText(q)}</strong>.</span>}</p>
            : q.options ? <ul>{q.options.map((o) => <li>{(Array.isArray(q.answer) ? q.answer.includes(o) : o === q.answer) ? <strong>{line(o)} (right)</strong> : line(o)}</li>)}</ul> : <p>Answer: <strong>{answerText(q)}</strong></p>}
          {q.solution.map((t) => <p>{line(t)}</p>)}
        </Disclose>
      </li>
    ))}
  </ol>
);

/** The result of a finished round, with every question to look at again. */
function Review({ questions, marks, children, best }) {
  const right = marks.filter((m) => m.ok).length, n = questions.length;
  return (
    <div class="stack">
      <h2>Your Result</h2>
      <p class="verdict-line mono">{right} of {n} right ({scoreOf(marks, n)}%){best}</p>
      {children}
      <h3>The Questions Again</h3>
      <QuestionList questions={questions} marks={marks} />
    </div>
  );
}

export function PracticePage({ bank, config, preset, modules = [] }) {
  const settings = useSettings();
  const key = `${settings.appId}:practice:${bank.id}`; // research:practice:tests in #RESEARCH-APP
  const newest = bank.version || 1;
  const kept = useRef(null);
  if (!kept.current) kept.current = readRecord(store.get(key, null));
  const save = (patch) => { kept.current = { ...kept.current, ...patch }; store.set(key, kept.current); };
  const fresh = (depth) => ({ depth, seed: newNumber(), version: newest });

  // The set in the address comes first, then one left unfinished, then a new one at the depth chosen in the app.
  const [start] = useState(() => {
    const asked = preset?.set ? readCode(preset.set, { depth: settings.level, newest }) : {};
    const now = kept.current.now, left = now ? readCode(now.code, { newest }).set : null;
    if (left && now.marks.length && now.marks.length <= PER_SET && (!asked.set || codeOf(asked.set) === now.code)) return { set: left, marks: now.marks, resumed: true };
    return { set: asked.set || fresh(DEPTHS.includes(settings.level) ? settings.level : 'intermediate'), marks: [], problem: asked.error };
  });
  const [set, setSet] = useState(start.set);
  const [marks, setMarksOnly] = useState(start.marks);
  const [ended, setEnded] = useState(false);
  const [again, setAgain] = useState(null); // the questions missed: { questions, marks, ended }
  const [codeBox, setCodeBox] = useState('');
  const [codeErr, setCodeErr] = useState(start.problem || '');
  const [msg, setMsg] = useState('');
  const code = codeOf(set);
  const questions = useMemo(() => makeSet(bank, set), [code]);

  const setMarks = (m) => { setMarksOnly(m); save({ now: { code, marks: m.map(({ given, ok }) => ({ given, ok })) } }); };
  // A set begun here takes the place of the one in the address, so that Back returns to it.
  const ownAddress = () => { try { if (location.hash.startsWith(`#/practice/${bank.id}?`)) history.replaceState(null, '', `#/practice/${bank.id}`); } catch { /* the address stays */ } };
  const begin = (s) => { ownAddress(); setSet(s); setMarksOnly([]); setEnded(false); setAgain(null); setMsg(''); setCodeErr(''); save({ now: null }); };
  const end = () => {
    const score = scoreOf(marks, questions.length), was = kept.current.best[set.depth];
    save({ now: null, best: { ...kept.current.best, [set.depth]: was === null ? score : Math.max(was, score) } });
    setEnded(true);
    window.scrollTo(0, 0);
  };
  const load = (e) => {
    e.preventDefault();
    const r = readCode(codeBox, { depth: set.depth, newest });
    if (r.error) { setCodeErr(r.error); return; }
    setCodeBox(''); begin(r.set);
  };
  const paper = () => {
    const file = `practice-${bank.id}-${code.toLowerCase().replace('.', '-')}.docx`;
    const bytes = docxBytes(paperBlocks(questions, { title: bank.title, code, depth: set.depth, app: config.name }), { title: `${bank.title}: set ${code}` });
    setMsg(downloadText(file, bytes, DOCX_TYPE) ? `Saved ${file}, with the answers on the last page.` : 'This browser did not allow the download.');
  };
  const link = () => `${location.href.split('#')[0]}#/practice/${bank.id}?set=${code}`;
  const best = kept.current.best[set.depth];
  const missed = questions.filter((_, i) => marks[i] && !marks[i].ok);
  const hasLesson = modules.some((m) => m.id === bank.id && m.lesson), hasTool = modules.some((m) => m.id === bank.id && m.tool);
  const deeper = DEPTHS[DEPTHS.indexOf(set.depth) + 1];

  return (
    <div>
      <PageHead crumbs={[{ label: 'Practice', href: '#/practice' }, { label: STAGES.find((s) => s.id === bank.stage)?.label || '' }]} title={bank.title} lede={bank.lede} />
      <div class="levels">
        <Seg label="Depth" value={set.depth} onChange={(d) => { if (d !== set.depth) { settings.update({ level: d }); begin(fresh(d)); } }} options={DEPTHS.map((d) => ({ value: d, label: DEPTH_NAME[d] }))} />
      </div>
      <div class="split practice">
        <section class="panel" aria-label="Question">
          {again && !again.ended ? (
            <Round key={`again-${code}`} title="Missed question" questions={again.questions} marks={again.marks} setMarks={(m) => setAgain({ ...again, marks: m })} onEnd={() => setAgain({ ...again, ended: true })} />
          ) : ended ? (
            <Review questions={again ? again.questions : questions} marks={again ? again.marks : marks} best={!again && best !== null && best > scoreOf(marks, questions.length) ? `. Your best at this depth: ${best}%` : ''}>
              <div class="btn-row">
                {missed.length && !again ? <button type="button" class="btn primary" onClick={() => setAgain({ questions: missed, marks: [], ended: false })}>Try the {missed.length === 1 ? 'one' : missed.length} you missed</button> : null}
                <button type="button" class={`btn ${missed.length && !again ? 'ghost' : 'primary'}`} onClick={() => begin(fresh(set.depth))}>New set</button>
                {deeper && !again && scoreOf(marks, questions.length) >= 80 ? <button type="button" class="btn ghost" onClick={() => { settings.update({ level: deeper }); begin(fresh(deeper)); }}>Go on to {DEPTH_NAME[deeper]}</button> : null}
                {hasLesson ? <a class="btn ghost" href={`#/learn/${bank.id}`}>Read the lesson</a> : null}
              </div>
            </Review>
          ) : (
            <Round key={code} title="Question" questions={questions} marks={marks} setMarks={setMarks} onEnd={end} />
          )}
        </section>
        <aside class="panel stack" aria-labelledby="set-h">
          <h2 id="set-h">Set <span class="mono">{code}</span></h2>
          <p class="small">{start.resumed && marks.length ? 'You left this set unfinished; it goes on where you stopped. ' : ''}{questions.length} questions with new numbers in every set. {hasTool ? <span>You can look things up in <a href={`#/tool/${bank.id}`}>the tool</a>: the set waits for you.</span> : null}</p>
          <div class="btn-row">
            <button type="button" class="btn ghost small" onClick={() => begin(fresh(set.depth))}>New set</button>
          </div>
          <h3>For a Class</h3>
          <p class="small">The same code gives everyone the same questions.</p>
          <div class="btn-row">
            <CopyButton text={link} label="Copy the link to this set" />
            <button type="button" class="btn ghost small" onClick={paper}>Question paper (Word)</button>
          </div>
          {msg ? <p class="small" role="status">{msg}</p> : null}
          <form class="codeform" onSubmit={load}>
            <TextField label="Open a set by its code" value={codeBox} onInput={(v) => { setCodeBox(v); setCodeErr(''); }} error={codeErr} placeholder="I1234" />
            <button type="submit" class="btn ghost small">Open this set</button>
          </form>
        </aside>
      </div>
    </div>
  );
}

/** The practice page of a bank, for the registry. */
export const practiceOf = (bank) => { const Page = (props) => <PracticePage bank={bank} {...props} />; Page.bank = bank; return Page; };
