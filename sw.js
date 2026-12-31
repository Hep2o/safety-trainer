/* Offline cache for Safety Engineering Trainer. Bump VERSION when content changes. */
const VERSION = "st-f1dbf1954b";
const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/base.css",
  "css/components.css",
  "css/skin.css",
  "js/app.js",
  "js/calc.js",
  "js/case.js",
  "js/core.js",
  "js/cpd.js",
  "js/diagrams.js",
  "js/exam.js",
  "js/lab.js",
  "js/nav.js",
  "js/reading.js",
  "js/search.js",
  "js/ui.js",
  "js/views/cases.js",
  "js/views/drill.js",
  "js/views/glossary.js",
  "js/views/home.js",
  "js/views/incose.js",
  "js/views/progress.js",
  "js/views/regs.js",
  "js/views/theory.js",
  "js/views/timeline.js",
  "js/views/tools.js",
  "js/views/tracks.js",
  "data/abbr.json",
  "data/acronyms.json",
  "data/cases.json",
  "data/eras.json",
  "data/incose_asep_v5.json",
  "data/labs.json",
  "data/law-terms.json",
  "data/milestones.json",
  "data/q-cases.json",
  "data/q1.json",
  "data/q2.json",
  "data/q3.json",
  "data/q4.json",
  "data/q5.json",
  "data/q6.json",
  "data/q7.json",
  "data/q8.json",
  "data/q9.json",
  "data/refs.json",
  "data/regs_dlsr_2026.json",
  "data/regs_dmr_2027.json",
  "data/terms.json",
  "data/terms3.json",
  "data/terms4.json",
  "data/theories.json",
  "data/tracks.json",
  "fonts/OFL.txt",
  "fonts/inter-400.woff2",
  "fonts/inter-600.woff2",
  "fonts/inter-700.woff2",
  "fonts/jbmono-400.woff2",
  "fonts/jbmono-700.woff2",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === "navigate" ? await cache.match("index.html") : undefined);
    const fresh = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || fresh;
  }));
});
