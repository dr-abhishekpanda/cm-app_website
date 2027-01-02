/* Practice bank: what epidemiology is for. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const pct = (x, k = 0) => `${fixed(x, k)}%`;
const USES = ['Following a disease through the years', 'Community diagnosis', 'Studying how health services work', 'Estimating a person\'s own risk', 'Completing the clinical picture', 'Telling syndromes apart', 'Searching for causes'];
const LEVELS = ['Primordial prevention', 'Primary prevention', 'Secondary prevention', 'Tertiary prevention'];
const MODES = ['Health promotion', 'Specific protection', 'Early diagnosis and treatment', 'Limiting disability', 'Rehabilitation'];

export const EPIDEMIOLOGY = {
  id: 'epidemiology', stage: 'plan', version: 1, title: 'What Epidemiology Is For',
  lede: 'Numerators with their denominators, time, place and person, the uses of epidemiology, levels of prevention, and the way from a pattern to a cause.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'times', depth: 'basic', make: (d) => {
        const na = d.step(2400, 4800, 200), nb = d.step(200, 500, 50), a = d.int(20, 48), b = d.int(12, 19), ra = (1000 * a) / na, rb = (1000 * b) / nb;
        return {
          kind: 'number', dp: 1, unit: 'times', label: 'Times as high', tol: 0.08, rel: 0.02, stem: `Last month ${a} people fell ill with typhoid in Village A and ${b} in Village B. Village A has ${count(na)} people, Village B ${count(nb)}.`, ask: 'How many times as high is the rate in Village B as in Village A?', answer: rb / ra, given: { a, na, b, nb },
          slips: [{ value: ra / rb, say: 'That is the other way round: A compared with B.' }, { value: b / a, say: 'These are numbers of patients. Divide each by the people who could have fallen ill.' }],
          solution: [`A: ${a} ÷ ${count(na)} = ${fixed(ra, 1)} per 1,000. B: ${b} ÷ ${count(nb)} = ${fixed(rb, 1)} per 1,000.`, `${fixed(rb, 1)} ÷ ${fixed(ra, 1)} = ${fixed(rb / ra, 1)}. The village with fewer patients has the larger problem.`],
        };
      },
    },
    {
      id: 'denominator', depth: 'basic', make: (d) => {
        const n = d.step(140, 460, 20), [what, who] = d.pick([['children with pneumonia', 'children'], ['snake bites', 'people'], ['women with severe anaemia', 'women'], ['patients with leptospirosis', 'people']]);
        const O = [`The number of ${who} from whom these patients came, for the same year`, 'The number of patients who got well', 'The number of beds in the hospital', 'The number of patients with any disease in the same hospital'];
        return {
          kind: 'choice', stem: `A district hospital admitted ${n} ${what} last year. Somebody wants to know how common this is in the district.`, ask: 'What is missing?', options: O, answer: O[0],
          why: { [O[3]]: 'That would give a share of admissions. It rises when other diseases become rarer.' },
          solution: ['A rate needs a denominator: everybody who could have fallen ill and would have been counted. Even then the patients who went elsewhere, or nowhere, are missing from the numerator.'],
        };
      },
    },
    {
      id: 'tpp', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([
          ['Scrub typhus is reported mostly from August to November.', 0], ['The cases of cholera rose within two days and were over after a week.', 0],
          ['Most patients with jaundice live along the same water pipe.', 1], ['Malaria is commoner in the forest blocks than in the plains.', 1],
          ['Most of those with silicosis work in stone crushers.', 2], ['Anaemia is commoner in women of 15 to 49 years than in men.', 2],
        ]);
        const O = ['Time', 'Place', 'Person'];
        return { kind: 'choice', keep: true, stem, ask: 'Which part of the description is this?', options: O, answer: O[k], solution: [['When they fell ill: season, trend, or the shape of an epidemic curve.', 'Where they fell ill: a map shows it best.', 'Who fell ill: age, sex, work, habits. Compare rates, for there may simply be more people of that kind.'][k]] };
      },
    },
    {
      id: 'clue', depth: 'basic', make: (d) => {
        const [stem, right, wrong, why] = d.pick([
          ['Of 60 people with vomiting nearly all fell ill between 9 p.m. and midnight, and all had been at one wedding lunch.', 'One meal that carried a toxin or a germ', ['Spread from person to person over weeks', 'A disease of the work place', 'A disease that runs in families'], 'All at once, and after one event: look at what was served. Time has given it away.'],
          ['Jaundice struck all ages and both sexes, but almost only houses on one side of the main road.', 'Something that only those houses share, such as their water', ['Something in the work of young men', 'Something that happens only in one season', 'An inherited disease'], 'Place has given it away: the two sides of the road differ in something.'],
          ['Breathlessness is found in men of 30 to 50 years in many villages. Nearly all have worked in the same quarries.', 'Dust at their work', ['Drinking water of one village', 'A meal that all had eaten', 'Mosquitoes around the houses'], 'Person has given it away: the same work in different places.'],
        ]);
        return { kind: 'choice', stem, ask: 'What does the pattern suggest first?', options: [right, ...wrong], answer: right, solution: [why, 'It is an idea to be tested, and no proof.'] };
      },
    },
    {
      id: 'question', depth: 'basic', make: (d) => {
        const right = d.pick(['Why is leprosy found in this block and not in the next one?', 'How many women of this district have anaemia, and which ones?', 'Would fewer children die if every village had a trained health worker?']);
        const O = [right, ...d.some(['Which antibiotic should this child with pneumonia get?', 'Does this woman have hypothyroidism?', 'Which artery is blocked in this man?', 'At what dose does this patient begin to bleed?'], 3)];
        return { kind: 'choice', stem: 'Four questions are put to you on the same morning.', ask: 'Which one is a question for epidemiology?', options: O, answer: right, solution: ['Epidemiology asks about groups: how much, who, where, when and why. The other three are about one patient. Their answers still rest on studies of groups.'] };
      },
    },
    {
      id: 'use', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([
          ['Deaths from tetanus in newborns are plotted for every year since 1985.', 0], ['Students visit every house of a village and list its five commonest health problems.', 1],
          ['Of 100 people with diabetes found in a survey, only 40 were under treatment.', 2], ['A man of 50 who smokes is told how likely he is to have a stroke within ten years.', 3],
          ['A survey from house to house shows that many people with sickle cell trait never had a complaint.', 4], ['Patients with a strange fever fall into two groups, by age, season and outcome: two diseases, as it turns out.', 5],
          ['Women with cancer of the cervix are compared with others for infection with a papillomavirus.', 6],
        ]);
        const O = [USES[k], ...d.some(USES.filter((_, i) => i !== k), 3)];
        return { kind: 'choice', stem, ask: 'Which use of epidemiology does this show?', options: O, answer: USES[k], solution: [`${USES[k]} is one of the seven uses that Morris listed in 1955. The others: ${USES.filter((_, i) => i !== k).map((u) => u.charAt(0).toLowerCase() + u.slice(1)).join('; ')}.`] };
      },
    },
    {
      id: 'hidden', depth: 'basic', make: (d) => {
        const n = d.step(240, 720, 40), share = d.pick([20, 25, 30, 35, 40, 45]), known = Math.round((n * share) / 100), out = (n - known) / known;
        return {
          kind: 'number', dp: 1, unit: 'people', label: 'For every known patient', tol: 0.08, stem: `A survey finds ${count(n)} adults with high blood pressure. Only ${count(known)} of them knew of it.`, ask: 'For every known patient, how many do not know that they are ill?', answer: out, given: { n, known },
          slips: [{ value: n / known, say: 'That counts the known patient as well. Take the known away first.' }, { value: known / (n - known), say: 'The other way round: known patients for every hidden one.' }],
          solution: [`Hidden: ${count(n)} − ${count(known)} = ${count(n - known)}. For every known patient: ${count(n - known)} ÷ ${count(known)} = ${fixed(out, 1)}.`, 'This is the iceberg: the clinic sees the tip, and the survey finds the rest.'],
        };
      },
    },
    {
      id: 'tip', depth: 'basic', make: (d) => {
        const [dis, k] = d.pick([['hypertension', 0], ['infection with the tubercle bacillus', 0], ['dengue', 0], ['anaemia', 0], ['rabies', 1], ['measles in children who were never vaccinated', 1]]);
        const O = ['Many of those affected have no complaint, so hospital records show only a small part', 'Nearly everybody affected falls visibly ill, so there is hardly a hidden part'];
        return { kind: 'choice', stem: `Think of ${dis}.`, ask: 'How much of it lies under the water line of the iceberg?', options: [...O, 'Nothing can be said without a randomised trial'], answer: O[k], solution: [k ? 'The iceberg does not fit every disease. Here almost every infection shows itself. Patients can still be missing from the records because they never reached a hospital.' : 'What the hospital sees is the tip. A survey, a screening test or a blood test for antibodies shows the rest.'] };
      },
    },
    {
      id: 'level', depth: 'basic', make: (d) => {
        const [stem, k, why] = d.pick([
          ['A town builds footpaths and playgrounds, so that children grow up moving.', 0, 'The risk factor, too little movement, is kept from arising in the first place.'], ['A law keeps the sale of tobacco away from schools, so that children do not begin.', 0, 'The habit is kept from arising.'],
          ['Girls of 14 years are vaccinated against the human papillomavirus.', 1, 'The disease has not begun, and the vaccine protects against one thing: specific protection.'], ['All salt that is sold contains iodine.', 1, 'Healthy people are protected before a disease begins.'], ['Workers in a stone crusher get wet drilling and masks against silicosis.', 1, 'The dust is kept out before the lungs are harmed.'],
          ['Women of 30 to 65 years are screened for precancer of the cervix, and it is treated.', 2, 'The disease has begun without a sign, and is found early.'], ['Contacts of a leprosy patient are examined for early patches, and treated.', 2, 'The disease has begun, and is found before it does harm.'],
          ['A patient learns to walk again after a stroke.', 3, 'The damage is done: this is rehabilitation.'], ['People who have lost the feeling in their feet get shoes that protect them.', 3, 'The disease is there: further disability is prevented.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which level of prevention is this?', options: LEVELS, answer: LEVELS[k], solution: [why] };
      },
    },
    {
      id: 'mode', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([
          ['Families learn to keep a kitchen garden and to wash their hands.', 0], ['Pregnant women get tablets of iron and folic acid.', 1], ['Infants are vaccinated against measles and rubella.', 1],
          ['Everybody who has coughed for two weeks has the sputum tested, and is treated.', 2], ['A patient with leprosy learns to care for a hand without feeling, so that no finger is lost.', 3], ['A child who had polio gets splints early, so that the leg does not become stiff and bent.', 3],
          ['A man who lost his sight learns a trade.', 4], ['A woman with an artificial leg goes back to her work.', 4],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which mode of intervention is this?', options: MODES, answer: MODES[k], solution: ['The first two belong to primary prevention, early diagnosis and treatment to secondary, the last two to tertiary prevention.'] };
      },
    },
    {
      id: 'strategy', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([['The salt in all packaged food is reduced by law.', 0], ['Petrol and paint are sold without lead.', 0], ['All drinking water of a town is chlorinated.', 0], ['Adults whose blood pressure is 160 mmHg or more are looked for and treated.', 1], ['Pregnant women with a short stature are sent to a hospital to give birth.', 1], ['Children of parents with tuberculosis get preventive treatment.', 1]]);
        const O = ['The population strategy', 'The high-risk strategy'];
        return { kind: 'choice', keep: true, stem, ask: 'Which strategy of prevention is this?', options: [...O, 'Neither: this is treatment of the sick'], answer: O[k], solution: [k ? 'People at high risk are looked for, one by one. They gain most, and the others are left alone.' : 'Everybody is reached, without anyone being examined. Each person gains little, and the population much.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'cut-deaths', depth: 'intermediate', make: (d) => {
        const s = d.pick([2, 3, 4, 5, 6, 8, 10]), out = 100 * (1 - 2 ** (-s / 20));
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.7, stem: `At ages 40 to 69 each 20 mmHg more of systolic pressure doubles the risk of dying of heart disease. Less salt lowers the pressure of everybody in a town by ${s} mmHg.`, ask: 'By what share should deaths from heart disease fall, if the whole difference in risk is undone?', answer: out, given: { s },
          slips: [{ value: (100 * s) / 20, say: 'The risk doubles; it does not rise by the same amount with each mmHg. Use powers of 2.' }, { value: 100 * 2 ** (-s / 20), say: 'That is what is left of the deaths.' }],
          solution: [`Risk ratio for ${s} mmHg less: 2 to the power of −${s} ÷ 20 = ${fixed(2 ** (-s / 20), 3)}.`, `Deaths fall by 1 − ${fixed(2 ** (-s / 20), 3)} = ${pct(out)}. Nobody in the town would notice ${s} mmHg.`],
        };
      },
    },
    {
      id: 'low-risk-share', depth: 'intermediate', make: (d) => {
        const hi = d.pick([1000, 1500, 2000]), lo = 10000 - hi, r1 = d.pick([30, 40, 50, 60]), r0 = d.pick([6, 8, 10, 12]), c1 = (hi * r1) / 1000, c0 = (lo * r0) / 1000, out = (100 * c0) / (c0 + c1);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.7, stem: `In a town of 10,000 adults ${count(hi)} are at high risk of a heart attack, ${r1} per 1,000 a year. The other ${count(lo)} have a risk of ${r0} per 1,000.`, ask: 'What share of all heart attacks strikes people who are not at high risk?', answer: out, given: { hi, r1, lo, r0 },
          slips: [...(c0 === c1 ? [] : [{ value: 100 - out, say: 'That is the share from the people at high risk.' }]), { value: lo / 100, say: 'That is their share of the people.' }],
          solution: [`High risk: ${count(hi)} × ${r1} ÷ 1,000 = ${fixed(c1, 0)} a year. The others: ${count(lo)} × ${r0} ÷ 1,000 = ${fixed(c0, 0)}.`, `${fixed(c0, 0)} ÷ ${fixed(c0 + c1, 0)} = ${pct(out)}. Many people at a small risk can have more cases between them than a few at a large one.`],
        };
      },
    },
    {
      id: 'high-risk-gain', depth: 'intermediate', make: (d) => {
        const hi = d.pick([800, 1000, 1500, 2000]), r1 = d.pick([30, 40, 50]), reach = d.pick([20, 25, 40, 50, 60]), rrr = d.pick([20, 25, 30]), out = ((hi * r1) / 1000) * (reach / 100) * (rrr / 100);
        return {
          kind: 'number', dp: 1, unit: 'heart attacks', label: 'Prevented a year', tol: 0.08, stem: `${count(hi)} adults of a block are at high risk of a heart attack, ${r1} per 1,000 a year. A programme finds and treats ${reach}% of them, and treatment lowers the risk by ${rrr}%.`, ask: 'How many heart attacks does it prevent in a year?', answer: out, given: { hi, r1, reach, rrr },
          slips: [{ value: ((hi * r1) / 1000) * (rrr / 100), say: `That would hold if all of them were treated. Only ${reach}% are.` }],
          solution: [`Without the programme: ${count(hi)} × ${r1} ÷ 1,000 = ${fixed((hi * r1) / 1000, 0)}.`, `Prevented: ${fixed((hi * r1) / 1000, 0)} × ${fixed(reach / 100, 2)} × ${fixed(rrr / 100, 2)} = ${fixed(out, 1)}. What a good medicine achieves depends on how many people it reaches.`],
        };
      },
    },
    {
      id: 'controlled', depth: 'intermediate', make: (d) => {
        const n = d.step(600, 1400, 100), knew = Math.round(n * d.pick([0.4, 0.45, 0.5, 0.55])), treated = Math.round(knew * d.pick([0.5, 0.6, 0.7])), ctl = Math.round(treated * d.pick([0.3, 0.4, 0.5, 0.6])), ofAll = d.yes(), out = (100 * ctl) / (ofAll ? n : treated);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `Of ${count(n)} adults with diabetes found in a survey ${count(knew)} knew of it, ${count(treated)} were on treatment, and in ${count(ctl)} the blood sugar was under control.`, ask: ofAll ? 'What share of all adults with diabetes is under control?' : 'In what share of those on treatment is the blood sugar under control?', answer: out, given: { n: ofAll ? n : treated, ctl },
          slips: [{ value: (100 * ctl) / (ofAll ? treated : n), say: ofAll ? 'That is the share of those on treatment.' : 'That is the share of all who have diabetes.' }, { value: (100 * ctl) / knew, say: 'That is the share of those who knew.' }],
          solution: [`${count(ctl)} ÷ ${count(ofAll ? n : treated)} = ${pct(out)}.`, ofAll ? 'This is the figure for the programme: it falls with every patient lost on the way.' : 'This is the figure for the clinic: how good the treatment is, once somebody gets it.'],
        };
      },
    },
    {
      id: 'hill', depth: 'intermediate', make: (d) => {
        const V = ['Strength', 'Consistency', 'Time', 'Gradient', 'Experiment', 'Plausibility'];
        const [stem, k] = d.pick([
          ['Women who chew tobacco have seven times the risk of cancer of the mouth.', 0], ['Studies from Kerala, Taiwan and Sudan find the same link.', 1], ['Blood was taken and stored years before anybody fell ill, and those with the virus in it fell ill later.', 2],
          ['The more quids are chewed in a day, the more often the cancer is found.', 3], ['Where a programme helped people to give up, the cancer became rarer.', 4], ['The leaf contains substances that cause tumours in animals.', 5],
        ]);
        return { kind: 'choice', stem, ask: 'Which of Hill\'s viewpoints does this speak for?', options: [V[k], ...d.some(V.filter((_, i) => i !== k), 3)], answer: V[k], solution: ['Hill (1965) named nine: strength, consistency, specificity, time, gradient, plausibility, coherence, experiment and analogy. Only time cannot be missing.'] };
      },
    },
    {
      id: 'first', depth: 'intermediate', make: (d) => {
        const [stem, right, wrong] = d.pick([
          ['People with cancer of the stomach are asked what they eat now. They eat less meat than healthy people. The author concludes that little meat causes the cancer.', 'The cancer may have changed what they eat', ['The cancer is too rare for such a study', 'Meat was not weighed', 'A case-control study cannot give an odds ratio']],
          ['In a survey, adults with arthritis of the knee weigh more and walk less. The author concludes that walking little causes the arthritis.', 'The arthritis may be why they walk less', ['Arthritis is too common for a survey', 'Weight cannot be measured in a survey', 'The people should have been matched for height']],
          ['Mothers of children with diarrhoea are found to treat their drinking water more often than others. The author advises against treating water.', 'The mothers may have begun to treat the water because of the diarrhoea', ['Treating water takes too much time', 'The children were too young for the study', 'Only a laboratory can judge water']],
        ]);
        return { kind: 'choice', stem, ask: 'What is the first objection?', options: [right, ...wrong], answer: right, solution: ['A cause comes before its effect. When both are asked about on the same day, the order is unknown, and the disease may have led to the "exposure". Ask how things were before the illness, or follow healthy people.'] };
      },
    },
    {
      id: 'next', depth: 'intermediate', make: (d) => {
        const [stem, right, wrong, why] = d.pick([
          ['A map shows that kidney disease of unknown cause clusters in villages with deep wells. Nothing else is known.', 'Compare the wells used by patients with those of people without the disease', ['Close all deep wells of the State at once', 'Begin a randomised trial with a new medicine', 'Draw the same map again for the next year'], 'A pattern gives an idea. A case-control study tests it soon and for little money.'],
          ['Four cohort studies find fewer infections in newborns who are kept skin to skin. Mothers who did so were also richer and better schooled.', 'A randomised trial of skin-to-skin care', ['A fifth cohort study like the others', 'A case report', 'A survey of what mothers think of it'], 'The same bias in five studies is still a bias. Chance makes the groups alike, and here a trial is possible and fair.'],
          ['A trial shows that a mobile clinic halves deaths from snake bite in two districts. The State takes it up everywhere.', 'Watch the results as the programme grows, in ordinary use', ['Repeat the trial in the same two districts', 'Look for the cause of snake bites with a case-control study', 'Nothing: the trial has answered everything'], 'A trial shows what can be achieved. Whether it is achieved in ordinary use has to be seen from data of the programme.'],
        ]);
        return { kind: 'choice', stem, ask: 'What is the best next step?', options: [right, ...wrong], answer: right, solution: [why] };
      },
    },
    {
      id: 'paradox', depth: 'intermediate', make: (d) => {
        const k = d.pick([0, 1]), [stem, right, wrong, why] = [
          [`Seat belts are made compulsory. ${d.pick([400, 500, 600])} people must wear one all their lives for one death to be prevented.`, 'A measure that helps the population much can offer little to each person', ['Measures that help a population as a whole do some harm to each person in it', 'People at high risk gain nothing from a measure that is meant for everybody', 'A measure is useless if most of the people gain nothing from it themselves'], 'This is the prevention paradox (Rose). It is the reason why people see little point in a measure that saves many lives, and why it often needs a law or a habit to carry it.'],
          ['Most babies with Down syndrome have mothers below 35 years, though the risk of each younger mother is small.', 'Many people at a small risk can have more cases than a few at a large risk', ['The risk is higher in younger mothers than in older ones after all', 'The risk does not depend on the age of the mother in any way at all', 'The register must have missed many births to mothers above 35 years'], 'Younger mothers have many more babies. A programme that looks only at those at high risk misses most of the cases.'],
        ][k];
        return { kind: 'choice', stem, ask: 'What does this show?', options: [right, ...wrong], answer: right, solution: [why] };
      },
    },
    {
      id: 'between', depth: 'intermediate', make: (d) => {
        const [stem, right, wrong] = d.pick([
          ['States with more television sets per head have more heart attacks. An author concludes that people who watch television have more heart attacks.', 'Nothing shows that those with the heart attacks are those with the sets', ['Television is known to be harmless, so that the link must be due to chance', 'Heart attacks can be counted in a hospital, and never for a whole State', 'The number of States is too large for a comparison of this kind']],
          ['Districts with more literate women have more cancer of the breast. An author concludes that reading raises the risk.', 'Nothing is known of whether the women who fell ill could read', ['Cancer of the breast is too rare in India for any comparison', 'Literacy cannot be measured for a whole district at once', 'The districts should have been drawn by lot, and not all taken']],
        ]);
        return { kind: 'choice', stem, ask: 'What is wrong with the conclusion?', options: [right, ...wrong], answer: right, solution: ['This is the ecological fallacy: a link between places is taken for a link between people. It can give an idea, which must be tested in persons.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'uniform', depth: 'advanced', make: (d) => {
        const [stem, right] = d.pick([
          ['Everybody in a valley eats the same salt without iodine, and a third have a goitre. A case-control study inside the valley asks why.', 'Compare the valley with one whose salt has iodine, or give a part of it other salt'],
          ['In a country nearly everybody eats far more salt than the body needs. A cohort study inside it finds hardly any link between salt and blood pressure.', 'Compare populations that eat little salt with this one, or lower the salt of a whole group'],
        ]);
        const O = [right, 'Make the same study ten times as large, so that even a small difference will show', 'Match the sick and the healthy for age, sex, income and the size of the family', 'Keep the data, and adjust for the salt eaten in a regression model'];
        return { kind: 'choice', stem, ask: 'How can the cause be found?', options: O, answer: right, solution: ['What everybody shares cannot tell the sick from the healthy, however large the study. Inside the group one finds only who is more easily affected. Rose (1985) called these two questions sick individuals and sick populations.'] };
      },
    },
    {
      id: 'otherwise', depth: 'advanced', make: (d) => {
        const [a, b] = d.pick([[240, 90], [180, 70], [320, 150], [410, 160]]);
        const O = ['How many there would have been without the programme', 'The exact p-value of the fall between the two years', 'The names and the addresses of all the patients', 'How many cases the block had in each month of 1990'];
        return { kind: 'choice', stem: `Cases of malaria in a block fell from ${a} to ${b} in the three years after bed nets were given out. The report gives the nets the credit for ${a - b} cases.`, ask: 'What has to be known before one can say so?', options: O, answer: O[0], solution: ['An effect is the difference between what happened and what would have happened otherwise. Rain, other work against mosquitoes and a fall that had begun before the nets all count as "otherwise". A similar block without nets is the simplest stand-in.'] };
      },
    },
    {
      id: 'did', depth: 'advanced', make: (d) => {
        const a0 = d.step(44, 80, 2), b0 = a0 + d.pick([-6, -4, 4, 6]), trend = d.step(4, 14, 2), eff = d.step(6, 18, 2), a1 = a0 - trend - eff, b1 = b0 - trend, out = a0 - a1 - (b0 - b1);
        return {
          kind: 'number', dp: 0, exact: true, unit: 'per 1,000', label: 'Credit of the programme', stem: `In blocks with a new programme the death rate of newborns fell from ${a0} to ${a1} per 1,000 live births. In similar blocks without it the rate fell from ${b0} to ${b1}.`, ask: 'By how much did the rate fall because of the programme, if both groups would otherwise have gone the same way?', answer: out, given: { a0, a1, b0, b1 },
          slips: [{ value: a0 - a1, say: 'That is the whole fall. Part of it came without the programme as well.' }, { value: b1 - a1, say: 'That compares the two groups at the end only. They did not begin at the same level.' }],
          solution: [`With the programme: ${a0} − ${a1} = ${a0 - a1}. Without it: ${b0} − ${b1} = ${b0 - b1}.`, `${a0 - a1} − ${b0 - b1} = ${out} per 1,000. This is the difference in differences. It stands on the assumption that the two would have run side by side.`],
        };
      },
    },
    {
      id: 'sum-over', depth: 'advanced', make: (d) => {
        const [a, b] = d.pick([[60, 70], [55, 65], [80, 50], [75, 45]]);
        const O = ['Yes: a case that needs two causes is counted under both', 'No: shares of one whole cannot pass 100%', 'No: one of the two studies must be wrong', 'Yes, but only if the two causes never occur together'];
        return { kind: 'choice', stem: `One paper puts ${a}% of the strokes of a State down to high blood pressure, another puts ${b}% down to poor diet.`, ask: `Together that is ${a + b}%. Can both be right?`, options: O, answer: O[0], solution: ['Causes work together. A stroke that needed both would be prevented by removing either, so it counts in both shares (Rothman, 1976). For the same reason such shares must not be added up to say how much two programmes will prevent.'] };
      },
    },
    {
      id: 'two-causes', depth: 'advanced', make: (d) => {
        const n = d.step(200, 600, 50), a = Math.round(n * d.pick([0.5, 0.6, 0.7])), b = Math.round(n * d.pick([0.6, 0.7, 0.8])), out = a + b - n;
        return {
          kind: 'number', dp: 0, exact: true, unit: 'cases', label: 'Cases that needed both', stem: `Of ${n} new cases of a disease ${a} would not have happened without exposure A, and ${b} not without exposure B. Each case had at least one of the two among its causes.`, ask: 'How many cases needed both?', answer: out, given: { n, a, b },
          slips: [{ value: a + b, say: 'That counts the cases with both causes twice, and is more than there are.' }],
          solution: [`${a} + ${b} = ${a + b}, and there are only ${n}. The ${out} too many were counted twice: they needed both.`, `Removing A would prevent ${pct((100 * a) / n)}, removing B ${pct((100 * b) / n)}, and removing both 100%.`],
        };
      },
    },
    {
      id: 'start', depth: 'advanced', make: (d) => {
        const m = d.pick([6, 9, 12]);
        const O = [`Those who died or left in the first ${m} months could not get into the "regular" group`, 'The regular group is smaller than the other, so that its death rate cannot be exact', 'A cohort study cannot measure deaths, because it has no control group at the start', 'The patients knew to which of the groups they belonged, so nobody was blinded'];
        return { kind: 'choice', stem: `Patients with HIV who kept coming to the clinic for ${m} months are called "regular", all others "irregular". Counted from the first visit, deaths are far rarer among the regular ones.`, ask: 'What makes the comparison unfair?', options: O, answer: O[0], solution: [`To be called regular one had to live for ${m} months first. Write down the trial you would do: there, groups are formed on the day from which deaths are counted. Here they were formed ${m} months later.`] };
      },
    },
    {
      id: 'shift-or-treat', depth: 'advanced', make: (d) => {
        const h = d.pick([40, 42, 45, 48]), reach = d.pick([15, 20, 25, 30, 40]), s = d.pick([2, 3, 4, 5]), treat = (h * reach * (1 - 2 ** (-10 / 20))) / 100, all = 100 * (1 - 2 ** (-s / 20)), out = all - treat;
        return {
          kind: 'number', dp: 1, unit: 'percentage points', label: 'Everybody minus high risk', tol: 0.12, stem: `${h}% of deaths from heart disease come from people with a systolic pressure of 140 mmHg or more. A clinic programme reaches ${reach}% of them and lowers the pressure by 10 mmHg. A salt law would lower it by ${s} mmHg in everybody. Each 20 mmHg doubles the risk.`, ask: 'How many percentage points more of all deaths does the law prevent than the programme?', answer: out, given: { h, reach, s },
          solution: [`Programme: ${fixed(h / 100, 2)} × ${fixed(reach / 100, 2)} × (1 − 2 to the power of −10 ÷ 20) = ${fixed(h / 100, 2)} × ${fixed(reach / 100, 2)} × 0.293 = ${pct(treat, 1)} of all deaths.`, `Law: 1 − 2 to the power of −${s} ÷ 20 = ${pct(all, 1)}. Difference: ${fixed(out, 1)} percentage points.`, 'It is no contest: the two can run side by side.'],
        };
      },
    },
  ],
};

export default EPIDEMIOLOGY;
