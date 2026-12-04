import { describe, expect, it } from 'vitest';
import { criarMissao, atualizar, mover, acao, terminalErro, terminalInvadido } from '../src/simulacao.js';
import { PONTOS, solido, proximoPasso } from '../src/mapa.js';

const entrada = { frente: 0, lado: 0, corre: false, giro: 0, pitch: 0 };
const correr = (hz) => {
  const m = criarMissao();
  Object.assign(m.j, { x: 3.5, y: 6.5, a: 0 });
  m.guardas = []; m.cameras = [];
  for (let i = 0; i < hz; i++) atualizar(m, 1 / hz, { ...entrada, frente: 1 });
  return m.j.x;
};
describe('Estabilidade da missão', () => {
  it('mantém o deslocamento igual a 60 Hz e 120 Hz', () => {
    expect(correr(60)).toBeCloseTo(correr(120), 10);
    expect(correr(60)).toBeGreaterThan(5.4);
  });
  it('normaliza movimento diagonal sem aumentar a velocidade', () => {
    const a = criarMissao(), b = criarMissao();
    for (const m of [a,b]) { m.guardas = []; m.cameras = []; Object.assign(m.j,{x:8.5,y:5.5,a:0}); }
    atualizar(a, 1/120, {...entrada, frente:1});
    atualizar(b, 1/120, {...entrada, frente:1,lado:1});
    expect(Math.hypot(a.j.vx,a.j.vy)).toBeCloseTo(Math.hypot(b.j.vx,b.j.vy),10);
  });
  it('não atravessa parede nem com deslocamento grande', () => {
    const p = {x:1.5,y:13.5,vx:-100,vy:0};
    mover(p,-10,0);
    expect(p.x).toBeCloseTo(1.24,8);
    expect(solido(p.x,p.y)).toBe(false);
  });
  it('resolve sobreposição inicial dentro de uma parede', () => {
    const p = {x:.9,y:13.5,vx:1,vy:0}; mover(p,0,0);
    expect(p.x).toBeCloseTo(1.24,8);
    expect(solido(p.x,p.y)).toBe(false);
  });
  it('desliza pela parede ao mover em diagonal', () => {
    const p = {x:1.24,y:12.5,vx:-1,vy:1}; mover(p,-.3,.3);
    expect(p.x).toBeGreaterThanOrEqual(1.23999);
    expect(p.y).toBeGreaterThan(12.7);
  });
  it('ignora deltas inválidos e limita retorno de aba a 50 ms', () => {
    const m=criarMissao(); atualizar(m,NaN,entrada); expect(m.t).toBe(0);
    atualizar(m,2,entrada); expect(m.t).toBe(.05);
  });
  it('congela estado após game over', () => {
    const m=criarMissao(); m.fim={vitoria:false};
    atualizar(m,1/60,{...entrada,frente:1}); acao(m,'KeyQ');
    expect(m.t).toBe(0); expect(m.j.drone).toBe(null);
  });
  it('reinicia carga, bateria, iscas, alarme, hack e dados', () => {
    const m=criarMissao(); Object.assign(m.j,{carga:0,bateria:0,iscas:0,alarme:true,hack:true,dados:100});
    const novo=criarMissao();
    expect(novo.j).toMatchObject({carga:100,bateria:100,iscas:3,alarme:false,hack:false,dados:0,drone:null,x:PONTOS.S.x,y:PONTOS.S.y});
  });
  it('preserva o custo de 50 e desligamento de câmera por 15 segundos', () => {
    const m=criarMissao(); m.j.alvoHack=m.cameras[0]; acao(m,'Digit1');
    expect(m.j.carga).toBe(50); expect(m.cameras[0].off).toBe(15);
  });
  it('preserva punição de 15 pontos por erro de terminal', () => {
    const m=criarMissao(); terminalErro(m); expect(m.j.alerta).toBe(15);
  });
  it('preserva o blecaute de 20 segundos', () => {
    const m=criarMissao(); Object.assign(m.j,PONTOS.P); acao(m,'KeyE'); expect(m.j.escuro).toBe(20);
  });
  it('mantém rota navegável até o terminal e extração até a saída', () => {
    let p={...PONTOS.S};
    for(let i=0;i<100 && Math.hypot(p.x-PONTOS.T.x,p.y-PONTOS.T.y)>.6;i++) {p=proximoPasso(p,PONTOS.T);expect(solido(p.x,p.y)).toBe(false);}
    expect(p).toEqual(PONTOS.T);
    const m=criarMissao(); m.guardas=[];m.cameras=[]; terminalInvadido(m); Object.assign(m.j,PONTOS.D);
    for(let i=0;i<1200;i++) atualizar(m,1/120,entrada);
    expect(m.j.dados).toBe(100);Object.assign(m.j,PONTOS.X);atualizar(m,1/120,entrada);
    expect(m.fim?.vitoria).toBe(true);
  });
});

describe('Ronda perto do início', () => {
  it('nenhum guarda vê o jogador parado no ponto inicial por 90 s', () => {
    const m = criarMissao(); m.cameras = [];
    let viu = false;
    for (let i = 0; i < 90 * 60; i++) { atualizar(m, 1 / 60, entrada); if (m.guardas.some((g) => g.viu)) viu = true; }
    expect(viu).toBe(false);
    expect(m.fim).toBeNull();
  });
});

import { resultado } from '../src/simulacao.js';
describe('Tela final', () => {
  it('partida limpa e rápida recebe nota S com 1000 pontos ou mais perto', () => {
    const m = criarMissao(); m.t = 90; m.j.hacks = 0;
    const r = resultado(m, true);
    expect(r.nota).toBe('S'); expect(r.pontos).toBe(1000);
  });
  it('alarme e detecções derrubam a nota', () => {
    const m = criarMissao(); m.t = 300; Object.assign(m.j, { alarme: true, pico: 100, vistos: 3 });
    const r = resultado(m, true);
    expect(r.nota).toBe('D'); expect(r.alarme).toBe(true);
  });
  it('captura não dá pontos nem nota', () => {
    const r = resultado(criarMissao(), false);
    expect(r.pontos).toBe(0); expect(r.nota).toBe('—');
  });
  it('ser visto conta no relatório', () => {
    const m = criarMissao(); m.j.vistos = 2;
    expect(resultado(m).vistos).toBe(2);
  });
});

describe('Novo setor: manutenção, túnel e 2ª saída', () => {
  it('o terminal de manutenção libera a hatch de emergência', () => {
    const m = criarMissao(); Object.assign(m.j, PONTOS.M); acao(m, 'KeyE');
    expect(m.j.manutencao).toBe(true);
  });
  it('usar o terminal de novo não libera nada extra', () => {
    const m = criarMissao(); Object.assign(m.j, PONTOS.M); acao(m, 'KeyE'); acao(m, 'KeyE');
    expect(m.j.manutencao).toBe(true);
  });
  it('a 2ª saída só funciona com a hatch liberada', () => {
    const m = criarMissao(); m.guardas = []; m.cameras = []; m.j.dados = 100;
    Object.assign(m.j, PONTOS.Z); atualizar(m, 1 / 120, entrada);
    expect(m.fim).toBeNull();
    m.j.manutencao = true; atualizar(m, 1 / 120, entrada);
    expect(m.fim?.vitoria).toBe(true);
  });
  it('o relatório registra a saída usada', () => {
    const m = criarMissao(); m.guardas = []; m.cameras = []; m.j.dados = 100; m.j.manutencao = true;
    Object.assign(m.j, PONTOS.Z); atualizar(m, 1 / 120, entrada);
    expect(m.fim.resultado.saida).toBe('emergência');
  });
  it('o túnel liga o setor novo ao resto do mapa', () => {
    for (const k of ['M', 'Z']) {
      let p = { ...PONTOS.S };
      for (let i = 0; i < 200 && Math.hypot(p.x - PONTOS[k].x, p.y - PONTOS[k].y) > 0.6; i++) {
        p = proximoPasso(p, PONTOS[k]); expect(solido(p.x, p.y)).toBe(false);
      }
      expect(p).toEqual(PONTOS[k]);
    }
  });
  it('o novo setor tem ronda e câmera próprias', () => {
    const m = criarMissao(), noSetor = (o) => o.y > 16;
    expect(m.guardas.some(noSetor)).toBe(true);
    expect(m.cameras.some(noSetor)).toBe(true);
  });
});
