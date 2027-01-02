/* The start of every app. The build puts in its settings (app:config) and the pages of its own modules (app:parts). */
import { render } from 'preact';
import config from 'app:config';
import { PARTS } from 'app:parts';
import { App } from '../ui/app.jsx';
import { stagesOf } from '../modules/stages.js';
import { modulesFor } from '../modules/registry.js';

const modules = modulesFor(config.id, { includePlanned: config.showPlanned, parts: PARTS, stages: config.stages });
render(<App config={config} stages={stagesOf(config)} modules={modules} />, document.getElementById('app'));

// Offline support. Some browsers refuse service workers (sandboxed frames, some private modes);
// the app must still open there, so failures are ignored.
try {
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && secure) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
} catch { /* no offline copy in this browser */ }
