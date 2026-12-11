// Âncora: ponto de entrada — liga simulação, cena 3D, pós-processamento, som, interface e controles
import * as THREE from 'three';
import { criarMissao, atualizar, acao, ritmo, terminalInvadido, terminalErro } from './simulacao.js';
import { Som } from './audio.js';
import { devAtivo } from './depuracao.js';
import { brilhoNet } from './netvision.js';
import { efeitosVisiveis, fatorEfeitos, traduzirTecla, limparPers } from './acessibilidade.js';
import { criarCena } from './cena.js';
import { criarPos } from './efeitos.js';
import { fotografar, comInterpolacao } from './interpolacao.js';
import { criarInterface } from './interface.js';
import { RES, ajustarEscala, proximoQuadro, limiteEfetivo, avancarRelogio, PASSO } from './desempenho.js';

const PADRAO = { qualidade: 'alta', sens: 1, fov: 72, volume: 0.8, bloom: true, grao: true, bob: true, inverterY: false, reduzirFx: false, layout: 'wasd', teclasPers: {}, dicas: true, dificuldade: 'normal', fps: false, limite: 0, resDin: true };
const SENS_MOUSE = 0.0022;   // radianos por pixel com sensibilidade 1

export function iniciarJogo(raiz, opcoes = {}) {
  let salvo = {};
  try { salvo = JSON.parse(localStorage.getItem('ghost-ajustes') || '{}'); } catch { /* sem armazenamento */ }
  const aj = { ...PADRAO, ...salvo };
  if (![0, 30, 60].includes(aj.limite)) aj.limite = 0;
  if (!['desempenho', 'alta', 'ultra'].includes(aj.qualidade)) aj.qualidade = 'alta';
  for (const [k, min, max] of [['sens', .3, 2.5], ['fov', 60, 95], ['volume', 0, 1]])
    aj[k] = Number.isFinite(aj[k]) ? Math.max(min, Math.min(max, aj[k])) : PADRAO[k];
  aj.teclasPers = limparPers(aj.teclasPers, aj.layout);
  const guardar = () => { try { localStorage.setItem('ghost-ajustes', JSON.stringify(aj)); } catch { /* ignora */ } };
  Som.volume = aj.volume;

  let destruido = false, acumulado = 0, hudTempo = 0;
  let m, cena, pos, ativo = false, raf = 0, antes = 0, teclas = {}, travado = false, tLaser = 0, pronto = false;
  const mouse = { x: 0, y: 0 };
  const fx = { tremor: 0, pulso: 0, glitch: 0, dano: 0, net: 0, drone: 0, dGiro: 0, dPitch: 0, hitstop: 0, impacto: 0 };
  // Âncora: sensação dos golpes — congelamento curto (hitstop) e tremor por tipo
  const SENTIR = { HITSTOP: 0.055, HITSTOP_FORTE: 0.11, LENTO: 0.08, TREMOR: { rapido: 0.28, pesado: 0.5, disparo: 0.22, emp: 0.45 } };
  const fps = { n: 0, t: 0 };
  const res = { escala: 1, n: 0, t: 0 };   // resolução dinâmica
  let foto = null;                          // posições antes do último passo
  let previsto = 0, erros = 0, falhou = false;

  const ui = criarInterface(raiz, opcoes, aj, {
    comecar, som: (n) => Som[n]?.(), nota: (n) => Som.nota(n),
    tecla(k, baixo) { if (baixo) apertar(k); if (ativo && baixo) teclas[k] = true; else teclas[k] = false; },
    ajuste(k, v) {
      if (k === 'limite') v = Number(v);
      aj[k] = v;
      if (k === 'layout') aj.teclasPers = {};   // trocar o layout volta as teclas ao padrão dele
      guardar();
      if (k === 'layout' || k === 'teclasPers') ui.atualizarTeclas();
      if (k === 'limite' || k === 'resDin') { res.escala = 1; res.n = res.t = 0; if (pos) redimensionar(); }
      if (k === 'qualidade') montar();
      if (k === 'volume') { Som.volume = v; Som.aplicarVolume(); }
    },
    terminalOk() { terminalInvadido(m); retomar(); },
    terminalErro() { terminalErro(m); fx.glitch = 0.7; ui.log('Código errado: detecção +15%', 'alerta', m.t); },
    terminalFechou: retomar
  });
  const canvas = ui.canvas;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  } catch (e) {
    ui.menu('inicio', 'WebGL indisponível', 'Seu navegador ou placa de vídeo não conseguiu iniciar o WebGL. Atualize o navegador ou ative a aceleração de hardware.');
    return () => ui.destruir();
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // Âncora: (re)montagem dos gráficos — refeita ao trocar a qualidade
  function montar() {
    pos?.dispose(); cena?.dispose();
    pronto = false; res.escala = 1; res.n = res.t = 0;
    cena = criarCena(renderer, aj);
    pos = criarPos(renderer, cena.scene, cena.camera, cena.q, cena.semAO);
    redimensionar();
  }
  function redimensionar() {
    const w = Math.max(2, raiz.clientWidth), h = Math.max(2, raiz.clientHeight), pr = Math.min(window.devicePixelRatio || 1, cena.q.pr) * res.escala;
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    pos.tamanho(w, h, pr); cena.tamanho(w, h, res.escala);
  }

  // Âncora: retorno imediato (som + imagem) para cada evento da simulação
  function emitir(tipo, d) {
    switch (tipo) {
      case 'passo': Som.passo(d); break;
      case 'passoGuarda': Som.passoGuarda(d.vol, d.lado); break;
      case 'alerta': Som.alerta(d); fx.glitch = Math.max(fx.glitch, 0.5); ui.log(d === 2 ? 'Guardas investigando sua posição' : 'Suspeita levantada', 'alerta', m.t); break;
      case 'detectado': Som.detectado(); fx.glitch = Math.max(fx.glitch, 0.55); fx.tremor = Math.max(fx.tremor, 0.5); if (!aj.reduzirFx) ui.glitch(); break;
      case 'sirene': Som.sirene(); break;
      case 'alarme': fx.glitch = 1; fx.tremor = 1; if (!aj.reduzirFx) ui.glitch(); ui.log('ALARME GERAL: todos os guardas sabem onde você está', 'perigo', m.t); break;
      case 'laser': if (performance.now() - tLaser > 220) { tLaser = performance.now(); Som.laser(); fx.glitch = Math.max(fx.glitch, 0.4); } break;
      case 'hack': Som.hack(); cena.faisca(d.x, d.h, d.y, d.cor, d.n); fx.pulso = 1; fx.glitch = Math.max(fx.glitch, 0.45); ui.log('Hack executado: câmera comprometida', 'ok', m.t); break;
      case 'erro': Som.erro(); fx.glitch = Math.max(fx.glitch, 0.3); break;
      case 'net': Som.net(d); fx.glitch = Math.max(fx.glitch, 0.3); break;
      case 'agachar': Som.agachar(d); break;
      case 'drone': Som.drone(d); fx.glitch = Math.max(fx.glitch, 0.45); ui.log(d ? 'Drone lançado' : 'Drone recolhido', '', m.t); break;
      case 'isca': Som.isca(); cena.faisca(d.x, 0.1, d.y, '#ffd60a', 18); ui.log('Isca sonora lançada', '', m.t); break;
      case 'blecaute': Som.blecaute(); cena.faisca(d.x, 0.7, d.y, '#ffd60a', 44); fx.glitch = 0.9; fx.tremor = 0.6; fx.pulso = 1; ui.log('Energia cortada: câmeras e lasers fora por 20 s', 'ok', m.t); break;
      case 'terminal': ativo = false; teclas = {}; document.exitPointerLock?.(); Som.clique(); ui.abrirTerminal(); break;
      case 'acesso': Som.acesso(); cena.faisca(d.x, 0.7, d.y, '#39ff88', 40); fx.pulso = 1; fx.glitch = 0.6; ui.log('ACESSO CONCEDIDO ao terminal de segurança', 'ok', m.t); break;
      case 'manutencao': Som.acesso(); cena.faisca(d.x, 0.7, d.y, '#ffd166', 40); fx.pulso = 1; ui.log('Hatch de emergência liberada pelo terminal de manutenção', 'ok', m.t); break;
      case 'extraido': Som.extraido(); fx.glitch = 0.6; ui.log('Arquivo Fantasma copiado. Corra para a saída!', 'ok', m.t); break;
      case 'ataque':
        Som.golpe(d.tipo); cena.golpe(d); ui.ataque(d.tipo);
        if (d.tipo === 'pesado' || d.tipo === 'emp') fx.tremor = Math.max(fx.tremor, 0.3);
        if (d.tipo === 'emp') { fx.pulso = 1; fx.glitch = Math.max(fx.glitch, 0.5); ui.log('Onda EMP disparada', 'ok', m.t); }
        break;
      case 'golpe':
        Som.acerto(d.critico, d.morto); cena.impacto(d); ui.acerto(d);
        fx.hitstop = Math.max(fx.hitstop, d.morto || d.critico ? SENTIR.HITSTOP_FORTE : SENTIR.HITSTOP);
        fx.tremor = Math.max(fx.tremor, (SENTIR.TREMOR[d.tipo] || 0.3) + (d.morto ? 0.15 : 0));
        fx.impacto = d.morto || d.critico ? 1 : 0.6;
        if (d.morto) ui.log(d.critico ? 'Guarda neutralizado em silêncio' : 'Guarda neutralizado', 'ok', m.t);
        break;
      case 'recarga': Som.recarga(); break;
      case 'coleta': Som.coleta(); cena.faisca(d.x, 0.2, d.y, d.tipo === 'isca' ? '#ffd60a' : '#39ff88', 16); break;
      case 'fim':
        ativo = false; teclas = {}; document.exitPointerLock?.();
        if (d.vitoria) Som.vitoria(); else Som.derrota();
        ui.menu('fim', d.titulo, d.texto, d.vitoria, d.resultado);
        break;
    }
  }

  // Âncora: fluxo (começar, pausar, retomar)
  const travar = () => { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* sem captura */ } };
  function comecar(novo) {
    if (falhou) { window.location.reload(); return; }
    if (!renderer || !cena || destruido) return;
    Som.ligar();
    if (novo || m.fim) {
      ui.fecharTerminal(false);
      Object.keys(fx).forEach((k) => { fx[k] = 0; });
      tLaser = 0; acumulado = 0; fps.n = fps.t = 0;
      cena.reset(); Som.reset();
      m = criarMissao(emitir, aj.dificuldade); foto = null; ui.limparLog(); ui.log('Infiltração iniciada · Setor 07', '', 0); }
    antes = performance.now(); acumulado = 0;
    ui.esconderMenu(); ativo = true; teclas = {}; mouse.x = mouse.y = 0; travar();
  }
  function pausar() {
    if (!ativo) return;
    ativo = false; teclas = {}; document.exitPointerLock?.();
    ui.menu('pausa', 'Pausado', 'A missão está suspensa.');
  }
  function retomar() { if (falhou || m.fim || destruido) return; antes = performance.now(); acumulado = 0; ativo = true; teclas = {}; mouse.x = mouse.y = 0; Som.ligar(); travar(); }

  function apertar(k) {
    if (ui.terminalAberto()) { ui.teclaTerminal(k); return; }
    if (ui.menuAberto()) {
      if (k === 'Enter' || (k === 'Escape' && ui.modoMenu() === 'pausa')) comecar(ui.modoMenu() !== 'pausa');
      return;
    }
    if (!ativo) return;
    if (k === 'KeyP' || k === 'Escape') pausar();
    else if (k === 'KeyM') { Som.mudo = !Som.mudo; Som.aplicarVolume(); ui.log(Som.mudo ? 'Som desligado' : 'Som ligado', '', m.t); }
    else if (k === 'KeyN') ui.alternarMapa();
    else acao(m, k);
  }

  // Âncora: teclado e mouse
  const limpar = [];
  const ouvir = (alvo, tipo, fn, o) => { alvo.addEventListener(tipo, fn, o); limpar.push(() => alvo.removeEventListener(tipo, fn, o)); };
  ouvir(window, 'keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (ativo && (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab')) e.preventDefault();
    const c = traduzirTecla(e.code, aj.layout, aj.teclasPers);
    if (!e.repeat) apertar(c);
    if (ativo) teclas[c] = true;
  });
  ouvir(window, 'keyup', (e) => { teclas[traduzirTecla(e.code, aj.layout, aj.teclasPers)] = false; });
  ouvir(window, 'blur', () => { teclas = {}; mouse.x = mouse.y = 0; pausar(); Som.suspender(); });
  ouvir(document, 'visibilitychange', () => { if (document.hidden) { pausar(); Som.suspender(); } });
  ouvir(canvas, 'webglcontextlost', (e) => { e.preventDefault(); falhar('Renderização interrompida', 'A placa de vídeo perdeu a conexão.'); });
  ouvir(canvas, 'click', () => { if (ativo) travar(); });
  // Âncora: mouse capturado — botão esquerdo = golpe rápido, direito = golpe pesado
  ouvir(canvas, 'mousedown', (e) => {
    if (!ativo || !travado) return;
    if (e.button === 0) apertar('KeyF'); else if (e.button === 2) apertar('KeyR');
  });
  ouvir(canvas, 'contextmenu', (e) => e.preventDefault());
  ouvir(document, 'pointerlockchange', () => {
    const agora = document.pointerLockElement === canvas;
    if (travado && !agora && ativo) pausar();   // Esc solta o mouse: vira pausa
    travado = agora;
  });
  ouvir(document, 'mousemove', (e) => {
    if (!ativo || !travado) return;
    const lim = (v) => Math.max(-160, Math.min(160, v));   // descarta saltos espúrios do navegador
    mouse.x += lim(e.movementX) * SENS_MOUSE * aj.sens;
    mouse.y -= lim(e.movementY) * SENS_MOUSE * aj.sens * (aj.inverterY ? -1 : 1);
  });
  const observador = new ResizeObserver(redimensionar);

  // Âncora: um único passo por quadro (entrada → simulação → câmera → render → HUD)
  function passo(dt, tReal, desenhar = true) {
    const j = m.j;
    let dG = 0, dP = 0;
    if (ativo && dt > 0) {
      const tecla = (...k) => (k.some((n) => teclas[n]) ? 1 : 0), r = ritmo(m);
      const cl = (v) => Math.max(-1, Math.min(1, v));
      dG = mouse.x + (tecla('ArrowRight') - tecla('ArrowLeft')) * 2.2 * dt; dP = mouse.y;
      // Hitstop: a simulação quase congela por alguns centésimos após um acerto
      const lento = fx.hitstop > 0 ? SENTIR.LENTO : 1;
      fx.hitstop = Math.max(0, fx.hitstop - dt);
      atualizar(m, dt * r * lento, {
        frente: cl(tecla('KeyW', 'ArrowUp') - tecla('KeyS', 'ArrowDown')),
        lado: cl(tecla('KeyD') - tecla('KeyA')),
        corre: !!(teclas.ShiftLeft || teclas.ShiftRight),
        giro: dG, pitch: dP
      });
    }
    if (dt > 0) mouse.x = mouse.y = 0;
    fx.tremor = Math.max(j.alarme && ativo ? 0.22 : 0, fx.tremor - dt * 1.8);
    fx.glitch = Math.max(0, fx.glitch - dt * 2.4);
    fx.pulso = Math.max(0, fx.pulso - dt * 5);
    fx.impacto = Math.max(0, fx.impacto - dt * 6);
    fx.dano = Math.max(0, Math.min(1, fx.dano + (j.visto ? 3 : -2) * dt));
    fx.net += ((j.net ? 1 : 0) - fx.net) * (1 - Math.exp(-12 * dt));
    fx.drone += ((j.drone ? 1 : 0) - fx.drone) * (1 - Math.exp(-12 * dt));
    if (dt > 0 && (dG || dP)) { fx.dGiro = -dG * 4; fx.dPitch = -dP * 4; }
    Som.tensao(j.alarme ? 1 : j.alerta / 100);
    if (!desenhar) return;

    const fxv = efeitosVisiveis(fx, aj), fa = fatorEfeitos(aj);
    if (dt > 0) cena.atualizar(m, dt, tReal, fxv);
    const u = pos.u;
    u.uT.value = tReal % 1000; u.uAberr.value = 0.0016 + fx.dano * 0.004; u.uGrao.value = aj.grao ? 0.014 : 0;
    u.uGlitch.value = fxv.glitch; u.uNet.value = fx.net; u.uDrone.value = fx.drone; u.uDano.value = fx.dano; u.uImpacto.value = fxv.impacto;
    u.uAlarme.value = j.alarme ? 0.6 + 0.4 * fa * Math.sin(tReal * 8) : 0;
    const bn = brilhoNet(fx.net); renderer.toneMappingExposure = bn.exposicao; pos.bloom.threshold = bn.limiar;
    pos.bloom.enabled = aj.bloom; pos.bloom.strength = bn.bloom + fxv.pulso * 0.5 + fxv.impacto * 0.35;
    pos.render(dt);
    if (j.pip && ativo) {
      cena.renderPip(j.pip.cam, ui.areaPip());
      renderer.setViewport(0, 0, raiz.clientWidth, raiz.clientHeight);
    }
    hudTempo += dt;
    if (hudTempo >= 1 / 30 || !pronto) { ui.hud(m, ativo, travado, hudTempo); hudTempo = 0; }
    if (!pronto) { pronto = true; raiz.dataset.sceneReady = '1'; }
  }
  // Âncora: falha grave — para o jogo, deixa a próxima carga leve e oferece recarregar
  function falhar(titulo, texto) {
    if (falhou) return;
    falhou = true; ativo = false; teclas = {}; cancelAnimationFrame(raf);
    aj.qualidade = 'desempenho'; guardar();
    document.exitPointerLock?.(); Som.suspender();
    ui.menu('pausa', titulo, `${texto} Clique em continuar para recarregar no modo Desempenho.`);
  }
  // Âncora: um erro isolado é ignorado; três quadros seguidos com erro param o jogo
  function quadro(agora) {
    if (destruido || falhou) return;
    raf = requestAnimationFrame(quadro);
    const seguinte = proximoQuadro(agora, previsto, limiteEfetivo(aj.limite, ui.menuAberto()));
    if (seguinte === null) return;
    previsto = seguinte;
    try { desenharQuadro(agora); erros = 0; }
    catch (e) { console.error(e); if (++erros >= 3) falhar('Erro no jogo', 'Algo falhou durante a partida.'); }
  }
  function medirResolucao(real) {
    if (!ativo || !aj.resDin || real > 0.5) { res.n = res.t = 0; return; }   // ignora pausa e troca de aba
    res.n++; res.t += real;
    if (res.t < RES.JANELA) return;
    const nova = ajustarEscala(res.escala, res.n / res.t, aj.limite);
    res.n = res.t = 0;
    if (nova !== res.escala) { res.escala = nova; redimensionar(); }
  }
  function desenharQuadro(agora) {
    const real = Math.max(0, (agora - antes) / 1000); antes = agora;   // o 1º quadro pode vir com horário anterior
    const relogio = avancarRelogio(acumulado, real), dt = relogio.dt;
    acumulado = relogio.sobra;
    const mx = mouse.x, my = mouse.y;
    let primeiro = true;
    for (let i = 0; i < relogio.passos; i++) {
      mouse.x = primeiro ? mx : 0; mouse.y = primeiro ? my : 0;
      foto = ativo ? fotografar(m) : null;
      passo(PASSO, agora / 1000, false);
      primeiro = false;
    }
    if (primeiro) { mouse.x = mx; mouse.y = my; }
    fx.dGiro = -mx * 4; fx.dPitch = -my * 4;
    hudTempo += dt;
    medirResolucao(real);   // antes de desenhar: redimensionar limpa o canvas
    // Âncora: a sobra do acumulador diz quanto falta para o próximo passo (0 a 1)
    comInterpolacao(m, ativo ? foto : null, acumulado / PASSO, () => {
      cena.atualizar(m, dt, agora / 1000, fx);
      passo(0, agora / 1000, true);   // só desenha, sem avançar a simulação
    });
    fps.n++; fps.t += real;
    if (fps.t >= 0.5) { ui.fps(aj.fps ? Math.round(fps.n / fps.t) : null); fps.n = 0; fps.t = 0; }
  }

  m = criarMissao(emitir, aj.dificuldade);
  montar();
  observador.observe(raiz);
  ui.menu('inicio');
  antes = performance.now();
  raf = requestAnimationFrame(quadro);

  // Ganchos de depuração (console do navegador): __ghost.sim(2, { frente: 1 }), __ghost.tp(x, y, a)
  // Só existem no modo de desenvolvimento (?dev=1); no jogo normal ninguém mexe no estado pelo console
  if (devAtivo(location.search, window.localStorage)) window.__ghost = {
    get m() { return m; }, get escala() { return res.escala; }, get ativo() { return ativo; }, get recursos() { return renderer.info.memory; }, aj, fx, comecar, acao: (k) => apertar(k),
    get estado() { return { ativo, travado, teclas: Object.keys(teclas).filter((k) => teclas[k]) }; },
    sim(seg, ent = {}) { for (let t = 0; t < seg && ativo; t += 1 / 60) atualizar(m, 1 / 60, { frente: 0, lado: 0, corre: false, giro: 0, pitch: 0, ...ent }); },
    tp(x, y, a = m.j.a, p = 0) { Object.assign(m.j, { x, y, a, p, vx: 0, vy: 0 }); }
  };

  return () => {
    destruido = true;
    cancelAnimationFrame(raf); observador.disconnect(); limpar.forEach((f) => f());
    document.exitPointerLock?.(); pos.dispose(); cena.dispose(); renderer.dispose(); Som.desligar(); ui.destruir();
    delete window.__ghost; delete raiz.dataset.sceneReady;
  };
}
