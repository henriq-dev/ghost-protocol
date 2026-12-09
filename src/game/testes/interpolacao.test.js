import { describe, it, expect } from 'vitest';
import { fotografar, comInterpolacao } from '../interpolacao.js';
import { criarMissao } from '../simulacao.js';

describe('interpolação', () => {
  it('desenha no meio do caminho e restaura o valor real', () => {
    const m = criarMissao(), x = m.j.x, foto = fotografar(m);
    m.j.x = x + 0.2; let visto;
    comInterpolacao(m, foto, 0.5, () => { visto = m.j.x; });
    expect(visto).toBeCloseTo(x + 0.1); expect(m.j.x).toBeCloseTo(x + 0.2);
  });
  it('gira pelo caminho mais curto', () => {
    const m = criarMissao(); m.j.a = 3.1; const foto = fotografar(m); m.j.a = -3.1; let visto;
    comInterpolacao(m, foto, 0.5, () => { visto = m.j.a; });
    expect(Math.abs(visto)).toBeCloseTo(Math.PI, 1);
  });
  it('não suaviza teletransporte e restaura mesmo com erro', () => {
    const m = criarMissao(), x = m.j.x, foto = fotografar(m); m.j.x = x + 5; let visto;
    comInterpolacao(m, foto, 0.5, () => { visto = m.j.x; });
    expect(visto).toBe(x + 5);
    m.j.x = x + 0.2;
    expect(() => comInterpolacao(m, foto, 0.5, () => { throw new Error('x'); })).toThrow();
    expect(m.j.x).toBe(x + 0.2);
  });
});
