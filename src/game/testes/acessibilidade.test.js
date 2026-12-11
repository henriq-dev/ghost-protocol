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

import { remapear, teclasAtuais, limparPers, teclaReservada, nomeTecla, ACOES } from '../acessibilidade.js';
describe('remapear teclas uma a uma (v1.8.6)', () => {
  it('sem personalização tudo fica como antes, e os dois Shift correm', () => {
    expect(traduzirTecla('KeyE', 'wasd', {})).toBe('KeyE');
    expect(traduzirTecla('Escape', 'wasd', {})).toBe('Escape');
    expect(traduzirTecla('ShiftRight', 'wasd', {})).toBe('ShiftLeft');
  });
  it('a tecla nova dispara a ação e a antiga deixa de disparar', () => {
    const p = remapear({}, 'wasd', 'KeyC', 'KeyX');
    expect(p).toEqual({ KeyC: 'KeyX' });
    expect(traduzirTecla('KeyX', 'wasd', p)).toBe('KeyC');
    expect(traduzirTecla('KeyC', 'wasd', p)).toBe('');
  });
  it('escolher uma tecla já usada troca as duas ações de lugar', () => {
    const p = remapear({}, 'wasd', 'KeyE', 'KeyQ');
    expect(traduzirTecla('KeyQ', 'wasd', p)).toBe('KeyE');
    expect(traduzirTecla('KeyE', 'wasd', p)).toBe('KeyQ');
  });
  it('nunca sobra tecla repetida, mesmo depois de várias trocas', () => {
    let p = {};
    for (const [a, t] of [['KeyW', 'KeyI'], ['KeyE', 'KeyI'], ['KeyQ', 'KeyW'], ['ShiftLeft', 'Space'], ['KeyF', 'ShiftRight']]) p = remapear(p, 'wasd', a, t);
    const usadas = Object.values(teclasAtuais('wasd', p));
    expect(new Set(usadas).size).toBe(ACOES.length);
  });
  it('teclas com função fixa são recusadas', () => {
    for (const t of ['Escape', 'Enter', 'Digit1', 'Digit4', 'ArrowUp', 'Tab', 'F5']) {
      expect(teclaReservada(t)).toBe(true);
      expect(remapear({}, 'wasd', 'KeyC', t)).toEqual({});
    }
    expect(teclaReservada('Space')).toBe(false);
  });
  it('voltar à tecla do layout apaga a personalização', () => {
    expect(remapear({ KeyC: 'KeyX' }, 'wasd', 'KeyC', 'KeyC')).toEqual({});
  });
  it('funciona por cima de outro layout (ZQSD)', () => {
    const p = remapear({}, 'zqsd', 'KeyW', 'KeyI');
    expect(traduzirTecla('KeyI', 'zqsd', p)).toBe('KeyW');
    expect(traduzirTecla('KeyQ', 'zqsd', p)).toBe('KeyA');
    expect(traduzirTecla('KeyZ', 'zqsd', p)).toBe('KeyZ');
  });
  it('tabela salva estragada ou com tecla repetida volta ao padrão', () => {
    expect(limparPers('abc', 'wasd')).toEqual({});
    expect(limparPers({ KeyC: 5 }, 'wasd')).toEqual({});
    expect(limparPers({ KeyC: 'Escape' }, 'wasd')).toEqual({});
    expect(limparPers({ KeyC: 'KeyE' }, 'wasd')).toEqual({});
    expect(limparPers({ KeyC: 'KeyX', lixo: 'KeyY' }, 'wasd')).toEqual({ KeyC: 'KeyX' });
  });
  it('nomes curtos para mostrar na tela', () => {
    expect(nomeTecla('KeyX')).toBe('X'); expect(nomeTecla('ShiftLeft')).toBe('Shift');
    expect(nomeTecla('Space')).toBe('Espaço'); expect(nomeTecla('Numpad5')).toBe('Num 5');
  });
});
