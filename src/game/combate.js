// Âncora: regras de combate (ataques do jogador, dano, morte e drops dos guardas). Sem three.js nem DOM.
import { dist, giro, raio } from './mapa.js';

// Âncora: constantes de combate — ajuste aqui (dano, alcance em células, cone em radianos de meia-abertura, recarga em s)
export const COMBATE = {
  HP_GUARDA: 100,
  RAPIDO: { dano: 22, alcance: 1.1, cone: 0.7, cd: 0.32 },
  COMBO_JANELA: 0.9, COMBO_FINAL: 1.9,            // 3º golpe seguido dentro da janela causa dano x1.9
  PESADO: { dano: 60, alcance: 1.35, cone: 1.0, cd: 3.5, atordoa: 1.6, empurra: 0.45 },
  DISPARO: { dano: 40, alcance: 7, largura: 0.3, cd: 1.2, carga: 25 },
  EMP: { dano: 30, raio: 3, cd: 14, atordoa: 3.5, carga: 50 },
  FURTIVO: 3,                                       // multiplicador contra guarda desprevenido
  RECUO_HP: 30, RECUO_T: 2.5,                       // abaixo disso o guarda recua por RECUO_T s
  ALERTA_RAIO: 6,                                   // guardas que ouvem a luta
  ALERTA_GOLPE: 8,                                  // detecção somada a cada golpe que não abate
  FLASH: 0.18, COLETA: 0.55, DROP_CARGA: 40
};
export const ATAQUES = { KeyF: 'rapido', KeyR: 'pesado', KeyT: 'disparo', KeyB: 'emp' };

export function criarCombate() {
  return { cd: { rapido: 0, pesado: 0, disparo: 0, emp: 0 }, combo: 0, tCombo: 0, abates: 0, ultimo: null };
}
export const vivos = (m) => m.guardas.filter((g) => !g.morto);
const desprevenido = (m, g) => !m.j.alarme && !g.viu && !g.alvo && !(g.atordoado > 0);
const visivel = (j, g) => raio(j.x, j.y, Math.atan2(g.y - j.y, g.x - j.x)).d > dist(j, g) - 0.15;

function ferir(m, g, dano, opc = {}) {
  const { j, emitir } = m, c = j.combate;
  const critico = desprevenido(m, g);
  if (critico) dano *= COMBATE.FURTIVO;
  g.hp = Math.max(0, g.hp - dano); g.flash = COMBATE.FLASH;
  const morto = g.hp <= 0;
  if (morto) {
    g.morto = true; g.viu = false; g.alvo = null; g.tMorto = 0; g.atordoado = 0; g.recuo = 0;
    c.abates++;
    const tipo = j.iscas < 3 ? 'isca' : 'carga';
    m.drops.push({ x: g.x, y: g.y, tipo, t: 0 });
    // O barulho da queda chama quem estiver perto (exceto num abate furtivo)
    if (!critico) alertar(m, g, COMBATE.ALERTA_RAIO * 0.6);
  } else {
    g.alvo = { x: j.x, y: j.y }; g.espera = 3; g.ferido = true;
    if (opc.atordoa) g.atordoado = Math.max(g.atordoado, opc.atordoa);
    if (g.hp <= COMBATE.RECUO_HP) g.recuo = COMBATE.RECUO_T;
    if (opc.empurra) { const a = Math.atan2(g.y - j.y, g.x - j.x); m.mover(g, Math.cos(a) * opc.empurra, Math.sin(a) * opc.empurra, 0.2); }
    alertar(m, g, COMBATE.ALERTA_RAIO);
    if (!j.alarme) j.alerta = Math.min(100, j.alerta + COMBATE.ALERTA_GOLPE);
  }
  emitir('golpe', { x: g.x, y: g.y, dano: Math.round(dano), critico, morto, tipo: opc.tipo });
  return morto;
}
// Âncora: IA reage à luta — os guardas próximos correm até a posição do jogador
function alertar(m, origem, alcance) {
  m.guardas.forEach((o) => {
    if (o === origem || o.morto || dist(o, origem) > alcance) return;
    o.alvo = { x: m.j.x, y: m.j.y }; o.espera = 3; o.alertado = 1.2;
  });
}

// Âncora: ataques (rápido/combo, pesado, disparo de pulso, onda EMP)
export function atacar(m, tipo) {
  const { j, emitir } = m, c = j.combate;
  if (m.fim || j.drone || !COMBATE[tipo.toUpperCase()]) return false;
  if (c.cd[tipo] > 0) { emitir('recarga', tipo); return false; }
  const K = COMBATE[tipo.toUpperCase()];
  if (K.carga && j.carga < K.carga) { emitir('erro'); m.avisar(m, 'Cyberdeck sem carga para este ataque', 1.5); return false; }
  if (K.carga) j.carga -= K.carga;
  c.cd[tipo] = K.cd;
  const alvos = vivos(m);
  let acertos = 0;

  if (tipo === 'rapido' || tipo === 'pesado') {
    let mult = 1;
    if (tipo === 'rapido') {
      c.combo = c.tCombo > 0 ? (c.combo % 3) + 1 : 1; c.tCombo = COMBATE.COMBO_JANELA;
      if (c.combo === 3) mult = COMBATE.COMBO_FINAL;
    }
    const no = alvos.filter((g) => dist(j, g) < K.alcance && Math.abs(giro(Math.atan2(g.y - j.y, g.x - j.x) - j.a)) < K.cone && visivel(j, g))
      .sort((a, b) => dist(j, a) - dist(j, b));
    (tipo === 'rapido' ? no.slice(0, 1) : no).forEach((g) => { ferir(m, g, K.dano * mult, { tipo, atordoa: K.atordoa, empurra: K.empurra }); acertos++; });
  } else if (tipo === 'disparo') {
    const parede = Math.min(K.alcance, raio(j.x, j.y, j.a).d);
    const cx = Math.cos(j.a), cy = Math.sin(j.a);
    let melhor = null, ao = parede;
    alvos.forEach((g) => {
      const ox = g.x - j.x, oy = g.y - j.y, ao2 = ox * cx + oy * cy, lado = Math.abs(-ox * cy + oy * cx);
      if (ao2 > 0 && ao2 < ao && lado < K.largura) { melhor = g; ao = ao2; }
    });
    c.ultimo = { x: j.x + cx * ao, y: j.y + cy * ao };
    if (melhor) { ferir(m, melhor, K.dano, { tipo }); acertos++; }
  } else if (tipo === 'emp') {
    alvos.filter((g) => dist(j, g) < K.raio && visivel(j, g)).forEach((g) => { ferir(m, g, K.dano, { tipo, atordoa: K.atordoa }); acertos++; });
    m.ruido(m, j, K.raio + 1.5);
  }
  emitir('ataque', { tipo, combo: c.combo, acertos, ponto: c.ultimo, x: j.x, y: j.y });
  return true;
}

// Âncora: relógios de combate, guardas abatidos e coleta dos drops (chamado uma vez por passo)
export function atualizarCombate(m, dt) {
  const { j, emitir } = m, c = j.combate;
  for (const k in c.cd) c.cd[k] = Math.max(0, c.cd[k] - dt);
  c.tCombo = Math.max(0, c.tCombo - dt);
  if (!c.tCombo) c.combo = 0;
  m.guardas.forEach((g) => {
    g.flash = Math.max(0, g.flash - dt);
    g.alertado = Math.max(0, (g.alertado || 0) - dt);
    if (g.morto) g.tMorto += dt;
  });
  for (let i = m.drops.length - 1; i >= 0; i--) {
    const d = m.drops[i]; d.t += dt;
    if (j.drone || dist(j, d) > COMBATE.COLETA) continue;
    if (d.tipo === 'isca') j.iscas = Math.min(3, j.iscas + 1); else j.carga = Math.min(100, j.carga + COMBATE.DROP_CARGA);
    m.drops.splice(i, 1);
    m.avisar(m, d.tipo === 'isca' ? '+1 isca sonora' : `+${COMBATE.DROP_CARGA}% carga do cyberdeck`, 1.5);
    emitir('coleta', d);
  }
}
