/* GHOST PROTOCOL · service worker (gerado por scripts/gerar-pwa.mjs — não edite à mão) */
const VERSAO = '8a035788b4';
const CACHE = 'ghost-' + VERSAO;
const ARQUIVOS = [
 "./",
 "assets/ghost-menu-fundo.jpg",
 "assets/index-CaG46gDO.js",
 "assets/index-DUlKCe_k.css",
 "assets/jetbrains-mono-cyrillic-400-normal-BEIGL1Tu.woff2",
 "assets/jetbrains-mono-cyrillic-400-normal-ugxPyKxw.woff",
 "assets/jetbrains-mono-cyrillic-600-normal-8K4wrrwR.woff",
 "assets/jetbrains-mono-cyrillic-600-normal-EVf6-Yzo.woff2",
 "assets/jetbrains-mono-greek-400-normal-B9oWc5Lo.woff",
 "assets/jetbrains-mono-greek-400-normal-C190GLew.woff2",
 "assets/jetbrains-mono-greek-600-normal-H7WoG9Et.woff2",
 "assets/jetbrains-mono-greek-600-normal-mc2nkWzM.woff",
 "assets/jetbrains-mono-latin-400-normal-6-qcROiO.woff",
 "assets/jetbrains-mono-latin-400-normal-V6pRDFza.woff2",
 "assets/jetbrains-mono-latin-600-normal-BfsvjouI.woff",
 "assets/jetbrains-mono-latin-600-normal-C8RAYTDA.woff2",
 "assets/jetbrains-mono-latin-ext-400-normal-Bc8Ftmh3.woff2",
 "assets/jetbrains-mono-latin-ext-400-normal-fXTG6kC5.woff",
 "assets/jetbrains-mono-latin-ext-600-normal-BfB_LPfz.woff2",
 "assets/jetbrains-mono-latin-ext-600-normal-DObL3zCW.woff",
 "assets/jetbrains-mono-vietnamese-400-normal-CqNFfHCs.woff",
 "assets/jetbrains-mono-vietnamese-600-normal-OWROknRo.woff",
 "assets/orbitron-latin-700-normal-4jsRXGGJ.woff2",
 "assets/orbitron-latin-700-normal-DmYOh-W9.woff",
 "assets/orbitron-latin-900-normal-BbJatbhp.woff",
 "assets/orbitron-latin-900-normal-DrIi7unX.woff2",
 "assets/rajdhani-devanagari-500-normal-BPH8g_s8.woff",
 "assets/rajdhani-devanagari-500-normal-B_DH_jja.woff2",
 "assets/rajdhani-devanagari-600-normal-BtY48IV_.woff",
 "assets/rajdhani-devanagari-600-normal-DhS7ScYx.woff2",
 "assets/rajdhani-devanagari-700-normal-BQQOj9BB.woff2",
 "assets/rajdhani-devanagari-700-normal-DBRwWuxA.woff",
 "assets/rajdhani-latin-500-normal-ByNUCHrt.woff2",
 "assets/rajdhani-latin-500-normal-DfvNI-Td.woff",
 "assets/rajdhani-latin-600-normal-CXCVEoA9.woff2",
 "assets/rajdhani-latin-600-normal-Dx02qI2_.woff",
 "assets/rajdhani-latin-700-normal-BPDUZo87.woff2",
 "assets/rajdhani-latin-700-normal-e0Uj8ZlN.woff",
 "assets/rajdhani-latin-ext-500-normal-CyRWJZ5B.woff",
 "assets/rajdhani-latin-ext-500-normal-DiyUS11w.woff2",
 "assets/rajdhani-latin-ext-600-normal-BleIgkPp.woff",
 "assets/rajdhani-latin-ext-600-normal-C9ZjJQAt.woff2",
 "assets/rajdhani-latin-ext-700-normal-BPaQ7tlD.woff",
 "assets/rajdhani-latin-ext-700-normal-S6aYESQK.woff2",
 "favicon.ico",
 "favicon.svg",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "index.html",
 "manifest.webmanifest",
 "pwa.js",
 "robots.txt"
];

// Instala: guarda todos os arquivos do jogo para funcionar offline
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' })))));
});

// Ativa: apaga caches de versões antigas e assume as abas abertas
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('ghost-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// A página pede para ativar a versão nova só quando o jogador clica em "Atualizar"
self.addEventListener('message', (e) => { if (e.data === 'ATUALIZAR') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Páginas: tenta a rede primeiro (pega versão nova) e cai no cache se estiver offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html').then((r) => r || caches.match('./'))));
    return;
  }
  // Demais arquivos (nomes com hash): cache primeiro, rede como reserva
  e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => {
    if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
    return res;
  })));
});
