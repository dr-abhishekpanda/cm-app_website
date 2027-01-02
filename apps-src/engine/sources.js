/* Where data on the health of India come from: who collects them, the latest edition, the smallest area for which they speak, and what to
 * watch out for; and how many births, pregnancies and deaths to expect in a population. No DOM here.
 *
 * The editions age. They were all looked up on the day in CHECKED; look them up again before each release, and change the day. */
import { normal } from './dist.js';

export const CHECKED = '2 January 2027';

/** From the whole country to a village: a source that reaches one level speaks for those before it as well. */
export const LEVELS = [{ id: 'india', label: 'India' }, { id: 'state', label: 'State' }, { id: 'district', label: 'District' }, { id: 'local', label: 'Block, health centre or village' }];
const rank = (id) => LEVELS.findIndex((l) => l.id === id);

export const KINDS = {
  census: 'A count of everybody', registration: 'Registration by law', panel: 'A sample followed all year round', survey: 'A survey of households', reports: 'Reports of health centres and programmes',
  surveillance: 'Surveillance of diseases', registry: 'A register of patients', estimate: 'An estimate from other sources',
};

/** level: the smallest area; latest: the newest edition on the day in CHECKED; cite: the reference, in the style of Vancouver; refs: keys of modules/refs.js. */
export const SOURCES = [
  {
    id: 'census', short: 'Census', name: 'Census of India', by: 'Registrar General and Census Commissioner, Ministry of Home Affairs', kind: 'census', level: 'local',
    gives: 'Everybody, by age, sex, place, schooling and work, with their houses, water and toilets.',
    latest: '2011. The next count of the people ends on 28 February 2027, for the state of 1 March 2027; its results will follow.',
    watch: ['The last results are of 2011. Numbers of people from it are too small in most places today, and rates worked out with them too high.', 'It asks nothing about illness.'],
    url: 'https://censusindia.gov.in', cite: 'Office of the Registrar General and Census Commissioner, India. Census of India 2011. New Delhi: Ministry of Home Affairs, Government of India.',
  },
  {
    id: 'projections', short: 'Projections', name: 'Population Projections, 2011 to 2036', by: 'Technical Group of the National Commission on Population, Ministry of Health and Family Welfare', kind: 'estimate', level: 'state',
    gives: 'The number of people in India and in each State for every year up to 2036, by sex and age.',
    latest: 'July 2020, from the Census of 2011.',
    watch: ['There are none for districts. Offices let a district grow as its State does, and the error grows with it.', 'No count since 2011 has corrected them.'],
    url: 'https://mohfw.gov.in', cite: 'National Commission on Population. Population projections for India and States 2011-2036: report of the Technical Group on Population Projections. New Delhi: Ministry of Health and Family Welfare; July 2020.',
  },
  {
    id: 'srs', short: 'SRS', name: 'Sample Registration System', by: 'Registrar General and Census Commissioner, Ministry of Home Affairs', kind: 'panel', level: 'state',
    gives: 'Birth, death and fertility rates, and deaths of newborns, infants, children under five and mothers.', size: '8,839 villages and urban blocks with about 90 lakh people',
    latest: 'Statistical Report 2024, May 2026. Maternal mortality: 2022 to 2024, taken together.',
    watch: ['Nothing for districts.', 'It follows less than 1% of the people. A point up or down from one year to the next can be chance, above all in small States.', 'Maternal deaths are few, so three years are put together.'],
    url: 'https://censusindia.gov.in', cite: 'Office of the Registrar General and Census Commissioner, India. SRS statistical report 2024. New Delhi: Ministry of Home Affairs; May 2026.', refs: ['raoGupta2020'],
  },
  {
    id: 'crs', short: 'CRS', name: 'Civil Registration System', by: 'Registrar General, with the Chief Registrar of each State', kind: 'registration', level: 'district',
    gives: 'Every birth, death and stillbirth that was registered.', size: '89.4 lakh deaths in 2024',
    latest: 'Report for 2024, 1 July 2026.',
    watch: ['Not everybody is registered. In NFHS-5 the share of deaths registered ran from below 40% in some States to all in others, and deaths of children are missed most.', 'An event is registered where it happens: a town with a large hospital also registers the deaths of its neighbours.'],
    url: 'https://dc.crsorgi.gov.in', cite: 'Office of the Registrar General and Census Commissioner, India. Report on vital statistics of India based on the Civil Registration System 2024. New Delhi: Ministry of Home Affairs; July 2026.', refs: ['raoGupta2020', 'bhattacharya2026'],
  },
  {
    id: 'mccd', short: 'MCCD', name: 'Medical Certification of Cause of Death', by: 'Registrar General, with the Chief Registrar of each State', kind: 'registration', level: 'state',
    gives: 'The cause of death as a doctor wrote it, by ICD-10 group, age and sex.', size: '20.7 lakh deaths in 2024: 23.1% of those registered',
    latest: 'Report for 2024, in 2026.',
    watch: ['Three of four registered deaths have no certificate. Those that have one are mostly deaths in hospitals.', 'Certificates are as good as the doctor who fills them in.'],
    url: 'https://dc.crsorgi.gov.in', cite: 'Office of the Registrar General and Census Commissioner, India. Report on medical certification of cause of death 2024. New Delhi: Ministry of Home Affairs; 2026.', refs: ['raoGupta2020'],
  },
  {
    id: 'cod', short: 'SRS causes of death', name: 'Causes of Death in the Sample Registration System', by: 'Registrar General and Census Commissioner', kind: 'panel', level: 'india',
    gives: 'The causes of all deaths in the sample, at home or in hospital, from an interview with the family (verbal autopsy).',
    latest: 'Report for 2021 to 2023, September 2025.',
    watch: ['The cause rests on what the family remembers. It is sound for broad groups, such as injuries or diseases of the heart, and less so for single diseases.', 'For India and its regions, not for a State.'],
    url: 'https://censusindia.gov.in', cite: 'Office of the Registrar General and Census Commissioner, India. Report on causes of death in India 2021-2023. New Delhi: Ministry of Home Affairs; September 2025.',
  },
  {
    id: 'nfhs', short: 'NFHS', name: 'National Family Health Survey', by: 'Ministry of Health and Family Welfare, with the IIPS in Mumbai', kind: 'survey', level: 'district',
    gives: 'Fertility, family planning, care in pregnancy and at birth, immunisation, growth of children, blood pressure, blood sugar, tobacco and alcohol.', size: '6.79 lakh households in 715 districts',
    latest: 'NFHS-6, May 2023 to December 2024. Fact sheets for India and the States 29 May 2026, for districts 20 and 21 August 2026. Without Manipur.',
    watch: ['The fact sheets of NFHS-6 have no anaemia, no infant mortality and no sex ratio at birth. For these NFHS-5 (2019 to 2021) is the last round.', 'A district has about 950 households in the sample, and each question concerns only some of them. A difference between two rounds can be chance.'],
    url: 'https://www.nfhsiips.in', cite: 'International Institute for Population Sciences. National Family Health Survey (NFHS-6), 2023-24: fact sheets, India and States/UTs. Mumbai: IIPS; May 2026.', refs: ['dandona2016'],
  },
  {
    id: 'nss', short: 'NSS', name: 'National Sample Survey: Health', by: 'National Statistics Office, Ministry of Statistics and Programme Implementation', kind: 'survey', level: 'state',
    gives: 'Illness in the last 15 days, stays in hospital, where people went and what they paid.', size: '1,39,732 households',
    latest: '80th round, January to December 2025, published in April 2026.',
    watch: ['Illness is what people report. Where care is near and people know more, they report more of it, not less.', 'A few large bills pull the mean cost up. For a stay in hospital it was Rs 34,064 and the median Rs 11,285: quote the median.'],
    url: 'https://mospi.gov.in', cite: 'National Statistics Office. Household social consumption: health, NSS 80th round (January to December 2025). New Delhi: Ministry of Statistics and Programme Implementation; April 2026.', refs: ['sen2002'],
  },
  {
    id: 'nnms', short: 'NNMS', name: 'National NCD Monitoring Survey', by: 'ICMR-NCDIR, Bengaluru', kind: 'survey', level: 'india',
    gives: 'Tobacco, alcohol, diet, salt, activity, blood pressure and blood sugar, and how many are treated.', size: '10,659 adults of 18 to 69 years',
    latest: '2017-18, the only round we found.',
    watch: ['For India only, in town and village. Nothing for a State.'],
    url: 'https://ncdirindia.org', cite: 'Indian Council of Medical Research, National Centre for Disease Informatics and Research. National Noncommunicable Disease Monitoring Survey (NNMS) 2017-18. Bengaluru: ICMR-NCDIR.', refs: ['mathur2021', 'amarchand2023'],
  },
  {
    id: 'lasi', short: 'LASI', name: 'Longitudinal Ageing Study in India', by: 'IIPS with Harvard and the University of Southern California, for the Ministry of Health and Family Welfare', kind: 'survey', level: 'state',
    gives: 'Health, memory, work, money and family of people aged 45 and over, the same people again and again.',
    latest: 'Wave 1, 2017-18. Wave 2 is under way.',
    watch: ['One wave is a cross-section. What ageing does shows only when the second is out.'],
    url: 'https://www.iipsindia.ac.in/lasi', cite: 'International Institute for Population Sciences. Longitudinal Ageing Study in India (LASI) wave 1, 2017-18: India report. Mumbai: IIPS; 2020.', refs: ['perianayagam2022'],
  },
  {
    id: 'gats', short: 'GATS', name: 'Global Adult Tobacco Survey', by: 'Ministry of Health and Family Welfare, with the TISS in Mumbai', kind: 'survey', level: 'state',
    gives: 'Smoking and smokeless tobacco, giving up, smoke at home and at work.', size: '74,037 people aged 15 and over',
    latest: 'GATS 2, 2016-17; we found no third round.',
    watch: ['Ten years old. NFHS asks about tobacco as well, but in another way: do not join the two into one trend.'],
    url: 'https://ntcp.mohfw.gov.in', cite: 'Tata Institute of Social Sciences, Ministry of Health and Family Welfare. Global Adult Tobacco Survey GATS 2 India 2016-17. New Delhi: Government of India.',
  },
  {
    id: 'cnns', short: 'CNNS', name: 'Comprehensive National Nutrition Survey', by: 'Ministry of Health and Family Welfare, with UNICEF and the Population Council', kind: 'survey', level: 'state',
    gives: 'Growth, anaemia, vitamins and minerals of children and adolescents up to 19 years.',
    latest: '2016 to 2018, the only round we found.',
    watch: ['Haemoglobin was measured in blood from a vein. The other national surveys take a drop from a finger, so their figures for anaemia cannot be set beside these.'],
    url: 'https://nhm.gov.in', cite: 'Ministry of Health and Family Welfare, UNICEF, Population Council. Comprehensive National Nutrition Survey (CNNS) national report. New Delhi: Government of India; 2019.', refs: ['rai2023'],
  },
  {
    id: 'hmis', short: 'HMIS', name: 'Health Management Information System', by: 'Ministry of Health and Family Welfare', kind: 'reports', level: 'local',
    gives: 'Care in pregnancy, births, immunisation, family planning, out-patients and tests, centre by centre and month by month.', size: 'About 2.2 lakh centres and hospitals',
    latest: 'Every month.',
    watch: ['It counts services, not people: a woman registered in two places counts twice.', 'The denominator is an estimate. A coverage above 100% says that it is too small, or that people came from elsewhere.', 'What is written is not always what was done. In Haryana the records and the women differed by 41% on iron tablets and by 16% on three visits in pregnancy.'],
    url: 'https://hmis.mohfw.gov.in', cite: 'Ministry of Health and Family Welfare. Health Management Information System (HMIS). New Delhi: Government of India. [INSERT: months, and the date on which you took the data]', refs: ['sharma2016'],
  },
  {
    id: 'ihip', short: 'IDSP-IHIP', name: 'Integrated Disease Surveillance Programme', by: 'National Centre for Disease Control', kind: 'surveillance', level: 'local',
    gives: 'Syndromes from health workers (S form), diagnoses of doctors (P form), results of laboratories (L form) and alerts of unusual events, for more than 30 diseases.',
    latest: 'Every day on the Integrated Health Information Platform; outbreaks in a weekly report.',
    watch: ['Not every unit reports. In 2025-26 78% sent the S form, 82% the P form and 83% the L form on average.', 'More cases can mean better reporting. In Bihar the units that send the P form rose from 93 to 1,650 in two years.'],
    url: 'https://ihip.mohfw.gov.in/idsp', cite: 'National Centre for Disease Control. Integrated Disease Surveillance Programme, Integrated Health Information Platform (IDSP-IHIP). New Delhi: Ministry of Health and Family Welfare. [INSERT: weeks, and the date on which you took the data]', refs: ['sharma2026', 'sahoo2026'],
  },
  {
    id: 'nikshay', short: 'Ni-kshay', name: 'Ni-kshay', by: 'Central TB Division, National TB Elimination Programme', kind: 'registry', level: 'local',
    gives: 'Every patient with tuberculosis who was notified, by a public or a private provider, with the treatment and its outcome.', size: '25.3 lakh patients in 2025',
    latest: 'Every day.',
    watch: ['Notified is not the same as ill: patients who were never diagnosed, or never reported, are missing.', 'More notifications after a campaign are a success, and not an epidemic.'],
    url: 'https://reports.nikshay.in', cite: 'Central TB Division. Ni-kshay reports: TB notification. New Delhi: Ministry of Health and Family Welfare. [INSERT: period, and the date on which you took the data]',
  },
  {
    id: 'ncvbdc', short: 'NCVBDC', name: 'National Vector Borne Disease Control Programme', by: 'National Center for Vector Borne Diseases Control', kind: 'reports', level: 'state',
    gives: 'Tests, cases and deaths: malaria, dengue, chikungunya, Japanese encephalitis, kala-azar and filaria.', size: '19.7 crore malaria tests and 2,33,917 cases in 2025',
    latest: 'Tables up to the middle of 2026.',
    watch: ['Read the tests beside the cases: fewer tests find fewer cases.', 'Patients who saw only a private doctor can be missing.'],
    url: 'https://ncvbdc.mohfw.gov.in', cite: 'National Center for Vector Borne Diseases Control. [INSERT: disease] situation in India. Delhi: Ministry of Health and Family Welfare. [INSERT: the date on which you took the data]',
  },
  {
    id: 'naco', short: 'HIV surveillance', name: 'HIV Sentinel Surveillance and HIV Estimates', by: 'National AIDS Control Organisation, with ICMR', kind: 'surveillance', level: 'state',
    gives: 'HIV among women in antenatal clinics, prisoners and groups at high risk; and, worked out from these, the number of people with HIV in each State.',
    latest: 'HIV Estimation 2025, and the eighth Sankalak report of December 2026: 0.18% of adults.',
    watch: ['The women of public clinics are not all women. In Guntur the sentinel method gave 2.5 times as many people with HIV as a survey of the population.'],
    url: 'https://naco.gov.in', cite: 'National AIDS Control Organisation, Indian Council of Medical Research. HIV Estimation 2025: technical report. New Delhi: Ministry of Health and Family Welfare; 2025.', refs: ['dandona2006'],
  },
  {
    id: 'ncrp', short: 'Cancer registries', name: 'National Cancer Registry Programme', by: 'ICMR-NCDIR, Bengaluru', kind: 'registry', level: 'district',
    gives: 'New cancers and deaths from cancer in areas with a registry, by site, age and sex.', size: 'Areas with about 18% of the people',
    latest: 'Results of 43 registries for 2015 to 2019, published in August 2025.',
    watch: ['Most districts have no registry, and so no figure of their own.', 'A hospital registry counts the patients of a hospital. It gives shares, never rates.'],
    url: 'https://ncdirindia.org', cite: 'National Centre for Disease Informatics and Research. Report of the National Cancer Registry Programme. Bengaluru: ICMR-NCDIR; [INSERT: year of the report].', refs: ['cancer43'],
  },
  {
    id: 'poshan', short: 'Poshan Tracker', name: 'Poshan Tracker', by: 'Ministry of Women and Child Development', kind: 'reports', level: 'local',
    gives: 'Weight and height of children at anganwadi centres, with meals and attendance, month by month.', size: 'About 14 lakh centres',
    latest: 'Every month.',
    watch: ['Only children who are enrolled, and who were measured, by many hands on many scales.', 'In September 2023 it showed 14 percentage points less underweight and 12 less wasting than NFHS-5. The two do not measure the same children in the same way.'],
    url: 'https://www.poshantracker.in', cite: 'Ministry of Women and Child Development. Poshan Tracker. New Delhi: Government of India. [INSERT: month, and the date on which you took the data]', refs: ['jaacks2024'],
  },
  {
    id: 'nha', short: 'NHA', name: 'National Health Accounts', by: 'National Health Systems Resource Centre, Ministry of Health and Family Welfare', kind: 'estimate', level: 'india',
    gives: 'What is spent on health, who pays, and for what.',
    latest: 'Estimates for 2022-23, May 2026: 43.4% of all spending out of pocket.',
    watch: ['Say of what the share was taken: out of pocket it was 43.4% of total and 49.9% of current health expenditure in the same year.', 'It comes out three to four years late.'],
    url: 'https://nhsrcindia.org', cite: 'National Health Systems Resource Centre. National Health Accounts: estimates for India 2022-23. New Delhi: Ministry of Health and Family Welfare; 2026.',
  },
  {
    id: 'facilities', short: 'Health Dynamics', name: 'Health Dynamics of India: Infrastructure and Human Resources', by: 'Ministry of Health and Family Welfare, Statistics Division', kind: 'reports', level: 'state',
    gives: 'Sub-centres, primary and community health centres and hospitals, and their staff: posts sanctioned, filled and vacant.',
    latest: 'Edition 2024-25, as on 31 March 2025. It follows on Rural Health Statistics.',
    watch: ['The public sector only.', 'A post that is filled does not say that somebody was there on the day.'],
    url: 'https://hmis.mohfw.gov.in', cite: 'Ministry of Health and Family Welfare, Statistics Division. Health dynamics of India (infrastructure and human resources) 2024-25. New Delhi: Government of India; 2026.',
  },
  {
    id: 'gbd', short: 'GBD', name: 'Global Burden of Disease Study', by: 'Institute for Health Metrics and Evaluation; for the States with ICMR and the Public Health Foundation of India', kind: 'estimate', level: 'state',
    gives: 'Deaths, years of life lost and DALYs for each disease and risk factor, for every State and every year since 1990.',
    latest: 'GBD 2023, October 2025.',
    watch: ['These are results of a model, not counts. Where data are thin, the model leans on other places and years.', 'Each edition works out all earlier years again. Never set a number of one edition beside a number of another.'],
    url: 'https://vizhub.healthdata.org/gbd-results', cite: 'Institute for Health Metrics and Evaluation. Global Burden of Disease Study 2023 (GBD 2023) results. Seattle: IHME, University of Washington; 2025.', refs: ['gbdIndia2017', 'gbd2023causes'],
  },
];
export const sourceOf = (id) => SOURCES.find((s) => s.id === id) || null;

/** What somebody may look for. uses: [source, smallest area for this figure, what it gives here]; the first is the one to begin with. */
export const INDICATORS = [
  {
    id: 'people', group: 'People', name: 'Number of people (the denominator)',
    uses: [['census', 'local', 'The count of 2011, down to the village or ward.'], ['projections', 'state', 'Each year up to 2036, by age and sex.']],
    watch: 'Use the people of the same year, place and ages as your cases. Until the results of 2027 are out, carry the count of 2011 forward with the growth of the State, and say that you did.',
  },
  {
    id: 'births', group: 'People', name: 'Birth rate and fertility',
    uses: [['srs', 'state', 'Birth rate, fertility by age and the total fertility rate, every year.'], ['nfhs', 'state', 'The total fertility rate and births to young women.'], ['crs', 'district', 'Births registered, as a number.']],
    watch: 'Births registered are not all births, and they are counted where the hospital stands.',
  },
  {
    id: 'sexratio', group: 'People', name: 'Sex ratio at birth',
    uses: [['srs', 'state', 'Three years taken together.'], ['crs', 'district', 'From the births registered.'], ['nfhs', 'district', 'NFHS-5 (2019 to 2021); not in the fact sheets of NFHS-6.']],
    watch: 'Small numbers swing. For a district or a block give the interval as well, and do not read a trend into single years.',
  },
  {
    id: 'infants', group: 'Deaths', name: 'Deaths of newborns, infants and young children',
    uses: [['srs', 'state', 'Neonatal, infant and under-five mortality, every year.'], ['nfhs', 'state', 'NFHS-5 (2019 to 2021); not in the fact sheets of NFHS-6.'], ['crs', 'district', 'Infant deaths registered; many are missing.']],
    watch: 'Nobody publishes a yearly infant mortality rate for districts. Deaths reported to the HMIS are far too few for one.',
  },
  {
    id: 'mothers', group: 'Deaths', name: 'Deaths of mothers',
    uses: [['srs', 'state', 'The maternal mortality ratio for India and the larger States, three years together: 87 per lakh live births in 2022 to 2024.'], ['hmis', 'local', 'Maternal deaths reported, as a number, and the start of a review.']],
    watch: 'A district has too few maternal deaths for a ratio. Count them, and review each.',
  },
  {
    id: 'deaths', group: 'Deaths', name: 'Number of deaths and death rate',
    uses: [['srs', 'state', 'Crude death rate and rates by age, every year.'], ['crs', 'district', 'Deaths registered, as a number.']],
    watch: 'A State with many old people has a high crude death rate without being less healthy. Standardise for age before you compare.',
  },
  {
    id: 'causes', group: 'Deaths', name: 'Causes of death',
    uses: [['cod', 'india', 'All deaths of the sample, from interviews with the families.'], ['mccd', 'state', 'Deaths certified by a doctor, mostly in hospitals.'], ['gbd', 'state', 'Estimates from a model, for every cause and State.']],
    watch: 'The three differ because they look at different deaths. Say which you used, and do not mix them in one table.',
  },
  {
    id: 'pregnancy', group: 'Mothers and Children', name: 'Care in pregnancy, and where children are born',
    uses: [['nfhs', 'district', 'What women told an interviewer, as a percentage.'], ['hmis', 'local', 'What the centres wrote down, as a number for each month.']],
    watch: 'The survey covers births of several years before it; the reports cover last month. Both can be right and differ.',
  },
  {
    id: 'vaccines', group: 'Mothers and Children', name: 'Immunisation coverage',
    uses: [['nfhs', 'district', 'From the card, or from what the mother remembers.'], ['hmis', 'local', 'Doses given in each session; the denominator is an estimate.']],
    watch: 'For a decision on one block do a small survey of your own, with cluster or lot sampling.',
  },
  {
    id: 'growth', group: 'Mothers and Children', name: 'Stunting, wasting and underweight',
    uses: [['nfhs', 'district', 'Children of sampled households, measured by trained teams.'], ['poshan', 'local', 'Children enrolled at the anganwadi, every month.'], ['cnns', 'state', 'Children and adolescents, 2016 to 2018.']],
    watch: 'The level comes from the survey. The tracker shows where to look and whom to visit.',
  },
  {
    id: 'anaemia', group: 'Mothers and Children', name: 'Anaemia',
    uses: [['nfhs', 'district', 'NFHS-5 (2019 to 2021), from a finger prick. NFHS-6 did not measure haemoglobin.'], ['cnns', 'state', 'Ages 1 to 19, 2016 to 2018, from a vein.']],
    watch: 'Blood from a finger and blood from a vein give different figures. Never compare one with the other.',
  },
  {
    id: 'planning', group: 'Mothers and Children', name: 'Family planning',
    uses: [['nfhs', 'district', 'Methods in use, and the need that is not met.'], ['hmis', 'local', 'Operations done, devices inserted and pills given out.']],
    watch: 'Pills given out are not pills taken.',
  },
  {
    id: 'outbreaks', group: 'Infections', name: 'Outbreaks, fevers and diarrhoea',
    uses: [['ihip', 'local', 'Cases by day, unit and disease, and the outbreaks found.']],
    watch: 'Compare a unit with itself in other years, and check first whether it reported as often then.',
  },
  {
    id: 'tb', group: 'Infections', name: 'Tuberculosis',
    uses: [['nikshay', 'local', 'Patients notified, with the outcome of their treatment.'], ['gbd', 'state', 'Estimated new cases and deaths.']],
    watch: 'The gap between estimated and notified patients is the number you miss, and no error of the register.',
  },
  {
    id: 'insects', group: 'Infections', name: 'Malaria, dengue, kala-azar and filaria',
    uses: [['ncvbdc', 'state', 'Tests, cases and deaths for each year, and for the months so far.'], ['ihip', 'local', 'Cases by day and unit.']],
    watch: 'For malaria work out the share of tests that are positive and the number tested, and not the cases alone.',
  },
  {
    id: 'hiv', group: 'Infections', name: 'HIV',
    uses: [['naco', 'state', 'Estimated prevalence, new infections and deaths; and the sentinel sites themselves.']],
    watch: 'A site shows a trend among the people who come there. It does not show the prevalence of the district.',
  },
  {
    id: 'pressure', group: 'Chronic Diseases', name: 'Blood pressure and diabetes',
    uses: [['nfhs', 'district', 'Aged 15 and over: one day of measurements, with people on medicines counted in.'], ['nnms', 'india', 'Aged 18 to 69; also who knows, who is treated and who is controlled.'], ['lasi', 'state', 'Aged 45 and over.']],
    watch: 'The ages and the definitions differ. Set side by side only what has the same of both.',
  },
  {
    id: 'tobacco', group: 'Chronic Diseases', name: 'Tobacco and alcohol',
    uses: [['gats', 'state', 'Everything on tobacco, 2016-17.'], ['nfhs', 'district', 'Any use of tobacco or alcohol, 2023-24.'], ['nnms', 'india', 'With the other risk factors, 2017-18.']],
    watch: 'Some people tell an interviewer less than they use.',
  },
  {
    id: 'cancer', group: 'Chronic Diseases', name: 'Cancer',
    uses: [['ncrp', 'district', 'New cases in districts that have a registry.'], ['gbd', 'state', 'Estimates for every State.']],
    watch: 'Without a registry there is no rate for your district. Name the nearest registry, and say so.',
  },
  {
    id: 'old', group: 'Chronic Diseases', name: 'Health of older people',
    uses: [['lasi', 'state', 'Aged 45 and over, with measurements and tests of memory.'], ['nss', 'state', 'Illness and care of people aged 60 and over.']],
    watch: 'People in old-age homes are in neither.',
  },
  {
    id: 'illness', group: 'Services and Costs', name: 'Illness, and where people go for care',
    uses: [['nss', 'state', 'Any illness in the last 15 days, and every stay in hospital in a year.']],
    watch: 'More illness reported can be a sign of better care, and not of worse health.',
  },
  {
    id: 'costs', group: 'Services and Costs', name: 'What people pay for care',
    uses: [['nss', 'state', 'What a visit or a stay cost the family.'], ['nha', 'india', 'The share that families pay of all health spending.']],
    watch: 'Use the median for what a family pays, and the accounts for the share of the nation.',
  },
  {
    id: 'staff', group: 'Services and Costs', name: 'Health centres, beds and staff',
    uses: [['facilities', 'state', 'Centres and staff, as on 31 March each year.'], ['hmis', 'local', 'What each centre does in a month.']],
    watch: 'The private sector is not in the first and only partly in the second.',
  },
  {
    id: 'burden', group: 'Services and Costs', name: 'The burden of a disease in one number',
    uses: [['gbd', 'state', 'DALYs, deaths and risk factors for every State since 1990.']],
    watch: 'Good for comparing diseases. For a target of your own programme use data of your own.',
  },
];
export const indicatorOf = (id) => INDICATORS.find((i) => i.id === id) || null;

/** The sources for an indicator: `fit` reach the area that is wanted, `far` stop before it. Each: { source, level, gives }. */
export function sourcesFor(id, level) {
  const all = (indicatorOf(id)?.uses || []).map(([s, l, gives]) => ({ source: sourceOf(s), level: l, gives }));
  return { fit: all.filter((u) => rank(u.level) >= rank(level)), far: all.filter((u) => rank(u.level) < rank(level)) };
}

/* -------------------------------------------------- expected numbers --- */
/** Rates of the SRS Statistical Report 2024 (statements 14, 40 and 46): [name, birth rate (total, rural, urban), death rate, infant mortality rate (total, rural, urban)].
 * Births and deaths per 1,000 people, infant deaths per 1,000 live births. Small States and Union Territories have no infant mortality by residence. */
export const RATES = { ref: 'srs2024', year: 2024, name: 'SRS Statistical Report 2024' };
export const STATE_RATES = [
  ['India', [18.3, 20.2, 14.7], 6.4, [24, 27, 17]], ['Andaman and Nicobar Islands', [9.9, 10.0, 9.9], 5.8, [9]], ['Andhra Pradesh', [14.3, 15.0, 13.2], 6.6, [18, 20, 13]], ['Arunachal Pradesh', [16.3, 16.8, 14.3], 5.4, [17]],
  ['Assam', [19.6, 20.8, 13.3], 6.1, [29, 31, 14]], ['Bihar', [26.8, 27.5, 21.8], 5.9, [23, 23, 22]], ['Chandigarh', [10.9, 14.5, 10.8], 3.9, [6]], ['Chhattisgarh', [22.2, 24.0, 16.4], 8.4, [36, 39, 26]],
  ['Dadra and Nagar Haveli and Daman and Diu', [15.5, 15.3, 15.6], 4.8, [9]], ['Delhi', [12.8, 14.2, 12.8], 4.5, [11, 8, 11]], ['Goa', [10.7, 10.2, 11.1], 6.5, [7]], ['Gujarat', [16.8, 18.8, 14.6], 6.2, [19, 22, 15]],
  ['Haryana', [18.5, 19.7, 16.6], 6.7, [24, 27, 19]], ['Himachal Pradesh', [14.0, 14.4, 9.4], 6.7, [11, 12, 9]], ['Jammu and Kashmir', [14.6, 15.8, 12.1], 5.5, [14, 15, 12]], ['Jharkhand', [21.5, 23.0, 17.0], 6.2, [27, 29, 18]],
  ['Karnataka', [14.9, 15.9, 13.7], 7.0, [15, 17, 11]], ['Kerala', [11.1, 11.1, 11.2], 7.3, [8, 5, 10]], ['Ladakh', [14.4, 15.1, 11.6], 5.4, [3]], ['Lakshadweep', [12.9, 18.2, 11.5], 5.4, [3]],
  ['Madhya Pradesh', [22.5, 24.3, 17.4], 6.7, [35, 37, 28]], ['Maharashtra', [13.8, 14.6, 13.1], 6.0, [13, 15, 10]], ['Manipur', [12.7, 13.0, 12.2], 4.4, [2]], ['Meghalaya', [22.1, 24.2, 12.9], 5.4, [31]],
  ['Mizoram', [14.0, 16.5, 11.4], 5.7, [12]], ['Nagaland', [13.3, 13.6, 12.7], 5.3, [12]], ['Odisha', [15.8, 16.7, 12.0], 7.9, [28, 30, 21]], ['Puducherry', [12.0, 11.8, 12.0], 6.2, [7]],
  ['Punjab', [13.6, 14.2, 12.9], 7.1, [16, 17, 14]], ['Rajasthan', [22.8, 23.8, 20.0], 5.8, [28, 30, 24]], ['Sikkim', [14.6, 13.0, 16.8], 4.7, [7]], ['Tamil Nadu', [11.6, 12.1, 11.3], 6.8, [11, 12, 10]],
  ['Telangana', [15.7, 16.2, 15.1], 6.5, [17, 19, 14]], ['Tripura', [15.0, 15.4, 14.0], 5.9, [12]], ['Uttar Pradesh', [23.5, 24.5, 20.4], 6.3, [35, 38, 25]], ['Uttarakhand', [16.7, 17.4, 15.0], 6.0, [19, 19, 17]],
  ['West Bengal', [13.9, 15.2, 11.0], 5.8, [16, 16, 15]],
].map(([name, cbr, cdr, imr]) => ({ name, cbr, cdr, imr }));
/** The rates of a State for all (0), rural (1) or urban (2) areas; the infant mortality of all where the report gives no other. */
export function ratesOf(name, where = 0) {
  const s = STATE_RATES.find((x) => x.name === name);
  return s ? { cbr: s.cbr[where], cdr: s.cdr, imr: s.imr[where] ?? s.imr[0], imrAll: s.imr[where] === undefined } : null;
}

/** What to expect in a year: live births; pregnancies, with `loss` added for those that end in an abortion or a stillbirth (one in ten in the guideline of the Ministry, 2010);
 * pregnant women on the register at any time (half a year of them); infants who reach their first birthday; deaths of infants; all deaths. */
export function expectedNumbers({ people, cbr, cdr, imr, loss = 0.1 }) {
  const births = (people * cbr) / 1000, pregnancies = births * (1 + loss);
  return { births, pregnancies, register: pregnancies / 2, infants: births * (1 - imr / 1000), infantDeaths: (births * imr) / 1000, deaths: (people * cdr) / 1000 };
}

/* --------------------------------------------------------- two lists --- */
/** How many there are altogether, from two incomplete lists: `a` names in the one, `b` in the other, `both` in the two (capture and recapture).
 * The estimate is Chapman's, which also holds for short lists. Its interval takes the number missed by both lists as log-normal (Chao 1987),
 * so that it never falls below the number already known. `simple` is the estimate by hand, a × b ÷ both.
 * It holds when the two lists find people independently of each other, each name can be matched, and nobody comes or goes meanwhile. */
export function twoLists({ a, b, both, conf = 0.95 }) {
  const known = a + b - both, total = ((a + 1) * (b + 1)) / (both + 1) - 1, se = Math.sqrt(((a + 1) * (b + 1) * (a - both) * (b - both)) / ((both + 1) ** 2 * (both + 2)));
  const missed = Math.max(0, total - known), c = missed > 0 ? Math.exp(normal.isf((1 - conf) / 2) * Math.sqrt(Math.log1p((se / missed) ** 2))) : 1;
  return { known, total, se, missed, ci: [known + missed / c, known + missed * c], simple: both ? (a * b) / both : Infinity, found: known / total, foundA: a / total, foundB: b / total };
}
