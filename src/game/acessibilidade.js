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

// Âncora: remapear teclas — cada ação pode ganhar uma tecla própria, por cima do layout escolhido
// O nome da ação é a tecla padrão dela (a mesma que o resto do jogo já entende).
export const ACOES = [
  ['KeyW', 'Andar para frente'], ['KeyA', 'Andar para a esquerda'], ['KeyS', 'Andar para trás'], ['KeyD', 'Andar para a direita'],
  ['ShiftLeft', 'Correr'], ['KeyC', 'Agachar'], ['KeyE', 'Interagir'], ['KeyV', 'Net-Vision'], ['KeyQ', 'Drone'], ['KeyG', 'Isca sonora'],
  ['KeyF', 'Golpe rápido'], ['KeyR', 'Golpe pesado'], ['KeyT', 'Disparo de pulso'], ['KeyB', 'Onda EMP'],
  ['KeyN', 'Mapa'], ['KeyM', 'Som'], ['KeyP', 'Pausa'],
];
const IDS = ACOES.map((a) => a[0]);
// Teclas com função fixa no jogo ou no navegador: não podem ser escolhidas
const RESERVADA = /^(Escape|Enter|Tab|Digit[1-4]|Arrow\w+|F\d+|Meta\w+|OS\w+|ContextMenu)$/;
export function teclaReservada(code) { return !code || RESERVADA.test(code); }
const fisica = (code) => (code === 'ShiftRight' ? 'ShiftLeft' : code);   // os dois Shift valem como um

/** Tecla física que dispara a ação: a personalizada, senão a do layout. */
export function teclaDaAcao(acao, layout, pers) {
  if (pers && pers[acao]) return pers[acao];
  const t = LAYOUTS[layout] || LAYOUTS.wasd;
  return Object.keys(t).find((p) => t[p] === acao) || acao;
}
export function teclasAtuais(layout, pers) { return Object.fromEntries(IDS.map((a) => [a, teclaDaAcao(a, layout, pers)])); }

/** Tecla física → tecla padrão que o jogo entende. Uma tecla que perdeu a ação devolve '' (não faz nada). */
export function traduzirTecla(code, layout, pers) {
  const c = fisica(code), at = teclasAtuais(layout, pers);
  const acao = IDS.find((a) => at[a] === c);
  if (acao) return acao;
  return IDS.includes(c) ? '' : code;
}

/** Nova tabela personalizada. Se a tecla já era de outra ação, as duas trocam de lugar (nunca há tecla repetida). */
export function remapear(pers, layout, acao, tecla) {
  const atual = pers || {}, nova = fisica(tecla);
  if (!IDS.includes(acao) || teclaReservada(nova)) return atual;
  const at = teclasAtuais(layout, atual), antiga = at[acao];
  if (antiga === nova) return atual;
  const dona = IDS.find((a) => at[a] === nova);
  const r = { ...atual, [acao]: nova };
  if (dona) r[dona] = antiga;
  for (const a of Object.keys(r)) if (r[a] === teclaDaAcao(a, layout, null)) delete r[a];   // igual ao layout: não precisa guardar
  return r;
}

/** Confere a tabela lida do navegador; qualquer coisa estranha ou repetida volta ao padrão. */
export function limparPers(pers, layout) {
  if (!pers || typeof pers !== 'object' || Array.isArray(pers)) return {};
  const r = {};
  for (const a of IDS) {
    const v = pers[a];
    if (v === undefined) continue;
    if (typeof v !== 'string' || teclaReservada(v)) return {};
    r[a] = fisica(v);
  }
  const usadas = Object.values(teclasAtuais(layout, r));
  return new Set(usadas).size === usadas.length ? r : {};
}

const NOMES = { ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl Dir.', AltLeft: 'Alt', AltRight: 'Alt Dir.', Space: 'Espaço', Backspace: 'Apagar', CapsLock: 'Caps', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', IntlBackslash: '\\', Escape: 'Esc' };
/** Nome curto da tecla para mostrar na tela. */
export function nomeTecla(code) {
  if (NOMES[code]) return NOMES[code];
  const m = /^(Key|Digit|Numpad)(.+)$/.exec(code || '');
  if (m) return m[1] === 'Numpad' ? `Num ${m[2]}` : m[2];
  return code || '?';
}
