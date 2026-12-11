// Âncora: tutorial contextual — regras puras, sem DOM nem Three.js.
import { dist, PONTOS } from './mapa.js';
import { teclaDaAcao, nomeTecla } from './acessibilidade.js';

export function criarTutorial(j, concluido = false) {
  return { origem: { x: j.x, y: j.y }, moveu: false, agachou: false, concluido };
}

export function etapaTutorial(t, m) {
  const { j } = m;
  if (t.concluido) return null;
  if (m.fim?.vitoria) { t.concluido = true; return null; }
  if (m.fim || j.drone) return null;
  if (j.dados >= 100) return 'saida';
  if (j.hack) return 'extracao';
  if (dist(j, PONTOS.T) < 1.2) return 'terminal';
  if (dist(j, t.origem) >= 0.8) t.moveu = true;
  if (j.agachado) t.agachou = true;
  if (!t.moveu) return 'movimento';
  return t.agachou ? 'terminal' : 'furtividade';
}

export function textoTutorial(etapa, aj) {
  const k = (a) => nomeTecla(teclaDaAcao(a, aj.layout, aj.teclasPers));
  const textos = {
    movimento: `Mova-se com ${['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(k).join(' / ')}. Observe o corredor com o mouse.`,
    furtividade: `Agache com ${k('KeyC')} para fazer menos ruído e passar sob os lasers. Evite a visão dos guardas.`,
    terminal: `Siga a rota no mapa (${k('KeyN')}) até T. Use ${k('KeyE')} no terminal e repita a sequência de 1 a 4.`,
    extracao: 'Vá até a estrela no núcleo e permaneça lá até copiar 100% do arquivo.',
    saida: `Arquivo copiado. Siga a rota no mapa (${k('KeyN')}) até a saída. A hatch exige o terminal de manutenção.`,
  };
  return textos[etapa] || '';
}
