/* Lesson: ethics and registration, after the ICMR guidelines of 2017 as in engine/ethics.js. */
import { useState } from 'preact/hooks';
import { ESSENTIAL, REVIEWS, RISKS, ethicsReview } from '../../engine/ethics.js';
import { fixed } from '../../engine/format.js';
import { Callout, Seg, Tick } from '../../ui/core.jsx';
import { lessonOf, Explore, LessonTable, Check, ToolLink, LessonLink } from './page.jsx';
import { ETHICS } from '../practice/ethics.js';

const SHEET = {
  written: ['As it was written', 'You will be randomised to one of two arms in a double-blind manner. Venepuncture will be performed at baseline and at 12 weeks for the evaluation of haematological parameters. Participation is voluntary, and discontinuation will not adversely influence your entitlement to therapeutic services.'],
  plain: ['In plain words', 'This is a study. A computer will decide by chance, like tossing a coin, which of two tablets you get. Neither you nor your doctor will know which one. We will take a spoonful of blood from your arm today, and again after three months. We want to see how strong your blood is. You can say no. You can also stop at any time. Your doctor will treat you just as before.'],
};
const wordsOf = (t) => t.match(/[A-Za-z-]+/g) || [], syllables = (w) => Math.max(1, (w.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g) || []).length);
function Plain() {
  const [k, setK] = useState('written');
  const text = SHEET[k][1], ws = wordsOf(text), sentences = text.split('.').filter((x) => x.trim()).length, long = ws.filter((w) => syllables(w) >= 3).length;
  return (
    <Explore title="The Same Sheet, Twice">
      <Seg label="Information for participants" wide value={k} onChange={setK} options={Object.entries(SHEET).map(([value, [label]]) => ({ value, label }))} />
      <p class="asked">{text}</p>
      <p>{fixed(ws.length / sentences, 0)} words in a sentence. {fixed((100 * long) / ws.length, 0)}% of the words have three syllables or more.</p>
      <p class="small">Read it aloud to somebody who is no doctor. Then translate it, and have it translated back.</p>
    </Explore>
  );
}

const DOES = [['talk', 'An interview or a questionnaire'], ['exam', 'Weight, height, blood pressure'], ['blood', 'A small blood sample'], ['drug', 'A drug, vaccine or device']], WHOM = [['children', 'Children'], ['tribal', 'A tribal community'], ['dependent', 'Students or staff of the researchers']];
function WhichReview() {
  const [p, setP] = useState(['talk']);
  const [v, setV] = useState([]);
  const flip = (xs, x, on) => (on ? [...xs, x] : xs.filter((y) => y !== x)), r = ethicsReview({ source: 'new', procedures: p, vulnerable: v });
  return (
    <Explore title="Try Your Own Study">
      <p><strong>What participants go through</strong></p>
      <div class="ticks">{DOES.map(([id, label]) => <Tick label={label} checked={p.includes(id)} onChange={(on) => setP(flip(p, id, on))} />)}</div>
      <p><strong>Who takes part</strong> (besides adults who can decide for themselves)</p>
      <div class="ticks">{WHOM.map(([id, label]) => <Tick label={label} checked={v.includes(id)} onChange={(on) => setV(flip(v, id, on))} />)}</div>
      {r.error ? <p>Tick what participants will go through.</p> : <LessonTable columns={['Expect', 'Here']} rows={[['Risk', RISKS[r.risk].name], ['Review', `${REVIEWS[r.review].name}. ${REVIEWS[r.review].what}`]]} />}
      <p class="small">The committee decides, and not the researcher or this page.</p>
    </Explore>
  );
}

export default lessonOf({
  id: 'ethics', stage: 'prepare', bank: ETHICS, title: 'Ethics and Registration',
  lede: 'People lend you their time, their blood and their secrets. This is about deserving it.',
  refs: ['icmr2017', 'icmrSingle2026', 'wmaHelsinki2025', 'emanuel2000', 'brandt1978', 'gardnerMcClelland2025', 'beecher1966', 'appelbaum1987', 'freedman1987', 'flory2004', 'pandiya2010', 'weijer2012', 'carlisle2015', 'icmjeTrials', 'ctri', 'whoTrds'],
  sections: [
    {
      title: 'Why There Are Rules',
      body: () => (
        <>
          <p>In 1932 doctors of the United States Public Health Service began to watch 399 black men with syphilis in Tuskegee, Alabama. They wanted to see the disease run its course. The men were promised free care. They were not told what they had, and they were not treated, not even when penicillin had become available. The study ended in 1972, after one of its own people had gone to the press (Brandt, 1978; Gardner and McClelland, 2025).</p>
          <p>It was not the only one. Beecher (1966) collected others, from good hospitals and universities. This is why researchers no longer judge their own studies alone. In India the rules are those of the ICMR, of 2017 and with later additions.</p>
        </>
      ),
    },
    {
      title: 'Three Ideas Behind Them',
      body: () => (
        <>
          <LessonTable columns={['Idea', 'It means', 'In practice']} rows={[
            ['Respect', 'People decide for themselves', 'Consent, secrecy, and the right to leave'],
            ['Doing good, avoiding harm', 'The risk must be worth it, and as small as possible', 'A sound design, safety rules, care for those who are harmed'],
            ['Justice', 'Burden and benefit are shared fairly', 'Nobody is chosen because he cannot refuse, or left out because he is inconvenient'],
          ]} />
          <Check id="principle" seed={4} />
        </>
      ),
    },
    { title: 'What People Must Know', body: () => (<><Plain /><p>The guidelines name {ESSENTIAL.length} things that every sheet has to contain. Among them: that it is research, what will happen, how long it takes, risks and benefits, how secrets are kept, what is paid, who pays for treatment if somebody is harmed, that one may leave at any time, and whom to call.</p></>) },
    {
      title: 'Who Has to Agree?',
      body: () => (
        <>
          <LessonTable columns={['Participant', 'Consent']} rows={[
            ['An adult', 'The person, in writing'],
            ['An adult who cannot read', 'A thumb impression. An impartial witness hears the whole talk, and signs'],
            ['Somebody who cannot decide', 'The legal representative, and the person as far as possible'],
            ['A child under 7', 'A parent or other legal representative'],
            ['A child of 7 to 11', 'A parent, and the child says yes aloud'],
            ['A child of 12 to 17', 'A parent, and the child signs as well'],
          ]} />
          <Check id="child" seed={3} />
        </>
      ),
    },
    {
      title: 'Common Mistakes',
      body: () => (
        <ul>
          <li>"It is only a questionnaire, so we need no approval."</li>
          <li>Starting while the application is still being read.</li>
          <li>A form in English for people who speak Sadri.</li>
          <li>The treating doctor asks for the signature, in the middle of a busy clinic.</li>
          <li>Registering the trial when the paper is ready.</li>
        </ul>
      ),
    },
    { title: 'Which Review Will It Need?', depth: 'intermediate', body: () => (<><WhichReview /><Check id="review" seed={2} /><p>Five medical colleges, one protocol? Until lately this meant five committees, and five sets of comments. Since 2026 the sites can agree on <strong>one registered committee</strong>, which reviews for all of them (ICMR, 2026). Trials under the rules for new drugs are not covered yet.</p></>) },
    {
      title: 'Can They Really Say No?', depth: 'intermediate',
      body: () => (
        <>
          <p>A student and her examiner. An ASHA and her medical officer. A patient and the only doctor within 40 km. They can say no, and they will not. So let somebody else ask, and do not learn who refused.</p>
          <p>Money can do the same. Pay for the fare and the lost day. Do not pay so much that somebody hides his illness in order to get in.</p>
          <Check id="dependent" seed={1} />
        </>
      ),
    },
    {
      title: 'Did They Understand?', depth: 'intermediate',
      body: () => (
        <>
          <p>Many participants of trials believe that the treatment was chosen for them. It was chosen by chance. Appelbaum and colleagues (1987) called this the <strong>Therapeutic Misconception</strong>.</p>
          <p>Films and better forms have helped little. What helped most was more time to talk, and asking what had been understood (Flory and Emanuel, 2004). So end with: "Please tell me in your own words what will happen to you."</p>
          <Check id="understanding" seed={1} />
        </>
      ),
    },
    {
      title: 'Put It in the Registry', depth: 'intermediate',
      body: () => (
        <>
          <p>A study that assigns people to an intervention is a trial, also when the intervention is a yoga class. It has to be in the <strong>Clinical Trials Registry-India (CTRI)</strong> before the first participant is enrolled. The entry fixes the question, the primary outcome and the number of people, at a time when nobody knows the result.</p>
          <Check id="ctri" seed={2} />
        </>
      ),
    },
    {
      title: 'Consent Is Not Enough', depth: 'advanced',
      body: () => (
        <>
          <p>Emanuel and colleagues (2000) turned a habit of thought upside down. A signature, they wrote, does not make a study ethical. Seven things do.</p>
          <LessonTable columns={['Requirement', 'Ask']} rows={[
            ['Value', 'Will anybody be better off for the answer?'],
            ['Scientific validity', 'Can this design, with this number of people, give an answer?'],
            ['Fair choice of participants', 'Why these people? Because of the question, or because they are at hand?'],
            ['Risk and benefit', 'Is the risk as small as it can be, and worth it?'],
            ['Independent review', 'Who has looked at it, and had nothing to gain?'],
            ['Informed consent', 'Did they know, understand, and choose?'],
            ['Respect for those enrolled', 'Can they leave? Are they looked after? Will they learn the result?'],
          ]} />
          <p>The second one is often forgotten. Of 2,579 trials that closed in 2011, 19% had stopped for lack of patients, or enrolled less than 85% of the planned number. 48,027 people had taken part in them (Carlisle and colleagues, 2015). How to avoid this is in the lesson on <LessonLink id="grant">time and money</LessonLink>.</p>
          <Check id="seven" seed={3} />
        </>
      ),
    },
    {
      title: 'Whole Villages at Once', depth: 'advanced',
      body: () => (
        <>
          <p>In a cluster trial lots are drawn for villages or wards. The officer or the sarpanch can open the door. This is <strong>permission</strong>, and not consent. Each person who is treated or asked still decides alone, unless the committee waives it for good reasons (Weijer and colleagues, 2012). In tribal communities ask the community first, in its own language and its own way, and then each person.</p>
          <Check id="cluster-consent" seed={1} />
        </>
      ),
    },
    {
      title: 'When the Study Is Over', depth: 'advanced',
      body: () => (
        <>
          <ul>
            <li><strong>Samples and data.</strong> May they be used again, for what, and by whom? Ask on the form, with a separate yes or no.</li>
            <li><strong>The treatment.</strong> What happens to those who did well on it?</li>
            <li><strong>The result.</strong> Go back to the village and tell people, before the journal does.</li>
          </ul>
          <Callout mark="In the tool"><p>The <ToolLink id="ethics">ethics tool</ToolLink> tells which category of review to expect, writes the information sheet, the consent form and the assent forms as a Word file, and prepares the entry for the CTRI.</p></Callout>
        </>
      ),
    },
  ],
});
