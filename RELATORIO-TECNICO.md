# Relatório técnico — GHOST PROTOCOL v1.8.7

## Ordem das atividades executadas
1. Inspeção dos dois ZIPs e comparação com o preview. Ambos contêm v1.8.6 com remapeamento, não os sistemas mencionados como interrompidos.
2. Incorporação do remapeamento individual, restauração e atualização de teclas no HUD, preservando o motor JavaScript e a montagem TanStack.
3. Restauração da imagem presente no ZIP pelo armazenamento de assets da plataforma.
4. Implementação de regras puras para cinco etapas do tutorial e integração ao painel de objetivos.
5. Opção para desligar dicas e revisitar ao desligar/ligar; primeira vitória encerra a apresentação automática. Falha ou drone não marcam conclusão.
6. Correção do indicador de iscas: na dificuldade Fácil, cinco iscas não podem produzir repetição negativa na interface.
7. Execução dos 94 testes: todos passaram (93 do motor e 1 da página); sete novos casos do tutorial.
8. Chromium: menu, remapeamento E → I, início, movimento, agachar, terminal invadido repetindo a sequência real, dica de extração e desativação das dicas. Nenhum erro de página. A localização do terminal foi alcançada com teleporte de depuração.
9. Inspeção das imagens do menu, missão e pausa estreita; preparação de exportação local com fontes e JPEG incluídos, checklist e texto de continuação.

## Conceitos praticados
- Máquina de estados contextual, funções puras e testes determinísticos com Vitest.
- Separação da lógica de orientação e apresentação DOM.
- Tradução de teclas físicas, tratamento de conflitos e armazenamento local.
- Three.js, WebGL e teste de interação com Playwright.
- Empacotamento por módulos ES e entrada Vite separada para download local.

## Justificativa da lógica
O tutorial observa a missão sem alterar física, detecção ou pontuação. Prioriza progresso real para não prender quem pula uma dica; termina somente na vitória. A caixa integra os objetivos, sem cobrir mira e mapa. A tradução das teclas usa a mesma tabela do jogo para evitar instruções desatualizadas. Um sistema complexo por entrega mantém o risco controlado.

## Limites e próximos passos
Variedade por partida é a próxima tarefa, seguida por abate não letal, descoberta e comunicação. A rota furtiva completa passou em teste de simulação; não foi jogada inteira no navegador. GPU real, som pelo ouvido e captura em teclado/mouse físicos não foram medidos. A janela estreita foi conferida no menu de pausa, não como suporte a jogo móvel. Nenhuma publicação foi feita.

## Executar o ZIP
Node.js 22.12+; npm install --ignore-scripts; npm run dev:local; http://127.0.0.1:5173. npm run test:local executa testes do motor. npm run build:local gera dist-local. A primeira instalação requer internet; JPEG e fontes ficam locais depois. Não abrir index.html diretamente.
