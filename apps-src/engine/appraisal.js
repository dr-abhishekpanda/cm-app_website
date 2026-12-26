/* Critical appraisal and risk of bias: the tools, the overall judgement each one leads to, the summary
 * across studies, the two figures and the Word file. The domains, their order, the possible judgements
 * and the rules for an overall judgement are those of each tool; the questions are in our own words,
 * because most of these tools may not be copied or changed. The judgement is always the reader's. */
import { svgEsc, textWidth, wrap, FONT, LINE } from './svgtext.js';
import { andList, count, fixed } from './format.js';
import { parseDelimited } from './data.js';
import { cohenKappa } from './agreement.js';

/** A judgement: its label, its mark in figures and tables, how dark it prints (0 to 4; null: none possible), its place from good to bad. */
export const LEVELS = {
  low: { label: 'Low', mark: '+', tone: 0, rank: 0 },
  some: { label: 'Some concerns', mark: '\u2212', tone: 1, rank: 1 }, moderate: { label: 'Moderate', mark: '\u2212', tone: 1, rank: 1 },
  high: { label: 'High', mark: '\u00d7', tone: 3, rank: 2 }, serious: { label: 'Serious', mark: '\u00d7', tone: 3, rank: 2 },
  vhigh: { label: 'Very high', mark: '!', tone: 4, rank: 3 }, critical: { label: 'Critical', mark: '!', tone: 4, rank: 3 },
  unclear: { label: 'Unclear', mark: '?', tone: null }, ni: { label: 'No information', mark: '?', tone: null }, ii: { label: 'Insufficient information', mark: '?', tone: null },
  yes: { label: 'Yes', mark: '+', tone: 0 }, partial: { label: 'Partial yes', mark: '\u00b1', tone: 1 }, no: { label: 'No', mark: '\u00d7', tone: 3 }, na: { label: 'Not applicable', mark: 'NA', tone: null },
  star0: { label: 'No star', mark: '0', tone: 3 }, star1: { label: 'One star', mark: '1', tone: 0 }, star2: { label: 'Two stars', mark: '2', tone: 0 },
  // Confidence in the results of a review (AMSTAR 2), where high is good.
  chigh: { label: 'High', key: 'High confidence', mark: '+', tone: 0 }, cmoderate: { label: 'Moderate', key: 'Moderate confidence', mark: '\u2212', tone: 1 }, clow: { label: 'Low', key: 'Low confidence', mark: '\u00d7', tone: 3 }, ccritical: { label: 'Critically low', key: 'Critically low confidence', mark: '!', tone: 4 },
};
const YN = ['yes', 'no', 'unclear', 'na'];
const FIT = [['a1', 'Participants', 'Do the participants match your question?'], ['a2', 'Index test', 'Does the test, as it was done and read, match your question?']];
const item = ([id, name, ...look]) => ({ id, name, look });
const apply = (rows) => rows.map((r) => ({ ...item(r), fit: true }));

export const TOOLS = [
  {
    id: 'rob2', name: 'RoB 2', full: 'the Cochrane risk of bias tool for randomised trials, version 2 (RoB 2)', cite: 'Sterne and colleagues 2019', refs: ['rob2'], site: ['riskofbias.info', 'https://www.riskofbias.info/'],
    kind: 'domains', unit: ['trial result', 'trial results'], levels: ['low', 'some', 'high'], rule: 'rob2',
    note: 'Judge one result at a time (one outcome at one time point), not the whole trial. Decide first which effect you want: of being assigned to the intervention, or of adhering to it. The official form has questions and an algorithm for each domain.',
    extra: ', for the effect of [INSERT: assignment to the intervention, or adherence to it]',
    items: [
      ['1', 'Randomisation process', 'Was the order of assignment random, and hidden until people were enrolled and assigned?', 'Do differences between the groups at the start point to a problem with randomisation, beyond what chance explains?'],
      ['2', 'Deviations from intended interventions', 'Did participants or staff know the group, and did being in a trial lead them to depart from the intended care?', 'Was everyone analysed in the group to which they were assigned?'],
      ['3', 'Missing outcome data', 'Is the outcome known for nearly everyone who was randomised?', 'If not, could the reason depend on the outcome itself?'],
      ['4', 'Measurement of the outcome', 'Did the method suit the outcome, and was it the same in every group?', 'Did those who judged the outcome know the group, and could that have swayed them?'],
      ['5', 'Selection of the reported result', 'Was the analysis fixed before anyone saw the outcome data?', 'Could the result have been picked from several scales, time points or analyses?'],
    ].map(item),
  },
  {
    id: 'rob2-cluster', name: 'RoB 2', variant: 'cluster trials', full: 'the Cochrane risk of bias tool for randomised trials, version 2, for cluster trials (RoB 2 for cluster-randomised trials)', cite: 'Sterne and colleagues 2019', refs: ['rob2'], site: ['riskofbias.info', 'https://www.riskofbias.info/'],
    kind: 'domains', unit: ['trial result', 'trial results'], levels: ['low', 'some', 'high'], rule: 'rob2',
    note: 'For trials that randomise villages, health centres or schools. It has one domain more, on how people were found and recruited within the clusters. Check separately that the analysis allowed for the clusters: without that, the confidence interval is too narrow.',
    extra: ', for the effect of [INSERT: assignment to the intervention, or adherence to it]',
    items: [
      ['1a', 'Randomisation process', 'Was the order in which the clusters were assigned random, and hidden until then?', 'Do differences between the groups at the start point to a problem with randomisation, beyond what chance explains?'],
      ['1b', 'Identification or recruitment of participants', 'Were the participants found and recruited before their cluster was randomised?', "If after, could knowing the cluster's group have decided who was asked, or who agreed?"],
      ['2', 'Deviations from intended interventions', 'Did participants or staff know the group, and did being in a trial lead them to depart from the intended care?', 'Was everyone analysed in the group to which their cluster was assigned?'],
      ['3', 'Missing outcome data', 'Is the outcome known for all clusters, and for nearly everyone within them?', 'If not, could the reason depend on the outcome itself?'],
      ['4', 'Measurement of the outcome', 'Did the method suit the outcome, and was it the same in every group?', 'Did those who judged the outcome know the group, and could that have swayed them?'],
      ['5', 'Selection of the reported result', 'Was the analysis fixed before anyone saw the outcome data?', 'Could the result have been picked from several scales, time points or analyses?'],
    ].map(item),
  },
  {
    id: 'rob2-cross', name: 'RoB 2', variant: 'crossover trials', full: 'the Cochrane risk of bias tool for randomised trials, version 2, for crossover trials (RoB 2 for crossover trials)', cite: 'Sterne and colleagues 2019', refs: ['rob2'], site: ['riskofbias.info', 'https://www.riskofbias.info/'],
    kind: 'domains', unit: ['trial result', 'trial results'], levels: ['low', 'some', 'high'], rule: 'rob2',
    note: 'For trials in which each person gets both treatments, one after the other. It has one domain more, on period and carryover effects. Judge a result that uses both periods; for the first period alone, use the main version.',
    extra: ', for the effect of [INSERT: assignment to the intervention, or adherence to it]',
    items: [
      ['1', 'Randomisation process', 'Was the order of the treatments random, and hidden until people were enrolled and assigned?', 'Do differences between the two sequences at the start point to a problem with randomisation, beyond what chance explains?'],
      ['S', 'Period and carryover effects', 'Was there enough time for the effect of the first treatment to end before the second was judged?', 'Were the two sequences of equal size, or did the analysis allow for changes from one period to the next?'],
      ['2', 'Deviations from intended interventions', 'Did participants or staff know the treatment, and did being in a trial lead them to depart from the intended care?', 'Was everyone analysed as assigned, with each person compared with himself or herself?'],
      ['3', 'Missing outcome data', 'Is the outcome known for nearly everyone, in both periods?', 'If not, could the reason depend on the outcome itself?'],
      ['4', 'Measurement of the outcome', 'Did the method suit the outcome, and was it the same for both treatments?', 'Did those who judged the outcome know the treatment, and could that have swayed them?'],
      ['5', 'Selection of the reported result', 'Was the analysis fixed before anyone saw the outcome data?', 'If only the first period is reported, was that planned, and not decided after a test for carryover?'],
    ].map(item),
  },
  {
    id: 'robins-i', name: 'ROBINS-I', full: 'the tool for risk of bias in non-randomised studies of interventions (ROBINS-I)', cite: 'Sterne and colleagues 2016', refs: ['robinsI'], site: ['riskofbias.info', 'https://www.riskofbias.info/'],
    kind: 'domains', unit: ['study result', 'study results'], levels: ['low', 'moderate', 'serious', 'critical', 'ni'], rule: 'robins-i',
    note: 'Compare the study with the trial it tries to imitate: low risk means as good as a well-run randomised trial, which is rare for confounding. These are the seven domains published in 2016. A second version, with six domains, was still a draft in November 2025: check riskofbias.info before you begin.',
    extra: ', naming the important confounders and co-interventions beforehand ([INSERT: list])',
    items: [
      ['1', 'Confounding', 'Which factors influence both who got the intervention and the outcome?', 'Were they measured well and controlled for, without adjusting for anything that the intervention changed?'],
      ['2', 'Selection of participants', 'Did anything that happened after the intervention began decide who was included?', 'Does follow-up begin with the intervention (new users, not people already on it)?'],
      ['3', 'Classification of interventions', 'Were the groups clearly defined, from information recorded at the time?', 'Could knowing the outcome have changed who was counted as treated?'],
      ['4', 'Deviations from intended interventions', 'Did care differ between the groups beyond what is usual in practice?', 'Were co-interventions balanced, and was the intervention given and followed as meant?'],
      ['5', 'Missing data', 'Are the intervention, the outcome and the confounders known for nearly everyone?', 'If not, are the amounts and reasons alike in both groups, or did the analysis deal with it?'],
      ['6', 'Measurement of outcomes', 'Could knowing the intervention have influenced how the outcome was measured?', 'Were the methods alike in both groups?'],
      ['7', 'Selection of the reported result', 'Could the result have been chosen from several outcomes, analyses or subgroups because of what it showed?'],
    ].map(item),
  },
  {
    id: 'robins-e', name: 'ROBINS-E', full: 'the tool for risk of bias in non-randomised studies of exposures (ROBINS-E)', cite: 'Higgins and colleagues 2024', refs: ['robinsE'], site: ['riskofbias.info', 'https://www.riskofbias.info/'],
    kind: 'domains', unit: ['study result', 'study results'], levels: ['low', 'some', 'high', 'vhigh'], rule: 'worst',
    note: 'For follow-up studies of an exposure, such as smoking or air pollution. In the first domain the best judgement is "low, except for concerns about uncontrolled confounding".',
    extra: ', naming the important confounders beforehand ([INSERT: list])',
    items: [
      ['1', 'Confounding', 'Were the important confounders measured well and controlled for by a suitable method?', 'Was everything that the exposure could have changed left out of the adjustment?'],
      ['2', 'Measurement of the exposure', 'Does the measure capture the exposure you care about, over the right period?', 'Is error likely, and could it differ between those with and without the outcome?'],
      ['3', 'Selection of participants', 'Did follow-up begin when the exposure began?', 'Was anyone included or left out because of something that happened after that?'],
      ['4', 'Post-exposure interventions', 'Did the exposure lead to treatment or other action that changed the outcome? If so, did the analysis allow for it?'],
      ['5', 'Missing data', 'Are the exposure, the outcome and the confounders known for nearly everyone?', 'If not, was a suitable method used?'],
      ['6', 'Measurement of the outcome', 'Could the outcome have been looked for or recorded differently by exposure?', 'Did assessors know the exposure, and could that matter?'],
      ['7', 'Selection of the reported result', 'Could the result have been picked from several measures, analyses or subgroups because of what it showed?'],
    ].map(item),
  },
  {
    id: 'quadas3', name: 'QUADAS-3', full: 'the revised tool for the quality of diagnostic accuracy studies (QUADAS-3)', cite: 'Whiting and colleagues 2026', refs: ['quadas3', 'quadas3EE'], site: ['the QUADAS website', 'https://www.bristol.ac.uk/population-health-sciences/projects/quadas/'],
    kind: 'domains', unit: ['accuracy estimate', 'accuracy estimates'], levels: ['low', 'high', 'ii'], rule: 'any-high',
    note: 'State the review question, and describe the ideal test accuracy trial for it. Then judge each estimate against that trial.',
    extra: ', against an ideal test accuracy trial defined for the review question ([INSERT: its participants, index test and target condition])',
    items: [...[
      ['1', 'Participants', 'Was a single group recruited before anyone knew who had the condition, as a consecutive or random sample, instead of cases and healthy controls apart?', 'Do they represent the people in whom the test will be used?'],
      ['2', 'Index test', 'Was it done and read as its instructions say, with the information available in practice?', 'Was it read without knowing the reference standard, at a threshold that is standard or set beforehand?'],
      ['3', 'Target condition', 'Does the reference standard tell who has the condition, without using the index test?', 'Did everyone get it in the same way, after a suitable interval, read without knowing the index test?'],
      ['4', 'Analysis', 'Was everyone in the analysis, with missing results dealt with properly?', 'Is the unit right (people, not samples), and are sensitivity and specificity worked out correctly?'],
    ].map(item), ...apply([...FIT, ['a3', 'Target condition', 'Does the condition, as the reference standard defines it, match your question?']])],
  },
  {
    id: 'quadas2', name: 'QUADAS-2', full: 'the revised tool for the quality of diagnostic accuracy studies (QUADAS-2)', cite: 'Whiting and colleagues 2011', refs: ['quadas2'], site: ['the QUADAS website', 'https://www.bristol.ac.uk/population-health-sciences/projects/quadas/'],
    kind: 'domains', unit: ['study', 'studies'], levels: ['low', 'high', 'unclear'], rule: null,
    note: 'For a review already begun with it: QUADAS-3 replaced it in 2026. QUADAS-2 gives no overall judgement; a study with a domain that is high or unclear is "at risk of bias".',
    items: [...[
      ['1', 'Patient selection', 'Was it a consecutive or random sample, and not a case-control design?', 'Were the exclusions reasonable?'],
      ['2', 'Index test', 'Was it read without knowing the reference standard?', 'Was the threshold set beforehand?'],
      ['3', 'Reference standard', 'Is it likely to classify the condition correctly?', 'Was it read without knowing the index test?'],
      ['4', 'Flow and timing', 'Was the interval between the two tests suitable?', 'Did all patients get the same reference standard, and were all in the analysis?'],
    ].map(item), ...apply([...FIT, ['a3', 'Reference standard', 'Does the condition, as the reference standard defines it, match your question?']])],
  },
  {
    id: 'probast', name: 'PROBAST+AI', full: 'the updated tool for risk of bias in prediction models (PROBAST+AI)', cite: 'Moons and colleagues 2025', refs: ['probastAI'], site: ['probast.org', 'https://www.probast.org/'],
    kind: 'domains', unit: ['model evaluation', 'model evaluations'], levels: ['low', 'high', 'unclear'], rule: 'any-high',
    note: 'This is the part on evaluating a model, by regression or machine learning. The tool also has a part on the quality of developing one, with the same four domains.',
    items: [...[
      ['1', 'Participants and data sources', 'Do the data and the design suit the purpose?', 'Do the inclusions and exclusions leave a representative dataset?'],
      ['2', 'Predictors', 'Were they defined, measured and prepared alike for everyone, without knowing the outcome?', 'Would they be known at the moment the model is used?'],
      ['3', 'Outcome', 'Was it defined and assessed properly, alike for everyone, without using the predictors?', 'Was the interval between predictors and outcome suitable?'],
      ['4', 'Analysis', 'Is the sample large enough, with missing and censored data handled well?', 'Was the model tested on more than the data that built it, without leakage?', 'Are calibration, discrimination and net benefit reported?'],
    ].map(item), ...apply([['a1', 'Participants and data sources', 'Do the people and the data match your question or intended use?'], ['a2', 'Predictors', 'Do the predictors, and when they are measured, match it?'], ['a3', 'Outcome', 'Does the outcome match it?']])],
  },
  {
    id: 'nos-cohort', name: 'Newcastle-Ottawa Scale', variant: 'cohort studies', full: 'the Newcastle-Ottawa Scale for cohort studies', cite: 'Wells and colleagues', refs: ['stang2010'],
    kind: 'stars', unit: ['study', 'studies'], levels: ['star1', 'star0'], rule: 'stars', max: 9,
    note: 'Up to nine stars. The authors gave no cut-off for a good study, and two raters often disagree, so show the items and not only the total. Name the confounders for comparability beforehand.',
    extra: ', giving the stars for comparability to [INSERT: the most important confounder] and [INSERT: a second one]',
    items: [
      ['1', 'Exposed cohort', 'A star if the exposed people represent, truly or somewhat, the exposed people of the community.'],
      ['2', 'Non-exposed cohort', 'A star if they come from the same community as the exposed.'],
      ['3', 'Ascertainment of exposure', 'A star for a secure record or a structured interview; none for a written self-report.'],
      ['4', 'Outcome absent at the start', 'A star if the study shows that no one had the outcome when follow-up began.'],
      ['5', 'Comparability', 'One star if design or analysis controls for the most important confounder, and one more for a second.'],
      ['6', 'Assessment of the outcome', 'A star for an independent blind assessment or for record linkage; none for self-report.'],
      ['7', 'Length of follow-up', 'A star if it was long enough for the outcome to occur.'],
      ['8', 'Completeness of follow-up', 'A star if everyone was followed, or if losses were few enough, or described well enough, not to bias the result.'],
    ].map((r) => ({ ...item(r), ...(r[0] === '5' ? { levels: ['star2', 'star1', 'star0'] } : {}) })),
  },
  {
    id: 'nos-cc', name: 'Newcastle-Ottawa Scale', variant: 'case-control studies', full: 'the Newcastle-Ottawa Scale for case-control studies', cite: 'Wells and colleagues', refs: ['stang2010'],
    kind: 'stars', unit: ['study', 'studies'], levels: ['star1', 'star0'], rule: 'stars', max: 9,
    note: 'Up to nine stars. The authors gave no cut-off for a good study, and two raters often disagree, so show the items and not only the total. Name the confounders for comparability beforehand.',
    extra: ', giving the stars for comparability to [INSERT: the most important confounder] and [INSERT: a second one]',
    items: [
      ['1', 'Case definition', 'A star if the definition is adequate and confirmed independently.'],
      ['2', 'Representativeness of cases', 'A star for consecutive cases, or cases that clearly represent all cases.'],
      ['3', 'Selection of controls', 'A star if they come from the community; none for hospital controls.'],
      ['4', 'Definition of controls', 'A star if the study says that they have no history of the disease.'],
      ['5', 'Comparability', 'One star if design or analysis controls for the most important confounder, and one more for a second.'],
      ['6', 'Ascertainment of exposure', 'A star for a secure record, or a structured interview by someone who does not know who is a case.'],
      ['7', 'Same method for both', 'A star if exposure was ascertained in the same way for cases and controls.'],
      ['8', 'Non-response', 'A star if the rate was the same in both groups.'],
    ].map((r) => ({ ...item(r), ...(r[0] === '5' ? { levels: ['star2', 'star1', 'star0'] } : {}) })),
  },
  {
    id: 'amstar2', name: 'AMSTAR 2', full: 'AMSTAR 2, the tool for appraising systematic reviews of interventions', cite: 'Shea and colleagues 2017', refs: ['amstar2'], site: ['amstar.ca', 'https://amstar.ca/'],
    kind: 'checklist', unit: ['review', 'reviews'], levels: ['yes', 'no'], rule: 'amstar2',
    note: 'If the review says nothing about an item, answer No. The seven items marked critical are those its authors propose; decide beforehand whether they are critical for your question. The items must not be added up into a score.',
    items: [
      ['1', 'Question and criteria', 'Do they give population, intervention, comparator and outcome?'],
      ['2', 'Protocol', 'Were the methods fixed before the review began, and departures explained?'],
      ['3', 'Study designs', 'Do the authors explain why they included the designs they did?'],
      ['4', 'Search', 'Was the search comprehensive?'],
      ['5', 'Selection', 'Did two people select the studies?'],
      ['6', 'Extraction', 'Did two people extract the data?'],
      ['7', 'Excluded studies', 'Is there a list of excluded studies, with reasons?'],
      ['8', 'Included studies', 'Are they described in enough detail?'],
      ['9', 'Risk of bias', 'Was it assessed by a satisfactory method?'],
      ['10', 'Funding of the studies', 'Does the review say who funded the included studies?'],
      ['11', 'Meta-analysis', 'Were the results combined by suitable methods?'],
      ['12', 'Bias and the pooled result', 'Was the effect of risk of bias on the pooled result examined?'],
      ['13', 'Bias in the discussion', 'Was risk of bias taken into account when the results were interpreted?'],
      ['14', 'Heterogeneity', 'Was it explained and discussed?'],
      ['15', 'Publication bias', 'Was it investigated, and its likely effect discussed?'],
      ['16', 'Conflicts of interest', 'Do the authors declare theirs, with the funding of the review?'],
    ].map((r) => ({ ...item(r), critical: ['2', '4', '7', '9', '11', '13', '15'].includes(r[0]), ...(['2', '4', '7', '8', '9'].includes(r[0]) ? { levels: ['yes', 'partial', 'no'] } : ['11', '12', '15'].includes(r[0]) ? { levels: ['yes', 'no', 'na'], na: 'No meta-analysis' } : {}) })),
  },
  ...[
    ['jbi-rct', 'randomised trials', 'jbiRct', 'Barker and colleagues 2023', [
      ['1', 'Random assignment', 'Was the order of assignment truly random, such as by computer?'], ['2', 'Concealed assignment', 'Was the next assignment hidden from those who enrolled people?'],
      ['3', 'Groups alike at the start', 'Were the groups alike in what matters for the outcome?'], ['4', 'Participants blind', 'Were the participants unaware of their group?'],
      ['5', 'Providers blind', 'Were those who gave the treatment unaware of the group?'], ['6', 'Treated alike', 'Apart from the intervention, were the groups treated alike?'],
      ['7', 'Assessors blind', 'Were those who judged the outcome unaware of the group?'], ['8', 'Same measurement', 'Was the outcome measured in the same way in every group?'],
      ['9', 'Reliable measurement', 'Was the outcome measured reliably, by trained people with sound instruments?'], ['10', 'Follow-up', 'Was follow-up complete? If not, were losses described, compared between groups and dealt with?'],
      ['11', 'Analysed as assigned', 'Was everyone analysed in the group to which they were assigned?'], ['12', 'Statistics', 'Did the methods suit the data and the design?'],
      ['13', 'Trial design', 'If it was not a simple parallel trial (cluster, crossover), did its conduct and analysis allow for that?']]],
    ['jbi-qe', 'quasi-experimental studies', 'jbiQuasi', 'Barker and colleagues 2024', [
      ['1', 'Cause before effect', 'Is it clear that the intervention came before the outcome?'], ['2', 'Control group', 'Was there a group without the intervention?'],
      ['3', 'Similar groups', 'Were the people who were compared alike?'], ['4', 'Similar care', 'Apart from the intervention, did they receive similar care?'],
      ['5', 'Repeated measurement', 'Was the outcome measured several times, before and after the intervention?'], ['6', 'Same measurement', 'Was the outcome measured in the same way in those compared?'],
      ['7', 'Reliable measurement', 'Was the outcome measured reliably?'], ['8', 'Follow-up', 'Was follow-up complete? If not, were losses described, compared between groups and dealt with?'], ['9', 'Statistics', 'Did the methods suit the data and the design?']]],
    ['jbi-cs', 'analytical cross-sectional studies', 'jbiCross', 'Barker and colleagues 2026', [
      ['1', 'Inclusion criteria', 'Were the criteria for taking part clear, and set beforehand?'], ['2', 'Definition of the condition', 'If people were chosen for a condition, was it established by objective, standard criteria?'],
      ['3', 'Measurement of exposure', 'Was the exposure measured by a valid and reliable method?'], ['4', 'Measurement of outcome', 'Was the outcome measured by a valid and reliable method?'],
      ['5', 'Confounders identified', 'Do the authors name the likely confounders?'], ['6', 'Confounders dealt with', 'Do they say how the design or the analysis dealt with them?'],
      ['7', 'Statistics', 'Did the methods suit the data and the question?'], ['8', 'People and setting', 'Are the participants, the place and the period described in detail?']]],
    ['jbi-cc', 'case-control studies', 'jbiTools', 'JBI', [
      ['1', 'Comparable groups', 'Apart from the disease, were cases and controls alike, and from the same source population?'], ['2', 'Matching', 'Were cases and controls matched suitably?'],
      ['3', 'Same criteria', 'Were cases and controls identified by the same criteria?'], ['4', 'Measurement of exposure', 'Was the exposure measured by a standard, valid and reliable method?'],
      ['5', 'Same measurement', 'Was it measured in the same way in cases and controls?'], ['6', 'Confounders identified', 'Do the authors name the likely confounders?'],
      ['7', 'Confounders dealt with', 'Do they say how the design or the analysis dealt with them?'], ['8', 'Assessment of the disease', 'Was the disease established by a standard, valid and reliable method in both groups?'],
      ['9', 'Period of exposure', 'Was the period of exposure long enough to matter?'], ['10', 'Statistics', 'Did the methods suit the data and the design?']]],
    ['jbi-prev', 'prevalence studies', 'munn2015', 'Munn and colleagues 2015', [
      ['1', 'Sampling frame', 'Did the frame cover the population that the study speaks about?'], ['2', 'Sampling', 'Were people chosen in a suitable way, best at random?'],
      ['3', 'Sample size', 'Was the sample large enough for a precise estimate?'], ['4', 'People and setting', 'Are the participants and the setting described in detail?'],
      ['5', 'Coverage', 'Did all parts of the sample respond well enough, or are some subgroups thin?'], ['6', 'Valid identification', 'Was the condition identified by a valid method?'],
      ['7', 'Same measurement for all', 'Was it measured in the same standard, reliable way in everyone?'], ['8', 'Statistics', 'Are the numerator, the denominator and the confidence interval given, with weights where the sampling needs them?'],
      ['9', 'Response rate', 'Was the response rate adequate? If not, was it dealt with?']]],
    ['jbi-series', 'case series', 'jbiSeries', 'Munn and colleagues 2020', [
      ['1', 'Inclusion criteria', 'Were the criteria for inclusion clear?'], ['2', 'Reliable measurement', 'Was the condition measured in a standard, reliable way in everyone?'],
      ['3', 'Valid identification', 'Was the condition identified by valid methods in everyone?'], ['4', 'Consecutive cases', 'Were the cases consecutive?'],
      ['5', 'Complete inclusion', 'Were all eligible cases included?'], ['6', 'Demographics', 'Are the demographics of the participants reported clearly?'],
      ['7', 'Clinical information', 'Is their clinical information reported clearly?'], ['8', 'Outcomes', 'Are the outcomes or the results of follow-up reported clearly?'],
      ['9', 'Sites', 'Are the clinics or sites, and the people they serve, described?'], ['10', 'Statistics', 'Did the methods suit the data?']]],
    ['jbi-report', 'case reports', 'jbiTools', 'JBI', [
      ['1', 'Demographics', "Are the patient's demographic characteristics described clearly?"], ['2', 'History', 'Is the history clear, and set out as a timeline?'],
      ['3', 'Condition at presentation', 'Is the clinical condition at presentation described clearly?'], ['4', 'Tests', 'Are the diagnostic tests and their results described clearly?'],
      ['5', 'Treatment', 'Is the treatment described clearly?'], ['6', 'Condition afterwards', 'Is the clinical condition after treatment described clearly?'],
      ['7', 'Harms', 'Are adverse or unexpected events identified and described?'], ['8', 'Lessons', 'Does the report draw lessons for practice?']]],
    ['jbi-qual', 'qualitative research', 'jbiQual', 'Lockwood and colleagues 2015', [
      ['1', 'Philosophy and methodology', 'Does the stated philosophical position fit the methodology?'], ['2', 'Methodology and question', 'Does the methodology fit the question or objectives?'],
      ['3', 'Methodology and data', 'Does it fit the way the data were collected?'], ['4', 'Methodology and analysis', 'Does it fit the way the data were analysed and presented?'],
      ['5', 'Methodology and interpretation', 'Does it fit the way the results were interpreted?'], ['6', "The researcher's position", 'Do the researchers say where they stand, culturally or theoretically?'],
      ['7', 'Influence', "Is the researcher's influence on the study, and the study's on the researcher, discussed?"], ['8', "Participants' voices", 'Are the participants heard, for example in quotations?'],
      ['9', 'Ethics', 'Was the study approved by an ethics committee, or is it otherwise ethical?'], ['10', 'Conclusions', 'Do the conclusions follow from the data?']]],
  ].map(([id, what, ref, cite, rows]) => ({
    id, name: 'JBI checklist', variant: what, full: `the JBI critical appraisal checklist for ${what}`, cite, refs: [ref], site: ['jbi.global', 'https://jbi.global/critical-appraisal-tools'],
    kind: 'checklist', unit: ['study', 'studies'], levels: YN, rule: 'jbi',
    note: 'JBI gives no score and no cut-off. Agree beforehand what counts as a yes for each question, and which questions a study must meet.',
    items: rows.map(item),
  })),
];
export const toolById = (id) => TOOLS.find((t) => t.id === id) || null;
export const toolName = (t) => (t.variant ? `${t.name}: ${t.variant}` : t.name);

/** What is being appraised, with the tools for it; the first is the one to choose unless the review says otherwise. */
export const KINDS = [
  { id: 'rct', label: 'Randomised trial', tools: ['rob2', 'rob2-cluster', 'rob2-cross', 'jbi-rct'], why: 'RoB 2 is what Cochrane reviews use, with a version for cluster trials and one for crossover trials. The JBI checklist is quicker, for a journal club or a seminar.' },
  { id: 'nrsi', label: 'Study of an intervention without randomisation', tools: ['robins-i', 'jbi-qe'], why: 'ROBINS-I is for cohort-like comparisons. The JBI checklist also suits before-and-after studies.' },
  { id: 'cohort', label: 'Cohort study of an exposure', tools: ['robins-e', 'nos-cohort'], why: 'ROBINS-E looks at each kind of bias. The Newcastle-Ottawa Scale is quicker and still common, but its total hides where the problems are.' },
  { id: 'case-control', label: 'Case-control study', tools: ['nos-cc', 'jbi-cc'], why: 'Both are in common use; ROBINS-E does not cover this design yet.' },
  { id: 'cross-sectional', label: 'Cross-sectional study of an association', tools: ['jbi-cs'], why: 'JBI revised this checklist in 2026: the order of the questions has changed.' },
  { id: 'prevalence', label: 'Prevalence study', tools: ['jbi-prev'], why: 'The usual choice for reviews of prevalence.' },
  { id: 'accuracy', label: 'Diagnostic accuracy study', tools: ['quadas3', 'quadas2'], why: 'QUADAS-3 replaced QUADAS-2 in 2026.' },
  { id: 'prediction', label: 'Prediction model', tools: ['probast'], why: 'For models built by regression or machine learning.' },
  { id: 'review', label: 'Systematic review', tools: ['amstar2'], why: 'For reviews of interventions. It rates confidence in the results of the review.' },
  { id: 'qualitative', label: 'Qualitative study', tools: ['jbi-qual'], why: 'For interviews, focus groups and other qualitative designs.' },
  { id: 'case', label: 'Case report or case series', tools: ['jbi-report', 'jbi-series'], why: 'One checklist for a single case, one for a series.' },
];
export const kindOf = (toolId) => KINDS.find((k) => k.tools.includes(toolId)) || KINDS[0];

/* ------------------------------------------------ one study, all studies --- */

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const str = (x) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');
const has = (x) => str(x).trim() !== '';
export const levelsOf = (tool, it) => it.levels || tool.levels;
/** The answer to an item, or null if there is none that the tool allows. */
export const markOf = (tool, study, it) => { const m = obj(obj(study).marks)[it.id]; return levelsOf(tool, it).includes(m) ? m : null; };
export const labelOf = (it, level) => (level === 'na' && it?.na) || LEVELS[level]?.label || '';
/** A judgement in the key of a figure or a table. */
const keyOf = (tool, level) => LEVELS[level].key || labelOf(level === 'na' ? tool.items.find((x) => x.na) : null, level);

/** The overall judgement a tool's rule leads to: { level, text, note }, with level null while answers are missing or if the tool gives none. */
export function ruleOf(tool, study, fit = false) {
  const its = tool.items.filter((x) => !!x.fit === fit), marks = its.map((x) => markOf(tool, study, x)), left = marks.filter((m) => !m).length;
  const any = (l) => marks.includes(l), n = (l) => marks.filter((m) => m === l).length, all = left === 0;
  const out = (level, note = '') => ({ level, text: level ? LEVELS[level].label : '', note, left });
  if (!its.length || !tool.rule) return out(null);
  switch (tool.rule) {
    case 'rob2':
      if (any('high')) return out('high');
      if (!all) return out(null);
      return any('some') ? out('some', n('some') > 1 ? `Concerns in ${n('some')} domains: judge the result High if together they lower your confidence a good deal.` : '') : out('low');
    case 'worst': {
      const worst = marks.filter(Boolean).sort((a, b) => LEVELS[b].rank - LEVELS[a].rank)[0];
      if (worst === 'vhigh') return out('vhigh');
      if (!all) return out(null);
      return out(worst, n('high') > 1 ? `High risk in ${n('high')} domains: judge it Very high if that is what they add up to.` : '');
    }
    case 'robins-i':
      if (any('critical')) return out('critical');
      if (any('serious') && all) return out('serious', n('serious') > 1 ? `Serious risk in ${n('serious')} domains: judge it Critical if that is what they add up to.` : '');
      if (!all) return out(null);
      if (any('ni')) return out('ni', 'Information is missing for a domain. If that domain is not a key one, judge the result by the others.');
      return out(any('moderate') ? 'moderate' : 'low');
    case 'any-high': {
      const none = tool.levels[2];
      if (any('high')) return out('high');
      return all ? out(any(none) ? none : 'low') : out(null);
    }
    case 'stars': {
      const stars = marks.reduce((t, m) => t + (m ? Number(m.slice(-1)) : 0), 0);
      return { level: null, stars, text: all ? `${stars} of ${tool.max}` : '', note: '', left };
    }
    case 'amstar2': {
      if (!all) return out(null);
      const flaws = its.filter((x, i) => x.critical && marks[i] === 'no').length, weak = its.filter((x, i) => !x.critical && marks[i] === 'no').length;
      return { ...out(flaws > 1 ? 'ccritical' : flaws === 1 ? 'clow' : weak > 1 ? 'cmoderate' : 'chigh', `${flaws} critical flaw${flaws === 1 ? '' : 's'} and ${weak} other weakness${weak === 1 ? '' : 'es'}. A partial yes is not counted as either.`), flaws, weak };
    }
    default: { // JBI: no overall judgement, only how many questions are met
      const asked = marks.filter((m) => m && m !== 'na').length;
      return { level: null, yes: n('yes'), asked, text: all ? `${n('yes')} of ${asked}` : '', note: '', left };
    }
  }
}
/** The levels an overall judgement can take, for the reader who disagrees with the rule. */
export const overallLevels = (tool) => (tool.rule === 'amstar2' ? ['chigh', 'cmoderate', 'clow', 'ccritical'] : ['stars', 'jbi', null].includes(tool.rule) ? [] : tool.levels);
/** The overall judgement in force: the reader's own if one was given, or the rule's. */
export function overallOf(tool, study, fit = false) {
  const r = ruleOf(tool, study, fit), own = obj(study)[fit ? 'overallFit' : 'overall'];
  return overallLevels(tool).includes(own) ? { ...r, level: own, text: LEVELS[own].label, own: own !== r.level } : r;
}
export const nameOf = (study, i) => (has(obj(study).name) ? str(study.name).trim() : `Study ${i + 1}`);
export const studiesOf = (set) => (Array.isArray(obj(set).studies) ? set.studies.map(obj) : []);
export const isDone = (tool, study) => tool.items.every((x) => markOf(tool, study, x));

/** How the studies were judged on each item, and overall: [{ item, name, n: { level: count }, total }]. */
export function tally(tool, studies) {
  const row = (name, marks, it) => { const n = {}; for (const m of marks) if (m) n[m] = (n[m] || 0) + 1; return { item: it || null, name, n, total: marks.filter(Boolean).length }; };
  const rows = tool.items.map((x) => row(x.name, studies.map((s) => markOf(tool, s, x)), x));
  if (overallLevels(tool).length) {
    const main = tool.items.filter((x) => !x.fit).length;
    rows.splice(main, 0, row('Overall', studies.map((s) => overallOf(tool, s).level)));
    if (tool.items.some((x) => x.fit)) rows.push({ ...row('Overall applicability', studies.map((s) => overallOf(tool, s, true).level)), fit: true });
  }
  return rows;
}

const GOOD = ['low', 'yes', 'star1', 'star2'], SKIP = ['na'];
/** Whether a reader will want to know why: anything but a good judgement or "not applicable". */
export const needsReason = (level) => !!level && !GOOD.includes(level) && !SKIP.includes(level);
const plural = (n, [one, many]) => `${count(n)} ${n === 1 ? one : many}`;
const RISK = { low: 'at low risk of bias', some: 'raised some concerns', moderate: 'at moderate risk', high: 'at high risk', serious: 'at serious risk', vhigh: 'at very high risk', critical: 'at critical risk', unclear: 'at unclear risk', ni: 'gave too little information', ii: 'gave too little information' };

/** The overall judgement in words: "low risk of bias", "some concerns", "too little information to judge". */
export const overallWords = (tool, level) => (!level ? '' : tool.rule === 'amstar2' ? LEVELS[level].key.toLowerCase().replace('confidence', 'confidence in the results') : level === 'some' ? 'some concerns' : ['ni', 'ii'].includes(level) ? 'too little information to judge' : `${LEVELS[level].label.toLowerCase()} risk of bias`);
const fitWords = (level) => (['ni', 'ii'].includes(level) ? 'too little information to judge' : level === 'unclear' ? 'unclear' : `${LEVELS[level].label.toLowerCase()} concern`);

/** What a review can say it did, and found. The second is empty until at least two studies are complete. */
export function methodsText(tool) {
  const jbi = tool.rule === 'jbi';
  const cite = `${tool.full.replace(/\)$/, '')}${/\)$/.test(tool.full) ? '; ' : ' ('}${tool.cite}${tool.kind === 'stars' ? ' [INSERT: reference]' : ''})`;
  return `Two reviewers [INSERT: initials] judged each ${tool.unit[0]} on their own with ${cite}${tool.extra || ''}, and settled differences by [INSERT: discussion, or a third reviewer].${jbi ? ' No score or cut-off was used: [INSERT: how the appraisal was used, such as in a sensitivity analysis].' : tool.rule === 'amstar2' ? ' The seven items that its authors propose as critical were taken as critical [INSERT: or name yours].' : ''}`;
}
export function resultsText(tool, all) {
  const studies = all.filter((s) => isDone(tool, s)), N = studies.length;
  if (N < 2) return '';
  const parts = [], main = tool.items.filter((x) => !x.fit), listed = (xs) => andList(xs);
  const most = (rows, bad) => { const top = Math.max(...rows.map(bad)); return top > 0 ? { top, names: rows.filter((r) => bad(r) === top).map((r) => r.name[0].toLowerCase() + r.name.slice(1)) } : null; };
  const rows = tally(tool, studies), perItem = rows.filter((r) => r.item && !r.item.fit);
  const notGood = (r) => r.total - [...GOOD, ...SKIP, 'partial'].reduce((t, g) => t + (r.n[g] || 0), 0); // a partial yes is not an item that was not met
  if (tool.rule === 'stars') {
    const v = studies.map((s) => ruleOf(tool, s).stars).sort((a, b) => a - b), med = N % 2 ? v[(N - 1) / 2] : (v[N / 2 - 1] + v[N / 2]) / 2;
    parts.push(`The ${plural(N, tool.unit)} earned ${v[0] === v[N - 1] ? v[0] : `${v[0]} to ${v[N - 1]}`} of ${tool.max} stars (median ${fixed(med, med % 1 ? 1 : 0)}).`);
  } else if (tool.rule === 'jbi') {
    const full = main.filter((x) => studies.every((s) => ['yes', 'na'].includes(markOf(tool, s, x)))).length;
    parts.push(full ? `All ${plural(N, tool.unit)} met ${full === main.length ? 'every question' : `${full} of the ${main.length} questions`}.` : `No question was met by all ${plural(N, tool.unit)}.`);
  } else if (tool.rule === 'amstar2') {
    const o = rows.find((r) => r.name === 'Overall');
    parts.push(`Confidence in the results was ${listed(['chigh', 'cmoderate', 'clow', 'ccritical'].filter((l) => o.n[l]).map((l) => `${LEVELS[l].label.toLowerCase()} for ${count(o.n[l])}`))} of the ${plural(N, tool.unit)}.`);
  } else if (tool.rule) {
    const o = rows.find((r) => r.name === 'Overall'), seen = tool.levels.filter((l) => o.n[l]);
    parts.push(`Of ${plural(N, tool.unit)}, ${listed(seen.map((l, i) => `${count(o.n[l])} ${/^(raised|gave)/.test(RISK[l]) ? '' : o.n[l] === 1 ? 'was ' : 'were '}${RISK[l]}${i ? '' : ' overall'}`))}.`);
  } else {
    const clear = studies.filter((s) => main.every((x) => markOf(tool, s, x) === 'low')).length;
    parts.push(`Of ${plural(N, tool.unit)}, ${count(clear)} ${clear === 1 ? 'was' : 'were'} at low risk of bias in every domain and ${count(N - clear)} at risk in at least one.`);
  }
  const w = most(perItem, notGood);
  if (w && w.names.length <= 3) {
    const many = w.names.length > 1, tail = `(${w.top} of ${N}${many ? ' each' : ''})`;
    parts.push(tool.kind === 'domains' ? `The domain${many ? 's' : ''} with the most concerns ${many ? 'were' : 'was'} ${listed(w.names)} ${tail}.`
      : `The ${tool.rule === 'jbi' ? 'question' : 'item'}${many ? 's' : ''} most often not met ${many ? 'were' : 'was'} ${listed(w.names.map((x) => `"${x}"`))} ${tail}.`);
  }
  if (tool.items.some((x) => x.fit)) {
    const fits = studies.filter((s) => tool.items.filter((x) => x.fit).every((x) => markOf(tool, s, x) === 'low')).length;
    parts.push(`Applicability was of low concern in ${fits} of ${N}.`);
  }
  return parts.join(' ');
}

/** The first sentence of the results: how the studies were judged overall. */
export const headline = (tool, studies) => { const t = resultsText(tool, studies), at = t.indexOf('. '); return at < 0 ? t : t.slice(0, at + 1); };

/* ------------------------------------- tables of judgements, two reviewers --- */

const plain = (t) => str(t).trim().toLowerCase().replace(/[\u2212\u2013]/g, '-').replace(/\s+/g, ' ');
const SAME = { 'some concern': 'some', unclear: 'unclear', 'no info': 'ni', 'n/a': 'na', 'very high': 'vhigh', 'partially yes': 'partial', py: 'partial', 'can\u2019t tell': 'unclear', "can't tell": 'unclear' };
/** A judgement written as a word, its first letters, or its mark; null if the tool has no such judgement for the item. */
export function readLevel(tool, it, text) {
  const t = plain(text), own = levelsOf(tool, it);
  if (!t) return null;
  if (tool.kind === 'stars') { const n = /^[*\u2605\u2b50]+$/.test(t) ? t.length : /^\d$/.test(t) ? Number(t) : { 'no star': 0, 'one star': 1, 'two stars': 2 }[t]; return own.includes(`star${n}`) ? `star${n}` : null; }
  const by = own.find((l) => plain(labelOf(it, l)) === t || l === t) || (own.includes(SAME[t]) ? SAME[t] : null) || own.find((l) => plain(LEVELS[l].mark) === t || (LEVELS[l].mark === '\u00d7' && t === 'x'));
  if (by) return by;
  const starts = own.filter((l) => plain(labelOf(it, l)).startsWith(t));
  return starts.length === 1 ? starts[0] : t === 'n' && own.includes('no') ? 'no' : null;
}
const colName = (t) => plain(t).replace(/^(domain|question|item|star|d|q)[\s.:]*(?=a?\d|s$)/, '').replace(/[.:]$/, ''), idOf = (x) => x.id.toLowerCase();
/** Studies from pasted text: a name on each line, or a table with the judgements in the order of the tool or under its own headings. Returns { studies, unread } with the cells that could not be read. */
export function readTable(tool, text) {
  if (!has(text)) return { studies: [], unread: [] };
  const rows = (/\t/.test(text) ? parseDelimited(text, '\t') : /[;,|]/.test(text) && text.split(/\r?\n/).some((l) => { const c = l.split(/[;,|]/); return c.length > 2 && tool.items.some((x, i) => c[i + 1] !== undefined && readLevel(tool, x, c[i + 1])); }) ? parseDelimited(text) : { rows: text.split(/\r?\n/).map((l) => [l.trim()]).filter((r) => r[0]) }).rows;
  const find = (c) => tool.items.findIndex((x) => idOf(x) === colName(c) || plain(x.name) === plain(c)), first = rows[0] || [];
  const titled = /^(stud(y|ies)|(first )?authors?|names?|trials?|study id|id)?$/i.test(str(first[0]).trim()); // a row of numbers can be the numbers of the items, or stars
  const head = first.length > 1 && first.slice(1).some((c) => find(c) >= 0) && (titled || !first.slice(1).some((c, i) => tool.items[i] && readLevel(tool, tool.items[i], c))), only = first.length === 1 && titled;
  /* With headings, a column is read under its own item (applicability items share names with the domains, so the first match is taken once). */
  const taken = new Set(), map = head ? first.slice(1).map((c) => { const id = colName(c); let i = tool.items.findIndex((x, k) => !taken.has(k) && idOf(x) === id); if (i < 0) i = tool.items.findIndex((x, k) => !taken.has(k) && plain(x.name) === plain(c)); if (i >= 0) taken.add(i); return i; }) : tool.items.map((_, i) => i);
  const unread = [], studies = rows.slice(head || only ? 1 : 0).filter((r) => has(r[0])).map((r) => {
    const marks = {};
    map.forEach((i, c) => { const cell = r[c + 1]; if (i < 0 || !has(cell)) return; const l = readLevel(tool, tool.items[i], cell); if (l) marks[tool.items[i].id] = l; else unread.push(`${r[0]}: ${cell}`); });
    return { name: r[0].trim(), marks, notes: {} };
  });
  return { studies, unread };
}
/** The judgements as a table to send to the other reviewer, or to open in Excel. */
export const judgementsText = (tool, studies) => [['Study', ...tool.items.map((x) => x.id)], ...studies.map((s, i) => [nameOf(s, i), ...tool.items.map((x) => { const m = markOf(tool, s, x); return m ? labelOf(x, m) : ''; })])].map((r) => r.join('\t')).join('\n');

const match = (t) => plain(t).replace(/[^a-z0-9]+/g, '');
/** Two reviewers side by side: { pairs, same, kappa, differ: [{ at, study, item, mine, theirs }], missing: names they did not judge, extra: names only they have }. */
export function compare(tool, mine, theirs) {
  const other = new Map(theirs.map((s, i) => [match(nameOf(s, i)), s])), seen = new Set(), missing = [], differ = [], cells = [];
  mine.forEach((s, at) => {
    const key = match(nameOf(s, at)), o = other.get(key);
    if (!o) { missing.push(nameOf(s, at)); return; }
    seen.add(key);
    for (const it of tool.items) {
      const a = markOf(tool, s, it), b = markOf(tool, o, it);
      if (!a || !b) continue;
      cells.push([a, b]); if (a !== b) differ.push({ at, study: nameOf(s, at), item: it, mine: a, theirs: b });
    }
  });
  const levels = [...new Set(cells.flat())], table = levels.map((a) => levels.map((b) => cells.filter(([x, y]) => x === a && y === b).length)), k = cells.length && levels.length > 1 ? cohenKappa(table).kappa : NaN;
  return { pairs: cells.length, same: cells.length - differ.length, kappa: k, differ, missing, extra: theirs.map(nameOf).filter((n) => !seen.has(match(n))) };
}
/** The overall judgement of every study in all sets, by name, for a subgroup analysis: a function from a name to "High risk of bias", or ''. */
export function riskByName(sets) {
  const by = new Map();
  for (const t of TOOLS.filter((x) => x.kind === 'domains' && x.rule)) studiesOf(obj(sets)[t.id]).forEach((s) => { const l = overallOf(t, s).level, k = match(s.name); if (l && k && !by.has(k)) by.set(k, overallWords(t, l).replace(/^./, (c) => c.toUpperCase())); });
  return (name) => by.get(match(name)) || '';
}
/** The agreement before discussion, for the methods or the results. */
export const agreementText = (a) => (!a || !(a.pairs > 0) ? '' : `Before discussion the two reviewers agreed on ${count(a.same)} of ${count(a.pairs)} judgements (${fixed((100 * a.same) / a.pairs, 0)}%${Number.isFinite(a.kappa) ? `; \u03ba = ${fixed(a.kappa, 2)}` : ''}).`);

/* -------------------------------------------------------------- figures --- */

const GREY = { 0: '#fff', 1: '#D9D9D9', 3: '#7F7F7F', 4: '#262626', none: '#fff' };
const COLOUR = { 0: '#6CC08B', 1: '#F6D55C', 3: '#E0665A', 4: '#8E2A2A', none: '#C9D6E3' };
const paint = (level, colour) => { const t = LEVELS[level].tone, set = colour ? COLOUR : GREY; return { fill: set[t === null ? 'none' : t], ink: t === 4 || (t === 3 && !colour) ? '#fff' : '#000', dash: t === null }; };
const say = (x, y, t, extra = '') => `<text x="${x}" y="${y}"${extra}>${svgEsc(t)}</text>`;
const open = (w, h, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Arial, Helvetica, sans-serif" font-size="${FONT}" fill="#000" role="img"><title>${svgEsc(label)}</title><rect width="${w}" height="${h}" fill="#fff"/>`;
const disc = (cx, cy, level, colour, r = 12) => { const p = paint(level, colour); return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.fill}" stroke="#000"${p.dash ? ' stroke-dasharray="3 2"' : ''}/>${say(cx, cy + (LEVELS[level].mark === 'NA' ? 3.5 : 5), LEVELS[level].mark, ` text-anchor="middle" font-weight="700" fill="${p.ink}"${LEVELS[level].mark === 'NA' ? ' font-size="10"' : ' font-size="15"'}`)}`; };
/** The judgements in use, from good to bad: what the key of a figure needs, and the order of its bars. */
const ORDER = ['low', 'some', 'moderate', 'high', 'serious', 'vhigh', 'critical', 'star2', 'star1', 'star0', 'yes', 'partial', 'no', 'unclear', 'ni', 'ii', 'na', 'chigh', 'cmoderate', 'clow', 'ccritical'];
const used = (tool, studies) => { const rows = tally(tool, studies); return ORDER.filter((l) => rows.some((r) => r.n[l])); };

/** The judgements of every study: a row for each study, a column for each domain or question. */
export function trafficSvg(tool, studies, { colour = false } = {}) {
  if (!studies.some((s) => tool.items.some((x) => markOf(tool, s, x)))) return '';
  const COL = 38, ROW = 34, X0 = 14, names = studies.map((s, i) => wrap(nameOf(s, i), 230)), nameW = Math.min(230, Math.max(90, ...names.flat().map((l) => textWidth(l.t) + 18)));
  const main = tool.items.filter((x) => !x.fit), fit = tool.items.filter((x) => x.fit), hasAll = overallLevels(tool).length > 0, text = ['stars', 'jbi'].includes(tool.rule);
  const cols = [...main.map((x) => ({ x, head: x.id })), ...(hasAll ? [{ all: true, head: 'Overall', w: 62 }] : text ? [{ text: true, head: tool.rule === 'stars' ? 'Stars' : 'Met', w: 62 }] : []),
    ...fit.map((x, i) => ({ x, head: x.id.slice(1), gap: i === 0 ? 22 : 0 })), ...(fit.length && hasAll ? [{ all: true, fit: true, head: 'Overall', w: 62 }] : [])];
  let x = X0 + nameW; for (const c of cols) { x += c.gap || 0; c.w = c.w || COL; c.at = x + c.w / 2; x += c.w; }
  const gridW = x + 14, keyRows = [...main, ...fit].map((it) => `${it.fit ? it.id.slice(1) : it.id}  ${it.name}`), top = fit.length ? 46 : 28;
  const levels = used(tool, studies);
  // The key: the names of the domains, in as many columns as fit, then the judgements.
  const perCol = main.length > 8 ? Math.ceil(main.length / 2) : main.length, half = Math.max(...main.map((it) => textWidth(`${it.id}  ${it.name}`))) + 24;
  const W = Math.max(gridW, X0 * 2 + half * (main.length > 8 ? 2 : 1), 360), rowsH = names.map((l) => Math.max(ROW, l.length * LINE + 10));
  const out = []; let y = top;
  if (fit.length) { const a = cols.filter((c) => !(c.fit || c.x?.fit)), b = cols.filter((c) => c.fit || c.x?.fit); for (const [g, t] of [[a, 'Risk of bias'], [b, 'Applicability']]) out.push(say((g[0].at - g[0].w / 2 + g[g.length - 1].at + g[g.length - 1].w / 2) / 2, 18, t, ' text-anchor="middle" font-weight="700"')); }
  cols.forEach((c) => out.push(say(c.at, top - 8, c.head, ' text-anchor="middle" font-weight="700"')));
  studies.forEach((s, i) => {
    const h = rowsH[i], mid = y + h / 2;
    out.push(`<line x1="${X0}" y1="${y}" x2="${gridW - 14}" y2="${y}" stroke="#BFBFBF"/>`);
    names[i].forEach((l, k) => out.push(say(X0, mid + 5 + (k - (names[i].length - 1) / 2) * LINE, l.t)));
    for (const c of cols) {
      const level = c.all ? overallOf(tool, s, !!c.fit).level : c.text ? null : markOf(tool, s, c.x);
      if (level) out.push(disc(c.at, mid, level, colour)); else if (c.text) out.push(say(c.at, mid + 5, ruleOf(tool, s).text, ' text-anchor="middle"'));
    }
    y += h;
  });
  out.push(`<line x1="${X0}" y1="${y}" x2="${gridW - 14}" y2="${y}" stroke="#BFBFBF"/>`);
  y += 24;
  main.forEach((it, i) => out.push(say(X0 + (i >= perCol ? half : 0), y + (i % perCol) * LINE, keyRows[i])));
  y += perCol * LINE + (fit.length ? 0 : 0);
  if (fit.length) { out.push(say(X0, y, `Applicability: ${fit.map((it) => `${it.id.slice(1)} ${it.name}`).join('; ')}`)); y += LINE; }
  y += 14;
  let kx = X0;
  for (const l of levels) { const t = keyOf(tool, l), w = 34 + textWidth(t); if (kx + w > W - X0 && kx > X0) { kx = X0; y += 30; } out.push(disc(kx + 11, y, l, colour, 10), say(kx + 27, y + 5, t)); kx += w + 14; }
  return `${open(Math.ceil(W), Math.ceil(y + 24), `${toolName(tool)}: judgements for ${studies.length} ${tool.unit[studies.length === 1 ? 0 : 1]}`)}${out.join('')}</svg>`;
}

/** The share of studies with each judgement: a bar for each domain or question. */
export function barsSvg(tool, studies, { colour = false } = {}) {
  const rows = tally(tool, studies).filter((r) => r.total);
  if (!rows.length) return '';
  const X0 = 14, nameW = 236, barW = 330, H = 22, levels = used(tool, studies), out = []; let y = 16;
  const label = (r) => (r.item ? `${r.item.fit ? 'Applicability: ' : ''}${r.item.fit ? r.item.name[0].toLowerCase() + r.item.name.slice(1) : r.item.name}` : r.name);
  for (const r of rows) {
    const lines = wrap(label(r), nameW, r.item ? 1 : 1.08), h = Math.max(H, lines.length * LINE) + 10, mid = y + h / 2 - 2;
    lines.forEach((l, k) => out.push(say(X0, mid + 5 + (k - (lines.length - 1) / 2) * LINE, l.t, r.item ? '' : ' font-weight="700"')));
    let x = X0 + nameW;
    for (const l of levels) {
      if (!r.n[l]) continue;
      const w = (barW * r.n[l]) / r.total, p = paint(l, colour);
      out.push(`<rect x="${x.toFixed(1)}" y="${(mid - H / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${H}" fill="${p.fill}" stroke="#000"/>`);
      if (p.dash) out.push(`<rect x="${x.toFixed(1)}" y="${(mid - H / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${H}" fill="url(#robh)"/>`);
      if (w > 20) out.push(say((x + w / 2).toFixed(1), (mid + 5).toFixed(1), String(r.n[l]), ` text-anchor="middle" fill="${p.ink}"`));
      x += w;
    }
    y += h;
  }
  y += 6;
  for (const t of [0, 25, 50, 75, 100]) { const x = X0 + nameW + (barW * t) / 100; out.push(`<line x1="${x}" y1="${y - 6}" x2="${x}" y2="${y}" stroke="#000"/>`, say(x, y + 14, `${t}%`, ' text-anchor="middle" font-size="11"')); }
  y += 40;
  let kx = X0; const W = X0 + nameW + barW + 24;
  for (const l of levels) {
    const t = keyOf(tool, l), w = 28 + textWidth(t), p = paint(l, colour);
    if (kx + w > W - X0 && kx > X0) { kx = X0; y += 24; }
    out.push(`<rect x="${kx}" y="${y - 11}" width="18" height="14" fill="${p.fill}" stroke="#000"/>${p.dash ? `<rect x="${kx}" y="${y - 11}" width="18" height="14" fill="url(#robh)"/>` : ''}`, say(kx + 25, y + 1, t)); kx += w + 16;
  }
  return `${open(W, Math.ceil(y + 18), `${toolName(tool)}: share of ${tool.unit[1]} with each judgement`)}<defs><pattern id="robh" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#7F7F7F" stroke-width="1.4"/></pattern></defs>${out.join('')}</svg>`;
}

/* ----------------------------------------------------------- Word file --- */

/** One study as a filled form. */
export function studyBlocks(tool, study, i = 0, { credit = '' } = {}) {
  const o = overallOf(tool, study), f = overallOf(tool, study, true), notes = obj(study.notes);
  return [
    { kind: 'title', text: `Appraisal of ${nameOf(study, i)}` },
    { kind: 'p', text: `Tool: ${tool.full}.` },
    { kind: 'table', columns: [tool.kind === 'domains' ? 'Domain' : 'Question', 'Judgement', 'Reasons, with the page'], widths: [3, 1.2, 3], rows: tool.items.map((x) => {
      const m = markOf(tool, study, x);
      return [{ lead: `${x.fit ? 'Applicability: ' : `${x.id}. `}${x.name}`, text: x.look.join(' ') }, m ? labelOf(x, m) : '[INSERT: judgement]', has(notes[x.id]) ? str(notes[x.id]).trim() : needsReason(m) || !m ? '[INSERT: reason and page]' : ''];
    }) },
    ...(o.level ? [{ kind: 'p', text: `Overall: ${overallWords(tool, o.level)}.${f.level ? ` Applicability: ${fitWords(f.level)}.` : ''}` }] : o.text ? [{ kind: 'p', text: tool.rule === 'stars' ? `Stars: ${o.text}.` : `Questions met: ${o.text}.` }] : []),
    { kind: 'p', text: `The questions are in our words; the official form is at ${tool.site ? tool.site[1] : 'the website of the Ottawa Hospital Research Institute'}. ${credit}` },
  ];
}
/** All studies: what was done, what was found, the judgements and the reasons. */
export function appraisalBlocks(tool, studies, { title = '', credit = '', agreement = '' } = {}) {
  const main = tool.items.filter((x) => !x.fit), fit = tool.items.filter((x) => x.fit), over = overallLevels(tool).length > 0, text = ['stars', 'jbi'].includes(tool.rule), levels = used(tool, studies);
  const mark = (level) => (level ? LEVELS[level].mark : ''), found = resultsText(tool, studies);
  const cols = [...main.map((x) => x.id), ...(over ? ['Overall'] : text ? [tool.rule === 'stars' ? 'Stars' : 'Met'] : [])];
  const reasons = studies.flatMap((s, i) => tool.items.map((x) => [s, i, x, markOf(tool, s, x)])).filter(([s, , x, m]) => has(obj(s.notes)[x.id]) || needsReason(m));
  return [
    { kind: 'title', text: tool.kind === 'domains' ? 'Risk of Bias' : 'Critical Appraisal' },
    ...(has(title) ? [{ kind: 'p', text: `Review: ${title.trim()}`, bold: true }] : []),
    { kind: 'h2', text: 'For the Methods' }, { kind: 'p', text: methodsText(tool) }, ...(has(agreement) ? [{ kind: 'p', text: agreement }] : []),
    ...(found ? [{ kind: 'h2', text: 'For the Results' }, { kind: 'p', text: `${found} [INSERT: Table and Figure numbers]` }] : []),
    { kind: 'h2', text: 'The Judgements' },
    { kind: 'table', small: cols.length > 9, columns: ['Study', ...cols], widths: cols.length > 9 ? [Math.max(20, 96.4 - 8.6 - 3.5 * main.length), ...main.map(() => 3.5), ...cols.slice(main.length).map(() => 8.6)] : [3, ...cols.map((c) => (c.length > 2 ? 1.25 : 0.6))], rows: studies.map((s, i) => [nameOf(s, i), ...main.map((x) => mark(markOf(tool, s, x))), ...(over ? [overallOf(tool, s).text] : text ? [ruleOf(tool, s).text] : [])]) },
    { kind: 'p', text: `${main.map((x) => `${x.id} ${x.name}`).join('; ')}. ${levels.map((l) => `${LEVELS[l].mark} ${keyOf(tool, l).toLowerCase()}`).join('; ')}.` },
    ...(fit.length ? [{ kind: 'h2', text: 'Concerns About Applicability' }, { kind: 'table', columns: ['Study', ...fit.map((x) => x.name), ...(over ? ['Overall'] : [])], widths: [3, ...fit.map(() => 1.6), ...(over ? [1.4] : [])], rows: studies.map((s, i) => [nameOf(s, i), ...fit.map((x) => { const m = markOf(tool, s, x); return m ? LEVELS[m].label : ''; }), ...(over ? [overallOf(tool, s, true).text] : [])]) }] : []),
    ...(reasons.length ? [{ kind: 'h2', text: 'Reasons' }, { kind: 'table', columns: ['Study', tool.kind === 'domains' ? 'Domain' : 'Question', 'Judgement', 'Reason'], widths: [2, 2.2, 1.3, 3.6], rows: reasons.map(([s, i, x, m]) => [nameOf(s, i), `${x.fit ? 'Applicability: ' : `${x.id}. `}${x.name}`, m ? labelOf(x, m) : '', has(obj(s.notes)[x.id]) ? str(obj(s.notes)[x.id]).trim() : '[INSERT: reason and page]']) }] : []),
    { kind: 'p', text: `Tool: ${tool.full}. ${credit}` },
  ];
}

/* A made-up set of trials, for trying the tool. */
export const APPRAISAL_EXAMPLE = {
  tool: 'rob2',
  studies: [
    ['Trial A 2019', 'low', 'low', 'low', 'low', 'low'], ['Trial B 2020', 'low', 'some', 'low', 'low', 'some'], ['Trial C 2021', 'some', 'low', 'low', 'some', 'some'],
    ['Trial D 2022', 'low', 'some', 'high', 'low', 'low'], ['Trial E 2023', 'low', 'low', 'low', 'low', 'some'], ['Trial F 2025', 'high', 'some', 'low', 'high', 'some'],
  ].map(([name, ...m]) => ({ name, marks: Object.fromEntries(m.map((v, i) => [String(i + 1), v])), notes: name === 'Trial D 2022' ? { 3: 'Outcome missing for 31% in one group and 12% in the other; the reasons differ (page 6).' } : {} })),
};
