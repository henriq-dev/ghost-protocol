# Executar localmente

Requer Node.js 22.12 ou superior (ou Bun compatível) e navegador de PC com WebGL, teclado e mouse.

1. Extraia o ZIP e abra um terminal na pasta GHOST_PROTOCOL.
2. Execute `npm install --ignore-scripts` (ou `bun install --ignore-scripts`). A primeira instalação precisa de internet.
3. Execute `npm run dev:local` e abra http://127.0.0.1:5173.
4. Para os testes do motor: `npm run test:local`.
5. Para gerar a versão estática: `npm run build:local`. Sirva a pasta dist-local por HTTP; não abra index.html por file://.

Nenhuma edição de código, chave de API ou conta externa é necessária. O motor é o original da v1.8.6; apenas a entrada local foi adicionada. `npm run dev` preserva a execução TanStack original. As dependências, saídas geradas e metadados privados não estão no ZIP. Fontes e texturas não dependem de download durante o jogo após instalação. A imagem enviada foi incluída como fundo provisório do menu; o JPEG está no pacote e não exige acesso à CDN.

A entrada estática não substitui as rotas TanStack da cópia Lovable. Não foi solicitada importação no preview ou publicação nesta entrega.
