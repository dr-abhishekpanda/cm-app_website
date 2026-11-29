/* dr-abhishekpanda-cm.app Worker.
 * The site itself is static files (served straight from the repository by Workers Static Assets).
 * This script only handles the Clinic Assistant's server routes and its old address (/assistant/), plus
 * one redirect for the AMR Tools Compendium's address; every other request goes to the static files
 * exactly as before. */
import { AssistantStore } from './store.js';
import { json, adminAllowed } from './lib/util.js';
import { handleChat, handleVerify, handleStatus, handleSearch, handleFeedback } from './lib/chat.js';
import { handleTelegram, telegramSetup } from './lib/telegram.js';
import { notesPage, kbPlainText, adminStats, adminRecords } from './lib/pages.js';

export { AssistantStore };

const API = '/api/assistant/';

const ROUTES = {
  'POST chat': handleChat,
  'POST verify': handleVerify,
  'GET status': handleStatus,
  'GET search': handleSearch,
  'POST feedback': handleFeedback,
  'POST telegram': handleTelegram,
  'GET kb.txt': kbPlainText,
};

const ADMIN = {
  'GET admin/telegram-setup': telegramSetup,
  'GET admin/stats': adminStats,
  'GET admin/records': adminRecords,
};

/* A phone that installed the app at /assistant/ keeps a service worker there. Browsers never follow a
 * redirect when they check a service worker for updates, so /assistant/sw.js answers with this small
 * replacement instead: it deletes that phone's old offline copy (cache clinic-assistant-1.0.0 only;
 * the new app's copy is left alone), sends any open page to the new address and removes itself. */
const RETIRED_SW = `/* The Clinic Assistant moved to /clinic-assistant/. This replaces the old app's service worker. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try { await caches.delete('clinic-assistant-1.0.0'); } catch (e) { /* nothing to delete */ }
    try {
      const pages = await self.clients.matchAll({ type: 'window' });
      await Promise.all(pages.map((page) => {
        const u = new URL(page.url);
        if (u.pathname !== '/assistant' && u.pathname.indexOf('/assistant/') !== 0) return null;
        return page.navigate('/clinic-assistant' + (u.pathname.slice(10) || '/') + u.search + u.hash).catch(() => null);
      }));
    } catch (e) { /* no open pages */ }
    await self.registration.unregister();
  })());
});
`;

function oldAssistantAddress(url) {
  if (url.pathname === '/assistant/sw.js') {
    return new Response(RETIRED_SW, {
      headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' },
    });
  }
  let rest = url.pathname.slice('/assistant'.length) || '/';
  if (rest === '/notes') rest = '/notes/';
  return Response.redirect(`${url.origin}/clinic-assistant${rest}${url.search}`, 301);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (path === '/clinic-assistant/notes' || path === '/clinic-assistant/notes/') {
        if (path === '/clinic-assistant/notes') return Response.redirect(`${url.origin}/clinic-assistant/notes/${url.search}`, 301);
        return notesPage(request, env);
      }
      if (path.startsWith(API)) {
        const route = `${request.method} ${path.slice(API.length).replace(/\/+$/, '')}`;
        if (ROUTES[route]) return await ROUTES[route](request, env, ctx);
        if (ADMIN[route]) {
          if (!adminAllowed(request, env)) return json({ error: 'not_found' }, 404);
          return await ADMIN[route](request, env, ctx);
        }
        return json({ error: 'not_found' }, 404);
      }
      // The Clinic Assistant's first address, /assistant/ (29-30 Nov 2026). No file is left there, so these
      // requests reach this point: links go to the same page under /clinic-assistant/.
      if (path === '/assistant' || path.startsWith('/assistant/')) return oldAssistantAddress(url);
      // AMR Tools Compendium: only requests that matched no file reach this point, so any other
      // capitalisation of its address (it was first given as /AMR-Tools-Compendium) goes to the folder.
      const lower = path.toLowerCase();
      if (lower !== path && /^\/amr-tools-compendium(\/|$)/.test(lower)) {
        return Response.redirect(`${url.origin}/amr-tools-compendium/${url.search}`, 301);
      }
      return env.ASSETS.fetch(request);
    } catch (err) {
      console.error('worker error', err && (err.stack || err.message));
      return json({ error: 'server_error', message: 'Something went wrong. Please try again.' }, 500);
    }
  },
};
