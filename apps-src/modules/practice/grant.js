/* Practice bank: timeline and budget. Prices and projects are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { rupees } from '../../engine/economics.js';
import { fixed, count } from '../../engine/format.js';
import { normal } from '../../engine/dist.js';

const R = (x) => rupees(x, true);
const HEAD = ['Staff', 'Recurring costs', 'Travel', 'Equipment'];
const ITEMS = [[0, 'The pay of two field investigators for four months'], [0, 'A laboratory technician, half-time'], [1, 'Cuvettes for 800 haemoglobin tests'], [1, 'Printing of forms and consent sheets'], [1, 'Lost wages of the participants'], [2, 'Hire of a jeep for 30 days'], [2, 'Daily allowance of the field team'], [3, 'Two haemoglobin meters'], [3, 'A tablet computer for each team']];

export const GRANT = {
  id: 'grant', stage: 'prepare', version: 1, title: 'Timeline and Budget',
  lede: 'How long it takes, what has to wait for what, what it costs, and what to do when it falls behind.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'first', depth: 'basic', make: (d) => {
        const O = ['The approval of the ethics committee', 'The list of references', 'The choice of the journal', 'The analysis of the first half'];
        return { kind: 'choice', stem: `A team plans ${d.pick(['a survey in 30 villages', 'a trial of two dressings', 'interviews with mothers'])}.`, ask: 'What must be there before the first participant is enrolled?', options: O, answer: O[0], solution: ['And for a trial the registration in the CTRI as well. Draw the plan so that nothing that involves people stands to the left of these two.'] };
      },
    },
    { id: 'head', depth: 'basic', make: (d) => { const [k, x] = d.pick(ITEMS); return { kind: 'choice', keep: true, stem: `${x}.`, ask: 'Under which head of the budget does this belong?', options: HEAD, answer: HEAD[k], solution: [['People who are paid by the month.', 'What is used up, or is paid for each participant.', 'Vehicles, fares, and allowances for days away.', 'What is still there when the project is over.'][k], 'Funders use slightly different names. Take theirs.'] }; } },
    {
      id: 'staff-cost', depth: 'basic', make: (d) => {
        const p = d.step(18000, 40000, 1000), n = d.int(2, 4), m = d.int(3, 9);
        return {
          kind: 'number', dp: 0, rel: 0.001, unit: '₹', stem: `${n} field investigators are needed for ${m} months, at ${R(p)} a month each.`, ask: 'What does this line of the budget come to?', answer: p * n * m, given: { p, n, m },
          slips: [{ value: p * m, say: 'That is for one of them.' }, { value: p * n, say: 'That is for one month.' }],
          solution: [`${R(p)} × ${n} × ${m} = ${R(p * n * m)}.`, 'Do not forget the months of training, and the weeks after the last interview.'],
        };
      },
    },
    {
      id: 'kits', depth: 'basic', make: (d) => {
        const n = d.step(200, 900, 50), w = d.pick([5, 10]), box = d.pick([25, 50]), need = Math.ceil(n * (1 + w / 100) - 1e-9), out = Math.ceil(need / box - 1e-9);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'boxes', stem: `${n} people will be tested once. ${w}% more tests are bought for spoilt ones. They come in boxes of ${box}.`, ask: 'How many boxes have to be ordered?', answer: out, given: { n, w, box },
          slips: [{ value: Math.ceil(n / box), say: 'The spoilt ones are missing.' }, { value: Math.floor(need / box), say: 'Round up, or the last people cannot be tested.' }],
          solution: [`${n} × ${fixed(1 + w / 100, 2)} = ${count(need)} tests${Math.abs(need - n * (1 + w / 100)) > 1e-6 ? ' (rounded up)' : ''}. ÷ ${box} = ${fixed(need / box, 1)}, so ${out} boxes.`, 'Look at the date of expiry before you buy for two years.'],
        };
      },
    },
    {
      id: 'last-month', depth: 'basic', make: (d) => {
        const b = d.int(4, 7), n = d.int(4, 12), f = d.pick([3, 6]);
        return {
          kind: 'number', exact: true, dp: 0, stem: `Enrolment begins in month ${b} of a project and lasts ${n} months. Each participant is followed for ${f} months.`, ask: 'In which month of the project does the last follow-up end?', answer: b + n - 1 + f, given: { b, n, f },
          slips: [{ value: b + n + f, say: `The month in which enrolment begins counts as the first of the ${n}.` }, { value: b + n - 1, say: 'That is the end of enrolment. The last participant still has to be followed.' }],
          solution: [`Enrolment: months ${b} to ${b + n - 1}. Then ${f} more for the last participant: month ${b + n - 1 + f}. After that come cleaning, analysis and writing.`],
        };
      },
    },
    {
      id: 'same-time', depth: 'basic', make: (d) => {
        const O = ['The questionnaire is translated while the committee reads the application', 'The first patients are enrolled while the committee reads the application', 'The report is written while the protocol is being written', 'The data are analysed before they have been checked'];
        return { kind: 'choice', stem: `The project has ${d.pick([12, 18])} months, and the plan needs ${d.pick([2, 3])} more.`, ask: 'Which two activities may run side by side?', options: O, answer: O[0], solution: ['If the committee wants changes, the translation is changed a little. All the others put something before what it depends on.'] };
      },
    },
    {
      id: 'reason', depth: 'basic', make: (d) => {
        const O = ['2 investigators × 4 months: 800 interviews, 10 a day in all, 20 working days a month', '2 investigators are urgently needed for the project', 'Investigators, as per norms', 'Other projects have had 2 investigators as well'];
        return { kind: 'choice', stem: `The funder wants a reason for "${d.pick(['field investigators', 'two field investigators'])}".`, ask: 'Which one will convince?', options: O, answer: O[0], solution: ['800 ÷ 10 = 80 days, or 4 months of 20 days. Whoever reads this can check it. A reason that fits every project is none.'] };
      },
    },
    {
      id: 'forgotten', depth: 'basic', make: (d) => {
        const O = ['Cleaning the data, the analysis and writing', 'The title page', 'The inauguration', 'A second survey'];
        return { kind: 'choice', stem: `In the plan of a thesis of ${d.pick([18, 24])} months data are collected until the last month but one.`, ask: 'What has been forgotten?', options: O, answer: O[0], solution: ['Count at least three or four months between the last form and the finished text. The guide, too, wants to read.'] };
      },
    },
    {
      id: 'season', depth: 'basic', make: (d) => {
        const O = ['Roads are cut off, and people are in the fields', 'Blood pressure cannot be measured in the rain', 'Nobody is ill at this time', 'The ethics committee forbids it'];
        return { kind: 'choice', stem: `A survey in hill villages of Odisha is planned for July to ${d.pick(['August', 'September'])}.`, ask: 'What speaks against it?', options: O, answer: O[0], solution: ['Put the field work into the dry months, or plan for lost days. And ask yourself whether what you measure changes with the season, as malaria, diarrhoea and diet do.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'approach', depth: 'intermediate', make: (d) => {
        const n = d.step(300, 900, 50), r = d.pick([10, 15, 20, 25]), out = Math.ceil(n / (1 - r / 100) - 1e-9);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'people', stem: `${n} people must be interviewed. ${r}% of those who are visited will be away or will refuse.`, ask: 'How many have to be visited?', answer: out, given: { n, r },
          slips: [{ value: Math.ceil(n * (1 + r / 100)), say: `Of ${Math.ceil(n * (1 + r / 100))} people ${r}% would fail as well, and some would be missing. Divide by the share who take part.` }],
          solution: [`${n} ÷ ${fixed(1 - r / 100, 2)} = ${fixed(n / (1 - r / 100), 1)}, so ${count(out)}.`],
        };
      },
    },
    {
      id: 'field-months', depth: 'intermediate', make: (d) => {
        const teams = d.int(2, 4), w = 2, per = d.pick([5, 6, 8]), days = 20, n = d.step(600, 1800, 100), out = n / (teams * w * per * days);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'months', stem: `${count(n)} people are to be examined in their homes. There are ${teams} teams of 2 workers. One worker manages ${per} people a day, and there are ${days} working days in a month.`, ask: 'How many months does the field work take, if nothing goes wrong?', answer: out, given: { n, teams, w, per, days },
          slips: [{ value: n / (teams * per * days), say: 'Each team has two workers.' }, { value: n / (teams * w * per), say: 'Those are days. Divide by the working days of a month.' }],
          solution: [`In a day: ${teams} × 2 × ${per} = ${teams * w * per} people. In a month: ${count(teams * w * per * days)}.`, `${count(n)} ÷ ${count(teams * w * per * days)} = ${fixed(out, 1)} months. Something goes wrong: add a fifth for rain, festivals and second visits.`],
        };
      },
    },
    {
      id: 'pace', depth: 'intermediate', make: (d) => {
        const N = d.step(160, 300, 20), m = d.int(3, 6), got = d.int(Math.round(0.12 * N), Math.round(0.3 * N)), out = (N * m) / got;
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: 'months', stem: `A trial needs ${N} patients, and has enrolled ${got} in the first ${m} months.`, ask: 'How long will the whole enrolment take, if it goes on like this?', answer: out, given: { N, m, got },
          slips: [{ value: out - m, say: 'Those are the months that remain. The whole time is asked for.' }],
          solution: [`${got} ÷ ${m} = ${fixed(got / m, 1)} in a month. ${N} ÷ ${fixed(got / m, 1)} = ${fixed(out, 0)} months. Look at this number every month, and tell the funder early.`],
        };
      },
    },
    {
      id: 'rise', depth: 'intermediate', make: (d) => {
        const p = d.step(20000, 45000, 1000), r = d.pick([5, 8, 10]);
        return {
          kind: 'number', dp: 0, rel: 0.002, unit: '₹', stem: `A research assistant is paid ${R(p)} a month for two years. In the second year the pay rises by ${r}%.`, ask: 'What do the two years cost?', answer: 12 * p * (2 + r / 100), given: { p, r },
          slips: [{ value: 24 * p, say: 'The rise in the second year is missing.' }, { value: 24 * p * (1 + r / 100), say: 'The first year is paid without the rise.' }],
          solution: [`First year: 12 × ${R(p)} = ${R(12 * p)}.`, `Second year: ${R(12 * p)} × ${fixed(1 + r / 100, 2)} = ${R(12 * p * (1 + r / 100))}.`, `Together ${R(12 * p * (2 + r / 100))}.`],
        };
      },
    },
    {
      id: 'overheads', depth: 'intermediate', make: (d) => {
        const x = d.step(600000, 2400000, 100000), c = d.pick([3, 5]), o = d.pick([5, 10, 15]), out = x * (1 + c / 100) * (1 + o / 100);
        return {
          kind: 'number', dp: 0, rel: 0.002, unit: '₹', stem: `Staff, supplies, travel and equipment cost ${R(x)}. On this come ${c}% for contingency, and on the sum of both ${o}% overheads for the institution.`, ask: 'What is the total that has to be asked for?', answer: out, given: { x, c, o },
          slips: [{ value: x * (1 + (c + o) / 100), say: 'The overheads are taken on the sum that already includes the contingency.' }, { value: x * (1 + o / 100), say: 'The contingency is missing.' }],
          solution: [`${R(x)} × ${fixed(1 + c / 100, 2)} = ${R(x * (1 + c / 100))}. × ${fixed(1 + o / 100, 2)} = ${R(out)}.`, 'Ask the institution for its rate, and the funder whether it pays for it.'],
        };
      },
    },
    {
      id: 'per-person', depth: 'intermediate', make: (d) => {
        const n = d.step(200, 800, 50), x = n * d.step(900, 3000, 100);
        return {
          kind: 'number', dp: 0, rel: 0.002, unit: '₹', stem: `A project costs ${R(x)}, and ${n} people will take part.`, ask: 'What does one participant cost?', answer: x / n, given: { x, n },
          slips: [], solution: [`${R(x)} ÷ ${n} = ${R(x / n)}. Funders do this sum first. If yours is three times that of others, say why before they ask.`],
        };
      },
    },
    {
      id: 'promises', depth: 'intermediate', make: (d) => {
        const n = d.pick([40, 50, 60]);
        const O = ['Plan with half of it or less, and count them for a month before you begin', 'Plan with this number: he knows his clinic', 'Plan with a little more, as the study is interesting', 'Ask two more doctors, and take the highest number'];
        return { kind: 'choice', stem: `"We see ${n} such patients a month," says the doctor. The study needs them.`, ask: 'What do you do with this number?', options: O, answer: O[0], solution: ['As soon as a study begins, the patients seem to disappear: Lasagna\'s law. They were counted without the criteria, and without those who refuse. In 151 British trials the median was 0.92 participants for each centre and month, and 56% reached their target (Walters and colleagues, 2017).'] };
      },
    },
    {
      id: 'what-helps', depth: 'intermediate', make: (d) => {
        const O = ['To call those who have not answered', 'A more beautiful leaflet', 'A letter in advance', 'A film behind a QR code'];
        return { kind: 'choice', stem: `Few people answer the invitation to a ${d.pick(['trial', 'study'])} that was sent by post.`, ask: 'Which step has been shown to help?', options: O, answer: O[0], solution: ['In a Cochrane review of 91 studies, calls raised enrolment by 6 percentage points where few had answered. Leaflets tested with users, letters in advance and films made little or no difference. Nearly all of the evidence comes from rich countries (Parker and colleagues, 2026).'] };
      },
    },
    {
      id: 'approval-time', depth: 'intermediate', make: (d) => {
        const O = ['About four months, unless your own committee shows that it is faster', 'A week', 'None: it runs by itself', 'Two years'];
        return { kind: 'choice', stem: `A timeline has ${d.pick(['two weeks', 'one month'])} for the ethics committee.`, ask: 'How much is a careful plan?', options: O, answer: O[0], solution: ['At a large hospital in Mumbai the median from submission to approval was 102 days (Shetty and colleagues, 2024). Ask the secretary for the dates of the meetings, and for the last day to hand in.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'chain', depth: 'advanced', make: (d) => {
        const a = d.int(2, 4), b = d.int(3, 8), c = d.pick([b - 2, b + 2, b + 3]), e = d.int(2, 5);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'months', stem: `The protocol takes ${a} months. Then two things run side by side: approval (${b} months), and making and testing the questionnaire (${c} months). Field work (${e} months) can begin only when both are finished.`, ask: 'What is the shortest time from the start to the end of the field work?', answer: a + Math.max(b, c) + e, given: { a, b, c, e },
          slips: [{ value: a + b + c + e, say: 'Two of them run at the same time.' }, { value: a + Math.min(b, c) + e, say: 'The field work has to wait for the slower one.' }],
          solution: [`${a} + ${Math.max(b, c)} + ${e} = ${a + Math.max(b, c) + e}. The longest chain decides, the critical path: every week lost on it is lost for the project.`],
        };
      },
    },
    {
      id: 'slack', depth: 'advanced', make: (d) => {
        const b = d.int(5, 9), c = b - d.int(1, 4);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'months', stem: `Approval takes ${b} months, and the questionnaire ${c}. Both begin on the same day, and the field work needs both.`, ask: 'By how much may the questionnaire be late without delaying the field work?', answer: b - c, given: { b, c },
          slips: [{ value: 0, say: 'It is finished earlier than the approval. It may take a little longer.' }],
          solution: [`${b} − ${c} = ${b - c}. This is the slack. Put your best people where there is none.`],
        };
      },
    },
    {
      id: 'three-point', depth: 'advanced', make: (d) => {
        const a = d.int(3, 5), m = a + d.int(1, 3), b = m + d.int(4, 9);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'months', stem: `Nobody knows how long the enrolment will take: at best ${a} months, most likely ${m}, at worst ${b}.`, ask: 'What is the expected time by the three-point rule, (best + 4 × most likely + worst) ÷ 6?', answer: (a + 4 * m + b) / 6, given: { a, m, b },
          slips: [{ value: (a + m + b) / 3, say: 'The most likely value counts four times.' }, { value: m, say: 'Delays are longer than gains. The expected time lies above the most likely one.' }],
          solution: [`(${a} + ${4 * m} + ${b}) ÷ 6 = ${fixed((a + 4 * m + b) / 6, 1)}. It is more than ${m}, as things can go wrong by more than they can go right.`],
        };
      },
    },
    {
      id: 'sites', depth: 'advanced', make: (d) => {
        const N = d.step(240, 600, 20), r = d.pick([1.5, 2, 2.5, 3, 4]), m = d.pick([12, 18, 24]), out = Math.ceil(N / (r * m) - 1e-9);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'hospitals', stem: `A trial needs ${N} patients in ${m} months. One hospital enrols ${fixed(r, r % 1 ? 1 : 0)} in a month.`, ask: 'How many hospitals are needed?', answer: out, given: { N, r, m },
          slips: [{ value: Math.floor(N / (r * m)), say: 'Round up.' }, { value: Math.ceil(N / m), say: 'That is the number of patients in a month. How many hospitals bring them?' }],
          solution: [`One hospital brings ${fixed(r, r % 1 ? 1 : 0)} × ${m} = ${fixed(r * m, 0)}. ${N} ÷ ${fixed(r * m, 0)} = ${fixed(N / (r * m), 1)}, so ${out}. Not all of them begin on the first day: take one or two more.`],
        };
      },
    },
    {
      id: 'power-left', depth: 'advanced', make: (d) => {
        const s = d.pick([50, 60, 70, 80]), z = 2.8 * Math.sqrt(s / 100) - 1.96, out = 100 * normal.cdf(z);
        return {
          kind: 'number', dp: 0, tol: 1, unit: '%', stem: `A trial was planned with 80% power at the 5% level. Only ${s}% of the planned number were enrolled. Then z = 2.80 × √(share enrolled) − 1.96, and the power is the area of the normal curve to the left of z.`, ask: 'What power is left?', answer: out, given: { s },
          slips: [{ value: (80 * s) / 100, say: 'Power does not fall in proportion to the number.' }],
          solution: [`z = 2.80 × ${fixed(Math.sqrt(s / 100), 3)} − 1.96 = ${fixed(z, 2).replace('-', '−')}. To the left of it lie ${fixed(out, 0)}%.`, 'The estimate is still worth reporting, with its wide interval.'],
        };
      },
    },
    {
      id: 'one-or-two', depth: 'advanced', make: (d) => {
        const f = d.step(50000, 90000, 10000), t = d.step(60000, 100000, 10000), m = d.pick([6, 8, 10]), one = m * (f + t), two = (m / 2) * (f + 2 * t);
        return {
          kind: 'number', dp: 0, rel: 0.002, unit: '₹', stem: `Office, car and coordinator cost ${R(f)} a month, as long as the field work lasts. A field team costs ${R(t)} a month. One team needs ${m} months, two teams need ${m / 2}.`, ask: 'How much is saved by taking two teams?', answer: one - two, given: { f, t, m },
          slips: [{ value: two, say: 'That is what two teams cost. The saving is asked for.' }, { value: (m / 2) * t, say: 'The teams cost the same in both cases. What is saved are the fixed costs of the shorter time.' }],
          solution: [`One team: ${m} × (${R(f)} + ${R(t)}) = ${R(one)}.`, `Two teams: ${m / 2} × (${R(f)} + 2 × ${R(t)}) = ${R(two)}.`, `Saved: ${R(one - two)}, and ${m / 2} months. Against this stand the training of a second team, and its supervision.`],
        };
      },
    },
    {
      id: 'behind', depth: 'advanced', make: (d) => {
        const O = ['Read the log of all patients who were screened: who is lost, and at which step?', 'Relax the criteria, and mention it in the paper', 'Stop the trial at once', 'Enrol some patients twice'];
        return { kind: 'choice', stem: `Half of the time is over, and ${d.int(28, 40)}% of the patients have been enrolled.`, ask: 'What comes first?', options: O, answer: O[0], solution: ['Perhaps few are eligible, perhaps nobody asks them on Sundays, perhaps many refuse. Each has its own remedy. In one trial listening to the recruiters, and changing what they said, raised the share who agreed to be randomised from 40% to 70% (Donovan and colleagues, 2002). New criteria need the committee.'] };
      },
    },
    {
      id: 'pilot', depth: 'advanced', make: (d) => {
        const n = d.pick([20, 24, 30]);
        const O = ['How many can be enrolled, how many stay, and how much the outcome varies', 'Whether the treatment works', 'The p-value of the main trial', 'Nothing: it is too small'];
        return { kind: 'choice', stem: `Before a large trial a pilot with ${n} patients is run.`, ask: 'What can it tell?', options: O, answer: O[0], solution: ['It tries out the trial, and not the treatment (Eldridge and colleagues, 2016). Fix beforehand what would make you go on, change something, or stop: for instance, go on if at least 60% agree.'] };
      },
    },
  ],
};

export default GRANT;
