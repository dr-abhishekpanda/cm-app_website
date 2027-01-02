/* Index views: the Tools catalogue (home), the Learn and Practice indexes, About and Not found. */
import { useState } from 'preact/hooks';
import { SERIES } from '../../apps/series.js';
import { Icon, PageHead, Callout, store, useSettings } from '../../ui/core.jsx';
import { bestOf, DEPTH_NAME } from '../../engine/practice.js';
import { finds } from '../registry.js';
import { readLessons } from '../learn/page.jsx';
import { PathList } from '../learn/paths.jsx';

/** A card: the title, a line or two, and below them what it is about or how far the reader has come. */
function Card({ title, text, href, cta, tag, topic, done }) {
  return (
    <a class="card" href={href}>
      <h3>{title}</h3>
      <p>{text}</p>
      <div class={`foot${topic || done ? '' : ' bare'}`}>
        <span class="meta">{tag ? <span class="pill teal tag">{tag}</span> : null}{topic ? <span class="pill teal">{topic}</span> : null}{done ? <span class="pill ink">{done}</span> : null}</span>
        <span class="go">{cta} <span class="arw">{'→'}</span></span>
      </div>
    </a>
  );
}
const PlannedCard = ({ m }) => (
  <div class="card planned" aria-disabled="true">
    <h3>{m.title}</h3>
    <p>{m.summary}</p>
    <div class="foot"><span class="meta"><span class="pill amber">Phase {m.phase}</span></span><span class="go" style="color:var(--ink-faint)">In build</span></div>
  </div>
);

/** The words of a title that say what it is about, each by its first five letters. */
const stems = (t) => (t.toLowerCase().match(/[a-z]{4,}/g) || []).map((w) => w.slice(0, 5));
/** What a card says: a tool its title and summary, a lesson and a practice set their own. The card of a lesson whose title does not say
 * what it is about ("So That Others Can Use It") names its topic below. */
const FACES = {
  tool: (m, config) => ({ title: m.title, text: m.summary, href: `#/tool/${m.id}`, cta: 'Open the tool', tag: config.stages ? '' : m.tag }),
  lesson: (m) => { const { title, lede } = m.lesson.lesson, topic = m.topic || m.title; return { title, text: lede, href: `#/learn/${m.id}`, cta: 'Read the lesson', topic: stems(topic).some((w) => stems(title).includes(w)) ? '' : topic }; },
  practice: (m) => ({ title: m.practice.bank.title, text: m.practice.bank.lede, href: `#/practice/${m.id}`, cta: 'Practise' }),
};

function Catalogue({ config, stages, modules, kind }) {
  const [q, setQ] = useState('');
  // What this browser remembers: lessons marked as read, and the best score of a practice set.
  const { appId } = useSettings(), read = kind === 'lesson' ? readLessons(appId) : {};
  const doneFor = (m) => {
    if (kind === 'lesson') return read[m.id] === true ? 'Read' : '';
    const b = kind === 'practice' ? bestOf(store.get(`${appId}:practice:${m.id}`, null)) : null;
    return b ? `${DEPTH_NAME[b.depth]}: ${b.score}%` : '';
  };
  const all = modules.filter((m) => (m.status === 'ready' ? m[kind] : kind === 'tool')).map((m) => ({ m, face: m.status === 'ready' ? FACES[kind](m, config) : null }));
  const shown = all.filter(({ m, face }) => finds(face ? { ...m, summary: `${m.summary} ${face.title} ${face.text}` } : m, q)), ready = shown.filter((x) => x.face).length;
  const counted = `${ready} ${kind === 'tool' ? (ready === 1 ? 'tool' : 'tools') : ready === 1 ? 'topic' : 'topics'}`;
  return (
    <div>
      <label class="search">
        <Icon name="search" />
        <span class="vh">Search</span>
        <input type="search" placeholder={kind === 'tool' ? `Search tools: ${config.search.join(', ')}…` : 'Search topics'} value={q} onInput={(e) => setQ(e.currentTarget.value)} />
      </label>
      <p class="small">{counted}{all.some((x) => !x.face) ? `, and ${shown.length - ready} in build` : ''}{q ? ` for "${q}"` : ''}.</p>
      {stages.map((st) => {
        const list = shown.filter(({ m }) => m.stage === st.id);
        if (!list.length) return null;
        return (
          <section class="stage" aria-labelledby={`st-${st.id}`}>
            <h2 id={`st-${st.id}`}>{st.label}</h2>
            <p>{st.blurb}</p>
            <div class="cards">{list.map(({ m, face }) => (face ? <Card {...face} done={doneFor(m)} /> : <PlannedCard m={m} />))}</div>
          </section>
        );
      })}
      {shown.length === 0 ? <div class="empty">Nothing matches "{q}". Try a shorter word, such as "sample".</div> : null}
    </div>
  );
}

export function ToolsHome({ config, stages, modules }) {
  return (
    <div>
      <PageHead title={<span>{config.headline[0]} <em>{config.headline[1]}</em></span>} subhead={config.tagline} lede={config.lede} />
      {modules.some((m) => m.status !== 'ready') ? (
        <div class="notice"><span>Review build: cards marked "In build" show what each phase adds. Only ready tools are live.</span><a class="sec-link" href="#/about">About</a></div>
      ) : null}
      <Catalogue config={config} stages={stages} modules={modules} kind="tool" />
    </div>
  );
}

export function LearnIndex({ config, stages, modules }) {
  return (
    <div>
      <PageHead title="Lessons" lede="Short lessons, one for each topic, with figures to try. Each has three depths: Basic, Intermediate and Advanced." />
      <PathList modules={modules} />
      <Catalogue config={config} stages={stages} modules={modules} kind="lesson" />
    </div>
  );
}

export function PracticeIndex({ config, stages, modules }) {
  return (
    <div>
      <PageHead title="Practice Sets" lede="Eight questions with fresh numbers every time, marked as you go, with the full working. A set's code gives a whole class the same questions." />
      <section class="paths" aria-labelledby="ct-h">
        <h2 id="ct-h">Class Test</h2>
        <p>Questions from several topics under one code, with the answers at the end.</p>
        <ul>
          <li><a href="#/test"><span class="t">Take a test</span><span class="arw" aria-hidden="true">{'→'}</span></a></li>
          <li><a href="#/test?make=1"><span class="t">Make a test for a class</span><span class="arw" aria-hidden="true">{'→'}</span></a></li>
          <li><a href="#/test?results=1"><span class="t">Results of a class</span><span class="arw" aria-hidden="true">{'→'}</span></a></li>
        </ul>
      </section>
      <Catalogue config={config} stages={stages} modules={modules} kind="practice" />
    </div>
  );
}

export function About({ config }) {
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }]} title={config.name} lede={config.description} />
      <div class="prose">
        <h2>How it works</h2>
        <p>Everything runs on your phone or computer. Nothing you type or upload leaves the device, and the app keeps working without internet once it has opened once.</p>
        <h2>To learn and to teach</h2>
        <p>Every topic has a <a href="#/learn">lesson</a> at three depths and a <a href="#/practice">practice set</a> with new numbers each time. Paths put the lessons in order for one purpose. A <a href="#/test">class test</a> gives everybody the same questions under one code, on phones or on paper, and its results show what to teach again.</p>
        <h2>Accuracy</h2>
        <p>Every calculation is tested against independent reference values before each release: R, Python or the worked example of a published paper. So are the answers of the practice questions. The test log is kept with the source.</p>
        <Callout mark="Your judgement">
          <p>The tools compute; they do not decide your study design or interpret your findings for you. Check the method against your protocol and a standard text before you report it.</p>
        </Callout>
        <h2>Part of the #CM-APP series</h2>
        <p>The apps of the series share one tested engine, so the same data give the same answer in each. The others are:</p>
        <ul>{SERIES.filter((a) => a.name !== config.name).map((a) => <li><a href={a.href}>{a.name}</a>: {a.what}</li>)}</ul>
        <p class="small">Version {config.version} · build {typeof __BUILD__ !== 'undefined' ? `${__BUILD__.id}, ${__BUILD__.date}` : 'dev'}</p>
      </div>
    </div>
  );
}

export function NotFound() {
  return (
    <div>
      <PageHead title="Page not found" lede="That address does not match a tool, lesson or practice set in this app." />
      <a class="btn primary" href="#/">Go to the tools <span class="arw">{'→'}</span></a>
    </div>
  );
}
