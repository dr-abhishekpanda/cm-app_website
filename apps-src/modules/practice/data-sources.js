/* Practice bank: sources of health data in India. The figures of blocks and districts are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';
import { mean, quantile, sortNum } from '../../engine/describe.js';

const pct = (x, k = 0) => `${fixed(x, k)}%`;
const SRC = ['Sample Registration System (SRS)', 'Ni-kshay', 'Health Management Information System (HMIS)', 'National Sample Survey (NSS)', 'Census', 'National Family Health Survey (NFHS)', 'National Cancer Registry Programme', 'Integrated Disease Surveillance Programme (IDSP)'];
const KIND = ['A count of everybody', 'Registration by law', 'A sample followed all year round', 'A survey of households', 'Reports of health services', 'A register of patients'];
const FORMS = ['S form: syndromes', 'P form: presumptive diagnoses', 'L form: laboratory results'];

export const DATA_SOURCES = {
  id: 'data-sources', stage: 'plan', version: 1, title: 'Sources of Health Data in India',
  lede: 'Which source has which figure, whom it leaves out, how many births and pregnancies to expect, and what a survey, a report, a sentinel site and a model can carry.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'which', depth: 'basic', make: (d) => {
        const [what, k, why] = d.pick([
          ['the infant mortality rate of Odisha, year by year', 0, 'It follows a sample of villages and urban blocks all year and gives rates for every State, every year.'], ['how many tuberculosis patients were notified in one block last quarter', 1, 'Each patient who is notified, by a public or a private provider, is entered there.'],
          ['how many women gave birth in one community health centre, month by month', 2, 'Each centre reports its services every month.'], ['what families of a State pay for a stay in hospital', 3, 'It asks households about illness, stays in hospital and bills.'],
          ['how many people live in one village, by age and sex', 4, 'Only the Census counts everybody, down to the village.'], ['the share of children in a district who are stunted', 5, 'Trained teams measure children at home, in a sample from every district.'],
          ['how many women in a city with a registry get cancer of the breast each year', 6, 'A registry lists every new patient of its area.'], ['whether there is a cluster of fever in a block this week', 7, 'Cases and alerts come in day by day.'],
        ]);
        return { kind: 'choice', stem: `You want to know ${what}.`, ask: 'Which source do you open first?', options: [SRC[k], ...d.some(SRC.filter((_, i) => i !== k), 3)], answer: SRC[k], solution: [why] };
      },
    },
    {
      id: 'kind', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([
          ['Enumerators go to every house of the country.', 0], ['Every birth has to be reported to a registrar within 21 days.', 1], ['In some thousands of villages a resident notes every birth and death throughout the year.', 2],
          ['Trained teams visit households drawn by lot, ask questions and weigh the children.', 3], ['At the end of the month each health centre sends in how many children it vaccinated.', 4], ['All patients with cancer in a city are listed once, with the date of the diagnosis and the outcome.', 5],
        ]);
        return { kind: 'choice', stem, ask: 'What kind of source is this?', options: [KIND[k], ...d.some(KIND.filter((_, i) => i !== k), 3)], answer: KIND[k], solution: [['Census.', 'Civil Registration System.', 'Sample Registration System.', 'National Family Health Survey, or National Sample Survey.', 'Health Management Information System.', 'Cancer registry. Ni-kshay does the same for tuberculosis.'][k]] };
      },
    },
    {
      id: 'expected', depth: 'basic', make: (d) => {
        const people = d.pick([3000, 5000, 8000, 20000, 30000, 50000]), cbr = d.pick([14, 16, 18, 20, 22, 25]), births = (people * cbr) / 1000, half = d.yes(), out = half ? births * 0.55 : births * 1.1;
        return {
          kind: 'number', dp: 0, unit: half ? 'women' : 'pregnancies', tol: 1, rel: 0.006, stem: `A health centre looks after ${count(people)} people. The birth rate is ${cbr} per 1,000 a year. Add one tenth for pregnancies that end in an abortion or a stillbirth.`,
          ask: half ? 'How many pregnant women should be on the register at any time, if that is half the pregnancies of a year?' : 'How many pregnancies are to be expected in a year?', answer: out, given: { people, cbr, half: half ? 1 : 0 },
          slips: [{ value: births, say: 'Those are the live births. Add a tenth for the other pregnancies.' }, half ? { value: births * 1.1, say: 'Those are the pregnancies of a whole year. About half are on the register at any time.' } : { value: births * 0.55, say: 'That is the number on the register at any time.' }],
          solution: [`Live births: ${count(people)} × ${cbr} ÷ 1,000 = ${count(births)}. Pregnancies: ${count(births)} × 1.1 = ${fixed(births * 1.1, 0)} a year.`, ...(half ? [`On the register: half of that, ${fixed(out, 0)}.`] : []), 'This is the rule of the guideline for ANMs of the Ministry of Health and Family Welfare (2010).'],
        };
      },
    },
    {
      id: 'coverage', depth: 'basic', make: (d) => {
        const people = d.pick([20000, 30000, 50000, 80000, 120000]), cbr = d.pick([15, 16, 18, 20, 22]), births = (people * cbr) / 1000, got = Math.round(births * d.pick([0.62, 0.7, 0.78, 0.85, 0.91]));
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `A block has ${count(people)} people and a birth rate of ${cbr} per 1,000 a year. Last year ${count(got)} live births were recorded.`, ask: 'What share of the expected births is that?', answer: (100 * got) / births, given: { people, cbr, got },
          slips: [{ value: 100 - (100 * got) / births, say: 'That is the share which is missing.' }],
          solution: [`Expected: ${count(people)} × ${cbr} ÷ 1,000 = ${count(births)}. Recorded: ${count(got)} ÷ ${count(births)} = ${pct((100 * got) / births)}.`, 'The others were born at home or elsewhere, or nobody wrote them down. Ask in the villages where the gap is widest.'],
        };
      },
    },
    {
      id: 'over', depth: 'basic', make: (d) => {
        const c = d.int(104, 131), what = d.pick(['measles vaccination', 'registration of pregnant women', 'the first dose of pentavalent vaccine']);
        const O = ['The denominator is too low, or people from elsewhere were counted', 'The programme reached everybody, and did more than was asked of it', 'Nobody in the block is missing, for the figure is above 100%', 'The centres are of good quality, so that people come back twice'];
        return { kind: 'choice', stem: `A block reports a coverage of ${c}% for ${what}.`, ask: 'What does this tell you?', options: O.slice(0, 4), answer: O[0], solution: ['More than everybody cannot be reached. The expected number is an estimate and may be too small, neighbours may use the centre, or doses were written down twice. Some people can still be missing. Check names.'] };
      },
    },
    {
      id: 'missing', depth: 'basic', make: (d) => {
        const [stem, right, wrong] = d.pick([
          ['The monthly reports of government health centres show fewer patients with malaria.', 'Patients who went to private doctors, or to nobody', ['Patients who were tested twice', 'Patients who got well quickly', 'Patients above 60 years']],
          ['A survey from house to house asks about illness and care.', 'People who live in hostels, in prisons or on the street', ['People who have never been ill', 'People who use private clinics', 'People without a mobile phone']],
          ['Doctors certify the cause of deaths, mostly in hospitals.', 'People who died at home', ['People who died of cancer', 'People who died after an operation', 'People who died in a private hospital of a city']],
          ['A hospital lists all patients with cancer whom it treats.', 'Patients who were treated elsewhere, or never', ['Patients who were treated for a long time', 'Patients who live close to the hospital', 'Patients who came back for a second time']],
        ]);
        return { kind: 'choice', stem, ask: 'Who is missing from this source?', options: [right, ...wrong], answer: right, solution: ['Every source has a door, and only those who come through it are counted. Ask first who never reaches it.'] };
      },
    },
    {
      id: 'forms', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([['A health worker in a sub-centre reports fever with a rash in four children.', 0], ['An ANM reports acute diarrhoea in a hamlet, without a diagnosis.', 0], ['A medical officer reports that a patient probably has dengue.', 1], ['A doctor in a clinic reports typhoid from the signs, before any test.', 1], ['A test for leptospirosis comes out positive in the district laboratory.', 2], ['The public health laboratory grows Vibrio cholerae from a stool sample.', 2]]);
        return { kind: 'choice', keep: true, stem, ask: 'Which form of the Integrated Disease Surveillance Programme is this for?', options: FORMS, answer: FORMS[k], solution: ['S for syndromes, from health workers. P for presumptive diagnoses, from doctors. L for laboratory results. The S form is the fastest and the least exact, the L form the other way round.'] };
      },
    },
    {
      id: 'bare', depth: 'basic', make: (d) => {
        const Q = ['Who was counted', 'Where it was', 'When it was', 'What counted as a case'];
        const [stem, k] = d.pick([
          ['"In Koraput 61% had anaemia in 2021 (haemoglobin below 12 g/dL)."', 0], ['"In 2024, 48 of 400 schoolchildren aged 6 to 10 had a visual acuity below 6/12."', 1],
          ['"In Mayurbhanj 34% of children under five were stunted (height for age below -2 SD)."', 2], ['"In Cuttack 12% of men aged 30 to 60 had hypertension in 2023."', 3],
        ]);
        return { kind: 'choice', keep: true, stem: `A talk gives this figure: ${stem}`, ask: 'What is missing?', options: Q, answer: Q[k], solution: ['Who, where, when, what counted as a case, and out of how many. Without one of them a figure cannot be compared with any other.'] };
      },
    },
    {
      id: 'gates', depth: 'basic', make: (d) => {
        const n = d.pick([1000, 2000, 5000]), a = d.pick([40, 50, 60, 80]), b = d.pick([30, 40, 50, 60]), c = d.pick([50, 60, 70, 80]), out = (n * a * b * c) / 1e6;
        return {
          kind: 'number', dp: 0, unit: 'cases', label: 'In the report', tol: 0.6, rel: 0.004, stem: `${count(n)} people of a district have dengue. ${a}% of them see a doctor. Of these ${b}% go to a centre that reports cases, and there ${c}% are tested, found positive and entered.`, ask: 'How many cases does the report show?', answer: out, given: { n, a, b, c },
          slips: [{ value: (n * c) / 100, say: 'Each percentage is taken from those who came through the gate before.' }],
          solution: [`${count(n)} × ${fixed(a / 100, 2)} × ${fixed(b / 100, 2)} × ${fixed(c / 100, 2)} = ${count(out)}, which is ${pct((100 * out) / n, 1)} of all.`, 'If more are tested next year, the report will show more dengue without one more patient.'],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'back', depth: 'intermediate', make: (d) => {
        const a = d.pick([40, 50, 60]), b = d.pick([40, 50, 60, 80]), seen = d.step(60, 360, 12), out = seen / ((a / 100) * (b / 100));
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'Patients altogether', tol: 1.5, rel: 0.01, stem: `The portal shows ${seen} patients with scrub typhus. A survey found that ${a}% of patients with such a fever see a doctor, and that ${b}% of those whom a doctor sees are entered in the portal.`, ask: 'About how many patients were there?', answer: out, given: { seen, a, b },
          slips: [{ value: (seen * a * b) / 1e4, say: 'The other way round: the number in the portal is the small one. Divide.' }, { value: seen / (b / 100), say: 'That is the number who saw a doctor. Others stayed at home.' }],
          solution: [`Share that is entered: ${fixed(a / 100, 2)} × ${fixed(b / 100, 2)} = ${fixed((a * b) / 1e4, 2)}.`, `${seen} ÷ ${fixed((a * b) / 1e4, 2)} = ${count(Math.round(out))}. For each patient in the portal there were ${fixed(1e4 / (a * b) - 1, 1)} others.`],
        };
      },
    },
    {
      id: 'units', depth: 'intermediate', make: (d) => {
        const u0 = d.step(40, 80, 10), u1 = u0 + d.step(30, 90, 10), per0 = d.pick([4, 5, 6, 8]), c0 = u0 * per0, c1 = Math.round(u1 * per0 * d.pick([0.8, 0.9, 1.1, 1.2])), out = 100 * (c1 / u1 / (c0 / u0) - 1);
        return {
          kind: 'number', dp: 0, unit: '%', label: 'Change for each unit', tol: 0.8, stem: `In 2024 ${u0} units of a district reported ${count(c0)} cases of typhoid. In 2025 ${u1} units reported ${count(c1)}.`, ask: 'By what percentage did the number of cases for each reporting unit change? Put a minus sign if it fell.', answer: out, given: { u0, c0, u1, c1 },
          slips: [{ value: 100 * (c1 / c0 - 1), say: 'That is the change in all cases. Many more units reported in the second year.' }],
          solution: [`For each unit: ${count(c0)} ÷ ${u0} = ${fixed(c0 / u0, 1)} and ${count(c1)} ÷ ${u1} = ${fixed(c1 / u1, 2)}. Change: ${pct(out)}.`, `All cases rose by ${pct(100 * (c1 / c0 - 1))}, most of it because more units reported. Best of all, compare only the units that reported in both years.`],
        };
      },
    },
    {
      id: 'differ', depth: 'intermediate', make: (d) => {
        const [stem, right, wrong, why] = d.pick([
          [`A survey finds that ${d.pick([78, 81, 84])}% of the children of a district are fully immunised. The reports of the health centres say ${d.pick([96, 98, 101])}%.`, 'The reports divide by an estimated number of children, and the survey by children it has seen', ['The survey counts doses and the reports count children, so that both must be wrong', 'A survey is always wrong, because mothers forget what was given to the child', 'The reports are always right, because they cover every health centre of the district'], 'Differences come from the denominator, from the period, from children who moved, and from doses written down without being given. Look at each before you trust either.'],
          ['In one national survey haemoglobin was measured in blood from a vein, in another in a drop from a finger. The second finds more anaemia.', 'The two kinds of blood samples give different values in the same person', ['Anaemia has become more common from the one survey to the other', 'The finger was pricked only in people who already looked pale', 'A drop is too small for any measurement of haemoglobin at all'], 'The method belongs to the figure. A change of method must not be read as a change of health.'],
          ['In one survey women are asked about care in their last pregnancy of the past five years. The register of the health centre covers last month.', 'They speak of different years, and care may have improved in between', ['Women never remember what happened in a pregnancy of the past', 'The register holds only the pregnancies that ended well', 'Five years are too short a time for a survey of this kind'], 'A survey looks back over some years. Before you compare, ask of which births each figure speaks.'],
        ]);
        return { kind: 'choice', stem, ask: 'What is the likeliest reason for the difference?', options: [right, ...wrong], answer: right, solution: [why] };
      },
    },
    {
      id: 'bill', depth: 'intermediate', make: (d) => {
        const x = d.shuffle([d.step(800, 2000, 100), d.step(2200, 4000, 100), d.step(4200, 7000, 100), d.step(8000, 15000, 500), d.step(90000, 240000, 5000)]), s = sortNum(x), md = quantile(s, 0.5), m = mean(x), ask = d.yes();
        return {
          kind: 'number', dp: 0, unit: '₹', rel: 0.002, stem: `Five families paid these sums for a stay in hospital: ${x.map((v) => `Rs\u00a0${count(v)}`).join(', ')}.`, ask: ask ? 'What did a family pay on average (the mean)?' : 'What did the family in the middle pay (the median)?', answer: ask ? m : md, given: { x, mean: ask ? 1 : 0 },
          slips: [{ value: ask ? md : m, say: ask ? 'That is the median.' : 'That is the mean. One large bill pulls it up.' }],
          solution: [`In order: ${Array.from(s, (v) => count(v)).join(', ')}. The median is ${count(md)}.`, `The mean is ${count(m * 5)} ÷ 5 = ${count(Math.round(m))}. One bill carries it far above what most families paid. Use the median for what to expect, and the mean to work out a budget.`],
        };
      },
    },
    {
      id: 'sentinel', depth: 'intermediate', make: (d) => {
        const N = d.pick([1200000, 1500000, 1800000, 2400000]), p1 = d.pick([2.4, 2.8, 3.0, 3.2]), p0 = d.pick([1.1, 1.3, 1.5, 1.7]), out = (N * (p1 - p0)) / 100;
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'Too many by', tol: 60, rel: 0.004, stem: `At the antenatal clinic of a large hospital ${fixed(p1, 1)}% of the women have HIV. A survey of the whole district, which has ${count(N)} adults, finds ${fixed(p0, 1)}%. Somebody works out the number of adults with HIV from the clinic.`, ask: 'By how many people is that number too high?', answer: out, given: { N, p1, p0 },
          slips: [{ value: (N * p1) / 100, say: 'That is the number worked out from the clinic. Take away the number from the survey.' }],
          solution: [`From the clinic: ${count((N * p1) / 100)}. From the survey: ${count((N * p0) / 100)}. Too many: ${count(Math.round(out))}.`, 'Women with HIV had been sent to this hospital. A sentinel site can show whether HIV becomes rarer among those who come. It does not show how common it is in the district.'],
        };
      },
    },
    {
      id: 'swing', depth: 'intermediate', make: (d) => {
        const p = d.pick([40, 50, 60, 70, 80]), n = d.pick([80, 100, 150, 200, 400]), deff = d.pick([1, 1.5, 2]), out = 196 * Math.sqrt((deff * (p / 100) * (1 - p / 100)) / n);
        return {
          kind: 'number', dp: 1, unit: 'percentage points', label: 'Up or down by', tol: 0.15, stem: `A survey asks the mothers of ${n} children of a district. ${p}% of the children are fully immunised.${deff > 1 ? ` The children come from clusters, and the design effect is ${deff}.` : ' The children were drawn one by one, at random.'}`, ask: 'How far does the 95% CI reach on each side? Use 1.96 and the normal approximation.', answer: out, given: { p, n, deff },
          slips: [...(deff > 1 ? [{ value: out / Math.sqrt(deff), say: 'You have left out the design effect. It multiplies the variance.' }] : []), { value: out / 1.96, say: 'That is the standard error. Multiply by 1.96.' }],
          solution: [`Standard error = √(${deff > 1 ? `${deff} × ` : ''}${fixed(p / 100, 2)} × ${fixed(1 - p / 100, 2)} ÷ ${n}) = ${fixed(out / 196, 4)}.`, `1.96 × ${fixed(out / 1.96, 2)} = ${fixed(out, 1)} points, so from ${fixed(p - out, 0)}% to ${fixed(p + out, 0)}%. A change from one round to the next has to be larger than that to mean much.`],
        };
      },
    },
    {
      id: 'chance', depth: 'intermediate', make: (d) => {
        const n = d.pick([9, 16, 25, 36]), out = 2 * Math.sqrt(n);
        return {
          kind: 'number', dp: 0, exact: true, unit: 'deaths', label: 'Up or down by', stem: `A district has ${n} maternal deaths a year on average. The number of such rare events varies by chance, with a standard deviation equal to its square root.`, ask: 'By how many deaths can one year differ from the average by chance alone, if you allow two standard deviations?', answer: out, given: { n },
          slips: [{ value: Math.sqrt(n), say: 'That is one standard deviation.' }],
          solution: [`√${n} = ${Math.sqrt(n)}, and two of them are ${out}. Anything from ${n - out} to ${n + out} deaths may be chance.`, 'This is why the SRS puts three years together for maternal mortality, and why no ratio is published for districts. Review each death in place of comparing years.'],
        };
      },
    },
    {
      id: 'certified', depth: 'intermediate', make: (d) => {
        const c = d.pick([20, 22, 23]), h = d.pick([36, 38, 39]);
        const O = ['No: most deaths have no certificate, and the others were mostly in hospitals', 'Yes: several lakh deaths are far more than any sample could ever hold', 'Yes: a doctor has signed each of the certificates and knew the patient', 'No: diseases of the heart are never certified correctly in any hospital'];
        return { kind: 'choice', stem: `Of the deaths registered in a year a doctor certified the cause of ${c}%. Of these certified deaths ${h}% were due to diseases of the heart and blood vessels.`, ask: `Did ${h}% of all people who died that year die of these diseases?`, options: O, answer: O[0], solution: ['A large number does not mend a one-sided one. People who die in a hospital differ from people who die at home in age, place, money and disease. For all deaths use the causes found by interview with the families in the Sample Registration System.'] };
      },
    },
    {
      id: 'crude', depth: 'intermediate', make: (d) => {
        const [a, b] = d.pick([['Kerala', 'Bihar'], ['Tamil Nadu', 'Rajasthan']]);
        const O = [`${a} has more old people, and old people die more often`, `Health services in ${a} are worse than people think`, `Deaths in ${a} are counted twice, at home and in the hospital`, `The birth rate of ${a} is so high that more children die`];
        return { kind: 'choice', stem: `The crude death rate of ${a} is higher than that of ${b}. Suppose that at every single age the death rate of ${a} is lower.`, ask: 'How can that be?', options: O, answer: O[0], solution: ['A crude rate mixes the risk at each age with the number of people at that age. Compare rates of the same age, or standardise.'] };
      },
    },
    {
      id: 'infants', depth: 'intermediate', make: (d) => {
        const people = d.pick([25000, 40000, 80000, 120000]), cbr = d.pick([15, 16, 18, 20, 22]), imr = d.pick([20, 25, 30, 35, 40]), births = (people * cbr) / 1000, out = births * (1 - imr / 1000);
        return {
          kind: 'number', dp: 0, unit: 'children', tol: 1, rel: 0.004, stem: `A block with ${count(people)} people has a birth rate of ${cbr} per 1,000 and an infant mortality rate of ${imr} per 1,000 live births.`, ask: 'How many children a year should complete the vaccines of the first year, if all who reach their first birthday do?', answer: out, given: { people, cbr, imr },
          slips: [{ value: births, say: 'Those are the births. Some children die before their first birthday.' }, { value: (births * imr) / 1000, say: 'Those are the children who die before their first birthday.' }],
          solution: [`Births: ${count(births)}. Deaths before the first birthday: ${count(births)} × ${imr} ÷ 1,000 = ${fixed((births * imr) / 1000, 0)}.`, `${count(births)} − ${fixed((births * imr) / 1000, 0)} = ${count(Math.round(out))} children. This is the denominator for the vaccines of the first year.`],
        };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'two-lists', depth: 'advanced', make: (d) => {
        const N = d.step(120, 400, 20), pa = d.pick([0.4, 0.5, 0.6]), pb = d.pick([0.5, 0.6, 0.7]), a = Math.round(N * pa), b = Math.round(N * pb), both = Math.round(N * pa * pb) + d.int(-4, 4), out = (a * b) / both, ch = ((a + 1) * (b + 1)) / (both + 1) - 1;
        return {
          kind: 'number', dp: 0, unit: 'deaths', label: 'Altogether', tol: 0.8, rel: 0.004, stem: `The registrar of a block has ${a} deaths of last year, and the list of the ASHAs has ${b}. ${both} are on both lists. The two lists were made independently.`, ask: 'How many deaths were there altogether, by the simple estimate?', answer: out, given: { a, b, both },
          accept: [{ value: ch, say: 'That is Chapman\'s estimate. It is the better one for short lists.' }],
          slips: [{ value: a + b - both, say: 'Those are the deaths on at least one list. Some are on neither.' }, { value: a + b, say: 'That counts the deaths on both lists twice, and misses those on neither.' }],
          solution: [`The registrar has ${both} of the ${b} on the other list: ${pct((100 * both) / b)}. If the register holds that share of all deaths, there were ${a} × ${b} ÷ ${both} = ${count(Math.round(out))}.`, `On one list or the other: ${a + b - both}. On neither: about ${count(Math.round(out) - (a + b - both))}.`],
        };
      },
    },
    {
      id: 'complete', depth: 'advanced', make: (d) => {
        const b = d.step(60, 240, 10), both = Math.round(b * d.pick([0.55, 0.62, 0.7, 0.78, 0.85])), out = (100 * both) / b;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `To check the birth register of a town a team goes from house to house and finds ${b} births of last year. ${both} of them are in the register.`, ask: 'How complete is the register?', answer: out, given: { b, both },
          slips: [{ value: 100 - out, say: 'That is the share which is missing.' }],
          solution: [`${both} ÷ ${b} = ${pct(out)}. The team need not find every birth itself. It is enough that it finds births whether they are registered or not.`],
        };
      },
    },
    {
      id: 'linked', depth: 'advanced', make: (d) => {
        const [stem, k, why] = d.pick([
          ['Hospitals inform the police of every fatal accident, and the police list is then matched with the hospital list.', 0, 'The police list is partly a copy. Both lists hold the same people, the overlap is large, and those missing from both are underrated.'],
          ['People who are well off get into both the register of a clinic and the list of an insurance. The poor are in neither.', 0, 'Some people are easy to find for both lists and others for none. The overlap is large, and those missing from both are underrated.'],
          ['Patients who are treated in a private clinic are never in the public register, and the other way round, but for a few.', 1, 'Being in the one keeps people out of the other. The overlap is small, and the estimate comes out too high.'],
          ['Many names are spelt in two ways, and a third of the true matches are not found.', 1, 'Every match that is missed makes the overlap smaller, and the estimate larger.'],
        ]);
        const O = ['It will be too low', 'It will be too high', 'It will be right, only less exact'];
        return { kind: 'choice', keep: true, stem, ask: 'What happens to the estimate from the two lists?', options: O, answer: O[k], solution: [why] };
      },
    },
    {
      id: 'model', depth: 'advanced', make: (d) => {
        const [stem, right, wrong, why] = d.pick([
          ['A student takes the number of strokes in India in 2019 from the edition of 2019 of the Global Burden of Disease study, and that of 2023 from the edition of 2023. She reports the difference as a trend.', 'Take both years from the same edition', ['Take the mean of the two editions for each year', 'Add a confidence interval to the difference', 'Divide both numbers by the number of people'], 'Each edition works out all years again, with new data and methods. Between two editions the method changes, and not only the disease.'],
          ['A paper finds that in the estimates of a global study anaemia is closely linked to the income of a State. The study had used income to estimate anaemia where data were missing.', 'Use measured data, since the link was put in by the model itself', ['Use more States, so that the link becomes more exact', 'Use the median income of each State in place of the mean', 'Report the link as strong evidence that income matters'], 'The paper finds again what the model assumed. A test needs data that the model has not touched.'],
        ]);
        return { kind: 'choice', stem, ask: 'What should be done?', options: [right, ...wrong], answer: right, solution: [why] };
      },
    },
    {
      id: 'projected', depth: 'advanced', make: (d) => {
        const old = d.step(180000, 420000, 20000), g = d.pick([12, 14, 16, 18]), cases = d.int(90, 420), now = old * (1 + g / 100), out = (1e5 * cases) / now;
        return {
          kind: 'number', dp: 1, unit: 'per 1,00,000', label: 'Rate', tol: 0.12, rel: 0.004, stem: `A block had ${count(old)} people at the last census. The State has grown by ${g}% since. Last year ${cases} new patients with tuberculosis were notified.`, ask: 'What is the notification rate per 1,00,000 people, if the block has grown as the State did?', answer: out, given: { old, g, cases },
          slips: [{ value: (1e5 * cases) / old, say: `That uses the people of the last census. There are ${g}% more today, so the rate comes out too high.` }, { value: ((1e5 * cases) / old) * (1 - g / 100), say: `Divide by ${fixed(1 + g / 100, 2)}. Taking ${g}% off the rate is not the same.` }],
          solution: [`People today: ${count(old)} × ${fixed(1 + g / 100, 2)} = ${count(Math.round(now))}.`, `${cases} × 1,00,000 ÷ ${count(Math.round(now))} = ${fixed(out, 1)}. Say how the number of people was worked out: a block rarely grows exactly as its State does.`],
        };
      },
    },
    {
      id: 'pieces', depth: 'advanced', make: (d) => {
        const p = d.pick([18, 21, 24]);
        const O = ['No difference between blocks can be seen, because each got the same share', 'The districts at the border of the State will come out too high', 'The figures are exact, because they add up to the figure of the State', 'The figures are too low, because children are missing from a census'];
        return { kind: 'choice', stem: `A State survey finds that ${p}% of children under five are wasted. A planner multiplies the number of children in each block by ${p}% and draws a map of "wasted children by block".`, ask: 'What is wrong with the map?', options: O, answer: O[0], solution: ['It is a map of where children live. The blocks that need help most are exactly those that differ from the mean, and the sum has wiped that out. For blocks one needs data from blocks: a small survey, or the records of the anganwadis, with their faults named.'] };
      },
    },
  ],
};

export default DATA_SOURCES;
