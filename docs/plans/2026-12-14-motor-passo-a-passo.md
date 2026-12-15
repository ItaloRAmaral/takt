# Plano: execução passo a passo (sub-plano 8)

| Campo | Valor |
| --- | --- |
| Status | Concluído (15/12/2026) |
| Data | 14/12/2026 |
| Pedido | "mergeado pode prosseguir" (14/12/2026), depois do PR #16, para a linha 8 do roteiro: "Início da execução passo a passo, `step` (próximo evento) e `advanceUntil(t)`, com os eventos do trecho e o estado em t (UC-SIM-004)", com as pendências do roteiro para o 8: "Em qual trecho entra um evento exatamente em t; campos do estado em t". Respostas do usuário: "1 A, 2 A, 3 A" |
| Contexto | [UC-SIM-004](../product/use-cases/uc-sim-004-avancar-ate-instante.md); [UC-SIM-002](../product/use-cases/uc-sim-002-executar-simulacao.md) (passos 2, 3 e 6, extensão 4b); [RN-SIM-001, 002, 007, 008, 017 e 018](../product/rules/simulation.md); [ADR-0011](../adr/0011-motor-de-simulacao-e-esquema.md) (itens 3, 8 e 9); [ADR-0013](../adr/0013-erros-esperados.md); [ADR-0009](../adr/0009-estrategia-de-testes.md); [`sim-engine.md`](../architecture/sim-engine.md); [`code-style.md`](../architecture/code-style.md) seções 3, 7 e 10 |
| Roteiro | [Esquema da planta e motor (marco 1)](2026-11-04-roteiro-motor.md), sub-plano 8 |

**Objetivo:** a função pública `startStepRun` inicia uma execução passo a passo da replicação animada. Ela devolve `step()` e `advanceUntil(tSec)`, que entregam os eventos de cada trecho e o estado da fábrica no instante em que o trecho para. Trecho a trecho, os eventos são exatamente os do log do `run` com a mesma entrada.

**Arquitetura:**
- **`replication/`:** o laço do `simulateReplication` se divide em preparar (`startReplication`), avançar (`advanceBefore`, os instantes antes de t; `advanceThrough`, até o instante t inclusive) e encerrar (`finishReplication`). O `simulateReplication` passa a ser a composição delas. O `run`, as pilotos do `suggestWarmup` e o passo a passo rodam o mesmo laço, e é isso que garante a igualdade do log.
- **Estado em t:** a descrição do estado final passa a receber o instante (`describeStateAt(run, tSec)`) e a devolver o mesmo `FinalState`.
- **`modes/step-run.ts`:** `startStepRun` compila a planta como o `run`, prepara a replicação 0 e devolve um objeto com o relógio fechado dentro dele. Cada chamada devolve dados simples, que a casca do Worker manda à página.

**Regras e registros:**
- UC-SIM-004: cenário principal e extensões 2a, 2b e 3a, mais uma extensão nova para a linha travada;
- RN-SIM-001 (o mesmo resultado; a versão não muda), RN-SIM-002 (a cena só reproduz), RN-SIM-007 e 008 (os três modos), RN-SIM-017 (linha travada) e RN-SIM-018 (ordem no mesmo instante);
- ADR-0011, itens 3 e 9; ADR-0013; ADR-0009.

## Restrições globais

- **Entrada já validada** pelo `validatePlant` (ADR-0008). Um `scenarioId` que não existe na planta é defeito de quem chama: erro sem `code`, como no `run` (ADR-0013).
- **Determinismo** (RN-SIM-001): com a mesma planta, o mesmo cenário, as mesmas opções e a mesma sequência de chamadas, os trechos saem iguais. Sem `Math.random` nem relógio.
- **O `run` não muda.** O resultado fixo da 0.4.0 (`2ee2c19cb598714b`) continua passando sem entrada nova no `GOLDEN_RUNS`, e a versão fica em 0.4.0.
- **Replicação animada:** a 0, a primeira (UC-SIM-002, passo 6).
- **Erros** (ADR-0013): `SIMULATION_LIMIT_EXCEEDED`, `INVALID_PLANT`, `INVALID_WARMUP` e os demais da compilação, com os mesmos detalhes do `run`. Mensagens só com IDs e números (ADR-0007).
- **Trechos em dados simples:** números, textos, booleanos, `null` e vetores, que cruzam o `postMessage`. O objeto devolvido por `startStepRun` tem funções e fica no Worker.
- **Nada de `Math` aproximado** nem `**` (ADR-0014).
- **Nenhuma dependência nova.**

## Decisões tomadas com o usuário

| Pergunta | Resposta | Data |
| --- | --- | --- |
| Em qual trecho entra um evento exatamente em t | `advanceUntil(t)` processa os instantes antes de t; os eventos em t ficam para a próxima chamada (opção A). É como o `run` já trata o fim: um evento no instante final não é processado. Assim, `advanceUntil(duração)` dá o log do `run`, e trechos seguidos nunca repetem nem pulam evento | 14/12/2026 |
| O que é um `step()` | Um instante inteiro: todos os eventos do próximo instante com eventos e, depois, os movimentos de peças desse instante (RN-SIM-018) (opção A). Parar no meio mostraria um estado que o modelo nunca tem, porque as peças só andam depois de todos os eventos do instante | 14/12/2026 |
| Estado salvo no fim do passo a passo | Não entra: o trecho `'completed'` não traz o estado salvo, e a continuação sai do `run` | 15/12/2026 |
| Linha travada no passo a passo | A chamada devolve os eventos até a trava, o estado no instante da trava, o instante e os elementos do ciclo, e a replicação termina sem lançar erro (opção A). Entra no UC-SIM-004 como extensão nova | 14/12/2026 |

## Decisões técnicas deste plano

| Pendência ou lacuna | Decisão | Motivo |
| --- | --- | --- |
| Assinatura | `startStepRun(plant: Plant, scenarioId: string, options: StepRunOptions): StepRun`, com `StepRunOptions = Omit<RunOptions, 'recordLog'>` | O roteiro fixa o início com planta, cenário e opções. O passo a passo sempre devolve os eventos, então o `recordLog` não tem sentido. O `savedState` fica, para o modo continuar |
| `StepRun` | `{ engineVersion, rng: 'MRG32k3a', scenarioId, mode, seed, startSec, durationSec, warmupSec, step: () => StepSegment, advanceUntil: (tSec: number) => StepSegment }`, todos `readonly` | Os campos de identificação são os do `RunResult` (RN-SIM-001, RN-SIM-012). O `startSec` e a duração dizem à cena onde começa e termina o relógio |
| `StepSegment` | União por `outcome`, sempre com `tSec` (o relógio depois da chamada), `events: readonly LogEvent[]` (os do trecho, na ordem do log) e `state: FinalState` (o estado em `tSec`):<br>• `'running'`: nada mais;<br>• `'completed'`: `tSec` é o fim, e vêm `indicators: ReplicationIndicators` e `series: readonly SeriesSlice[]` da replicação, os do UC-SIM-002, passo 6;<br>• `'deadlocked'`: `tSec` é o instante da trava, e vem `deadlockedElementIds: readonly string[]` (RN-SIM-017) | O estado em t do UC-SIM-004, passo 4, pede relógio, peças em cada fila e estado de cada estação, e o `FinalState` já tem isso, mais esteiras e fontes. O estado no fim é o estado final, então os campos já estão nos trechos. O estado salvo para continuar não entra: ninguém pediu continuar uma execução passo a passo |
| `advanceUntil(tSec)` | Processa todo instante com eventos antes de mín(`tSec`, fim). Com `tSec` no fim ou além, encerra a replicação (2b) e devolve `'completed'`. Com `tSec` igual ao relógio, devolve um trecho sem eventos. O relógio passa a ser mín(`tSec`, fim) | Decisão 1. Com `tSec` igual ao relógio não há o que processar, e não é voltar no tempo |
| `step()` | Processa o próximo instante com eventos, se ele vier antes do fim: **todas as passadas** do laço nesse instante, até o próximo evento ficar depois dele; o relógio passa a ser esse instante. Se o próximo evento estiver no fim ou além, encerra a replicação como o `advanceUntil` do fim | Decisão 2. Um ciclo ou reparo de 0 s (o esquema aceita) agenda um evento no mesmo instante depois dos movimentos, e o laço do `run` faz outra passada em t (teste `RN-SIM-018: a zero cycle finishes at the same instant`). Parar entre passadas mostraria uma estação ocupada com 0 s restantes. Depois de um `step()` em t, nada de t fica pendente, e um `advanceUntil(t)` logo em seguida devolve um trecho vazio |
| Erros sem `code` (defeito de quem chama) | `RangeError` quando `tSec` é `NaN` ou anterior ao relógio (2a), conferido antes de mexer em qualquer coisa: a execução continua utilizável. `Error` em qualquer chamada depois de um trecho `'completed'` ou `'deadlocked'`, ou depois de uma chamada que lançou erro durante o processamento (o teto de eventos) | ADR-0013: defeito de quem chama não tem código. Sem a guarda, `NaN` deixaria o relógio em `NaN` e nenhum evento andaria. Um argumento errado não muda o estado; um erro no meio de um instante deixa o estado pela metade |
| Teto de eventos | O mesmo do `run`, contado desde o início da replicação e somado entre as chamadas. `SIMULATION_LIMIT_EXCEEDED` com `{ limit: 'eventCount', replication: 0 }` (3a) | A garantia é a mesma do `run`: uma planta não roda mais que o teto, em qualquer número de chamadas |
| Eventos de cada trecho | `takeRecordedEvents(run: Run): LogEvent[]` em `run-state.ts`, ao lado do `record`: devolve os eventos gravados desde a última chamada e esvazia o log (`run.log.splice(0)`; o campo continua `readonly`). O passo a passo grava sempre o log e chama `takeRecordedEvents` no fim de cada chamada. O objeto não guarda o log inteiro | A memória não cresce com a duração: a cena já guarda os eventos que recebe (RN-SIM-002). A concatenação dos trechos é o log do `run` |
| Divisão do laço | Em `replication/simulate-replication.ts`:<br>• `startReplication(plant: CompiledPlant, replication: number, options: RunOptions): Run` cria o estado e agenda as chegadas e falhas em 0, como hoje, ou restaura o estado salvo;<br>• `advanceBefore(run: Run, untilSec: number): Deadlock \| null` faz as passadas com instante antes de mín(`untilSec`, `endSec`);<br>• `advanceThrough(run: Run, tSec: number): Deadlock \| null` faz as passadas com instante até `tSec` inclusive (`tSec` antes do fim);<br>• as duas usam uma passada privada, a de hoje: o corte do aquecimento, os eventos do instante, os movimentos, as perdas, as esteiras e a busca da trava, que devolve o `Deadlock` existente (`replication-result.ts`) quando acha um ciclo;<br>• `finishReplication(run: Run): CompletedReplication` fecha a área do WIP no fim e resume.<br>O `Run` ganha o campo `snapshot: StatisticsSnapshot \| null`, criado `null`, porque a fotografia do corte precisa sobreviver entre chamadas | O mesmo laço para o `run` e o passo a passo é o que prova a igualdade do log. O `simulateReplication` vira `startReplication`, `advanceBefore(run, Infinity)` e, sem trava, `finishReplication`, com o mesmo comportamento. O `step()` lê o próximo instante com `nextEventTimeSec(run.queue)` (`events/event-queue.ts`), que já é público |
| Estado em t | `describeFinalState(run)` vira `describeStateAt(run: Run, tSec: number): FinalState` (`summarize-replication.ts`), e `describeConveyor(run, conveyor)` ganha `tSec` (`conveyors.ts`). Os tempos restantes do processamento, do reparo e da esteira passam a ser contados a partir de `tSec` em vez de `plant.endSec`. O `finishReplication` chama `describeStateAt(run, plant.endSec)` | O estado final é o estado no fim. O tipo continua `FinalState`. O JSDoc dele e o dos campos que falam do fim (`PartInLine`, `FinalStation` e o `nextFailureSec`, `FinalConveyor`, `FinalSource` e o `nextArrivalSec`, e o do `describeConveyor`) passam a dizer "no instante descrito". Renomear o tipo mexeria no `RunReplication` e no estado salvo sem ganho |
| Versão do motor | Fica em 0.4.0 | O resultado do `run` não muda (RN-SIM-001), e o resultado fixo prova isso. Subir a versão invalidaria os estados salvos da 0.4.0 à toa |
| Mutação | Por arquivo em cada tarefa, nos arquivos tocados. A rodada completa fica para o noturno depois do merge, com o resultado lido e registrado num PR pequeno se aparecer sobrevivente novo | A rodada completa local passou de 4 h no sub-plano 7 (medido em 14/12/2026). A noturna já roda a completa em todo merge, e as rodadas por arquivo acharam os sobreviventes do sub-plano 7 antes dela |

## Foco de revisão

1. Evento exatamente em t: fica para o trecho seguinte, e não aparece duas vezes.
2. `advanceUntil` com t igual ao relógio: trecho vazio, sem erro.
3. `advanceUntil` com t anterior ao relógio ou `NaN`: erro sem código (2a). `Infinity`: vai até o fim (2b).
4. `step()` quando o próximo evento está no fim ou além: encerra a replicação com `'completed'`.
5. `step()` e `advanceUntil(t)` intercalados: a soma dos trechos ainda é o log do `run`.
6. Chamada depois do fim, depois da trava e depois de um erro: erro sem código.
7. Linha travada: eventos até a trava, estado no instante dela, elementos do ciclo, nenhuma exceção.
8. Teto de eventos passado no meio de uma chamada, somando as chamadas anteriores (3a).
9. Regime estável: os indicadores no fim medem só a janela, iguais aos da replicação 0 do `run`, mesmo com um trecho que para antes do corte e outro depois.
10. Continuar: o relógio começa no fim do estado salvo, e os eventos são os do `run` no modo continuar.
11. Estado em t: peça em processamento com o tempo restante contado de t, estação em reparo, esteira parada e andando, fila da fonte.
12. Planta sem nenhum evento antes do fim: um `step()` vai direto ao fim.
13. Instante com várias passadas (ciclo de 0 s): um `step()` e um `advanceUntil` que passa por ele devolvem a chegada, o movimento, o início, o fim e a saída do mesmo instante.
14. Argumento errado (t no passado ou `NaN`): a execução continua utilizável depois do erro.
15. Erros da compilação (`INVALID_PLANT`, `INVALID_WARMUP`, tetos de elementos e de duração) no `startStepRun`, como no `run`.

## Segurança

| Ameaça (ADR de origem) | Como este plano trata | Tarefa e teste |
| --- | --- | --- |
| Planta desenhada para travar o motor (ADR-0011) | O teto de eventos vale para a replicação inteira, somado entre as chamadas. Os tetos de elementos e de duração valem na compilação, como no `run` | 2: `UC-SIM-004: a step run past the event limit throws SIMULATION_LIMIT_EXCEEDED`, `UC-SIM-004: the event limit counts the events of every call` |
| Memória que cresce sem limite (ADR-0011) | O objeto não guarda o log; cada trecho leva só os próprios eventos | 2: revisão de código; o teste de igualdade com o log do `run` cobre o conteúdo |
| Erro esperado que perde o `code` no `postMessage` (ADR-0013) | Os erros são os do `run`, e os trechos são dados simples | 2: os testes de erro conferem `code` e `details` |
| Dado do usuário em erro ou log (ADR-0007) | Nenhuma mensagem nova leva texto da planta; os erros sem código levam só números | Revisão de código |
| Código do motor acessando o DOM ou a rede (ADR-0011) | Sem mudança: `tsc` sem `DOM` e lint | — |

## Plano de testes

| Requisito, regra ou linha do foco de revisão | Nível | Teste | Tarefa |
| --- | --- | --- | --- |
| O `run` não muda (divisão do laço) | unitário | os specs atuais de `simulate-replication`, `run`, `continue`, `suggest-warmup` e o `golden-run.spec.ts` (entrada 0.4.0), sem mudança | 1 |
| UC-SIM-004, passos 1 a 6 (focos 1, 2, 4, 5, 11 e 12) | unitário | ver a tarefa 2 | 2 |
| UC-SIM-004, 2a, 2b, 3a e a trava (focos 3, 6, 7, 8 e 15) | unitário | ver a tarefa 2 | 2 |
| Modos (focos 9 e 10) | unitário | ver a tarefa 2 | 2 |
| Várias passadas no mesmo instante e argumento errado (focos 13 e 14) | unitário | ver a tarefa 2 | 2 |
| Garantia de sucesso do UC-SIM-004, em qualquer planta | propriedade | `UC-SIM-004: advancing any plant in segments gives the events and the indicators of the run` | 3 |

- **Níveis:**
  - **Unitário:** `startStepRun` com uma linha de tempos fixos, cujos eventos e estados são calculados à mão abaixo, e com a `fullPlant` para a igualdade com o `run`.
  - **Propriedade:** fast-check com `seed: 42` (ADR-0009), `arbitraryPlant` e instantes de parada sorteados.
  - Integração, API e ponta a ponta não se aplicam: o motor não tem banco, rota nem interface.
- **Dados de teste:**
  - **Linha fixa:** `makeLinePlant` com `makeFixedSource({ id: 's1', intervalSec: 60, queueCapacity: 10 })`, `makeFixedStation({ id: 'm1', cycleSec: 50 })` e uma expedição `k1`, num turno de 10 min. A primeira chegada é em 60 s (RN-SIM-018).
    - `advanceUntil(60)`: nenhum evento (o de 60 s fica para depois); relógio 60; nenhuma peça; `m1` faminta; próxima chegada em 60.
    - `advanceUntil(90)` em seguida: `arrive` da peça 1 em 60, `move` de `s1` para `m1` e `start` em `m1`, nessa ordem; relógio 90; a peça 1 em `m1`; `m1` ocupada com 20 s restantes; próxima chegada em 120.
    - `step()` a partir do início: o mesmo trecho de 60 s, com relógio 60 e `m1` ocupada com 50 s restantes.
    - A ordem exata dos eventos de um instante vem do log do `run` da mesma planta; se o motor der outra ordem ou outro valor, a execução para e mostra ao usuário, em vez de trocar o esperado.
  - **Igualdade com o `run`:** a `fullPlant` tem um cenário só, de 8 h. O spec monta a própria planta com `requireValidPlant({ ...fullPlant, scenarios })`, como o `golden-run.spec.ts`, com três cenários de 1 h e 2 replicações: `base` (turno), `steady` (regime estável com aquecimento de 10 min) e `next` (continuar, com o `savedState` do `run` do `base`).
    - Paradas no `base` e no `steady`: 600 s, 601,5 s, 1200 s, 3000 s e 3600 s.
    - Paradas no `next`, cujo relógio vai de 3600 a 7200 s: 4200 s, 4201,5 s, 4800 s, 6600 s e 7200 s.
    - Também só por `step()`.
  - **Ciclo de 0 s:** a linha do teste `RN-SIM-018: a zero cycle finishes at the same instant` (fonte de 10 s, estação de 0 s, 15 s): tudo da peça 1 acontece em 10 s.
  - **Linha travada:** a `reworkLoopPlant()` (`test-plants.ts`), que trava em 35 s em toda replicação.
  - **Teto:** `testLimits` com `eventCount` pequeno, por `{ ...testLimits, eventCount: N }`, com N calculado à mão a partir da linha fixa.
  - **Auxiliares novos** em `src/tests/helpers/`, cada um com o spec ao lado:
    - `advanceToEach(stepRun: StepRun, untilSecs: readonly number[]): StepSegment[]`, que chama `advanceUntil` em cada instante, na ordem;
    - `stepToEnd(stepRun: StepRun): StepSegment[]`, que chama `step()` até um trecho que não seja `'running'`.
    Eles levam o laço para fora dos testes (ADR-0009: sem lógica nos testes).
- **Metas:** 90% de linhas e ramificações; mutação de pelo menos 80% nos arquivos tocados (ADR-0009).
- **Como rodar:**
  - `pnpm nx test sim-engine`;
  - `pnpm nx test sim-engine --coverage`;
  - `pnpm nx lint sim-engine` e `pnpm nx typecheck sim-engine`;
  - `pnpm exec prettier --check .`;
  - mutação por arquivo: `pnpm exec stryker run libs/sim-engine/stryker.config.mjs --mutate "<arquivos>" --reporters clear-text`.

## Desvios do guia de estilo

Nenhum. O `StepRun` guarda a replicação em andamento entre as chamadas, o que a seção 7 do guia ("mutação local é aceita, desde que não escape") não prevê. Mas o item 9 do ADR-0011, aceito, pede `step`/`advanceUntil(t)`, e o ADR fica acima do guia (seção 1). A mutação fica dentro do objeto: quem chama só recebe dados, e a mesma sequência de chamadas dá os mesmos trechos.

## Registros novos propostos

Nenhum. As três decisões ficam no UC-SIM-004 e neste plano: elas detalham o item 9 do ADR-0011 sem contrariar registro aceito.

## Cerimônia observada

Nenhuma.

---

## Tarefa 1: dividir o laço da replicação e descrever o estado num instante

**Arquivos:**
- Modificar:
  - `libs/sim-engine/src/replication/simulate-replication.ts`;
  - `libs/sim-engine/src/replication/run-state.ts` (campo `snapshot` no `Run` e `takeRecordedEvents`);
  - `libs/sim-engine/src/replication/summarize-replication.ts`;
  - `libs/sim-engine/src/replication/conveyors.ts`;
  - `libs/sim-engine/src/replication/replication-result.ts` (o JSDoc do `FinalState` e dos campos listados em "Estado em t").
- Testar: os specs atuais, sem mudança.

**Interfaces:**
- Produz, para a tarefa 2:
  - `startReplication(plant: CompiledPlant, replication: number, options: RunOptions): Run`;
  - `advanceBefore(run: Run, untilSec: number): Deadlock | null`;
  - `advanceThrough(run: Run, tSec: number): Deadlock | null`;
  - `finishReplication(run: Run): CompletedReplication`;
  - `describeStateAt(run: Run, tSec: number): FinalState`;
  - `takeRecordedEvents(run: Run): LogEvent[]`.

- [x] **Passo 1: confirmar a base verde.** `pnpm nx test sim-engine` · Esperado: PASSA (697 testes).
- [x] **Passo 2: dividir o laço.** Refatoração sem comportamento novo, então não há teste vermelho: a prova é a suíte inteira e o resultado fixo 0.4.0 continuarem passando. O `simulateReplication` mantém a assinatura e o JSDoc.
- [x] **Passo 3: estado num instante.** `describeStateAt` e `describeConveyor` com `tSec`; o `finishReplication` passa `plant.endSec`. O JSDoc dos tipos listados em "Estado em t".
- [x] **Passo 3a: `advanceThrough` e `takeRecordedEvents`.** Movido para a tarefa 2 (ver "Diferenças na execução").
- [x] **Passo 4: rodar.** `pnpm nx test sim-engine`, `pnpm nx lint sim-engine` e `pnpm nx typecheck sim-engine` · Esperado: PASSA, com a mesma contagem de testes e o resultado fixo da 0.4.0.
- [x] **Passo 5: mutação** de `simulate-replication.ts`, `summarize-replication.ts` e `conveyors.ts`. Os sobreviventes novos nas funções divididas que só a tarefa 2 mata ficam anotados e são conferidos na mutação da tarefa 2.

**Diferenças na execução (15/12/2026):**

- **`advanceThrough` e `takeRecordedEvents` foram para a tarefa 2.** São comportamento novo sem chamador no `run`; escritos aqui, nasceriam sem teste vermelho. Na tarefa 2, os testes do passo a passo os pedem primeiro (TDD). A tarefa 1 ficou só com a refatoração: `startReplication`, `advanceBefore`, `finishReplication`, `describeStateAt` e o campo `snapshot` do `Run`.
- **`cutSecOf(plant)`**, função privada nova: a primeira mutação achou que a conta do corte, `startSec + warmupSec`, ficou repetida no `finishReplication`, no caminho em que nenhum evento chega ao corte, e trocar `+` por `-` ali sobrevivia. Antes da divisão, as duas leituras usavam a mesma variável. Com a função, a conta fica num lugar só.
- **Verificação:** os 697 testes passam, com o resultado fixo da 0.4.0 sem entrada nova; lint sem avisos; typecheck passa.
- **Revisão de código (15/12/2026), um ajuste aplicado:** o JSDoc do `FinalState` deixou de citar o passo a passo, que só existe na tarefa 2; a tarefa 2 devolve a menção junto com o `startStepRun`.
- **Mutação:** `conveyors.ts` 96,15% e `summarize-replication.ts` 98,00% (primeira rodada); `simulate-replication.ts` 92,59% (segunda rodada, depois do `cutSecOf`). Os 14 sobreviventes são os equivalentes já registrados no sub-plano 5 (`sim-engine.md`, "Mutação (sub-plano 5)"): o `deadlockCheckDue` e a contagem prévia, as posições −1 do `indexSlots`, o `true && holdsPartInProcess` do estado, o `defective` verdadeiro na decisão da esteira, o sinal da trava na entrada em correia parada e o espaço reagendado com a entrada aberta.

**Commit sugerido:** `refactor(sim-engine): split the replication loop into start, advance and finish` · arquivos: os listados.

---

## Tarefa 2: `startStepRun`

**Arquivos:**
- Criar:
  - `libs/sim-engine/src/modes/step-run.ts` (`startStepRun`, `StepRun`, `StepRunOptions`, `StepSegment`);
  - `libs/sim-engine/src/modes/step-run.spec.ts`;
  - `libs/sim-engine/src/tests/helpers/advance-step-run.ts` (`advanceToEach`, `stepToEnd`) e o spec ao lado.
- Criar também (diferença na execução): `libs/sim-engine/src/replication/run-state.spec.ts`.
- Modificar:
  - `libs/sim-engine/src/index.ts` (exporta `startStepRun` e os tipos `StepRun`, `StepRunOptions`, `StepSegment`);
  - `libs/sim-engine/src/replication/simulate-replication.ts` (`advanceThrough`) e `run-state.ts` (`takeRecordedEvents`), vindos da tarefa 1;
  - `libs/sim-engine/src/replication/replication-result.ts` (passo 0).

**Interfaces:**
- Consome: as da tarefa 1, e `compilePlant`.
- Produz: `startStepRun(plant: Plant, scenarioId: string, options: StepRunOptions): StepRun` (seção "Decisões técnicas").

Testes, cada um vermelho antes do código (nomes em `step-run.spec.ts`, salvo indicação):

- [x] **Passo 0: JSDoc do `FinalState`** volta a dizer que ele também é o estado onde um trecho do passo a passo para (tirado na revisão da tarefa 1).
- [x] **Passo 1: início e identificação.**
  - `UC-SIM-004: a step run starts at the start of its mode, with the engine version, the seed and the mode` (turno: `startSec` 0; continuar: o `endSec` do estado salvo).
  - `UC-SIM-004: a step run refuses what the run refuses` (`INVALID_WARMUP` num regime estável com aquecimento além da duração, como amostra: a compilação é a mesma `compilePlant` do `run`, já testada com os outros códigos).
- [x] **Passo 2: trechos da linha fixa** (valores na seção "Dados de teste").
  - `UC-SIM-004: advancing to an event instant leaves its events for the next call`;
  - `UC-SIM-004: advancing returns the events of the segment and the state at its end`;
  - `UC-SIM-004: a step processes the next instant with events`;
  - `UC-SIM-004: advancing to the clock returns an empty segment`;
  - `UC-SIM-004: a step with no event before the end completes the replication`;
  - `RN-SIM-018: a step processes every pass of an instant` e `RN-SIM-018: advancing across an instant processes every pass of it` (ciclo de 0 s).
- [x] **Passo 3: igualdade com o `run`** (com `advanceToEach` e `stepToEnd`).
  - `UC-SIM-004: segments of a shift give the log of the first replication of the run`;
  - `UC-SIM-004: steps of a shift give the log of the first replication of the run`;
  - `UC-SIM-004: steps and advances mixed give the log of the run`;
  - `UC-SIM-004: the last segment of a shift has the indicators, the series and the final state of the first replication of the run`;
  - `RN-SIM-008: a steady-state step run ends with the indicators of the window, stopped before and after the cut`;
  - `RN-SIM-007: a continue step run gives the events and the indicators of the continue run`.
- [x] **Passo 4: extensões.**
  - `UC-SIM-004: advancing to an instant before the clock is a defect` (`RangeError`, sem `code`);
  - `UC-SIM-004: advancing to NaN is a defect`;
  - `UC-SIM-004: a step run goes on after a call with an instant before the clock`;
  - `UC-SIM-004: advancing past the duration stops at the duration and completes` (com `Infinity` e com duração + 1);
  - `UC-SIM-004: a call after the replication completed is a defect`;
  - `RN-SIM-017: advancing into a deadlock returns the events up to it, the instant and the elements of the cycle` e `RN-SIM-017: stepping into a deadlock returns the same` (`reworkLoopPlant`, `tSec` 35, com os eventos até esse instante);
  - `RN-SIM-017: a call after a deadlock is a defect`;
  - `UC-SIM-004: a step run past the event limit throws SIMULATION_LIMIT_EXCEEDED` (`details` `{ limit: 'eventCount', replication: 0 }`);
  - `UC-SIM-004: the event limit counts the events of every call` (o teto passa na segunda chamada, não na primeira);
  - `UC-SIM-004: a call after an error is a defect`.
- [x] **Passo 5: estado em t.**
  - `UC-SIM-004: the state at an instant counts the remaining times from it` (estação ocupada; estação em reparo com uma `makeFailingStation` de tempos fixos; esteira com peça andando), valores calculados à mão no vermelho e mostrados ao usuário se diferirem.
- [x] **Passo 6: rodar.** `pnpm nx test sim-engine --coverage`, lint e typecheck · Esperado: PASSA, cobertura acima de 90%.
- [x] **Passo 7: mutação** de `step-run.ts` e dos arquivos da tarefa 1. Cada sobrevivente lido e registrado em "Diferenças na execução".

**Diferenças na execução (15/12/2026):**

- **5 replicações** nos cenários de 1 h da `fullPlant`, em vez de 2: o esquema exige pelo menos 5 (`PLANT_LIMITS.minReplicationCount`). O passo a passo só roda a replicação 0, e o `run` de comparação roda as 5.
- **`MISSING_WARMUP` no lugar de `INVALID_WARMUP`** no teste "refuses what the run refuses": o próprio esquema já recusa um aquecimento maior que a duração, e a planta nem chegava ao motor. Um regime estável sem aquecimento passa pelo esquema e é recusado pela `compilePlant`, com `INVALID_PLANT` e o problema `MISSING_WARMUP`.
- **Testes que passaram antes do código próprio**, porque o código do passo anterior já entregava o comportamento:
  - passo 3: os 6 de igualdade com o `run` (o miolo do `step()` e do `advanceUntil` veio no passo 2);
  - passo 4: passar da duração (2b, os dois casos), a trava pelos dois caminhos e os dois do teto de eventos;
  - passo 5: os dois do estado num instante, porque o `describeStateAt` veio da tarefa 1.
  A mutação mostra que eles matam mutantes: o `step-run.ts` ficou só com as mensagens de erro.
- **O passo 5 virou dois testes:** `the state at an instant counts the processing and the repair left from it` (estação em reparo, em 120 s) e `... the processing and the belt left from it` (estação ocupada e esteira, em 143 s). Todos os valores calculados à mão bateram com o motor.
- **`takeRecordedEvents`:** o ramo "run sem log" foi escrito com o código, antes de ter teste, e a cobertura o mostrou descoberto. Ganhou o spec ao lado, `run-state.spec.ts`, com dois testes: `takes the events logged since the last call and empties the log` e `gives no events for a run that records no log`.
- **Teste novo da mutação:** `UC-SIM-004: a step to an event at the end completes the replication without it`. Trocar `nextSec >= compiled.endSec` por `>` sobrevivia, e o mutante processaria um evento exatamente no fim, que o `run` não processa. O teste passou de cara e matou o mutante.
- **Guardas:** o `StepRun` guarda o relógio e se ainda está aberto. Cada chamada confere se está aberto; o `advanceUntil` confere o argumento antes de mexer no estado; durante o processamento, o objeto fica fechado, e só reabre se o trecho for `'running'`. Assim, um erro no meio do instante (o teto) deixa o objeto fechado.
- **Revisão de código (15/12/2026), três ajustes de JSDoc aplicados, sem mudança de comportamento:** os erros (`@throws`) do `startStepRun`, do `step` e do `advanceUntil`, como no `run`; o contrato no resumo do `startStepRun` (replicação 0, trechos que somam o log do `run`, trava num trecho) e em cada método (eventos em t ficam para a próxima chamada); a frase do `advanceThrough` reescrita.
- **Verificação:** 732 testes passam; cobertura de 99,75% das linhas e 99,28% dos ramos no motor, com o `step-run.ts` em 100%; lint sem avisos; typecheck e Prettier passam.
- **Mutação:**
  - `step-run.ts`: 94,74%. Os 2 sobreviventes são as mensagens do `Error` e do `RangeError`, equivalentes (ADR-0013).
  - `advanceThrough`: 100%.
  - `takeRecordedEvents`: os 5 mutantes não compilam e são recusados pelo verificador de tipos.

**Commit sugerido:** `feat(sim-engine): step a replication and advance it until an instant` · arquivos: os listados.

---

## Tarefa 3: propriedade, documentação viva e fechamento

**Arquivos:**
- Modificar:
  - `libs/sim-engine/src/replication/properties.spec.ts` (a propriedade);
  - `docs/product/use-cases/uc-sim-004-avancar-ate-instante.md`;
  - `docs/product/rules/simulation.md` (RN-SIM-017);
  - `docs/architecture/sim-engine.md`;
  - `docs/product/glossary.md`, se "execução passo a passo" ou "trecho" faltar;
  - `docs/plans/2026-11-04-roteiro-motor.md`;
  - `docs/plans/README.md`;
  - este plano.

- [x] **Passo 1: propriedade.** `UC-SIM-004: advancing any plant in segments gives the events and the indicators of the run` (`arbitraryPlant`, `seed: 42`, `numRuns: 100`): instantes de parada sorteados e ordenados; a concatenação dos eventos é o log de `simulateReplication(compilePlant(...), 0, logged)`, como nas propriedades existentes (o `run` rodaria as 30 replicações do `makeScenario`), e o último trecho é `{ outcome: 'completed' }` com os indicadores dela, sem condição (o `arbitraryPlant` nunca trava). Medir o tempo da propriedade e registrar.
- [x] **Passo 2: UC-SIM-004.**
  - Passo 2: "até um instante t (ou o próximo instante com eventos)".
  - Passo 3: "todos os eventos **antes de** t; os eventos exatamente em t ficam para o pedido seguinte".
  - Passo 4: o estado em t inclui esteiras e fontes.
  - Extensão nova **4a**: "Peças passam a esperar umas pelas outras em ciclo (RN-SIM-017): o motor devolve os eventos até a trava, o estado naquele instante e os elementos do ciclo, e a replicação termina sem erro."
  - Extensão nova **2c**: "Uma chamada depois do fim, da trava ou de um erro é defeito de quem chama: erro sem código."
  - A data no topo.
- [x] **Passo 2a: RN-SIM-017.** Depois de "Todas as replicações rodam, para contar quantas travaram.": "No passo a passo, que roda só a replicação animada, a trava volta no trecho, com o instante e os elementos do ciclo, sem `PLANT_DEADLOCK` (decisão de 14/12/2026)." Data no topo.
- [x] **Passo 3: `sim-engine.md`.** Data; tabela de estrutura (`step-run.ts`, os auxiliares novos); API pública; seções novas "Passo a passo (sub-plano 8)" e "Testes do sub-plano 8"; a divisão do laço na seção do `run`; "Mutação (sub-plano 8)" com as rodadas por arquivo.
- [x] **Passo 4: verificação final.** `pnpm nx run-many -t lint typecheck test` e `pnpm exec prettier --check .` · Esperado: PASSA, sem avisos. Ler a saída inteira do lint.
- [x] **Passo 5: fechar.** Status "Concluído (data)" neste plano, na linha 8 do roteiro e no índice; no índice, "sub-planos 1 a 5, 6a, 6b, 6c, 7 e 8 concluídos".

**Diferenças na execução (15/12/2026):**

- **Propriedade:** a primeira rodada falhou porque uma parada sorteada caiu exatamente em 3600 s, o fim; a parada final em 3600 s virava uma chamada depois do fim, que é defeito de quem chama, como projetado. Era o dado do teste, não o motor: as paradas passaram a ser sorteadas em [0, 3600 s) (`maxExcluded: true`), e a propriedade passou. Ela leva 1,2 s rodando sozinha, sem cobertura.
- **UC-SIM-004:** a extensão da trava ficou como **3b**, ao lado da 3a (o teto), porque as duas acontecem no passo 3, e não 4a; a extensão 2c entrou como planejado; as regras do caso de uso ganharam a RN-SIM-017 e a RN-SIM-018, e o link para este plano.
- **RN-SIM-017:** a frase entrou sem "(decisão de 14/12/2026)", que foi para o campo Origem.
- **Glossário:** "Execução passo a passo" (`StepRun`) e "Trecho" (`StepSegment`) faltavam e entraram.
- **Revisão de código (15/12/2026), três ajustes aplicados:**
  - as paradas da propriedade passaram a ser inteiras ou não (`fc.oneof`), para cair às vezes num instante com eventos e exercitar "os eventos em t ficam para a próxima chamada"; uma sonda temporária, já apagada, contou 2 dos 100 casos com uma parada num instante com eventos;
  - a frase do passo a passo foi para o fim do enunciado da RN-SIM-017, porque, no meio, a frase seguinte, sobre as N replicações, parecia falar do passo a passo;
  - o passo 3 do UC-SIM-004 passou a dizer que os eventos exatamente no fim nunca são processados, em vez de compará-los aos eventos em t.
- **Fórum sobre a propriedade (15/12/2026):** tirar as paradas do log com `chain` não mudaria nada, porque a propriedade compara a concatenação, igual para qualquer divisão dos trechos; a fronteira já está guardada pelo teste dos 60 s. A propriedade fica como está, com os gatilhos para reabrir na pesquisa [Fronteira do passo a passo](../research/fronteira-do-passo-a-passo.md). Arquivos a mais na tarefa: a pesquisa, as notas do fórum (`docs/research/notes/passo-a-passo/forum.md`), o índice de pesquisas (`docs/research/README.md`) e `docs/product/references.md`.
- **Verificação:** 733 testes no motor e 259 no esquema passam; lint sem avisos nos dois projetos (saída inteira lida); typecheck e Prettier passam.

**Commit sugerido:** `docs: close sub-plan 8` · arquivos: os listados.

---

## Revisão

| # | Achado | Fonte | Aceito? | Motivo |
| --- | --- | --- | --- | --- |
| 1 | O construtor `makeFixedSource` recebe `intervalSec` e `queueCapacity`, não `interarrivalSec` | autorrevisão | Sim | Conferido em `make-plant.ts` |
| 2 | O `startReplication` dizia agendar em `startSec`; o código agenda em 0, e o continuar restaura | autorrevisão | Sim | Conferido em `simulate-replication.ts` |
| 3 | O foco 13 (erros da compilação) não dizia por que um código só basta | autorrevisão | Sim | A compilação é a mesma do `run`, já testada |
| 4 | O `step()` não saía da interface `advanceReplication` (só instantes antes de t), e um instante pode ter várias passadas do laço (ciclo ou reparo de 0 s) | plan-reviewer | Sim | Conferido no teste `RN-SIM-018: a zero cycle finishes at the same instant` e no esquema. `advanceBefore` e `advanceThrough`; o `step()` faz todas as passadas do instante; focos 13 e testes novos |
| 5 | As paradas do cenário de continuar caíam antes do relógio dele (3600 a 7200 s), e a `fullPlant` só tem um cenário de 8 h | plan-reviewer | Sim | Conferido em `compile-plant.ts` e `test-plants.ts`. Paradas próprias do `next` e cenários montados no spec, como no `golden-run.spec.ts` |
| 6 | A RN-SIM-017 diz que a trava lança `PLANT_DEADLOCK` e conta as N replicações, e o passo a passo não faz isso | plan-reviewer | Sim | Frase nova na RN-SIM-017 na tarefa 3 |
| 7 | O tipo novo `ReplicationDeadlock` repete o `Deadlock` existente | plan-reviewer | Sim | Conferido em `replication-result.ts`; usa o `Deadlock` |
| 8 | O `Run.log` é `readonly`, e o plano o trocava a cada chamada | plan-reviewer (sugestão) | Sim | `takeRecordedEvents` com `splice(0)` em `run-state.ts` |
| 9 | O JSDoc dos campos de `PartInLine`, `FinalStation`, `FinalConveyor`, `FinalSource` e do `describeConveyor` fala do fim | plan-reviewer (sugestão) | Sim | Listados na tarefa 1 |
| 10 | `nextInstantSec` só repassava `nextEventTimeSec(run.queue)`, que já é público | plan-reviewer (sugestão) | Sim | Removido |
| 11 | A propriedade rodaria as 30 replicações do `makeScenario` em cada caso e tinha uma condição | plan-reviewer (sugestão) | Sim | Compara com a replicação 0 do `simulateReplication`, sem condição |
| 12 | O desvio de estilo não citava um critério da seção 3 | plan-reviewer (sugestão) | Sim | Não é desvio: o item 9 do ADR-0011, aceito, pede a API com estado |
| 13 | O teste da trava não dizia se usa `step()` ou `advanceUntil` | plan-reviewer (sugestão) | Sim | Os dois |
| 14 | Um argumento errado não deveria inutilizar a execução, porque não muda o estado | plan-reviewer (suposição) | Sim | O `RangeError` sai antes de mexer no estado, e a execução continua; teste novo |
| 15 | O trecho `'completed'` sem estado salvo impede continuar uma execução passo a passo | plan-reviewer (suposição) | Sim, como pergunta | O usuário decidiu deixar sem estado salvo (15/12/2026) |
