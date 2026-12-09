import { describe, it, expect } from 'vitest';
import { PONTOS } from '../mapa.js';
import { criarMissao, resultado, avaliacao, alvoDaRota, PONTUACAO } from '../simulacao.js';

const partida = (abates) => { const m = criarMissao(); m.t = 60; m.j.combate.abates = abates; return m; };

describe('pontuação: furtividade vale mais que combate', () => {
  it('sem abates continua nota S e estilo Fantasma', () => {
    const r = resultado(partida(0));
    expect([r.pontos, r.nota, r.estilo]).toEqual([1000, 'S', 'Fantasma']);
  });
  it('um único abate já tira a nota S', () => {
    const r = resultado(partida(1));
    expect(r.pontos).toBe(1000 - PONTUACAO.ABATE); expect(r.nota).toBe('A');
  });
  it('muitos abates mudam o estilo e nunca deixam pontos negativos', () => {
    expect(resultado(partida(3)).estilo).toBe('Força bruta');
    expect(resultado(partida(20)).pontos).toBe(0);
  });
  it('o texto final usa o mesmo estilo do relatório', () => {
    expect(avaliacao(partida(3))).toMatch(/^Força bruta/);
  });
});

describe('regra da nota S com abates (v1.7.2)', () => {
  it('um abate com hack obrigatório (900 pts) não pode ser S, fica A', () => {
    const m = partida(1); m.j.hacks = 1;
    const r = resultado(m);
    expect(r.pontos).toBe(900); expect(r.nota).toBe('A');
  });
  it('sem abates, 900 pts continuam S', () => {
    const m = partida(0); m.t = 170; // 50 s acima do tempo livre = -100
    expect(resultado(m).nota).toBe('S');
  });
});

describe('rota do mapa após a extração (v1.7.2)', () => {
  const extraido = (x, y, manutencao) => { const m = criarMissao(); Object.assign(m.j, { hack: true, dados: 100, manutencao, x, y }); return m.j; };
  it('sem a hatch liberada, aponta para a saída principal', () => {
    expect(alvoDaRota(extraido(PONTOS.Z.x, PONTOS.Z.y - 1, false))).toBe(PONTOS.X);
  });
  it('com a hatch liberada e perto dela, aponta para a emergência', () => {
    expect(alvoDaRota(extraido(PONTOS.M.x, PONTOS.M.y, true))).toBe(PONTOS.Z);
  });
  it('com a hatch liberada mas perto da principal, mantém a principal', () => {
    expect(alvoDaRota(extraido(PONTOS.X.x, PONTOS.X.y, true))).toBe(PONTOS.X);
  });
});
