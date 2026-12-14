// ÂNCORA: roda DEPOIS do build. Lê a pasta compilada, lista os arquivos e escreve o sw.js com uma versão única.
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const pasta = process.argv[2] || 'dist-rel';
// ÂNCORA: só entra no cache o que o jogo realmente usa (nada de código-fonte)
const PERMITIDO = /^(index\.html|favicon\.(svg|ico)|manifest\.webmanifest|pwa\.js|robots\.txt|icons\/.+|assets\/.+)$/;

const listar = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? listar(p) : [relative(pasta, p).split('\\').join('/')];
});

const arquivos = listar(pasta).filter((f) => PERMITIDO.test(f)).sort();
// ÂNCORA: a versão é o hash do conteúdo — mudou qualquer arquivo, muda a versão, o navegador atualiza
const hash = createHash('sha256');
arquivos.forEach((f) => hash.update(f).update(readFileSync(join(pasta, f))));
const versao = hash.digest('hex').slice(0, 10);

const sw = `/* GHOST PROTOCOL · service worker (gerado por scripts/gerar-pwa.mjs — não edite à mão) */
const VERSAO = '${versao}';
const CACHE = 'ghost-' + VERSAO;
const ARQUIVOS = ${JSON.stringify(['./', ...arquivos], null, 1)};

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
`;
writeFileSync(join(pasta, 'sw.js'), sw);
console.log('PWA:', arquivos.length, 'arquivos, versão', versao);
