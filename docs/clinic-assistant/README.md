# Clinic Assistant: Set-Up and Running Guide

The Clinic Assistant serves members of the Digital & AI Fluency Clinic for Healthcare Professionals in four places, all fed by one set of checked notes (`clinic-assistant/kb/clinic-kb.md`).

| Channel | Who can use it | What it does | Where it lives |
|---|---|---|---|
| **App** (installable, works offline) | Notes: everyone. AI answers: members with a code | Searches the notes on the phone, even offline; members also get AI answers written only from the notes. Questions asked offline wait and are answered when the phone is back online. | `/clinic-assistant/` |
| **Website chat** | Every visitor (small daily limit); members get more with their code | A general-purpose assistant with detailed custom instructions, using the notes when a question is about the Clinic | Button on the home page (`clinic-assistant/widget.js`) |
| **Telegram bot** | Members, after sending their code once | The website chat's assistant, in Telegram, with short-term memory; works in groups with `/ask` | `/api/assistant/telegram` |
| **WhatsApp** | Anyone who messages the number | AiSensy's AI agent answering Clinic topics from the same notes | AiSensy; see [whatsapp-aisensy.md](whatsapp-aisensy.md) |

```mermaid
flowchart LR
  KB["clinic-assistant/kb/clinic-kb.md<br/>checked notes"] --> APP["App /clinic-assistant/<br/>offline search on the phone"]
  KB --> W["Worker (worker/index.js)<br/>notes bundled at deploy"]
  KB --> NP["/clinic-assistant/notes/<br/>notes page"]
  APP -->|members, online| W
  SITE["Website chat button"] --> W
  TG["Telegram"] --> W
  W --> WAI["Cloudflare Workers AI<br/>Gemma 4, free daily Neurons"]
  W -.->|"when the day's Neurons run out"| GQ["Groq<br/>gpt-oss-120b, free plan"]
  W --> DO["AssistantStore<br/>(limits, Telegram sign-ins, feedback)"]
  NP --> AIS["AiSensy AI agent"] --> WA["WhatsApp"]
```

## What Is Where

| Path | Holds |
|---|---|
| `clinic-assistant/kb/clinic-kb.md` | **The notes.** Edit this to change what every channel knows. |
| `worker/prompts/general.md` | Custom instructions for the website chat and Telegram |
| `worker/prompts/grounded.md` | Instructions for notes-only answers in the app |
| `clinic-assistant/index.html`, `clinic-assistant/sw.js`, `clinic-assistant/manifest.webmanifest` | The installable app and its offline copy |
| `clinic-assistant/widget.js` | The website chat (one `<script>` line on any page) |
| `clinic-assistant/lib/` | Shared code for the browser and the Worker: note search, safe Markdown, identifier check |
| `clinic-assistant/privacy/` | Privacy notice (also needed for WhatsApp) |
| `worker/` | Server routes (not served as files) |
| `wrangler.jsonc` | Adds the Worker, its storage and the settings you may tune |

The app's address is **https://dr-abhishekpanda-cm.app/clinic-assistant/**. For its first day it was `/assistant/`; the Worker sends every old `/assistant/...` link to the same page under `/clinic-assistant/`, and a phone that installed the old address loses its old offline copy the next time it opens it online (it then needs **Add to Home screen** once more from the new address). The server address `/api/assistant/` did not change.

## One-Time Set-Up

### 1. Merge and Let It Deploy

Merging the pull request deploys as usual through Workers Builds. The first deploy also creates the Clinic Assistant's storage (a Durable Object) from the `migrations` entry in `wrangler.jsonc`; there is nothing to create by hand. The rest of the site keeps working as before: static files are still served directly.

### 2. Add the Secrets

The AI needs no key: Cloudflare Workers AI is part of the Cloudflare account (the `ai` binding in `wrangler.jsonc`), so the website chat starts answering as soon as this is deployed.

Cloudflare dashboard > **Workers & Pages** > **cm-app-website** > **Settings** > **Variables and Secrets** > **Add**, type **Secret**:

| Name | Value |
|---|---|
| `GROQ_API_KEY` | Optional, and can wait: the back-up AI for when Workers AI has used up the day's free Neurons. Sign in at https://console.groq.com (free plan, no card), open **API Keys** > **Create API Key**, and paste the key here. Until it is added, Groq is simply skipped. |
| `ASSISTANT_CODES` | Member codes, separated by commas: `CLINIC-2026` for one shared code, or labelled codes such as `batch1=AB12-CD34, faculty=EF56-GH78` |
| `ADMIN_KEY` | A long random string (for example 32 letters and digits). It opens the admin pages and also salts the stored hashes, so changing it later signs Telegram members out (they send their code again). Add it straight away: until it is set, the hashes use a built-in salt that anyone can read in this repository. |
| `TELEGRAM_BOT_TOKEN` | Added in step 4 |

Secrets survive every deploy. Do not put them in `wrangler.jsonc` or any file. From a terminal, `npx wrangler secret put GROQ_API_KEY` does the same.

Check: open https://dr-abhishekpanda-cm.app/api/assistant/status. It should show `"ai": true`, `"aiServices": ["workers-ai", "groq"]` once the Groq key is in (only `"workers-ai"` before that) and `"membersEnabled": true`.

### 3. Fill the Placeholders in the Notes

Open `clinic-assistant/kb/clinic-kb.md` on GitHub (the pencil icon works on a phone). Lines containing `[INSERT: ...]` stay hidden from users and from the AI until you replace them: the group and channel links, how members get a code, the Telegram and WhatsApp links, the ready-reckoner and session links.

### 4. Telegram

1. In Telegram, open **@BotFather**, send `/newbot`, give the name `Clinic Assistant` and a username ending in `bot`.
2. Copy the token BotFather sends and add it as the secret `TELEGRAM_BOT_TOKEN`.
3. Open `https://dr-abhishekpanda-cm.app/api/assistant/admin/telegram-setup?key=YOUR_ADMIN_KEY` once. It connects the bot to the site (with a secret header so only Telegram can call it), and sets the bot's commands and description. The reply shows the bot's link.
4. Share the link with members. A start link that carries the code saves them a step: `https://t.me/YourBot?start=CLINIC-2026`.
5. Optional, in BotFather: `/setuserpic` for the icon (`clinic-assistant/icon-512.png`).

Members send `/code THEIR-CODE` once; after that every message in a private chat is a question. In a group, the bot answers `/ask question` and replies to its own messages, and ignores everything else.

### 5. WhatsApp (AiSensy)

Follow [whatsapp-aisensy.md](whatsapp-aisensy.md). It needs no code: AiSensy's agent reads the notes page.

## Everyday Running

### Editing Notes and Instructions

- **Notes:** edit `clinic-assistant/kb/clinic-kb.md`. One `## Title` per note, optional `tags:` with words people may type, `status: draft` to hide a note. After the next deployment (a few minutes) the website chat and Telegram use the new notes, and the app downloads them the next time it opens online. Re-sync the notes page in AiSensy after big changes.
- **Custom instructions:** edit `worker/prompts/general.md` (website and Telegram) or `worker/prompts/grounded.md` (app).
- **App code:** if you change `clinic-assistant/index.html` or the files in `clinic-assistant/lib/`, change `VERSION` in `clinic-assistant/sw.js` so installed apps pick up the new code. Notes do not need this.

### Limits and Models

Change these in `wrangler.jsonc` under `"vars"`:

| Setting | Default | Meaning |
|---|---|---|
| `AI_PROVIDERS` | `workers-ai,groq` | The AI services, tried in this order. The next one takes over when one has used up its free daily allowance, is busy or fails, before any text reaches the user. `anthropic` adds Claude (needs the `ANTHROPIC_API_KEY` secret, paid by tokens). |
| `WORKERS_AI_MODEL` | `@cf/google/gemma-4-26b-a4b-it` | The Workers AI model (it must be one the Workers Free plan allows) |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | The Groq model |
| `CLAUDE_MODEL` | `claude-haiku-5-5` | The Claude model, if `anthropic` is listed |
| `WEBSITE_OPEN` | `true` | `false` makes the website chat members-only |
| `OPEN_DAILY_PER_DEVICE` | 15 | Free messages a visitor's device gets each day |
| `OPEN_DAILY_PER_IP` | 60 | Free messages one network (for example a college Wi-Fi) gets each day |
| `OPEN_DAILY_TOTAL` | 150 | Messages all visitors together get each day, so that visitors cannot use up the whole free AI allowance before members ask |
| `MEMBER_DAILY_PER_USER` | 40 | AI messages a member gets each day (per device, or per Telegram account) |
| `MEMBER_DAILY_TOTAL` | 2000 | AI messages all members together get each day |
| `KEEP_DAYS` | 60 | Days to keep unanswered questions and feedback |

Days run on Indian Standard Time; limits reset at midnight.

### Cost

Nothing, with the defaults. Cloudflare's free plan covers the Worker, its storage and Workers AI; Groq's free plan covers the back-up.

- **Workers AI:** 10,000 free Neurons a day for the whole Cloudflare account, reset at 00:00 UTC (5:30 am IST). A typical answer uses about 2,000 to 3,500 input tokens (instructions, matching notes and the question) and 200 to 600 output tokens. At Gemma 4 26B's rate ($0.10 per million input tokens and $0.30 per million output tokens; 1,000 Neurons cost $0.011), that is roughly 230 to 275 answers a day; long conversations use more. On the Workers Free plan, Workers AI then stops until the reset, and Groq answers.
- **Groq:** the free plan gives gpt-oss-120b 1,000 requests and 200,000 tokens a day, at most 8,000 tokens a minute: roughly 55 to 60 more answers. Requests are shortened to fit the per-minute limit (`GROQ_MAX_REQUEST_TOKENS`).
- When both are used up, people see "Today's free AI answers have run out. Please try again after 5:30 am (India time)." The checked notes in the app keep working.
- **To get more:** the Workers Paid plan ($5 a month) keeps the 10,000 free Neurons and charges $0.011 per 1,000 Neurons beyond them; or add `anthropic` to `AI_PROVIDERS` with a Claude key.
- The admin usage page (below) shows which service answered each day. Workers AI's own Neuron count is in the Cloudflare dashboard under **AI** > **Workers AI**.

### Admin Pages

Bookmark these on your phone (replace `KEY` with your `ADMIN_KEY`):

| Page | Shows |
|---|---|
| `/api/assistant/admin/stats?key=KEY` | Answers per day by channel and by AI service (with how often a service failed and the next took over), and tokens used |
| `/api/assistant/admin/records?kind=unanswered&key=KEY` | Questions in the app that no note could answer: your list of notes to write |
| `/api/assistant/admin/records?kind=feedback&key=KEY` | Answers marked "Not right", and Telegram `/feedback` |

Without the right key these pages answer "not found".

### Codes

Change `ASSISTANT_CODES` to add or withdraw codes; it takes effect at once. Telegram members whose code is withdrawn must enter a valid code again. A code is case-insensitive and needs at least 4 characters.

## Privacy and Safety, in Short

- No patient-identifiable numbers reach the AI: the app, the website chat, the Worker and the Telegram bot all refuse messages that look like mobile, Aadhaar, ABHA or hospital record numbers. Names cannot be detected, so every channel also tells people not to share them.
- The Worker keeps no message text except questions the notes could not answer (app) and "Not right" reports, both deleted after 60 days. Devices, networks and Telegram accounts are stored only as salted one-way hashes. Telegram conversation context is kept for 6 hours.
- The app keeps the user's questions on their own phone only.
- The AI services keep no copy for training: Cloudflare keeps Workers AI prompts only while it answers and does not train on them; Groq's terms do not allow it to train on what it is sent. The privacy notice names both. If you change `AI_PROVIDERS`, update the notice too.
- The WhatsApp agent is limited to Clinic topics, as Meta's terms require.
- `clinic-assistant/privacy/` explains all of this to users. Update it if you change what is kept.
- The pull request also stops `.git`, `wrangler.jsonc` and other repository files from being uploaded as public website files.

## Testing

From the repository root (Node 22; no packages to install in the repository):

| Test | Command |
|---|---|
| Notes, search, Markdown and identifier check | `node --test worker/test/core.test.mjs` |
| The AI services and their order: Workers AI, Groq, Claude, used-up allowances, time-outs | `node --test worker/test/ai.test.mjs` |
| Every server route, with stand-in Workers AI, Groq and Telegram | `node --test worker/test/integration.test.mjs` |
| Used-up allowances end to end | `node --test worker/test/fallback.test.mjs` |
| The app and the website chat in a real browser, including offline | `node worker/test/e2e.mjs --shots /tmp/shots` |

The last three start `wrangler dev` (through `npx wrangler`, or set `WRANGLER` to a wrangler binary) and need no keys. `wrangler dev` cannot run Workers AI without a Cloudflare login, so these tests use a copy of `wrangler.jsonc` without the `ai` binding and a stand-in reached through `WORKERS_AI_TEST_URL`. The browser test uses the Playwright installed on the machine (set `PLAYWRIGHT` and `CHROME` if needed), as the apps-src tests do.

## If Something Goes Wrong

| Symptom | Check |
|---|---|
| "AI answers are not switched on yet" | `/api/assistant/status` shows `"ai": false`: the `ai` binding is missing from `wrangler.jsonc`, or `AI_PROVIDERS` names no service that is set up |
| "Today's free AI answers have run out" | Workers AI's 10,000 Neurons and Groq's daily tokens are both used up. They come back by themselves (Workers AI at 5:30 am IST); add `GROQ_API_KEY` if it is missing, or see "To get more" above |
| Most answers come from Groq | The usage page shows Workers AI "failed" often. Open the Worker's **Logs** in the Cloudflare dashboard and look for "AI service workers-ai failed"; a wrong `WORKERS_AI_MODEL` or a model the Free plan does not allow shows there |
| "The assistant is not set up correctly yet" | A key is wrong (Groq or Claude), or the model named in `WORKERS_AI_MODEL`, `GROQ_MODEL` or `CLAUDE_MODEL` does not exist |
| "The AI service could not process this message" | A service refused the request; the Worker's logs say why |
| Telegram bot silent | Run the telegram-setup page again; it re-registers the webhook |
| Old app screens after an update | Change `VERSION` in `clinic-assistant/sw.js` |
| Deploy fails mentioning Durable Objects | Workers Free supports SQLite-backed Durable Objects; check the account's Workers plan and the `migrations` block |
