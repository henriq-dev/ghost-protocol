/* GHOST PROTOCOL · registro do PWA: instalar, offline e aviso de atualização */
(function () {
  if (!('serviceWorker' in navigator)) return;
  // ÂNCORA: pílula discreta no topo, usada tanto para "Instalar" quanto para "Atualizar"
  var estilo = document.createElement('style');
  estilo.textContent = '#gp-pwa{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:9998;display:none;gap:10px;align-items:center;padding:8px 14px;background:#07131a;color:#d8f7ff;border:1px solid #39ff88;border-radius:999px;font:600 13px/1 Rajdhani,system-ui,sans-serif;letter-spacing:.06em;box-shadow:0 0 18px rgba(57,255,136,.35)}#gp-pwa button{cursor:pointer;background:#39ff88;color:#05070d;border:0;border-radius:999px;padding:6px 12px;font:700 12px Rajdhani,system-ui,sans-serif;letter-spacing:.08em}#gp-pwa .x{background:transparent;color:#8fb7c4;padding:4px 6px}';
  document.head.appendChild(estilo);
  var barra = document.createElement('div'); barra.id = 'gp-pwa'; barra.setAttribute('role', 'status');
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(barra); });
  function mostrar(texto, rotulo, acao) {
    barra.innerHTML = '';
    var t = document.createElement('span'); t.textContent = texto;
    var b = document.createElement('button'); b.textContent = rotulo; b.onclick = acao;
    var x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.setAttribute('aria-label', 'Fechar'); x.onclick = function () { barra.style.display = 'none'; };
    barra.append(t, b, x); barra.style.display = 'flex';
  }

  // Instalar como app (Chrome/Edge)
  var convite = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); convite = e;
    mostrar('Instale o GHOST PROTOCOL no PC', 'INSTALAR', function () {
      barra.style.display = 'none'; convite.prompt(); convite = null;
    });
  });
  window.addEventListener('appinstalled', function () { barra.style.display = 'none'; });

  // Registro + aviso de nova versão
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').then(function (reg) {
      function aviso(sw) {
        mostrar('Nova versão disponível', 'ATUALIZAR', function () { sw.postMessage('ATUALIZAR'); });
      }
      if (reg.waiting && navigator.serviceWorker.controller) aviso(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var novo = reg.installing;
        if (!novo) return;
        novo.addEventListener('statechange', function () {
          if (novo.state === 'installed' && navigator.serviceWorker.controller) aviso(novo);
        });
      });
      // procura atualização ao voltar para a aba
      document.addEventListener('visibilitychange', function () { if (!document.hidden) reg.update().catch(function () {}); });
    }).catch(function () {});
    var tinhaControle = !!navigator.serviceWorker.controller; // ÂNCORA: só recarrega em ATUALIZAÇÃO, não na 1ª instalação
    var recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (recarregou || !tinhaControle) return; recarregou = true; location.reload(); });
  });
})();
