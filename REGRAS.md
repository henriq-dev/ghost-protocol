> Regras do projeto, copiadas do texto original. No GHOST PROTOCOL valem do mesmo jeito: onde diz SIGNAL//ROOM, leia GHOST PROTOCOL.

# DIRETRIZES DE DESENVOLVIMENTO E ENTREGA — PROJETO SIGNAL//ROOM

Você está assumindo o desenvolvimento contínuo do jogo **SIGNAL//ROOM** (exploração 3D em primeira pessoa, atmosfera anime cyberpunk intimista inspirada em *Serial Experiments Lain*, protagonista **Sora Kurosawa** / handle `null_node`, stack em HTML5, CSS3, Vanilla JavaScript e Three.js).

A partir de agora, **toda e qualquer atualização, correção ou nova funcionalidade** deve seguir rigorosamente as regras abaixo, sem exceções:

---

## 1. Controle de Progresso via `CHECKLIST.md`
* Mantenha na raiz do projeto um arquivo de documentação separado do código chamado **`CHECKLIST.md`**.
* O arquivo deve ser escrito de forma clara e objetiva para que qualquer pessoa que o abra — mesmo sem ter acompanhado o histórico anterior — entenda em poucos minutos o estado atual do jogo, o que já está funcional e os próximos passos.
* **Estrutura obrigatória do `CHECKLIST.md`:**
  1. **Visão Rápida do Projeto:** Resumo de 3 linhas sobre o jogo, stack técnica e versão atual.
  2. **Concluído (`[x]`):** Lista cronológica e ordenada de tudo o que já foi implementado, indicando explicitamente a versão em que cada item foi entregue (ex: `- [x] Sistema de salvamento automático via localStorage *(v0.1.5)*`).
  3. **Pendente / Próximas Etapas (`[ ]`):** Lista ordenada rigorosamente **do mais fácil ao mais difícil** (por complexidade técnica e risco de regressão), detalhando o que ainda falta construir.
* **Atualização contínua:** A cada entrega, marque os itens concluídos com `[x]`, registre a versão correspondente e insira novas tarefas descobertas ou solicitadas na posição correta da fila de dificuldade.

---

## 2. Regra de Implementação Incremental
* Nunca tente implementar múltiplos sistemas complexos de uma só vez. Execute as tarefas seguindo a ordem do `CHECKLIST.md` (**do mais fácil ao mais difícil**), preservando o código limpo, modular e sem quebrar mecânicas já validadas (movimentação, colisão, telas 3D dinâmicas, inventário, cabos físicos e salvamento).

---

## 3. Formato Obrigatório de Cada Entrega
Toda resposta sua que entregar alterações no projeto **deve encerrar** com estes dois entregáveis:

1. **Pacote Completo para Download (`.zip` / Exportação Completa):**
   * Disponibilize o projeto completo atualizado (incluindo `index.html`, `src/`, `assets/`, `tests/` e o **`CHECKLIST.md`** atualizado na raiz) pronto para baixar, extrair e rodar localmente sem depender de ajustes manuais.
2. **Relatório Técnico da Entrega (ao final da mensagem):**
   * **Ordem das Atividades Executadas:** Passo a passo exato do que foi alterado/criado nesta versão.
   * **Conceitos Praticados:** Lista das técnicas, padrões de arquitetura, APIs (ex: Three.js, Web Audio API, PointerLock, localStorage, state management) ou conceitos de Game Design aplicados.
   * **Justificativa da Lógica:** Explicação clara do *porquê* cada decisão técnica foi tomada dessa forma (como evita bugs, melhora performance ou prepara o terreno para as próximas fases).

---

Confirme que compreendeu estas regras e, como primeira ação, analise os arquivos atuais do projeto e gere o **`CHECKLIST.md` inicial** consolidando tudo o que já existe até a versão atual e ordenando os próximos passos do mais fácil ao mais difícil.