/* The paths through the lessons and the competencies they serve. Lessons are JSX, so their ids and titles are read from the source. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { COMPETENCIES, CURRICULUM, PATHS, pathsOf, progressOf, servedBy } from '../../modules/learn/paths.js';
import { REFS } from '../../modules/refs.js';
import research from '../../apps/research-app/app.config.js';
import epi from '../../apps/epi-app/app.config.js';

const dir = new URL('../../modules/learn/', import.meta.url);
const TITLES = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.jsx')).map((f) => /\bid: '([^']+)', stage: '[^']+', bank: \w+, title: '((?:[^'\\]|\\.)+)'/.exec(readFileSync(new URL(f, dir), 'utf8'))).filter(Boolean).map((m) => [m[1], m[2]]));
const registry = readFileSync(new URL('../../modules/registry.js', import.meta.url), 'utf8');
const GROUPS = { ALL: ['research', 'epi', 'biostats', 'cm-epi-bio'], R: ['research'], RB: ['research', 'biostats', 'cm-epi-bio'], RE: ['research', 'epi', 'cm-epi-bio'] };
const inApp = (app) => [...registry.matchAll(/id: '([^']+)', stage: '[^']+', status: 'ready', apps: (\[[^\]]*\]|\w+)/g)].filter((m) => (GROUPS[m[2]] || JSON.parse(m[2].replace(/'/g, '"'))).includes(app)).map((m) => m[1]).filter((id) => TITLES[id]);

test('every lesson is found in the source, and every step leads to one', () => {
  assert.equal(Object.keys(TITLES).length, 34);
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
  const r = pathsOf(inApp('research')), e = pathsOf(inApp('epi'));
  assert.deepEqual(r.map((p) => p.id), ['mbbs-epidemiology', 'mbbs-statistics', 'protocol', 'paper', 'review', 'programme', 'journal-club']);
  assert.deepEqual(r.filter((p) => p.missing.length).map((p) => [p.id, p.missing.map((s) => s.id)]), [['mbbs-epidemiology', ['outbreak']]]);
  assert.deepEqual(e.map((p) => p.id), ['mbbs-epidemiology', 'outbreak']);
  assert.deepEqual(e[0].missing.map((s) => s.id), ['appraisal']);
  assert.deepEqual(pathsOf([]), []);
});

test('a lesson of another app is named and linked as it is there', () => {
  for (const [config, app, other] of [[research, 'research', 'epi'], [epi, 'epi', 'research']]) {
    const own = inApp(app), there = inApp(other), named = Object.assign({}, ...config.elsewhere.map((x) => x.lessons));
    for (const [id, title] of Object.entries(named)) { assert.equal(title, TITLES[id]); assert.ok(there.includes(id) && !own.includes(id), id); }
    // Every lesson that serves a competency is either here or named as being elsewhere.
    for (const c of COMPETENCIES.filter((x) => pathsOf(own).some((p) => p.topic && x.id.startsWith(`${p.topic}.`)))) for (const l of c.lessons) assert.ok(own.includes(l) || named[l], `${app}: ${c.id} ${l}`);
  }
});

test('progress counts only what is marked as read', () => {
  const p = PATHS[0], first = p.steps[0].id;
  assert.deepEqual(progressOf(p, {}), { done: 0, n: p.steps.length, next: p.steps[0] });
  assert.equal(progressOf(p, { [first]: 'yes' }).done, 0);
  assert.equal(progressOf(p, { [first]: true }).next.id, p.steps[1].id);
  assert.equal(progressOf(p, Object.fromEntries(p.steps.map((s) => [s.id, true]))).next, null);
});
