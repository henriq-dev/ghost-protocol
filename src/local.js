import './local.css';
import { iniciarJogo } from './game/jogo.js';

const raiz = document.getElementById('jogo');
if (raiz) {
  const encerrar = iniciarJogo(raiz, { fundoMenu: new URL(`${import.meta.env.BASE_URL}assets/ghost-menu-fundo.jpg`, document.baseURI).href /* ÂNCORA: caminho absoluto, funciona em qualquer pasta */ });
  if (import.meta.hot) import.meta.hot.dispose(() => encerrar());
}
