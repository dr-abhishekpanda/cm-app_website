'use strict';
/* AMR Tools Compendium (#CM-APP) — single-file, offline, browser-only.
   Each tool is reproduced from its official source with its own items, response options, points and bands.
   Tools whose content is not yet cleared for this build arrive as stubs (metadata only) and are shown as references
   that link to the official source. */
const VERSION = '1.4 · 29 November 2026';
const TOOLS = window.__TOOLS__;
const CAT = window.__CAT__;
const FINDER = window.__FINDER__;
const OPTSETS = {
  KK: [{t: 'Full compliance', p: 2}, {t: 'Partial compliance', p: 1}, {t: 'Non-compliance', p: 0}],
  NQ: [{t: 'Full compliance', p: 2}, {t: 'Partial compliance', p: 1}, {t: 'Non-compliance', p: 0}, {t: 'Not applicable', p: 0, na: true}],
  GA: [{t: 'Yes', p: 5}, {t: 'Partially implemented', p: 2.5}, {t: 'No', p: 0}]};
TOOLS.forEach(t => (t.sections || []).forEach(s => s.items.forEach(q => { if (typeof q.opts === 'string') q.opts = OPTSETS[q.opts]; })));
const SCORED = ty => ty === 'sum_bands' || ty === 'kayakalp' || ty === 'nqas' || ty === 'washfit' || ty === 'gaset';
const tagClass = g => g === 'Advanced' ? 'adv' : (g === 'Essential' || g === 'Basic') ? 'basic' : 'soon';
const excl = o => !!(o.x || o.p === 0);
const LVL = {g: 'Green', y: 'Yellow', r: 'Red'};
const cap = x => String(x || '').charAt(0).toUpperCase() + String(x || '').slice(1);
const picked = (t, S, si) => !t.pick || (S.pick || []).includes(si);
const AUD = [
  ['ams','Hospital AMS team'],['ipc','Hospital IPC team'],['admin','Hospital leadership'],['doctor','Doctors and prescribers'],
  ['nurse','Nurses'],['pharm','Pharmacists'],['lab','Microbiology laboratory'],['surg','Surgical and OT teams'],
  ['phc','Primary care / AAM teams'],['chw','ASHAs and community workers'],['public','Public and patients'],['edu','Students and teachers'],
  ['prog','Programme managers'],['vet','Vets, farmers and food'],['env','Environment and industry']];
const AUDL = Object.fromEntries(AUD);
const KIND = {scored:'Scored self-assessment', yesno:'Yes/No assessment', core:'Core elements checklist', checklist:'Checklist', bundle:'Care bundle audit', prompt:'Decision prompts', observation:'Observation tool', flow:'Decision aid'};
const FACTS = [
  {big:'1.14 million', p:'deaths worldwide were directly attributable to bacterial AMR in 2021; 39 million such deaths are forecast for 2025–2050 if trends continue.', src:'GBD 2021 Antimicrobial Resistance Collaborators, The Lancet, 2024', url:'https://doi.org/10.1016/S0140-6736(24)01867-1'},
  {big:'1 in 6', p:'laboratory-confirmed bacterial infections worldwide were resistant to antibiotics in 2023; about 1 in 3 in the WHO South-East Asia Region.', src:'WHO Global Antibiotic Resistance Surveillance Report 2025', url:'https://www.who.int/news-room/fact-sheets/detail/antimicrobial-resistance'},
  {big:'58.5% → 31.2%', p:'fall in susceptibility of Klebsiella pneumoniae to imipenem in Indian tertiary-care hospitals between 2017 and 2024.', src:'ICMR AMRSN Annual Report 2024', url:'https://www.icmr.gov.in/icmrobject/uploads/Report/1763981012_icmramrsnannualreport2024.pdf'},
  {big:'70%', p:'of human antibiotic use should come from the WHO Access group by 2030, the global target agreed by world leaders.', src:'UN General Assembly Political Declaration on AMR, 2024', url:'https://www.who.int/news-room/fact-sheets/detail/antimicrobial-resistance'}];

/* ---------- utilities ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => { if (n == null || isNaN(n)) return '–'; const r = Math.round(n * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const visible = t => !t.stub;
const toolById = id => TOOLS.find(t => t.id === id);
const catById = id => CAT.find(c => c.id === id);
const toolAsRef = t => ({title: t.title, publisher: t.publisher, year: t.year, kind: KIND[t.kind], status: 'reference', url: t.source.url, audiences: t.audiences, note: t.domain, licence: t.licence.name});
function armed(btn, label) { if (btn.dataset.armed === '1') return true; btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = label; setTimeout(() => { btn.dataset.armed = ''; btn.textContent = old; }, 3000); return false; }
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 2200); }

const store = (() => {
  const mem = {}; let ok = true;
  try { localStorage.setItem('__amrc', '1'); localStorage.removeItem('__amrc'); } catch (e) { ok = false; }
  return {
    ok,
    get(k, d) { try { const v = ok ? localStorage.getItem(k) : mem[k]; return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { const s = JSON.stringify(v); try { if (ok) localStorage.setItem(k, s); else mem[k] = s; } catch (e) { mem[k] = s; } },
    del(k) { try { if (ok) localStorage.removeItem(k); } catch (e) {} delete mem[k]; }
  };
})();

/* ---------- details fields per tool ---------- */
function fieldsFor(t) {
  if (t.kind === 'observation') return [
    {id:'facility', label:'Facility'}, {id:'service', label:'Service'}, {id:'ward', label:'Ward'},
    {id:'department', label:'Department', type:'select', opts:t.departments}, {id:'city', label:'City'},
    {id:'period', label:'Period N°'}, {id:'date', label:'Date', type:'date'}, {id:'start', label:'Start time', type:'time'}, {id:'end', label:'End time', type:'time'},
    {id:'session', label:'Session N°'}, {id:'observer', label:'Observer (initials)'}, {id:'page', label:'Page N°'}];
  if (t.id === 'who-ssc-2009') return [
    {id:'facility', label:'Facility'}, {id:'theatre', label:'Operating theatre'}, {id:'date', label:'Date', type:'date'},
    {id:'patient', label:'Patient ID / hospital number (no names)'}, {id:'procedure', label:'Procedure'}, {id:'assessor', label:'Checklist coordinator'}];
  if (t.fields === 'kayakalp') return [
    {id:'facility', label:'Name of facility'}, {id:'district', label:'District'}, {id:'state', label:'State'},
    {id:'level', label:'Level of assessment', type:'select', opts:['Internal', 'Peer', 'External']}, {id:'assessor', label:'Assessors'}, {id:'date', label:'Date', type:'date'}];
  if (t.fields === 'nqas') return [
    {id:'facility', label:'Name of the facility'}, {id:'date', label:'Date of assessment', type:'date'}, {id:'assessor', label:'Names of assessors'}, {id:'assessee', label:'Names of assessees'},
    {id:'type', label:'Type of assessment', type:'select', opts:['Internal', 'State', 'External']}, {id:'plan', label:'Action plan submission date', type:'date'}];
  if (t.fields === 'gaset') return [
    {id:'facility', label:'Facility Name'}, {id:'beds', label:'Number of Licensed Beds'}, {id:'assessor', label:'Respondent Name(s)'},
    {id:'unit', label:'Hospital Department/Unit'}, {id:'contact', label:'Preferred Contact (Email/Phone)'}, {id:'date', label:'Date of Completion', type:'date'}];
  if (t.fields === 'tracss') return [
    {id:'facility', label:'Name of country'}, {id:'date', label:'Date of completion', type:'date'}];
  if (t.fields === 'washfit') return [
    {id:'facility', label:'Name of facility'}, {id:'district', label:'District'}, {id:'state', label:'State'},
    {id:'area', label:'Area assessed (whole facility, domain or ward)'}, {id:'assessor', label:'WASH FIT team / assessors'}, {id:'date', label:'Date of assessment', type:'date'}];
  if (t.fields === 'ivos') return [
    {id:'facility', label:'Facility'}, {id:'ward', label:'Ward / unit'}, {id:'patient', label:'Patient ID / bed (no names)'},
    {id:'iv_date', label:'Intravenous antimicrobial initiation: date', type:'date'}, {id:'iv_time', label:'Intravenous antimicrobial initiation: time', type:'time'}, {id:'iv_name', label:'Intravenous antimicrobial initiation: name'},
    {id:'first_date', label:'IVOS first assessment (daily thereafter): date', type:'date'}, {id:'first_time', label:'IVOS first assessment: time', type:'time'}, {id:'first_name', label:'IVOS first assessment: name'},
    {id:'sw_date', label:'IV to Oral Switch: date', type:'date'}, {id:'sw_time', label:'IV to Oral Switch: time', type:'time'}, {id:'sw_name', label:'IV to Oral Switch: name'}];
  if (t.fields === 'patient') return [
    {id:'facility', label:'Facility'}, {id:'ward', label:'Ward / unit'}, {id:'date', label:'Date', type:'date'},
    {id:'patient', label:'Patient ID / bed (no names)'}, {id:'assessor', label:'Completed by'}];
  if (t.id === 'who-ams-national-2019') return [
    {id:'facility', label:'Country / state / region'}, {id:'unit', label:'Department or coordinating body'}, {id:'assessor', label:'Completed by (name, designation)'}, {id:'date', label:'Date', type:'date'}];
  return [
    {id:'facility', label:'Name of facility'}, {id:'district', label:'District / city'}, {id:'state', label:'State'},
    {id:'assessor', label:'Completed by (name, designation)'}, {id:'date', label:'Date of assessment', type:'date'}];
}

/* ---------- state ---------- */
let CUR = null; // {tool, S}
function blankState(t) { return {toolId: t.id, fields: {date: today()}, a: {}, c: {}, f: {}, lead: {}, obs: {rows: [], n: {}}, pick: t.pickDefault === 'all' ? t.sections.map((_, i) => i) : [], recId: null}; }
function loadDraft(t) { const d = store.get('amrc.draft.' + t.id, null); return d && d.toolId === t.id ? Object.assign(blankState(t), d) : blankState(t); }
function saveDraft() { if (CUR) store.set('amrc.draft.' + CUR.tool.id, CUR.S); }

/* ---------- scoring ---------- */
function itemMax(q) {
  if (q.sub) return q.sub.reduce((s, u) => s + Math.max(...u.opts.map(o => o.p || 0)), 0);
  if (q.mode === 'multi') return q.opts.reduce((s, o) => s + (o.p || 0), 0);
  if (q.opts) return Math.max(...q.opts.map(o => o.p || 0));
  return 0;
}
function score(t, S) {
  const sc = t.scoring || {type: 'none'}; const out = {type: sc.type, sections: [], total: 0, max: 0, answered: 0, units: 0};
  t.sections.forEach((s, si) => {
    const r = {title: s.title, sub: 0, max: 0, answered: 0, units: 0, yes: 0, no: 0, na: 0, ticked: 0};
    if (!picked(t, S, si)) { r.skipped = true; out.sections.push(r); return; }
    let extraQ = null, extraKey = null;
    s.items.forEach((q, qi) => {
      const k = si + '.' + qi;
      if (q.extraBelow) { extraQ = q; extraKey = k; return; }
      if (q.sub) q.sub.forEach((u, ui) => { const v = S.a[k + '.' + ui]; r.units++; if (v != null) { r.answered++; r.sub += u.opts[v].p || 0; } });
      else if (q.mode === 'multi') { const v = S.a[k] || []; r.units++; if (v.length) { r.answered++; v.forEach(i => r.sub += q.opts[i].p || 0); } }
      else if (q.mode === 'one') { const v = S.a[k]; r.units++; if (v != null) { r.answered++; if (q.opts[v].na) r.na++; else r.sub += (q.opts[v].p || 0); } }
      else if (q.mode === 'yn' || q.mode === 'ce' || q.mode === 'ynm') { const v = S.a[k]; r.units++; if (v != null) { r.answered++; if (v === 'yes') r.yes++; else r.no++; } }
      else if (q.mode === 'ynna') { const v = S.a[k]; r.units++; if (v != null) { r.answered++; if (v === 'yes') r.yes++; else if (v === 'no') r.no++; else r.na++; } }
      else if (q.mode === 'tick') { r.units++; if (S.a[k]) { r.answered++; r.ticked++; } }
      else if (q.mode === 'prompt') { r.units++; if ((S.a[k] || '').trim()) r.answered++; }
      else if (q.mode === 'nums') { const v = S.a[k] || {}; r.units++; if (v.u || Object.keys(v).some(i => i !== 'u' && String(v[i]).trim())) r.answered++; }
      else if (q.mode === 'team') { r.units++; if (((S.a[k] || {}).sel || []).length) r.answered++; }
      else if (q.mode === 'acts') { r.units++; const v = S.a[k] || {}; if (q.acts.some((_, i) => v['a' + i])) r.answered++; }
      if (SCORED(sc.type) && !(q.mode === 'one' && S.a[k] != null && q.opts[S.a[k]].na)) r.max += itemMax(q);
    });
    if (extraQ) {
      const enabled = r.sub < extraQ.extraBelow; r.extraEnabled = enabled;
      if (enabled) { r.units++; const v = S.a[extraKey]; if (v != null) { r.answered++; r.sub += extraQ.opts[v].p || 0; } }
    }
    if (sc.type === 'sum_bands') r.max = sc.sectionMax || r.max;
    out.sections.push(r);
    if (!s.unscored) { out.total += r.sub; out.max += r.max; }
    out.answered += r.answered; out.units += r.units;
  });
  if (sc.type === 'sum_bands') {
    out.max = sc.max; const tot = Math.round(out.total * 100) / 100;
    out.band = sc.bands.findIndex(b => tot <= b.max); if (out.band < 0) out.band = sc.bands.length - 1;
    out.bandLabel = sc.bands[out.band].label;
    if (t.leadership) {
      let tot2 = 0, allCats = true; out.lead = t.leadership.map(([cat, items], ci) => { const y = items.filter((_, li) => S.lead[ci + '.' + li] === 'yes').length; tot2 += y; if (y < 1) allCats = false; return {cat, yes: y, n: items.length}; });
      out.leadTotal = tot2; out.leadReached = allCats && tot2 >= 12;
    }
  }
  if (sc.type === 'yes_count') {
    out.yes = 0; out.max = sc.max; t.sections.forEach((s, si) => { if (!s.unscored) out.yes += out.sections[si].yes; });
    out.met = out.yes === sc.max;
  }
  if (sc.type === 'core') {
    out.yes = 0; out.no = 0; out.n = 0; out.basic = {yes: 0, n: 0}; out.adv = {yes: 0, n: 0}; out.plan = {short: [], long: [], partial: [], undecided: []};
    t.sections.forEach((s, si) => s.items.forEach((q, qi) => {
      const k = si + '.' + qi, v = S.a[k], g = q.tag === 'Advanced' ? out.adv : out.basic; out.n++; g.n++;
      if (v === 'yes') { out.yes++; g.yes++; if (S.f[k] === 1) out.plan.partial.push(q); }
      if (v === 'no') { out.no++; if (S.f[k] === 0) out.plan.short.push(q); else if (S.f[k] === 1) out.plan.long.push(q); else out.plan.undecided.push(q); }
    }));
  }
  if (sc.type === 'kayakalp') {
    const pts = {}, byCrit = {};
    t.sections.forEach((s, si) => s.items.forEach((q, qi) => { const v = S.a[si + '.' + qi], p = v == null ? 0 : (q.opts[v].p || 0); pts[q.n] = p; byCrit[q.crit] = (byCrit[q.crit] || 0) + p; }));
    const areaTot = c => { const i = t.sections.findIndex(s => s.code === c); return i < 0 ? 0 : out.sections[i].sub; };
    out.total = sc.areas.reduce((a, c) => a + areaTot(c), 0); out.max = sc.denom; out.kk = out.total / sc.denom * 100;
    out.wash = sc.wash.map(w => ({name: w.name, got: w.items.reduce((a, n) => a + (pts[n] || 0), 0), max: w.max}));
    out.washGot = out.wash.reduce((a, w) => a + w.got, 0); out.washMax = out.wash.reduce((a, w) => a + w.max, 0); out.washPct = out.washMax ? out.washGot / out.washMax * 100 : null;
    if (sc.eco) { out.ecoGot = sc.eco.parts.reduce((a, p) => a + (p.area ? areaTot(p.area) : (byCrit[p.crit] || 0)), 0); out.ecoMax = sc.eco.max; out.eco = out.ecoGot / sc.eco.max * 100; }
  }
  if (sc.type === 'nqas') {
    const by = {}; out.depts = [];
    t.sections.forEach((s, si) => {
      if (!picked(t, S, si)) return; const r = out.sections[si]; out.depts.push({title: s.title, got: r.sub, max: r.max});
      let std = null; s.items.forEach((q, qi) => { if (q.heading) std = q.heading; const v = S.a[si + '.' + qi], o = v == null ? null : q.opts[v];
        const b = by[q.std] || (by[q.std] = {code: q.std, title: std, got: 0, max: 0}); if (!(o && o.na)) { b.max += 2; b.got += o ? (o.p || 0) : 0; } });
    });
    out.total = out.depts.reduce((a, d) => a + d.got, 0); out.max = out.depts.reduce((a, d) => a + d.max, 0);
    out.pct = out.depts.length && out.max ? out.total / out.max * 100 : null;
    out.stds = Object.values(by).sort((a, b) => String(a.code).localeCompare(String(b.code), 'en', {numeric: true}));
  }
  if (sc.type === 'tally' || sc.type === 'none') {
    out.done = 0; out.n = 0; out.yes = 0; out.no = 0; out.na = 0;
    out.sections.forEach(r => { out.done += r.answered; out.n += r.units; out.yes += r.yes; out.no += r.no; out.na += r.na; });
    out.gaps = []; t.sections.forEach((s, si) => s.items.forEach((q, qi) => { if (S.a[si + '.' + qi] === 'no') out.gaps.push({section: s.title, n: q.n, text: q.heading && q.text.length < 80 ? q.heading.replace(/\?$/, '') + ': ' + q.text : q.text, comment: S.c[si + '.' + qi] || ''}); }));
  }
  if (sc.type === 'washfit') {
    out.total = 0; out.max = 0; out.na = 0;
    out.sections.forEach(r => { r.assessed = r.answered - r.na; r.max = r.assessed * 2; r.pct = r.max ? r.sub / r.max * 100 : null; out.total += r.sub; out.max += r.max; out.na += r.na; });
    out.assessed = out.max / 2; out.pct = out.max ? out.total / out.max * 100 : null;
    out.band = out.pct == null ? -1 : sc.bands.findIndex(b => out.pct <= b.max);
    out.gaps = []; t.sections.forEach((s, si) => s.items.forEach((q, qi) => { const v = S.a[si + '.' + qi]; if (v != null && !q.opts[v].na && q.opts[v].p < 2) out.gaps.push({section: s.title, n: q.n, text: q.text, tag: q.tag || '', p: q.opts[v].p, comment: S.c[si + '.' + qi] || ''}); }));
  }
  if (sc.type === 'gaset') {
    out.total = 0; out.max = sc.max;
    t.sections.forEach((s, si) => { const r = out.sections[si]; r.sub = 0; r.max = s.max; r.answered = 0;
      s.items.forEach((q, qi) => { const p = gaPts(t, S, si, qi); if (p != null) { r.answered++; r.sub += p; } });
      r.pct = r.sub / r.max * 100; out.total += r.sub; });
    out.answered = out.sections.reduce((a, r) => a + r.answered, 0); out.pct = out.total / out.max * 100;
  }
  if (sc.type === 'levels') {
    out.levels = []; out.dist = {};
    t.sections.forEach((s, si) => { if (!picked(t, S, si)) return; const d = out.dist[si] = {A: 0, B: 0, C: 0, D: 0, E: 0};
      s.items.forEach((q, qi) => {
        const one = (opts, v, n, text) => { if (!opts || !opts.some(o => o.lab)) return; const o = v == null ? null : opts[v]; out.levels.push({si, n, text, lab: o ? o.lab : ''}); if (o) d[o.lab]++; };
        if (q.sub) q.sub.forEach((u, ui) => one(u.opts, S.a[si + '.' + qi + '.' + ui], (q.n + ' ' + (u.n || '')).trim(), (q.title || q.text) + ': ' + u.text));
        else if (q.mode === 'one') one(q.opts, S.a[si + '.' + qi], q.n, q.title || q.text);
      }); });
  }
  if (sc.type === 'flow') {
    const f = out.flow = flowEval(t, S);
    out.sections.forEach((r, si) => { r.flow = f.state === 'end' || si < f.at ? 'passed' : si > f.at ? 'notreached' : f.state; });
  }
  if (sc.type === 'observation') {
    const by = {}; let opp = 0, hw = 0, hr = 0;
    t.profcats.forEach(p => by[p.code] = {opp: 0, hw: 0, hr: 0, missed: 0, gloves: 0});
    (S.obs.rows || []).forEach(r => { const b = by[r.cat]; if (!b || !r.ind || !r.ind.length || !r.act) return; b.opp++; opp++; if (r.act === 'HW') { b.hw++; hw++; } else if (r.act === 'HR') { b.hr++; hr++; } else { b.missed++; if (r.gloves) b.gloves++; } });
    out.by = by; out.opp = opp; out.hw = hw; out.hr = hr; out.act = hw + hr; out.comp = opp ? (hw + hr) / opp * 100 : null;
  }
  return out;
}
function gaPresence(t, S) {
  // the rubric's '(if pharmacists / microbiologist are present at HCF)' conditions, read from item 14 (who is physically present)
  let pos = null; t.sections.forEach((s, si) => s.items.forEach((q, qi) => { if (q.n === '14') pos = [si, qi, q]; }));
  if (!pos) return {pharm: true, micro: true};
  const sel = S.a[pos[0] + '.' + pos[1]]; if (!sel || !sel.length) return {pharm: true, micro: true};
  const has = name => sel.some(i => pos[2].opts[i].t === name);
  return {pharm: has('Infectious diseases trained pharmacist(s) or pharmacist(s) with experience practicing infectious diseases') || has('Other clinical pharmacist(s)') || has('Other staff pharmacist(s)'), micro: has('Clinical microbiologist(s)')};
}
function gaPts(t, S, si, qi) {
  const q = t.sections[si].items[qi], k = si + '.' + qi, v = S.a[k];
  if (q.mode === 'one') return v == null ? null : q.opts[v].p;
  if (q.mode === 'acts') { const a = v || {}; if (!q.acts.some((_, i) => a['a' + i])) return null; const y = q.acts.filter((_, i) => a['a' + i] === 'yes').length; return y >= q.rub.full ? 5 : y >= q.rub.part ? 2.5 : 0; }
  const opts = q.mode === 'team' ? q.roles : q.opts, sel = q.mode === 'team' ? ((v || {}).sel || []) : (v || []);
  if (!sel.length) return null;
  if (sel.some(i => excl(opts[i]) || /^Not applicable/.test(opts[i].t))) return 0;
  const r = q.rub;
  if (r.k === 'count') return sel.length >= r.full ? 5 : sel.length >= r.part ? 2.5 : 0;
  if (r.k === 'all') { const pr = gaPresence(t, S); return r.groups.every((g, gi) => (r.cond[gi] && !pr[r.cond[gi]]) || g.some(i => sel.includes(i))) ? 5 : 2.5; }
  return null;
}
function flowEval(t, S) {
  let na = false, passed = 0;
  for (let si = 0; si < t.sections.length; si++) {
    const s = t.sections[si], rule = s.rule, vals = s.items.map((_, qi) => S.a[si + '.' + qi]);
    const hits = []; vals.forEach((v, i) => { if (v === rule.stop) hits.push(i); });
    if (hits.length) return {state: 'stop', at: si, out: rule.out, hits, caveat: s.caveat && hits.every(i => s.caveat.items.includes(i)) ? s.caveat.text : '', passed};
    const left = vals.filter(v => v == null).length;
    if (left) return {state: 'pending', at: si, left, passed};
    if (vals.includes('na')) na = true;
    passed++;
  }
  return {state: 'end', at: t.sections.length, out: t.scoring.end, na, passed};
}
const stepName = s => s.short || s.title;
function summaryLine(t, sc) {
  switch (sc.type) {
    case 'sum_bands': return {main: fmt(sc.total) + ' / ' + sc.max, label: sc.bandLabel, pct: sc.total / sc.max};
    case 'yes_count': return {main: sc.yes + ' / ' + sc.max + ' yes', label: sc.met ? 'Minimum requirements achieved' : 'Not all minimum requirements achieved', pct: sc.yes / sc.max};
    case 'core': return {main: sc.yes + ' / ' + sc.n + ' in place', label: 'Basic ' + sc.basic.yes + '/' + sc.basic.n + ' · Advanced ' + sc.adv.yes + '/' + sc.adv.n, pct: sc.yes / sc.n};
    case 'tally': return {main: sc.done + ' / ' + sc.n + ' completed', label: (sc.yes + sc.no) ? ('Yes for ' + sc.yes + ' of ' + (sc.yes + sc.no) + ' applicable elements') : '', pct: sc.n ? sc.done / sc.n : 0};
    case 'kayakalp': return {main: fmt(sc.kk) + '%', label: 'Kayakalp score · ' + fmt(sc.total) + ' / ' + sc.max + ' marks' + (sc.washPct != null ? ' · WASH ' + fmt(sc.washPct) + '%' : ''), pct: sc.kk / 100};
    case 'nqas': return sc.pct == null ? {main: 'Choose departments', label: '', pct: 0} : {main: fmt(sc.pct) + '%', label: 'Area F · ' + fmt(sc.total) + ' / ' + sc.max + ' marks · ' + sc.depts.length + ' department' + (sc.depts.length === 1 ? '' : 's'), pct: sc.pct / 100};
    case 'gaset': return {main: fmt(sc.pct) + '%', label: 'G-ASET overall · ' + fmt(sc.total) + ' / ' + sc.max + ' points · ' + sc.answered + ' / ' + sc.units + ' answered', pct: sc.pct / 100};
    case 'levels': return {main: sc.answered + ' / ' + sc.units + ' answered', label: sc.levels.filter(x => x.lab).length + ' ratings selected', pct: sc.units ? sc.answered / sc.units : 0};
    case 'washfit': return sc.pct == null ? {main: 'No indicators scored yet', label: sc.answered + ' / ' + sc.units + ' answered', pct: 0} : {main: fmt(sc.pct) + '%', label: 'WASH FIT score · ' + fmt(sc.total) + ' / ' + sc.max + ' · ' + sc.assessed + ' indicators assessed', pct: sc.pct / 100};
    case 'flow': { const f = sc.flow, n = t.sections.length;
      if (f.state === 'pending') return {main: 'Answer step ' + (f.at + 1) + ' of ' + n, label: stepName(t.sections[f.at]), pct: f.passed / n};
      return {main: cap(f.out), label: f.state === 'end' ? 'All steps passed' : 'At: ' + stepName(t.sections[f.at]), pct: f.state === 'end' ? 1 : (f.at + 1) / n}; }
    case 'observation': return {main: sc.comp == null ? 'No opportunities yet' : fmt(sc.comp) + '% compliance', label: sc.act + ' actions / ' + sc.opp + ' opportunities', pct: sc.comp == null ? 0 : sc.comp / 100};
    default: return {main: sc.answered + ' / ' + sc.units + ' answered', label: '', pct: sc.units ? sc.answered / sc.units : 0};
  }
}

/* ---------- answer text (for results and exports) ---------- */
function ansRows(t, S) {
  // returns [{section, n, item, response, points, comment}]
  const out = [];
  t.sections.forEach((s, si) => { if (picked(t, S, si)) s.items.forEach((q, qi) => {
    const k = si + '.' + qi, scored = SCORED(t.scoring.type);
    if (q.heading) out.push({section: s.title, n: '', item: q.heading, response: '', points: '', head: true});
    if (q.me) out.push({section: s.title, n: '', item: q.me, response: '', points: '', head: true});
    if (q.sub) {
      out.push({section: s.title, n: q.n, item: q.title ? q.title + ': ' + q.text : q.text, response: '', points: '', head: true});
      q.sub.forEach((u, ui) => { const v = S.a[k + '.' + ui]; out.push({section: s.title, n: u.n || '', item: u.text, response: v == null ? '' : (u.opts[v].lab ? u.opts[v].lab + ': ' : '') + u.opts[v].t, points: scored ? (v == null ? '' : fmt(u.opts[v].p)) : ''}); });
      return;
    }
    let resp = '', pts = '';
    const v = S.a[k];
    if (q.mode === 'one') { resp = v == null ? '' : (q.opts[v].lv ? LVL[q.opts[v].lv] + ': ' : '') + (q.opts[v].lab ? q.opts[v].lab + ': ' : '') + q.opts[v].t; if (scored && v != null) pts = fmt(q.opts[v].p); }
    else if (q.mode === 'multi') { const arr = v || []; resp = arr.map(i => q.opts[i].t).join('; '); if (scored && arr.length) pts = fmt(arr.reduce((a, i) => a + (q.opts[i].p || 0), 0)); }
    else if (q.mode === 'yn') resp = v === 'yes' ? 'Yes' : v === 'no' ? 'No' : '';
    else if (q.mode === 'ce') { resp = v === 'yes' ? 'Yes' : v === 'no' ? 'No' : ''; const f = S.f[k]; if (v && f != null) resp += ' – ' + t.followups[v][f]; }
    else if (q.mode === 'ynna') resp = v === 'yes' ? 'Yes' : v === 'no' ? 'No' : v === 'na' ? (q.naLabel || 'Not applicable') : '';
    else if (q.mode === 'tick') resp = S.a[k] ? 'Done' : '';
    else if (q.mode === 'ynm') { resp = v === 'yes' ? 'Yes' : v === 'no' ? 'No' : ''; const f = S.f[k] || []; if (v === 'yes' && f.length) resp += ' – ' + f.map(i => q.fu[i]).join('; '); }
    else if (q.mode === 'nums') { const x = v || {}; resp = q.fields.map((f, i) => (x[i] || '').trim() ? f + ' ' + x[i] : '').filter(Boolean).join('; ') + (x.u ? (Object.keys(x).length > 1 ? '; ' : '') + (q.unknown || 'Unknown') : ''); }
    else if (q.mode === 'team') { const x = v || {}; resp = (x.sel || []).map(i => { const r = q.roles[i]; if (/^Not applicable/.test(r.t)) return r.t; const d = []; if ((x.s || {})[i]) d.push(x.s[i]); if ((x.b || {})[i]) d.push('6B ' + x.b[i]); if ((x.c || {})[i]) d.push('6C ' + (x.c[i] === 'yes' ? 'Yes' : 'No')); if ((x.d || {})[i] !== undefined && x.d[i] !== '') d.push('6D ' + q.dOpts[x.d[i]]); if ((x.e || {})[i] !== undefined && x.e[i] !== '') d.push('6E ' + q.eOpts[x.e[i]]); return r.t + (d.length ? ' (' + d.join('; ') + ')' : ''); }).join(' | '); }
    else if (q.mode === 'acts') { const x = v || {}; resp = q.acts.map((a, i) => x['a' + i] ? a.slice(0, 1) + ': 35A ' + (x['a' + i] === 'yes' ? 'Yes' : 'No') + (x['b' + i] ? ', 35B ' + (x['b' + i] === 'yes' ? 'Yes' : 'No') : '') : '').filter(Boolean).join('; '); }
    else if (q.mode === 'prompt') resp = S.a[k] || '';
    if (q.extraBelow) { const r = score(t, S).sections[si]; if (!r.extraEnabled) resp = 'Not applicable (1.1–1.6 scored 100)'; }
    if (q.mode === 'one' && v != null && q.opts[v].na) pts = 'NA';
    if (t.scoring.type === 'gaset') { const gp = gaPts(t, S, si, qi); pts = gp == null ? '' : fmt(gp); }
    out.push({section: s.title, n: q.n, item: q.title ? q.title + (q.tag ? ' [' + q.tag + ']' : '') + (q.mode === 'ce' ? '' : ': ' + q.text) : q.text + (q.tag ? ' [' + q.tag + ']' : ''), response: resp, points: pts, comment: S.c[k] || '', clabel: q.val || ''});
  }); });
  return out;
}

/* ---------- router ---------- */
let LIBF = {aud: '', st: '', q: ''};
let FIND = Object.assign({role: '', setting: '', need: ''}, store.get('amrc.finder', {}));
function route() {
  const h = location.hash.replace(/^#/, '') || 'home';
  $('#scorebar').hidden = true; CUR = null;
  $$('.nav a').forEach(a => a.removeAttribute('aria-current'));
  const nav = h.startsWith('tool-') ? 'home' : h; const na = $('.nav a[data-nav="' + nav + '"]'); if (na) na.setAttribute('aria-current', 'page');
  if (h === 'library') viewLibrary();
  else if (h.startsWith('tool-')) viewTool(h.slice(5));
  else if (h === 'records') viewRecords();
  else if (h === 'about') viewAbout();
  else viewHome();
  window.scrollTo(0, 0);
}
const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
window.addEventListener('hashchange', route);

/* ---------- views ---------- */
const STATUSL = {interactive: 'Interactive', planned: 'Coming next', reference: 'Reference'};
const statusBadge = s => '<span class="badge ' + (s === 'interactive' ? 'open' : s === 'planned' ? 'soon' : 'ref') + '">' + esc(STATUSL[s] || 'Reference') + '</span>';
const linkify = txt => esc(txt).replace(/https?:\/\/[^\s,;)]*[^\s,;).]/g, u => '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>');
const ext = (url, label, cls) => '<a class="' + (cls || 'small') + '" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label) + ' ↗</a>';
function units(t) { let n = 0; t.sections.forEach(s => s.items.forEach(q => n += q.sub ? q.sub.length : 1)); return n; }
function toolCard(t, why, tagged) {
  const n = t.kind === 'observation' ? 'Opportunities you record' : units(t) + ' items';
  return '<article class="card tcard"><div class="row">' + (tagged ? statusBadge('interactive') : '') + '<span class="badge">' + esc(KIND[t.kind] || t.kind) + '</span></div>' +
    '<h3>' + esc(t.short === t.title ? t.title : t.short) + '</h3>' +
    '<div class="meta">' + esc(t.title !== t.short ? t.title + ' · ' : '') + esc(t.publisher) + ', ' + esc(t.year) + '</div>' +
    (why ? '<p class="why">' + esc(why) + '</p>' : '<div class="meta">' + esc(t.domain) + ' · ' + esc(n) + '</div>') +
    '<div class="foot"><a class="btn small" href="#tool-' + t.id + '">Open tool</a>' + ext(t.source.url, 'Source') + '</div></article>';
}
function catCard(c, why) {
  return '<article class="card tcard"><div class="row">' + statusBadge(c.status) + '<span class="badge">' + esc(c.kind) + '</span></div>' +
    '<h3>' + esc(c.title) + '</h3><div class="meta">' + esc(c.publisher) + ' · ' + esc(c.year) + '</div>' +
    (why ? '<p class="why">' + esc(why) + '</p>' : '') +
    '<div class="foot">' + ext(c.url, 'Official source', 'btn small ghost') + '</div></article>';
}
function creditHtml(t) {
  const l = t.licence;
  return '<div class="credit"><h4>Source and credit</h4><p class="cite">' + esc(t.cite) + '</p>' + (l.notice ? '<p class="small muted">' + esc(l.notice) + '</p>' : '') +
    '<div class="row">' + ext(t.source.url, 'Official source', 'btn small ghost') + (t.links || []).map(x => ext(x.url, x.label, 'btn small ghost')).join('') + (l.url ? ext(l.url, l.name) : '') + '</div></div>';
}

/* ---------- guided finder ---------- */
const ctxOf = f => FINDER.roleSettings[f.role] ? f.setting : FINDER.implied[f.role];
function needsFor(role, ctx) {
  if (!role || !ctx) return [];
  const ord = FINDER.order[role] || [];
  const rank = (n, i) => { const k = ord.indexOf(n.id); return k < 0 ? 100 + i : k; };
  return FINDER.needs.map((n, i) => ({n, r: rank(n, i)})).filter(x => x.n.who.includes(role) || x.n.who.includes(role + ':' + ctx)).sort((a, b) => a.r - b.r).map(x => x.n);
}
function recsFor(need, role, ctx) {
  const seen = new Set();
  return need.recs.filter(r => (!r.only || r.only.includes(ctx)) && (!r.roles || r.roles.includes(role)) && !seen.has(r.r) && seen.add(r.r))
    .map(r => { const i = r.r.indexOf(':'), k = r.r.slice(0, i), id = r.r.slice(i + 1); const item = k === 'tool' ? toolById(id) : catById(id); return item ? Object.assign({}, r, {k, item}) : null; })
    .filter(Boolean);
}
function finderResults() {
  const f = FIND, ctx = ctxOf(f), need = FINDER.needs.find(n => n.id === f.need);
  if (!need || !needsFor(f.role, ctx).includes(need)) return '';
  const recs = recsFor(need, f.role, ctx);
  const live = r => r.k === 'tool' && visible(r.item);
  const card = r => live(r) ? toolCard(r.item, r.why, true) : catCard(r.k === 'tool' ? toolAsRef(r.item) : r.item, r.why);
  const tier = (key, title, sub) => { const L = recs.filter(r => r.tier === key); return L.length ? '<div class="tier"><h3>' + title + '</h3>' + (sub ? '<p class="muted small">' + sub + '</p>' : '') + '<div class="grid g3">' + L.map(card).join('') + '</div></div>' : ''; };
  return '<div class="fres" id="fres" tabindex="-1"><div class="fsum"><span class="small muted">Suggestions for</span><strong>' + esc(AUDL[f.role]) + (FINDER.settings[ctx] ? ' · ' + esc(FINDER.settings[ctx]) : '') + '</strong><span>' + esc(need.label) + '</span></div>' +
    (recs.some(live) ? '' : '<p class="notice">No interactive checklist covers this need yet. Start with these official sources.</p>') +
    tier('start', 'Start here') + tier('also', 'Also useful') +
    tier('read', 'Read alongside', 'Official guidance and tools, opened at the source.') +
    '<div class="row" style="margin-top:18px"><button class="btn small ghost" type="button" data-freset="1">Start again</button><a href="#library">Browse the complete library →</a></div></div>';
}
function finderHtml() {
  const f = FIND, ctx = ctxOf(f), sets = FINDER.roleSettings[f.role];
  let n = 1;
  const step = (id, title, body) => '<div class="fstep" id="' + id + '"><h3><span class="num">' + (n++) + '</span>' + title + '</h3>' + body + '</div>';
  let h = '<section class="block finder" id="finder"><h2>Find the right <em>tool</em></h2>' +
    '<p class="muted">Tell the finder your role and what you need to do. It suggests where to start, what else helps and what to read alongside.</p>' +
    step('fstep-role', 'Your role', FINDER.groups.map(([g, roles]) => '<div class="rgroup"><h4>' + esc(g) + '</h4><div class="chips">' +
      roles.map(r => '<button class="chip" type="button" data-frole="' + r + '" aria-pressed="' + (f.role === r) + '">' + esc(AUDL[r]) + '</button>').join('') + '</div></div>').join(''));
  if (sets) h += step('fstep-setting', 'Where you work', '<div class="chips">' + sets.map(s => '<button class="chip" type="button" data-fset="' + s + '" aria-pressed="' + (f.setting === s) + '">' + esc(FINDER.settings[s]) + '</button>').join('') + '</div>');
  if (f.role && ctx) h += step('fstep-need', 'What do you need to do?', '<div class="needs">' + needsFor(f.role, ctx).map(x => '<button class="need" type="button" data-fneed="' + x.id + '" aria-pressed="' + (f.need === x.id) + '">' + esc(x.label) + '</button>').join('') + '</div>');
  return h + '<div id="fresults">' + finderResults() + '</div></section>';
}
function bindFinder() {
  const el = $('#finder'); if (!el) return;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-frole],[data-fset],[data-fneed],[data-freset]'); if (!b) return;
    const d = b.dataset; let target = null;
    if (d.frole) { FIND = {role: d.frole, setting: '', need: ''}; target = FINDER.roleSettings[d.frole] ? 'fstep-setting' : 'fstep-need'; }
    else if (d.fset) { FIND.setting = d.fset; if (!needsFor(FIND.role, d.fset).some(x => x.id === FIND.need)) FIND.need = ''; target = 'fstep-need'; }
    else if (d.fneed) { FIND.need = d.fneed; target = 'fres'; }
    else { FIND = {role: '', setting: '', need: ''}; target = 'finder'; }
    store.set('amrc.finder', FIND);
    el.outerHTML = finderHtml(); bindFinder();
    const t = target && document.getElementById(target); if (t) t.scrollIntoView({behavior: 'smooth', block: 'start'});
  });
}

function viewHome() {
  const live = TOOLS.filter(visible);
  $('#app').innerHTML =
    '<section class="hero"><div class="waaw"><strong>Launched during WAAW 2026</strong><span>World AMR Awareness Week, 18–24 November 2026 · "One Health, one action: Prevent AMR now"</span></div>' +
    '<h1>AMR Tools <em>Compendium</em></h1>' +
    '<p class="lead">Official and authoritative checklists for preventing and containing antimicrobial resistance, in one place. Fill them in, see them scored exactly as their publishers designed them, and download the results. Everything stays in your browser.</p>' +
    '<div class="row"><button class="btn" type="button" data-jump="finder">Find the right tool</button><a class="btn ghost" href="#library">Browse the full library</a></div></section>' +
    finderHtml() +
    '<section class="block" id="tools"><h2>All interactive <em>tools</em></h2><p class="muted">' + live.length + ' checklists you can fill in, score as published and download. <a href="#library">The library</a> adds ' + (CAT.length + TOOLS.length - live.length) + ' further tools and references, each linked to its official source.</p>' +
    '<div class="grid g3" style="margin-top:14px">' + live.map(t => toolCard(t)).join('') + '</div></section>' +
    '<section class="block"><h2>Why it matters</h2><div class="facts" style="margin-top:14px">' + FACTS.map(f => '<div class="fact"><div class="big">' + esc(f.big) + '</div><p>' + esc(f.p) + '</p><div class="src">Source: <a href="' + f.url + '" target="_blank" rel="noopener">' + esc(f.src) + '</a></div></div>').join('') + '</div></section>' +
    '<section class="block"><div class="card"><h3>Your data stays with you</h3><p class="muted" style="margin:6px 0 0">Answers are saved only in this browser on this device. Nothing is uploaded. Download Excel, Word or PDF copies, or a backup file, from each tool and from My records.' + (store.ok ? '' : ' <strong>Your browser is blocking storage, so answers will be lost when you close this page.</strong>') + '</p></div></section>';
  bindFinder();
  $('[data-jump="finder"]').addEventListener('click', () => $('#finder').scrollIntoView({behavior: 'smooth', block: 'start'}));
}

function viewLibrary() {
  const sel = LIBF.aud, st = LIBF.st, q = LIBF.q;
  const items = [
    ...TOOLS.map(t => visible(t) ? {tool: t, title: t.title, publisher: t.publisher, year: t.year, kind: KIND[t.kind], audiences: t.audiences, status: 'interactive', url: t.source.url, note: t.domain, licence: t.licence.name} : toolAsRef(t)),
    ...CAT.map(c => Object.assign({}, c))];
  const STAT = [['', 'All'], ['interactive', 'Interactive'], ['reference', 'Reference']].concat(CAT.some(c => c.status === 'planned') ? [['planned', 'Coming next']] : []);
  const filt = items.filter(i => (!sel || i.audiences.includes(sel)) && (!st || i.status === st) && (!q || (i.title + ' ' + i.publisher + ' ' + (i.note || '')).toLowerCase().includes(q.toLowerCase())));
  $('#app').innerHTML = '<div class="crumbs"><a href="#home">Home</a> / Library</div><h2>The <em>library</em></h2>' +
    '<p class="lead">Every tool and reference in the compendium, credited to its publisher and linked to the official source. Interactive tools open here; references open at the official source. Not sure where to begin? <a href="#home" data-jump-finder="1">Use the finder</a>.</p>' +
    '<div class="filters"><input class="search" id="libq" type="search" placeholder="Search title, publisher or topic" value="' + esc(q) + '" aria-label="Search the library">' +
    '<select class="search" id="libaud" aria-label="Filter by role"><option value="">All roles</option>' + AUD.map(([k, l]) => '<option value="' + k + '"' + (sel === k ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></div>' +
    '<div class="chips" id="libst">' + STAT.map(([k, l]) => '<button class="chip" data-st="' + k + '" aria-pressed="' + (st === k) + '">' + esc(l) + '</button>').join('') + '</div>' +
    '<p class="muted small" style="margin-top:14px">' + filt.length + ' of ' + items.length + ' shown</p>' +
    '<div class="grid g2">' + (filt.length ? filt.map(i => '<article class="card libitem"><div class="row">' + statusBadge(i.status) + '<span class="badge">' + esc(i.kind) + '</span></div>' +
      '<div class="t">' + esc(i.title) + '</div><div class="muted small">' + esc(i.publisher) + ' · ' + esc(i.year) + (i.licence ? ' · ' + esc(i.licence) : '') + '</div>' +
      (i.note ? '<div class="small">' + esc(i.note) + '</div>' : '') +
      '<div class="small muted">For: ' + i.audiences.map(a => esc(AUDL[a])).join(', ') + '</div>' +
      '<div class="row" style="margin-top:6px">' + (i.tool ? '<a class="btn small" href="#tool-' + i.tool.id + '">Open tool</a>' : '') + (i.url ? ext(i.url, 'Official source', 'btn small ghost') : '') + '</div></article>').join('') : '<p class="empty">Nothing matches these filters.</p>') + '</div>';
  const upd = () => { const b = $('#libst [aria-pressed="true"]'); LIBF = {aud: $('#libaud').value, st: b ? b.dataset.st : '', q: $('#libq').value.trim()}; viewLibrary(); };
  $('#libaud').addEventListener('change', upd);
  $('#libst').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b) return; $$('#libst .chip').forEach(c => c.setAttribute('aria-pressed', String(c === b))); upd(); });
  let tmr; $('#libq').addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { upd(); const el = $('#libq'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 350); });
}

/* ---------- tool view ---------- */
function introHtml(t) {
  const parts = (t.intro || []).map(x => typeof x === 'string' ? '<li>' + esc(x) + '</li>' : '<li class="appnote">' + esc(x.app) + '</li>');
  const ordered = t.kind === 'observation';
  return '<details class="box"' + (CUR && Object.keys(CUR.S.a).length ? '' : ' open') + '><summary>Before you start</summary><div class="inner">' +
    '<p><strong>Who completes it:</strong> ' + esc(t.respondent) + '</p>' +
    (parts.length ? (ordered ? '<h4 style="margin-top:10px">General recommendations (refer to the Hand Hygiene Technical Reference Manual)</h4><ol class="verb">' + parts.join('') + '</ol>' : '<ul class="verb">' + parts.join('') + '</ul>') : '') +
    '<p class="appnote">Text in this tool is reproduced from the source. Notes marked “App note” are added by this app.</p></div></details>';
}
function fieldsHtml(t, S) {
  return '<details class="box" open><summary>Details</summary><div class="inner"><div class="fields">' + fieldsFor(t).map(f => {
    const v = S.fields[f.id] || '';
    if (f.type === 'select') return '<div class="field"><label for="f-' + f.id + '">' + esc(f.label) + '</label><select id="f-' + f.id + '" data-t="field" data-k="' + f.id + '"><option value=""></option>' + f.opts.map(o => '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></div>';
    return '<div class="field"><label for="f-' + f.id + '">' + esc(f.label) + '</label><input id="f-' + f.id + '" type="' + (f.type || 'text') + '" data-t="field" data-k="' + f.id + '" value="' + esc(v) + '" autocomplete="off"></div>';
  }).join('') + '</div></div></details>';
}
function optsHtml(name, opts, cur, scored, type, disabled) {
  return '<div class="opts">' + opts.map((o, i) => {
    const on = type === 'multi' ? (cur || []).includes(i) : cur === i;
    return '<label class="opt' + (disabled ? ' dis' : '') + '"><input type="' + (type === 'multi' ? 'checkbox' : 'radio') + '" name="' + name + '" data-t="' + (type === 'multi' ? 'multi' : 'opt') + '" data-k="' + name + '" value="' + i + '"' + (on ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span class="ot">' + (o.lv ? '<span class="lv lv-' + o.lv + '">' + LVL[o.lv] + '</span> ' : '') + (o.lab ? '<span class="lv lv-n">' + o.lab + '</span> ' : '') + esc(o.t) + '</span>' + (scored ? '<span class="op">' + (o.na ? '–' : fmt(o.p)) + '</span>' : '') + '</label>';
  }).join('') + '</div>';
}
function segHtml(name, choices, cur) {
  return '<div class="seg" role="radiogroup">' + choices.map(([v, l]) => '<label class="opt"><input type="radio" name="' + name + '" data-t="val" data-k="' + name + '" value="' + v + '"' + (cur === v ? ' checked' : '') + '><span class="ot">' + esc(l) + '</span></label>').join('') + '</div>';
}
function qHtml(t, S, si, qi) {
  const q = t.sections[si].items[qi], k = si + '.' + qi, scored = SCORED(t.scoring.type);
  let h = '<div class="q' + (q.highlight ? ' hl' : '') + '" id="q-' + si + '-' + qi + '">';
  if (q.heading) h += '<div class="hd">' + esc(q.heading) + '</div>';
  if (q.mode === 'tick') {
    return h + '<label class="tickrow"><input type="checkbox" data-t="tick" data-k="' + k + '"' + (S.a[k] ? ' checked' : '') + '><span><span class="mono" style="color:var(--teal);margin-right:8px">' + esc(q.n) + '</span>' + esc(q.text) + '</span></label></div>';
  }
  if (q.me) h += '<div class="me">' + esc(q.me) + '</div>';
  h += '<div class="qt"><span class="qn">' + esc(q.n) + '</span><span>' + (q.title ? '<strong>' + esc(q.title) + '</strong> ' + (q.tag ? '<span class="badge ' + tagClass(q.tag) + '">' + esc(q.tag) + '</span>' : '') : esc(q.text) + (q.tag ? ' <span class="badge ' + tagClass(q.tag) + '">' + esc(q.tag) + '</span>' : '')) + '</span></div>';
  if (q.meta) h += '<div class="qmeta">' + esc(q.meta) + '</div>';
  if (q.method || q.mov) h += '<div class="mov">' + (q.method ? '<span class="mono">' + esc(q.method) + '</span>' : '') + (q.mov ? '<span>' + esc(q.mov) + '</span>' : '') + '</div>';
  if (q.title) h += '<div class="desc">' + esc(q.text) + '</div>';
  if (q.lead) h += '<div class="lab">' + esc(q.lead) + '</div>';
  if (q.bullets) h += '<ul class="bul">' + q.bullets.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>';
  if (q.label) h += '<div class="lab">' + esc(q.label) + '</div>';
  if (q.sub) {
    q.sub.forEach((u, ui) => {
      h += '<div class="subq"><div class="st">' + (u.n ? '<span class="qn">' + esc(u.n) + '</span>' : '') + '<span>' + esc(u.text) + '</span></div>' + optsHtml(k + '.' + ui, u.opts, S.a[k + '.' + ui], scored, 'one') + (u.note ? '<div class="note" style="margin-left:0">' + esc(u.note) + '</div>' : '') + '</div>';
    });
  } else if (q.mode === 'one' || q.mode === 'multi') {
    let dis = false;
    if (q.extraBelow) { const r = score(t, S).sections[si]; dis = !r.extraEnabled; if (dis) h += '<div class="appnote" style="margin-left:3.2em">Not applicable: questions 1.1 to 1.6 already total 100.</div>'; }
    h += optsHtml(k, q.opts, S.a[k], scored && q.opts.some(o => o.p != null), q.mode, dis);
  } else if (q.mode === 'yn') h += segHtml(k, [['yes', 'Yes'], ['no', 'No']], S.a[k]);
  else if (q.mode === 'ynm') {
    h += segHtml(k, [['yes', 'Yes'], ['no', 'No']], S.a[k]);
    if (S.a[k] === 'yes') { const f = S.f[k] || []; h += '<div class="fu"><div class="lab" style="margin-left:0">' + esc(q.fuPrompt) + '</div><div class="opts">' + q.fu.map((x, i) => '<label class="opt"><input type="checkbox" data-t="fum" data-k="' + k + '" value="' + i + '"' + (f.includes(i) ? ' checked' : '') + '><span class="ot">' + esc(x) + '</span></label>').join('') + '</div></div>'; }
  }
  else if (q.mode === 'nums') {
    const v = S.a[k] || {};
    h += '<div class="nums">' + q.fields.map((f, i) => '<label class="numf"><span>' + esc(f) + '</span><input type="text" data-t="num" data-k="' + k + '" data-i="' + i + '" value="' + esc(v[i] || '') + '" autocomplete="off"></label>').join('') +
      (q.unknown ? '<label class="tickrow" style="margin:6px 0 0"><input type="checkbox" data-t="numu" data-k="' + k + '"' + (v.u ? ' checked' : '') + '><span>' + esc(q.unknown) + '</span></label>' : '') + '</div>';
  }
  else if (q.mode === 'team') h += teamHtml(q, k, S.a[k] || {});
  else if (q.mode === 'acts') h += actsHtml(q, k, S.a[k] || {});
  else if (q.mode === 'ynna') h += segHtml(k, [['yes', 'Yes'], ['no', 'No'], ['na', q.naLabel || 'Not applicable']], S.a[k]);
  if (q.val) h += '<div class="valrow"><label>' + esc(q.val) + ' <input class="cm val" data-t="cm" data-k="' + k + '" value="' + esc(S.c[k] || '') + '" autocomplete="off"></label></div>';
  else if (q.mode === 'ce') {
    h += segHtml(k, [['yes', 'Yes'], ['no', 'No']], S.a[k]);
    const v = S.a[k]; if (v) h += '<div class="fu">' + optsHtml('f' + k, t.followups[v].map(x => ({t: x})), S.f[k], false, 'one').replace(/data-t="opt"/g, 'data-t="fu"') + '</div>';
  } else if (q.mode === 'prompt') {
    h += '<div style="margin:8px 0 0 3.2em"><textarea class="cm" rows="2" data-t="prompt" data-k="' + k + '" placeholder="' + (q.free ? 'Your answer' : 'Your answer and reasoning') + '">' + esc(S.a[k] || '') + '</textarea></div>';
  }
  if (q.note) h += '<div class="note">' + esc(q.note) + '</div>';
  if (q.notes) h += q.notes.map(n => '<div class="note">' + linkify(n) + '</div>').join('');
  if (q.rubric) h += '<details class="rub"><summary>Scoring rubric</summary><div>' + q.rubric.map(esc).join('<br>') + '</div></details>';
  if (t.comments && ['yn', 'ynna', 'one', 'multi', 'ynm', 'team', 'acts', 'nums'].includes(q.mode) && !q.sub) h += '<div style="margin-left:3.2em"><textarea class="cm" rows="1" data-t="cm" data-k="' + k + '" placeholder="' + (t.commentLabel || (t.scoring.type === 'kayakalp' || t.scoring.type === 'nqas' ? 'Remarks' : 'Comments')) + '">' + esc(S.c[k] || '') + '</textarea></div>';
  return h + '</div>';
}
function ruleHtml(rule) {
  const other = rule.stop === 'yes' ? 'no' : 'yes';
  return '<div class="rule"><span><b>If ' + rule.stop.toUpperCase() + '</b> ' + esc(rule.out) + '</span><span><b>If ' + other.toUpperCase() + '</b> ' + esc(rule.pass) + '</span></div>';
}
function teamHtml(q, k, v) {
  const sel = v.sel || [], sub = (f, i, inner) => '<div class="tf"><span class="tl">' + f + '</span>' + inner + '</div>';
  const seg2 = (f, i, cur) => '<span class="seg" style="margin:0">' + [['yes', 'Yes'], ['no', 'No']].map(([x, l]) => '<label class="opt"><input type="radio" name="tm' + k + f + i + '" data-t="team" data-f="' + f + '" data-k="' + k + '" data-i="' + i + '" value="' + x + '"' + (cur === x ? ' checked' : '') + '><span class="ot">' + l + '</span></label>').join('') + '</span>';
  const sel2 = (f, i, opts, cur) => '<select data-t="team" data-f="' + f + '" data-k="' + k + '" data-i="' + i + '"><option value=""></option>' + opts.map((o, j) => '<option value="' + j + '"' + (String(cur) === String(j) ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
  return '<details class="box" style="margin:8px 0 0 3.2em"><summary>Questions 6A–6E</summary><div class="inner small">' + ['a', 'b', 'c', 'd', 'e'].map(c => '<div>' + esc(q.cols[c]) + '</div>').join('') + '</div></details>' +
    '<div class="team">' + q.roles.map((r, i) => { const on = sel.includes(i);
      return '<div class="trow' + (on ? ' on' : '') + '"><label class="tickrow"><input type="checkbox" data-t="team" data-f="sel" data-k="' + k + '" data-i="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(r.t) + '</span></label>' +
        (on && !/^Not applicable/.test(r.t) ? '<div class="tfs">' + (r.spec ? sub(esc(r.spec), i, '<input type="text" data-t="team" data-f="s" data-k="' + k + '" data-i="' + i + '" value="' + esc(((v.s || {})[i]) || '') + '">') : '') +
          sub('6B. Number', i, '<input type="text" inputmode="numeric" data-t="team" data-f="b" data-k="' + k + '" data-i="' + i + '" value="' + esc(((v.b || {})[i]) || '') + '">') +
          sub('6C. Team leader', i, seg2('c', i, (v.c || {})[i])) + sub('6D. Percent time', i, sel2('d', i, q.dOpts, (v.d || {})[i])) + sub('6E. Compensated', i, sel2('e', i, q.eOpts, (v.e || {})[i])) + '</div>' : '') + '</div>'; }).join('') + '</div>';
}
function actsHtml(q, k, v) {
  const seg = (f, i, cur, dis) => '<span class="seg" style="margin:0">' + [['yes', 'Yes'], ['no', 'No']].map(([x, l]) => '<label class="opt' + (dis ? ' dis' : '') + '"><input type="radio" name="ac' + k + f + i + '" data-t="act" data-f="' + f + '" data-k="' + k + '" data-i="' + i + '" value="' + x + '"' + (cur === x ? ' checked' : '') + (dis ? ' disabled' : '') + '><span class="ot">' + l + '</span></label>').join('') + '</span>';
  return '<div class="acts">' + q.acts.map((a, i) => '<div class="arow"><div class="at">' + esc(a) + '</div><div class="aq"><span class="ag"><span class="tl">35A</span>' + seg('a', i, v['a' + i]) + '</span><span class="ag"><span class="tl">35B</span>' + seg('b', i, v['b' + i], v['a' + i] !== 'yes') + '</span></div></div>').join('') +
    '<p class="small muted" style="margin:6px 0 0">35A. ' + esc(q.colA.replace(/^35A\. /, '')) + ' · 35B. ' + esc(q.colB.replace(/^35B\. /, '')) + '</p></div>';
}
function sectStat(t, r, s) {
  const ty = t.scoring.type;
  if (ty === 'sum_bands') return fmt(r.sub) + ' / ' + fmt(r.max) + '<br><span class="muted">' + r.answered + '/' + r.units + ' answered</span>';
  if (ty === 'kayakalp' || ty === 'nqas') return fmt(r.sub) + ' / ' + fmt(r.max) + (ty === 'nqas' && r.max ? ' · ' + fmt(r.sub / r.max * 100) + '%' : '') + '<br><span class="muted">' + r.answered + '/' + r.units + ' answered</span>';
  if (ty === 'gaset') return fmt(r.sub) + ' / ' + r.max + ' · ' + fmt(r.pct) + '%<br><span class="muted">' + r.answered + '/' + r.units + ' answered</span>';
  if (ty === 'washfit') return fmt(r.sub) + ' / ' + r.max + (r.max ? ' · ' + fmt(r.pct) + '%' : '') + '<br><span class="muted">' + r.answered + '/' + r.units + ' answered</span>';
  if (ty === 'flow') return r.answered + ' / ' + r.units + '<br><span class="fl fl-' + r.flow + '">' + ({passed: 'Passed', stop: 'Stops here', pending: 'Answer to continue', notreached: 'Not reached'})[r.flow] + '</span>';
  if (ty === 'yes_count') return s.unscored ? 'Not scored' : r.yes + ' / ' + r.units + ' yes';
  if (ty === 'core') return r.yes + ' / ' + r.units + ' yes';
  return r.answered + ' / ' + r.units;
}
function viewTool(id) {
  const t = toolById(id);
  if (!t) { $('#app').innerHTML = '<div class="crumbs"><a href="#home">Home</a></div><p class="empty">This tool is not available.</p>'; return; }
  if (!visible(t)) { $('#app').innerHTML = '<div class="crumbs"><a href="#home">Home</a> / <a href="#library">Library</a> / ' + esc(t.short) + '</div><div class="toolhead"><h2>' + esc(t.title) + '</h2><div class="meta">' + esc(t.publisher) + ' · ' + esc(t.year) + '</div></div><p>Open this tool at its official source.</p>' + creditHtml(t); return; }
  CUR = {tool: t, S: loadDraft(t)};
  const S = CUR.S; const sc = score(t, S);
  let h = '<div class="crumbs"><a href="#home">Home</a> / <a href="#library">Library</a> / ' + esc(t.short) + '</div>' +
    '<div class="toolhead"><h2>' + esc(t.title) + '</h2><div class="meta">' + esc(t.publisher) + ' · ' + esc(t.year) + (t.ref ? ' · ' + esc(t.ref) : '') + '</div>' +
    '<div class="row" style="margin-top:10px"><span class="badge">' + esc(KIND[t.kind]) + '</span>' + ext(t.source.url, t.source.label) + '</div></div>' +
    creditHtml(t) + introHtml(t) + fieldsHtml(t, S);
  if (t.pick) h += pickHtml(t, S);
  if (t.kind === 'observation') h += obsHtml(t, S);
  else t.sections.forEach((s, si) => {
    if (!picked(t, S, si)) return;
    const r = sc.sections[si];
    h += '<section class="sect' + (s.allNo ? ' compact' : '') + '" id="sec-' + si + '"><header data-toggle="' + si + '"><div><h3>' + esc(s.title) + '</h3>' + (s.sub ? '<div class="sub">' + esc(s.sub) + '</div>' : '') + '</div><div class="stat" id="st-' + si + '">' + sectStat(t, r, s) + '</div></header><div class="body">' +
      (s.note ? '<div class="snote">' + esc(s.note) + '</div>' : '') + (s.notes || []).map(n => '<div class="snote">' + linkify(n) + '</div>').join('') + (s.lead ? '<p class="slead">' + esc(s.lead) + '</p>' : '') + (s.allNo ? '<div class="row" style="margin:4px 0 8px"><button type="button" class="btn small ghost" data-allno="' + si + '">Mark all listed as No</button></div>' : '') + s.items.map((_, qi) => qHtml(t, S, si, qi)).join('') + (s.rule ? ruleHtml(s.rule) : '') + '</div></section>';
  });
  if (t.leadership) h += '<div id="leadwrap"></div>';
  if (t.footnote) h += '<p class="small muted">' + esc(t.footnote) + '</p>';
  h += '<section class="block" id="results"></section>' +
    '<div class="actions noprint"><button class="btn" data-act="save">Save to My records</button><button class="btn ghost" data-act="xlsx">Excel (.xlsx)</button><button class="btn ghost" data-act="docx">Word (.docx)</button><button class="btn ghost" data-act="pdf">PDF</button>' + (IN_CLAUDE ? '' : '<button class="btn ghost" data-act="print">Print</button>') + '<button class="btn warn" data-act="clear">Clear form</button></div>';
  $('#app').innerHTML = h;
  refresh();
}
function pickHtml(t, S) {
  const sel = S.pick || [];
  return '<section class="block pick" id="pick"><h3>' + esc(t.pickTitle || 'Departments to assess') + '</h3><p class="small muted">' + esc(t.pickNote || 'Choose one or more departmental checklists. Only the departments you choose are shown and scored.') + '</p><div class="chips">' +
    t.sections.map((s, si) => '<button type="button" class="chip" data-pick="' + si + '" aria-pressed="' + sel.includes(si) + '">' + esc(s.short || s.title) + ' <span class="small" style="opacity:.7">' + s.items.length + '</span></button>').join('') +
    '</div><div class="row" style="margin-top:10px"><button type="button" class="btn small ghost" data-pickall="1">Choose all</button><button type="button" class="btn small ghost" data-pickall="0">Clear choice</button></div></section>';
}
function leadHtml(t, S, sc) {
  if (!t.leadership) return '';
  const show = sc.band === t.scoring.bands.length - 1;
  if (!show) return '<div class="notice app small" style="margin:14px 0">The Leadership section opens when the total reaches the Advanced level (376 or more). This follows step 3 of the framework.</div>';
  let h = '<section class="sect"><header><div><h3>Leadership Criteria</h3><div class="sub">If your facility has reached the Advanced level, then complete the Leadership section.</div></div><div class="stat">' + sc.leadTotal + ' yes</div></header><div class="body">';
  t.leadership.forEach(([cat, items], ci) => {
    h += '<div class="q"><div class="hd">' + esc(cat) + '</div>' + items.map((x, li) => {
      const k = ci + '.' + li; return '<div class="subq" style="margin-left:0"><div class="st"><span>' + esc(x) + '</span></div><div class="seg" style="margin-left:0">' + [['yes', 'Yes'], ['no', 'No']].map(([v, l]) => '<label class="opt"><input type="radio" name="L' + k + '" data-t="lead" data-k="' + k + '" value="' + v + '"' + (S.lead[k] === v ? ' checked' : '') + '><span class="ot">' + l + '</span></label>').join('') + '</div></div>';
    }).join('') + '</div>';
  });
  h += '<div class="snote">' + esc(t.scoring.leadershipRule) + '</div><p class="mono">' + (sc.leadReached ? 'Hand Hygiene Leadership level reached.' : 'Leadership level not yet reached (' + sc.leadTotal + ' yes; at least one per category and 12 or more needed).') + '</p></div></section>';
  return h;
}
function resultsHtml(t, S, sc) {
  const sl = summaryLine(t, sc); let h = '<h2>Results</h2>';
  const ty = t.scoring.type;
  if (ty === 'sum_bands') {
    h += '<div class="resbox" style="margin-top:12px"><div class="big">' + fmt(sc.total) + ' <span style="font-size:1.1rem;color:var(--ink-3)">/ ' + sc.max + '</span></div><div style="font:500 1.3rem var(--display);margin-top:4px">' + esc(t.scoring.unit) + ': ' + esc(sc.bandLabel) + '</div>' +
      '<p class="muted small" style="margin:8px 0 0">' + sc.answered + ' of ' + sc.units + ' items answered. Unanswered items score 0, as in the paper form.</p></div>' +
      '<table class="res" style="margin-top:14px"><thead><tr><th>Section</th><th style="text-align:right">Score</th></tr></thead><tbody>' +
      t.sections.map((s, si) => '<tr><td>' + esc(s.title) + '</td><td class="num">' + fmt(sc.sections[si].sub) + ' / ' + fmt(sc.sections[si].max) + '</td></tr>').join('') +
      '<tr><td><strong>Total</strong></td><td class="num"><strong>' + fmt(sc.total) + ' / ' + sc.max + '</strong></td></tr></tbody></table>' +
      '<table class="res" style="margin-top:14px"><thead><tr><th>Total score (range)</th><th>' + esc(t.scoring.unit) + '</th></tr></thead><tbody>' +
      t.scoring.bands.map((b, i) => '<tr class="' + (i === sc.band ? 'cur' : '') + '"><td class="mono">' + esc(t.scoring.bandRanges[i]) + '</td><td>' + esc(b.label) + '</td></tr>').join('') + '</tbody></table>';
  } else if (ty === 'yes_count') {
    h += '<div class="resbox" style="margin-top:12px"><div class="big">' + sc.yes + ' <span style="font-size:1.1rem;color:var(--ink-3)">/ ' + sc.max + '</span></div><p style="margin:8px 0 0">' + esc(sc.met ? t.scoring.met : t.scoring.notMet) + '</p></div>' +
      '<table class="res" style="margin-top:14px"><thead><tr><th>Core component</th><th style="text-align:right">Total ‘yes’ responses</th></tr></thead><tbody>' +
      t.sections.map((s, si) => '<tr><td>' + esc(s.title) + '</td><td class="num">' + (s.unscored ? 'not scored' : sc.sections[si].yes + ' / ' + sc.sections[si].units) + '</td></tr>').join('') +
      '<tr><td><strong>Final total score</strong></td><td class="num"><strong>' + sc.yes + ' / ' + sc.max + '</strong></td></tr></tbody></table>';
  } else if (ty === 'core') {
    const li = arr => arr.length ? '<ul class="verb">' + arr.map(q => '<li><span class="mono">' + esc(q.n) + '</span> ' + esc(q.title) + ' <span class="badge ' + (q.tag === 'Advanced' ? 'adv' : 'basic') + '">' + q.tag + '</span></li>').join('') + '</ul>' : '<p class="muted small">None.</p>';
    h += '<div class="resbox" style="margin-top:12px"><div class="big">' + sc.yes + ' <span style="font-size:1.1rem;color:var(--ink-3)">/ ' + sc.n + ' core elements in place</span></div><p class="mono" style="margin:8px 0 0">Basic ' + sc.basic.yes + '/' + sc.basic.n + ' · Advanced ' + sc.adv.yes + '/' + sc.adv.n + ' · Not in place ' + sc.no + ' · Unanswered ' + (sc.n - sc.yes - sc.no) + '</p></div>' +
      '<p class="appnote" style="margin-top:12px">The toolkit has no numerical score. It asks you to use the checklist to identify, prioritize and develop a stepwise implementation plan. The lists below follow that guide.</p>' +
      '<div class="grid g2" style="margin-top:10px"><div class="card"><h4>Not in place: priority for the short term</h4>' + li(sc.plan.short) + '</div><div class="card"><h4>Not in place: priority for the medium or long term</h4>' + li(sc.plan.long) + '</div><div class="card"><h4>In place but only partially implemented</h4>' + li(sc.plan.partial) + '</div><div class="card"><h4>Not in place: priority not yet set</h4>' + li(sc.plan.undecided) + '</div></div>';
  } else if (ty === 'kayakalp') {
    const row = (a, b, c) => '<tr><td>' + a + '</td><td class="num">' + b + '</td>' + (c != null ? '<td class="num">' + c + '</td>' : '') + '</tr>';
    h += '<div class="resbox" style="margin-top:12px"><div class="big">' + fmt(sc.kk) + '%</div><div style="font:500 1.2rem var(--display);margin-top:4px">Kayakalp score: ' + fmt(sc.total) + ' / ' + sc.max + ' marks</div>' +
      '<p class="muted small" style="margin:8px 0 0">' + sc.answered + ' of ' + sc.units + ' checkpoints answered. Unanswered checkpoints score 0.</p></div>' +
      '<table class="res" style="margin-top:14px"><thead><tr><th>Thematic area</th><th style="text-align:right">Marks</th></tr></thead><tbody>' +
      t.sections.map((s, si) => row(esc(s.title), fmt(sc.sections[si].sub) + ' / ' + s.max)).join('') + row('<strong>Total</strong>', '<strong>' + fmt(sc.total) + ' / ' + sc.max + '</strong>') + '</tbody></table>' +
      '<table class="res" style="margin-top:14px"><thead><tr><th>WASH theme</th><th style="text-align:right">Marks</th><th style="text-align:right">Score</th></tr></thead><tbody>' +
      sc.wash.map(w => row(esc(w.name), w.got + ' / ' + w.max, fmt(w.got / w.max * 100) + '%')).join('') + row('<strong>WASH score</strong>', '<strong>' + sc.washGot + ' / ' + sc.washMax + '</strong>', '<strong>' + fmt(sc.washPct) + '%</strong>') + '</tbody></table>' +
      (sc.eco != null ? '<table class="res" style="margin-top:14px"><thead><tr><th>Eco-friendly facility score</th><th style="text-align:right">Marks</th><th style="text-align:right">Score</th></tr></thead><tbody>' + row('Theme H, criterion A9 and theme C (as in the checklist score card)', fmt(sc.ecoGot) + ' / ' + sc.ecoMax, fmt(sc.eco) + '%') + '</tbody></table>' : '') +
      '<p class="appnote" style="margin-top:12px">Totals and percentages follow the score-card formulas in the official checklist.</p>';
  } else if (ty === 'nqas') {
    if (sc.pct == null) h += '<p class="notice" style="margin-top:12px">Choose at least one department above to see scores.</p>';
    else {
      const row = (a, b, c) => '<tr><td>' + a + '</td><td class="num">' + b + '</td><td class="num">' + c + '</td></tr>';
      h += '<div class="resbox" style="margin-top:12px"><div class="big">' + fmt(sc.pct) + '%</div><div style="font:500 1.2rem var(--display);margin-top:4px">Area of Concern F (Infection Control): ' + fmt(sc.total) + ' / ' + sc.max + ' marks</div>' +
        '<p class="muted small" style="margin:8px 0 0">' + sc.depts.length + ' department' + (sc.depts.length === 1 ? '' : 's') + ' · ' + sc.answered + ' of ' + sc.units + ' checkpoints answered. Unanswered checkpoints score 0; not-applicable checkpoints are left out of the maximum.</p></div>' +
        '<table class="res" style="margin-top:14px"><thead><tr><th>Department</th><th style="text-align:right">Marks</th><th style="text-align:right">Score</th></tr></thead><tbody>' +
        sc.depts.map(d => row(esc(d.title), fmt(d.got) + ' / ' + d.max, d.max ? fmt(d.got / d.max * 100) + '%' : '–')).join('') + row('<strong>All departments assessed</strong>', '<strong>' + fmt(sc.total) + ' / ' + sc.max + '</strong>', '<strong>' + fmt(sc.pct) + '%</strong>') + '</tbody></table>' +
        '<table class="res" style="margin-top:14px"><thead><tr><th>Standard</th><th style="text-align:right">Marks</th><th style="text-align:right">Score</th></tr></thead><tbody>' +
        sc.stds.map(b => row(esc(b.title || b.code), fmt(b.got) + ' / ' + b.max, b.max ? fmt(b.got / b.max * 100) + '%' : '–')).join('') + '</tbody></table>' +
        '<p class="appnote" style="margin-top:12px">Scores are marks obtained over maximum marks, as in the checklist formulas; the all-departments figure sums marks across the departments you chose.</p>';
    }
  } else if (ty === 'gaset') {
    h += '<div class="resbox" style="margin-top:12px"><div class="big">' + fmt(sc.pct) + '%</div><div style="font:500 1.2rem var(--display);margin-top:4px">Overall: ' + fmt(sc.total) + ' / ' + sc.max + ' points</div>' +
      '<p class="mono small" style="margin:8px 0 0">' + esc(t.scoring.formula) + '</p><p class="muted small" style="margin:6px 0 0">' + sc.answered + ' of ' + sc.units + ' items answered. Unanswered items earn 0 points.</p></div>' +
      '<div class="tablewrap"><table class="res" style="margin-top:14px"><thead><tr><th>Domain</th><th style="text-align:right">Earned Points/Total Points Possible</th><th style="text-align:right">Percentage (%)</th></tr></thead><tbody>' +
      t.sections.map((s, si) => '<tr><td>' + esc(s.title) + '</td><td class="num">' + fmt(sc.sections[si].sub) + ' / ' + s.max + '</td><td class="num">' + fmt(sc.sections[si].pct) + '%</td></tr>').join('') +
      '<tr><td><strong>OVERALL</strong></td><td class="num"><strong>' + fmt(sc.total) + ' / ' + sc.max + '</strong></td><td class="num"><strong>' + fmt(sc.pct) + '%</strong></td></tr></tbody></table></div>' +
      '<p class="small" style="margin-top:12px">' + esc(t.scoring.note) + '</p>';
  } else if (ty === 'levels') {
    const secs = t.sections.map((s, si) => [s, si]).filter(([s, si]) => picked(t, S, si));
    h += '<div class="resbox" style="margin-top:12px"><div class="big">' + sc.answered + ' <span style="font-size:1.1rem;color:var(--ink-3)">/ ' + sc.units + ' answered</span></div><p class="appnote" style="margin:8px 0 0">' + esc(t.scoring.note) + '</p></div>' +
      (secs.length ? '<div class="tablewrap"><table class="res" style="margin-top:14px"><thead><tr><th>Section</th><th style="text-align:right">Answered</th><th style="text-align:right">A</th><th style="text-align:right">B</th><th style="text-align:right">C</th><th style="text-align:right">D</th><th style="text-align:right">E</th></tr></thead><tbody>' +
        secs.map(([s, si]) => { const d = sc.dist[si]; return '<tr><td>' + esc(s.short || s.title) + '</td><td class="num">' + sc.sections[si].answered + ' / ' + sc.sections[si].units + '</td>' + 'ABCDE'.split('').map(l => '<td class="num">' + d[l] + '</td>').join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '<p class="notice" style="margin-top:12px">Choose at least one section above.</p>') +
      (sc.levels.length ? '<details class="box" style="margin-top:12px"><summary>Ratings by question</summary><div class="inner"><table class="res"><thead><tr><th>No.</th><th>Question</th><th style="text-align:right">Rating</th></tr></thead><tbody>' +
        sc.levels.map(x => '<tr><td class="mono">' + esc(x.n) + '</td><td>' + esc(x.text) + '</td><td class="num">' + (x.lab || '–') + '</td></tr>').join('') + '</tbody></table></div></details>' : '');
  } else if (ty === 'washfit') {
    if (sc.pct == null) h += '<p class="notice" style="margin-top:12px">Score at least one indicator to see the WASH FIT score.</p>';
    else {
      const b = t.scoring.bands[sc.band];
      h += '<div class="resbox" style="margin-top:12px"><div class="big">' + fmt(sc.pct) + '%</div><div style="font:500 1.2rem var(--display);margin-top:4px">WASH FIT score: ' + fmt(sc.total) + ' / ' + sc.max + ' <span class="lv lv-' + b.lv + '">' + LVL[b.lv] + '</span></div>' +
        '<p class="mono small" style="margin:8px 0 0">' + esc(t.scoring.formula) + '</p><p class="muted small" style="margin:6px 0 0">Assessment completeness: ' + sc.answered + ' of ' + sc.units + ' indicators (' + fmt(sc.answered / sc.units * 100) + '%) · ' + sc.assessed + ' scored · ' + sc.na + ' not applicable</p></div>' +
        '<div class="tablewrap"><table class="res" style="margin-top:14px"><thead><tr><th>Domain</th><th style="text-align:right">Indicators</th><th style="text-align:right">Assessed</th><th style="text-align:right">Score</th><th style="text-align:right">Score %</th></tr></thead><tbody>' +
        t.sections.map((s, si) => { const r = sc.sections[si]; return '<tr><td>' + esc(s.title) + '</td><td class="num">' + r.units + '</td><td class="num">' + r.assessed + '</td><td class="num">' + fmt(r.sub) + ' / ' + r.max + '</td><td class="num">' + (r.pct == null ? '–' : fmt(r.pct) + '%') + '</td></tr>'; }).join('') +
        '<tr><td><strong>Total</strong></td><td class="num">' + sc.units + '</td><td class="num">' + sc.assessed + '</td><td class="num"><strong>' + fmt(sc.total) + ' / ' + sc.max + '</strong></td><td class="num"><strong>' + fmt(sc.pct) + '%</strong></td></tr></tbody></table></div>' +
        '<table class="res" style="margin-top:14px"><thead><tr><th>' + esc(t.scoring.bandsTitle) + '</th></tr></thead><tbody>' + t.scoring.bands.map((x, i) => '<tr class="' + (i === sc.band ? 'cur' : '') + '"><td>' + esc(x.label) + '</td></tr>').join('') + '</tbody></table>';
    }
    h += '<p class="appnote" style="margin-top:12px">' + esc(t.scoring.denomNote) + '</p><p class="small muted">' + esc(t.scoring.weightNote) + '</p>' +
      '<div class="card" style="margin-top:12px"><h4>' + esc(t.scoring.gapsTitle) + '</h4>' + (sc.gaps.length ? '<ul class="verb">' + sc.gaps.map(g => '<li><span class="mono">' + esc(g.n) + '</span> ' + esc(g.text) + ' <span class="lv lv-' + (g.p ? 'y' : 'r') + '">' + g.p + '</span>' + (g.tag ? ' <span class="badge ' + (g.tag === 'Advanced' ? 'adv' : 'basic') + '">' + esc(g.tag) + '</span>' : '') + (g.comment ? ' <span class="muted">(' + esc(g.comment) + ')</span>' : '') + '</li>').join('') + '</ul>' : '<p class="muted small">None so far.</p>') + '</div>';
  } else if (ty === 'flow') {
    const f = sc.flow, cur = t.sections[f.at];
    h += '<div class="resbox flowres fr-' + f.state + '" style="margin-top:12px">';
    if (f.state === 'pending') h += '<div class="small muted">Not finished</div><div class="big" style="font-size:1.6rem">Answer: ' + esc(stepName(cur)) + '</div><p class="muted small" style="margin:6px 0 0">' + f.left + ' question' + (f.left === 1 ? '' : 's') + ' in this step still need an answer.</p>';
    else {
      h += '<div class="small muted">Where the decision aid points</div><div class="big" style="font-size:1.8rem">' + esc(cap(f.out)) + '</div>';
      if (f.state === 'stop') h += '<p style="margin:6px 0 0">At ' + esc(stepName(cur)) + ': ' + f.hits.map(i => '<span class="mono">' + esc(cur.items[i].n) + '</span> ' + esc(cur.items[i].text) + ' <b>' + (cur.rule.stop === 'yes' ? 'Yes' : 'No') + '</b>').join('; ') + '</p>';
      else h += '<p style="margin:6px 0 0">All steps passed.</p>';
    }
    if (f.caveat) h += '<div class="snote" style="margin-top:10px">' + esc(f.caveat) + '</div>';
    if (f.state === 'end' && f.na && t.scoring.naNote) h += '<p class="appnote" style="margin-top:8px">' + esc(t.scoring.naNote) + '</p>';
    h += '</div>';
    if (f.state === 'end') h += t.scoring.blocks.map(([a, b]) => '<div class="card" style="margin-top:12px"><h4>' + esc(a) + '</h4><p style="margin:6px 0 0">' + esc(b) + '</p></div>').join('');
    h += '<table class="res" style="margin-top:14px"><thead><tr><th>Step</th><th style="text-align:right">Answered</th><th style="text-align:right">Status</th></tr></thead><tbody>' +
      t.sections.map((s, si) => { const r = sc.sections[si]; return '<tr><td>' + esc(stepName(s)) + '</td><td class="num">' + r.answered + ' / ' + r.units + '</td><td class="num">' + ({passed: 'Passed', stop: 'Stops here', pending: 'Answer to continue', notreached: 'Not reached'})[r.flow] + '</td></tr>'; }).join('') + '</tbody></table>';
  } else if (ty === 'observation') {
    h += '<div class="resbox" style="margin-top:12px"><div class="big">' + (sc.comp == null ? '–' : fmt(sc.comp) + '%') + '</div><p class="mono" style="margin:6px 0 0">' + esc(t.scoring.formula) + '</p><p class="small muted" style="margin:4px 0 0">Actions = HW + HR. Missed actions count as opportunities without an action.</p></div>' + obsTable(t, sc);
  } else {
    h += '<div class="resbox" style="margin-top:12px"><div class="big">' + esc(sl.main) + '</div>' + (sl.label ? '<p class="mono" style="margin:6px 0 0">' + esc(sl.label) + '</p>' : '') + '</div>' +
      '<p class="appnote" style="margin-top:12px">' + esc(t.scoring.note || 'This tool has no published score. The app only counts what you have completed.') + '</p>';
    if (t.scoring.gapsTitle) h += '<div class="card" style="margin-top:12px"><h4>' + esc(t.scoring.gapsTitle) + '</h4>' + (sc.gaps.length ? '<ul class="verb">' + sc.gaps.map(g => '<li><span class="mono">' + esc(g.section.split(':')[0]) + ' ' + esc(g.n) + '</span> ' + esc(g.text) + (g.comment ? ' <span class="muted">(' + esc(g.comment) + ')</span>' : '') + '</li>').join('') + '</ul>' : '<p class="muted small">None so far.</p>') + '</div>';
  }
  if (t.scoring.after) h += '<div class="card" style="margin-top:14px">' + (t.scoring.afterTitle ? '<h4>' + esc(t.scoring.afterTitle) + '</h4>' : '') + '<p style="margin:6px 0 0">' + esc(t.scoring.after) + '</p></div>';
  return h;
}
function refresh() {
  if (!CUR) return; const t = CUR.tool, S = CUR.S, sc = score(t, S);
  if (t.kind !== 'observation') t.sections.forEach((s, si) => { const el = $('#st-' + si); if (el) el.innerHTML = sectStat(t, sc.sections[si], s); });
  if (t.leadership) $('#leadwrap').innerHTML = leadHtml(t, S, sc);
  $('#results').innerHTML = resultsHtml(t, S, sc);
  if (t.kind === 'observation') { const l = $('#obslist'); if (l) l.innerHTML = obsListHtml(t, S); }
  const sl = summaryLine(t, sc), sb = $('#scorebar');
  sb.innerHTML = '<div class="wrap"><div class="sc"><b>' + esc(sl.main) + '</b>' + (sl.label ? ' <span class="lvl">· ' + esc(sl.label) + '</span>' : '') + '</div><div class="prog" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, sl.pct * 100)) + '%"></i></div><a class="btn" href="#results" onclick="document.getElementById(\'results\').scrollIntoView({behavior:\'smooth\'});return false;">Results</a></div>';
  sb.hidden = false;
}

/* ---------- observation tool ---------- */
function obsHtml(t, S) {
  const cats = t.profcats;
  return '<section class="sect"><header><div><h3>Observation</h3><div class="sub">Record one opportunity at a time</div></div></header><div class="body">' +
    '<div class="snote">Short description of items — Opportunity: defined by one indication at least. Indication: reason(s) that motivate(s) hand hygiene action; all indications that apply at one moment must be recorded. HH action: response to the hand hygiene indication(s); it can be either a positive action by performing handrub or handwash, or a negative action by missing handrub or handwash.</div>' +
    '<div class="obsform" id="obsform"><div class="lbl">Prof.cat (according to the following classification)</div><div class="chips" data-g="cat">' + cats.map(c => '<button type="button" class="chip" data-v="' + c.code + '" aria-pressed="false">' + c.code + '. ' + esc(c.label) + '</button>').join('') + '</div>' +
    '<div class="lbl">Indication (tick all that apply)</div><div class="chips" data-g="ind" data-multi="1">' + t.indications.map(([c, l]) => '<button type="button" class="chip" data-v="' + esc(c) + '" aria-pressed="false" title="' + esc(l) + '">' + esc(c) + ' <span class="small" style="opacity:.75">' + esc(l) + '</span></button>').join('') + '</div>' +
    '<div class="lbl">HH action</div><div class="chips" data-g="act">' + t.actions.map(([c, l]) => '<button type="button" class="chip" data-v="' + c + '" aria-pressed="false" title="' + esc(l) + '">' + esc(c) + ' <span class="small" style="opacity:.75">' + esc(l) + '</span></button>').join('') +
    '<button type="button" class="chip" data-v="gloves" data-g2="gloves" aria-pressed="false">gloves <span class="small" style="opacity:.75">missed while wearing gloves</span></button></div>' +
    '<div class="row" style="margin-top:12px"><button type="button" class="btn" id="obsadd">Add opportunity</button><span class="small muted" id="obsmsg"></span></div></div>' +
    '<h4 style="margin:16px 0 8px">Number of health-care workers observed per professional category (N)</h4><div class="fields">' + cats.map(c => '<div class="field"><label>' + c.code + '. ' + esc(c.label) + '</label><input type="number" min="0" inputmode="numeric" data-t="obsn" data-k="' + c.code + '" value="' + esc(S.obs.n[c.code] || '') + '"></div>').join('') + '</div>' +
    '<details class="box"><summary>Professional categories and codes</summary><div class="inner"><ul class="verb">' + cats.map(c => '<li><strong>' + c.code + '. ' + esc(c.label) + '</strong>' + (c.sub.length ? ': ' + esc(c.sub.join(', ')) : '') + '</li>').join('') + '</ul></div></details>' +
    '<h4 style="margin:16px 0 8px">Recorded opportunities</h4><div id="obslist"></div></div></section>';
}
function obsListHtml(t, S) {
  const rows = S.obs.rows || []; if (!rows.length) return '<p class="muted small">No opportunities recorded yet.</p>';
  const cl = Object.fromEntries(t.profcats.map(c => [c.code, c.label]));
  return '<table class="res obs"><thead><tr><th>Opp</th><th>Prof.cat</th><th>Indication</th><th>HH action</th><th></th></tr></thead><tbody>' + rows.map((r, i) =>
    '<tr><td class="num">' + (i + 1) + '</td><td>' + esc(r.cat + '. ' + cl[r.cat]) + '</td><td>' + esc(r.ind.join(', ')) + '</td><td>' + esc(r.act + (r.gloves ? ' (gloves)' : '')) + '</td><td><button class="btn small warn" data-act="obsdel" data-i="' + i + '" aria-label="Delete opportunity ' + (i + 1) + '">✕</button></td></tr>').join('') + '</tbody></table>';
}
function obsTable(t, sc) {
  return '<table class="res" style="margin-top:14px"><thead><tr><th>Prof.cat</th><th style="text-align:right">Opp (n)</th><th style="text-align:right">HW (n)</th><th style="text-align:right">HR (n)</th><th style="text-align:right">Act (n)</th><th style="text-align:right">Compliance</th></tr></thead><tbody>' +
    t.profcats.map(c => { const b = sc.by[c.code]; const a = b.hw + b.hr; return '<tr><td>' + c.code + '. ' + esc(c.label) + '</td><td class="num">' + b.opp + '</td><td class="num">' + b.hw + '</td><td class="num">' + b.hr + '</td><td class="num">' + a + '</td><td class="num">' + (b.opp ? fmt(a / b.opp * 100) + '%' : '–') + '</td></tr>'; }).join('') +
    '<tr><td><strong>Total</strong></td><td class="num"><strong>' + sc.opp + '</strong></td><td class="num">' + sc.hw + '</td><td class="num">' + sc.hr + '</td><td class="num"><strong>' + sc.act + '</strong></td><td class="num"><strong>' + (sc.comp == null ? '–' : fmt(sc.comp) + '%') + '</strong></td></tr></tbody></table>';
}

/* ---------- events ---------- */
document.addEventListener('change', e => {
  const el = e.target; if (!CUR || !el.dataset || !el.dataset.t) return;
  const t = CUR.tool, S = CUR.S, k = el.dataset.k, ty = el.dataset.t;
  if (ty === 'field') S.fields[k] = el.value;
  else if (ty === 'opt') S.a[k] = Number(el.value);
  else if (ty === 'val') { S.a[k] = el.value; if (k in S.f && t.followups) delete S.f[k]; }
  else if (ty === 'fu') S.f[k.slice(1)] = Number(el.value);
  else if (ty === 'tick') S.a[k] = el.checked;
  else if (ty === 'lead') S.lead[k] = el.value;
  else if (ty === 'obsn') S.obs.n[k] = el.value;
  else if (ty === 'fum') { const i = Number(el.value); let f = (S.f[k] || []).filter(x => x !== i); if (el.checked) f.push(i); S.f[k] = f.sort((a, b) => a - b); }
  else if (ty === 'numu') { S.a[k] = Object.assign({}, S.a[k], {u: el.checked}); }
  else if (ty === 'team') {
    const [si, qi] = k.split('.').map(Number), q = t.sections[si].items[qi], v = Object.assign({sel: []}, S.a[k]), i = Number(el.dataset.i), f = el.dataset.f;
    if (f === 'sel') { let sel = v.sel.filter(x => x !== i); if (el.checked) { if (/^Not applicable/.test(q.roles[i].t)) sel = [i]; else { sel = sel.filter(x => !/^Not applicable/.test(q.roles[x].t)); sel.push(i); } } v.sel = sel.sort((a, b) => a - b); }
    else { v[f] = Object.assign({}, v[f], {[i]: el.value}); }
    S.a[k] = v;
  }
  else if (ty === 'act') { const v = Object.assign({}, S.a[k]); v[el.dataset.f + el.dataset.i] = el.value; if (el.dataset.f === 'a' && el.value !== 'yes') delete v['b' + el.dataset.i]; S.a[k] = v; }
  else if (ty === 'multi') {
    const [si, qi] = k.split('.').map(Number), q = t.sections[si].items[qi], i = Number(el.value);
    let arr = (S.a[k] || []).slice();
    if (el.checked) { if (excl(q.opts[i])) arr = [i]; else { arr = arr.filter(x => !excl(q.opts[x])); arr.push(i); } }
    else arr = arr.filter(x => x !== i);
    S.a[k] = arr.sort((a, b) => a - b);
  }
  saveDraft();
  if (ty === 'multi' || ty === 'val' || ty === 'opt' || ty === 'team' || ty === 'act') {
    const m = /^(\d+)\.(\d+)/.exec(k); if (m) { const si = +m[1]; const node = $('#q-' + si + '-' + m[2]); const qq = t.sections[si].items[+m[2]]; if (node && (ty === 'multi' || t.scoring.type === 'core' || qq.mode === 'ynm' || (ty === 'team' && el.dataset.f === 'sel') || ty === 'act')) node.outerHTML = qHtml(t, S, si, +m[2]);
      // re-render the extra question of this section (HHSAF) when its condition may change
      t.sections[si].items.forEach((q, qi) => { if (q.extraBelow) { const n2 = $('#q-' + si + '-' + qi); if (n2) n2.outerHTML = qHtml(t, S, si, qi); } }); }
  }
  refresh();
});
document.addEventListener('input', e => {
  const el = e.target; if (!CUR || !el.dataset) return; const ty = el.dataset.t, k = el.dataset.k;
  if (ty === 'prompt') { CUR.S.a[k] = el.value; saveDraft(); clearTimeout(document._rt); document._rt = setTimeout(refresh, 300); }
  else if (ty === 'cm') { CUR.S.c[k] = el.value; saveDraft(); }
  else if (ty === 'num') { CUR.S.a[k] = Object.assign({}, CUR.S.a[k], {[el.dataset.i]: el.value}); saveDraft(); clearTimeout(document._rt); document._rt = setTimeout(refresh, 300); }
  else if (ty === 'team' && el.tagName === 'INPUT' && el.type === 'text') { const v = Object.assign({sel: []}, CUR.S.a[k]); v[el.dataset.f] = Object.assign({}, v[el.dataset.f], {[el.dataset.i]: el.value}); CUR.S.a[k] = v; saveDraft(); }
  else if (ty === 'field') { CUR.S.fields[k] = el.value; saveDraft(); }
});
document.addEventListener('click', e => {
  const la = e.target.closest('[data-libaud]'); if (la) { LIBF = {aud: la.dataset.libaud, st: '', q: ''}; }
  const jf = e.target.closest('[data-jump-finder]'); if (jf) { e.preventDefault(); go('home'); setTimeout(() => { const f = $('#finder'); if (f) f.scrollIntoView({behavior: 'smooth', block: 'start'}); }, 60); return; }
  const pk = e.target.closest('[data-pick],[data-pickall]'); if (pk && CUR && CUR.tool.pick) {
    const t = CUR.tool, S = CUR.S; let sel = (S.pick || []).slice();
    if (pk.dataset.pickall != null) sel = pk.dataset.pickall === '1' ? t.sections.map((_, i) => i) : [];
    else { const i = Number(pk.dataset.pick); sel = sel.includes(i) ? sel.filter(x => x !== i) : sel.concat(i).sort((a, b) => a - b); }
    S.pick = sel; saveDraft(); const y = window.scrollY; viewTool(t.id); window.scrollTo(0, y); return;
  }
  const an = e.target.closest('[data-allno]'); if (an && CUR) {
    const t = CUR.tool, S = CUR.S, si = Number(an.dataset.allno); t.sections[si].items.forEach((_, qi) => { S.a[si + '.' + qi] = 'no'; });
    saveDraft(); const y = window.scrollY; viewTool(t.id); window.scrollTo(0, y); return;
  }
  const tg = e.target.closest('[data-toggle]'); if (tg) { $('#sec-' + tg.dataset.toggle).classList.toggle('collapsed'); return; }
  const chip = e.target.closest('#obsform .chip'); if (chip) {
    const g = chip.parentElement; const multi = g.dataset.multi === '1';
    if (chip.dataset.g2 === 'gloves') { chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true')); return; }
    if (multi) chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
    else $$('.chip', g).forEach(c => { if (!c.dataset.g2) c.setAttribute('aria-pressed', String(c === chip)); });
    return;
  }
  if (e.target.id === 'obsadd') {
    const f = $('#obsform'); const pick = g => $$('[data-g="' + g + '"] .chip[aria-pressed="true"]', f).filter(c => !c.dataset.g2).map(c => c.dataset.v);
    const cat = pick('cat')[0], ind = pick('ind'), act = pick('act')[0], gloves = $('[data-g2="gloves"]', f).getAttribute('aria-pressed') === 'true';
    const msg = $('#obsmsg');
    if (!cat || !ind.length || !act) { msg.textContent = 'Choose a professional category, at least one indication and the HH action.'; return; }
    if (gloves && act !== 'missed') { msg.textContent = 'Glove use may be recorded only when the hand hygiene action is missed.'; return; }
    CUR.S.obs.rows.push({cat, ind, act, gloves}); saveDraft();
    $$('[data-g="ind"] .chip, [data-g="act"] .chip', f).forEach(c => c.setAttribute('aria-pressed', 'false'));
    msg.textContent = 'Opportunity ' + CUR.S.obs.rows.length + ' added.'; refresh(); return;
  }
  const rb = e.target.closest('[data-r]'); if (rb) return onRecClick(e);
  const act = e.target.closest('[data-act]'); if (!act || !CUR) return;
  const a = act.dataset.act;
  if (a === 'obsdel') { CUR.S.obs.rows.splice(Number(act.dataset.i), 1); saveDraft(); refresh(); return; }
  if (a === 'save') return saveRecord();
  if (a === 'print') return window.print();
  if (a === 'clear') { if (!armed(act, 'Tap again to clear')) return; store.del('amrc.draft.' + CUR.tool.id); viewTool(CUR.tool.id); toast('Form cleared'); return; }
  if (a === 'xlsx' || a === 'docx' || a === 'pdf') return exportFile(a, CUR.tool, CUR.S);
});

/* ---------- records ---------- */
function recLabel(t, S) { return [S.fields.facility, S.fields.ward || S.fields.theatre || S.fields.district, S.fields.patient].filter(Boolean).join(' · ') || 'Untitled'; }
function saveRecord() {
  const t = CUR.tool, S = CUR.S, recs = store.get('amrc.records', []);
  const sl = summaryLine(t, score(t, S)); const now = new Date().toISOString();
  const rec = {id: S.recId || ('r' + Date.now().toString(36)), toolId: t.id, savedAt: now, label: recLabel(t, S), summary: sl.main + (sl.label ? ' · ' + sl.label : ''), state: JSON.parse(JSON.stringify(S))};
  rec.state.recId = rec.id; S.recId = rec.id; saveDraft();
  const i = recs.findIndex(r => r.id === rec.id); if (i >= 0) recs[i] = rec; else recs.unshift(rec);
  store.set('amrc.records', recs); toast(i >= 0 ? 'Record updated' : 'Saved to My records');
}
function viewRecords() {
  const recs = store.get('amrc.records', []);
  $('#app').innerHTML = '<div class="crumbs"><a href="#home">Home</a> / My records</div><h2>My <em>records</em></h2><p class="lead">Assessments you have saved in this browser. Open one to continue editing, or download it.</p>' +
    '<div class="actions"><button class="btn ghost" id="bk">Download backup (.json)</button><label class="btn ghost" for="rs">Restore from backup</label><input id="rs" type="file" accept="application/json,.json" hidden></div>' +
    (recs.length ? '<div class="grid g2">' + recs.map(r => { const t = toolById(r.toolId); if (!t || !visible(t)) return ''; return '<article class="card libitem"><div class="row"><span class="badge">' + esc(t.short) + '</span><span class="small muted">' + esc(new Date(r.savedAt).toLocaleString('en-IN')) + '</span></div><div class="t">' + esc(r.label) + '</div><div class="mono small">' + esc(r.summary) + '</div><div class="row" style="margin-top:6px"><button class="btn small" data-r="open" data-id="' + r.id + '">Open</button><button class="btn small ghost" data-r="xlsx" data-id="' + r.id + '">Excel</button><button class="btn small ghost" data-r="docx" data-id="' + r.id + '">Word</button><button class="btn small ghost" data-r="pdf" data-id="' + r.id + '">PDF</button><button class="btn small warn" data-r="del" data-id="' + r.id + '">Delete</button></div></article>'; }).join('') + '</div>' : '<p class="empty">No saved records yet. Open a tool, fill it in and choose “Save to My records”.</p>');
  $('#bk').addEventListener('click', () => { const data = {app: 'AMR Tools Compendium', version: VERSION, exportedAt: new Date().toISOString(), records: store.get('amrc.records', [])}; download(new Blob([JSON.stringify(data, null, 1)], {type: 'application/json'}), 'amr-compendium-backup-' + today() + '.json'); });
  $('#rs').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { try { const d = JSON.parse(rd.result); const inc = Array.isArray(d.records) ? d.records : []; const cur = store.get('amrc.records', []); let n = 0; inc.forEach(r => { if (r && r.id && r.toolId && toolById(r.toolId) && visible(toolById(r.toolId)) && !cur.find(c => c.id === r.id)) { cur.push(r); n++; } }); store.set('amrc.records', cur); toast(n + ' record(s) restored'); viewRecords(); } catch (err) { toast('That file is not a valid backup'); } }; rd.readAsText(f); });
}
function onRecClick(e) {
  const b = e.target.closest('[data-r]'); if (!b) return; const recs = store.get('amrc.records', []); const r = recs.find(x => x.id === b.dataset.id); if (!r) return; const t = toolById(r.toolId); if (!t || !visible(t)) return;
  if (b.dataset.r === 'open') { store.set('amrc.draft.' + t.id, r.state); location.hash = 'tool-' + t.id; }
  else if (b.dataset.r === 'del') { if (!armed(b, 'Tap again to delete')) return; store.set('amrc.records', recs.filter(x => x.id !== r.id)); viewRecords(); toast('Record deleted'); }
  else exportFile(b.dataset.r, t, Object.assign(blankState(t), r.state));
}

/* ---------- about ---------- */
function viewAbout() {
  $('#app').innerHTML = '<div class="crumbs"><a href="#home">Home</a> / About</div><h2>About the <em>compendium</em></h2>' +
    '<div class="grid" style="margin-top:14px;gap:16px">' +
    '<div class="card"><h3>What it is</h3><p>A one-stop, browser-only platform that brings together official and authoritative checklists for preventing and containing antimicrobial resistance (AMR). Each interactive tool is reproduced from its source document with the same wording, response options, points and interpretation bands. The app adds data entry, automatic arithmetic, saving on your device, and downloads in Excel, Word and PDF formats.</p></div>' +
    '<div class="card"><h3>What it is not</h3><p>It is not a new or combined instrument, and it never produces a combined “AMR score”. Each result is reported exactly as its publisher intends. Only a few of these tools were formally tested for usability and reliability (for example, WHO IPCAF and the Hand Hygiene Self-Assessment Framework); the rest are expert-consensus checklists, official standards or decision aids. Where this app and an official document differ, the official document prevails.</p></div>' +
    '<div class="card"><h3>Privacy</h3><p>Everything you enter stays in this browser on this device. Nothing is sent to any server, and there are no analytics. Clearing your browser data deletes your records, so keep a backup from My records. Do not enter patient names.</p></div>' +
    '<div class="card"><h3>Sources and credits</h3><p class="small muted" style="margin:4px 0 10px">Every interactive tool, with the reference to cite and a link to the official source. Library entries carry their own links.</p><div class="tablewrap"><table class="res"><thead><tr><th>Tool</th><th>Source</th><th>Credit</th></tr></thead><tbody>' +
    TOOLS.filter(visible).map(t => '<tr><td>' + esc(t.short) + '</td><td>' + esc(t.cite) + ' ' + ext(t.source.url, t.source.label) + '</td><td>' + (t.licence.url ? ext(t.licence.url, t.licence.name) : esc(t.licence.name)) + '</td></tr>').join('') + '</tbody></table></div>' +
    '<p class="small" style="margin-top:12px">WHO content: this adaptation was not created by the World Health Organization (WHO). WHO is not responsible for the content or accuracy of this adaptation. The original edition shall be the binding and authentic edition. Content from the WHO tools published under CC BY-NC-SA 3.0 IGO (IPCAF, the IPC minimum requirements tools, WASH FIT and the AMS toolkit checklists) is shared under the same licence. No publisher has endorsed this app.</p></div>' +
    '<div class="card"><h3>Credits</h3><p>Created by Dr. Abhishek Panda, MD, for World AMR Awareness Week 2026. Contact: <a href="mailto:support@dr-abhishekpanda-cm.app">support@dr-abhishekpanda-cm.app</a>.</p><p class="mono small">Version ' + esc(VERSION) + '</p></div></div>';
}

/* ---------- export model ---------- */
function reportModel(t, S) {
  const sc = score(t, S), sl = summaryLine(t, sc);
  const meta = fieldsFor(t).map(f => [f.label, S.fields[f.id] || '']);
  if (t.kind === 'observation' && S.fields.start && S.fields.end) { const [a, b] = [S.fields.start, S.fields.end].map(x => { const [h, m] = x.split(':').map(Number); return h * 60 + m; }); if (b >= a) meta.push(['Session duration (mm)', String(b - a)]); }
  const summary = [['Result', sl.main + (sl.label ? ' · ' + sl.label : '')]];
  const tables = [];
  if (t.scoring.type === 'sum_bands') {
    tables.push({title: 'Scores by section', head: ['Section', 'Score'], widths: [400, 115], rows: t.sections.map((s, si) => [s.title, fmt(sc.sections[si].sub) + ' / ' + fmt(sc.sections[si].max)]).concat([['Total', fmt(sc.total) + ' / ' + sc.max]])});
    tables.push({title: 'Interpretation', head: ['Total score (range)', t.scoring.unit], widths: [200, 315], rows: t.scoring.bands.map((b, i) => [t.scoring.bandRanges[i], b.label + (i === sc.band ? '   ← this assessment' : '')])});
    if (t.leadership && sc.band === t.scoring.bands.length - 1) {
      const lr = []; t.leadership.forEach(([cat, items], ci) => items.forEach((x, li) => lr.push([cat, x, S.lead[ci + '.' + li] === 'yes' ? 'Yes' : S.lead[ci + '.' + li] === 'no' ? 'No' : ''])));
      tables.push({title: 'Leadership criteria (' + sc.leadTotal + ' yes; ' + (sc.leadReached ? 'Leadership level reached' : 'Leadership level not reached') + ')', head: ['Category', 'Criterion', 'Answer'], widths: [110, 345, 60], rows: lr});
    }
  }
  if (t.scoring.type === 'kayakalp') {
    tables.push({title: 'Thematic scores', head: ['Thematic area', 'Marks'], widths: [400, 115], rows: t.sections.map((s, si) => [s.title, fmt(sc.sections[si].sub) + ' / ' + s.max]).concat([['Kayakalp score', fmt(sc.total) + ' / ' + sc.max + ' (' + fmt(sc.kk) + '%)']])});
    tables.push({title: 'WASH score', head: ['WASH theme', 'Marks'], widths: [400, 115], rows: sc.wash.map(w => [w.name, w.got + ' / ' + w.max]).concat([['WASH score', sc.washGot + ' / ' + sc.washMax + ' (' + fmt(sc.washPct) + '%)']])});
    if (sc.eco != null) tables.push({title: 'Eco-friendly score', head: ['Score card', 'Marks'], widths: [400, 115], rows: [['Eco-friendly facility score', fmt(sc.ecoGot) + ' / ' + sc.ecoMax + ' (' + fmt(sc.eco) + '%)']]});
  }
  if (t.scoring.type === 'nqas') {
    tables.push({title: 'Area of Concern F by department', head: ['Department', 'Marks', 'Score'], widths: [315, 100, 100], rows: sc.depts.map(d => [d.title, fmt(d.got) + ' / ' + d.max, d.max ? fmt(d.got / d.max * 100) + '%' : '–']).concat([['All departments assessed', fmt(sc.total) + ' / ' + sc.max, sc.pct == null ? '–' : fmt(sc.pct) + '%']])});
    tables.push({title: 'Area of Concern F by standard', head: ['Standard', 'Marks', 'Score'], widths: [315, 100, 100], rows: sc.stds.map(b => [b.title || b.code, fmt(b.got) + ' / ' + b.max, b.max ? fmt(b.got / b.max * 100) + '%' : '–'])});
  }
  if (t.scoring.type === 'tally' && t.scoring.gapsTitle) tables.push({title: t.scoring.gapsTitle, head: ['No.', 'Item', 'Comment'], widths: [40, 335, 140], rows: sc.gaps.length ? sc.gaps.map(g => [g.n, g.section + ': ' + g.text, g.comment]) : [['', 'None', '']]});
  if (t.scoring.type === 'gaset') tables.push({title: 'G-ASET scores by domain', head: ['Domain', 'Earned Points/Total Points Possible', 'Percentage (%)'], widths: [275, 140, 100],
      rows: t.sections.map((s, si) => [s.title, fmt(sc.sections[si].sub) + ' / ' + s.max, fmt(sc.sections[si].pct) + '%']).concat([['OVERALL', fmt(sc.total) + ' / ' + sc.max, fmt(sc.pct) + '%']])});
  if (t.scoring.type === 'levels') tables.push({title: 'Ratings selected (A–E)', head: ['No.', 'Question', 'Rating'], widths: [55, 400, 60], rows: sc.levels.length ? sc.levels.map(x => [x.n, x.text, x.lab || '–']) : [['', 'No sections chosen', '']]});
  if (t.scoring.type === 'washfit') {
    tables.push({title: 'Summary of WASH FIT scores', head: ['Domain', 'Number of indicators', 'Number of indicators assessed', 'Score', 'Score %'], widths: [165, 85, 95, 85, 85],
      rows: t.sections.map((s, si) => { const r = sc.sections[si]; return [s.title, String(r.units), String(r.assessed), fmt(r.sub) + ' / ' + r.max, r.pct == null ? '–' : fmt(r.pct) + '%']; }).concat([['TOTAL', String(sc.units), String(sc.assessed), fmt(sc.total) + ' / ' + sc.max, sc.pct == null ? '–' : fmt(sc.pct) + '%']])});
    tables.push({title: t.scoring.bandsTitle, head: ['Cut-off point'], widths: [515], rows: t.scoring.bands.map((b, i) => [b.label + (i === sc.band ? '   ← this assessment' : '')])});
    tables.push({title: t.scoring.gapsTitle, head: ['No.', 'Indicator', 'Score', 'Comment'], widths: [55, 305, 45, 110], rows: sc.gaps.length ? sc.gaps.map(g => [g.n, g.section + ': ' + g.text + (g.tag ? ' [' + g.tag + ']' : ''), String(g.p), g.comment]) : [['', 'None', '', '']]});
  }
  if (t.scoring.type === 'flow') {
    const f = sc.flow, ST = {passed: 'Passed', stop: 'Stops here', pending: 'Answer to continue', notreached: 'Not reached'};
    tables.push({title: 'Decision pathway', head: ['Step', 'Answered', 'Status'], widths: [335, 80, 100], rows: t.sections.map((s, si) => [stepName(s), sc.sections[si].answered + ' / ' + sc.sections[si].units, ST[sc.sections[si].flow]])});
    const nx = [['Where the decision aid points', f.state === 'pending' ? 'Not finished: answer ' + stepName(t.sections[f.at]) : cap(f.out)]];
    if (f.caveat) nx.push(['Note', f.caveat]);
    if (f.state === 'end') t.scoring.blocks.forEach(([a, b]) => nx.push([a, b]));
    if (f.state === 'end' && f.na && t.scoring.naNote) nx.push(['App note', t.scoring.naNote]);
    tables.push({title: 'Outcome', head: ['', ''], widths: [170, 345], rows: nx});
  }
  if (t.scoring.type === 'yes_count') tables.push({title: 'Total ‘yes’ responses by core component', head: ['Core component', 'Yes'], widths: [415, 100], rows: t.sections.map((s, si) => [s.title, s.unscored ? 'not scored' : sc.sections[si].yes + ' / ' + sc.sections[si].units]).concat([['Final total score', sc.yes + ' / ' + sc.max]])});
  if (t.scoring.type === 'core') {
    const L = arr => arr.map(q => [q.n, q.title, q.tag]);
    tables.push({title: 'Implementation plan (from the toolkit’s guide to navigating the checklist)', head: ['No.', 'Core element', 'Tier'], widths: [40, 405, 70],
      rows: [['', 'Not in place: priority for the short term', '']].concat(L(sc.plan.short), [['', 'Not in place: priority for the medium or long term', '']], L(sc.plan.long), [['', 'In place but only partially implemented', '']], L(sc.plan.partial), [['', 'Not in place: priority not yet set', '']], L(sc.plan.undecided)), groupRows: true});
  }
  let resp;
  if (t.kind === 'observation') {
    const cl = Object.fromEntries(t.profcats.map(c => [c.code, c.label]));
    resp = {title: 'Recorded opportunities', head: ['Opp', 'Prof.cat', 'Indication', 'HH action'], widths: [40, 150, 205, 120], rows: (S.obs.rows || []).map((r, i) => [String(i + 1), r.cat + '. ' + cl[r.cat], r.ind.join(', '), r.act + (r.gloves ? ' (gloves)' : '')])};
    tables.push({title: 'Basic compliance calculation', head: ['Prof.cat', 'N', 'Opp (n)', 'HW (n)', 'HR (n)', 'Act (n)', 'Compliance'], widths: [150, 45, 60, 60, 60, 60, 80],
      rows: t.profcats.map(c => { const b = sc.by[c.code], a = b.hw + b.hr; return [c.code + '. ' + c.label, String(S.obs.n[c.code] || ''), String(b.opp), String(b.hw), String(b.hr), String(a), b.opp ? fmt(a / b.opp * 100) + '%' : '–']; }).concat([['Total', '', String(sc.opp), String(sc.hw), String(sc.hr), String(sc.act), sc.comp == null ? '–' : fmt(sc.comp) + '%']])});
  } else {
    const rows = ansRows(t, S), scored = SCORED(t.scoring.type);
    resp = {title: 'Responses', head: scored ? ['No.', 'Item', 'Response', 'Points'] : ['No.', 'Item', 'Response'], widths: scored ? [36, 280, 154, 45] : [36, 300, 179], sections: true,
      rows: rows.map(r => { const resp_ = r.response + (r.comment ? ' (' + (r.clabel || 'Comment') + ': ' + r.comment + ')' : ''); return Object.assign(scored ? [r.n, r.item, resp_, r.points] : [r.n, r.item, resp_], {section: r.section, head: r.head}); })};
  }
  return {t, sc, title: t.title, sub: t.publisher + ' · ' + t.year + (t.ref ? ' · ' + t.ref : ''), meta, summary, tables, resp,
    after: t.scoring.after ? (t.scoring.afterTitle ? t.scoring.afterTitle + ': ' : '') + t.scoring.after : '',
    foot: ['Source: ' + t.cite, 'Official source: ' + t.source.url, t.licence.notice, 'Prepared with AMR Tools Compendium (#CM-APP), version ' + VERSION + ', on ' + new Date().toLocaleString('en-IN') + '. Scoring follows the published tool; no combined score is calculated across tools.']};
}
function fname(t, S, ext) { const lab = (S.fields.facility || S.fields.patient || 'assessment').replace(/[^\w\-]+/g, '-').slice(0, 40); return (t.short.replace(/[^\w\-]+/g, '-') + '_' + lab + '_' + (S.fields.date || today())).replace(/-+/g, '-') + '.' + ext; }
let DL = null; const IN_CLAUDE = !!(window.claude && typeof window.claude.use === 'function');
if (IN_CLAUDE) { try { window.claude.use('downloads').then(d => { DL = d; }).catch(() => {}); } catch (e) {} }
function download(blob, name) {
  if (DL) { DL.save({filename: name, data: blob}).then(() => toast('Saved ' + name)).catch(err => toast(err && err.code === 'declined' ? 'Download cancelled' : 'Downloads are not available in this view')); return; }
  if (IN_CLAUDE) { toast('Downloads are not available in this view'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function exportFile(kind, t, S) {
  try {
    const m = reportModel(t, S);
    if (kind === 'xlsx') download(buildXlsx(m), fname(t, S, 'xlsx'));
    if (kind === 'docx') download(buildDocx(m), fname(t, S, 'docx'));
    if (kind === 'pdf') download(buildPdf(m), fname(t, S, 'pdf'));
    if (!DL && !IN_CLAUDE) toast('Download started');
  } catch (err) { console.error(err); toast('Sorry, the file could not be created'); }
}

/* ---------- ZIP (store) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zip(files) {
  const enc = new TextEncoder(); const parts = []; const cd = []; let off = 0;
  const d = new Date(); const dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(); const tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  files.forEach(([name, str]) => {
    const nb = enc.encode(name), data = enc.encode(str), crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30 + nb.length));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, tm, true); lh.setUint16(12, dt, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nb.length, true); lh.setUint16(28, 0, true);
    new Uint8Array(lh.buffer).set(nb, 30); parts.push(new Uint8Array(lh.buffer), data);
    const ch = new DataView(new ArrayBuffer(46 + nb.length));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, tm, true); ch.setUint16(14, dt, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nb.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, off, true);
    new Uint8Array(ch.buffer).set(nb, 46); cd.push(new Uint8Array(ch.buffer));
    off += 30 + nb.length + data.length;
  });
  const cdSize = cd.reduce((s, x) => s + x.length, 0);
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  return [...parts, ...cd, new Uint8Array(end.buffer)];
}
const xe = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

/* ---------- XLSX ---------- */
function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function sheetXml(rows, widths, styles) {
  let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>' + widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>';
  rows.forEach((r, ri) => { x += '<row r="' + (ri + 1) + '">'; r.forEach((v, ci) => { if (v === '' || v == null) return; const ref = colName(ci) + (ri + 1), st = styles[ri] || 2; if (typeof v === 'number' && isFinite(v)) x += '<c r="' + ref + '" s="' + st + '"><v>' + v + '</v></c>'; else x += '<c r="' + ref + '" t="inlineStr" s="' + st + '"><is><t xml:space="preserve">' + xe(v) + '</t></is></c>'; }); x += '</row>'; });
  return x + '</sheetData></worksheet>';
}
function buildXlsx(m) {
  const sum = [[m.title], [m.sub], [], ['Details', '']].concat(m.meta, [[], ['Summary', '']], m.summary);
  const st1 = {0: 3, 3: 1}; st1[4 + m.meta.length + 1] = 1;
  m.tables.forEach(tb => { sum.push([]); st1[sum.length] = 1; sum.push([tb.title]); st1[sum.length] = 1; sum.push(tb.head); tb.rows.forEach(r => sum.push(r)); });
  if (m.after) { sum.push([]); sum.push([m.after]); }
  sum.push([]); m.foot.forEach(f => sum.push([f]));
  const rs = m.resp; const res = [['Section'].concat(rs.head)]; const st2 = {0: 1};
  rs.rows.forEach(r => { const row = [r.section || ''].concat(Array.from(r)); res.push(row.map((v, i) => (i === row.length - 1 && rs.head[rs.head.length - 1] === 'Points' && v !== '' && !isNaN(Number(v))) ? Number(v) : v)); if (r.head) st2[res.length - 1] = 1; });
  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Summary" sheetId="1" r:id="rId1"/><sheet name="Responses" sheetId="2" r:id="rId2"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF0C5E4E"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
    ['xl/worksheets/sheet1.xml', sheetXml(sum.map((r, ri) => ri < 4 + m.meta.length ? r : r.map(v => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v)) ? Number(v) : v)), [42, 60, 18, 18, 18, 18, 18], st1)],
    ['xl/worksheets/sheet2.xml', sheetXml(res, [34, 8].concat(rs.head.slice(1).map((h, i) => i === 0 ? 70 : i === 1 ? 40 : 10)), st2)]];
  return new Blob(zip(files), {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

/* ---------- DOCX ---------- */
function wp(text, o = {}) {
  const rpr = '<w:rPr>' + (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.color ? '<w:color w:val="' + o.color + '"/>' : '') + '<w:sz w:val="' + (o.sz || 21) + '"/></w:rPr>';
  const ppr = '<w:pPr><w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after == null ? 80 : o.after) + '"/>' + (o.keep ? '<w:keepNext/>' : '') + '</w:pPr>';
  return '<w:p>' + ppr + '<w:r>' + rpr + '<w:t xml:space="preserve">' + xe(text) + '</w:t></w:r></w:p>';
}
function wtable(head, rows, widths) {
  const tw = widths.map(w => Math.round(w * 18.2));
  const cell = (txt, w, o = {}) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : '') + '</w:tcPr>' + wp(txt, {b: o.b, sz: 18, after: 20}) + '</w:tc>';
  let x = '<w:tbl><w:tblPr><w:tblW w:w="' + tw.reduce((a, b) => a + b, 0) + '" w:type="dxa"/><w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="BFC7BC"/>').join('') + '</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + tw.map(w => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid>';
  x += '<w:tr><w:trPr><w:tblHeader/></w:trPr>' + head.map((h, i) => cell(h, tw[i], {b: true, fill: 'E3EEEA'})).join('') + '</w:tr>';
  rows.forEach(r => { const isHead = r.head || (r[0] === '' && r.length === 3 && r[2] === ''); x += '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + Array.from(r).map((c, i) => cell(c, tw[i], {b: isHead, fill: isHead ? 'F3F5F0' : ''})).join('') + '</w:tr>'; });
  return x + '</w:tbl>' + wp('', {after: 60});
}
function buildDocx(m) {
  let b = wp(m.title, {b: true, sz: 32, color: '0C5E4E', after: 60}) + wp(m.sub, {sz: 18, color: '555555', after: 200});
  b += wp('Details', {b: true, sz: 24, keep: true, before: 120}) + wtable(['Field', 'Entry'], m.meta, [180, 335]);
  b += wp('Summary', {b: true, sz: 24, keep: true, before: 120}) + wtable(['Measure', 'Result'], m.summary, [180, 335]);
  m.tables.forEach(tb => { b += wp(tb.title, {b: true, sz: 22, keep: true, before: 120}) + wtable(tb.head, tb.rows, tb.widths); });
  b += wp(m.resp.title, {b: true, sz: 24, keep: true, before: 160});
  if (m.resp.sections) { const groups = []; m.resp.rows.forEach(r => { let g = groups[groups.length - 1]; if (!g || g.s !== r.section) groups.push(g = {s: r.section, rows: []}); g.rows.push(r); }); groups.forEach(g => { b += wp(g.s, {b: true, sz: 21, keep: true, before: 80, color: '0C5E4E'}) + wtable(m.resp.head, g.rows, m.resp.widths); }); }
  else b += wtable(m.resp.head, m.resp.rows, m.resp.widths);
  if (m.after) b += wp(m.after, {sz: 19, before: 120});
  m.foot.forEach(f => b += wp(f, {sz: 16, color: '666666', after: 40}));
  const doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + b + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1021" w:bottom="1134" w:left="1021" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="21"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['word/document.xml', doc], ['word/styles.xml', styles]];
  return new Blob(zip(files), {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}

/* ---------- PDF (Helvetica, WinAnsi) ---------- */
const HV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const HB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const WIN = {'€':0x80,'‚':0x82,'„':0x84,'…':0x85,'‘':0x91,'’':0x92,'“':0x93,'”':0x94,'•':0x95,'–':0x96,'—':0x97,'™':0x99};
const SUBS = {'≤':'<=','≥':'>=','→':'->','←':'<-','✓':'v','✕':'x',' ':' ',' ':' ',' ':' ','′':"'",'″':'"'};
function toWin(s) { let o = ''; for (const ch of String(s == null ? '' : s)) { if (SUBS[ch]) { o += SUBS[ch]; continue; } const c = ch.codePointAt(0); if (c < 128) o += ch; else if (WIN[ch]) o += String.fromCharCode(WIN[ch]); else if (c >= 0xA0 && c <= 0xFF) o += ch; else o += '?'; } return o; }
function cw(code, bold) { if (code >= 32 && code <= 126) return (bold ? HB : HV)[code - 32]; if (code === 0x95) return 350; if (code === 0x97 || code === 0x85) return 1000; if (code >= 0x91 && code <= 0x94) return 333; return 556; }
function tw(s, size, bold) { let w = 0; for (let i = 0; i < s.length; i++) w += cw(s.charCodeAt(i), bold); return w * size / 1000; }
function wrapText(s, size, bold, width) {
  const out = []; String(s).split('\n').forEach(par => { const words = par.split(/ +/); let line = '';
    words.forEach(w => { const tryL = line ? line + ' ' + w : w; if (tw(tryL, size, bold) <= width) line = tryL; else { if (line) out.push(line); if (tw(w, size, bold) > width) { let piece = ''; for (const ch of w) { if (tw(piece + ch, size, bold) > width) { out.push(piece); piece = ch; } else piece += ch; } line = piece; } else line = w; } });
    out.push(line); }); return out;
}
function buildPdf(m) {
  const W = 595.28, H = 841.89, M = 40, CW = W - 2 * M; const pages = []; let ops = [], y = H - M;
  const pe = s => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const txt = (x, yy, s, size, bold, rgb) => ops.push((rgb || '0.08 0.13 0.11') + ' rg BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + x.toFixed(2) + ' ' + yy.toFixed(2) + ' Td (' + pe(s) + ') Tj ET');
  const line = (x1, y1, x2, y2, rgb) => ops.push((rgb || '0.80 0.83 0.79') + ' RG 0.6 w ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' m ' + x2.toFixed(2) + ' ' + y2.toFixed(2) + ' l S');
  const rect = (x, yy, w, h, rgb) => ops.push(rgb + ' rg ' + x.toFixed(2) + ' ' + yy.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re f');
  const newPage = () => { pages.push(ops); ops = []; y = H - M; };
  const need = h => { if (y - h < M + 24) newPage(); };
  const para = (s, size = 9.5, bold = false, rgb, gap = 3) => { const ls = wrapText(toWin(s), size, bold, CW); ls.forEach(l => { need(size * 1.3); txt(M, y - size, l, size, bold, rgb); y -= size * 1.32; }); y -= gap; };
  const table = (head, rows, widths) => {
    const sum = widths.reduce((a, b) => a + b, 0); const ws = widths.map(w => w * CW / sum); const size = 8.4, lh = size * 1.28, pad = 3;
    const drawRow = (cells, bold, fill) => {
      const wrapped = cells.map((c, i) => wrapText(toWin(c), size, bold, ws[i] - 2 * pad)); const h = Math.max(...wrapped.map(w => w.length)) * lh + 2 * pad;
      if (y - h < M + 24) { newPage(); if (!bold) drawRow(head, true, '0.89 0.93 0.92'); }
      if (fill) rect(M, y - h, CW, h, fill);
      let x = M; wrapped.forEach((ls, i) => { ls.forEach((l, li) => txt(x + pad, y - pad - size - li * lh + 1.5, l, size, bold)); x += ws[i]; });
      line(M, y - h, M + CW, y - h); y -= h;
    };
    need(lh * 3); line(M, y, M + CW, y); drawRow(head, true, '0.89 0.93 0.92');
    rows.forEach(r => { const isHead = r.head || (r.length === 3 && r[0] === '' && r[2] === ''); drawRow(Array.from(r), isHead, isHead ? '0.95 0.96 0.94' : null); });
    y -= 8;
  };
  para(m.title, 15, true, '0.047 0.369 0.306', 2); para(m.sub, 8.5, false, '0.35 0.38 0.36', 8);
  para('Details', 11.5, true); table(['Field', 'Entry'], m.meta, [180, 335]);
  para('Summary', 11.5, true); table(['Measure', 'Result'], m.summary, [180, 335]);
  m.tables.forEach(tb => { para(tb.title, 10.5, true); table(tb.head, tb.rows, tb.widths); });
  para(m.resp.title, 11.5, true);
  if (m.resp.sections) { const groups = []; m.resp.rows.forEach(r => { let g = groups[groups.length - 1]; if (!g || g.s !== r.section) groups.push(g = {s: r.section, rows: []}); g.rows.push(r); }); groups.forEach(g => { need(40); para(g.s, 10, true, '0.047 0.369 0.306', 1); table(m.resp.head, g.rows, m.resp.widths); }); }
  else table(m.resp.head, m.resp.rows, m.resp.widths);
  if (m.after) para(m.after, 9, false, null, 6);
  m.foot.forEach(f => para(f, 7.5, false, '0.40 0.42 0.41', 1));
  pages.push(ops);
  const n = pages.length;
  pages.forEach((p, i) => { const s = toWin(m.t.short + ' · page ' + (i + 1) + ' of ' + n); p.push('0.45 0.47 0.46 rg BT /F1 7.5 Tf ' + (W - M - tw(s, 7.5, false)).toFixed(2) + ' 22 Td (' + pe(s) + ') Tj ET'); p.push('0.45 0.47 0.46 rg BT /F1 7.5 Tf ' + M + ' 22 Td (' + pe(toWin('AMR Tools Compendium (#CM-APP)')) + ') Tj ET'); });
  // assemble (binary string, one byte per char)
  const objs = []; const add = s => { objs.push(s); return objs.length; };
  add('<< /Type /Catalog /Pages 2 0 R >>'); add('PAGES');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const info = add('<< /Title (' + pe(toWin(m.title)) + ') /Producer (AMR Tools Compendium #CM-APP) >>');
  const kids = [];
  pages.forEach(p => { const content = p.join('\n'); const cid = add('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'); kids.push(add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cid + ' 0 R >>')); });
  objs[1] = '<< /Type /Pages /Kids [' + kids.map(k => k + ' 0 R').join(' ') + '] /Count ' + kids.length + ' >>';
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const xref = [];
  objs.forEach((o, i) => { xref.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xs = out.length; out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + xref.map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('');
  out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xs + '\n%%EOF';
  const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xFF;
  return new Blob([bytes], {type: 'application/pdf'});
}

/* ---------- start ---------- */
route();
