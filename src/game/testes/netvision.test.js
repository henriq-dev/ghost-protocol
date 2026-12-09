import { describe, it, expect } from 'vitest';
import { brilhoNet } from '../netvision.js';

describe('brilho da Net-Vision', () => {
  it('desligada não muda nada', () => {
    expect(brilhoNet(0)).toEqual({ exposicao: 1.05, bloom: 0.6, limiar: 1.0 });
  });
  it('ligada escurece a exposição e sobe o limiar do bloom', () => {
    const r = brilhoNet(1);
    expect(r.exposicao).toBeLessThan(1.05);
    expect(r.limiar).toBeGreaterThan(1.0);
    expect(r.bloom).toBeLessThan(0.85); // antes da v1.7.7 era 0.6 + 0.25
  });
  it('valores fora de 0–1 são limitados', () => {
    expect(brilhoNet(5)).toEqual(brilhoNet(1));
    expect(brilhoNet(-1)).toEqual(brilhoNet(0));
  });
});
