/* Practice bank: journals and peer review. The journals are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';
import { PROMOTION } from '../../engine/authors.js';
import { CARE_LIST } from '../../engine/peer.js';

const OPEN = ['Gold open access', 'Green open access', 'Diamond open access', 'Subscription'];

export const PUBLISHING_BANK = {
  id: 'publishing', stage: 'report', version: 1, title: 'Journal and Peer Review',
  lede: 'Choosing a journal, staying away from the bad ones, and answering reviewers so that the paper becomes better.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'first-question', depth: 'basic', make: (d) => {
        const O = ['Who should read this, and what do they read?', 'Which journal has the highest impact factor?', 'Which journal is the cheapest?', 'Which journal promises to be the quickest?'];
        return { kind: 'choice', stem: `You have finished a paper on ${d.pick(['malaria in forest villages', 'a clinic for sickle cell disease', 'the training of health workers'])}.`, ask: 'Which question comes first when you choose a journal?', options: O, answer: O[0], solution: ['Look at the journals that you cite most: your readers sit there. Then compare index, limits, costs and time.'] };
      },
    },
    {
      id: 'warning', depth: 'basic', make: (d) => {
        const bad = d.pick(['"We accept papers within 72 hours after rigorous peer review"', '"Dear eminent researcher, we have read your excellent work, and invite you to submit within five days"', '"Our scope: medicine, engineering, law, poetry and agriculture"', '"Send your paper by email to editor.medjournal@gmail.com"']);
        const good = ['"The first decision takes about eight weeks"', '"Authors keep the copyright of their articles"', '"Corrections and retractions follow the COPE guidelines"', '"All articles are kept in PubMed Central"', '"Charges are shown before you submit"'];
        return { kind: 'choice', stem: 'Four sentences from the websites of four journals.', ask: 'Which one is a warning sign?', options: [bad, ...d.some(good, 3)], answer: bad, solution: ['Haste, flattery, a scope without borders and a free email address are among the signs of a predatory journal (Shamseer and colleagues, 2017). One sign proves nothing. Several together are a good reason to stay away.'] };
      },
    },
    {
      id: 'look-it-up', depth: 'basic', make: (d) => {
        const [x, y] = d.pick([['Scopus', 'In the source list of Scopus'], ['MEDLINE', 'In the NLM Catalog'], ['DOAJ', 'On doaj.org']]);
        const O = [`${y} itself`, 'On the website of the journal', 'In the email of the editor', 'In a list that a friend has sent'];
        return { kind: 'choice', stem: `The website of a journal says: "Indexed in ${x}".`, ask: 'Where do you check this?', options: O, answer: O[0], solution: ['Anybody can put a logo on a website. Look the journal up in the index, compare its ISSN, and go to its site from there.'] };
      },
    },
    {
      id: 'two-at-once', depth: 'basic', make: (d) => {
        const O = ['Ask the editor, and send it elsewhere only after you have withdrawn it in writing', 'Send it to a second journal, and see who is quicker', 'Send it to three more, as most refuse anyway', 'Put another title on it, and send it again'];
        return { kind: 'choice', stem: `Your paper has been with a journal for ${d.pick(['two', 'three', 'four'])} months. Nobody has answered.`, ask: 'What is allowed?', options: O, answer: O[0], solution: ['One paper, one journal at a time. Two groups of reviewers would do the same work, and the paper could appear twice. You have confirmed in your cover letter that it lies nowhere else.'] };
      },
    },
    {
      id: 'after-sending', depth: 'basic', make: (d) => {
        const O = ['The editor looks whether it fits the journal', 'Three reviewers vote on it', 'It is printed', 'The ethics committee reads it'];
        return { kind: 'choice', stem: d.pick(['You have pressed the button "Submit".', 'Your paper has arrived at the journal.']), ask: 'What happens first?', options: O, answer: O[0], solution: ['Many papers go back at this step, unread by any reviewer, often because the subject does not fit. This is quick, and no shame. After this come the reviewers, the decision, and usually a revision.'] };
      },
    },
    {
      id: 'major-revision', depth: 'basic', make: (d) => {
        const n = d.int(14, 32);
        const O = ['They are interested: answer every point', 'They refuse, but politely', 'It is accepted, and needs no change', 'You should send it to another journal at once'];
        return { kind: 'choice', stem: `The letter says "major revision". Two reviewers have made ${n} comments.`, ask: 'What does it mean?', options: O, answer: O[0], solution: ['An editor who does not want a paper says so. Read the letter, sleep over it, and make a list of all points. Most papers become better in this way.'] };
      },
    },
    {
      id: 'reply-parts', depth: 'basic', make: (d) => {
        const O = ['The comment, your answer, and the new words with their page', 'Only the new version of the paper', 'One letter of thanks for all comments', 'The name of the reviewer, if you can guess it'];
        return { kind: 'choice', stem: d.pick(['You answer 18 comments of two reviewers.', 'The editor asks for a "point-by-point response".']), ask: 'What belongs in the answer to each comment?', options: O, answer: O[0], solution: ['The reviewer should see at once what you did, without searching in the paper (Noble, 2017). Number the comments, and leave none out, not even the small ones.'] };
      },
    },
    {
      id: 'tone', depth: 'basic', make: (d) => {
        const r = d.int(71, 89), p = d.int(4, 9);
        const O = [`Thank you. We now give the response rate: "Of 480 households ${r}% took part" (page ${p})`, 'The reviewer has obviously not read our paper', 'Done', 'This is not usual in our field'];
        return { kind: 'choice', stem: 'A reviewer writes: "The authors do not say how many refused."', ask: 'Which reply is best?', options: O, answer: O[0], solution: ['It thanks, it says what was done, and it quotes the change. If a reviewer has overlooked something, others will overlook it as well: make it easier to find.'] };
      },
    },
    {
      id: 'charge', depth: 'basic', make: (d) => {
        const usd = d.pick([500, 800, 1200, 1500, 2000]), rate = d.pick([84, 85, 86, 88]), v = usd * rate * 1.18;
        return {
          kind: 'number', dp: 0, unit: '₹', tol: 1, stem: `An open access journal charges ${count(usd)} US dollars. One dollar costs ₹ ${rate}, and 18% tax is added.`, ask: 'What does the paper cost in rupees?', answer: v, given: { usd, rate },
          slips: [{ value: usd * rate, say: 'The tax is missing.' }, { value: usd * rate * 0.18, say: 'That is the tax alone.' }], solution: [`${count(usd)} × ${rate} = ${count(usd * rate)}, and × 1.18 = ${count(Math.round(v))}. Ask before you submit: for a reduction, for the fund of your institute, or for a journal without charges.`],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'above-the-mean', depth: 'intermediate', make: (d) => {
        const low = Array.from({ length: 8 }, () => d.int(0, 5)), xs = [...low, d.int(8, 14), d.int(40, 90)].sort((a, b) => a - b), m = xs.reduce((a, b) => a + b, 0) / 10, v = xs.filter((x) => x >= m).length;
        return {
          kind: 'number', exact: true, dp: 0, unit: 'papers', stem: `The ten papers of a small journal were cited ${xs.slice(0, 9).join(', ')} and ${xs[9]} times.`, ask: 'How many of them reach the mean of the journal?', answer: v, given: { xs },
          solution: [`The mean is ${xs.reduce((a, b) => a + b, 0)} ÷ 10 = ${fixed(m, 1)}, and ${v === 1 ? 'one paper reaches' : `${v} papers reach`} it. An impact factor is such a mean: it is made by a few papers, and says little about the others (Seglen, 1997).`],
        };
      },
    },
    {
      id: 'impact-factor', depth: 'intermediate', make: (d) => {
        const y = d.pick([2024, 2025]), n1 = d.int(80, 160), n2 = d.int(80, 160), c = Math.round((n1 + n2) * d.int(8, 46) / 10), v = c / (n1 + n2);
        return {
          kind: 'number', dp: 1, tol: 0.06, stem: `A journal published ${n1} articles in ${y - 2} and ${n2} in ${y - 1}. In ${y} these were cited ${count(c)} times.`, ask: `What is its impact factor for ${y}?`, answer: v, given: { n1, n2, c },
          slips: [{ value: c / n2, say: 'The articles of both years belong in the denominator.' }], solution: [`${count(c)} ÷ (${n1} + ${n2}) = ${fixed(v, 1)}. It counts two years only. In fields where people cite slowly, good journals have a small one. Compare only within a field.`],
        };
      },
    },
    {
      id: 'promotion', depth: 'intermediate', make: (d) => {
        const good = d.pick(['A case series in a journal of DOAJ, with you as the third author', 'A systematic review in a journal of Scopus, with you as the second author', 'An original paper in a journal of MEDLINE, with you as the first author']);
        const O = [good, 'A letter to the editor in a journal of MEDLINE, with you as the first author', 'An original paper in a journal of Scopus, with you as the sixth author', 'An original paper in a journal that no index knows, with you as the first author'];
        return { kind: 'choice', stem: 'A teacher in a medical college needs papers for a promotion, under the regulations of the NMC of 2025.', ask: 'Which one counts?', options: O, answer: good, solution: [PROMOTION, 'Rules change: look them up before you plan.'] };
      },
    },
    {
      id: 'colours', depth: 'intermediate', make: (d) => {
        const [k, s, why] = d.pick([
          [0, 'You pay a charge, and everybody can read the article on the website of the journal from the first day.', 'Gold: free for the reader, and the author or the institute pays.'], [1, 'The journal is for subscribers. You put your accepted manuscript into the archive of your university.', 'Green: the archive makes it free. Look up what your journal allows, and when.'],
          [2, 'Nobody pays, neither the reader nor the author. A university carries the costs.', 'Diamond: free for both sides.'], [3, 'You pay nothing. Only libraries that have bought the journal can read it.', 'This is the old way. An archive can make the article free as well.'],
        ]);
        return { kind: 'choice', keep: true, stem: s, ask: 'What is this called?', options: OPEN, answer: OPEN[k], solution: [why] };
      },
    },
    {
      id: 'rejected', depth: 'intermediate', make: (d) => {
        const O = ['Use the comments, adapt the paper to the next journal on your list, and send it within two weeks', 'Send it unchanged to the next journal on the same evening', 'Write to the editor that the decision is wrong', 'Put it away for good'];
        return { kind: 'choice', stem: `The ${d.pick(['first', 'second'])} journal has refused your paper, with two reports.`, ask: 'What is the best next step?', options: O, answer: O[0], solution: ['Of 350 papers that a leading journal had refused 69% were published elsewhere, on average after a year and a half (Ray and colleagues, 2000). The next reviewer may be the same person, and will see whether you have read the comments.'] };
      },
    },
    {
      id: 'one-of-three', depth: 'intermediate', make: (d) => {
        const p = d.pick([20, 25, 30, 35, 40]), k = d.pick([2, 3, 4]), v = 1 - (1 - p / 100) ** k;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `Suppose that each journal on your list takes ${p}% of papers like yours, and that you try ${k} of them, one after the other.`, ask: 'What is the chance that one of them takes it?', answer: 100 * v, given: { p, k },
          slips: [{ value: p * k, say: 'Chances cannot be added in this way. Start with the chance that all refuse.' }, { value: 100 * (1 - v), say: 'That is the chance that all of them refuse.' }], solution: [`All refuse with ${Array.from({ length: k }, () => fixed(1 - p / 100, 2)).join(' × ')} = ${fixed(1 - v, 2)}, so one takes it with ${fixed(v, 2)}, or ${fixed(100 * v, 0)}%. A refusal is the usual case, and no verdict on you.`],
        };
      },
    },
    {
      id: 'disagree', depth: 'intermediate', make: (d) => {
        const O = ['Say politely why it was not planned, and mark it as exploratory if you add it', 'Do it, and write as if it had been planned', 'Ignore the comment', 'Withdraw the paper'];
        return { kind: 'choice', stem: `A reviewer asks for an analysis by ${d.pick(['blood group', 'season', 'age under and over 43'])}. It was not in your plan, and makes no sense to you.`, ask: 'What do you do?', options: O, answer: O[0], solution: ['Reviewers can be wrong, and the editor decides. In a study of 93 trials reviewers asked 15 times for analyses that nobody had planned (Hopewell and colleagues, 2014). Give a reason, and never a feeling.'] };
      },
    },
    {
      id: 'cover-letter', depth: 'intermediate', make: (d) => {
        const O = ['What you found, why its readers should care, and that the paper lies nowhere else', 'The whole abstract, and your curriculum vitae', 'How much you admire the journal', 'The names of famous people who like the paper'];
        return { kind: 'choice', stem: `The editor of ${d.pick(['a journal of public health', 'a general medical journal'])} has five minutes for your letter.`, ask: 'What should be in it?', options: O, answer: O[0], solution: ['Half a page is enough. Add what the journal asks for: that all authors agree, conflicts of interest, and the use of AI.'] };
      },
    },
    {
      id: 'care-list', depth: 'intermediate', make: (d) => {
        const O = ['That the list ended in February 2025, and that institutions now judge journals by criteria', 'That the list has been moved to Scopus', 'That every journal is in the list', 'That only foreign journals count'];
        return { kind: 'choice', stem: d.pick(['A form from 2023 asks whether your journal is "in the UGC-CARE list".', 'A journal advertises: "UGC-CARE listed!"']), ask: 'What do you have to know?', options: O, answer: O[0], solution: [CARE_LIST, 'Ask your university what it uses now.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'found-by-one', depth: 'advanced', make: (d) => {
        const p = d.pick([0.25, 0.3, 0.35]), k = d.pick([2, 3, 4]), v = 1 - (1 - p) ** k;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `Each reviewer finds a given major error with a chance of ${fixed(100 * p, 0)}%, independently of the others. A paper goes to ${k} reviewers.`, ask: 'With which chance does nobody find it?', answer: 100 * (1 - v), given: { p, k },
          slips: [{ value: 100 * v, say: 'That is the chance that somebody finds it.' }], solution: [`${Array.from({ length: k }, () => fixed(1 - p, 2)).join(' × ')} = ${fixed(1 - v, 2)}, or ${fixed(100 * (1 - v), 0)}%. In a trial of the BMJ with errors put in on purpose, a reviewer found on average 2.6 of 9 (Schroter and colleagues, 2008).`],
        };
      },
    },
    {
      id: 'preprint', depth: 'advanced', make: (d) => {
        const O = ['Yes, with most medical journals, if you tell them', 'No, it has been published already', 'Yes, but the preprint must be kept secret', 'Only after five years'];
        return { kind: 'choice', stem: `You have put your paper on ${d.pick(['medRxiv', 'a preprint server'])}.`, ask: 'May you still send it to a journal?', options: O, answer: O[0], solution: ['Read the rules of the journal first. Add a link from the preprint to the article later. Of 1,399 clinical preprints of one month 77% had been published in a journal two years later, and 96% of those compared came to the same conclusion (Janda and colleagues, 2022).'] };
      },
    },
    {
      id: 'own-error', depth: 'advanced', make: (d) => {
        const O = ['Write to the editor at once, with the right numbers', 'Wait whether somebody notices', 'Correct it silently in the next paper', 'Ask the publisher to delete the article'];
        return { kind: 'choice', stem: d.pick(['A year after publication you find that two groups were exchanged in your data.', 'After publication a student repeats your analysis, and gets another result. She is right.']), ask: 'What do you do?', options: O, answer: O[0], solution: ['A small error is corrected by a notice, one that overturns the result by a retraction, often with a new version. Honest corrections are respected. Of 2,047 retractions only 21% were due to error, and 67% to misconduct (Fang and colleagues, 2012).'] };
      },
    },
    {
      id: 'cites-retracted', depth: 'advanced', make: (d) => {
        const O = ['Take it out, and see whether your argument still stands', 'Leave it: it was peer-reviewed', 'Cite it without its year', 'Cite the retraction as further support'];
        return { kind: 'choice', stem: `PubMed shows "Retracted" above a paper that ${d.pick(['carries your introduction', 'is in your meta-analysis'])}.`, ask: 'What do you do with it?', options: O, answer: O[0], solution: ['Search for retractions on the day before you submit. If you must mention the paper, say in the sentence that it was retracted.'] };
      },
    },
    {
      id: 'hijacked', depth: 'advanced', make: (d) => {
        const O = ['That the site has stolen the name of a real journal', 'That the journal has moved', 'That the index is out of date', 'Nothing: journals have several sites'];
        return { kind: 'choice', stem: `A site has the name and the ISSN of a known journal, takes papers by email, and asks for ${d.pick(['₹ 8,000', '₹ 12,000'])}. The index leads to another address.`, ask: 'What is the likely explanation?', options: O, answer: O[0], solution: ['This is a hijacked journal. The ISSN is right, as it was copied. Go to a journal only from the index, or from the ISSN Portal.'] };
      },
    },
    {
      id: 'hide-names', depth: 'advanced', make: (d) => {
        const O = ['"In our earlier study in Sundaragada (Das, 2024) we found"', '"Blood pressure was measured twice"', '"Patients gave written consent"', '"An earlier study found 42%"'];
        return { kind: 'choice', stem: `A journal hides the names of the authors from its reviewers. You go through your ${d.pick(['methods', 'manuscript'])} once more.`, ask: 'Which words must be changed?', options: O, answer: O[0], solution: ['Write "an earlier study in the same district", and restore the words after acceptance. Look as well at the names of files, at the thanks, and at the number of the ethics committee.'] };
      },
    },
    {
      id: 'asked-to-review', depth: 'advanced', make: (d) => {
        const O = ['Tell the editor, who then decides', 'Accept, as you know the subject best', 'Accept, and be especially strict', 'Ask the authors what they would like to read'];
        return { kind: 'choice', stem: `A journal asks you to review a paper. ${d.pick(['You recognise the work of a friend.', 'The authors are your rivals for the same grant.'])}`, ask: 'What do you do first?', options: O, answer: O[0], solution: ['A conflict is no crime. Hiding it is one. And a manuscript is confidential: do not show it to others, and do not paste it into a chatbot.'] };
      },
    },
    {
      id: 'one-paper', depth: 'advanced', make: (d) => {
        const O = ['How often this paper was cited, by whom, and above all what it says', 'The impact factor of its journal', 'The number of its authors', 'The price of its publication'];
        return { kind: 'choice', stem: `A committee compares two candidates. One has a paper in a journal with an impact factor of ${d.int(18, 40)}, the other in one with ${d.int(2, 4)}.`, ask: 'What tells most about the two papers?', options: O, answer: O[0], solution: ['The more cited half of a journal\'s papers is cited ten times as often as the other half (Seglen, 1997). The mean of a journal belongs to the journal. Read the papers.'] };
      },
    },
  ],
};

export default PUBLISHING_BANK;
