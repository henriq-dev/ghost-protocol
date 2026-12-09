// Âncora: brilho da Net-Vision — números puros (sem three.js) para o jogo e para os testes
// n vai de 0 (desligada) a 1 (ligada); a transição suave já vem de fx.net.
export const BRILHO_NET = { exposicao: -0.17, bloom: 0.05, limiar: 0.25 };

export function brilhoNet(n, base = { exposicao: 1.05, bloom: 0.6, limiar: 1.0 }) {
  const k = Math.min(1, Math.max(0, n || 0));
  return {
    exposicao: base.exposicao + BRILHO_NET.exposicao * k,   // menos exposição: o tom ciano não estoura
    bloom: base.bloom + BRILHO_NET.bloom * k,               // halo só um pouco mais forte que o normal
    limiar: base.limiar + BRILHO_NET.limiar * k,            // só o que é realmente forte (contornos) brilha
  };
}
