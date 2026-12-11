# Relatório Técnico — GHOST PROTOCOL v1.8.6 — fundo provisório

## Resultado
Imagem `ghostimg.jpg`, enviada pelo usuário, aplicada provisoriamente ao fundo do menu da exportação local e da página TanStack incluída no ZIP; nenhuma mecânica nova e nenhuma alteração da versão para v1.8.7. O preview Lovable não foi substituído nem publicado.

## Ordem das Atividades Executadas
1. Inspeção segura do ZIP, sem executar scripts de instalação importados; identificação do motor, dependências, testes e documentação.
2. Comparação do CHECKLIST recebido com simulação, combate, interface, acessibilidade, mapa e armazenamento local; preservação do histórico com indicação dos limites da evidência.
3. Confirmação do nome do projeto e registro das regras permanentes de entrega e desenvolvimento incremental.
4. Consolidação do CHECKLIST na raiz: visão em três linhas, concluídos versionados e seis pendências ordenadas por complexidade/risco.
5. Execução dos 86 testes originais em 11 arquivos: todos passaram. O teste da rota furtiva terminou a missão com dados=100, vistos=0, abates=0, nota S e 938 pontos.
6. Criação de entrada local separada (`index.html`, `src/local.js`, `src/local.css`, `vite.config.local.mjs`) e configuração `tests/vitest.local.mjs`; preservação de `src/game/` sem alterações.
7. Instalação sem scripts de ciclo de vida na cópia temporária; execução dos 86 testes novamente e compilação estática local bem-sucedida. Único aviso: arquivo JS acima de 500 kB.
8. Verificação no Chromium da versão estática: menu e entrada na missão em 1440×900, cena 3D visível, objetivos presentes, sem erros de página/requisições falhas. Em 390×844 foi capturado o menu, mas a espera excedeu o orçamento: verificação parcial.
9. Preparação de ZIP com código completo, pasta assets documentada, testes, checklist, instruções e este relatório; exclusão de metadados privados, dependências e saídas geradas.

## Conceitos Praticados
- Inspeção de arquivos e inventário de capacidades antes da execução.
- Documentação versionada e planejamento incremental por risco.
- Separação entre simulação JavaScript pura, renderização Three.js e interface DOM.
- Testes de regras e teste de missão completa com Vitest.
- Módulos ES, empacotamento Vite e fontes npm locais.
- WebGL e conferência visual automatizada por Playwright/Chromium.
- Reconhecimento das APIs já utilizadas: Web Audio, PointerLock e localStorage; não foram implementadas novamente.

## Justificativa da Lógica
- Manter a v1.8.6 evita anunciar tutorial ou sistemas ainda ausentes.
- Preservar o motor sem mudanças evita regressões de movimento, colisão, combate e pontuação durante uma entrega documental.
- Uma entrada Vite separada permite rodar a exportação local sem modificar a página TanStack nem duplicar regras de gameplay; a cópia Lovable conserva sua estrutura original.
- Testar regras sem DOM/Three.js reduz o custo e torna os resultados determinísticos; a conferência visual complementa, mas não substitui, esses testes.
- Separar histórico recebido de verificações desta entrega evita tratar auditorias antigas ou verificações em hardware como realizadas agora.
- A neutralização não letal precede descoberta de corpos; a descoberta precede comunicação coordenada, reduzindo dependências e risco de estados inconsistentes.
- A imagem enviada é provisória e utiliza a opção `fundoMenu` já existente: não é necessário alterar simulação, combate ou regras do motor.
- O JPEG é incluído no ZIP para execução local independente da CDN; no projeto, o recurso fica registrado por ponteiro Lovable Assets.

## Como Executar e Verificar
Na pasta extraída: `npm install --ignore-scripts`, depois `npm run dev:local`; abra http://127.0.0.1:5173. `npm run test:local` executa o motor e `npm run build:local` gera dist-local. Requer Node.js 22.12+ (ou Bun) e internet na primeira instalação; não há ajustes manuais de código ou credenciais.

GPU real, fluidez, som ouvido e teclado físico/PointerLock real não puderam ser validados aqui. No PC, inicie uma invasão, experimente movimentação e captura do mouse e compare as qualidades gráficas e o volume. A missão completa foi verificada pela simulação, não jogada inteira no navegador.

## Ainda Pendente
- Próximo sistema: tutorial contextual (v1.8.7 proposta), seguido pelas demais pendências do CHECKLIST.
- Importação do jogo para o preview/página Lovable não faz parte do pedido inicial de análise; não é declarada concluída.

## Revisão do Fundo — Ordem, Conceitos e Verificação
1. Inspeção da imagem enviada: corredor tecnológico com espaço escuro à esquerda para os textos; uso provisório autorizado pelo usuário.
2. Registro em Lovable Assets e inclusão do recurso local na montagem do ZIP, com o nome ghost-menu-fundo.jpg.
3. Configuração de `fundoMenu` nas duas entradas da exportação; preservação do enquadramento, contraste e estilos existentes.
4. Atualização de CHECKLIST, instruções e lista de pendências; o tutorial não foi iniciado nesta entrega.

Conceitos praticados: recursos estáticos, caminhos relativos à base Vite, configuração de interface sem modificar gameplay e separação entre armazenamento de mídia e exportação offline.

### Evidências desta revisão
- 86 testes do motor em 11 arquivos aprovados novamente; rota furtiva com nota S e 938 pontos.
- Versão estática gerada com sucesso; permanece apenas o aviso de JS acima de 500 kB.
- JPEG carregado em 1792×1008; menu conferido visualmente em 1440×900 e 390×844, com textos legíveis e sem erros de página. O enquadramento estreito recorta a cena; isso não declara suporte a gameplay móvel.
- Missão iniciada pelo botão com Enter: menu oculto e cenário 3D/objetivos presentes, sem erros de página. O clique de mouse automatizado excedeu o tempo de espera; PointerLock físico continua não validado.
