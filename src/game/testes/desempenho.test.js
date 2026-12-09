import { describe, it, expect } from 'vitest';
import { ajustarEscala, proximoQuadro, limiteEfetivo, FPS_MENU, tamanhoReflexo } from '../desempenho.js';

const contar = (hz, limite) => {
  let previsto = 0, n = 0;
  for (let i = 0; i < hz * 10; i++) { const p = proximoQuadro(i * 1000 / hz, previsto, limite); if (p !== null) { previsto = p; n++; } }
  return n / 10;
};

describe('desempenho', () => {
  it('reduz quando está lento, sem passar do mínimo', () => {
    expect(ajustarEscala(1, 30)).toBe(0.9);
    expect(ajustarEscala(0.6, 10)).toBe(0.6);
  });
  it('recupera aos poucos e fica estável na faixa intermediária', () => {
    expect(ajustarEscala(0.8, 60)).toBe(0.85);
    expect(ajustarEscala(0.8, 50)).toBe(0.8);
    expect(ajustarEscala(1, 60)).toBe(1);
  });
  it('respeita a meta de 30', () => { expect(ajustarEscala(0.8, 30, 30)).toBe(0.85); });
  it('limita a taxa em telas rápidas', () => {
    for (const hz of [60, 90, 144]) {
      expect(contar(hz, 30)).toBeCloseTo(30, 0);
      expect(contar(hz, 60)).toBeCloseTo(60, 0);
    }
    expect(contar(144, 0)).toBe(144);
  });
});

describe('limite de FPS fora da partida', () => {
  it('menu e pausa ficam em 30 FPS mesmo com "sem limite" ou 60', () => {
    expect(limiteEfetivo(0, true)).toBe(FPS_MENU);
    expect(limiteEfetivo(60, true)).toBe(30);
    expect(limiteEfetivo(30, true)).toBe(30);
  });
  it('durante a partida vale a escolha do jogador', () => {
    expect(limiteEfetivo(0, false)).toBe(0);
    expect(limiteEfetivo(60, false)).toBe(60);
  });
});

describe('reflexo segue a resolução dinâmica', () => {
  it('em escala 1 usa só o fator da qualidade', () => {
    expect(tamanhoReflexo(1280, 800, 0.5, 1)).toEqual({ w: 640, h: 400 });
  });
  it('quando a resolução cai para 0,6, o reflexo cai junto', () => {
    expect(tamanhoReflexo(1280, 800, 0.5, 0.6)).toEqual({ w: 384, h: 240 });
  });
  it('escala fora da faixa é limitada', () => {
    expect(tamanhoReflexo(1000, 1000, 1, 0.1)).toEqual(tamanhoReflexo(1000, 1000, 1, 0.6));
  });
});
