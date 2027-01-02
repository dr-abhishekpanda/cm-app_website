/* Practice bank: ethics and registration. The studies are invented; the rules are those of the ICMR guidelines of 2017, as in engine/ethics.js. */
import { fixed, count } from '../../engine/format.js';

const PRINCIPLE = ['Respect for the person', 'Doing good and avoiding harm', 'Justice'];
const RISK = ['Less than minimal', 'Minimal', 'Minor increase over minimal', 'More than minimal'];
const REVIEW = ['Exemption', 'Expedited review', 'Full review'];
const ASSENT = ['Only a parent or other legal representative', 'A parent, and the child says yes aloud', 'A parent, and the child signs as well'];
const SEVEN = ['Value', 'Scientific validity', 'Fair choice of participants', 'Informed consent'];

export const ETHICS = {
  id: 'ethics', stage: 'prepare', version: 1, title: 'Ethics and Registration',
  lede: 'What a participant has to know, who has to agree, which review a study needs, and when a trial must be registered.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'principle', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'Patients learn only afterwards that they were in a study.', 'People decide for themselves. They can do so only if they know.'],
          [0, 'A mother is told: "Sign here, it is for the file."', 'People decide for themselves. They can do so only if they know.'],
          [1, 'A biopsy is taken from each participant, although a urine sample would answer the question.', 'Harm that is not needed must not be done.'],
          [1, 'A trial goes on, although three serious reactions to the drug have been seen and not reported.', 'Harm has to be looked for, reported and stopped.'],
          [2, 'A vaccine is tried out in poor villages. It will be sold in the cities only.', 'Those who carry the burden should share in the benefit.'],
          [2, 'People who speak only a tribal language are left out, as translation costs money.', 'Nobody should be left out for reasons that have nothing to do with the question.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which principle is hurt most?', options: PRINCIPLE, answer: PRINCIPLE[k], solution: [why] };
      },
    },
    {
      id: 'need-review', depth: 'basic', make: (d) => {
        const w = d.pick(['An anonymous questionnaire on sleep among students', 'A look at old case records, without names', 'A survey of the knowledge of ASHAs']);
        const O = ['Yes: the committee decides, also whether it may be exempted', 'No: nobody can be harmed', 'No: the head of the department can allow it', 'Only if the paper is to be published'];
        return { kind: 'choice', stem: `${w}.`, ask: 'Does this study have to go to the ethics committee?', options: O, answer: O[0], solution: ['Researchers are bad judges in their own case. Many journals ask for the letter of exemption as well.'] };
      },
    },
    {
      id: 'when', depth: 'basic', make: (d) => {
        const n = d.step(30, 120, 10);
        const O = ['None: approval has to come first, and it is not given afterwards', 'They ask for approval with an earlier date', 'They go on, and apply at the end', 'They leave the committee out of the paper'];
        return { kind: 'choice', stem: `A team has interviewed ${n} patients, and then remembers the ethics committee.`, ask: 'Which way out is there for these interviews?', options: O, answer: O[0], solution: ['Tell the committee what has happened, and ask what may be done. The next study begins with the letter in hand.'] };
      },
    },
    {
      id: 'elements', depth: 'basic', make: (d) => {
        const right = ['That it is research', 'What will happen to them', 'Risks and discomfort', 'That they may leave at any time', 'Whom they can call'], wrong = ['The result that is expected', 'The names of the other participants', 'The statistical test'];
        return { kind: 'multi', stem: 'A participant information sheet is being written.', ask: 'What must it tell?', options: [...right, ...d.some(wrong, 2)], answer: right, solution: ['Also the purpose, how long it takes, the benefits, how secrets are kept, what is paid, and who pays if somebody is harmed: ten elements in all (ICMR guidelines, 2017).'] };
      },
    },
    {
      id: 'child', depth: 'basic', make: (d) => {
        const k = d.int(0, 2), age = [d.int(3, 6), d.int(7, 11), d.int(12, 17)][k];
        return { kind: 'choice', keep: true, stem: `A child of ${age} years is to take part in a study.`, ask: 'Who has to agree, by the ICMR guidelines?', options: ASSENT, answer: ASSENT[k], solution: ['Under 7 years a parent or other legal representative alone. From 7 to 11 the child says yes aloud, in their presence. From 12 to 17 it gives its assent in writing.'] };
      },
    },
    {
      id: 'cannot-read', depth: 'basic', make: (d) => {
        const w = d.pick(['farmer', 'grandmother', 'miner']);
        const O = ['Somebody who can read and has nothing to do with the study listens to everything and signs, and the person gives a thumb impression', 'The interviewer signs for the person', 'A thumb impression alone is enough', 'People who cannot read have to be left out'];
        return { kind: 'choice', stem: `A ${w} who cannot read wants to take part.`, ask: 'How is consent given?', options: O, answer: O[0], solution: ['This impartial witness is there from the beginning to the end of the talk. To leave such people out would be unjust, and would spoil the sample.'] };
      },
    },
    {
      id: 'payment', depth: 'basic', make: (d) => {
        const O = ['To pay the fare and the wages that were lost', 'To pay so much that people hide their illness in order to take part', 'To pay only those who stay until the end', 'To pay nothing, and to keep silent about it'];
        return { kind: 'choice', stem: `A visit for a study takes ${d.pick(['half a day', 'a whole day'])}.`, ask: 'What is right?', options: O, answer: O[0], solution: ['Nobody should lose money by helping. But money must not blind people to the risk, or hold them when they want to leave. The committee looks at the sum.'] };
      },
    },
    {
      id: 'ctri', depth: 'basic', make: (d) => {
        const O = [`A trial of ${d.pick(['two dressings', 'a yoga class', 'text messages to patients'])}`, 'A survey of hypertension', 'Interviews with mothers', 'A study of old X-rays'];
        return { kind: 'choice', stem: 'Four studies are about to begin.', ask: 'Which one has to be registered before the first participant is enrolled?', options: O, answer: O[0], solution: ['A study that assigns people to an intervention is a trial, whether or not a drug is given. In India it goes into the Clinical Trials Registry-India (CTRI). Others may be registered too.'] };
      },
    },
    {
      id: 'chatbot', depth: 'basic', make: (d) => {
        const w = d.pick(['discharge summaries', 'interview transcripts with names', 'referral letters']);
        const O = ['No: this hands the data of patients to a company, and nobody has agreed to that', 'Yes: a computer is no person', 'Yes, if the text is short', 'Yes, if the summary is checked afterwards'];
        return { kind: 'choice', stem: `To save time, a student wants to paste ${w} into a public chatbot and have them summarised.`, ask: 'Is that all right?', options: O, answer: O[0], solution: ['Take out everything that identifies anybody, and ask the committee before you use such a tool on data of a study. Say so on the consent form and in the paper.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'risk', depth: 'intermediate', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'A meta-analysis of published trials', 'Nobody is approached at all.'],
          [0, 'An analysis of records without any names or numbers', 'The data cannot be traced to anybody.'],
          [1, 'Interviews with adults about their diet', 'No more than in daily life.'],
          [1, 'Measuring height, weight and blood pressure in adults', 'No more than in a routine examination.'],
          [2, 'A finger-prick for haemoglobin in adults', 'A little pain, and perhaps a bruise.'],
          [2, 'A questionnaire for schoolchildren', 'Routine research on children counts as a little more than minimal.'],
          [3, 'A trial of a new drug for malaria', 'Any study in which a drug or device is given.'],
          [3, 'A lumbar puncture for research only', 'An invasive procedure.'],
        ]);
        return { kind: 'choice', keep: true, stem: `${stem}.`, ask: 'Which category of risk is this, by the ICMR guidelines?', options: RISK, answer: RISK[k], solution: [why, 'The committee has the last word.'] };
      },
    },
    {
      id: 'review', depth: 'intermediate', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'A systematic review of published studies', 'Less than minimal risk, and public data.'],
          [1, 'Old laboratory records without identifiers', 'Records that cannot be traced to anybody go to some members of the committee, and not to a full meeting.'],
          [1, 'Interviews with healthy adults about their way to work', 'No more than minimal risk, and nobody who needs special protection.'],
          [2, 'Interviews with children in a hostel', 'Vulnerable people need a full review, even when the risk is minimal.'],
          [2, 'A study that hides its real purpose from the participants at first', 'Deception always needs a full review.'],
          [2, 'A trial of a new drug', 'More than minimal risk needs a full review.'],
        ]);
        return { kind: 'choice', keep: true, stem: `${stem}.`, ask: 'Which review can be expected?', options: REVIEW, answer: REVIEW[k], solution: [why] };
      },
    },
    {
      id: 'dependent', depth: 'intermediate', make: (d) => {
        const [a, b] = d.pick([['A teacher wants to include the students whom she will examine next month', 'the students'], ['A medical officer asks the ASHAs of his own block to take part', 'the ASHAs'], ['A professor needs blood samples, and thinks of the postgraduates of his department', 'the postgraduates']]);
        const O = [`Let somebody else invite ${b}, who has no power over them, and keep the list of those who refuse to that person`, 'Ask in front of everybody, so that it is fair', 'Give marks or praise for taking part', 'No problem: adults can say no'];
        return { kind: 'choice', stem: `${a}.`, ask: 'What should be done?', options: O, answer: O[0], solution: ['Those who depend on you cannot easily refuse you. They may believe that a "no" will cost them something, even if it will not.'] };
      },
    },
    {
      id: 'leader', depth: 'intermediate', make: (d) => {
        const w = d.pick(['The sarpanch', 'The headman', 'The village council']);
        const O = ['Yes: the leader may open the door, but each person decides alone', 'No: consent has been given for all', 'Only if the leader is absent', 'Only from the men'];
        return { kind: 'choice', stem: `${w} of a tribal village welcomes the study, and says: "You may examine everybody."`, ask: 'Do you still need the consent of each person?', options: O, answer: O[0], solution: ['Ask the community first, and then each one. The first does not replace the second (ICMR guidelines, 2017).'] };
      },
    },
    {
      id: 'misconception', depth: 'intermediate', make: (d) => {
        const O = ['She takes the trial for a treatment that was chosen for her', 'She has read the sheet too carefully', 'She has forgotten the name of the drug', 'She does not want to take part'];
        return { kind: 'choice', stem: `A patient in a trial says: "${d.pick(['The doctor surely gave me what is best for me.', 'I am glad that the computer picked the better drug for me.'])}"`, ask: 'What has she misunderstood?', options: O, answer: O[0], solution: ['This is the therapeutic misconception, described by Appelbaum and colleagues (1987). In a trial chance decides, and nobody knows yet which treatment is better. Ask her to tell you in her own words how the treatment was chosen.'] };
      },
    },
    {
      id: 'understanding', depth: 'intermediate', make: (d) => {
        const O = ['More time to talk, and asking people to explain it in their own words', 'A longer form', 'A film', 'A second signature'];
        return { kind: 'choice', stem: `Many participants cannot say, a day later, ${d.pick(['what the study is about', 'that they may leave at any time'])}.`, ask: 'What has helped most in studies of this problem?', options: O, answer: O[0], solution: ['In a review of 42 trials, a longer talk with a neutral person, and testing what had been understood, did better than films or improved forms (Flory and Emanuel, 2004).'] };
      },
    },
    {
      id: 'equipoise', depth: 'intermediate', make: (d) => {
        const O = ['Yes, if experts as a group are really divided', 'No, as the doctor has an opinion', 'Yes, as chance is always fair', 'Only if the patient has no opinion either'];
        return { kind: 'choice', stem: `A surgeon believes that the ${d.pick(['new', 'old'])} operation is a little better. Others believe the opposite, and there are no good data.`, ask: 'May he let chance decide between the two?', options: O, answer: O[0], solution: ['What counts is uncertainty among experts, and not in one head: clinical equipoise (Freedman, 1987). If it is known that one is better, a trial would be wrong.'] };
      },
    },
    {
      id: 'found-something', depth: 'intermediate', make: (d) => {
        const w = d.pick(['a blood pressure of 212/124 mmHg', 'a haemoglobin of 5.1 g/dL', 'thoughts of ending his life']);
        const O = ['Tell him, and see to it that he gets care, as planned beforehand', 'Write it down and go on: this is research', 'Leave him out of the data', 'Tell the neighbours to look after him'];
        return { kind: 'choice', stem: `During a survey the team finds ${w} in a man who does not know that he is ill.`, ask: 'What has to happen?', options: O, answer: O[0], solution: ['Whoever looks will find. So the protocol needs a limit from which the team acts, and a place to which it refers. Train the interviewers for this.'] };
      },
    },
    {
      id: 'harmed', depth: 'intermediate', make: (d) => {
        const n = d.step(200, 1000, 200), r = d.pick([0.5, 1, 1.5, 2]);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'people', stem: `A procedure used only for the study causes a complication that needs treatment in ${fixed(r, 1)}% of people. ${count(n)} are to take part.`, ask: 'How many people must be expected to be harmed?', answer: (n * r) / 100, given: { n, r },
          slips: [{ value: (n * r) / 1e4, say: 'Per cent means of a hundred.' }],
          solution: [`${count(n)} × ${fixed(r, 1)}% = ${fixed((n * r) / 100, 0)}. This number belongs in the application. Is the question worth it? Who will treat them, and who pays?`],
        };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'seven', depth: 'advanced', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'Everybody signs the form. The question was answered by nine trials ten years ago.', 'Nothing will be learnt. Then even a small risk is too much.'],
          [1, 'Everybody signs the form. With 24 patients the trial cannot find the difference that it is looking for.', 'A study that cannot give an answer uses people for nothing.'],
          [2, 'Everybody signs the form. The participants are taken from a prison, as they are easy to reach.', 'People are chosen for the sake of the question, and not because they are at hand.'],
          [3, 'A good question, a good design, a small risk. The form is in English, and nobody asks whether it was understood.', 'A signature is not yet consent.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which requirement is not met?', options: SEVEN, answer: SEVEN[k], solution: [why, 'Emanuel and colleagues (2000) name seven requirements. Besides these four: a favourable balance of risk and benefit, independent review, and respect for those enrolled. Consent alone does not make a study ethical.'] };
      },
    },
    {
      id: 'placebo', depth: 'advanced', make: (d) => {
        const O = ['In both groups together with the proven treatment', 'Instead of the proven treatment, if the patients agree', 'Instead of it, if the trial is short of money', 'Never'];
        return { kind: 'choice', stem: `For ${d.pick(['severe asthma', 'schizophrenia', 'HIV infection'])} there is a proven treatment. A new drug is to be tested with the help of a placebo.`, ask: 'In which way is this acceptable?', options: O, answer: O[0], solution: ['All get what is known to work, and the new drug or the placebo on top of it. To leave out a proven treatment for a serious disease would do harm, and consent does not change this.'] };
      },
    },
    {
      id: 'cluster-consent', depth: 'advanced', make: (d) => {
        const O = ['Permission of those in charge is not consent. Whoever is treated or asked has to consent, unless a committee waives it', 'The block medical officer consents for everybody', 'No consent is needed in trials of villages', 'Consent of half of the villagers is enough'];
        return { kind: 'choice', stem: `A trial draws lots among ${d.pick([20, 24, 30])} villages for a new programme. The block medical officer agrees.`, ask: 'What follows for the people of the villages?', options: O, answer: O[0], solution: ['The Ottawa Statement (Weijer and colleagues, 2012) asks first: who are the participants of this trial? Those who get the intervention, whose surroundings are changed for the study, or from whom data are taken.'] };
      },
    },
    {
      id: 'several-sites', depth: 'advanced', make: (d) => {
        const O = ['One registered committee, on which the sites agree, reviews for all of them', 'No review is needed, as the protocol is the same everywhere', 'The committee of each site votes, and the majority decides', 'The investigator asks the quickest committee, and does not tell the other sites'];
        return { kind: 'choice', stem: `${d.pick(['A survey of sickle cell disease', 'A study of home-based care of newborns', 'A comparison of two ways to teach the use of inhalers'])} will run at ${d.pick(['three', 'four', 'five'])} medical colleges, with one protocol.`, ask: 'What do the ICMR guidelines of 2026 make possible?', options: O, answer: O[0], solution: ['The committee has to be registered with the Department of Health Research or the CDSCO. It reviews alone, and watches over all sites. A site without a committee can take part as well. Trials under the rules for new drugs are not covered yet.'] };
      },
    },
    {
      id: 'later-use', depth: 'advanced', make: (d) => {
        const y = d.int(3, 8);
        const O = ['What the consent form said, and a new approval by the committee', 'Nothing: the samples belong to the department', 'The signature of the laboratory', 'The price of the new test'];
        return { kind: 'choice', stem: `Blood samples of a study on anaemia are still in the freezer. ${y} years later somebody wants to look for a gene in them.`, ask: 'On what does this depend?', options: O, answer: O[0], solution: ['Ask for later use on the form, with a separate yes or no: for which kind of research, for how long, and whether people want to know the results. It is hard to find them again afterwards.'] };
      },
    },
    {
      id: 'waiver', depth: 'advanced', make: (d) => {
        const O = ['Old records without identifiers, of people who can no longer be reached', 'Interviews with patients who are in a hurry', 'A trial of a drug with few side effects', 'Blood samples from children who do not cry'];
        return { kind: 'choice', stem: 'A committee can waive the consent of participants in some cases.', ask: `In which of these four ${d.pick(['studies', 'plans'])} can this be expected?`, options: O, answer: O[0], solution: ['The risk must be less than minimal, and there must be a reason why people cannot be asked. To save time is not one.'] };
      },
    },
    {
      id: 'after-the-trial', depth: 'advanced', make: (d) => {
        const w = d.pick(['epilepsy', 'hypertension', 'asthma']);
        const O = ['What happens to the patients who did well on the drug when the trial is over', 'Who will be the first author', 'In which journal the paper will appear', 'Whether the placebo looks like the drug'];
        return { kind: 'choice', stem: `For a year patients of a poor district get an expensive drug for ${w} in a trial, free of charge. It helps.`, ask: 'Which question should the protocol have answered?', options: O, answer: O[0], solution: ['Access after the trial, and a share in the benefit for the community, belong in the plan and on the information sheet. And tell people what came out of it.'] };
      },
    },
    {
      id: 'not-finished', depth: 'advanced', make: (d) => {
        const O = ['They took risks and gave time for a question that will not be answered', 'They got no certificate', 'The laboratory has too much work', 'The p-value will be too small'];
        return { kind: 'choice', stem: `A trial stops for lack of patients after ${d.int(35, 60)}% of the planned number.`, ask: 'Why is this an ethical problem, and not only a practical one?', options: O, answer: O[0], solution: ['Of 2,579 trials that were closed in 2011, 19% had stopped for this reason or had enrolled less than 85% of their target. 48,027 patients had taken part in them (Carlisle and colleagues, 2015). A plan that cannot succeed should not be approved.'] };
      },
    },
    {
      id: 'late-registration', depth: 'advanced', make: (d) => {
        const m = d.int(4, 11);
        const O = ['The outcome may have been chosen after a look at the data, and many journals will refuse the paper', 'None: a registry is a mere formality', 'The trial has to be repeated by law', 'The sample size becomes too small'];
        return { kind: 'choice', stem: `A trial was entered in the CTRI ${m} months after the first patient had been enrolled.`, ask: 'What is the consequence?', options: O, answer: O[0], solution: ['The registry is a witness: this was the plan, before anybody knew the result. Journals that follow the ICMJE ask for registration at or before the time of first enrolment.'] };
      },
    },
  ],
};

export default ETHICS;
