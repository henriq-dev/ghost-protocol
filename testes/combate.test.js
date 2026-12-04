import { describe, expect, it } from 'vitest';
import { criarMissao, atualizar, acao, COMBATE } from '../src/simulacao.js';

const parado = { frente: 0, lado: 0, corre: false, giro: 0, pitch: 0 };
// Jogador no corredor aberto (y 6.5) olhando para +x, com um guarda logo à frente
function cena(dx = 0.7) {
  const eventos = [];
  const m = criarMissao((t, d) => eventos.push([t, d]));
  m.cameras = [];
  Object.assign(m.j, { x: 3.5, y: 6.5, a: 0 });
  const g = m.guardas[0];
  m.guardas = [g];
  Object.assign(g, { x: 3.5 + dx, y: 6.5, a: Math.PI, rota: [[3.5 + dx, 6.5]], i: 0 });
  return { m, g, eventos };
}

describe('Combate', () => {
  it('ataque rápido tira HP; o 3º golpe do combo causa mais dano', () => {
    const { m, g } = cena();
    g.alvo = { x: 3.5, y: 6.5 };                       // guarda já alerta (sem bônus furtivo)
    acao(m, 'KeyF');
    expect(g.hp).toBe(100 - COMBATE.RAPIDO.dano);
    for (let i = 0; i < 2; i++) { for (let t = 0; t < COMBATE.RAPIDO.cd + 0.02; t += 0.02) atualizar(m, 0.02, parado); g.alvo = { x: 3.5, y: 6.5 }; acao(m, 'KeyF'); }
    expect(g.hp).toBeCloseTo(100 - COMBATE.RAPIDO.dano * (2 + COMBATE.COMBO_FINAL), 5);
  });
  it('respeita a recarga do ataque pesado', () => {
    const { m, g } = cena();
    g.alvo = { x: 3.5, y: 6.5 };
    acao(m, 'KeyR'); const hp = g.hp;
    acao(m, 'KeyR');
    expect(g.hp).toBe(hp);
    expect(g.atordoado).toBeGreaterThan(0);
  });
  it('guarda desprevenido sofre dano furtivo e cai com drop', () => {
    const { m, g, eventos } = cena();
    acao(m, 'KeyR');                                   // 60 x 3 = abate
    expect(g.morto).toBe(true);
    expect(m.j.combate.abates).toBe(1);
    expect(m.drops.length).toBe(1);
    expect(eventos.some(([t, d]) => t === 'golpe' && d.critico && d.morto)).toBe(true);
  });
  it('guarda abatido não vê nem captura o jogador', () => {
    const { m, g } = cena(0.4);
    g.morto = true;
    atualizar(m, 0.1, parado);
    expect(m.fim).toBe(null);
    expect(m.j.visto).toBe(false);
  });
  it('disparo acerta à distância e gasta carga; drop é coletado', () => {
    const { m, g } = cena(4);
    g.alvo = { x: 3.5, y: 6.5 };
    acao(m, 'KeyT');
    expect(g.hp).toBe(100 - COMBATE.DISPARO.dano);
    expect(m.j.carga).toBe(100 - COMBATE.DISPARO.carga);
    m.drops.push({ x: 3.6, y: 6.5, tipo: 'carga', t: 0 });
    atualizar(m, 0.01, parado);
    expect(m.drops.length).toBe(0);
  });
  it('guarda ferido abaixo do limite recua', () => {
    const { m, g } = cena();
    g.alvo = { x: 3.5, y: 6.5 }; g.hp = COMBATE.RECUO_HP + 5;
    acao(m, 'KeyF');
    expect(g.recuo).toBeGreaterThan(0);
    const d0 = g.x; for (let t = 0; t < 0.3; t += 0.02) atualizar(m, 0.02, parado);
    expect(g.x).toBeGreaterThan(d0);
  });
});
