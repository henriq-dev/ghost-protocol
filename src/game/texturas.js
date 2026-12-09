// Âncora: texturas procedurais (canvas) — nada é baixado, tudo é gerado na inicialização
import * as THREE from 'three';

const novo = (w, h = w) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return [k, k.getContext('2d')]; };
function granular(g, w, h, forca) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * forca; d[i] += n; d[i + 1] += n; d[i + 2] += n * 1.15; }
  g.putImageData(img, 0, 0);
}
function tex(k, srgb = true, rep = null) {
  const t = new THREE.CanvasTexture(k);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (rep) t.repeat.set(rep[0], rep[1]);
  return t;
}
const neon = (g, cor, x, y, w, h, brilho = 12) => { g.save(); g.fillStyle = cor; g.shadowColor = cor; g.shadowBlur = brilho; g.fillRect(x, y, w, h); g.restore(); };

// Mapa de normais a partir de um canvas de altura (claro = alto): dá relevo real sob luz dinâmica
function normalDe(k, forca, rep = null) {
  const w = k.width, h = k.height, [ks, s] = novo(w, h), [kn, n] = novo(w, h);
  s.filter = 'blur(1.2px)'; s.drawImage(k, 0, 0);
  const a = s.getImageData(0, 0, w, h).data, img = n.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) {
    const yc = ((y + h - 1) % h) * w, yb = ((y + 1) % h) * w, yl = y * w;
    for (let x = 0; x < w; x++) {
      const dx = (a[(yl + (x + 1) % w) * 4] - a[(yl + (x + w - 1) % w) * 4]) / 255 * forca;
      const dy = (a[(yb + x) * 4] - a[(yc + x) * 4]) / 255 * forca;
      const inv = 1 / Math.hypot(dx, dy, 1), i = (yl + x) * 4;
      d[i] = (-dx * inv * 0.5 + 0.5) * 255; d[i + 1] = (dy * inv * 0.5 + 0.5) * 255; d[i + 2] = (inv * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }
  n.putImageData(img, 0, 0);
  return tex(kn, false, rep);
}
// Par cor + altura desenhado em coordenadas de 512 (S real pode ser maior)
function pintor(S) {
  const [k, g] = novo(S), [kb, b] = novo(S), e = S / 512;
  g.scale(e, e); b.scale(e, e);
  const cinza = (v) => `rgb(${v},${v},${v})`;
  return {
    k, g, kb, b,
    R(cor, alt, x, y, w, h) { g.fillStyle = cor; g.fillRect(x, y, w, h); if (alt != null) { b.fillStyle = cinza(alt); b.fillRect(x, y, w, h); } },
    C(cor, alt, x, y, r) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); b.fillStyle = cinza(alt); b.beginPath(); b.arc(x, y, r, 0, 7); b.fill(); },
    L(cor, alt, larg, x1, y1, x2, y2) { for (const [c, st] of [[g, cor], [b, cinza(alt)]]) { c.strokeStyle = st; c.lineWidth = larg; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); } }
  };
}

// Âncora: paredes — quatro variações por zona (0 corredores · 1 área técnica · 2 núcleo · 3 manutenção), com cor e relevo
const PAREDES = [
  { topo: '#55687f', meio: '#4a5c74', base: '#33425a', faixa: '#1b2533', painel: '#2c3a4e', aviso: '#d6a80a55', rotulo: 'S07 · CORREDOR', linhas: '#7dd3fc33' },
  { topo: '#4f6a6b', meio: '#40595c', base: '#2a3f43', faixa: '#16272a', painel: '#263a3d', aviso: '#e2e8f033', rotulo: 'S07 · TÉCNICA', linhas: '#39ff8833' },
  { topo: '#5a5682', meio: '#4a466f', base: '#302d52', faixa: '#1c1a33', painel: '#2d2a4a', aviso: '#ff2bd644', rotulo: 'S07 · NÚCLEO', linhas: '#c084fc44' },
  { topo: '#6d5a41', meio: '#5c4a35', base: '#3d2f22', faixa: '#241a11', painel: '#443526', aviso: '#fb923c66', rotulo: 'S07 · MANUTENÇÃO', linhas: '#fb923c44' }
];
export function texParede(variante = 0, S = 512) {
  const v = PAREDES[variante], p = pintor(S), { g, b, R, C, L } = p;
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, v.topo); gr.addColorStop(0.5, v.meio); gr.addColorStop(1, v.base);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  granular(g, S, S, 16);
  b.fillStyle = '#808080'; b.fillRect(0, 0, 512, 512);
  // Faixa superior e rodapé (salientes)
  R(v.faixa, 176, 0, 0, 512, 78); R(v.faixa, 176, 0, 448, 512, 64);
  R('#ffffff14', 200, 0, 76, 512, 3); R('#00000055', 90, 0, 444, 512, 4);
  g.fillStyle = '#ffffff2e'; g.font = 'bold 15px monospace'; g.fillText(v.rotulo, 24, 46);
  g.fillStyle = '#ffffff1a'; g.fillRect(24, 54, 120, 2);

  if (variante === 0) {
    // Painel rebaixado com grelha de ventilação e painel de acesso
    R(v.painel, 88, 28, 150, 456, 258);
    g.strokeStyle = '#0c131d'; g.lineWidth = 5; g.strokeRect(28, 150, 456, 258);
    g.strokeStyle = '#ffffff22'; g.lineWidth = 2; g.strokeRect(34, 156, 444, 246);
    for (let y = 176; y < 384; y += 16) { R('#0a1018', 32, 56, y, 150, 7); R('#ffffff18', 120, 56, y + 7, 150, 2); }
    R('#141d2b', 160, 270, 190, 180, 150); g.strokeStyle = '#6b83a3'; g.lineWidth = 2; g.strokeRect(270, 190, 180, 150);
    g.fillStyle = v.linhas; for (let i = 0; i < 6; i++) g.fillRect(286, 208 + i * 20, 60 + ((i * 37) % 90), 5);
    R('#0b111a', 70, 270, 356, 180, 26); for (let x = 280; x < 440; x += 20) C('#3a4a60', 190, x + 6, 369, 5);
  } else if (variante === 1) {
    // Chapa nervurada, eletroduto vertical com abraçadeiras e caixa de junção
    for (let y = 104; y < 430; y += 26) { R('#00000030', 70, 16, y, 480, 10); R('#ffffff14', 170, 16, y + 10, 480, 4); }
    R('#1a2b2e', 205, 372, 78, 54, 370); R('#ffffff1c', 230, 376, 78, 5, 370); R('#00000050', 150, 418, 78, 8, 370);
    for (const y of [120, 250, 380]) { R('#0c1618', 240, 364, y, 70, 14); C('#52676a', 255, 371, y + 7, 4); C('#52676a', 255, 427, y + 7, 4); }
    R('#16272a', 190, 70, 180, 190, 150); g.strokeStyle = '#789497'; g.lineWidth = 2; g.strokeRect(70, 180, 190, 150);
    R('#0a1416', 120, 84, 196, 162, 70); g.fillStyle = v.linhas; for (let i = 0; i < 4; i++) g.fillRect(94, 206 + i * 14, 50 + ((i * 53) % 90), 5);
    for (let i = 0; i < 4; i++) { R('#0a1416', 60, 90 + i * 40, 282, 26, 34); R('#ffffff22', 210, 98 + i * 40, 288, 10, 22); }
    g.fillStyle = '#fbbf2466'; g.font = 'bold 13px monospace'; g.fillText('⚡ 480V', 84, 350);
  } else {
    // Placas blindadas com travessas em X, parafusos sextavados e fenda de estado
    for (const x of [28, 262]) {
      R(v.painel, 150, x, 104, 222, 326);
      g.strokeStyle = '#0d0b1c'; g.lineWidth = 5; g.strokeRect(x, 104, 222, 326);
      g.strokeStyle = '#ffffff20'; g.lineWidth = 2; g.strokeRect(x + 7, 111, 208, 312);
      L('#1b1936', 200, 16, x + 14, 118, x + 208, 416); L('#1b1936', 200, 16, x + 208, 118, x + 14, 416);
      L('#ffffff14', 215, 3, x + 9, 122, x + 203, 420); L('#ffffff14', 215, 3, x + 203, 114, x + 9, 412);
      R('#0d0b1c', 60, x + 66, 246, 90, 42); R(v.linhas, null, x + 74, 262, 74, 10);
      [[18, 18], [204, 18], [18, 308], [204, 308], [111, 18], [111, 308]].forEach(([dx, dy]) => { C('#0d0b1c', 255, x + dx, 104 + dy, 8); C('#6a66a0', 235, x + dx, 104 + dy, 4); });
    }
  }
  // Juntas verticais e rebites
  R('#080d15', 16, 0, 0, 6, 512); R('#080d15', 16, 506, 0, 6, 512); g.fillStyle = '#ffffff1c'; g.fillRect(6, 0, 2, 512);
  [[46, 92], [466, 92], [256, 92], [46, 462], [466, 462], [256, 462]].forEach(([x, y]) => { C('#0b111a', 255, x, y, 7); g.fillStyle = '#ffffff33'; g.fillRect(x - 5, y - 2, 10, 2); });
  // Listras de aviso no rodapé
  g.fillStyle = v.aviso;
  for (let x = -20; x < 512; x += 44) { g.beginPath(); g.moveTo(x, 512); g.lineTo(x + 22, 478); g.lineTo(x + 40, 478); g.lineTo(x + 18, 512); g.fill(); }
  // Sujeira escorrida, manchas e arranhões (quebram a repetição)
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * 512, y = 78 + Math.random() * 120, h = 60 + Math.random() * 220, w = 3 + Math.random() * 12, e = g.createLinearGradient(0, y, 0, y + h);
    e.addColorStop(0, i % 4 === 0 ? '#5a2a0a38' : '#00000040'); e.addColorStop(1, '#00000000');
    g.fillStyle = e; g.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 6; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 30 + Math.random() * 70, e = g.createRadialGradient(x, y, 0, x, y, r);
    e.addColorStop(0, '#0000002c'); e.addColorStop(1, '#00000000'); g.fillStyle = e; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.strokeStyle = '#ffffff12'; g.lineWidth = 1; b.strokeStyle = '#606060'; b.lineWidth = 1;
  for (let i = 0; i < 50; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, x2 = x + Math.random() * 60 - 30, y2 = y + Math.random() * 14 - 7;
    for (const c of [g, b]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); }
  }
  return { mapa: tex(p.k), normal: normalDe(p.kb, 3.2 * S / 512) };
}
// Faixas neon da parede (uma versão normal e outra de alarme)
export function texParedeNeon(cor1, cor2) {
  const S = 512, [k, g] = novo(S);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  neon(g, cor1, 0, 92, S, 9, 18); neon(g, cor2, 0, 438, S, 5, 14);
  neon(g, cor1, 286, 316, 14, 6, 6); neon(g, cor2, 310, 316, 14, 6, 6);
  return tex(k);
}

// Piso: placas metálicas molhadas (rugosidade cria poças brilhantes; normais dão relevo às juntas e ao antiderrapante)
export function texPiso(rep, S = 512) {
  const e = S / 512, [k, g] = novo(S), [kr, r] = novo(S), [kh, a] = novo(S);
  g.fillStyle = '#2a3542'; g.fillRect(0, 0, S, S); granular(g, S, S, 14);
  g.scale(e, e); r.scale(e, e); a.scale(e, e);
  r.fillStyle = '#5a5a5a'; r.fillRect(0, 0, 512, 512);
  a.fillStyle = '#808080'; a.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, raio = 40 + Math.random() * 90, p = r.createRadialGradient(x, y, 0, x, y, raio);
    p.addColorStop(0, '#101010'); p.addColorStop(0.6, '#181818cc'); p.addColorStop(1, '#18181800');
    r.fillStyle = p; r.fillRect(x - raio, y - raio, raio * 2, raio * 2);
    const m = g.createRadialGradient(x, y, 0, x, y, raio);
    m.addColorStop(0, '#00000030'); m.addColorStop(1, '#00000000'); g.fillStyle = m; g.fillRect(x - raio, y - raio, raio * 2, raio * 2);
  }
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 256, y = (i >> 1) * 256;
    g.fillStyle = i % 3 ? '#00000022' : '#ffffff0a'; g.fillRect(x, y, 256, 256);
    g.strokeStyle = '#06090e'; g.lineWidth = 6; g.strokeRect(x, y, 256, 256);
    g.strokeStyle = '#ffffff14'; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, 246, 246);
    r.strokeStyle = '#c0c0c0'; r.lineWidth = 6; r.strokeRect(x, y, 256, 256);
    a.strokeStyle = '#202020'; a.lineWidth = 7; a.strokeRect(x, y, 256, 256);
    [[18, 18], [238, 18], [18, 238], [238, 238]].forEach(([c, d]) => {
      g.fillStyle = '#0a0f16'; g.beginPath(); g.arc(x + c, y + d, 5, 0, 7); g.fill();
      a.fillStyle = '#e8e8e8'; a.beginPath(); a.arc(x + c, y + d, 5, 0, 7); a.fill();
    });
  }
  // Placa antiderrapante (losangos em relevo) e grelha de drenagem
  g.strokeStyle = '#ffffff12'; g.lineWidth = 3; a.strokeStyle = '#d0d0d0'; a.lineWidth = 4;
  for (let x = 290; x < 480; x += 22) for (let y = 34; y < 224; y += 22) for (const c of [g, a]) { c.beginPath(); c.moveTo(x, y + 10); c.lineTo(x + 10, y); c.stroke(); }
  g.fillStyle = '#05080c'; a.fillStyle = '#181818'; r.fillStyle = '#d0d0d0';
  for (let y = 300; y < 470; y += 14) { g.fillRect(40, y, 170, 7); a.fillRect(40, y, 170, 7); r.fillRect(40, y, 170, 7); }
  g.strokeStyle = '#ffffff10'; g.lineWidth = 2; g.strokeRect(34, 294, 182, 180);
  // Guia tátil desbotada e arranhões
  g.fillStyle = '#d6a80a26'; for (let x = 270; x < 500; x += 34) g.fillRect(x, 372, 20, 8);
  g.strokeStyle = '#ffffff0d'; g.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const x = Math.random() * 512, y = Math.random() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 80 - 40, y + Math.random() * 80 - 40); g.stroke(); }
  return { mapa: tex(k, true, rep), rugosidade: tex(kr, false, rep), normal: normalDe(kh, 2.6 * e, rep) };
}

export function texTeto(rep) {
  const S = 512, [k, g] = novo(S);
  g.fillStyle = '#1b2430'; g.fillRect(0, 0, S, S); granular(g, S, S, 10);
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 256, y = (i >> 1) * 256;
    g.strokeStyle = '#05080d'; g.lineWidth = 8; g.strokeRect(x, y, 256, 256);
    g.strokeStyle = '#ffffff12'; g.lineWidth = 2; g.strokeRect(x + 8, y + 8, 240, 240);
    if (i === 1 || i === 2) for (let v = 60; v < 200; v += 14) { g.fillStyle = '#080c12'; g.fillRect(x + 60, y + v, 136, 6); }
    else { g.fillStyle = '#131a24'; g.fillRect(x + 100, y + 20, 56, 216); g.fillStyle = '#2a3646'; g.fillRect(x + 110, y + 20, 8, 216); g.fillRect(x + 138, y + 20, 8, 216); }
  }
  return tex(k, true, rep);
}

// Rack de servidores + LEDs (a grade de LEDs é periódica para poder "piscar" deslocando a textura)
export function texRack() {
  const W = 256, H = 512, [k, g] = novo(W, H), [ke, e] = novo(W, H), [kh, a] = novo(W, H);
  a.fillStyle = '#606060'; a.fillRect(0, 0, W, H);
  g.fillStyle = '#141b26'; g.fillRect(0, 0, W, H); granular(g, W, H, 10);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  for (let y = 12; y < H - 20; y += 32) {
    g.fillStyle = '#232f40'; g.fillRect(12, y, 232, 26);
    g.fillStyle = '#3b4c64'; g.fillRect(12, y, 232, 2);
    g.fillStyle = '#070b11'; for (let x = 20; x < 150; x += 7) g.fillRect(x, y + 7, 4, 14);
    a.fillStyle = '#c0c0c0'; a.fillRect(12, y, 232, 26); a.fillStyle = '#404040'; for (let x = 20; x < 150; x += 7) a.fillRect(x, y + 7, 4, 14);
    for (let c = 10; c < 15; c++) if (Math.random() < 0.75) neon(e, ['#39ff88', '#39ff88', '#ffd60a', '#22d3ee'][Math.floor(Math.random() * 4)], c * 16 + 4, y + 10, 7, 6, 8);
  }
  g.fillStyle = '#070a10'; g.fillRect(0, 0, 8, H); g.fillRect(W - 8, 0, 8, H);
  neon(e, '#22d3ee', 0, 4, W, 4, 8);
  return { mapa: tex(k), neon: tex(ke), normal: normalDe(kh, 2.5) };
}

// Tela de console animada: código rolando, gráfico pulsando e estado (normal · ok · alarme · apagado)
export function criarTelaConsole(cor, titulo) {
  const [k, g] = novo(256, 160), t = tex(k);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const linhas = Array.from({ length: 32 }, (_, i) => ({ w: 26 + ((i * 53 + titulo.length * 17) % 120), recuo: (i % 4) * 8, marca: i % 5 === 0 }));
  return {
    textura: t,
    desenhar(tempo, modo) {
      const c = modo === 'alarme' ? '#ff3048' : modo === 'ok' ? '#39ff88' : cor;
      g.globalAlpha = 1; g.fillStyle = '#020a10'; g.fillRect(0, 0, 256, 160);
      if (modo === 'apagado') {
        g.fillStyle = '#fb923c'; g.globalAlpha = Math.floor(tempo * 2) % 2 ? 0.5 : 0.2; g.font = 'bold 20px monospace';
        g.fillText('SEM ENERGIA', 62, 86); g.globalAlpha = 1; t.needsUpdate = true; return;
      }
      g.fillStyle = c; g.font = 'bold 18px monospace'; g.fillText('> ' + titulo + (Math.floor(tempo * 2) % 2 ? '_' : ''), 12, 26);
      g.globalAlpha = 0.85; g.fillRect(12, 34, 232, 2);
      // Código rolando
      const rol = tempo * 3, ini = Math.floor(rol), frac = rol - ini;
      g.save(); g.beginPath(); g.rect(8, 40, 160, 88); g.clip();
      for (let i = 0; i < 8; i++) {
        const l = linhas[(i + ini) % linhas.length], y = 44 + (i - frac) * 13;
        g.globalAlpha = 0.3 + ((i + ini) % 3) * 0.2; g.fillRect(12 + l.recuo, y, l.w, 5);
        if (l.marca) { g.globalAlpha = 1; g.fillRect(12 + l.recuo + l.w + 6, y, 8, 5); }
      }
      g.restore();
      // Gráfico de barras
      for (let i = 0; i < 6; i++) {
        const h = 12 + 60 * (0.5 + 0.5 * Math.sin(tempo * (1.3 + i * 0.37) + i * 1.9));
        g.globalAlpha = 0.25; g.fillRect(178 + i * 11, 48, 8, 76); g.globalAlpha = 0.9; g.fillRect(178 + i * 11, 124 - h, 8, h);
      }
      g.globalAlpha = 1; g.font = 'bold 13px monospace';
      g.fillText(modo === 'ok' ? 'ACESSO CONCEDIDO' : modo === 'alarme' ? '!! INTRUSO DETECTADO' : 'MONITORANDO ' + '.'.repeat(1 + Math.floor(tempo * 2) % 3), 12, 148);
      g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(2, 2, 252, 156);
      t.needsUpdate = true;
    }
  };
}

// Letreiro holográfico (fundo transparente)
export function texLetreiro(texto, cor, moldura = true) {
  const [k, g] = novo(512, 128);
  g.font = '900 58px Orbitron, Rajdhani, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let tam = 58; while (g.measureText(texto).width > 450 && tam > 20) { tam -= 4; g.font = `900 ${tam}px Orbitron, Rajdhani, "Arial Black", sans-serif`; }
  g.shadowColor = cor; g.shadowBlur = 16; g.fillStyle = cor; g.fillText(texto, 256, 66);
  g.shadowBlur = 0; g.fillStyle = '#ffffffcc'; g.fillText(texto, 256, 66);
  if (moldura) { g.strokeStyle = cor; g.lineWidth = 4; g.shadowColor = cor; g.shadowBlur = 10; g.strokeRect(10, 10, 492, 108); g.fillStyle = cor; g.fillRect(10, 10, 26, 8); g.fillRect(476, 110, 26, 8); }
  const t = tex(k); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// Brilho radial (poças de luz no piso, halos)
export function texBrilho() {
  const [k, g] = novo(128);
  const p = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  p.addColorStop(0, '#ffffffff'); p.addColorStop(0.35, '#ffffff66'); p.addColorStop(1, '#ffffff00');
  g.fillStyle = p; g.fillRect(0, 0, 128, 128);
  const t = tex(k); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// Tela do cyberdeck na mão do jogador (redesenhada algumas vezes por segundo)
export function criarTelaDeck() {
  const [k, g] = novo(256, 160), t = tex(k);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  let ultima = '';
  return {
    textura: t,
    desenhar(linhas, carga, cor) {
      const chave = linhas.join('|') + Math.round(carga / 4) + cor;
      if (chave === ultima) return;
      ultima = chave;
      g.fillStyle = '#01141c'; g.fillRect(0, 0, 256, 160);
      g.fillStyle = cor; g.font = 'bold 20px monospace';
      linhas.forEach((l, i) => g.fillText(l, 12, 28 + i * 26));
      g.globalAlpha = 0.3; g.fillRect(12, 132, 232, 14); g.globalAlpha = 1; g.fillRect(12, 132, 232 * carga / 100, 14);
      g.strokeStyle = cor; g.lineWidth = 3; g.strokeRect(2, 2, 252, 156);
      t.needsUpdate = true;
    }
  };
}
