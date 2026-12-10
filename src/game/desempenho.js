// Âncora: regras de desempenho (sem gráficos, para poder testar)
export const RES = { MIN: 0.6, MAX: 1, DESCE: 0.1, SOBE: 0.05, JANELA: 2 };

// Resolução dinâmica: lento → menos pixels; com folga → nitidez volta aos poucos
export function ajustarEscala(escala, fps, limite = 0) {
  const alvo = limite || 60;
  let nova = escala;
  if (fps < alvo * 0.75) nova -= RES.DESCE;
  else if (fps > alvo * 0.95) nova += RES.SOBE;
  return Math.round(Math.max(RES.MIN, Math.min(RES.MAX, nova)) * 100) / 100;
}

// Limite de FPS: devolve null para pular o quadro, ou o horário do próximo
export function proximoQuadro(agora, previsto, limite) {
  if (!limite) return agora;
  if (agora < previsto - 1) return null;                  // 1 ms de tolerância do relógio
  const intervalo = 1000 / limite, seguinte = previsto + intervalo;
  return seguinte > agora ? seguinte : agora + intervalo;  // atrasou muito: não tenta compensar
}

// Fora da partida (menu inicial, pausa, tela final) o fundo não precisa de mais que 30 FPS:
// economiza GPU e bateria. Durante a partida vale o limite escolhido pelo jogador.
export const FPS_MENU = 30;
export function limiteEfetivo(limite, emMenu) {
  if (!emMenu) return limite;
  return limite ? Math.min(limite, FPS_MENU) : FPS_MENU;
}

// Reflexo do piso: acompanha o tamanho da tela, o fator da qualidade e a resolução dinâmica
// (se a resolução cai para ganhar FPS, o reflexo também cai). Nunca menor que 2×2.
export function tamanhoReflexo(w, h, fator, escala = 1) {
  const k = Math.max(0, fator) * Math.max(RES.MIN, Math.min(RES.MAX, escala));
  return { w: Math.max(2, Math.floor(w * k)), h: Math.max(2, Math.floor(h * k)) };
}

// Relógio da física: passo fixo de 1/120 s. O quadro mais longo aceito é 0,1 s, então até
// 10 FPS o jogo anda em tempo real (antes 0,05 s: abaixo de 20 FPS tudo ficava em câmera lenta).
// A colisão roda em cada passo de 1/120 s, por isso um quadro longo não faz atravessar paredes.
// Travadas maiores (troca de aba, carregamento) são descartadas em vez de virar um salto.
export const PASSO = 1 / 120, DT_MAX = 0.1, PASSOS_MAX = Math.ceil(DT_MAX / PASSO);
export function avancarRelogio(acumulado, real) {
  const dt = Math.min(Math.max(0, real), DT_MAX);
  const total = acumulado + dt;
  const passos = Math.min(PASSOS_MAX, Math.floor((total + 1e-9) / PASSO));
  const sobra = Math.min(PASSO - 1e-9, Math.max(0, total - passos * PASSO));
  return { dt, passos, sobra };
}
