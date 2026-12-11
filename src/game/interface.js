// Âncora: interface (HUD, menu, terminal) — DOM puro; o jogo só chama as funções devolvidas
import { PLANTA, LARG, ALT, LASERS, PONTOS, solido, dist, proximoPasso } from './mapa.js';
import { COMBATE } from './combate.js';
import { alvoDaRota } from './simulacao.js';
import { ACOES, teclasAtuais, remapear, teclaReservada, nomeTecla } from './acessibilidade.js';

import { criarTutorial, etapaTutorial, textoTutorial } from './tutorial.js';

// Recorde versionado: pontuações de regras antigas não são comparáveis
const CHAVE_RECORDE = 'gp-recorde-v1.7.2';

const MODELO = `
<canvas class="gp-tela" aria-label="Visão em primeira pessoa"></canvas>
<div class="gp-fx" aria-hidden="true"><i></i><i></i><i></i><i></i></div>

<div class="gp-hud" data-el="hud">
  <header class="gp-topo">
    <div class="gp-topo-linha"><span>NEXUS // SETOR 07</span><span data-el="relogio">00:00</span></div>
    <div class="gp-barra"><i data-el="nivel"></i></div>
    <strong data-el="estado">DETECÇÃO 0% · NORMAL</strong>
  </header>

  <aside class="gp-painel gp-objetivos">
    <h2><b>&gt;_</b> ARQUIVO FANTASMA</h2>
    <ol data-el="objetivos">
      <li>Hackear o terminal de segurança</li>
      <li>Chegar ao núcleo de dados</li>
      <li>Extrair o arquivo</li>
      <li class="gp-opcional">(Opcional) Liberar a saída de emergência</li>
      <li>Escapar pela saída</li>
    </ol>
    <div class="gp-tutorial" data-el="tutorial" aria-live="polite" hidden><strong data-el="tutorialEtapa"></strong><p data-el="tutorialTexto"></p></div>
    <div class="gp-log" data-el="log" aria-live="polite"></div>
  </aside>

  <figure class="gp-painel gp-mapa" data-el="quadro">
    <figcaption>MAPA TÁTICO <kbd data-tecla="KeyN">N</kbd></figcaption>
    <canvas data-el="mapa" width="360" height="160" aria-label="Mapa do setor"></canvas>
    <ul>
      <li style="--c:#22d3ee">▲ Você</li><li style="--c:#ff2440">● Guardas</li><li style="--c:#ffd60a">★ Objetivo</li><li style="--c:#22d3ee">■ Câmeras</li>
      <li style="--c:#7dff5a">┅ Rota</li><li style="--c:#ffd60a">T Terminal</li><li style="--c:#fb923c">E Energia</li><li style="--c:#34d399">S Saída</li>
      <li style="--c:#fb923c">M Manutenção</li><li style="--c:#34d399">Z Emergência</li>
    </ul>
  </figure>

  <div class="gp-mira" data-el="mira"><i></i><i></i><i></i><i></i><b></b><u data-el="acerto" aria-hidden="true"></u></div>
  <p class="gp-dano" data-el="dano" aria-hidden="true"></p>
  <p class="gp-aviso" data-el="aviso" aria-live="polite"></p>

  <div class="gp-painel gp-radial" data-el="radial" hidden>
    <small data-el="radialTitulo">CÂMERA NA MIRA</small>
    <button type="button" data-k="Digit1"><kbd>1</kbd> BREACH <em>desligar</em></button>
    <button type="button" data-k="Digit2"><kbd>2</kbd> HIJACK <em>ver</em></button>
    <button type="button" data-k="Digit3"><kbd>3</kbd> OVERLOAD <em>distrair</em></button>
  </div>

  <figure class="gp-pip" data-el="pip" hidden>
    <div data-el="pipArea"></div>
    <figcaption><b>●</b> HIJACK · CÂMERA <span data-el="pipTempo"></span></figcaption>
  </figure>

  <p class="gp-acao" data-el="acao"></p>
  <p class="gp-capturar" data-el="capturar" hidden>CLIQUE PARA CAPTURAR O MOUSE</p>

  <div class="gp-painel gp-status">
    <div><span>CYBERDECK</span><div class="gp-medidor"><i data-el="carga"></i></div><b data-el="cargaTxt">100%</b></div>
    <div><span>DRONE</span><div class="gp-medidor gp-roxo"><i data-el="bateria"></i></div><b data-el="bateriaTxt">100%</b></div>
    <div><span>ABATES</span><b class="gp-abates" data-el="abates">0</b><em class="gp-combo" data-el="combo"></em></div>
    <div><span>ISCAS</span><b class="gp-iscas" data-el="iscas">◆◆◆</b><em data-el="postura">EM PÉ</em></div>
  </div>

  <nav class="gp-teclas" aria-label="Equipamentos">
    <button type="button" data-k="KeyE"><kbd>E</kbd>Interagir</button>
    <button type="button" data-k="KeyV"><kbd>V</kbd>Net-Vision</button>
    <button type="button" data-k="KeyQ"><kbd>Q</kbd>Drone</button>
    <button type="button" data-k="KeyG"><kbd>G</kbd>Isca</button>
    <button type="button" data-k="KeyC"><kbd>C</kbd>Agachar</button>
    <button type="button" data-k="KeyN"><kbd>N</kbd>Mapa</button>
    <button type="button" data-k="KeyM"><kbd>M</kbd>Som</button>
    <button type="button" data-k="KeyP"><kbd>P</kbd>Pausa</button>
  </nav>
  <!-- Âncora: ataques — mostram a recarga de cada golpe -->
  <div class="gp-combate" data-el="combate" aria-label="Ataques">
    <button type="button" data-k="KeyF" data-ataque="rapido"><kbd>F</kbd><b>⚔</b><small>Golpe</small><i></i></button>
    <button type="button" data-k="KeyR" data-ataque="pesado"><kbd>R</kbd><b>⚒</b><small>Pesado</small><i></i></button>
    <button type="button" data-k="KeyT" data-ataque="disparo"><kbd>T</kbd><b>➶</b><small>Pulso</small><i></i></button>
    <button type="button" data-k="KeyB" data-ataque="emp"><kbd>B</kbd><b>✺</b><small>EMP</small><i></i></button>
  </div>
  <span class="gp-fps" data-el="fps" hidden></span>
</div>

<section class="gp-menu" data-el="menu">
  <div class="gp-identidade"><span>◈ GHOST / OS</span><span class="gp-conexao">● CONEXÃO SEGURA</span></div>
  <div class="gp-menu-caixa">
    <div class="gp-classificacao">NEXUS CORP. / OPERAÇÃO CLANDESTINA <span>07</span></div>
    <pre class="gp-boot" data-el="boot" aria-hidden="true"></pre>
    <h1 class="gp-titulo" data-texto="GHOST PROTOCOL">GHOST<br><span>PROTOCOL</span></h1>
    <p class="gp-sub" data-el="subtitulo">INFILTRAÇÃO / HACKING / FURTIVIDADE</p>
    <p class="gp-texto" data-el="texto">Torre NEXUS, 23:40. Recupere a prova do programa de vigilância ilegal sem ser detectado.</p>
    <div class="gp-resultado" data-el="resultado" hidden></div>
    <div class="gp-botoes">
      <button type="button" class="gp-btn gp-primario" data-el="iniciar">Iniciar invasão <span>↗</span></button>
      <button type="button" class="gp-btn" data-el="reiniciar" hidden>Reiniciar missão</button>
      <button type="button" class="gp-btn" data-el="telaCheia">Tela cheia</button>
    </div>
    <div class="gp-colunas" data-el="colunas">
      <div class="gp-painel">
        <h3>// CONTROLES</h3>
        <dl class="gp-controles">
          <dt><button type="button" class="gp-remap" data-remap="KeyW">W</button><button type="button" class="gp-remap" data-remap="KeyA">A</button><button type="button" class="gp-remap" data-remap="KeyS">S</button><button type="button" class="gp-remap" data-remap="KeyD">D</button></dt><dd>Mover</dd>
          <dt><kbd>Mouse</kbd></dt><dd>Olhar</dd>
          <dt><button type="button" class="gp-remap" data-remap="ShiftLeft">Shift</button></dt><dd>Correr (faz barulho)</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyC">C</button></dt><dd>Agachar (passa sob lasers)</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyE">E</button></dt><dd>Interagir com consoles</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyV">V</button></dt><dd>Net-Vision</dd>
          <dt><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd></dt><dd>Hackear câmera na mira</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyQ">Q</button></dt><dd>Drone de reconhecimento</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyG">G</button></dt><dd>Isca sonora</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyF">F</button> / <kbd>Clique</kbd></dt><dd>Golpe rápido (3 seguidos = combo)</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyR">R</button> / <kbd>Botão dir.</kbd></dt><dd>Golpe pesado (atordoa)</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyT">T</button></dt><dd>Disparo de pulso (25% carga)</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyB">B</button></dt><dd>Onda EMP (50% carga)</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyN">N</button><button type="button" class="gp-remap" data-remap="KeyM">M</button></dt><dd>Mapa / Som</dd>
          <dt><button type="button" class="gp-remap" data-remap="KeyP">P</button> / <kbd>Esc</kbd></dt><dd>Pausa</dd>
        </dl>
        <p class="gp-remap-info"><span data-el="remapInfo" aria-live="polite"></span><button type="button" data-el="remapPadrao">Restaurar teclas</button></p>
      </div>
      <div class="gp-painel gp-ajustes">
        <h3>// SISTEMA</h3>
        <label>Qualidade <select data-aj="qualidade"><option value="desempenho">Desempenho</option><option value="alta">Alta</option><option value="ultra">Ultra</option></select></label>
        <label>Limite de FPS <select data-aj="limite"><option value="0">Sem limite</option><option value="60">60</option><option value="30">30</option></select></label>
        <label>Dificuldade <select data-aj="dificuldade"><option value="facil">Fácil</option><option value="normal">Normal</option><option value="dificil">Difícil</option></select></label>
        <label>Teclas de movimento <select data-aj="layout"><option value="wasd">WASD (padrão)</option><option value="zqsd">ZQSD (teclado AZERTY)</option><option value="esdf">ESDF</option></select></label>
        <label>Sensibilidade <input data-aj="sens" type="range" min="0.3" max="2.5" step="0.1"></label>
        <label>Campo de visão <input data-aj="fov" type="range" min="60" max="95" step="1"></label>
        <label>Volume <input data-aj="volume" type="range" min="0" max="1" step="0.05"></label>
        <div class="gp-chaves">
          <label><input data-aj="dicas" type="checkbox"> Dicas da missão</label>
          <label><input data-aj="bloom" type="checkbox"> Bloom neon</label>
          <label><input data-aj="grao" type="checkbox"> Grão de filme</label>
          <label><input data-aj="bob" type="checkbox"> Balanço</label>
          <label><input data-aj="inverterY" type="checkbox"> Inverter eixo vertical</label>
          <label><input data-aj="reduzirFx" type="checkbox"> Reduzir flashes e tremor</label>
          <label><input data-aj="resDin" type="checkbox"> Resolução dinâmica</label>
          <label><input data-aj="fps" type="checkbox"> Mostrar FPS</label>
        </div>
      </div>
    </div>
  </div>
  <footer class="gp-rodape"><span>GHOST PROTOCOL <b>v1.8.7</b></span><span>TORRE NEXUS / 23:40:00</span><span>CRIPTOGRAFIA AES-256 <b>●</b></span></footer>
</section>

<section class="gp-terminal" data-el="terminal" hidden>
  <div class="gp-janela">
    <header><span>nexus@seguranca:~</span><i></i><i></i><i></i></header>
    <h2>&gt; TERMINAL DE SEGURANÇA</h2>
    <p data-el="status"></p>
    <div class="gp-progresso" data-el="progresso"></div>
    <div class="gp-nos" data-el="nos">
      <button type="button">1</button><button type="button">2</button><button type="button">3</button><button type="button">4</button>
    </div>
    <button type="button" class="gp-btn" data-el="sair">Desconectar <kbd>Esc</kbd></button>
  </div>
</section>`;

const BOOT = ['[ OK ] link neural estabelecido', '[ OK ] proxy em 7 saltos · rastro apagado', '[ OK ] cyberdeck v1.8.7 · renderizador 3D', '[ !! ] alvo: TORRE NEXUS · 23:40', '> aguardando operador_'];

// Âncora: dica de ação conforme o que estiver ao alcance do jogador
function dicaAcao(j, tk) {
  if (j.drone) return `[${tk('KeyQ')}] Voltar ao corpo`;
  if (dist(j, PONTOS.T) < 1.2 && !j.hack) return `[${tk('KeyE')}] Invadir terminal`;
  if (dist(j, PONTOS.P) < 1.2) return `[${tk('KeyE')}] BREACH: cortar a energia`;
  if (dist(j, PONTOS.M) < 1.2) return j.manutencao ? 'Hatch de emergência já liberada' : `[${tk('KeyE')}] Terminal de manutenção: liberar a hatch`;
  if (j.hack && j.dados < 100 && dist(j, PONTOS.D) < 1.2) return 'Mantenha-se no núcleo para extrair';
  if (dist(j, PONTOS.Z) < 1.2) return j.manutencao ? (j.dados === 100 ? 'Saia pela hatch de emergência' : 'Hatch liberada · falta o arquivo') : 'Hatch travada · use o terminal de manutenção';
  if (dist(j, PONTOS.X) < 1.2) return j.dados === 100 ? 'Saia pela saída principal' : 'Saída trancada · falta o arquivo';
  return '';
}

export function criarInterface(raiz, opcoes, aj, acoes) {
  raiz.classList.add('gp');
  raiz.innerHTML = MODELO;
  if (opcoes.fundoMenu) raiz.style.setProperty('--gp-fundo', `url("${opcoes.fundoMenu}")`);
  const el = Object.fromEntries([...raiz.querySelectorAll('[data-el]')].map((e) => [e.dataset.el, e]));
  const canvas = raiz.querySelector('.gp-tela');
  const cache = new Map();
  const txt = (e, v) => { if (cache.get(e) !== v) { cache.set(e, v); e.textContent = v; } };
  const limpar = [];
  const ouvir = (alvo, tipo, fn) => { alvo.addEventListener(tipo, fn); limpar.push(() => alvo.removeEventListener(tipo, fn)); };

  // ---------- Âncora: menu ----------
  let modo = 'inicio', tBoot = [];
  function digitarBoot() {
    tBoot.forEach(clearTimeout); tBoot = []; el.boot.textContent = '';
    BOOT.forEach((l, i) => tBoot.push(setTimeout(() => { el.boot.textContent += (i ? '\n' : '') + l; }, 150 + i * 260)));
  }
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  // Âncora: tela final com desempenho e recorde (localStorage)
  function mostrarResultado(r, vitoria) {
    let rec = null, novo = false;
    try {
      rec = JSON.parse(localStorage.getItem(CHAVE_RECORDE) || 'null');
      if (vitoria && (!rec || r.pontos > rec.pontos)) { novo = !!rec; rec = { pontos: r.pontos, nota: r.nota, tempo: r.tempo }; localStorage.setItem(CHAVE_RECORDE, JSON.stringify(rec)); }
    } catch { /* armazenamento indisponível */ }
    const item = (rot, val, ruim) => `<div class="gp-res-item${ruim ? ' ruim' : ''}"><span>${rot}</span><strong>${val}</strong></div>`;
    el.resultado.innerHTML = `
      <div class="gp-res-topo"><div class="gp-nota" data-nota="${r.nota}">${r.nota}</div>
        <div><span class="gp-res-rot">${vitoria ? 'AVALIAÇÃO' : 'RELATÓRIO'}</span><strong class="gp-res-estilo">${r.estilo}</strong>
        <span class="gp-res-pontos">${vitoria ? r.pontos + ' pts' : 'Arquivo copiado: ' + r.dados + '%'}${novo && vitoria ? ' · <em>NOVO RECORDE</em>' : ''}</span></div></div>
      <div class="gp-res-grade">
        ${item('Tempo', fmt(r.tempo))}${item('Detecção máx.', r.pico + '%', r.pico >= 60)}
        ${item('Vezes visto', r.vistos, r.vistos > 0)}${item('Hacks', r.hacks)}
        ${item('Iscas usadas', r.iscas + '/3')}${item('Guardas abatidos', r.custoAbates ? `${r.abates} (−${r.custoAbates} pts)` : '0', r.abates > 0)}${item('Alarme', r.alarme ? 'Sim' : 'Não', r.alarme)}
      </div>
      ${r.saida ? `<p class="gp-res-recorde">Saída usada: ${r.saida}</p>` : ''}
      ${rec ? `<p class="gp-res-recorde">Recorde: nota ${rec.nota} · ${rec.pontos} pts · ${fmt(rec.tempo)}</p>` : ''}`;
    el.resultado.hidden = false;
  }
  function menu(novoModo, sub, texto, vitoria, res) {
    modo = novoModo;
    el.resultado.hidden = true;
    if (novoModo === 'fim' && res) mostrarResultado(res, vitoria);
    raiz.dataset.menu = novoModo; raiz.dataset.vitoria = vitoria ? '1' : '0';
    if (sub) el.subtitulo.textContent = sub;
    if (texto) el.texto.textContent = texto;
    el.iniciar.textContent = novoModo === 'pausa' ? 'Continuar' : novoModo === 'fim' ? 'Jogar de novo' : 'Iniciar invasão';
    el.reiniciar.hidden = novoModo !== 'pausa';
    el.colunas && (el.colunas.hidden = novoModo === 'fim');
    el.menu.hidden = false;
    if (novoModo !== 'pausa') digitarBoot(); else el.boot.textContent = '> sessão suspensa_';
  }
  const esconderMenu = () => { el.menu.hidden = true; delete raiz.dataset.menu; capturando = null; atualizarTeclas(); };
  ouvir(el.iniciar, 'click', () => acoes.comecar(modo !== 'pausa'));
  ouvir(el.reiniciar, 'click', () => acoes.comecar(true));
  ouvir(el.telaCheia, 'click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()));
  raiz.querySelectorAll('.gp-btn, .gp-nos button').forEach((b) => { ouvir(b, 'pointerenter', () => acoes.som('foco')); ouvir(b, 'click', () => acoes.som('clique')); });

  // Ajustes
  raiz.querySelectorAll('[data-aj]').forEach((c) => {
    const k = c.dataset.aj, marca = c.type === 'checkbox';
    if (marca) c.checked = aj[k]; else c.value = aj[k];
    ouvir(c, marca || c.tagName === 'SELECT' ? 'change' : 'input', () => acoes.ajuste(k, marca ? c.checked : c.tagName === 'SELECT' ? c.value : Number(c.value)));
  });

  // ---------- Âncora: remapear teclas (clique na tecla e aperte a nova) ----------
  const nomeAcao = Object.fromEntries(ACOES);
  let capturando = null, teclasAgora = teclasAtuais(aj.layout, aj.teclasPers);
  const tk = (a) => nomeTecla(teclasAgora[a]);
  function atualizarTeclas(recado) {
    teclasAgora = teclasAtuais(aj.layout, aj.teclasPers);
    raiz.querySelectorAll('[data-remap]').forEach((b) => {
      const a = b.dataset.remap, ouvindo = capturando === a;
      b.textContent = ouvindo ? '…' : tk(a); b.classList.toggle('gp-ouvindo', ouvindo);
      b.setAttribute('aria-label', `${nomeAcao[a]}: tecla ${tk(a)}. Clique para trocar`); b.title = nomeAcao[a];
    });
    raiz.querySelectorAll('[data-k]').forEach((b) => { const k = b.querySelector('kbd'); if (k && teclasAgora[b.dataset.k]) k.textContent = tk(b.dataset.k); });
    raiz.querySelectorAll('[data-tecla]').forEach((k) => { k.textContent = tk(k.dataset.tecla); });
    el.remapInfo.textContent = recado || (capturando ? `Aperte a nova tecla para "${nomeAcao[capturando]}" (Esc cancela)` : 'Clique numa tecla e aperte a nova.');
    el.remapPadrao.hidden = !Object.keys(aj.teclasPers || {}).length;
  }
  raiz.querySelectorAll('[data-remap]').forEach((b) => ouvir(b, 'click', () => {
    capturando = capturando === b.dataset.remap ? null : b.dataset.remap; b.blur(); acoes.som('clique'); atualizarTeclas();
  }));
  ouvir(el.remapPadrao, 'click', () => { capturando = null; acoes.som('clique'); acoes.ajuste('teclasPers', {}); atualizarTeclas('Teclas de volta ao padrão.'); });
  // Captura antes do jogo: a tecla apertada aqui não pode iniciar nem pausar a partida
  const aoCapturar = (e) => {
    if (!capturando) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'Escape') { capturando = null; atualizarTeclas(); return; }
    if (teclaReservada(e.code)) { atualizarTeclas(`${nomeTecla(e.code)} tem função fixa. Aperte outra (Esc cancela).`); return; }
    const antes = teclasAgora, acao = capturando; capturando = null;
    acoes.ajuste('teclasPers', remapear(aj.teclasPers, aj.layout, acao, e.code));
    const novas = teclasAtuais(aj.layout, aj.teclasPers);
    const outra = Object.keys(novas).find((a) => a !== acao && novas[a] !== antes[a]);
    atualizarTeclas(outra ? `Troca feita: "${nomeAcao[outra]}" ficou com ${nomeTecla(novas[outra])}.` : `"${nomeAcao[acao]}" agora é ${nomeTecla(novas[acao])}.`);
  };
  window.addEventListener('keydown', aoCapturar, true); limpar.push(() => window.removeEventListener('keydown', aoCapturar, true));
  ouvir(window, 'blur', () => { if (capturando) { capturando = null; atualizarTeclas(); } });
  atualizarTeclas();

  // Botões de ação (clique do mouse)
  raiz.querySelectorAll('[data-k]').forEach((b) => {
    ouvir(b, 'pointerdown', (e) => { e.preventDefault(); acoes.tecla(b.dataset.k, true); });
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) ouvir(b, t, () => acoes.tecla(b.dataset.k, false));
  });

  // ---------- Âncora: puzzle do terminal (repetir a sequência) ----------
  const nos = [...el.nos.children];
  let senha = [], entrada = 0, mostrando = false, timers = [];
  const pontos = () => { el.progresso.innerHTML = senha.map((_, i) => `<i class="${i < entrada ? 'ok' : ''}"></i>`).join(''); };
  function tocarSenha(msg) {
    timers.forEach(clearTimeout); timers = []; entrada = 0; mostrando = true; el.status.textContent = msg; pontos();
    senha.forEach((n, i) => timers.push(
      setTimeout(() => { nos[n].classList.add('aceso'); acoes.nota(n); }, 700 + i * 600),
      setTimeout(() => nos[n].classList.remove('aceso'), 1100 + i * 600)));
    timers.push(setTimeout(() => { mostrando = false; el.status.textContent = 'Sua vez: repita a sequência (clique ou teclas 1 a 4)'; }, 700 + senha.length * 600));
  }
  function abrirTerminal() {
    el.terminal.hidden = false;
    senha = Array.from({ length: 5 }, () => Math.floor(Math.random() * 4));
    tocarSenha('Interceptando handshake... memorize a sequência');
  }
  function fecharTerminal(avisar = true) {
    if (el.terminal.hidden) return;
    timers.forEach(clearTimeout); timers = []; mostrando = false; entrada = 0; nos.forEach((n) => n.classList.remove('aceso')); el.terminal.hidden = true;
    if (avisar) acoes.terminalFechou();
  }
  function escolher(n) {
    if (mostrando || el.terminal.hidden) return;
    acoes.nota(n);
    nos[n].classList.add('aceso'); timers.push(setTimeout(() => nos[n].classList.remove('aceso'), 160));
    if (n !== senha[entrada]) {
      el.terminal.classList.remove('erro'); void el.terminal.offsetWidth; el.terminal.classList.add('erro');
      acoes.terminalErro(); tocarSenha('ACESSO NEGADO: detecção +15% · observe de novo'); return;
    }
    entrada++; pontos(); el.status.textContent = `Chave ${entrada} / ${senha.length} aceita`;
    if (entrada === senha.length) { fecharTerminal(false); acoes.terminalOk(); }
  }
  nos.forEach((b, i) => ouvir(b, 'click', () => escolher(i)));
  ouvir(el.sair, 'click', () => fecharTerminal());
  function teclaTerminal(k) {
    if (k === 'Escape') return fecharTerminal();
    const n = Number(k.replace(/\D/g, '')) - 1;
    if (n >= 0 && n < 4) escolher(n);
  }

  // ---------- Âncora: registro de eventos ----------
  function log(texto, tipo = '', t = 0) {
    const p = document.createElement('p');
    const s = Math.floor(t);
    p.className = tipo; p.textContent = `[${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}] ${texto}`;
    el.log.append(p);
    while (el.log.children.length > 4) el.log.firstChild.remove();
  }

  // ---------- Âncora: mapa tático ----------
  const mapa = el.mapa, mc = mapa.getContext('2d'), ESC = 10;
  mapa.width = LARG * ESC; mapa.height = ALT * ESC;
  const base = document.createElement('canvas'); base.width = mapa.width; base.height = mapa.height;
  {
    const b = base.getContext('2d');
    PLANTA.forEach((l, y) => [...l].forEach((k, x) => {
      if (k === '#' || k === 'K') { if (k === 'K') { b.fillStyle = '#0f2a2a'; b.fillRect(x * ESC, y * ESC, ESC, ESC); } return; }
      b.fillStyle = '#12314a'; b.fillRect(x * ESC, y * ESC, ESC, ESC);
      b.fillStyle = '#5fd4ff';
      if (solido(x - 1, y)) b.fillRect(x * ESC, y * ESC, 1, ESC);
      if (solido(x + 1, y)) b.fillRect(x * ESC + ESC - 1, y * ESC, 1, ESC);
      if (solido(x, y - 1)) b.fillRect(x * ESC, y * ESC, ESC, 1);
      if (solido(x, y + 1)) b.fillRect(x * ESC, y * ESC + ESC - 1, ESC, 1);
    }));
  }
  let rota = [], tRota = -1;
  function desenharMapa(m) {
    const { j, guardas, cameras } = m, c = mc;
    c.clearRect(0, 0, mapa.width, mapa.height); c.drawImage(base, 0, 0);
    if (Math.abs(m.t - tRota) > 0.4) {
      tRota = m.t;
      const alvo = alvoDaRota(j);
      let p = { x: j.x, y: j.y }; rota = [p];
      for (let n = 0; n < 90 && dist(p, alvo) > 0.6; n++) rota.push((p = proximoPasso(p, alvo)));
    }
    c.setLineDash([4, 3]); c.lineDashOffset = -m.t * 8; c.strokeStyle = '#7dff5a'; c.lineWidth = 1.5; c.beginPath();
    rota.forEach((p) => c.lineTo(p.x * ESC, p.y * ESC)); c.stroke(); c.setLineDash([]);
    const icone = (p, t, cor, tam = 12) => { c.fillStyle = cor; c.font = `bold ${tam}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, p.x * ESC, p.y * ESC); };
    icone(PONTOS.D, '★', '#ffd60a', 20); icone(PONTOS.T, 'T', j.hack ? '#34d399' : '#ffd60a'); icone(PONTOS.P, 'E', '#fb923c'); icone(PONTOS.X, 'S', '#34d399');
    icone(PONTOS.M, 'M', j.manutencao ? '#34d399' : '#fb923c'); icone(PONTOS.Z, 'Z', j.manutencao ? '#34d399' : '#64748b');
    if (j.laser) LASERS.forEach((l) => { c.fillStyle = '#ff2440'; c.fillRect(l.x * ESC - 1, l.y * ESC, 2, ESC); });
    cameras.forEach((k) => {
      c.fillStyle = k.ligada ? '#22d3ee' : '#64748b'; c.fillRect(k.x * ESC - 3, k.y * ESC - 2, 6, 4);
      c.fillRect(k.x * ESC + Math.cos(k.a) * 5 - 1, k.y * ESC + Math.sin(k.a) * 5 - 1, 3, 3);
    });
    m.drops.forEach((d) => { c.fillStyle = d.tipo === 'isca' ? '#ffd60a' : '#39ff88'; c.fillRect(d.x * ESC - 2, d.y * ESC - 2, 4, 4); });
    guardas.forEach((g) => {
      if (g.morto) return;
      if (!(j.net || g.marcado > 0 || dist(g, j) < 5)) return;
      c.fillStyle = g.viu ? '#ff2440' : '#ff6b7d'; c.beginPath(); c.arc(g.x * ESC, g.y * ESC, 3.5, 0, 7); c.fill();
      c.strokeStyle = '#ff244088'; c.beginPath(); c.moveTo(g.x * ESC, g.y * ESC); c.lineTo((g.x + Math.cos(g.a) * 0.9) * ESC, (g.y + Math.sin(g.a) * 0.9) * ESC); c.stroke();
    });
    if (j.drone) { c.fillStyle = '#c084fc'; c.beginPath(); c.arc(j.drone.x * ESC, j.drone.y * ESC, 3.5, 0, 7); c.fill(); }
    c.save(); c.translate(j.x * ESC, j.y * ESC); c.rotate(j.a);
    c.fillStyle = '#22d3ee'; c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(7, 0); c.lineTo(-5, -5); c.lineTo(-5, 5); c.closePath(); c.fill(); c.stroke(); c.restore();
  }

  // ---------- Âncora: HUD ----------
  const itens = [...el.objetivos.children];
  const botoes = Object.fromEntries(['KeyV', 'KeyC', 'KeyQ'].map((k) => [k, [...raiz.querySelectorAll(`[data-k=${k}]`)]]));
  const slots = [...el.combate.querySelectorAll('[data-ataque]')].map((b) => [b, b.dataset.ataque]);
  const reiniciarAnim = (e, classe) => { e.classList.remove(classe); void e.offsetWidth; e.classList.add(classe); };
  let tDano = 0;
  let avisoAtual = '', tMapa = 0;
  let tutorial = null, missaoTutorial = null, concluiuTutorial = false;
  try { concluiuTutorial = localStorage.getItem('ghost-tutorial-v1') === 'concluido'; } catch { /* sem armazenamento */ }
  const etapas = ['movimento', 'furtividade', 'terminal', 'extracao', 'saida'];
  const titulos = ['MOVIMENTO', 'FURTIVIDADE', 'TERMINAL', 'EXTRAÇÃO', 'SAÍDA'];
  let dicasAntes = aj.dicas;
  function mostrarTutorial(m, ativo) {
    if (missaoTutorial !== m) { missaoTutorial = m; tutorial = criarTutorial(m.j, concluiuTutorial); }
    if (aj.dicas && !dicasAntes) tutorial = criarTutorial(m.j);
    dicasAntes = aj.dicas;
    const etapa = etapaTutorial(tutorial, m);
    if (tutorial.concluido && !concluiuTutorial) {
      concluiuTutorial = true;
      try { localStorage.setItem('ghost-tutorial-v1', 'concluido'); } catch { /* sem armazenamento */ }
    }
    el.tutorial.hidden = !aj.dicas || !ativo || !etapa;
    if (etapa) {
      const n = etapas.indexOf(etapa);
      txt(el.tutorialEtapa, `${n + 1}/5 · ${titulos[n]}`);
      txt(el.tutorialTexto, textoTutorial(etapa, aj));
    }
  }
  function hud(m, ativo, travado, dt) {
    const { j } = m;
    mostrarTutorial(m, ativo);
    if ((tMapa -= dt) <= 0) { tMapa = 0.05; desenharMapa(m); }
    const [nome, cor] = j.alerta >= 100 ? ['ALERTA', '#ff3048'] : j.alerta >= 60 ? ['INVESTIGAÇÃO', '#fb923c'] : j.alerta >= 30 ? ['SUSPEITA', '#fbbf24'] : ['NORMAL', '#39ff88'];
    txt(el.estado, `DETECÇÃO ${Math.floor(j.alerta)}% · ${nome}`);
    el.nivel.style.width = j.alerta + '%';
    if (cache.get('cor') !== cor) { cache.set('cor', cor); raiz.style.setProperty('--alerta', cor); }
    const s = Math.floor(m.t);
    txt(el.relogio, `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`);
    const feitos = [j.hack, j.hack && j.dados > 0, j.dados === 100, j.manutencao, !!m.fim?.vitoria];
    const atual = feitos.indexOf(false);
    itens.forEach((li, i) => { li.classList.toggle('feito', feitos[i]); li.classList.toggle('atual', i === atual); });
    const aviso = j.tAviso > 0 ? j.aviso : '';
    if (aviso !== avisoAtual) {
      const novo = aviso && aviso.replace(/\d+/g, '') !== avisoAtual.replace(/\d+/g, '');
      avisoAtual = aviso; el.aviso.textContent = aviso; el.aviso.dataset.texto = aviso;
      if (novo) { el.aviso.classList.remove('entra'); void el.aviso.offsetWidth; el.aviso.classList.add('entra'); }
    }
    txt(el.acao, dicaAcao(j, tk));
    el.carga.style.width = j.carga + '%'; txt(el.cargaTxt, Math.floor(j.carga) + '%');
    el.carga.parentElement.classList.toggle('baixo', j.carga < 50);
    el.bateria.style.width = Math.max(0, j.bateria) + '%'; txt(el.bateriaTxt, Math.ceil(Math.max(0, j.bateria)) + '%');
    txt(el.iscas, '◆'.repeat(j.iscas) + '◇'.repeat(Math.max(0, m.dif.iscas - j.iscas)));
    txt(el.postura, j.drone ? 'DRONE' : j.agachado ? 'AGACHADO' : j.corre ? 'CORRENDO' : 'EM PÉ');
    el.radial.hidden = !j.alvoHack || !ativo;
    txt(el.radialTitulo, `CÂMERA NA MIRA · CARGA ${Math.floor(j.carga)}%`);
    el.radial.classList.toggle('sem-carga', j.carga < 50);
    el.pip.hidden = !j.pip;
    if (j.pip) txt(el.pipTempo, Math.ceil(j.pip.tempo) + 's');
    const mira = j.visto ? 'visto' : j.alvoHack ? 'alvo' : j.corre ? 'corre' : '';
    if (cache.get('mira') !== mira) { cache.set('mira', mira); el.mira.className = 'gp-mira ' + mira; }
    const classes = `${j.net ? 'net ' : ''}${j.drone ? 'drone ' : ''}${j.alarme ? 'alarme ' : ''}${j.visto ? 'visto' : ''}`;
    if (cache.get('hud') !== classes) {
      cache.set('hud', classes); el.hud.className = 'gp-hud ' + classes;
      botoes.KeyV.forEach((b) => b.classList.toggle('ligado', j.net));
      botoes.KeyQ.forEach((b) => b.classList.toggle('ligado', !!j.drone));
    }
    if (cache.get('agachado') !== j.agachado) { cache.set('agachado', j.agachado); botoes.KeyC.forEach((b) => b.classList.toggle('ligado', j.agachado)); }
    // Recarga dos ataques (0 = pronto) e falta de carga do cyberdeck
    const cb = j.combate;
    slots.forEach(([b, tipo]) => {
      const K = COMBATE[tipo.toUpperCase()], f = cb.cd[tipo] / K.cd, falta = !!K.carga && j.carga < K.carga;
      const v = f.toFixed(2);
      if (b.dataset.cd !== v) { b.dataset.cd = v; b.style.setProperty('--cd', v); b.classList.toggle('pronto', f === 0); }
      b.classList.toggle('sem-carga', falta);
      b.disabled = false;
    });
    el.combate.hidden = !!j.drone;
    txt(el.abates, String(cb.abates));
    txt(el.combo, cb.combo > 1 ? `COMBO x${cb.combo}` : '');
    el.capturar.hidden = !ativo || travado;
  }

  return {
    canvas, hud, log, menu, esconderMenu, atualizarTeclas, abrirTerminal, fecharTerminal, teclaTerminal,
    limparLog() { el.log.textContent = ''; cache.clear(); rota = []; tRota = -1; avisoAtual = ''; el.quadro.classList.remove('grande'); },
    terminalAberto: () => !el.terminal.hidden,
    menuAberto: () => !el.menu.hidden,
    modoMenu: () => modo,
    alternarMapa() { el.quadro.classList.toggle('grande'); },
    fps(v) { el.fps.hidden = v === null; if (v !== null) txt(el.fps, v + ' FPS'); },
    // Âncora: retorno de combate no HUD (marcador de acerto, número de dano, botão que "pisca")
    acerto(d) {
      el.acerto.className = d.morto ? 'morto' : d.critico ? 'critico' : '';
      reiniciarAnim(el.acerto, 'ativo');
      el.dano.textContent = d.morto ? (d.critico ? 'ABATE SILENCIOSO' : 'NEUTRALIZADO') : `-${d.dano}${d.critico ? ' CRÍTICO' : ''}`;
      el.dano.className = 'gp-dano' + (d.critico ? ' critico' : '') + (d.morto ? ' morto' : '');
      reiniciarAnim(el.dano, 'ativo');
      clearTimeout(tDano); tDano = setTimeout(() => el.dano.classList.remove('ativo'), 700);
    },
    ataque(tipo) { const b = slots.find(([, t]) => t === tipo)?.[0]; if (b) reiniciarAnim(b, 'usou'); },
    glitch() { el.hud.classList.remove('glitch'); void el.hud.offsetWidth; el.hud.classList.add('glitch'); },
    areaPip() {
      const a = el.pipArea.getBoundingClientRect(), c = canvas.getBoundingClientRect();
      return { x: a.left - c.left, y: c.bottom - a.bottom, w: a.width, h: a.height };
    },
    destruir() { clearTimeout(tDano); limpar.forEach((f) => f()); tBoot.forEach(clearTimeout); timers.forEach(clearTimeout); raiz.innerHTML = ''; raiz.classList.remove('gp'); }
  };
}
