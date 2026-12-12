/* "R and Python code for this analysis": the script, a copy button, and downloads of the script and
 * of the data the script reads. Scripts come from engine/codegen.js. */
import { useState } from 'preact/hooks';
import { scriptFor, datasetCsv, dataFile } from '../engine/codegen.js';
import { Seg, CopyButton, downloadText as save } from './core.jsx';
import { Disclose } from './results.jsx';
import { useDataset } from './data.jsx';

function CodeBody({ spec }) {
  const ds = useDataset();
  const [lang, setLang] = useState('r');
  const sc = scriptFor(spec, lang);
  if (!sc) return <p class="small">Code export is not available for this analysis yet.</p>;
  return (
    <div class="stack" style="gap:12px">
      <Seg value={lang} onChange={setLang} options={[{ value: 'r', label: 'R' }, { value: 'py', label: 'Python' }]} />
      <pre class="code" tabIndex={0} aria-label={`${lang === 'r' ? 'R' : 'Python'} script`}><code>{sc.text}</code></pre>
      <div class="btn-row">
        <CopyButton text={sc.text} label="Copy code" />
        <button type="button" class="btn ghost small" onClick={() => save(sc.filename, sc.text, 'text/plain')}>Download {sc.filename}</button>
        {sc.usesData && ds ? <button type="button" class="btn ghost small" onClick={() => save(dataFile(), datasetCsv(ds), 'text/csv')}>Download the data ({dataFile()})</button> : null}
      </div>
      <p class="small">
        {sc.usesData ? <>Keep the script and <span class="mono">{dataFile()}</span> in one folder. </> : <>The numbers are written into the script. </>}
        {'Before every release, each R and Python script is run on the example data and its numbers compared with the app\'s.'}
        {sc.packages.length ? ` Packages: ${sc.packages.join(', ')}.` : ''}
      </p>
    </div>
  );
}

/** A collapsed panel with the R and Python code for an analysis spec. */
export function CodeExport({ spec, title = 'R and Python code for this analysis' }) {
  if (!spec) return null;
  return <Disclose title={title}><CodeBody spec={spec} /></Disclose>;
}
