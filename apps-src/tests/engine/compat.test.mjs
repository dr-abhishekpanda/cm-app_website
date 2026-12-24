/* The apps promise to start on Safari 15, Chrome 87 and Firefox 78 (tools/build.mjs). The build turns newer
 * syntax into older syntax, but it cannot supply missing functions, and it leaves a regular expression
 * the browser cannot read as a call that fails when the page loads, which blanks the whole app. This
 * keeps both out of the source; tests/e2e/smoke.mjs opens every tool without them as well. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { itemPrompts } from '../../engine/questionnaire.js';

const root = new URL('../../', import.meta.url).pathname;
const files = (dir) => readdirSync(join(root, dir)).flatMap((f) => { const p = join(dir, f); return statSync(join(root, p)).isDirectory() ? files(p) : /\.jsx?$/.test(f) ? [p] : []; });
const TOO_NEW = [
  [/\(\?<[!=]/, 'a lookbehind in a regular expression (Safari 16.4)'],
  [/\bObject\.(hasOwn|groupBy)\b/, 'Object.hasOwn or groupBy (Safari 15.4, 17.4)'],
  [/\.at\(-?\d/, 'Array.at() (Safari 15.4)'],
  [/\bstructuredClone\b/, 'structuredClone (Safari 15.4)'],
  [/\.(findLast|findLastIndex|toSorted|toReversed|toSpliced|isWellFormed|toWellFormed)\(/, 'a newer array or string method'],
  [/\bPromise\.(withResolvers|try)\b|\bArray\.fromAsync\b/, 'a newer Promise or Array function'],
];

test('nothing in the source is newer than the oldest browsers the apps support', () => {
  const list = ['engine', 'modules', 'ui', 'apps'].flatMap(files);
  assert.ok(list.length > 60, `${list.length} files read`);
  for (const f of list) {
    const code = readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/ .*$/gm, '');
    for (const [pattern, what] of TOO_NEW) assert.ok(!pattern.test(code), `${f}: ${what}`);
  }
});

test('"how often" and "how many" are not called vague; the same words elsewhere are', () => {
  const vague = (s) => (itemPrompts(s).find((p) => p.key === 'vague') || { text: '' }).text.split('"')[1] || '';
  assert.equal(vague('How often did you take the tablet in the last 7 days?'), '');
  assert.equal(vague('How many tablets did you take this week?'), '');
  assert.equal(vague('How often do you usually miss the tablet?'), 'usually');
  assert.equal(vague('Do you often miss the tablet?'), 'often');
  assert.equal(vague('Do you eat a lot of green leaves?'), 'a lot');
});
