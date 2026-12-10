import { describe, it, expect } from 'vitest';
import { criarMissao, DIFICULDADES } from '../simulacao.js';

describe('dificuldade', () => {
  it('normal é o padrão e mantém 3 iscas', () => { const m = criarMissao(); expect(m.dif).toBe(DIFICULDADES.normal); expect(m.j.iscas).toBe(3); });
  it('fácil dá mais iscas e detecção mais lenta', () => { const m = criarMissao(undefined, 'facil'); expect(m.j.iscas).toBe(5); expect(m.dif.deteccao).toBeLessThan(1); });
  it('difícil enxerga mais longe e detecta mais rápido', () => { const d = criarMissao(undefined, 'dificil').dif; expect(d.visao).toBeGreaterThan(1); expect(d.deteccao).toBeGreaterThan(1); });
  it('valor desconhecido cai no normal', () => { expect(criarMissao(undefined, 'xyz').dif).toBe(DIFICULDADES.normal); });
});
