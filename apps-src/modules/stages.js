/* The headings under which an app lists its tools, lessons and practice sets: the six stages of a study, or headings of its own, given in its
 * settings as stages: [{ id, label, blurb, modules: [ids, in order] }]. */
export const STAGES = [
  { id: 'plan', label: 'Plan', blurb: 'Frame the question, search the literature, set objectives.' },
  { id: 'design', label: 'Design', blurb: 'Choose the design, the sampling and the sample size.' },
  { id: 'prepare', label: 'Prepare', blurb: 'Build the tools, the data plan, the ethics file and the protocol.' },
  { id: 'analyse', label: 'Analyse', blurb: 'Describe the data, test, estimate and model.' },
  { id: 'synthesise', label: 'Synthesise', blurb: 'Systematic reviews and meta-analysis.' },
  { id: 'report', label: 'Report', blurb: 'Write it up, check it against the guidelines, publish.' },
];
export const stagesOf = (config) => config?.stages || STAGES;
/** The heading of a module in this app, for the line above its title. */
export const headingOf = (config, modules, id) => { const m = modules.find((x) => x.id === id); return stagesOf(config).find((s) => s.id === m?.stage)?.label || ''; };
