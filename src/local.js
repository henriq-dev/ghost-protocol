import './local.css';
import { iniciarJogo } from './game/jogo.js';

const raiz = document.getElementById('jogo');
if (raiz) {
  const encerrar = iniciarJogo(raiz, { fundoMenu: `${import.meta.env.BASE_URL}assets/ghost-menu-fundo.jpg` });
  if (import.meta.hot) import.meta.hot.dispose(() => encerrar());
}
