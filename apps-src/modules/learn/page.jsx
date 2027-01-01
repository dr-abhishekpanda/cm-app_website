/* The page of a lesson, the same for every topic: one text at three depths, figures to try, a question to check yourself,
 * and the way on to the tool and the practice set.
 *
 * lesson = { id, stage, title, lede, bank, refs: [ids in modules/refs.js], sections: [{ title, depth, body }] }
 * `body` is a component, so nothing is calculated before the section is read. Its numbers come from the engine, never typed. */
import { createContext } from 'preact';
import { useContext, useRef, useState } from 'preact/hooks';
import { DEPTHS, DEPTH_NAME, oneQuestion } from '../../engine/practice.js';
import { PageHead, Seg, Tick, store, useSettings } from '../../ui/core.jsx';
import { Disclose, Refs } from '../../ui/results.jsx';
import { toolHref } from '../presets.js';
import { REFS } from '../refs.js';
import { STAGES } from '../stages.js';
import { QuestionCard } from '../practice/page.jsx';
import { WayOn } from './paths.jsx';

const Lesson = createContext({ modules: [], bank: null });

const deep = (d) => Math.max(0, DEPTHS.indexOf(d || 'basic'));

/* ------------------------------------------------- parts for the texts --- */
/** A link to a tool or another lesson; plain words in an app that does not have it. */
export function ToolLink({ id, preset, children }) {
  const { modules } = useContext(Lesson);
  return modules.some((m) => m.id === id && m.status === 'ready' && m.tool) ? <a href={toolHref(id, preset)}>{children}</a> : <span>{children}</span>;
}
export function LessonLink({ id, children }) {
  const { modules } = useContext(Lesson);
  return modules.some((m) => m.id === id && m.status === 'ready' && m.lesson) ? <a href={`#/learn/${id}`}>{children}</a> : <span>{children}</span>;
}

/** A figure with its caption. */
export const Figure = ({ caption, children }) => <figure class="lfig">{children}{caption ? <figcaption class="figcap">{caption}</figcaption> : null}</figure>;

/** Something to try: controls, a figure and what it shows. */
export const Explore = ({ title, children }) => <div class="explore stack"><h3>{title}</h3>{children}</div>;

/** The steps of a calculation, one line each. */
export const Steps = ({ lines }) => <div class="working">{lines.map((l) => <div>{typeof l === 'string' ? l.replace(/₹ /g, '₹\u00a0') : l}</div>)}</div>;

/** A table to read. On a phone a table of words becomes one block for each row, with the names of the columns beside the words.
    A table that shows what a spreadsheet looks like (sheet: its name) stays a table, and scrolls in its own box. */
export function LessonTable({ columns, rows, numeric = [], caption, sheet = null, blocks = !sheet && !numeric.length && columns.length > 2 }) {
  return (
    <div class={`tablewrap${blocks ? ' blocks' : ''}`} tabIndex={sheet ? 0 : undefined} role={sheet ? 'region' : undefined} aria-label={sheet || undefined}>
      <table class={`table compact ${sheet ? 'asgrid' : numeric.length ? 'wrap1' : 'wrap1 wrapall'}`}>
        {caption ? <caption>{caption}</caption> : null}
        <thead><tr>{columns.map((c, i) => <th scope="col" class={numeric.includes(i) ? 'num' : undefined}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr>{r.map((c, i) => (i === 0 ? <th scope="row">{c}</th> : <td class={numeric.includes(i) ? 'num' : undefined} data-col={blocks ? columns[i] : undefined}><span>{c}</span></td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** Lines to tap, some with a fault. items: [text, why, has a fault]. The verdict opens below the line; `all` is said when every fault is found. */
export function TapLines({ items, ask, all }) {
  const [seen, setSeen] = useState([]);
  const faults = items.map((x, i) => (x[2] ? i : -1)).filter((i) => i >= 0), found = faults.filter((i) => seen.includes(i)).length;
  return (
    <>
      <p>{ask}</p>
      <ol class="taplines">
        {items.map(([text, why, bad], i) => {
          const open = seen.includes(i);
          return <li class={open ? (bad ? 'bad' : 'fine') : undefined}><button type="button" aria-expanded={open ? 'true' : 'false'} onClick={() => setSeen(open ? seen.filter((x) => x !== i) : [...seen, i])}>{text}</button>{open ? <p><strong>{bad ? 'Found.' : 'This is fine.'}</strong> {why}</p> : null}</li>;
        })}
      </ol>
      <p aria-live="polite">{found === faults.length ? all : `${found} of ${faults.length} found.`}</p>
      <div class="btn-row">{found < faults.length ? <button type="button" class="btn ghost small" onClick={() => setSeen([...new Set([...seen, ...faults])])}>Show them</button> : <button type="button" class="btn ghost small" onClick={() => setSeen([])}>Start again</button>}</div>
    </>
  );
}

/** A field of 100 squares. parts: [[how many, class], ...]; the rest stays empty. The label says it in words. */
export const Hundred = ({ parts, label }) => {
  const cls = parts.flatMap(([n, c]) => Array.from({ length: Math.max(0, n) }, () => c)).slice(0, 100);
  return <div class="hundred" role="img" aria-label={label}>{Array.from({ length: 100 }, (_, i) => <i class={cls[i]} />)}</div>;
};

/** One question from the practice bank of the lesson, always the same one. */
export function Check({ id, seed = 1, title = 'Check Yourself' }) {
  const { bank } = useContext(Lesson);
  const [done, setDone] = useState(null);
  const [n, setN] = useState(seed);
  const q = bank ? oneQuestion(bank, id, n) : null;
  if (!q) return null;
  return (
    <div class="explore checkbox-q">
      <QuestionCard key={n} q={q} done={done} onMark={setDone} heading={<h3>{title}</h3>}>
        <div class="btn-row"><button type="button" class="btn ghost small go" onClick={() => { setDone(null); setN(n + 1); }}>Another like this</button></div>
      </QuestionCard>
    </div>
  );
}

/* ------------------------------------------------------------- the page --- */
/** Lessons marked as read, by module: only true counts. */
export const readLessons = (appId) => { const v = store.get(`${appId}:learn`, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };

export function LessonPage({ lesson, modules = [], preset = {} }) {
  const s = useSettings();
  const level = DEPTHS.includes(s.level) ? s.level : 'intermediate';
  const [read, setRead] = useState(() => readLessons(s.appId)[lesson.id] === true);
  const marks = useRef({});
  const shown = lesson.sections.filter((x) => deep(x.depth) <= deep(level));
  const more = DEPTHS.slice(deep(level) + 1).map((d) => ({ depth: d, titles: lesson.sections.filter((x) => (x.depth || 'basic') === d).map((x) => x.title) })).filter((x) => x.titles.length);
  const module = modules.find((m) => m.id === lesson.id);
  const go = (i) => { const el = marks.current[i]; if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start' }); } };
  const setDepth = (d) => s.update({ level: d });
  const markRead = (v) => { setRead(v); store.set(`${s.appId}:learn`, { ...readLessons(s.appId), [lesson.id]: v }); };
  const contents = <ul class="toc">{shown.map((x, i) => <li><button type="button" class="linkbtn" onClick={() => go(i)}>{x.title}</button></li>)}</ul>;
  return (
    <Lesson.Provider value={{ modules, bank: lesson.bank }}>
      <PageHead crumbs={[{ label: 'Learn', href: '#/learn' }, { label: STAGES.find((x) => x.id === lesson.stage)?.label || '' }]} title={lesson.title} lede={lesson.lede} />
      <div class="levels">
        <Seg label="Depth" value={level} onChange={setDepth} options={DEPTHS.map((d) => ({ value: d, label: DEPTH_NAME[d] }))} />
      </div>
      <div class="lessongrid">
      <article class="prose lesson">
        {shown.length > 3 ? <div class="tocsmall"><Disclose title="In This Lesson">{contents}</Disclose></div> : null}
        {shown.map((x, i) => {
          const Body = x.body;
          return (
            <section key={x.title}>
              <h2 tabIndex={-1} ref={(el) => { marks.current[i] = el; }}>{x.title}</h2>
              <Body />
            </section>
          );
        })}
        {more.length ? (
          <div class="deeper">
            <h2>Go Deeper</h2>
            {more.map((x) => <p><button type="button" class="linkbtn" onClick={() => { setDepth(x.depth); window.scrollTo(0, 0); }}>{DEPTH_NAME[x.depth]}</button> adds: {x.titles.join('; ')}{/[?!]$/.test(x.titles[x.titles.length - 1]) ? '' : '.'}</p>)}
          </div>
        ) : null}
        <div class="btn-row lesson-end">
          {module?.tool ? <a class={`btn ${preset.path ? 'ghost' : 'primary'}`} href={toolHref(lesson.id)}>Open the tool <span class="arw">{'→'}</span></a> : null}
          {module?.practice ? <a class="btn ghost" href={`#/practice/${lesson.id}`}>Practise</a> : null}
        </div>
        <Tick label="I have read this lesson" checked={read} onChange={markRead} />
        <WayOn lesson={lesson.id} pathId={preset.path} modules={modules} onRead={() => markRead(true)} />
        <h2>Read More</h2>
        <Refs ids={lesson.refs} refs={REFS} />
      </article>
      {shown.length > 3 ? (
        <aside class="tocside" aria-labelledby="toc-h">
          <h2 id="toc-h">In This Lesson</h2>
          {contents}
        </aside>
      ) : null}
      </div>
    </Lesson.Provider>
  );
}

/** The page of a lesson, for the registry. */
export const lessonOf = (lesson) => { const Page = (props) => <LessonPage lesson={lesson} {...props} />; Page.lesson = lesson; return Page; };
