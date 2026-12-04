// Âncora: planta do Setor 07 e geometria da grade (sem dependências: usado pela simulação e pela cena)
// # parede · K rack de servidores · S início · T terminal · P energia · D núcleo de dados · X saída
export const PLANTA = [
  '#########################KKKKKK#####',
  '##########################..T.######',
  '##########################....######',
  '####################..........######',
  '###..#..P..###...###.##.#.###.######',
  '###..#.....###...#...##.#.###.#....#',
  '#..................................#',
  '#...#.#####.#.###.#....KK.#######..#',
  '##.##.#####.#.###....D.KK.#######..#',
  '#......................KK.#######..#',
  '#..##.#####.#.#...#K........#####.X#',
  '#..##.......#.#...##..###.#........#',
  '#..##.......#.###.##..###.#.########',
  '#S................##..###.#.########',
  '#..#####..##########........########',
  '####################################'
];
export const LARG = PLANTA[0].length;
export const ALT = PLANTA.length;

// Feixes de laser: posição x e a célula y que atravessam
export const LASERS = [{ x: 8.5, y: 9 }, { x: 31.5, y: 6 }];

export const PONTOS = {};
PLANTA.forEach((linha, y) => [...linha].forEach((ch, x) => {
  if ('STPDX'.includes(ch)) PONTOS[ch] = { x: x + 0.5, y: y + 0.5 };
}));

export const celula = (x, y) => (PLANTA[Math.floor(y)] || '')[Math.floor(x)] || '#';
export const solido = (x, y) => { const k = celula(x, y); return k === '#' || k === 'K'; };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const giro = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

// Raio pela grade (DDA): distância até a primeira parede
export function raio(x, y, a) {
  const dx = Math.cos(a) || 1e-9, dy = Math.sin(a) || 1e-9;
  let mx = Math.floor(x), my = Math.floor(y);
  const sx = Math.sign(dx), sy = Math.sign(dy);
  const px = Math.abs(1 / dx), py = Math.abs(1 / dy);
  let tx = (dx > 0 ? mx + 1 - x : x - mx) * px, ty = (dy > 0 ? my + 1 - y : y - my) * py, d = 0;
  do {
    if (tx < ty) { d = tx; tx += px; mx += sx; }
    else { d = ty; ty += py; my += sy; }
  } while (!solido(mx, my));
  return { d, tipo: celula(mx, my) };
}

export function enxerga(de, para, alcance, meio) {
  const d = dist(de, para), a = Math.atan2(para.y - de.y, para.x - de.x);
  return d < alcance && Math.abs(giro(a - de.a)) < meio && raio(de.x, de.y, a).d > d;
}

// Busca em largura (BFS): próximo passo de um ponto até outro
const rotas = new Map();
export function proximoPasso(de, ate) {
  const destino = `${Math.floor(ate.x)},${Math.floor(ate.y)}`;
  let campo = rotas.get(destino);
  if (!campo) {
    campo = new Int32Array(LARG * ALT).fill(-1);
    const x = Math.floor(ate.x), y = Math.floor(ate.y), fim = y * LARG + x;
    if (solido(x, y)) return de;
    const fila = [fim]; campo[fim] = fim;
    for (let i = 0; i < fila.length; i++) {
      const id = fila[i], cx = id % LARG, cy = Math.floor(id / LARG);
      for (const [nx, ny] of [[cx+1,cy],[cx-1,cy],[cx,cy+1],[cx,cy-1]]) {
        const n = ny * LARG + nx;
        if (!solido(nx,ny) && campo[n] === -1) { campo[n] = id; fila.push(n); }
      }
    }
    if (rotas.size >= 48) rotas.delete(rotas.keys().next().value);
    rotas.set(destino, campo);
  }
  const atual = Math.floor(de.y) * LARG + Math.floor(de.x), n = campo[atual];
  return n < 0 || n === undefined ? de : n === atual ? ate : { x: n % LARG + 0.5, y: Math.floor(n / LARG) + 0.5 };
}
