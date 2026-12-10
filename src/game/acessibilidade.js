// Âncora: acessibilidade — "Reduzir flashes e tremor" escala os efeitos fortes de tela
export const FATOR_REDUZIDO = 0.2;

/** Fator aplicado a glitch, tremor, pulso, impacto e piscar do alarme. */
export function fatorEfeitos(aj) { return aj && aj.reduzirFx ? FATOR_REDUZIDO : 1; }

/** Cópia dos efeitos para desenhar; o estado original continua intacto. */
export function efeitosVisiveis(fx, aj) {
  const f = fatorEfeitos(aj);
  return { ...fx, tremor: fx.tremor * f, glitch: fx.glitch * f, pulso: fx.pulso * f, impacto: fx.impacto * f };
}

// Âncora: layout de teclas — traduz a tecla física para a tecla padrão (WASD) antes do jogo
export const LAYOUTS = {
  wasd: {},
  zqsd: { KeyZ: 'KeyW', KeyQ: 'KeyA', KeyW: 'KeyZ', KeyA: 'KeyQ' },
  esdf: { KeyE: 'KeyW', KeyS: 'KeyA', KeyD: 'KeyS', KeyF: 'KeyD', KeyW: 'KeyE', KeyA: 'KeyF' },
};
export function traduzirTecla(code, layout) { const t = LAYOUTS[layout] || LAYOUTS.wasd; return t[code] || code; }
