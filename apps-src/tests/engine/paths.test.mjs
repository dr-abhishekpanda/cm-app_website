/* The paths through the lessons and the competencies they serve. Lessons are JSX, so their ids and titles are read from the source. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { COMPETENCIES, CURRICULUM, PATHS, pathsOf, progressOf, servedBy } from '../../modules/learn/paths.js';
import { REFS } from '../../modules/refs.js';
import { MODULES, finds, modulesFor } from '../../modules/registry.js';
import { headingOf } from '../../modules/stages.js';
import research from '../../apps/research-app/app.config.js';
import epi from '../../apps/epi-app/app.config.js';
import biostats from '../../apps/biostats-app/app.config.js';
import { SERIES } from '../../apps/series.js';

const APPS = [research, epi, biostats];
const dir = new URL('../../modules/learn/', import.meta.url);
const TITLES = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.jsx')).map((f) => [f, /\bid: '([^']+)', stage: '[^']+', bank: \w+, title: '((?:[^'\\]|\\.)+)'/.exec(readFileSync(new URL(f, dir), 'utf8'))]).filter(([, m]) => m)
  .map(([f, m]) => { assert.equal(f, `${m[1]}.jsx`, 'a file carries the id of its module'); return [m[1], m[2]]; }));
const inApp = (config) => modulesFor(config.id, config).map((m) => m.id).filter((id) => TITLES[id]);

test('every lesson is found in the source, and every step leads to one', () => {
  assert.equal(Object.keys(TITLES).length, 37);
  for (const p of PATHS) {
    assert.ok(p.steps.length >= 6, p.id);
    assert.equal(new Set(p.steps.map((s) => s.id)).size, p.steps.length, `${p.id}: a lesson twice`);
    for (const s of p.steps) { assert.ok(TITLES[s.id], `${p.id}: ${s.id}`); assert.match(s.why, /^[A-Z].*[.?]$/, s.why); }
    assert.match(p.lede, /\.$/);
  }
  assert.equal(new Set(PATHS.map((p) => p.id)).size, PATHS.length);
});

test('the competencies are those of the curriculum, with their levels', () => {
  const ref = JSON.parse(readFileSync(new URL('../ref/competencies.json', import.meta.url), 'utf8')).items;
  assert.deepEqual(COMPETENCIES.map((c) => [c.id, c.level]), ref.map(([id, , level]) => [id, level]));
  assert.ok(ref.every((x) => x[3] === 'Y'), 'the page calls all of them core');
  for (const c of COMPETENCIES) for (const l of c.lessons) assert.ok(TITLES[l], `${c.id}: ${l}`);
  assert.ok(REFS[CURRICULUM.ref]);
  // The MBBS paths hold only lessons that serve their topic.
  for (const p of PATHS.filter((x) => x.topic)) for (const s of p.steps) assert.ok(servedBy(s.id).some((c) => c.startsWith(`${p.topic}.`)), `${p.id}: ${s.id}`);
  assert.deepEqual(servedBy('stratified'), ['CM7.4', 'CM7.8']);
});

test('each app shows the paths of which it has most lessons', () => {
  const r = pathsOf(inApp(research)), e = pathsOf(inApp(epi)), b = pathsOf(inApp(biostats));
  assert.deepEqual(r.map((p) => p.id), ['mbbs-epidemiology', 'mbbs-statistics', 'protocol', 'paper', 'thesis', 'models', 'review', 'programme', 'journal-club']);
  assert.deepEqual(b.map((p) => p.id), ['mbbs-statistics', 'paper', 'thesis', 'models', 'journal-club']);
  assert.deepEqual(b.filter((p) => ['thesis', 'models'].includes(p.id)).map((p) => p.missing.length), [0, 0]);
  assert.deepEqual(r.filter((p) => p.missing.length).map((p) => [p.id, p.missing.map((s) => s.id)]), [['mbbs-epidemiology', ['outbreak']]]);
  assert.deepEqual(e.map((p) => p.id), ['mbbs-epidemiology', 'outbreak']);
  assert.deepEqual(e[0].missing.map((s) => s.id), ['appraisal']);
  assert.deepEqual(pathsOf([]), []);
});

test('a lesson of another app is named and linked as it is there', () => {
  for (const config of APPS) {
    const own = inApp(config), named = {};
    for (const x of config.elsewhere) {
      const other = APPS.find((a) => a.name === x.name), there = inApp(other);
      assert.equal(x.href, `/${other.path}/`);
      for (const [id, title] of Object.entries(x.lessons)) { assert.equal(title, TITLES[id]); assert.ok(there.includes(id) && !own.includes(id), id); named[id] = title; }
    }
    // Every lesson that serves a competency, and every step of a path, is either here or named as being elsewhere.
    for (const c of COMPETENCIES.filter((x) => pathsOf(own).some((p) => p.topic && x.id.startsWith(`${p.topic}.`)))) for (const l of c.lessons) assert.ok(own.includes(l) || named[l], `${config.name}: ${c.id} ${l}`);
    for (const p of pathsOf(own)) for (const x of p.missing) assert.ok(named[x.id], `${config.name}: ${p.id} ${x.id}`);
  }
});

test('an app with headings of its own lists each of its modules once, in their order', () => {
  for (const config of APPS) {
    const shown = modulesFor(config.id, config), own = MODULES.filter((m) => m.apps.includes(config.id) && m.status === 'ready').map((m) => m.id);
    assert.deepEqual(shown.filter((m) => m.status === 'ready').map((m) => m.id).sort(), [...own].sort(), config.name);
    if (config.stages) {
      const listed = config.stages.flatMap((s) => s.modules);
      assert.deepEqual(shown.map((m) => m.id), listed, config.name); assert.equal(new Set(listed).size, listed.length);
      for (const s of config.stages) { assert.match(s.blurb, /^[A-Z].*[.?]$/); assert.equal(headingOf(config, shown, s.modules[0]), s.label); }
    } else assert.deepEqual(shown.filter((m) => m.status === 'ready').map((m) => m.id), own);
  }
  assert.equal(headingOf(research, modulesFor('research', research), 'tests'), 'Analyse');
  // What the search box offers as an example is found, and the About page knows every app.
  for (const config of APPS) for (const w of config.search) assert.ok(modulesFor(config.id, config).some((m) => finds(m, w)), `${config.name}: ${w}`);
  const found = (q) => MODULES.filter((m) => m.status === 'ready' && finds(m, q)).map((m) => m.id);
  assert.deepEqual(found('Chi-Square test'), found('chi square test')); assert.ok(found('t-test').includes('tests')); assert.equal(found('').length, 37); assert.deepEqual(found('xyzzy'), []);
  assert.deepEqual(SERIES.map((a) => [a.name, a.href]), APPS.map((c) => [c.name, `/${c.path}/`]));
  assert.equal(headingOf(epi, modulesFor('epi', epi), 'tests'), '');
});

test('progress counts only what is marked as read', () => {
  const p = PATHS[0], first = p.steps[0].id;
  assert.deepEqual(progressOf(p, {}), { done: 0, n: p.steps.length, next: p.steps[0] });
  assert.equal(progressOf(p, { [first]: 'yes' }).done, 0);
  assert.equal(progressOf(p, { [first]: true }).next.id, p.steps[1].id);
  assert.equal(progressOf(p, Object.fromEntries(p.steps.map((s) => [s.id, true]))).next, null);
});
