// Âncora: suaviza o desenho entre dois passos da física (sem gráficos, para poder testar)
const SALTO = 0.5;   // acima disso é teletransporte (reinício): não suaviza

const lerp = (a, b, t) => a + (b - a) * t;
// Ângulo pelo caminho mais curto, para não dar a volta inteira ao cruzar 180°
const lerpAng = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

const moveis = (m) => [m.j, m.j.drone, ...m.guardas].filter(Boolean);
const CAMPOS = ['x', 'y', 'a', 'p', 'bob', 'alturaOlho'];
const copiar = (o) => Object.fromEntries(CAMPOS.filter((c) => Number.isFinite(o[c])).map((c) => [c, o[c]]));

// Foto das posições antes de um passo
export const fotografar = (m) => new Map(moveis(m).map((o) => [o, copiar(o)]));

// Aplica posições intermediárias, desenha e devolve os valores reais (a simulação não muda)
export function comInterpolacao(m, foto, alfa, desenhar) {
  const reais = [];
  for (const o of foto ? moveis(m) : []) {
    const ant = foto.get(o);
    if (!ant || Math.hypot(o.x - ant.x, o.y - ant.y) > SALTO) continue;
    const real = copiar(o); reais.push([o, real]);
    for (const c in ant) o[c] = (c === 'a' ? lerpAng : lerp)(ant[c], real[c], alfa);
  }
  try { desenhar(); } finally { reais.forEach(([o, real]) => Object.assign(o, real)); }
}
