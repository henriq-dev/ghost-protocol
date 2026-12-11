import { describe, it, expect } from 'vitest';
import { criarMissao } from '../simulacao.js';
import { PONTOS } from '../mapa.js';
import { criarTutorial, etapaTutorial, textoTutorial } from '../tutorial.js';

const cena = () => { const m = criarMissao(); return { m, t: criarTutorial(m.j) }; };
describe('tutorial contextual da primeira missão', () => {
  it('começa no movimento e avança após andar 0,8 célula', () => {
    const { m, t } = cena();
    expect(etapaTutorial(t, m)).toBe('movimento');
    m.j.x += 0.79; expect(etapaTutorial(t, m)).toBe('movimento');
    m.j.x += 0.02; expect(etapaTutorial(t, m)).toBe('furtividade');
  });
  it('agachar conclui furtividade e orienta o terminal', () => {
    const { m, t } = cena(); m.j.x += 1; m.j.agachado = true;
    expect(etapaTutorial(t, m)).toBe('terminal');
    m.j.agachado = false; expect(etapaTutorial(t, m)).toBe('terminal');
  });
  it('chegar ao terminal prioriza interação mesmo sem seguir as dicas', () => {
    const { m, t } = cena(); Object.assign(m.j, PONTOS.T);
    expect(etapaTutorial(t, m)).toBe('terminal');
  });
  it('terminal invadido orienta extração; dados em 100 orientam saída', () => {
    const { m, t } = cena(); m.j.hack = true;
    expect(etapaTutorial(t, m)).toBe('extracao');
    m.j.dados = 99; expect(etapaTutorial(t, m)).toBe('extracao');
    m.j.dados = 100; expect(etapaTutorial(t, m)).toBe('saida');
  });
  it('vitória conclui tutorial; derrota não impede nova tentativa', () => {
    const { m, t } = cena(); m.fim = { vitoria: false };
    expect(etapaTutorial(t, m)).toBe(null); expect(t.concluido).toBe(false);
    m.fim = { vitoria: true }; expect(etapaTutorial(t, m)).toBe(null); expect(t.concluido).toBe(true);
    expect(etapaTutorial(criarTutorial(m.j, true), criarMissao())).toBe(null);
  });
  it('drone oculta dicas sem concluir tutorial', () => {
    const { m, t } = cena(); m.j.drone = { x: 1, y: 1 };
    expect(etapaTutorial(t, m)).toBe(null); expect(t.concluido).toBe(false);
  });
  it('instruções usam a tecla personalizada e o layout escolhido', () => {
    expect(textoTutorial('terminal', { layout: 'wasd', teclasPers: { KeyE: 'KeyI' } })).toContain('Use I');
    expect(textoTutorial('movimento', { layout: 'zqsd', teclasPers: {} })).toContain('Z / Q / S / D');
  });
});
