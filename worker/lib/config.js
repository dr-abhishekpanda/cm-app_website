/* Settings for the Clinic Assistant. Every value can be changed in wrangler.jsonc ("vars") without
 * touching code; secrets (API keys, codes, tokens) are set in the Cloudflare dashboard, never committed. */

function num(value, fallback) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function flag(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  return !/^(false|0|no|off)$/i.test(String(value));
}

const SERVICE_NAMES = { 'workers-ai': 'workers-ai', workersai: 'workers-ai', cloudflare: 'workers-ai', groq: 'groq', anthropic: 'anthropic', claude: 'anthropic' };

function services(value) {
  const list = String(value || 'workers-ai,groq').split(',')
    .map((s) => SERVICE_NAMES[s.trim().toLowerCase()])
    .filter(Boolean);
  return [...new Set(list)];
}

export function config(env) {
  return {
    // AI services, tried in this order (see worker/lib/ai.js), and the model each one uses.
    aiProviders: services(env.AI_PROVIDERS),
    workersAiModel: env.WORKERS_AI_MODEL || '@cf/google/gemma-4-26b-a4b-it',
    groqModel: env.GROQ_MODEL || 'openai/gpt-oss-120b',
    claudeModel: env.CLAUDE_MODEL || env.MODEL_GENERAL || 'claude-haiku-5-5',
    // Groq's free plan allows 8,000 tokens a minute for gpt-oss-120b; one request must stay under it.
    groqMaxRequestTokens: num(env.GROQ_MAX_REQUEST_TOKENS, 7000),
    // How long to wait for a service's first words before trying the next one, and between pieces after that.
    aiFirstPieceMs: num(env.AI_FIRST_PIECE_MS, 25000),
    aiNextPieceMs: num(env.AI_NEXT_PIECE_MS, 30000),
    maxTokensGeneral: num(env.MAX_TOKENS_GENERAL, 1200),
    maxTokensGrounded: num(env.MAX_TOKENS_GROUNDED, 700),

    // Who may use what. The website chat is open to visitors; the app's AI answers and Telegram need a code.
    websiteOpen: flag(env.WEBSITE_OPEN, true),

    // Daily limits (reset at midnight IST) and a per-minute burst limit.
    openPerDevice: num(env.OPEN_DAILY_PER_DEVICE, 15),
    openPerIp: num(env.OPEN_DAILY_PER_IP, 60),
    openTotal: num(env.OPEN_DAILY_TOTAL, 150),
    memberPerUser: num(env.MEMBER_DAILY_PER_USER, 40),
    memberTotal: num(env.MEMBER_DAILY_TOTAL, 2000),
    burstPerMinute: num(env.BURST_PER_MINUTE, 6),
    codeAttemptsPerDay: num(env.CODE_ATTEMPTS_PER_DAY, 10),
    searchPerMinute: num(env.SEARCH_PER_MINUTE, 30),

    // Records kept for improving the notes (questions the notes could not answer, "Not right" reports).
    logUnanswered: flag(env.LOG_UNANSWERED, true),
    keepDays: num(env.KEEP_DAYS, 60),
    telegramMemoryHours: num(env.TELEGRAM_MEMORY_HOURS, 6),

    contactEmail: env.CONTACT_EMAIL || 'support@dr-abhishekpanda-cm.app',
    contactWhatsApp: env.CONTACT_WHATSAPP || '(+91) 700-890-9595',
    anthropicBase: (env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/+$/, ''),
    groqBase: (env.GROQ_API_BASE || 'https://api.groq.com/openai/v1').replace(/\/+$/, ''),
    telegramBase: (env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, ''),
  };
}
