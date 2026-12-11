# CHECKLIST — GHOST PROTOCOL

## 1. Visão Rápida do Projeto
**Jogo:** furtividade cyberpunk 3D em primeira pessoa, para PC: invadir o terminal, extrair o Arquivo Fantasma e escapar da NEXUS.
**Stack:** HTML5, CSS3, JavaScript modular e Three.js; Web Audio API, PointerLock e localStorage; página original em React/TanStack Start com Vite; testes em Vitest.
**Versão atual:** v1.8.6 — revisão do fundo provisório do menu, sem novas mecânicas; 86 testes do motor preservados.

## 2. Concluído (`[x]`)

As versões abaixo preservam a cronologia do CHECKLIST recebido. A inspeção confirma os sistemas no código atual; não reconstrói nem verifica retrospectivamente cada versão antiga.

- [x] Planta do setor, colisão em grade, linha de visão e navegação BFS com cache *(v1.0)*.
- [x] Cenário 3D com relevo, paredes por zona, vigas, tubulação e texturas procedurais *(v1.0)*.
- [x] Oclusão de ambiente e telas de console animadas que reagem ao alarme *(v1.0)*.
- [x] Simulação em passo fixo de 1/120 s, controle do delta e colisão deslizante *(v1.0)*.
- [x] Descarte de recursos 3D, limite de 40 vozes de áudio e pausa ao perder foco *(v1.0)*.
- [x] Tela final com nota S–D, pontos, estatísticas e recorde local *(v1.1)*.
- [x] Setor de Manutenção, túnel, terminal M e segunda saída de emergência *(v1.1)*.
- [x] Combate com golpe rápido e combo, golpe pesado, pulso e EMP *(v1.3)*.
- [x] Qualidades Desempenho, Alta e Ultra e contador de FPS *(v1.3–v1.7)*.
- [x] Net-Vision, drone, iscas sonoras e hacks BREACH, HIJACK e OVERLOAD de câmeras *(até v1.7)*.
- [x] Pontuação que favorece furtividade em relação ao combate e estilos de partida *(v1.7.1)*.
- [x] Qualquer abate impede nota S e limita a avaliação máxima a A, com teste *(v1.7.2)*.
- [x] Rota após a extração escolhe a saída acessível mais próxima, com testes *(v1.7.2)*.
- [x] Liberação da saída de emergência identificada como objetivo opcional *(v1.7.2)*.
- [x] Padronização dos textos de versão e correções do LEIA-ME registradas no histórico *(v1.7.2)*.
- [x] Recorde versionado na chave `gp-recorde-v1.7.2` *(v1.7.2)*.
- [x] Depuração `window.__ghost` condicionada a `?dev=1`, com desativação por `?dev=0` e testes *(v1.7.3)*.
- [x] Regras de desenvolvimento e entrega documentadas em `REGRAS.md` *(v1.7.3)*.
- [x] Integração original com Lovable: motor em `src/game/` e testes em `src/game/testes/` *(v1.7.4)*.
- [x] Atualização da cadeia de ferramentas para Vite 8/Vitest 4 registrada no histórico; auditoria de dependências daquela entrega não repetida nesta análise *(v1.7.4)*.
- [x] Organização do menu em faixas e layout compacto para telas com até 940 px de altura *(v1.7.5)*.
- [x] Mapa ampliado com N e reposicionamento/ocultação do painel de detecção em larguras menores *(v1.7.6)*.
- [x] Net-Vision com exposição −0,17, limiar de bloom +0,25, força +0,05 e partículas +0,25; regra isolada e testada *(v1.7.7)*.
- [x] Limite de 30 FPS no menu, pausa e tela final; na missão vale a opção escolhida *(v1.7.8)*.
- [x] Qualidade Desempenho sem lanternas reais dos guardas; reflexo em Alta/Ultra acompanha a resolução dinâmica *(v1.7.9)*.
- [x] Avanço do relógio com quadro máximo de 0,1 s e testes de movimento/colisão a 15, 20 e 30 FPS *(v1.8.0)*.
- [x] Fontes fornecidas por pacotes locais `@fontsource`, sem Google Fonts durante o jogo *(v1.8.1)*.
- [x] Opção para inverter o eixo vertical do mouse *(v1.8.2)*.
- [x] Opção para reduzir flashes e tremor a 20% da intensidade original *(v1.8.3)*.
- [x] Layouts de movimento WASD, ZQSD e ESDF *(v1.8.5)*.
- [x] Dificuldades Fácil, Normal e Difícil alteram visão, detecção e quantidade de iscas *(v1.8.5)*.
- [x] Remapeamento individual de teclas, troca entre ações em conflito, restauração e atualização de dicas/HUD *(v1.8.6)*.
- [x] Correção do rodapé e boot que ainda indicavam v1.8.4, conforme histórico recebido *(v1.8.6)*.
- [x] Análise do ZIP, consolidação deste CHECKLIST e confirmação de que as regras se aplicam ao GHOST PROTOCOL *(v1.8.6 — revisão documental inicial)*.
- [x] Execução dos 86 testes existentes do motor, em 11 arquivos: todos aprovados; inclui a rota terminal → núcleo → extração → saída sem detecção nem abates *(v1.8.6 — revisão documental inicial)*.
- [x] Exportação com `index.html`, entrada Vite local, fontes, instruções e configuração dos testes do motor, preservando o código de gameplay *(v1.8.6 — revisão documental inicial)*.

- [x] Imagem `ghostimg.jpg` enviada pelo usuário aplicada como fundo provisório do menu nas entradas local e TanStack, sem alterar o motor *(v1.8.6 — revisão do fundo)*.

## 3. Pendente / Próximas Etapas (`[ ]`)

Ordem por complexidade técnica e risco de regressão. Implementar um sistema por entrega. As versões futuras são propostas, não entregas realizadas.

1. [ ] **Tutorial contextual na primeira missão — próximo sistema, v1.8.7 proposta.** Orientar movimento, furtividade, terminal, extração e saída; respeitar teclas remapeadas e manter a missão utilizável sem as dicas. Definir quando dicas aparecem, somem e podem ser revisitadas, com testes da lógica. A imagem provisória já foi fornecida.
2. [ ] **Variedade por partida — complexidade intermediária, v1.9 proposta.** Variar patrulhas, câmeras e modificadores com regras reproduzíveis; garantir missão e saídas acessíveis e preservar o equilíbrio das dificuldades. As rotas e posições atuais são fixas; textura aleatória não equivale a rejogabilidade.
3. [ ] **Abate não letal — complexidade intermediária/alta, v1.9 proposta.** Distinguir neutralização de morte; definir interação, duração, efeitos e pontuação. O atordoamento por golpe pesado/EMP existente não constitui um sistema completo de neutralização não letal.
4. [ ] **Descoberta de colegas neutralizados — complexidade alta, v1.9 proposta.** Guardas devem perceber um colega derrubado, investigar sua posição e retornar ou escalar o alerta. Depende do estado de neutralização. A investigação por ruído atual não atende a esta tarefa.
5. [ ] **Comunicação e busca coordenada — maior complexidade, v1.9 proposta.** Compartilhar alerta local e último ponto conhecido, distribuir busca em grupo e encerrar a busca sem acesso injustificado à posição atual do jogador. O alarme global existente não equivale a comunicação localizada entre guardas.

## 4. Evidências e Limites da Análise

- O pacote contém **GHOST PROTOCOL v1.8.6**. O usuário confirmou esse nome; a menção a SIGNAL//ROOM no texto reutilizado não autoriza importar Sora Kurosawa, campanha, inventário ou cabos físicos de outro jogo.
- Há salvamento local de **ajustes e recordes**, não evidência de salvamento completo de campanha, contas, banco remoto ou multiplayer.
- Os 86 testes do motor foram executados nesta entrega. A contagem histórica de 87 incluía um teste da página React; não confundir com os testes do motor.
- A inspeção e os testes automatizados não comprovam desempenho em GPU real, qualidade sonora percebida ou uso de teclado AZERTY físico/PointerLock real. Para esses pontos, executar localmente no PC e experimentar uma missão, som e controles.
- O preview Lovable não foi migrado nesta entrega: o pedido inicial é analisar e documentar o pacote. O código completo está na exportação anexada.
- A exportação local compilou com sucesso; menu e início de missão foram conferidos no Chromium em 1440×900, sem erros de página ou requisições falhas. Em 390×844 o menu apareceu, mas a espera de prontidão excedeu o orçamento compartilhado; a verificação estreita é parcial, não uma validação de suporte a celular. O jogo continua exclusivo de PC.
- A compilação local emitiu somente aviso de tamanho do arquivo JavaScript (>500 kB), sem falhar; otimização adicional não faz parte desta entrega.
- A exportação usa módulos npm; instalar dependências exige internet uma vez. Após instalação, fontes e texturas procedurais não precisam de downloads durante o jogo. Não abrir o HTML diretamente por `file://`.
- Não foi criada v1.8.7: o tutorial e os demais sistemas da fila permanecem pendentes.
### Evidências da revisão do fundo provisório
Imagem enviada aplicada e conferida no menu em 1440×900 e 390×844, sem erros de página; início da missão confirmado por Enter. Os 86 testes foram reexecutados e aprovados. Versão estática gerada com sucesso. A imagem é provisória; nenhuma nova mecânica foi implementada.
