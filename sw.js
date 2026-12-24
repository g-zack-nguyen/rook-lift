/* Rook Lift offline copy (sw.js): made by the Pages build from its template - do not edit */
/* build 1.1.3-4cf94d0c3dcce3b7: a cache-first copy of the game's 19 files, each checked against its sha256 */
'use strict';
(function rookLiftServiceWorker(BUILD, FILES) {
  const SCOPE = new URL('./', self.location.href);
  const PREFIX = 'rooklift-';
  const SUFFIX = '@' + SCOPE.pathname;
  const CACHE = PREFIX + BUILD + SUFFIX;
  const INDEX = new URL('index.html', SCOPE).href;
  const INDEX_PATH = new URL(INDEX).pathname;
  const MSG_SKIP_WAITING = 'rooklift-skip-waiting';
  const MSG_BUILD = 'rooklift-build';
  const hex = (buf) => Array.from(new Uint8Array(buf), (b) => (b < 16 ? '0' : '') + b.toString(16)).join('');
  const sha256 = async (bytes) => hex(await crypto.subtle.digest('SHA-256', bytes));
  const ownOld = (name) => typeof name === 'string' && name.startsWith(PREFIX) && name.endsWith(SUFFIX) && name !== CACHE;
  const isGamePage = (url) => {
    if (url.pathname === SCOPE.pathname || url.pathname === INDEX_PATH) return true;
    const last = url.pathname.slice(SCOPE.pathname.length).split('/').pop();
    return !/\.[A-Za-z0-9]+$/.test(last);
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const ABOUT_FILE = { 'stockfish-source-19.0.2.zip': 'the chess engine\'s program code', 'README.md': 'the game\'s notes' };
  const needsInternet = (url) => {
    let name = url.pathname.slice(SCOPE.pathname.length);
    try { name = decodeURIComponent(name); } catch (e) { }
    const html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
      + '<link rel="icon" href="data:,">\n<title>This file needs the internet</title>\n</head>\n<body>\n<h1>This file needs the internet</h1>\n'
      + '<p><strong>' + esc(name) + '</strong>' + (ABOUT_FILE[name] ? ' (' + ABOUT_FILE[name] + ')' : '') + ' is not saved on this device.</p>\n'
      + '<p>Connect to the internet, then press the link again. You can still play Rook Lift without the internet: close this tab to go back to it.</p>\n'
      + '</body>\n</html>\n';
    return new Response(html, {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; img-src data:; base-uri 'none'; form-action 'none'", 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  };

  self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
      const fresh = !(await caches.has(CACHE));
      const cache = await caches.open(CACHE);
      try {
        await Promise.all(FILES.map(async ([file, want]) => {
          const url = new URL(file, SCOPE).href;
          const res = await fetch(new Request(url, { cache: 'no-cache', credentials: 'same-origin' }));
          if (!res.ok) throw new Error('offline copy: ' + file + ' answered HTTP ' + res.status);
          const got = await sha256(await res.clone().arrayBuffer());
          if (got !== want) throw new Error('offline copy: ' + file + ' is not the file of build ' + BUILD + ' (sha256 ' + got.slice(0, 12) + '..., expected ' + want.slice(0, 12) + '...)');
          const headers = new Headers(res.headers);
          headers.set('Cache-Control', 'no-cache');
          await cache.put(url, new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers }));
        }));
      } catch (e) {
        if (fresh) await caches.delete(CACHE);
        throw e;
      }
    })());
  });

  self.addEventListener('message', (event) => {
    const m = event && event.data;
    if (!m || typeof m !== 'object') return;
    if (m.type === MSG_SKIP_WAITING) {
      const p = self.skipWaiting();
      if (event.waitUntil) event.waitUntil(p);
    } else if (m.type === MSG_BUILD) {
      const reply = { type: MSG_BUILD, build: BUILD };
      const port = event.ports && event.ports[0];
      if (port) port.postMessage(reply);
      else if (event.source && typeof event.source.postMessage === 'function') event.source.postMessage(reply);
    }
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
      const names = await caches.keys();
      await Promise.all(names.filter(ownOld).map((n) => caches.delete(n)));
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET' || (req.cache === 'only-if-cached' && req.mode !== 'same-origin')) return;
    const url = new URL(req.url);
    if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const nav = req.mode === 'navigate';
      const page = nav && (url.pathname === SCOPE.pathname || url.pathname === INDEX_PATH);
      const hit = await cache.match(page ? INDEX : req, { ignoreSearch: page, ignoreVary: true });
      if (hit) return hit;
      try {
        return await fetch(req);
      } catch (e) {
        if (nav) {
          if (!isGamePage(url)) return needsInternet(url);
          const fallback = await cache.match(INDEX, { ignoreVary: true });
          if (fallback) return fallback;
        }
        throw e;
      }
    })());
  });
})("1.1.3-4cf94d0c3dcce3b7", [
  ["COPYING.txt","0b383d5a63da644f628d99c33976ea6487ed89aaa59f0b3257992deac1171e6b"],
  ["LICENSE.txt","2872087b23e5cc3ff44b02da26923e8271106115727d8c8907bed010762ae5df"],
  ["NOTICES.txt","90620ec6d9ab2d9d9ccce324932c964427819a4bc6d23c8a939e3a3acae23a3e"],
  ["apple-touch-icon.png","84da386b8f051803f32cfe6c301a39332026a999a5bd7eece5dd3a6d36b3c560"],
  ["coach-texts.js","e2a96467ad6bffc4c8a6d5ded0c4e3e6cca9f19ab765e3bcf8cfa5150d09b850"],
  ["game.css","5e552a9bc258431ccca1403ddac8e8fad2a4ad59d6ecfa46aaf513a24dada9a0"],
  ["game.js","ed3826ab1ffe37f6fafa2c80a9c3d7372087d865f94d44098bd96ec64aaf136a"],
  ["icon-192.png","c31cce8906fc5038b36bdfcdcb150bcfe714a5666e3c293a51b1241045a4abdc"],
  ["icon-512.png","0a06ae17756b80e35dd4cb540de6f5631a1d24054af6b379ef79c5050b211bc1"],
  ["index.html","a517976b7958e4cd9a95cc8eff89801a3fc904dc2a8ea80532bad6bd9b8ee171"],
  ["maia-1100.pb.gz","e1cf1cd0c96b8a4fa6a275f4b9fd54ed1ffebf9fe44641b9fceded310e9619c4"],
  ["maia-1300.pb.gz","36195f87bf4761834baa0bf87472b18509a7261a9d7d6f1a8443261369a733f2"],
  ["maia-1500.pb.gz","35ab6f20421d59e1df3b17c5a5016947af4c6761368ef84044a9a9c7619a9a00"],
  ["maia-1900.pb.gz","e2f565f42d7cd9f122557e6dc4eb84e5bbaedceda1d404dc485d3611c7c97a12"],
  ["maia-worker.js","613c6bddb847cbbadc69209f91c95e13e6bfa5b43eff0ef2e62b0677d8a0adb9"],
  ["manifest.webmanifest","27e9d4d15655ba4113f042cc4e8d24b859bc9b52af410caa332cd52939f389b5"],
  ["puzzles.js","93d9769b0fcfe3407750767b3a7edb987b74c67840187e917d7eeebd043453cd"],
  ["stockfish-19-lite-single.js","2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c"],
  ["stockfish-19-lite-single.wasm","ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de"]
]);
