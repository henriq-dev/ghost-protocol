// Âncora: regras da missão (furtividade, guardas, câmeras, hacks). Não importa three.js nem o DOM.
import { PONTOS, LASERS, ROTAS, CAMERAS, solido, dist, giro, raio, enxerga, proximoPasso, passosAte, limitar } from './mapa.js';
import { COMBATE, ATAQUES, criarCombate, atacar, atualizarCombate } from './combate.js';
export { COMBATE } from './combate.js';

// Âncora: constantes de sensação (game feel) — ajuste aqui
export const FISICA = {
  ANDAR: 2.1, CORRER: 3.6, AGACHAR: 1.1, DRONE: 2.8, // velocidades (células/s)
  ACEL: 14, ATRITO: 11,                               // resposta ao apertar e ao soltar
  RAIO: 0.24,                                         // raio de colisão do corpo
  OLHO: 0.62, OLHO_AGACHADO: 0.36,                    // altura dos olhos
  PITCH: 1.25                                         // limite de olhar para cima/baixo (rad)
};
export const MEIO_FOV = Math.PI / 5.2;

// Âncora: dificuldade — multiplicadores de alcance de visão, velocidade de detecção e iscas
export const DIFICULDADES = {
  facil: { visao: 0.8, deteccao: 0.6, iscas: 5 },
  normal: { visao: 1, deteccao: 1, iscas: 3 },
  dificil: { visao: 1.2, deteccao: 1.5, iscas: 2 }
};

// Âncora: estado inicial da missão
export function criarMissao(emitir = () => {}, dificuldade = 'normal') {
  const dif = DIFICULDADES[dificuldade] || DIFICULDADES.normal;
  const j = {
    ...PONTOS.S, a: -Math.PI / 2, p: 0, vx: 0, vy: 0, vel: 0, bob: 0, corre: false, alturaOlho: FISICA.OLHO,
    alerta: 0, calma: 0, agachado: false, net: false, drone: null, bateria: 100, carga: 100, pip: null,
    alvoHack: null, pico: 0, hacks: 0, passo: 0, nivelSom: 0, sirene: 0, iscas: dif.iscas, hack: false, dados: 0,
    escuro: 0, alarme: false, vistos: 0, laser: true, visto: false, aviso: '', tAviso: 0,
    manutencao: false, saida: '', combate: criarCombate()
  };
  const guarda = (...rota) => ({ x: rota[0][0], y: rota[0][1], a: 0, rota, i: 1, alvo: null, espera: 0, marcado: 0, viu: false, som: 0, vx: 0, vy: 0,
    hp: COMBATE.HP_GUARDA, hpMax: COMBATE.HP_GUARDA, flash: 0, atordoado: 0, recuo: 0, morto: false, tMorto: 0, ferido: false, alertado: 0 });
  const guardas = ROTAS.map((r) => guarda(...r));
  const cameras = CAMERAS.map((k) => ({ ...k, a: k.base, off: 0, ligada: true, viu: false }));
  // avisar/ruido/mover vão junto para o módulo de combate não depender deste arquivo
  return { j, guardas, cameras, dif, drops: [], t: 0, fim: null, emitir, avisar, ruido, mover };
}

export function avisar(m, texto, s = 3) { m.j.aviso = texto; m.j.tAviso = s; }
export function ruido(m, ponto, alcance) {
  m.guardas.forEach((g) => { if (!g.morto && dist(g, ponto) < alcance) { g.alvo = { x: ponto.x, y: ponto.y }; g.espera = 3; } });
}

// Âncora: colisão círculo x grade, deslizando nas paredes
function resolver(o, r) {
  const cx = Math.floor(o.x), cy = Math.floor(o.y);
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
    if (!solido(x, y)) continue;
    const ex = o.x - limitar(o.x, x, x + 1), ey = o.y - limitar(o.y, y, y + 1), d = Math.hypot(ex, ey);
    if (d >= r) continue;
    if (d < 1e-6) {
      const bordas = [ [o.x - x, -1, 0], [x + 1 - o.x, 1, 0], [o.y - y, 0, -1], [y + 1 - o.y, 0, 1] ];
      bordas.sort((a, b) => a[0] - b[0]);
      const [prof, nx, ny] = bordas[0];
      o.x += nx * (prof + r); o.y += ny * (prof + r);
      if (nx) o.vx = 0; if (ny) o.vy = 0;
      continue;
    }
    const nx = ex / d, ny = ey / d;
    o.x += nx * (r - d); o.y += ny * (r - d);
    const v = o.vx * nx + o.vy * ny;
    if (v < 0) { o.vx -= v * nx; o.vy -= v * ny; }
  }
}
export function mover(o, dx, dy, r = FISICA.RAIO) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (r * 0.5)));
  for (let i = 0; i < n; i++) { o.x += dx / n; o.y += dy / n; resolver(o, r); }
}

// Câmera lenta enquanto uma câmera está na mira com carga para hackear
export const ritmo = (m) => (m.j.alvoHack && m.j.carga >= 50 ? 0.4 : 1);

// Âncora: lógica por quadro. ent = { frente, lado, corre, giro, pitch }
export function atualizar(m, dt, ent) {
  const { j, guardas, cameras, emitir } = m;
  if (m.fim || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt, 0.05);
  m.t += dt;
  const quem = j.drone || j;
  quem.a = giro(quem.a + ent.giro);
  quem.p = limitar(quem.p + ent.pitch, -FISICA.PITCH, FISICA.PITCH);

  // Movimento com aceleração e atrito exponenciais (independe do FPS)
  const corre = ent.corre && !j.agachado && !j.drone;
  const v = j.drone ? FISICA.DRONE : j.agachado ? FISICA.AGACHAR : corre ? FISICA.CORRER : FISICA.ANDAR;
  const tem = ent.frente || ent.lado, n = Math.hypot(ent.frente, ent.lado) || 1;
  const k = 1 - Math.exp(-(tem ? FISICA.ACEL : FISICA.ATRITO) * dt);
  const ax = (Math.cos(quem.a) * ent.frente - Math.sin(quem.a) * ent.lado) / n * v;
  const ay = (Math.sin(quem.a) * ent.frente + Math.cos(quem.a) * ent.lado) / n * v;
  const taxa = tem ? FISICA.ACEL : FISICA.ATRITO;
  const dx = ax * dt + (quem.vx - ax) * k / taxa;
  const dy = ay * dt + (quem.vy - ay) * k / taxa;
  quem.vx += (ax - quem.vx) * k; quem.vy += (ay - quem.vy) * k;
  mover(quem, dx, dy);
  const vel = Math.hypot(quem.vx, quem.vy);
  j.vel = vel; j.corre = corre && vel > 2.5; j.bob += vel * dt * 4.2;
  const alvoOlho = j.agachado ? FISICA.OLHO_AGACHADO : FISICA.OLHO;
  j.alturaOlho += (alvoOlho - j.alturaOlho) * (1 - Math.exp(-10 * dt));
  if (corre && tem && Math.random() < dt * 2) ruido(m, j, 3.5);

  if (j.drone) {
    j.bateria -= 6 * dt;
    guardas.forEach((g) => { if (!g.morto && enxerga(j.drone, g, 8, MEIO_FOV)) g.marcado = 12; });
    if (j.bateria <= 0) { j.drone = null; avisar(m, 'Drone sem bateria'); emitir('drone', false); }
  } else j.bateria = Math.min(100, j.bateria + 2 * dt);

  j.escuro = Math.max(0, j.escuro - dt);
  j.tAviso -= dt;
  let ganho = 0;
  const furtivo = (j.agachado ? 0.5 : 1) * m.dif.deteccao, alcance = 5.5 * m.dif.visao;

  // Câmeras
  cameras.forEach((cam, i) => {
    cam.a = cam.base + Math.sin(m.t * 0.7 + i * 2) * 0.7;
    cam.off = Math.max(0, cam.off - dt);
    cam.ligada = !j.escuro && !cam.off && !(j.hack && i < 2);
    cam.viu = cam.ligada && enxerga(cam, j, 4.5, 0.38);
    if (cam.viu) { ganho += 30 * furtivo; avisar(m, 'Câmera observando', 0.3); }
  });

  // Laser que pisca no corredor
  j.laser = !j.escuro && m.t % 5 < 3;
  if (j.laser && !j.agachado && LASERS.some((l) => Math.abs(j.x - l.x) < 0.12 && Math.floor(j.y) === l.y)) {
    ganho += 90; avisar(m, 'Laser rompido! Agache ou espere', 1); emitir('laser');
  }

  // Guardas: patrulha, investigação e perseguição
  atualizarCombate(m, dt);
  guardas.forEach((g) => {
    if (g.morto) return;
    g.marcado -= dt;
    // Atordoado (golpe pesado / EMP): não vê nem anda
    if (g.atordoado > 0) { g.atordoado -= dt; g.viu = false; g.a += dt * 3; return; }
    // Recuo: ferido demais, se afasta do jogador antes de voltar à caça
    if (g.recuo > 0) {
      g.recuo -= dt; g.viu = false;
      const a = Math.atan2(g.y - j.y, g.x - j.x);
      g.a += giro(a - g.a) * (1 - Math.exp(-8 * dt));
      mover(g, Math.cos(a) * 1.4 * dt, Math.sin(a) * 1.4 * dt, 0.2);
      if (g.recuo <= 0) { g.alvo = { x: j.x, y: j.y }; g.espera = 3; }
      return;
    }
    g.viu = enxerga(g, j, (j.escuro ? 2.5 : 5.5) * m.dif.visao, 0.6);
    if (g.viu) {
      ganho += (18 + 60 * (1 - dist(g, j) / alcance)) * furtivo;
      g.alvo = { x: j.x, y: j.y }; g.espera = 2;
    }
    if (j.alarme) g.alvo = { x: j.x, y: j.y };
    const destino = g.alvo || { x: g.rota[g.i][0], y: g.rota[g.i][1] };
    if (dist(g, destino) < 0.15) {
      if (!g.alvo) g.i = (g.i + 1) % g.rota.length;
      else if ((g.espera -= dt) <= 0) g.alvo = null;
      else g.a += dt * 2;
    } else {
      const mesma = Math.floor(g.x) === Math.floor(destino.x) && Math.floor(g.y) === Math.floor(destino.y);
      const p = mesma ? destino : proximoPasso(g, destino);
      const a = Math.atan2(p.y - g.y, p.x - g.x);
      g.a += giro(a - g.a) * (1 - Math.exp(-8 * dt));
      const passo = Math.min(dist(g, p), (j.alarme ? 1.7 : g.ferido && g.alvo ? 1.5 : g.alvo ? 1.2 : 0.8) * dt * (g.viu && j.alerta < 60 ? 0 : 1));
      g.x += Math.cos(a) * passo; g.y += Math.sin(a) * passo;
    }
    if (dist(g, j) < 0.6 && (j.alarme || g.viu)) terminar(m, 'CAPTURADO', 'A segurança da NEXUS interceptou você.', false);
  });

  // Extração dos dados
  if (j.hack && j.dados < 100 && dist(j, PONTOS.D) < 1.2 && !j.drone) {
    j.dados = Math.min(100, j.dados + 11 * dt); ganho += 3;
    avisar(m, `Extraindo Arquivo Fantasma ${Math.floor(j.dados)}%`, 0.3);
    if (j.dados === 100) { avisar(m, 'Arquivo copiado. Fuja pela saída!', 4); ruido(m, j, 9); emitir('extraido'); }
  }

  // Passos (os dos guardas indicam direção e distância)
  if (!j.drone && tem && (j.passo -= dt) <= 0) {
    j.passo = corre ? 0.28 : j.agachado ? 0.7 : 0.45;
    if (!j.agachado) emitir('passo', corre);
  }
  guardas.forEach((g) => {
    if (g.morto || (g.som -= dt) > 0) return;
    g.som = 0.55;
    const rel = giro(Math.atan2(g.y - j.y, g.x - j.x) - j.a);
    emitir('passoGuarda', { vol: 0.07 * (1 - dist(g, j) / 7), lado: Math.sin(rel) });
  });

  j.carga = Math.min(100, j.carga + 8 * dt);
  if (j.pip && (j.pip.tempo -= dt) <= 0) j.pip = null;
  j.alvoHack = (j.net && !j.drone && cameras.find((c) => {
    const a = Math.atan2(c.y - j.y, c.x - j.x);
    return dist(j, c) < 7 && Math.abs(giro(a - j.a)) < 0.25 && raio(j.x, j.y, a).d > dist(j, c) - 0.2;
  })) || null;

  // Detecção
  const visto = guardas.some((g) => g.viu) || cameras.some((c) => c.viu);
  if (visto && !j.visto) { j.vistos++; emitir('detectado'); }
  j.visto = visto;
  j.calma = ganho ? 0 : j.calma + dt;
  if (!j.alarme) j.alerta = limitar(j.alerta + (ganho ? ganho * dt : j.calma > 1.5 ? -9 * dt : 0), 0, 100);
  j.pico = Math.max(j.pico, j.alerta);
  const nivel = j.alerta >= 60 ? 2 : j.alerta >= 30 ? 1 : 0;
  if (nivel > j.nivelSom) emitir('alerta', nivel);
  j.nivelSom = nivel;
  if (j.alarme && (j.sirene -= dt) <= 0) { emitir('sirene'); j.sirene = 0.9; }
  if (j.alerta >= 100 && !j.alarme) { j.alarme = true; avisar(m, 'ALARME! Fuja ou será capturado', 5); emitir('alarme'); }
  if (j.dados === 100 && dist(j, PONTOS.X) < 0.7) { j.saida = 'principal'; terminar(m, 'MISSÃO CUMPRIDA', avaliacao(m), true); }
  if (j.dados === 100 && j.manutencao && dist(j, PONTOS.Z) < 0.7) { j.saida = 'emergência'; terminar(m, 'MISSÃO CUMPRIDA', avaliacao(m), true); }
}

function terminar(m, titulo, texto, vitoria) {
  if (m.fim) return;
  m.fim = { titulo, texto, vitoria, resultado: resultado(m, vitoria) };
  m.emitir('fim', m.fim);
}

// Âncora: destino da rota do mapa. Após a extração, escolhe a saída acessível mais próxima
export function alvoDaRota(j) {
  if (!j.hack) return PONTOS.T;
  if (j.dados < 100) return PONTOS.D;
  if (!j.manutencao) return PONTOS.X;
  return passosAte(j, PONTOS.Z) < passosAte(j, PONTOS.X) ? PONTOS.Z : PONTOS.X;
}

// Âncora: pesos da nota — ajuste aqui o quanto o combate custa
export const PONTUACAO = { MAX: 1000, TEMPO_LIVRE: 120, POR_SEGUNDO: 2, POR_PICO: 3, VISTO: 60, ALARME: 300, HACK: 20, HACKS_MAX: 5, ABATE: 120, FORCA: 3 };

// Estilo da partida: a primeira regra verdadeira vence
function estiloDe(j) {
  if (j.alarme) return 'Improviso sob pressão';
  if (j.combate.abates >= PONTUACAO.FORCA) return 'Força bruta';
  if (j.pico < 30) return j.combate.abates ? 'Sem vestígios' : 'Fantasma';
  return j.hacks >= 3 ? 'Especialista em sistemas' : 'Infiltrador';
}

// Âncora: desempenho da partida (tela final). Pontos de 0 a 1000 e nota S–D
export function resultado(m, vitoria = true) {
  const { j } = m, P = PONTUACAO, tempo = Math.floor(m.t), abates = j.combate.abates;
  const perdas = Math.max(0, tempo - P.TEMPO_LIVRE) * P.POR_SEGUNDO + j.pico * P.POR_PICO + j.vistos * P.VISTO + (j.alarme ? P.ALARME : 0) + abates * P.ABATE;
  const pontos = !vitoria ? 0 : Math.max(0, Math.min(P.MAX, Math.round(P.MAX - perdas + Math.min(j.hacks, P.HACKS_MAX) * P.HACK)));
  // Regra: qualquer abate limita a nota máxima a A, mesmo com bônus de hack
  const nota = !vitoria ? '—' : pontos >= 900 && abates === 0 ? 'S' : pontos >= 750 ? 'A' : pontos >= 550 ? 'B' : pontos >= 350 ? 'C' : 'D';
  const estilo = vitoria ? estiloDe(j) : 'Missão fracassada';
  return { tempo, abates, custoAbates: abates * P.ABATE, pico: Math.floor(j.pico), vistos: j.vistos, hacks: j.hacks, iscas: m.dif.iscas - j.iscas, alarme: j.alarme, dados: j.dados, saida: j.saida, pontos, nota, estilo };
}

// Âncora: resumo curto da partida
export function avaliacao(m) {
  const { j } = m;
  return `${estiloDe(j)} · ${Math.floor(m.t)} s · detecção máxima ${Math.floor(j.pico)}% · ${j.hacks} hacks`;
}

// Âncora: hack à distância (1 BREACH, 2 HIJACK, 3 OVERLOAD)
export function hackear(m, opcao) {
  const { j, emitir } = m, k = j.alvoHack;
  if (!k) return;
  if (j.carga < 50) { emitir('erro'); avisar(m, 'Cyberdeck recarregando'); return; }
  j.carga -= 50; j.hacks++;
  emitir('hack', { x: k.x, y: k.y, h: 0.98, cor: opcao === 3 ? '#fb923c' : '#22d3ee', n: 26 });
  if (opcao === 1) { k.off = 15; avisar(m, 'BREACH: câmera desligada por 15 s'); }
  if (opcao === 2) { j.pip = { cam: k, tempo: 8 }; avisar(m, 'HIJACK: imagem da câmera no visor'); }
  if (opcao === 3) { ruido(m, k, 7); avisar(m, 'OVERLOAD: guardas atraídos para a câmera'); }
}

// Âncora: ações de uma tecla
export function acao(m, k) {
  if (m.fim) return;
  const { j, emitir } = m;
  if (/^Digit[123]$/.test(k)) hackear(m, Number(k.at(-1)));
  if (ATAQUES[k]) atacar(m, ATAQUES[k]);
  if (k === 'KeyV') { j.net = !j.net; emitir('net', j.net); }
  if (k === 'KeyC') { j.agachado = !j.agachado; emitir('agachar', j.agachado); }
  if (k === 'KeyQ') {
    if (j.drone) { j.drone = null; emitir('drone', false); }
    else if (j.bateria > 10) { j.drone = { x: j.x, y: j.y, a: j.a, p: 0, vx: 0, vy: 0 }; emitir('drone', true); }
    else emitir('erro');
  }
  if (k === 'KeyG' && !j.drone) {
    if (!j.iscas) { emitir('erro'); return; }
    const d = Math.max(0.3, Math.min(4, raio(j.x, j.y, j.a).d - 0.5));
    const ponto = { x: j.x + Math.cos(j.a) * d, y: j.y + Math.sin(j.a) * d };
    ruido(m, ponto, 8); j.iscas--; avisar(m, 'Isca sonora lançada'); emitir('isca', ponto);
  }
  if (k === 'KeyE' && !j.drone) {
    if (dist(j, PONTOS.T) < 1.2 && !j.hack) emitir('terminal');
    else if (dist(j, PONTOS.P) < 1.2) { j.escuro = 20; avisar(m, 'BREACH: blecaute por 20 s'); emitir('blecaute', PONTOS.P); }
    else if (dist(j, PONTOS.M) < 1.2) {
      if (j.manutencao) avisar(m, 'Hatch de emergência já liberada', 2);
      else { j.manutencao = true; avisar(m, 'MANUTENÇÃO: hatch de emergência liberada', 4); emitir('manutencao', PONTOS.M); }
    }
  }
}

// Âncora: resultado do puzzle do terminal
export function terminalInvadido(m) {
  m.j.hack = true; m.j.hacks++;
  avisar(m, 'ACESSO CONCEDIDO: 2 câmeras do leste desligadas', 4);
  m.emitir('acesso', PONTOS.T);
}
export function terminalErro(m) { m.j.alerta = Math.min(100, m.j.alerta + 15); m.emitir('erro'); }
