/* The plan of a project: how long the field work takes, the activities month by month, and the budget with
 * its justification. The parts of the budget follow what Indian funders ask for (Patil 2019): staff, recurring
 * costs, travel, equipment, then contingency and the overheads of the institution. Nothing here is a price or
 * a duration from a source, except the time for ethics approval (Shetty 2024): the reader types them, or
 * changes the app's first draft. */
import { andList, count, fixed, inner } from './format.js';
import { FONT, LINE, svgEsc, textWidth, wrap } from './svgtext.js';
import { ref } from './xlsx.js';

const str = (x) => (typeof x === 'string' ? x.trim() : typeof x === 'number' ? String(x) : '');
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)), sum = (xs) => xs.reduce((a, b) => a + b, 0);
const whole = (x) => Number.isInteger(x), up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const one1 = (x) => (Math.abs(x - Math.round(x)) < 0.05 ? count(Math.round(x)) : fixed(x, 1));
/** Months rounded up to a tenth, because a plan must not promise less. */
const tenth = (x) => one1(Math.ceil(x * 10 - 1e-9) / 10);
const many = (n, one, more = `${one}s`) => `${typeof n === 'number' ? count(n) : n} ${n === 1 ? one : more}`;

/* --------------------------------------------------------- field work --- */

/** The most that the fields take. */
const LIMITS = {
  n: [1, 1e7, true, 'Enter a whole number of people.'], nr: [0, 90, false, 'Enter a percentage from 0 to 90.'], places: [1, 1e5, true, 'Enter a whole number of places.'],
  teams: [1, 500, true, 'Enter a whole number of teams.'], workers: [1, 50, true, 'Enter a whole number of workers.'], perDay: [0.1, 1000, false, 'Enter how many people one worker can see in a day.'],
  days: [1, 31, false, 'Enter 1 to 31 days.'], lost: [0, 80, false, 'Enter a percentage from 0 to 80.'], sites: [1, 5000, true, 'Enter a whole number of sites.'],
  eligible: [0.01, 1e6, false, 'Enter how many eligible patients come in a month.'], agree: [1, 100, false, 'Enter a percentage from 1 to 100.'], follow: [0, 240, false, 'Enter the months of follow-up, or 0.'], within: [0.1, 240, false, 'Enter a number of months.'],
};
const NEEDS = { visit: ['n', 'nr', 'teams', 'workers', 'perDay', 'days', 'lost', 'follow'], clinic: ['n', 'sites', 'eligible', 'agree', 'follow'] };
/** What is wrong with one field, or '' (a blank optional field is fine). */
export function fieldError(k, v, { optional = false } = {}) {
  if (Number.isNaN(v)) return optional ? '' : LIMITS[k][3];
  const [lo, hi, int, text] = LIMITS[k];
  return v >= lo && v <= hi && (!int || whole(v)) ? '' : text;
}

/**
 * How long it takes to reach the sample. q (numbers, NaN where blank): mode 'visit' (homes, villages, schools): n, nr (% absent or
 * refusing), places, teams, workers in a team, perDay (people for one worker), days (working days in a month), lost (% of them);
 * mode 'clinic' (patients as they come): n, sites, eligible (a month at one site), agree (%). follow: months after the last person
 * enters; within: the months available. A team stays in a place until it is done, so a day is not shared between two places.
 * Returns { mode, months, total, approach, teamDays, personDays, rows, needed, ... } or { missing: true }.
 */
export function fieldPlan(q) {
  const keys = NEEDS[q.mode === 'clinic' ? 'clinic' : 'visit'];
  if (keys.some((k) => fieldError(k, q[k])) || (!Number.isNaN(q.places ?? NaN) && fieldError('places', q.places)) || (!Number.isNaN(q.within ?? NaN) && fieldError('within', q.within))) return { missing: true };
  const within = Number.isNaN(q.within ?? NaN) ? null : q.within;
  if (q.mode === 'clinic') {
    const rate = q.eligible * (q.agree / 100), at = (sites) => q.n / (sites * rate), months = at(q.sites);
    const needed = within ? Math.max(1, Math.ceil(q.n / (rate * within) - 1e-9)) : null;
    return { mode: 'clinic', months, total: months + q.follow, rate, perMonth: rate * q.sites, asked: Math.ceil(q.n / (q.agree / 100) - 1e-9), needed, rows: options(q.sites, needed).map((x) => ({ x, months: at(x) })) };
  }
  const approach = Math.ceil(q.n / (1 - q.nr / 100) - 1e-9), perTeam = q.workers * q.perDay, places = Number.isNaN(q.places ?? NaN) ? null : Math.min(q.places, approach);
  const daysPerPlace = places ? Math.ceil(approach / places / perTeam - 1e-9) : null, clean = places ? places * daysPerPlace : Math.ceil(approach / perTeam - 1e-9);
  const teamDays = Math.ceil(clean / (1 - q.lost / 100) - 1e-9), at = (teams) => teamDays / (teams * q.days), months = at(q.teams);
  const needed = within ? Math.max(1, Math.ceil(teamDays / (q.days * within) - 1e-9)) : null;
  return { mode: 'visit', months, total: months + q.follow, approach, places, perPlace: places ? approach / places : null, daysPerPlace, clean, teamDays, personDays: teamDays * q.workers, needed, rows: options(q.teams, needed).map((x) => ({ x, months: at(x) })) };
}
/** The numbers of teams or sites to show beside the one chosen. */
const options = (x, needed) => [...new Set([1, 2, 3, 4, 6, 8, x, ...(needed && needed <= 500 ? [needed] : [])])].filter((k) => k <= Math.max(8, x, needed && needed <= 500 ? needed : 0)).sort((a, b) => a - b);

/** The field work in words, for the protocol. */
export function fieldText(p, q) {
  const after = q.follow > 0 ? ` With ${one1(q.follow)} ${q.follow === 1 ? 'month' : 'months'} of follow-up after the last participant enters, data collection ends after ${tenth(p.total)} months.` : '';
  if (p.mode === 'clinic') return `We expect ${one1(q.eligible)} eligible patients a month at ${q.sites === 1 ? 'the study site' : `each of ${many(q.sites, 'site')}`}, of whom ${one1(q.agree)}% may agree: ${one1(p.perMonth)} participants a month. The sample of ${count(q.n)} would be reached in ${tenth(p.months)} ${tenth(p.months) === '1' ? 'month' : 'months'}.${after}`;
  const loss = q.lost > 0 ? `, and ${one1(q.lost)}% of working days for rain, festivals and repeat visits` : '';
  return `To study ${count(q.n)} people, we will approach ${count(p.approach)}${q.nr > 0 ? `, allowing ${one1(q.nr)}% for absence and refusal${loss}` : loss.replace(', and', ', allowing')}. ${up(inWords(q.teams))} ${q.teams === 1 ? 'team' : 'teams'} of ${many(q.workers, 'field worker')}, each seeing ${one1(q.perDay)} people a day${p.places ? ` in ${many(p.places, 'place')} (${many(p.daysPerPlace, 'day')} in each)` : ''}, need ${many(p.teamDays, 'team-day')}: ${tenth(p.months)} ${tenth(p.months) === '1' ? 'month' : 'months'} at ${one1(q.days)} working days a month.${after}`.replace(/^(.*?) team of (.*?) need /, '$1 team of $2 needs ');
}

/* ----------------------------------------------------------- timeline --- */

/** The kinds of activity: [id, name]. They tell the checks what may not come before what. */
export const KINDS = [
  ['ethics', 'Ethics approval'], ['registry', 'Registration'], ['tools', 'Preparing the tools'], ['staff', 'Recruiting and training staff'], ['pilot', 'Pilot'], ['collect', 'Enrolment or data collection'], ['follow', 'Follow-up'],
  ['data', 'Data entry and cleaning'], ['analysis', 'Analysis'], ['write', 'Writing'], ['share', 'Sharing the results'], ['other', 'Something else'],
];
export const STARTS = [
  ['visit', 'A survey with visits'], ['clinic', 'A study of patients'], ['records', 'A study of records'], ['trial', 'A trial'], ['qualitative', 'A qualitative study'], ['review', 'A systematic review'], ['short', 'A short project, in weeks'],
];
/** Months for ethics approval in the first draft: at one hospital in Mumbai the median from submission to approval was 102 days (Shetty 2024). */
const ETHICS = 4;
const T = (kind, name, from, n, field = false) => ({ kind, name, from, n, field });
/** A first draft of the activities. D: months of data collection, F: months of follow-up. */
export function draftTasks(type, { collect = 3, follow = 0 } = {}) {
  const D = Math.max(1, Math.min(60, Math.ceil(collect - 1e-9))), F = Math.max(0, Math.min(120, Math.ceil(follow - 1e-9))), E = ETHICS, S = E + 1;
  const late = (end) => [T('data', 'Data entry and cleaning', S, end - S + 2), T('analysis', 'Analysis', end + 2, 2), T('write', 'Report and paper', end + 3, 3)];
  if (type === 'short') return [T('tools', 'Tools, permissions and training', 1, 1), T('collect', 'Data collection', 2, 4, true), T('data', 'Data entry and cleaning', 2, 5), T('analysis', 'Analysis', 6, 2), T('write', 'Report', 7, 2)];
  if (type === 'review') return [T('registry', 'Protocol, and registration in PROSPERO', 1, 1), T('collect', 'Search and screening by two reviewers', 2, 3), T('data', 'Data extraction and risk of bias', 4, 2), T('analysis', 'Synthesis and certainty of the evidence', 6, 2), T('other', 'Search again before submission', 8, 1), T('write', 'Report and paper', 7, 3)];
  if (type === 'records') { const e = E + D; return [T('ethics', 'Ethics approval, and permission for the records', 1, E), T('tools', 'Extraction form and codebook', 2, 1), T('pilot', 'Trial of the form on a few records', S, 1), T('collect', 'Extraction of the records', S, D), ...late(e), T('share', 'Results to the programme', e + 5, 1)]; }
  if (type === 'trial') { const e = E + 1 + D + F; return [T('ethics', 'Ethics approval', 1, E), T('registry', 'Registration in CTRI', E, 1), T('tools', 'Intervention, forms and materials', 1, E), T('staff', 'Recruit and train the staff', E, 1), T('pilot', 'Trial run of every procedure', S, 1), T('collect', 'Enrolment', S + 1, D), ...(F ? [T('follow', 'Follow-up', S + 1, D + F)] : []), ...late(e), T('share', 'Results in the registry, and to participants', e + 5, 1)]; }
  if (type === 'qualitative') { const e = E + D; return [T('ethics', 'Ethics approval', 1, E), T('tools', 'Topic guides, translated', 2, 2), T('staff', 'Training in interviewing', E, 1), T('pilot', 'Pilot interviews', S, 1), T('collect', 'Interviews and group discussions', S, D, true), T('data', 'Transcription and translation', S, D + 1), T('analysis', 'Coding and analysis', S + 1, D + 2), T('share', 'Findings back to participants', e + 3, 1), T('write', 'Report and paper', e + 3, 3)]; }
  const e = E + 1 + D + F, field = type === 'visit';
  return [T('ethics', 'Ethics approval and permissions', 1, E), T('tools', 'Questionnaire, translated and validated', 1, 3), T('staff', field ? 'Recruit and train the field team' : 'Train the staff', E, 1), T('pilot', 'Pilot', S, 1, field), T('collect', field ? 'Data collection' : 'Enrolment and data collection', S + 1, D, field), ...(F ? [T('follow', 'Follow-up', S + 1, D + F, field)] : []), ...late(e), T('share', 'Results to the community and the programme', e + 5, 1)];
}

export const MOST_TASKS = 30, MOST_PERIODS = 120;
const intOf = (v) => { const x = typeof v === 'number' ? v : /^\d{1,3}$/.test(str(v)) ? Number(str(v)) : NaN; return whole(x) ? x : NaN; };
/** Activities as saved, read safely: those with a name, a start and a length; `bad` holds the others. */
export function readTasks(list) {
  const all = (Array.isArray(list) ? list : []).filter((t) => t && typeof t === 'object').slice(0, MOST_TASKS).map((t, i) => ({ i, name: str(t.name), kind: KINDS.some(([k]) => k === t.kind) ? t.kind : 'other', from: intOf(t.from), n: intOf(t.n), who: str(t.who), field: t.field === true }));
  const ok = (t) => t.name && t.from >= 1 && t.n >= 1 && t.from + t.n - 1 <= MOST_PERIODS;
  return { tasks: all.filter(ok), bad: all.filter((t) => !ok(t)), length: Math.max(0, ...all.filter(ok).map((t) => t.from + t.n - 1)) };
}
const last = (t) => t.from + t.n - 1;
/** "month 3", "months 3 to 6". */
export const spanOf = (t, unit = 'months') => { const one = unit === 'weeks' ? 'week' : 'month'; return t.n === 1 ? `${one} ${t.from}` : `${one}s ${t.from} to ${last(t)}`; };

/** The calendar month (0 to 11) in which each period begins, or null without a date. */
export const monthOfPeriod = (start, j, unit) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str(start)); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1 + (unit === 'weeks' ? 0 : j), +m[3] > 28 && unit !== 'weeks' ? 28 : +m[3])); if (unit === 'weeks') d.setUTCDate(d.getUTCDate() + 7 * j); return Number.isNaN(d.getTime()) ? null : d.getUTCMonth(); };
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The months in which the project can begin so that no field work falls in June to September. */
export function dryStarts(tasks) {
  const field = tasks.filter((t) => t.field).flatMap((t) => seq(t.n, (k) => t.from - 1 + k));
  return field.length ? seq(12, (m) => m).filter((m) => field.every((j) => { const x = (m + j) % 12; return x < 5 || x > 8; })) : [];
}

/**
 * What to settle in the timeline: [{ ok, text }]. o: { unit, start, period (what the funder allows, or NaN), need (months of data
 * collection from the field work, or null), trial, review }.
 */
export function timelineChecks(tasks, o = {}) {
  const out = [], no = (text) => out.push({ ok: false, text }), unit = o.unit === 'weeks' ? 'weeks' : 'months', one = unit.slice(0, -1), of = (...k) => tasks.filter((t) => k.includes(t.kind)), end = Math.max(0, ...tasks.map(last));
  if (!tasks.length) return out;
  const ethics = of('ethics'), people = of('pilot', 'collect', 'follow'), cleared = Math.max(0, ...ethics.map(last)), early = people.filter((t) => t.from <= cleared);
  if (!o.review && !ethics.length) no(unit === 'weeks' ? 'Ethics approval is not in the plan. It must be in hand before week 1.' : 'Ethics approval is not in the plan. Nobody may be enrolled before it.');
  early.forEach((t) => no(`${t.name} begins in ${one} ${t.from}, but ethics approval ends in ${one} ${cleared}. Nobody may be enrolled before the approval.`));
  if (o.trial) {
    const reg = of('registry'), ready = Math.max(0, ...reg.map(last)), first = Math.min(Infinity, ...of('collect').map((t) => t.from));
    if (!reg.length) no('Registration in CTRI is not in the plan. A trial is registered before the first participant is enrolled.');
    else if (first <= ready) no(`Enrolment begins in ${one} ${first}, before the registration is complete in ${one} ${ready}.`);
  }
  const collect = of('collect'), months = collect.length ? Math.max(...collect.map(last)) - Math.min(...collect.map((t) => t.from)) + 1 : 0, need = o.need ? o.need * (unit === 'weeks' ? 52 / 12 : 1) : 0;
  if (collect.length && need > months + 0.05) no(`Data collection has ${many(months, one)}; the field work needs ${tenth(need)}.`);
  const dataEnd = Math.max(0, ...of('collect', 'follow', 'data').map(last)), soon = of('analysis').filter((t) => t.from <= Math.max(0, ...of('collect', 'follow').map(last)));
  if (soon.length && !o.open) no('The analysis begins before the last participant has been seen. Say in the protocol that it is an interim analysis, or move it.');
  if (!of('analysis').length) no('The plan has no time for the analysis.');
  if (!of('write').length) no('The plan has no time to write the report.');
  else if (Math.max(...of('write').map(last)) <= dataEnd) no('The report ends before the data do.');
  if (!o.review && collect.length && !of('pilot').length && unit === 'months') no('There is no pilot in the plan. It shows how long one interview takes, and what people do not understand.');
  const period = o.period;
  if (period > 0) {
    if (end > period) no(`The activities take ${many(end, one)}, and the grant allows ${count(period)}.`);
    else if (end === period) no(`No ${one} is left in reserve. Approval and enrolment often take longer than planned.`);
    else out.push({ ok: true, text: `${up(many(period - end, one))} of the ${count(period)} are in reserve.` });
  }
  if (monthOfPeriod(o.start, 0, unit) !== null) {
    const wet = [...new Set(tasks.filter((t) => t.field).flatMap((t) => seq(t.n, (k) => monthOfPeriod(o.start, t.from - 1 + k, unit))))].filter((m) => m >= 5 && m <= 8).sort((a, b) => a - b);
    const dry = wet.length && unit === 'months' ? dryStarts(tasks) : [];
    if (wet.length) no(`Field work falls in the monsoon (${andList(wet.map((m) => MONTH[m]))}). Some villages may be cut off, and people are in the fields: allow for lost days, or move it.${dry.length ? ` A project that begins in ${andList(dry.map((m) => MONTH[m]), 'or')} keeps it dry.` : unit === 'months' ? ' No starting month avoids it, because the field work is longer than the dry season from October to May.' : ''}`);
  }
  if (!out.some((x) => !x.ok)) out.unshift({ ok: true, text: 'The order holds: approval first, then enrolment, then the analysis and the report.' });
  return out;
}

/** The timeline in one paragraph. dates: 'from ... to ...' where a start is given. */
export function timelineText(tasks, { unit = 'months', dates = '' } = {}) {
  if (!tasks.length) return '';
  const end = Math.max(...tasks.map(last)), sorted = [...tasks].sort((a, b) => a.from - b.from || last(a) - last(b));
  return `The project will take ${many(end, unit === 'weeks' ? 'week' : 'month')}${dates ? `, from ${dates}` : ''}: ${sorted.map((t, i) => `${i && i === sorted.length - 1 ? 'and ' : ''}${inner(t.name)} (${spanOf(t, unit)})`).join('; ')}.`;
}

/** Runs of periods under one heading, such as the months of a year: [{ text, from, n }]. */
function groups(labels) { const out = []; labels.forEach((t, i) => { const g = out[out.length - 1]; if (g && g.text === t) g.n += 1; else out.push({ text: t, from: i, n: 1 }); }); return out; }

/**
 * The timeline as a figure (Gantt chart), in black, white and grey. tasks from readTasks; heads: [{ short, group }] for each period
 * (the letter or number over a column, and the year or month over a group of them); wet: which periods fall in the monsoon.
 * W: 720 for the page, 320 for a phone, where each name stands above its bar.
 */
export function ganttSvg({ tasks, heads, unit = 'months', wet = [] }, W = 720) {
  const n = heads.length, small = W < 420, f = (x) => Math.round(x * 10) / 10, out = [];
  const L = small ? 0 : Math.min(250, Math.max(120, Math.ceil(Math.max(...tasks.map((t) => textWidth(t.name)))) + 20)), cw = (W - L - 1) / n;
  const text = (x, y, t, more = '') => out.push(`<text x="${f(x)}" y="${f(y)}"${more}>${svgEsc(t)}</text>`);
  const lines = tasks.map((t) => wrap(t.name, (small ? W : L) + 8).map((x) => x.t)), bar = 14;
  const rows = lines.map((l) => (small ? l.length * LINE + bar + 12 : Math.max(26, l.length * LINE + 9)));
  const years = groups(heads.map((h) => h.group || '')), named = years.some((g) => g.text), top = (named ? LINE + 4 : 0) + LINE + 6, bottom = top + sum(rows);
  const wide = Math.max(...heads.map((h) => textWidth(h.short))), every = [1, 2, 3, 6, 12, 24].find((k) => k * cw >= wide + 3) || n;
  const field = tasks.some((t) => t.field), rain = field && wet.some(Boolean);
  // On a phone the name stands above its bar: the grid leaves the names free.
  const zones = small ? tasks.map((_, i) => [top + sum(rows.slice(0, i)) + lines[i].length * LINE + 3, top + sum(rows.slice(0, i + 1))]) : [[top, bottom]];
  if (rain) seq(n, (j) => { if (wet[j]) zones.forEach(([a, b]) => out.push(`<rect x="${f(L + cw * j)}" y="${a}" width="${f(cw)}" height="${b - a}" fill="#EDEDED"/>`)); });
  if (named) years.forEach((g) => { const x = L + cw * g.from, w = cw * g.n; if (g.from) [[0, top], ...zones].forEach(([a, b]) => out.push(`<line x1="${f(x)}" y1="${a}" x2="${f(x)}" y2="${b}" stroke="#7F7F7F" stroke-width="1"/>`)); if (g.text && textWidth(g.text) * 1.08 + 4 <= w) text(x + w / 2, FONT, g.text, ' text-anchor="middle" font-weight="bold"'); });
  heads.forEach((h, j) => { if (j % every === 0) text(L + cw * (j + 0.5), (named ? LINE + 4 : 0) + FONT, h.short, ' text-anchor="middle"'); if (j) zones.forEach(([a, b]) => out.push(`<line x1="${f(L + cw * j)}" y1="${a}" x2="${f(L + cw * j)}" y2="${b}" stroke="#D0D0D0" stroke-width="0.6"/>`)); });
  let y = top;
  tasks.forEach((t, i) => {
    out.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#BFBFBF" stroke-width="0.6"/>`);
    lines[i].forEach((l, k) => text(0, small ? y + 15 + k * LINE : y + (rows[i] - lines[i].length * LINE) / 2 + 13 + k * LINE, l));
    out.push(`<rect x="${f(L + cw * (t.from - 1) + 1)}" y="${f(small ? y + lines[i].length * LINE + 5 : y + (rows[i] - bar) / 2)}" width="${f(Math.max(2, cw * t.n - 2))}" height="${bar}" fill="${t.field ? '#404040' : '#9A9A9A'}"/>`);
    y += rows[i];
  });
  out.push(`<line x1="0" y1="${bottom}" x2="${W}" y2="${bottom}" stroke="#000" stroke-width="0.8"/><line x1="0" y1="${top}" x2="${W}" y2="${top}" stroke="#000" stroke-width="0.8"/>`);
  let H = bottom + 6;
  if (field) {
    let x = 0, ky = bottom + 14;
    for (const [fill, t] of [['#404040', 'Field work'], ['#9A9A9A', 'Other work'], ...(rain ? [['#EDEDED', 'Monsoon (June to September)']] : [])]) {
      const w = 20 + textWidth(t) + 18;
      if (x && x + w - 18 > W) { x = 0; ky += LINE + 4; }
      out.push(`<rect x="${f(x + 0.5)}" y="${ky}" width="13" height="13" fill="${fill}" stroke="#7F7F7F" stroke-width="0.6"/>`); text(x + 20, ky + 11.5, t); x += w;
    }
    H = ky + 20;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif" font-size="${FONT}" fill="#000"><rect width="100%" height="100%" fill="#fff"/>${out.join('')}</svg>`;
}
/** The figure in words, for screen readers. */
export const ganttLabel = (tasks, unit) => `Timeline. ${tasks.map((t) => `${t.name}: ${spanOf(t, unit)}`).join('. ')}.`;

const DARK = '7F7F7F', LIGHT = 'BFBFBF';
/** The timeline as an editable table: up to 26 columns of one period each, beyond that one for every three. { columns, rows, widths, step }. */
export function ganttTable(tasks, heads) {
  const step = heads.length > 26 ? 3 : 1, cols = Math.ceil(heads.length / step);
  const columns = ['Activity', ...seq(cols, (c) => (step === 1 ? heads[c].short : `${c * step + 1}\u2013${Math.min(heads.length, (c + 1) * step)}`))];
  return { step, columns, rows: tasks.map((t) => [t.who ? `${t.name} (${t.who})` : t.name, ...seq(cols, (c) => { const on = t.from <= (c + 1) * step && last(t) >= c * step + 1; return on ? { text: '', fill: t.field ? DARK : LIGHT } : ''; })]) };
}
/** The blocks of the Word file. */
export function timelineBlocks({ title = '', tasks, heads, unit = 'months', text = '', fieldWork = '' }) {
  const g = ganttTable(tasks, heads), n = g.columns.length - 1, field = tasks.some((t) => t.field), named = groups(heads.map((h) => h.group || '')).filter((x) => x.text);
  return [
    { kind: 'title', text: 'Timeline' }, { kind: 'p', text: `Study: ${title || '[INSERT: title of the study]'}`, bold: true }, { kind: 'p', text },
    ...(fieldWork ? [{ kind: 'p', text: fieldWork }] : []),
    { kind: 'table', columns: g.columns, rows: g.rows, widths: [Math.max(5, n / 3), ...Array(n).fill(1)], tight: true },
    { kind: 'p', text: `${g.step === 3 ? `Each column stands for three ${unit}` : `Each column stands for one ${unit.slice(0, -1)}`}${named.length > 1 || (named.length && g.step === 1) ? ` (${named.map((x) => `${x.text}: ${x.n === 1 ? `column ${x.from + 1}` : `columns ${x.from + 1} to ${x.from + x.n}`}`).join('; ')})` : ''}.${field ? ' Dark cells are field work.' : ''} To move an activity, change the shading of its cells.`.replace(/\(([^)]*)\)/, (m) => (g.step === 3 ? '' : m)).replace(/ \./, '.') },
  ];
}

/* ------------------------------------------------------------- budget --- */

/** The heads of a budget: [id, the usual name, what belongs there]. */
export const HEADS = [
  ['staff', 'Staff', 'Field investigators, technicians, data entry'], ['recurring', 'Recurring costs', 'Kits, tests, printing, training, payments to participants'], ['travel', 'Travel', 'Vehicles, fares, daily allowances'], ['equipment', 'Equipment', 'What stays after the project: a photometer, a tablet'],
];
export const MOST_LINES = 60;
const money = (x) => { const p = Math.round(x * 100) / 100; return `\u20b9\u00a0${whole(p) ? count(p) : `${count(Math.floor(p))}.${fixed(p, 2).split('.')[1]}`}`; };
const numOf = (v) => { const t = str(v).replace(/[,\s\u20b9]/g, ''); return /^\d{1,12}(\.\d{1,4})?$/.test(t) ? Number(t) : NaN; };
/**
 * A budget as saved, read safely: { years, lines, rise, cont, over, base, ceiling, names }. A line: { head, item, unit, rate, n, qty: [for
 * each year], why }; for staff the price is the pay for a month, n the people and qty the months. NaN is what is still blank.
 */
export function readBudget(b) {
  const o = b && typeof b === 'object' && !Array.isArray(b) ? b : {}, years = [1, 2, 3, 4, 5].includes(Number(o.years)) ? Number(o.years) : 1, names = o.names && typeof o.names === 'object' ? o.names : {};
  const lines = (Array.isArray(o.lines) ? o.lines : []).filter((l) => l && typeof l === 'object').slice(0, MOST_LINES).map((l, i) => { const head = HEADS.some(([k]) => k === l.head) ? l.head : 'recurring', staff = head === 'staff', q = Array.isArray(l.qty) ? l.qty : []; return { i, head, item: str(l.item), unit: staff ? 'month' : str(l.unit), rate: numOf(l.rate), n: staff ? (str(l.n) === '' ? 1 : numOf(l.n)) : 1, qty: seq(years, (y) => (str(q[y]) === '' ? (staff || years > 1 ? 0 : NaN) : numOf(q[y]))), blank: seq(years, (y) => str(q[y]) === '').every(Boolean), why: str(l.why) }; });
  const pct = (v, hi) => { const x = str(v) === '' ? 0 : numOf(v); return x >= 0 && x <= hi ? x : NaN; };
  return { years, lines, rise: pct(o.rise, 50), cont: pct(o.cont, 50), over: pct(o.over, 50), base: o.base === 'noequip' ? 'noequip' : 'all', ceiling: str(o.ceiling) === '' ? NaN : numOf(o.ceiling), names: Object.fromEntries(HEADS.map(([k, name]) => [k, str(names[k]) || name])) };
}

/** The sums: every amount in whole rupees, each year on its own. Lines that still lack a number count as nothing and are in `open`. */
export function budgetTotals(b) {
  const Y = b.years, zero = () => Array(Y).fill(0), add = (rows) => seq(Y, (y) => sum(rows.map((r) => r[y])));
  const lines = b.lines.map((l) => { const known = l.rate >= 0 && l.n >= 0 && !l.blank && l.qty.every((x) => x >= 0); const amounts = known ? l.qty.map((x, y) => Math.round(l.rate * l.n * x * (l.head === 'staff' && b.rise > 0 ? (1 + b.rise / 100) ** y : 1) + 1e-6)) : zero(); return { ...l, known, amounts, total: sum(amounts) }; });
  const heads = HEADS.map(([id]) => { const own = lines.filter((l) => l.head === id), amounts = add(own.map((l) => l.amounts)); return { id, name: b.names[id], lines: own, amounts, total: sum(amounts) }; });
  const direct = add(heads.map((h) => h.amounts)), equipment = heads.find((h) => h.id === 'equipment').amounts;
  const cont = direct.map((x) => Math.round((x * (b.cont || 0)) / 100 + 1e-6)), base = direct.map((x, y) => x + cont[y] - (b.base === 'noequip' ? equipment[y] : 0)), over = base.map((x) => Math.round((x * (b.over || 0)) / 100 + 1e-6));
  const total = direct.map((x, y) => x + cont[y] + over[y]);
  return { lines, heads: heads.filter((h) => h.lines.length), direct, cont, over, total, grand: sum(total), open: lines.filter((l) => !l.known) };
}

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const below100 = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ''}`);
/** A whole number in words, in crore, lakh and thousand: "four lakh eighty-five thousand two hundred and ten". */
export function inWords(n) {
  if (!(whole(n) && n >= 0 && n < 1e14)) return '';
  if (n < 100) return below100(n);
  const parts = [], cr = Math.floor(n / 1e7), rest = n % 1e7;
  if (cr) parts.push(`${inWords(cr)} crore`);
  for (const [v, name] of [[1e5, 'lakh'], [1e3, 'thousand'], [100, 'hundred']]) { const x = Math.floor(rest / v) % (v === 100 ? 10 : 100); if (x) parts.push(`${below100(x)} ${name}`); }
  const end = rest % 100;
  return `${parts.join(' ')}${end ? ` and ${below100(end)}` : ''}`;
}
export const rupeesInWords = (n) => `Rupees ${inWords(n)} only`;
export { money, tenth };

const plural = (u, n) => (n === 1 || !u ? u : /(s|kg|ml|km|hrs?|%)$/i.test(u) || !/^[a-z][a-z -]*$/i.test(u) ? u : /(x|ch|sh)$/i.test(u) ? `${u}es` : /[^aeiou]y$/i.test(u) ? `${u.slice(0, -1)}ies` : `${u}s`);
const qtyText = (x) => (whole(x) ? count(x) : fixed(x, 2).replace(/0+$/, ''));
/** How a line adds up: "₹ 25,000 a month × 4 people × 3 months = ₹ 3,00,000". */
export function lineSum(l, b) {
  if (!l.known) return '';
  const q = sum(l.qty), staff = l.head === 'staff', risen = staff && b.rise > 0 && l.qty.slice(1).some((x) => x > 0);
  const amount = staff ? `${money(l.rate)} a month${l.n === 1 ? '' : ` \u00d7 ${many(l.n, 'person', 'people')}`} \u00d7 ${qtyText(q)} ${q === 1 ? 'month' : 'months'}` : `${money(l.rate)}${l.unit ? ` a ${l.unit}` : ''} \u00d7 ${qtyText(q)}${l.unit ? ` ${plural(l.unit, q)}` : ''}`;
  const used = l.qty.map((x, y) => [x, y + 1]).filter(([x]) => x > 0), years = b.years === 1 || !used.length ? '' : used.length === 1 ? ` (in year ${used[0][1]})` : ` (${used.map(([x, y]) => `year ${y}: ${qtyText(x)}`).join('; ')})`;
  return `${amount.replace(/ a ([aeiou])/i, ' an $1')}${years}${risen ? `, with a rise of ${qtyText(b.rise)}% a year` : ''} = ${money(l.total)}`;
}

/** What to settle in the budget: [{ ok, text }]. o: { visits: field work with visits, months of the project, collect: months of data collection, trial }. */
export function budgetChecks(b, t, o = {}) {
  const out = [], no = (text) => out.push({ ok: false, text }), name = (l) => l.item || `Line ${l.i + 1}`, some = (xs) => andList(xs.slice(0, 6).map(name)) + (xs.length > 6 ? ` and ${count(xs.length - 6)} more` : ''), of = (id) => t.lines.filter((l) => l.head === id), says = (re) => t.lines.some((l) => re.test(`${l.item} ${l.why}`));
  if (!t.lines.length) return out;
  if (t.open.length) no(`${some(t.open)}: ${t.open.length === 1 ? 'a price or a number is' : 'prices or numbers are'} still missing, so ${t.open.length === 1 ? 'it counts' : 'they count'} as nothing.`);
  const bare = t.lines.filter((l) => !l.why);
  if (bare.length) no(`${some(bare)}: say why ${bare.length === 1 ? 'it is' : 'they are'} needed. Funders ask for a reason for every line.`);
  if (b.ceiling > 0) { if (t.grand > b.ceiling) no(`The total is ${money(t.grand - b.ceiling)} above the ceiling of ${money(b.ceiling)}.`); else out.push({ ok: true, text: `Within the ceiling of ${money(b.ceiling)}, with ${money(b.ceiling - t.grand)} to spare.` }); }
  const long = of('staff').filter((l) => l.known && l.qty.some((x) => x > 12));
  if (long.length) no(`${some(long)}: more than 12 months of pay in one year.`);
  if (o.months > 12 * b.years) no(`The timeline lasts ${count(o.months)} months, longer than the ${b.years === 1 ? 'one year' : `${count(b.years)} years`} of the budget.`);
  if (o.months > 0) { const over = of('staff').filter((l) => l.known && sum(l.qty) > o.months); if (over.length) no(`${some(over)}: paid for longer than the ${count(o.months)} months of the timeline.`); }
  if (o.collect > 0) { const few = of('staff').filter((l) => l.known && /field|investigator|enumerator|interview/i.test(l.item) && !/principal|co-?investigator/i.test(l.item) && sum(l.qty) > 0 && sum(l.qty) < Math.floor(o.collect)); if (few.length) no(`${some(few)}: paid for fewer months than data collection lasts (${one1(o.collect)}).`); }
  if (o.visits && !of('travel').length) no('The study visits homes or villages, and nothing is planned for travel.');
  if (o.trial && !says(/injur|compensat|insur/i)) no('Say who pays if a participant is harmed. The consent document promises free treatment and compensation for research-related injury (ICMR 2017).');
  if (of('staff').some((l) => /\b(principal investigator|co-?investigator|PI)\b/i.test(l.item))) no('Most Indian funders do not pay salaries to investigators. Check the rules of yours.');
  if (of('travel').some((l) => /foreign|international|abroad|overseas/i.test(l.item))) no('Indian funders seldom pay for foreign travel. Check the rules of yours.');
  const eq = t.heads.find((h) => h.id === 'equipment'), share = eq && t.grand ? eq.total / t.grand : 0;
  if (share > 0.25) no(`${b.names.equipment} takes ${fixed(100 * share, 0)}% of the total. The share allowed differs between funders, from 25% upwards: check the limit of yours.`);
  if (!(b.over > 0)) no('No overheads. Institutions in India usually charge 5% to 15%: ask your institution, and whether the funder allows it.');
  if (!out.some((x) => !x.ok)) out.unshift({ ok: true, text: 'Every line has its price, its number and its reason.' });
  return out;
}

/** Months of pay in each year of the project for work from month `from` lasting n months. */
export const monthsByYear = (from, n, years) => seq(years, (y) => Math.max(0, Math.min(from + n - 1, 12 * (y + 1)) - Math.max(from, 12 * y + 1) + 1));

/** Lines to begin with, with the numbers that the field work and the timeline already give, and no prices. o: { field: fieldPlan(), q, tasks, years, trial, clinic, unit }. */
export function draftLines({ field = null, q = {}, tasks = [], years = 1, trial = false, unit = 'months' } = {}) {
  const line = (head, item, unitName, qty, n = '') => ({ head, item, unit: unitName, rate: '', n: String(n), qty: qty ? qty.map((x) => (x ? String(x) : '')) : [], why: '' }), first = (x) => [x, ...Array(years - 1).fill(0)];
  const months = (...kinds) => { const own = tasks.filter((t) => kinds.includes(t.kind)); if (!own.length || unit === 'weeks') return null; const from = Math.min(...own.map((t) => t.from)), to = Math.max(...own.map(last)); return monthsByYear(from, to - from + 1, years); };
  const share = (total, kinds) => { const m = months(...kinds); if (!m || !sum(m)) return first(total); const raw = m.map((x) => Math.floor((total * x) / sum(m))); raw[m.findIndex(Boolean)] += total - sum(raw); return raw; };
  const visit = field && !field.missing && field.mode === 'visit' ? field : null, asked = visit ? visit.approach : field && !field.missing ? q.n : 0;
  return [
    line('staff', visit ? 'Field investigators' : 'Research assistant', '', months('staff', 'collect', 'follow'), visit ? q.teams * q.workers : 1), line('staff', 'Data entry operator', '', months('data'), 1),
    line('recurring', 'Printing of forms and consent sheets', 'set', asked ? share(asked, ['collect']) : null), line('recurring', 'Kits or laboratory tests', 'test', asked ? share(q.n, ['collect']) : null), line('recurring', 'Training of the team', 'day', null),
    ...(visit ? [] : [line('recurring', 'Fares and lost wages of participants', 'visit', asked ? share(q.n, ['collect']) : null)]), ...(trial ? [line('recurring', 'Treatment and compensation for research-related injury', '', null)] : []),
    ...(visit ? [line('travel', 'Vehicle for the field visits', 'day', share(visit.teamDays, ['collect'])), line('travel', 'Daily allowance of the field team', 'person-day', share(visit.personDays, ['collect']))] : [line('travel', 'Travel between the sites', 'trip', null)]),
    line('equipment', visit ? 'Tablet for data entry' : 'Computer for data entry', 'piece', first(visit ? q.teams : 1)),
  ];
}

const yearsOf = (n) => (n === 1 ? ['Amount (\u20b9)'] : [...seq(n, (y) => `Year ${y + 1} (\u20b9)`), 'Total (\u20b9)']), row = (name, xs, n, grand) => [name, ...(n === 1 ? [count(xs[0])] : [...xs.map(count), count(grand ?? sum(xs))])];
/** The budget by head and year: { columns, rows }. */
export function budgetTable(b, t) {
  const n = b.years, pct = (x) => qtyText(x);
  return { columns: ['Head', ...yearsOf(n)], rows: [...t.heads.map((h) => row(h.name, h.amounts, n)), ...(b.cont > 0 ? [row(`Contingency, ${pct(b.cont)}%`, t.cont, n)] : []), ...(b.over > 0 ? [row(`Overheads, ${pct(b.over)}%${b.base === 'noequip' ? ` without ${inner(b.names.equipment)}` : ''}`, t.over, n)] : []), row('Total', t.total, n, t.grand)] };
}
/** One sentence on the total. */
export const budgetText = (b, t) => `The project needs ${money(t.grand)} (${rupeesInWords(t.grand)}) ${b.years === 1 ? 'in one year' : `over ${count(b.years)} years`}: ${andList([...t.heads.filter((h) => h.total > 0).map((h) => `${money(h.total)} for ${inner(h.name)}`), ...(b.cont > 0 ? [`${money(sum(t.cont))} for contingency`] : []), ...(b.over > 0 ? [`${money(sum(t.over))} for overheads`] : [])])}.`;

const titled = (s) => (/[A-Z]/.test(s.slice(1)) ? s : s.replace(/(^|\s)(?!(?:and|of|for|to|in|the)\b)[a-z]/g, (c) => c.toUpperCase()));
/** The blocks of the Word file: the summary, the lines with their sums, and the reason for each, in the same order. */
export function budgetBlocks(b, t, { title = '' } = {}) {
  const T1 = budgetTable(b, t), B = [
    { kind: 'title', text: 'Budget and Justification' }, { kind: 'p', text: `Study: ${title || '[INSERT: title of the study]'}`, bold: true }, { kind: 'p', text: budgetText(b, t) },
    { kind: 'h1', text: 'Summary' }, { kind: 'table', columns: T1.columns, rows: T1.rows.map((r, i) => (i === T1.rows.length - 1 ? r.map((c) => ({ lead: c, fill: 'E6E6E6' })) : r)), widths: [2.4, ...T1.columns.slice(1).map(() => 1)], small: b.years > 3 },
    { kind: 'h1', text: 'Justification' },
  ];
  for (const h of t.heads) {
    B.push({ kind: 'h2', text: `${titled(h.name)}: ${money(h.total)}` });
    for (const l of h.lines) B.push({ kind: 'p', lead: `${l.item || '[INSERT: item]'}: `, text: `${lineSum(l, b) || '[INSERT: price and number]'}. ${l.why ? l.why.replace(/([^.!?])$/, '$1.') : '[INSERT: why the study needs it, and why it costs this much]'}` });
  }
  if (b.cont > 0) B.push({ kind: 'h2', text: `Contingency: ${money(sum(t.cont))}` }, { kind: 'p', text: `${qtyText(b.cont)}% of the direct costs, for what cannot be foreseen. [INSERT: the rule of the funder on contingency]` });
  if (b.over > 0) B.push({ kind: 'h2', text: `Overheads: ${money(sum(t.over))}` }, { kind: 'p', text: `${qtyText(b.over)}% of the costs${b.base === 'noequip' ? ` without ${inner(b.names.equipment)}` : ''}, for the space, electricity, water and administration of the institution. [INSERT: the rule of the funder on overheads]` });
  return B;
}

/**
 * The workbook: every line with its formulas and a few empty ones, the summary by head and year with the percentages, and the
 * timeline. The sums are written beside the formulas, for programs that do not work them out.
 */
export function budgetSheets(b, t, { title = '', tasks = [], heads = [], unit = 'months' } = {}) {
  const Y = b.years, years = seq(Y, (y) => y), H = (v) => ({ v, s: 'head' }), study = { v: title || 'Title of the study', s: 'bold' }, SPARE = 5;
  const fix = (c, r) => ref(c, r).replace(/^([A-Z]+)(\d+)$/, '$$$1$$$2'), known = (x) => (Number.isFinite(x) ? x : null);
  // Where things are: rows and columns count from 0. The lines: head, item, unit, price, people, the numbers, the amounts, the total, the reason.
  const L = { top: 4, price: 3, people: 4, qty: 5, amount: 5 + Y, total: 5 + 2 * Y }, bottom = L.top + t.lines.length + SPARE - 1;
  const S = { top: 4, direct: 4 + HEADS.length, cont: 5 + HEADS.length, over: 6 + HEADS.length, total: 7 + HEADS.length, rise: 9 + HEADS.length }, staffName = `Summary!${fix(0, S.top)}`, rise = `Summary!${fix(1, S.rise)}`;
  const line = (l, r) => [
    { v: l ? b.names[l.head] : null, s: 'wrap' }, { v: l?.item, s: 'wrap' }, { v: l?.unit, s: 'wrap' }, { v: l ? known(l.rate) : null, s: 'input' }, { v: l?.head === 'staff' ? known(l.n) : null, s: 'number' },
    ...years.map((y) => ({ v: l && !l.blank ? known(l.qty[y]) : null, s: 'number' })),
    ...years.map((y) => ({ v: l ? l.amounts[y] : 0, s: 'money', f: `ROUND(${ref(L.price, r)}*IF(${ref(L.people, r)}="",1,${ref(L.people, r)})*${ref(L.qty + y, r)}${y ? `*IF(${ref(0, r)}=${staffName},(1+${rise})^${y},1)` : ''},0)` })),
    { v: l ? l.total : 0, s: 'moneyBold', f: `SUM(${ref(L.amount, r)}:${ref(L.amount + Y - 1, r)})` }, { v: l?.why, s: 'wrap' },
  ];
  const lines = {
    name: 'Budget', wide: true, cols: [18, 34, 12, 13, 9, ...years.map(() => 10), ...years.map(() => 15), 16, 60], freeze: { row: L.top, col: 2 }, lists: [{ at: `${ref(0, L.top)}:${ref(0, bottom)}`, from: `Summary!${fix(0, S.top)}:${fix(0, S.direct - 1)}` }],
    rows: [
      [{ v: 'Budget', s: 'title' }], [study], [{ v: 'Change the yellow cells, and the sums follow. For staff, the price is the pay for a month and the number for each year is months. The last lines are empty, for more items.', s: 'note' }],
      [H('Head'), H('Item'), H('For one'), H('Price (\u20b9)'), H('People (staff)'), ...years.map((y) => H(Y === 1 ? 'Number' : `Number, year ${y + 1}`)), ...years.map((y) => H(Y === 1 ? 'Amount (\u20b9)' : `Year ${y + 1} (\u20b9)`)), H('Total (\u20b9)'), H('Why it is needed')],
      ...t.lines.map((l, i) => line(l, L.top + i)), ...seq(SPARE, (i) => line(null, L.top + t.lines.length + i)),
    ],
  };
  const sumRow = (r, name, pct, amounts, formula, style) => [{ v: name, s: style === 'total' ? 'totalText' : 'wrap' }, pct === null ? { s: style === 'total' ? 'totalText' : 'cell' } : { v: pct / 100, s: 'percentIn' }, ...years.map((y) => ({ v: amounts[y], f: formula(2 + y, y), s: style })), { v: sum(amounts), f: `SUM(${ref(2, r)}:${ref(1 + Y, r)})`, s: style }];
  const range = (c) => `Budget!${fix(c, L.top)}:${fix(c, bottom)}`, equipment = S.top + HEADS.findIndex(([id]) => id === 'equipment'), noequip = b.base === 'noequip';
  const summary = {
    name: 'Summary', cols: [34, 10, ...years.map(() => 17), 18], freeze: { row: S.top, col: 1 },
    rows: [
      [{ v: 'Summary', s: 'title' }], [study], [{ v: 'The percentages in yellow can be changed.', s: 'note' }], [H('Head'), H('%'), ...years.map((y) => H(Y === 1 ? 'Amount (\u20b9)' : `Year ${y + 1} (\u20b9)`)), H('Total (\u20b9)')],
      ...HEADS.map(([id], i) => sumRow(S.top + i, b.names[id], null, t.heads.find((h) => h.id === id)?.amounts || Array(Y).fill(0), (c, y) => `SUMIF(${range(0)},$A${S.top + i + 1},${range(L.amount + y)})`, 'money')),
      sumRow(S.direct, 'Direct costs', null, t.direct, (c) => `SUM(${ref(c, S.top)}:${ref(c, S.direct - 1)})`, 'total'),
      sumRow(S.cont, 'Contingency', b.cont || 0, t.cont, (c) => `ROUND(${ref(c, S.direct)}*$B$${S.cont + 1},0)`, 'money'),
      sumRow(S.over, noequip ? `Overheads, without ${inner(b.names.equipment)}` : 'Overheads', b.over || 0, t.over, (c) => `ROUND((${ref(c, S.direct)}+${ref(c, S.cont)}${noequip ? `-${ref(c, equipment)}` : ''})*$B$${S.over + 1},0)`, 'money'),
      sumRow(S.total, 'Total', null, t.total, (c) => `SUM(${ref(c, S.direct)}:${ref(c, S.over)})`, 'total'),
      [], [{ v: 'Rise in pay each year', s: 'wrap' }, { v: (b.rise || 0) / 100, s: 'percentIn' }], [], [{ v: `${rupeesInWords(t.grand)}. These words do not change with the sums.`, s: 'note' }],
    ],
  };
  if (!tasks.length) return [lines, summary];
  const field = tasks.some((x) => x.field), over = groups(heads.map((h) => h.group || '')).flatMap((g) => [{ v: g.text, s: 'bold' }, ...Array(g.n - 1).fill(null)]);
  return [lines, summary, {
    name: 'Timeline', wide: true, cols: [40, 18, ...heads.map(() => 4.5)], freeze: { row: 4, col: 1 },
    rows: [[{ v: 'Timeline', s: 'title' }], [study], [{ v: `One column for each ${unit.slice(0, -1)}.${field ? ' Dark cells are field work.' : ''}`, s: 'note' }, null, ...over], [H('Activity'), H('Who'), ...heads.map((h) => H(h.short))],
      ...tasks.map((x) => [{ v: x.name, s: 'wrap' }, { v: x.who, s: 'wrap' }, ...heads.map((_, j) => ({ s: j + 1 >= x.from && j + 1 <= last(x) ? (x.field ? 'barDark' : 'bar') : 'cell' }))])],
  }];
}
