/* The app: routes to views. Each app entry passes its config and module list. */
import { useEffect, useErrorBoundary } from 'preact/hooks';
import { Place, SettingsProvider, useRoute } from './core.jsx';
import { Shell } from './shell.jsx';
import { setCodeApp } from '../engine/codegen.js';
import { ToolsHome, LearnIndex, PracticeIndex, About, NotFound } from '../modules/home/views.jsx';
import { PathPage } from '../modules/learn/paths.jsx';
import { PATHS } from '../modules/learn/paths.js';
import { TestPage } from '../modules/practice/test.jsx';
import { headingOf } from '../modules/stages.js';

function View({ config, stages, modules, route }) {
  const ready = modules.filter((m) => m.status === 'ready');
  const find = (id, key) => ready.find((m) => m.id === id && m[key]);
  switch (route.view) {
    case 'tools': return <ToolsHome config={config} stages={stages} modules={modules} />;
    case 'learn': return <LearnIndex config={config} stages={stages} modules={modules} />;
    case 'test': return <TestPage key={route.key} config={config} preset={route.query} modules={modules} />;
    case 'path': return <PathPage key={route.key} id={route.id} config={config} modules={modules} NotFound={NotFound} />;
    case 'practice': return <PracticeIndex config={config} stages={stages} modules={modules} />;
    case 'about': return <About config={config} />;
    case 'tool': { const m = find(route.id, 'tool'); return m ? <m.tool key={route.key} config={config} preset={route.query} modules={modules} /> : <NotFound />; }
    case 'lesson': { const m = find(route.id, 'lesson'); return m ? <m.lesson key={route.key} config={config} preset={route.query} modules={modules} /> : <NotFound />; }
    case 'drill': { const m = find(route.id, 'practice'); return m ? <m.practice key={route.key} config={config} preset={route.query} modules={modules} /> : <NotFound />; }
    default: return <NotFound />;
  }
}

/** A page that fails to render shows a message instead of taking the whole app down; moving to
 * another page clears it. */
function Guard({ route, children }) {
  const [error, reset] = useErrorBoundary((e) => console.error(e));
  useEffect(() => { if (error) reset(); }, [route.view, route.id, route.key]);
  if (!error) return children;
  return (
    <div class="stack">
      <h1>This page could not be shown</h1>
      <p>Something in it failed. Try again; if it fails again, go back to the tools and open the page afresh.</p>
      <div class="btn-row">
        <button type="button" class="btn primary" onClick={reset}>Try again</button>
        <a class="btn ghost" href="#/">Back to the tools</a>
      </div>
    </div>
  );
}

function Titled({ config, route, modules }) {
  // Keep the browser tab title in step with the page.
  useEffect(() => {
    const m = (route.view === 'path' ? PATHS : modules).find((x) => x.id === route.id);
    const part = route.view === 'learn' ? 'Learn' : route.view === 'practice' ? 'Practice' : route.view === 'test' ? 'Class Test' : route.view === 'about' ? 'About' : m ? m.title : '';
    document.title = part ? `${part} · ${config.name}` : `${config.name} · ${config.title}`;
  }, [route.view, route.id]);
  return null;
}

export function App({ config, stages, modules }) {
  setCodeApp(config); // scripts name this app and its data file
  const route = useRoute();
  return (
    <SettingsProvider appId={config.id}>
      <Titled config={config} route={route} modules={modules} />
      <Shell config={config} route={route}>
        <Place.Provider value={headingOf(config, modules, route.id)}><Guard route={route}><View config={config} stages={stages} modules={modules} route={route} /></Guard></Place.Provider>
      </Shell>
    </SettingsProvider>
  );
}
