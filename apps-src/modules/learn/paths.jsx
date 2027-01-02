/* The page of a path, the list of paths above the lessons, and the way on at the end of a lesson. The data stand in paths.js. */
import { bestOf, DEPTH_NAME } from '../../engine/practice.js';
import { Icon, PageHead, store, useSettings } from '../../ui/core.jsx';
import { Refs } from '../../ui/results.jsx';
import { REFS } from '../refs.js';
import { COMPETENCIES, CURRICULUM, pathsOf, progressOf, servedBy } from './paths.js';
import { readLessons } from './page.jsx';

const LEVEL = { K: 'Knows', KH: 'Knows how', SH: 'Shows how' };
/** The lessons that an app has, and their titles. */
const lessonsIn = (modules) => modules.filter((m) => m.status === 'ready' && m.lesson).map((m) => m.id);
const titleIn = (modules, id) => { const m = modules.find((x) => x.id === id); return m?.lesson?.lesson?.title || m?.title || ''; };
const lessonHref = (id, path) => `#/learn/${id}?path=${path}`;
const words = ({ done, n }) => (done === n ? 'All read' : done ? `${done} of ${n} read` : `${n} lessons`);

/** The paths as rows, above the list of lessons. */
export function PathList({ modules }) {
  const { appId } = useSettings(), read = readLessons(appId), paths = pathsOf(lessonsIn(modules));
  if (!paths.length) return null;
  return (
    <section class="paths" aria-labelledby="paths-h">
      <h2 id="paths-h">Paths</h2>
      <p>Lessons in an order that serves one purpose.</p>
      <ul>
        {paths.map((p) => (
          <li><a href={`#/path/${p.id}`}>
            <span class="t">{p.title}</span>
            <span class="n">{words(progressOf(p, read))}</span>
            <span class="arw" aria-hidden="true">{'→'}</span>
          </a></li>
        ))}
      </ul>
    </section>
  );
}

/** One path: its lessons in order, what has been read, the competencies it serves, and a test at the end. */
export function PathPage({ id, config, modules, NotFound }) {
  const { appId } = useSettings(), read = readLessons(appId);
  const path = pathsOf(lessonsIn(modules)).find((p) => p.id === id);
  if (!path) return <NotFound />;
  const at = progressOf(path, read), here = new Set(lessonsIn(modules));
  const best = (x) => { const b = bestOf(store.get(`${appId}:practice:${x}`, null)); return b ? `${DEPTH_NAME[b.depth]} ${b.score}%` : ''; };
  const competencies = path.topic ? COMPETENCIES.filter((c) => c.id.startsWith(`${path.topic}.`)) : [];
  const has = (x) => modules.some((m) => m.id === x && m.status === 'ready' && m.practice);
  const lessonLink = (x) => {
    if (here.has(x)) return <a href={lessonHref(x, path.id)}>{titleIn(modules, x)}</a>;
    const other = (config.elsewhere || []).find((a) => a.lessons[x]);
    return other ? <a href={`${other.href}#/learn/${x}`}>{other.lessons[x]} ({other.name})</a> : null;
  };
  const more = (config.elsewhere || []).map((a) => ({ ...a, steps: path.missing.filter((s) => a.lessons[s.id]) })).filter((a) => a.steps.length);
  return (
    <div>
      <PageHead crumbs={[{ label: 'Learn', href: '#/learn' }, { label: 'Paths' }]} title={path.title} lede={path.lede} />
      <div class="pathgrid">
        <aside class="panel stack" aria-labelledby="way-h">
          <h2 id="way-h">{at.done === at.n ? 'You have read them all' : at.done ? `${at.done} of ${at.n} read` : 'Where to begin'}</h2>
          {at.next ? <p>{at.done ? 'Next' : 'The first lesson'}: {titleIn(modules, at.next.id)}.</p> : <p>Now see what has stayed.</p>}
          <div class="btn-row">
            {at.next ? <a class="btn primary" href={lessonHref(at.next.id, path.id)}>{at.done ? 'Go on' : 'Begin'} <span class="arw">{'→'}</span></a> : null}
            <a class={`btn ${at.next ? 'ghost' : 'primary'}`} href={`#/test?path=${path.id}`}>Make a test from this path</a>
          </div>
          <p class="small">A lesson counts as read when you tick it at its end, or go on from it to the next. This stays in your browser.</p>
        </aside>
        <ol class="route" aria-label="Lessons of this path">
          {path.steps.map((s, i) => {
            const done = read[s.id] === true, now = at.next?.id === s.id, score = best(s.id), serves = path.topic ? servedBy(s.id) : [];
            return (
              <li class={done ? 'done' : now ? 'now' : undefined}>
                <span class="node" aria-hidden="true">{done ? <Icon name="check" /> : i + 1}</span>
                <div>
                  <h2><a href={lessonHref(s.id, path.id)}>{titleIn(modules, s.id)}</a>{done ? <span class="vh"> (read)</span> : null}</h2>
                  <p>{s.why}</p>
                  {serves.length || score || has(s.id) ? (
                    <p class="small">{[serves.length ? <span>{serves.join(', ')}</span> : null, has(s.id) ? <a href={`#/practice/${s.id}`}>{score ? `Practice: ${score}` : 'Practise'}</a> : null].filter(Boolean).map((x, k) => [k ? ' · ' : null, x])}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      {more.map((a) => <p class="small away">Also on this path, in {a.name}: {a.steps.map((s, i) => [i ? '; ' : null, <a href={`${a.href}#/learn/${s.id}`}>{a.lessons[s.id]}</a>])}{/[?!]$/.test(a.lessons[a.steps[a.steps.length - 1].id]) ? '' : '.'}</p>)}
      {competencies.length ? (
        <section class="serves stack" aria-labelledby="comp-h">
          <h2 id="comp-h">The Competencies</h2>
          <p>What the curriculum of the {CURRICULUM.by} ({CURRICULUM.year}) asks for, in our own words. All of them are core competencies.</p>
          <ul class="comps">
            {competencies.map((c) => {
              const links = c.lessons.map(lessonLink).filter(Boolean);
              return (
                <li>
                  <span class="id"><strong>{c.id}</strong> <span>{LEVEL[c.level]}</span></span>
                  <span>{c.text}</span>
                  <span>{links.length ? links.map((l, i) => [i ? '; ' : null, l]) : <span class="none">No lesson yet: use your textbook</span>}</span>
                </li>
              );
            })}
          </ul>
          <Refs ids={[CURRICULUM.ref]} refs={REFS} />
        </section>
      ) : null}
    </div>
  );
}

/** At the end of a lesson: the competencies it serves, and the next step when the reader came from a path. */
export function WayOn({ lesson, pathId, modules, onRead }) {
  const serves = servedBy(lesson), path = pathId ? pathsOf(lessonsIn(modules)).find((p) => p.id === pathId) : null;
  const i = path ? path.steps.findIndex((s) => s.id === lesson) : -1, next = i >= 0 ? path.steps[i + 1] : null;
  return (
    <>
      {serves.length ? <p class="small inmbbs">In the MBBS curriculum ({CURRICULUM.year}): {serves.join(', ')}.</p> : null}
      {i >= 0 ? (
        <nav class="wayon" aria-label="Path">
          <p>Step {i + 1} of {path.steps.length} on the path <a href={`#/path/${path.id}`}>{path.title}</a></p>
          {next ? <a class="btn primary" href={lessonHref(next.id, path.id)} onClick={onRead}>Next: {titleIn(modules, next.id)} <span class="arw">{'→'}</span></a>
            : <a class="btn primary" href={`#/path/${path.id}`} onClick={onRead}>That was the last one: see the path <span class="arw">{'→'}</span></a>}
        </nav>
      ) : null}
    </>
  );
}
