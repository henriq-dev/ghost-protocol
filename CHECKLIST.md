# CHECKLIST — GHOST PROTOCOL

## 1. Visão Rápida do Projeto
- **Jogo:** furtividade cyberpunk 3D em primeira pessoa: hackear o terminal, extrair o arquivo do núcleo e escapar sem ser visto. Exclusivo para PC (teclado e mouse).
- **Stack:** HTML5, CSS3, JavaScript puro (módulos ES em `src/game/`, montados pela página `src/routes/index.tsx` do projeto Lovable com Vite), Three.js, Web Audio API, PointerLock, localStorage; testes com Vitest (`bunx vitest run`).
- **Versão atual:** **v1.8.7** — 93 testes do motor e 1 teste da página aprovados nesta entrega (94 no total).

## 2. Concluído
- [x] Planta do setor, colisão em grade, linha de visão e rotas BFS com cache *(v1.0)*
- [x] Mundo 3D com relevo, três tipos de parede por zona, vigas e tubulação *(v1.0)*
- [x] Oclusão de ambiente, telas de console animadas que reagem ao alarme *(v1.0)*
- [x] Laço fixo de 1/120 s, delta limitado, colisão deslizante robusta *(v1.0)*
- [x] Descarte de recursos 3D, áudio limitado a 40 vozes, pausa ao perder foco *(v1.0)*
- [x] Tela final com nota S–D, pontos, estatísticas e recorde em localStorage *(v1.1)*
- [x] Nível de Manutenção, túnel, terminal M e 2ª saída (hatch de emergência) *(v1.1)*
- [x] Combate: golpe rápido com combo, golpe pesado, disparo de pulso e EMP *(v1.3)*
- [x] Qualidade Desempenho / Alta / Ultra e contador de FPS *(v1.3–v1.7)*
- [x] Net-Vision, drone, iscas sonoras e hacks de câmera BREACH/HIJACK/OVERLOAD *(até v1.7)*
- [x] Pontuação: furtividade vale mais que combate; estilos de partida *(v1.7.1)*
- [x] Regra da nota S: qualquer abate limita a nota a A, com teste *(v1.7.2)*
- [x] Rota do mapa após a extração escolhe a saída acessível mais próxima, com testes *(v1.7.2)*
- [x] "Liberar a saída de emergência" marcado como objetivo opcional *(v1.7.2)*
- [x] Versão unificada (título, rodapé, boot, LEIA-ME, package.json) *(v1.7.2)*
- [x] LEIA-ME corrigido: contagem de testes e comentários antigos sobre celular *(v1.7.2)*
- [x] Recorde salvo versionado (`gp-recorde-v1.7.2`) *(v1.7.2)*
- [x] Modo debug controlado: `window.__ghost` só existe com `?dev=1` (lembrado; `?dev=0` desliga), com testes *(v1.7.3)*
- [x] Regras de desenvolvimento e entrega guardadas em `REGRAS.md` *(v1.7.3)*
- [x] Jogo trazido para o projeto Lovable: motor em `src/game/`, testes em `src/game/testes/`, imagem do menu como arquivo hospedado *(v1.7.4)*
- [x] Ferramentas atualizadas: cadeia esbuild 0.25/Vitest 2 substituída por Vite 8/Vitest 4, `ws` 8.23.0 e `minimatch` 11.0.10; auditoria sem alertas e testes repetidos *(v1.7.4)*
- [x] Menu sem sobreposições: topo, conteúdo e rodapé em faixas reais; layout compacto para telas de até 940 px de altura; conferido em 1440×900, 1366×768, 1920×1080 e 390×844 *(v1.7.5)*
- [x] Mapa ampliado (N): o painel de detecção sai do centro para o espaço livre entre objetivos e mapa; abaixo de 1000 px de largura fica oculto enquanto o mapa estiver aberto; conferido em 1440, 1280, 1100 e 900 px *(v1.7.6)*
- [x] Net-Vision menos ofuscante: exposição −0,17, limiar do bloom +0,25, força do bloom +0,05 (antes +0,25), compressão suave do tom ciano, partículas +0,25 (antes +0,6); números em `netvision.js` com teste *(v1.7.7)*
- [x] Menu, pausa e tela final desenham no máximo 30 FPS (`limiteEfetivo` em `desempenho.js`, com testes); na partida vale o limite escolhido *(v1.7.8)*
- [x] Modo Desempenho sem lanternas reais nos guardas (`luzGuarda: 0`); reflexo do piso (Alta/Ultra) acompanha a resolução dinâmica (`tamanhoReflexo`, com testes) *(v1.7.9)*
- [x] FPS baixo: quadro máximo de 0,05 s → 0,1 s (`avancarRelogio` em `desempenho.js`); a 15, 20 e 30 FPS o jogo anda em tempo real e não atravessa paredes, com testes *(v1.8.0)*
- [x] Fontes dentro do pacote (`@fontsource`, importadas em `styles.css`); sem Google Fonts, o jogo fica igual com e sem internet *(v1.8.1)*
- [x] Opção "Inverter eixo vertical" nos ajustes (`inverterY`) *(v1.8.2)*
- [x] Opção "Reduzir flashes e tremor" nos ajustes (`reduzirFx`): glitch, tremor, pulso, impacto e piscar do alarme a 20% *(v1.8.3)*
- [x] Escolha do layout de movimento nos ajustes: WASD, ZQSD (AZERTY) ou ESDF (`layout`) *(v1.8.5)*
- [x] Dificuldade nos ajustes: Fácil, Normal, Difícil (visão, detecção e iscas; `DIFICULDADES` em `simulacao.js`, com testes) *(v1.8.5)*

- [x] Remapeamento individual de teclas, troca de conflitos, restauração e dicas/HUD atualizados; incorporado do ZIP enviado *(v1.8.6)*
- [x] Fundo do menu restaurado com a imagem presente no ZIP enviado *(v1.8.7)*
- [x] Tutorial contextual de movimento, furtividade, terminal, extração e saída; respeita teclas personalizadas, pode ser desligado e revisitado *(v1.8.7)*
- [x] Correção do indicador de iscas na dificuldade Fácil para não interromper a interface *(v1.8.7)*

## 3. Pendente / Próximas Etapas (do mais fácil ao mais difícil)
- [ ] Mais rejogabilidade: variações de patrulha, câmeras e modificadores (v1.9)
- [ ] Abate não letal (v1.9)
- [ ] Descoberta de guardas neutralizados gerando investigação (v1.9)
- [ ] Comunicação entre guardas: alerta local, último ponto conhecido, busca coordenada (v1.9)

## Fora desta fila
- A lista "Etapa 4 — Música dinâmica / Fase 04 Ruído / Fase 05 Convergência / campanha em 5 fases" (v0.16.0) pertence a outro projeto (SIGNAL//ROOM) e não se aplica ao GHOST PROTOCOL.

## Limites de verificação
- O limite de 30 FPS no menu (v1.7.8) foi verificado por teste de regra; a medição real depende de GPU.
- FPS em GPU real e áudio pelo ouvido não foram medidos neste ambiente; são testes de dispositivo.

- v1.8.7: início, movimento, agachar, terminal resolvido com tecla I e dica de extração conferidos no Chromium; sem erros de página. Desligar dicas também conferido. A posição do terminal foi alcançada por teleporte de depuração; a missão completa permanece coberta pelo teste de rota furtiva, não por partida manual.
- As anotações do arquivo enviado sobre variedade, abate não letal e descoberta interrompida não correspondem a código presente nos ZIPs; permanecem pendentes.
