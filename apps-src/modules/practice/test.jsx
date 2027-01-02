/* Class tests: a page to open one by its code, one for the teacher who makes it, one for the projector, and the test itself,
 * with its result at the end. The questions and the code come from engine/classtest.js; nothing leaves the device. */
import { useState, useEffect, useMemo, useRef } from 'preact/hooks';
import { DEPTHS, DEPTH_NAME, mark } from '../../engine/practice.js';
import {
  COUNTS, EDITIONS, NEWEST, PAPERS, arrange, depthWords, isBlank, makeTest, newDraw, nextDraw, openQuestions, readTestCode, readTests, slipText, testCode, testPaper, testResult,
} from '../../engine/classtest.js';
import { qrCode, qrPath } from '../../engine/qr.js';
import { docxBytes, DOCX_TYPE } from '../../engine/docx.js';
import { andList } from '../../engine/format.js';
import { Callout, CopyButton, PageHead, Seg, SelectField, TextField, Tick, downloadText, store, useSettings } from '../../ui/core.jsx';
import { Disclose } from '../../ui/results.jsx';
import { stagesOf } from '../stages.js';
import { pathsOf } from '../learn/paths.js';
import { QuestionBody, QuestionList } from './page.jsx';
import { ClassResults } from './class-results.jsx';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const testHref = (code, more = '') => `#/test?c=${code}${more}`;
const day = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const CRUMBS = [{ label: 'Practice', href: '#/practice' }];
const CRUMBS2 = [...CRUMBS, { label: 'Class Test', href: '#/test' }];

/* ------------------------------------------------------- open a test --- */
function OpenTest({ kept, typed = '', problem = '' }) {
  const [code, setCode] = useState(typed), [err, setErr] = useState(problem);
  const open = (e) => { e.preventDefault(); const r = readTestCode(code); if (r.error) setErr(r.error); else location.hash = testHref(r.code); };
  const now = kept.now, answered = now ? Object.values(now.given).filter((g) => !isBlank(g)).length : 0;
  return (
    <div>
      <PageHead crumbs={CRUMBS} title="Class Test" lede="Questions from several topics under one code. Everybody gets the same questions, and the answers are shown at the end." />
      <div class="split">
        <section class="panel stack" aria-labelledby="ot-h">
          <h2 id="ot-h">Take a Test</h2>
          <form class="stack" onSubmit={open}>
            <TextField label="Code of the test" value={code} onInput={(v) => { setCode(v); setErr(''); }} error={err} placeholder="1PK8-1X00-000V" hint="It stands on the board, beside the QR code" />
            <div class="btn-row"><button type="submit" class="btn primary">Open the test</button></div>
          </form>
          {now ? <Callout mark="Still open"><p>Test {now.code}: {plural(answered, 'question')} answered. <a href={testHref(now.code)}>Go on with it</a></p></Callout> : null}
          {kept.done.length ? (
            <>
              <h3>Handed In</h3>
              <ul class="testlist">{kept.done.filter((a, i, all) => all.findIndex((b) => b.code === a.code) === i).map((a) => <li><a href={testHref(a.code)}><span class="t mono">{a.code}</span><span class="n">{a.of ? `${a.right} of ${a.of}, ` : ''}{day(a.to)}</span></a></li>)}</ul>
            </>
          ) : null}
        </section>
        <section class="panel stack" aria-labelledby="ft-h">
          <h2 id="ft-h">For Teachers</h2>
          <p>Choose topics, depth and length. You get a code for the board, a link for the group, and a question paper in Word, in up to four orders for neighbours in the hall.</p>
          <div class="btn-row"><a class="btn ghost" href="#/test?make=1">Make a test <span class="arw">{'→'}</span></a></div>
          <p>Afterwards the slips of your students, or answers typed from paper, give you the marks, the questions that most got wrong, and what to teach again.</p>
          <div class="btn-row"><a class="btn ghost" href="#/test?results=1">Results of a class <span class="arw">{'→'}</span></a></div>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- make a test --- */
function Topics({ stages, topics, set, titles }) {
  const flip = (id) => set(topics.includes(id) ? topics.filter((x) => x !== id) : [...topics, id]);
  return stages.map(({ id, label, ids }) => {
    const on = ids.filter((x) => topics.includes(x)).length;
    return (
      <Disclose key={id} title={`${label}: ${on ? `${on} of ${ids.length}` : 'none'}`}>
        <div class="stack">
          <div class="toggles">{ids.map((x) => <button type="button" aria-pressed={topics.includes(x) ? 'true' : 'false'} onClick={() => flip(x)}>{titles[x]}</button>)}</div>
          <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => set(on === ids.length ? topics.filter((x) => !ids.includes(x)) : [...new Set([...topics, ...ids])])}>{on === ids.length ? 'None of these' : 'All of these'}</button></div>
        </div>
      </Disclose>
    );
  });
}

function MakeTest({ config, kept, save, banks, titles, modules, path }) {
  const all = EDITIONS[NEWEST].topics.filter((t) => banks[t]), paths = pathsOf(modules.filter((m) => m.lesson && banks[m.id]).map((m) => m.id));
  const from = (id) => (paths.find((p) => p.id === id)?.steps || []).map((s) => s.id).filter((x) => all.includes(x));
  const [M, setM] = useState(() => { const m = kept.make, own = m.topics.filter((t) => all.includes(t)); return { ...m, topics: path && from(path).length ? from(path) : own, draw: m.draw ?? newDraw() }; });
  const [msg, setMsg] = useState('');
  useEffect(() => { if (path && M.topics.length) save({ make: M }); }, []); // so that the way back from the board leads to the same test
  const set = (patch) => { const next = { ...M, ...patch }; setM(next); setMsg(''); save({ make: next }); };
  const stages = stagesOf(config).map((s) => ({ ...s, ids: modules.filter((m) => m.stage === s.id && all.includes(m.id)).map((m) => m.id) })).filter((s) => s.ids.length);
  const same = paths.find((p) => { const t = from(p.id); return t.length === M.topics.length && t.every((x) => M.topics.includes(x)); });
  const test = { edition: NEWEST, topics: M.topics, depths: M.depths, n: M.n, draw: M.draw }, ok = M.topics.length > 0 && M.depths.length > 0;
  const code = ok ? testCode(test) : '', questions = useMemo(() => (ok ? makeTest(banks, test) : null), [code]);
  const min = M.minutes ? `&min=${M.minutes}` : '', link = () => `${location.href.split('#')[0]}${testHref(code, min)}`, title = M.title.trim() || 'Class Test';
  const word = (what) => {
    const file = `test-${code.toLowerCase()}${what === 'answers' ? '-answers' : ''}.docx`;
    const bytes = docxBytes(testPaper(questions, { code, title, app: config.name, what, papers: M.papers, minutes: M.minutes }), { title });
    setMsg(downloadText(file, bytes, DOCX_TYPE) ? `Saved ${file}.` : 'This browser did not allow the download.');
  };
  const per = ok ? M.n / M.topics.length : 0;
  return (
    <div>
      <PageHead crumbs={CRUMBS2} title="Make a Test" lede="One code gives the whole class the same questions, on phones and on paper." />
      <div class="split">
        <section class="panel stack" aria-labelledby="mt-h">
          <h2 id="mt-h">What Is Asked</h2>
          {paths.length ? <SelectField label="Topics of a path" value={same ? same.id : ''} onChange={(id) => set({ topics: id ? from(id) : [] })} options={[{ value: '', label: M.topics.length ? 'My own choice' : 'Choose a path, or topics below' }, ...paths.map((p) => ({ value: p.id, label: p.title }))]} /> : null}
          <div class="stack tight"><Topics stages={stages} topics={M.topics} set={(topics) => set({ topics })} titles={titles} /></div>
          <fieldset class="plainset"><legend class="label">Depth</legend>
            <div class="row-gap">{DEPTHS.map((d) => <Tick label={DEPTH_NAME[d]} checked={M.depths.includes(d)} onChange={(v) => set({ depths: DEPTHS.filter((x) => (x === d ? v : M.depths.includes(x))) })} />)}</div>
          </fieldset>
          <div class="fields">
            <SelectField label="Questions" value={String(M.n)} onChange={(v) => set({ n: Number(v) })} options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))} />
            <SelectField label="Time" value={String(M.minutes)} onChange={(v) => set({ minutes: Number(v) })} options={[0, 5, 10, 15, 20, 30, 45, 60, 90].map((n) => ({ value: String(n), label: n ? `${n} minutes` : 'No clock' }))} />
          </div>
        </section>
        <section class="panel stack result-panel" aria-labelledby="mc-h">
          {!ok ? <><h2 id="mc-h">Your Test</h2><p>{M.topics.length ? 'Tick at least one depth.' : 'Choose a path or some topics, and the code appears here.'}</p></> : (
            <>
              <h2 id="mc-h">Your Test</h2>
              <p class="testcode mono" aria-live="polite">{code}</p>
              <p>{plural(questions.length, 'question')} from {plural(Math.min(M.topics.length, M.n), 'topic')}. {depthWords(M.depths)} depth{M.depths.length > 1 ? ', the easier ones first' : ''}.</p>
              {questions.length < M.n ? <Callout kind="warn"><p>These topics hold only {questions.length} different questions at this depth. Add a topic or a depth for more.</p></Callout> : null}
              {per < 1 ? <Callout kind="warn"><p>{M.topics.length} topics, and only {M.n} questions: some topics will not come up.</p></Callout> : null}
              <div class="btn-row">
                <a class="btn primary" href={testHref(code, `${min}&board=1`)}>Show it on the board <span class="arw">{'→'}</span></a>
                <CopyButton text={link} label="Copy the link" />
              </div>
              <div class="btn-row">
                <button type="button" class="btn ghost small" onClick={() => set({ draw: nextDraw(M.draw) })}>Other questions</button>
                <a class="btn ghost small" href={testHref(code, min)}>Try it yourself</a>
              </div>
              <p class="small">Ask the class to open the app once beforehand. After that the test works without internet.</p>
              <h3>On Paper</h3>
              <div class="fields pair">
                <TextField label="Title of the paper" value={M.title} onInput={(v) => set({ title: v })} placeholder="Class Test" />
                <SelectField label="Orders" value={String(M.papers)} onChange={(v) => set({ papers: Number(v) })} options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: n === 1 ? 'One paper' : `${n} papers, ${PAPERS[0]} to ${PAPERS[n - 1]}` }))} hint="The same questions in another order, for neighbours" />
              </div>
              <div class="btn-row">
                <button type="button" class="btn ghost small" onClick={() => word('paper')}>Question paper (Word)</button>
                <button type="button" class="btn ghost small" onClick={() => word('answers')}>Answers (Word)</button>
              </div>
              {msg ? <p class="small" role="status">{msg}</p> : null}
              <Disclose title="Look at the questions"><QuestionList key={code} questions={questions} /></Disclose>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------------------------------------------------- for the projector --- */
function Board({ code, questions, minutes, config }) {
  const here = `${location.href.split('#')[0]}${testHref(code, minutes ? `&min=${minutes}` : '')}`, qr = qrCode(here);
  return (
    <div class="board">
      <PageHead crumbs={[...CRUMBS2, { label: 'Make a test', href: '#/test?make=1' }]} title="Class Test" lede={`${plural(questions.length, 'question')}${minutes ? `, ${minutes} minutes` : ''}. Scan the QR code with your camera, or type the letters and numbers.`} />
      {qr ? <svg class="qr" viewBox={`0 0 ${qr.size + 8} ${qr.size + 8}`} role="img" aria-label={`QR code of the link to test ${code}`} shapeRendering="crispEdges"><rect width="100%" height="100%" fill="#fff" /><path d={qrPath(qr)} fill="#000" /></svg> : null}
      <div>
        <p class="testcode mono">{code}</p>
        <p>In {config.name}: Practice, then Class Test.</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------- taking the test --- */
function StartTest({ code, paper, titles, test, minutes, kept, begin }) {
  const [who, setWho] = useState(kept.who), other = kept.now && kept.now.code !== code ? kept.now : null;
  return (
    <div>
      <PageHead crumbs={CRUMBS2} title="Class Test" lede={`${plural(paper.length, 'question')} ${test.topics.length > 4 ? `from ${test.topics.length} topics` : `on ${andList(test.topics.map((t) => titles[t]))}`}.`} />
      <section class="panel stack narrow" aria-labelledby="st-h">
        <h2 id="st-h">Before You Start</h2>
        <ul class="rules">
          <li>One mark for each question, and nothing off for a wrong answer.</li>
          <li>The questions come in an order of your own. You can go back and change an answer until you hand in.</li>
          <li>The answers and the working are shown after that.</li>
          {minutes ? <li><strong>You have {minutes} minutes</strong> from the moment you press Start.</li> : null}
        </ul>
        <div class="fields">
          <TextField label="Name" value={who.name} onInput={(name) => setWho({ ...who, name })} />
          <TextField label="Roll number" value={who.roll} onInput={(roll) => setWho({ ...who, roll })} />
        </div>
        <p class="small">Both are for the slip that you can send to your teacher at the end. They stay on this device until you send it.</p>
        {other ? <Callout kind="warn"><p>Test {other.code} is still open. It is handed in as it is when you start this one.</p></Callout> : null}
        <div class="btn-row"><button type="button" class="btn primary" onClick={() => begin(who)}>Start the test</button></div>
      </section>
    </div>
  );
}

function RunTest({ attempt, questions, update, handIn }) {
  const n = questions.length, given = attempt.given;
  const [at, setAt] = useState(() => Math.max(0, questions.findIndex((q) => isBlank(given[q.no]))));
  const [err, setErr] = useState(''), [asking, setAsking] = useState(false), [left, setLeft] = useState(null);
  const head = useRef(null), end = useRef(handIn), ask = useRef(null);
  end.current = handIn;
  useEffect(() => { if (asking) ask.current?.focus({ preventScroll: true }); }, [asking]);
  useEffect(() => {
    if (!attempt.minutes) return undefined;
    const tick = () => { const s = attempt.minutes * 60 - (Date.now() - attempt.from) / 1000; setLeft(Math.max(0, s)); if (s <= 0) end.current(true); };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [attempt.from, attempt.minutes]);
  const q = questions[at], value = given[q.no] ?? (q.kind === 'multi' ? [] : ''), open = openQuestions(questions, given);
  const go = (to) => {
    const bad = !isBlank(value) && mark(q, value).error;
    if (bad && !err) { setErr(`${bad}. Or go on, and it counts as wrong.`); return; }
    setErr(''); setAsking(false); setAt(to);
    setTimeout(() => { head.current?.focus({ preventScroll: true }); head.current?.scrollIntoView({ block: 'nearest' }); }, 0);
  };
  const places = (xs) => andList(xs.slice(0, 12).map(String)) + (xs.length > 12 ? ' and others' : '');
  return (
    <div class="testrun">
      <div class="qtop">
        <h1 class="qhead" ref={head} tabIndex={-1}>Question {at + 1} of {n}</h1>
        {left !== null ? <span class={`clock mono${left < 60 ? ' late' : ''}`} role="timer">{clock(left)}<span class="vh"> left</span></span> : null}
        <span class="vh" role="status">{left === null || left > 300 ? '' : left > 60 ? 'Five minutes left' : 'One minute left'}</span>
      </div>
      <form class="panel question" onSubmit={(e) => { e.preventDefault(); if (at + 1 < n) go(at + 1); }}>
        <QuestionBody key={q.no} q={q} given={value} onGive={(v) => { setErr(''); update({ ...given, [q.no]: v }); }} err={err} />
        <div class="btn-row">
          {at > 0 ? <button type="button" class="btn ghost" onClick={() => go(at - 1)}>Back</button> : null}
          {at + 1 < n ? <button type="submit" class="btn primary">Next <span class="arw">{'→'}</span></button> : null}
        </div>
      </form>
      <section class="panel stack" aria-labelledby="aq-h">
        <h2 id="aq-h">{n - open.blank.length} of {n} Answered</h2>
        <div class="qgrid">{questions.map((x, i) => <button type="button" class={[open.unread.includes(i + 1) ? 'odd' : isBlank(given[x.no]) ? '' : 'full'].join('')} aria-current={i === at ? 'true' : undefined} aria-label={`Question ${i + 1}${isBlank(given[x.no]) ? ', not answered' : ', answered'}`} onClick={() => go(i)}>{i + 1}</button>)}</div>
        {asking ? (
          <div class="stack nofocus" role="group" aria-label="Hand in" ref={ask} tabIndex={-1}>
            {open.blank.length ? <p>Not answered: {places(open.blank)}.</p> : null}
            {open.unread.length ? <p>Cannot be read as a number: {places(open.unread)}.</p> : null}
            <p><strong>{open.blank.length || open.unread.length ? 'Hand in all the same?' : `All ${n} are answered. Hand in?`}</strong> After that you cannot change anything.</p>
            <div class="btn-row"><button type="button" class="btn primary" onClick={() => handIn(false)}>Yes, hand in</button><button type="button" class="btn ghost" onClick={() => setAsking(false)}>Not yet</button></div>
          </div>
        ) : <div class="btn-row"><button type="button" class={`btn ${open.blank.length ? 'ghost' : 'primary'}`} onClick={() => setAsking(true)}>Hand in</button></div>}
      </section>
    </div>
  );
}

function TestResult({ tries, paper, test, titles, modules, again }) {
  const [at, setAt] = useState(0), attempt = tries[Math.min(at, tries.length - 1)];
  const r = useMemo(() => testResult(paper, attempt.given), [attempt]), took = Math.max(1, Math.round((attempt.to - attempt.from) / 60000));
  const head = useRef(null); useEffect(() => { head.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, []);
  const slip = slipText({ code: attempt.code, name: attempt.name, roll: attempt.roll, questions: paper, given: attempt.given, minutes: took, tries: attempt.tries });
  const has = (id, k) => modules.some((m) => m.id === id && m[k]), rows = [...r.byTopic].sort((a, b) => a.right / a.n - b.right / b.n);
  return (
    <div>
      <div ref={head} tabIndex={-1} class="nofocus"><PageHead crumbs={CRUMBS2} title="Your Result" lede={`Test ${attempt.code}, handed in on ${day(attempt.to)}.`} /></div>
      <div class="split">
        <section class="panel stack" aria-labelledby="re-h">
          <h2 id="re-h">{r.right} of {r.n} Right</h2>
          <p>{r.score}% in {plural(took, 'minute')}{attempt.tries > 1 ? `, at try ${attempt.tries}` : ''}.{attempt.minutes && attempt.to - attempt.from >= attempt.minutes * 60000 ? ' The time was over, and the test was handed in as it was.' : ''}</p>
          <ul class="bytopic">
            {rows.map((x) => (
              <li>
                <span class="t">{titles[x.id]}</span>
                <span class="dots" aria-hidden="true">{Array.from({ length: x.n }, (_, i) => <i class={i < x.right ? 'yes' : 'no'} />)}</span>
                <span class="n">{x.right} of {x.n}</span>
                {x.right < x.n && has(x.id, 'lesson') ? <span class="l"><a href={`#/learn/${x.id}`}>Read the lesson</a></span> : null}
              </li>
            ))}
          </ul>
          {tries.length > 1 ? <Seg name="Which try" value={at} onChange={setAt} options={tries.map((a, i) => ({ value: i, label: `Try ${a.tries}: ${a.right} of ${a.of}` }))} /> : null}
          <div class="btn-row">
            <a class="btn primary" href={testHref(testCode({ ...test, draw: nextDraw(test.draw) }))}>Another test like this</a>
            <button type="button" class="btn ghost" onClick={again}>Take it again</button>
          </div>
        </section>
        <section class="panel stack" aria-labelledby="sl-h">
          <h2 id="sl-h">For Your Teacher</h2>
          <p class="small">This slip holds your name, your roll number and your answers. Send it to your teacher, not to the whole group.</p>
          <pre class="code slip">{slip}</pre>
          <div class="btn-row">
            <CopyButton text={slip} label="Copy the slip" />
            <a class="btn ghost small" href={`https://wa.me/?text=${encodeURIComponent(slip)}`} target="_blank" rel="noopener">Send by WhatsApp</a>
          </div>
        </section>
      </div>
      <section class="panel stack" aria-labelledby="qa-h">
        <h2 id="qa-h">The Questions Again</h2>
        <p class="small">In the order of the paper, which is the same for the whole class.</p>
        <QuestionList questions={paper} marks={r.marks} />
      </section>
    </div>
  );
}

function TakeTest({ code, test, paper, titles, modules, minutes, kept, save }) {
  const now = kept.now && kept.now.code === code ? kept.now : null, tries = kept.done.filter((a) => a.code === code), last = tries[0];
  const [again, setAgain] = useState(false);
  const mine = useMemo(() => (now ? arrange(paper, now.order, code) : null), [code, now?.order]);
  /** The attempt as handed in, with its score for the list. */
  const closed = (a, to, qs) => { const r = qs ? testResult(qs, a.given) : null; return { ...a, to, right: r ? r.right : 0, of: r ? r.n : 0 }; };
  const begin = (who) => {
    const old = kept.now ? [closed(kept.now, Date.now(), null)] : [];
    setAgain(false);
    save({ who, now: { code, given: {}, ...who, order: 4 + Math.floor(Math.random() * 99990), from: Date.now(), to: 0, minutes, tries: last ? last.tries + 1 : 1 }, done: [...old, ...kept.done].slice(0, 12) });
    window.scrollTo(0, 0);
  };
  const handIn = (late) => { if (!kept.now) return; const to = late ? now.from + now.minutes * 60000 : Date.now(); save({ now: null, done: [closed(now, to, paper), ...kept.done].slice(0, 12) }); };
  if (now) return <RunTest attempt={now} questions={mine} update={(given) => save({ now: { ...now, given } })} handIn={handIn} />;
  if (last && !again) return <TestResult key={last.to} tries={tries} paper={paper} test={test} titles={titles} modules={modules} again={() => { setAgain(true); window.scrollTo(0, 0); }} />;
  return <StartTest code={code} paper={paper} titles={titles} test={test} minutes={minutes} kept={kept} begin={begin} />;
}

/* -------------------------------------------------------------- the page --- */
export function TestPage({ config, modules = [], preset = {} }) {
  const { appId } = useSettings(), key = `${appId}:classtest`;
  const [kept, setKept] = useState(() => readTests(store.get(key, null)));
  const latest = useRef(kept);
  const save = (patch) => { latest.current = { ...latest.current, ...patch }; store.set(key, latest.current); setKept(latest.current); };
  const ready = modules.filter((m) => m.status === 'ready' && m.practice);
  const banks = Object.fromEntries(ready.map((m) => [m.id, m.practice.bank])), titles = Object.fromEntries(ready.map((m) => [m.id, m.topic || m.title]));
  const all = { config, modules, kept, save, banks, titles };
  if (preset.results !== undefined) return <ClassResults {...all} crumbs={CRUMBS2} />;
  if (preset.c === undefined) return preset.make !== undefined || preset.path ? <MakeTest {...all} path={preset.path} /> : <OpenTest {...all} />;
  const { test, code, error } = readTestCode(preset.c);
  if (error) return <OpenTest {...all} typed={preset.c} problem={error} />;
  const paper = makeTest(banks, test), minutes = Math.min(600, Math.max(0, Math.round(Number(preset.min)) || 0));
  if (!paper) return <OpenTest {...all} typed={code} problem="This test has topics that are not in this app. Open its link, or use the app in which it was made" />;
  return preset.board ? <Board {...all} code={code} questions={paper} minutes={minutes} /> : <TakeTest {...all} code={code} test={test} paper={paper} minutes={minutes} />;
}
