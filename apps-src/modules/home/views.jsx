/* Index views: the Tools catalogue (home), the Learn and Practice indexes, About and Not found. */
import { useState } from 'preact/hooks';
import { Icon, PageHead, Callout, store, useSettings } from '../../ui/core.jsx';
import { bestOf, DEPTH_NAME } from '../../engine/practice.js';
import { readLessons } from '../learn/page.jsx';
import { PathList } from '../learn/paths.jsx';

function matches(m, q) {
  if (!q) return true;
  const hay = `${m.title} ${m.summary} ${m.keywords || ''} ${m.tag || ''}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

function ModuleCard({ m, href, cta, phase, done }) {
  if (m.status !== 'ready') {
    return (
      <div class="card planned" aria-disabled="true">
        <h3>{m.title}</h3>
        <p>{m.summary}</p>
        <div class="foot"><span class="meta"><span class="pill ink">{m.tag}</span><span class="pill amber">Phase {phase || m.phase}</span></span><span class="go" style="color:var(--ink-faint)">In build</span></div>
      </div>
    );
  }
  return (
    <a class="card" href={href}>
      <h3>{m.title}</h3>
      <p>{m.summary}</p>
      <div class="foot"><span class="meta"><span class="pill teal">{m.tag}</span>{done ? <span class="pill ink">{done}</span> : null}</span><span class="go">{cta} <span class="arw">{'→'}</span></span></div>
    </a>
  );
}

function Catalogue({ config, stages, modules, kind }) {
  const [q, setQ] = useState('');
  const hrefFor = (m) => (kind === 'tool' ? `#/tool/${m.id}` : kind === 'lesson' ? `#/learn/${m.id}` : `#/practice/${m.id}`);
  const cta = kind === 'tool' ? 'Open the tool' : kind === 'lesson' ? 'Read the lesson' : 'Practise';
  // What this browser remembers: lessons marked as read, and the best score of a practice set.
  const { appId } = useSettings(), read = kind === 'lesson' ? readLessons(appId) : {};
  const doneFor = (m) => {
    if (kind === 'lesson') return read[m.id] === true ? 'Read' : '';
    const b = kind === 'practice' ? bestOf(store.get(`${appId}:practice:${m.id}`, null)) : null;
    return b ? `${DEPTH_NAME[b.depth]}: ${b.score}%` : '';
  };
  const shown = modules.filter((m) => matches(m, q) && (kind === 'tool' || m.status !== 'ready' || m[kind === 'lesson' ? 'lesson' : 'practice']));
  const ready = shown.filter((m) => m.status === 'ready').length;
  return (
    <div>
      <label class="search">
        <Icon name="search" />
        <span class="vh">Search</span>
        <input type="search" placeholder={kind === 'tool' ? 'Search tools: sample size, kappa, odds ratio…' : 'Search topics'} value={q} onInput={(e) => setQ(e.currentTarget.value)} />
      </label>
      <p class="small">{ready} ready{config.showPlanned ? `, ${shown.length - ready} in build` : ''}{q ? ` for "${q}"` : ''}.</p>
      {stages.map((st) => {
        const list = shown.filter((m) => m.stage === st.id);
        if (!list.length) return null;
        return (
          <section class="stage" aria-labelledby={`st-${st.id}`}>
            <h2 id={`st-${st.id}`}>{st.label}</h2>
            <p>{st.blurb}</p>
            <div class="cards">{list.map((m) => <ModuleCard m={m} href={hrefFor(m)} cta={cta} phase={kind === 'tool' ? null : 4} done={doneFor(m)} />)}</div>
          </section>
        );
      })}
      {shown.length === 0 ? <div class="empty">Nothing matches "{q}". Try a shorter word, such as "kappa" or "sample".</div> : null}
    </div>
  );
}

export function ToolsHome({ config, stages, modules }) {
  return (
    <div>
      <PageHead title={<span>{config.headline[0]} <em>{config.headline[1]}</em></span>} subhead={config.tagline} lede={config.lede} />
      {config.showPlanned ? (
        <div class="notice"><span>Review build: cards marked "In build" show what each phase adds. Only ready tools are live.</span><a class="sec-link" href="#/about">About</a></div>
      ) : null}
      <Catalogue config={config} stages={stages} modules={modules} kind="tool" />
    </div>
  );
}

export function LearnIndex({ config, stages, modules }) {
  return (
    <div>
      <PageHead title="Lessons" lede="Short lessons, one for each tool, with figures to try. Each has three depths: Basic, Intermediate and Advanced." />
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
        <p>{config.name} shares one tested engine with #EPI-APP, #BIOSTATS-APP, #CM-EPI-BIO-APP and the #CM-APP toolkit, so the same data give the same answer in every app.</p>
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
