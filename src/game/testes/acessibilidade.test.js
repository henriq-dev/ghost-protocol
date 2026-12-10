import { describe, it, expect } from 'vitest';
import { efeitosVisiveis, fatorEfeitos, FATOR_REDUZIDO } from '../acessibilidade.js';

const fx = { tremor: 1, glitch: 1, pulso: 1, impacto: 1, net: 1 };

describe('reduzir flashes e tremor (v1.8.3)', () => {
  it('desligado mantém os efeitos inteiros', () => { expect(efeitosVisiveis(fx, { reduzirFx: false })).toEqual(fx); });
  it('ligado reduz tremor, glitch, pulso e impacto', () => {
    const r = efeitosVisiveis(fx, { reduzirFx: true });
    expect(r.tremor).toBe(FATOR_REDUZIDO); expect(r.glitch).toBe(FATOR_REDUZIDO);
    expect(r.pulso).toBe(FATOR_REDUZIDO); expect(r.impacto).toBe(FATOR_REDUZIDO);
    expect(r.net).toBe(1);
  });
  it('não altera o estado original', () => { efeitosVisiveis(fx, { reduzirFx: true }); expect(fx.tremor).toBe(1); });
  it('fator é 1 sem ajustes', () => { expect(fatorEfeitos(undefined)).toBe(1); });
});

import { traduzirTecla } from '../acessibilidade.js';
describe('layout de teclas (v1.8.4)', () => {
  it('WASD não muda nada', () => { expect(traduzirTecla('KeyW', 'wasd')).toBe('KeyW'); });
  it('ZQSD (AZERTY): Z anda para frente e Q para a esquerda', () => {
    expect(traduzirTecla('KeyZ', 'zqsd')).toBe('KeyW'); expect(traduzirTecla('KeyQ', 'zqsd')).toBe('KeyA');
  });
  it('ESDF: E frente, S esquerda, D trás, F direita', () => {
    expect(['KeyE', 'KeyS', 'KeyD', 'KeyF'].map((k) => traduzirTecla(k, 'esdf'))).toEqual(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
  });
  it('layout desconhecido cai no padrão', () => { expect(traduzirTecla('KeyZ', 'xyz')).toBe('KeyZ'); });
});
