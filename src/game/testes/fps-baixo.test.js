import { describe, it, expect } from 'vitest';
import { avancarRelogio, PASSO, DT_MAX } from '../desempenho.js';
import { criarMissao, atualizar } from '../simulacao.js';
import { solido } from '../mapa.js';

// Simula `seg` segundos reais a `fps` quadros por segundo e devolve o tempo de jogo andado
const rodar = (fps, seg, aoPasso = () => {}) => {
  let acc = 0, jogo = 0;
  for (let i = 0; i < fps * seg; i++) {
    const r = avancarRelogio(acc, 1 / fps); acc = r.sobra;
    for (let k = 0; k < r.passos; k++) { aoPasso(); jogo += PASSO; }
  }
  return jogo;
};

describe('FPS baixo', () => {
  for (const fps of [15, 20, 30]) {
    it(`a ${fps} FPS o jogo anda em tempo real`, () => {
      expect(rodar(fps, 10)).toBeCloseTo(10, 1);
    });
    it(`a ${fps} FPS correndo contra paredes nunca entra nelas`, () => {
      for (let d = 0; d < 8; d++) {
        const m = criarMissao(); m.guardas = []; m.cameras = [];
        Object.assign(m.j, { x: 3.5, y: 6.5, a: d * Math.PI / 4 });
        rodar(fps, 4, () => {
          atualizar(m, PASSO, { frente: 1, lado: d % 2 ? 1 : 0, corre: true, giro: 0, pitch: 0 });
          expect(solido(m.j.x, m.j.y)).toBe(false);
        });
      }
    });
  }
  it('uma travada longa vira no máximo um quadro de 0,1 s, sem salto', () => {
    const r = avancarRelogio(0, 3);
    expect(r.dt).toBe(DT_MAX);
    expect(r.passos * PASSO).toBeLessThanOrEqual(DT_MAX + 1e-9);
    expect(r.sobra).toBeLessThan(PASSO);
  });
  it('tempo negativo do primeiro quadro não avança nada', () => {
    expect(avancarRelogio(0, -0.02).passos).toBe(0);
  });
});
