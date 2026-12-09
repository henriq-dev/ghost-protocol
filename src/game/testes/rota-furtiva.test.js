// Âncora: prova que a missão pode ser vencida sem abates e sem ser visto
import { describe, it, expect } from 'vitest';
import { criarMissao, atualizar, terminalInvadido } from '../simulacao.js';
import { PONTOS, LASERS, LARG, ALT, solido, dist, enxerga } from '../mapa.js';
import { ruido as alertar } from '../simulacao.js';

const Q = 30, DT = 1 / 60, LIMITE = 700;        // 30 quadros = 1 célula a cada 0,5 s (andando)
const PARADO = { frente: 0, lado: 0, corre: false, giro: 0, pitch: 0 };
const centro = (c) => ({ x: (c % LARG) + 0.5, y: Math.floor(c / LARG) + 0.5 });

// Mundo sem o jogador interferir: posições de guardas e câmeras em cada quadro
function mundo(tHack, tExtra, ponto) {
  const m = criarMissao(), quadros = [];
  for (let f = 0; f <= LIMITE * Q; f++) {
    if (f === tHack * Q) m.j.hack = true;
    if (f === tExtra * Q) alertar(m, ponto, 9);
    atualizar(m, DT, PARADO);
    quadros.push({ g: m.guardas.map((g) => ({ x: g.x, y: g.y, a: g.a })), c: m.cameras.map((c) => ({ x: c.x, y: c.y, a: c.a, on: c.ligada })), laser: m.j.laser });
  }
  expect(m.j.pico).toBe(0);
  return quadros;
}
function seguro(w, t, a, b) {
  for (let k = 0; k <= Q; k++) {
    const q = w[t * Q + k], A = centro(a), B = centro(b), p = { x: A.x + (B.x - A.x) * k / Q, y: A.y + (B.y - A.y) * k / Q };
    if (q.g.some((g) => dist(g, p) < 0.7 || enxerga(g, p, 5.6, 0.62))) return false;
    if (q.c.some((c) => c.on && enxerga(c, p, 4.55, 0.39))) return false;
    if (q.laser && LASERS.some((l) => Math.abs(p.x - l.x) < 0.14 && Math.floor(p.y) === l.y)) return false;
  }
  return true;
}
// Busca em largura no espaço (célula, tempo), podendo esperar no lugar
function buscar(w, de, t0, chegou) {
  let frente = new Map([[de, [de]]]);
  for (let t = t0; t < LIMITE - 1; t++) {
    const prox = new Map();
    for (const [c, caminho] of frente) {
      if (chegou(c, t)) return { caminho, t, c };
      for (const n of [c, c + 1, c - 1, c + LARG, c - LARG]) {
        if (prox.has(n) || solido(n % LARG, Math.floor(n / LARG)) || !seguro(w, t, c, n)) continue;
        prox.set(n, [...caminho, n]);
      }
    }
    frente = prox;
    if (!frente.size) return null;
  }
  return null;
}
const cel = (p) => Math.floor(p.y) * LARG + Math.floor(p.x);

describe('rota furtiva completa', () => {
  it('terminal → extração → saída sem ser visto e sem abates', () => {
    let w = mundo(-1, -1);
    const r1 = buscar(w, cel(PONTOS.S), 0, (c) => dist(centro(c), PONTOS.T) < 1.15);
    expect(r1, 'chegar ao terminal').toBeTruthy();
    w = mundo(r1.t, -1);
    const ESPERA = 20;
    const r2 = buscar(w, r1.c, r1.t, (c, t) => dist(centro(c), PONTOS.D) < 1.15 && t + ESPERA < LIMITE && Array.from({ length: ESPERA }, (_, i) => seguro(w, t + i, c, c)).every(Boolean));
    expect(r2, 'extrair no núcleo').toBeTruthy();
    // o alerta do fim da extração acontece cerca de 9,1 s após chegar
    const fimExtra = r2.t + 19;
    w = mundo(r1.t, fimExtra, centro(r2.c));
    const parado = Array(ESPERA).fill(r2.c);
    const r3 = buscar(w, r2.c, r2.t + ESPERA, (c) => dist(centro(c), PONTOS.X) < 0.6);
    expect(r3, 'fugir até a saída').toBeTruthy();
    const trilha = [...r1.caminho, ...r2.caminho.slice(1), ...parado, ...r3.caminho.slice(1)];

    // Replay nas regras reais do jogo
    const m = criarMissao();
    for (let t = 0; t < trilha.length - 1 && !m.fim; t++) {
      if (t === r1.t) terminalInvadido(m);
      const A = centro(trilha[t]), B = centro(trilha[t + 1]);
      for (let k = 0; k < Q && !m.fim; k++) { Object.assign(m.j, { x: A.x + (B.x - A.x) * (k + 1) / Q, y: A.y + (B.y - A.y) * (k + 1) / Q }); atualizar(m, DT, PARADO); }
    }
    for (let k = 0; k < 120 && !m.fim; k++) atualizar(m, DT, PARADO);
    console.log('ROTA', { terminal: r1.t / 2, nucleo: r2.t / 2, total: m.t.toFixed(1), pico: m.j.pico, dados: m.j.dados, pos: [m.j.x, m.j.y], fim: m.fim?.titulo, res: m.fim?.resultado });
    expect(m.fim?.vitoria).toBe(true);
    // a própria extração soma ~27% de detecção: o limite é ficar no estado Normal (< 30%)
    expect(m.j.vistos).toBe(0);
    expect(m.j.pico).toBeLessThan(30);
    expect(m.fim.resultado.estilo).toBe('Fantasma');
  }, 90000);
});
