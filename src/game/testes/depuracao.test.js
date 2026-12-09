import { describe, it, expect } from 'vitest';
import { devAtivo, CHAVE_DEV } from '../depuracao.js';

const memoria = () => { const d = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: (k) => { delete d[k]; } }; };

describe('modo debug controlado (v1.7.3)', () => {
  it('fica desligado por padrão', () => { expect(devAtivo('', memoria())).toBe(false); });
  it('liga com ?dev=1 e lembra na próxima visita', () => {
    const s = memoria();
    expect(devAtivo('?dev=1', s)).toBe(true);
    expect(s.getItem(CHAVE_DEV)).toBe('1');
    expect(devAtivo('', s)).toBe(true);
  });
  it('?dev=0 desliga e esquece', () => {
    const s = memoria(); devAtivo('?dev=1', s);
    expect(devAtivo('?dev=0', s)).toBe(false);
    expect(devAtivo('', s)).toBe(false);
  });
});
