// Âncora: planta do Setor 07 e do Nível de Manutenção (sem dependências: usado pela simulação e pela cena)
// # parede · K rack de servidores · S início · T terminal · P energia · D núcleo de dados · X saída
// M terminal de manutenção · Z saída de emergência (2ª saída)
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
  '########################.###########',
  '################.........###########',
  '####...............................#',
  '#####........#####.#######.........#',
  '#####.....#..##........###...#.....#',
  '#####........##.....#..###.....#..Z#',
  '#####...M....##........###.........#',
  '####################################'
];
export const LARG = PLANTA[0].length;
export const ALT = PLANTA.length;

// Feixes de laser: posição x e a célula y que atravessam
export const LASERS = [{ x: 8.5, y: 9 }, { x: 31.5, y: 6 }];

// Âncora: rondas fixas (a da ala oeste não desce até a linha 13, para não enxergar o ponto inicial)
export const ROTAS = [
  [[17.5, 6.5], [5.5, 6.5]],
  [[5.5, 9.5], [11.5, 9.5], [11.5, 13.5], [8.5, 13.5], [8.5, 11.5], [5.5, 11.5]],
  [[20.5, 3.5], [28.5, 3.5]],
  [[25.5, 10.5], [25.5, 14.5], [20.5, 14.5], [20.5, 10.5]],
  [[29.5, 11.5], [33.5, 11.5], [33.5, 6.5], [29.5, 6.5]],
  [[6.5, 17.5], [30.5, 17.5]],
  [[27.5, 21.5], [33.5, 21.5]]
];

// Âncora: câmeras de segurança (as duas primeiras caem com o hack do terminal de segurança)
export const CAMERAS = [
  { x: 26.1, y: 1.1, base: 0.8 }, { x: 24.9, y: 6.1, base: 2.9 }, { x: 10.9, y: 4.1, base: 2.5 },
  { x: 16.9, y: 9.1, base: 3.14 }, { x: 34.9, y: 11.9, base: -2.6 }, { x: 30.5, y: 18.5, base: 1.57 }
];

export const PONTOS = {};
PLANTA.forEach((linha, y) => [...linha].forEach((ch, x) => {
  if ('STPDXMZ'.includes(ch)) PONTOS[ch] = { x: x + 0.5, y: y + 0.5 };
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

// Número de passos na grade entre dois pontos (Infinity se não houver caminho)
export function passosAte(de, ate, max = 400) {
  let p = { x: de.x, y: de.y };
  for (let n = 0; n < max; n++) {
    if (Math.floor(p.x) === Math.floor(ate.x) && Math.floor(p.y) === Math.floor(ate.y)) return n;
    const q = proximoPasso(p, ate);
    if (q === p || (q.x === p.x && q.y === p.y)) return Infinity;
    p = q;
  }
  return Infinity;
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
