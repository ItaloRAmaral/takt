# Plano: `run` no modo continuar (sub-plano 6c)

| Campo | Valor |
| --- | --- |
| Status | Concluído (09/12/2026) |
| Data | 04/12/2026 |
| Pedido | "pode começar a pesquisa do 6c" (04/12/2026), para a linha 6c do roteiro: "Modo continuar no `run`: o estado salvo nas opções da execução, de que estado final cada replicação continua, se o gerador continua ou usa nova subsequência, e quando um estado salvo deixa de ser compatível com a planta". Depois da pesquisa: "concordo com as 3 recomendações, pode escrever o plano"; e, sobre os três casos de troca de parâmetro: "concordo com os 3" |
| Contexto | [Roteiro](2026-11-04-roteiro-motor.md) (linha 6c e pendências); [UC-SIM-002](../product/use-cases/uc-sim-002-executar-simulacao.md) passo 3 e extensão 3a; [RN-SIM-001, 007, 008, 010 e 011](../product/rules/simulation.md); [códigos](../product/rules/README.md); [PDR-0020](../pdr/0020-modos-de-simulacao-e-aquecimento.md); [ADR-0011](../adr/0011-motor-de-simulacao-e-esquema.md); [ADR-0013](../adr/0013-erros-esperados.md); [ADR-0009](../adr/0009-estrategia-de-testes.md); [ADR-0008](../adr/0008-validacao-de-dados.md); [pesquisa do continuar](../research/continuar-do-turno-anterior.md); [`sim-engine.md`](../architecture/sim-engine.md); [`code-style.md`](../architecture/code-style.md) seções 3, 7 e 10 |
| Roteiro | [Esquema da planta e motor (marco 1)](2026-11-04-roteiro-motor.md), sub-plano 6c |

**Objetivo:** o `run` executa um cenário no modo continuar. Cada replicação retoma exatamente o estado em que a replicação de mesmo número de uma execução anterior da mesma planta parou, com o gerador continuando de onde parou. Todo resultado passa a trazer o estado salvo, e um estado que não serve para a planta, a versão do motor ou o cenário é recusado com `INVALID_PLANT`.

**Arquitetura:** a continuação é a mesma replicação seguindo em frente.
- **Relógio:** o relógio é absoluto. Uma continuação de duração D de um estado salvo em T0 roda em [T0, T0 + D).
- **Estatísticas:** os acumuladores de estatística (áreas e contagens) vão no estado salvo, e a janela dos indicadores começa em T0, pela mesma fotografia do regime estável (6b).
- **Teste central:** com isso, "turno de T, depois continuar por T" dá, bit a bit, o regime estável de duração 2T com aquecimento T: os mesmos indicadores, o mesmo estado final, o mesmo estado salvo, e o log e as fatias da série de [T, 2T). Essa igualdade é o teste central. Ela herda do regime estável a validação contra a literatura.
- **Turno e regime estável:** partem de T0 = 0 e não mudam de valor, só ganham campos no resultado.

O código fica em `libs/sim-engine/src`:
- o tipo do estado salvo, o salvamento e a restauração em `replication/`;
- a chave de cada sequência e a verificação de compatibilidade em `model/`;
- o resultado em `modes/`.

**Regras e registros:**
- UC-SIM-002: passo 3, extensão 3a e garantia de sucesso;
- RN-SIM-001, 007, 008, 010, 015, 018 e 019, com os ajustes da tarefa 1; RN-SIM-011 sem mudança;
- PDR-0020;
- ADR-0011, ADR-0013, ADR-0009, ADR-0014 e ADR-0008.

## Restrições globais

- **Entrada já validada** pelo `validatePlant` (ADR-0008). O esquema já garante que `warmupMin` é `null` no modo continuar (`libs/plant-schema/src/semantics/scenarios.ts`). O estado salvo **não** passa pelo esquema: o motor confere só a compatibilidade dele (tarefa 4). Validar a forma dele com Zod fica para a borda que o receber de fora (pendência nova, tarefa 1).
- **Determinismo** (RN-SIM-001). A restauração só consome números aleatórios em dois casos, ambos de cenário que muda a planta: a primeira falha de uma falha acrescentada (decisão técnica "Falha acrescentada pelo cenário") e a peça pronta cujo destino precisa ser decidido de novo (decisão técnica "Destino já decidido"). Com os mesmos parâmetros, nenhum. Os eventos pendentes voltam na ordem de agendamento.
- **Estado salvo serializável:** dados simples e JSON puro, sem `Infinity`, `NaN`, `bigint` nem `Map`. Ele cruza o `postMessage` e pode ser guardado como JSON.
- **Nada de `Math` aproximado** nem `**` (ADR-0014). O relógio só usa soma e subtração de segundos inteiros.
- **Erros** (ADR-0013):
  - `INVALID_PLANT` com `issues` no formato `RunIssue`;
  - um defeito é um `Error` sem `code`;
  - as mensagens levam só IDs e números (ADR-0007).
- **O estado salvo recebido nunca muda:** a restauração copia vetores e sequências, sem compartilhar referência. O mesmo estado pode ser continuado várias vezes, por cenários diferentes.
- **Teto de eventos:** conta só os passos da continuação. Cada execução tem o próprio teto (ADR-0011).
- **Teto de duração:** vale para a duração D da continuação, não para o instante absoluto T0 + D.
- **Nenhuma dependência nova.**

## Decisões tomadas com o usuário

Todas vêm da [pesquisa do continuar](../research/continuar-do-turno-anterior.md) (04/12/2026), feita a pedido do usuário. Seção 9 da pesquisa.

| Pergunta | Resposta | Data |
| --- | --- | --- |
| De que estado parte cada replicação | A replicação i continua do estado final da replicação i. O cenário pode pedir N menor ou igual ao número de replicações salvas; as N primeiras continuam | 04/12/2026 |
| Gerador | Continua de onde parou, sequência por sequência, pela chave (`m1:cycle`, ...), sem nova subsequência | 04/12/2026 |
| Compatibilidade | Recusar quando a estrutura da planta (elementos, tipos, conexões) ou a versão do motor mudarem. Aceitar troca de parâmetros pelos cenários. Recusar capacidade abaixo das peças guardadas | 04/12/2026 |
| Pontos aceitos sem objeção | Lead time das peças herdadas contado desde a chegada original. Relógio absoluto. Nenhum tempo entre turnos: a continuação começa no instante em que a anterior parou | 04/12/2026 |
| Esteira com peças cujo comprimento ou velocidade mudou | Recusar | 04/12/2026 |
| Semente do cenário diferente da semente da execução de origem | Recusar | 04/12/2026 |
| Estação parada no estado salvo cujo cenário tira a falha | Recusar | 04/12/2026 |
| Esteira com peças cuja capacidade mudou | Recusar, como comprimento e velocidade: a capacidade muda o espaçamento já agendado. Esteira vazia aceita qualquer troca | 08/12/2026 |
| Eventos já sorteados com o parâmetro antigo | Valem como foram sorteados; o parâmetro novo vale do próximo sorteio. A falha pendente de uma estação funcionando some quando o cenário tira a falha | 08/12/2026 |
| Estado salvo de outro cenário da mesma planta, ou com outra duração | Aceitar os dois | 08/12/2026 |

## Decisões técnicas deste plano

| Pendência ou lacuna | Decisão | Motivo |
| --- | --- | --- |
| Onde entra o estado salvo | `RunOptions.savedState?: SavedState`, campo opcional (roteiro, "Opções da execução"). Só o modo continuar o lê; nos outros modos ele é ignorado | Separado do cenário, como o roteiro fixou. Opcional porque os 32 literais de `RunOptions` nos specs não precisam mudar (`exactOptionalPropertyTypes` aceita o campo ausente) |
| O que o resultado traz | `RunResult.savedState: SavedState`, em todo modo, com as N replicações da execução; `RunResult.startSec: number`, o T0, 0 no turno e no regime estável. `RunResult.warmupSec` continua relativo ao início: 0 no continuar | Qualquer execução pode ser continuada, inclusive uma continuação. O `startSec` deixa a interface mostrar "de 8 h a 16 h" |
| Relógio | `CompiledPlant` ganha `startSec` (T0) e `endSec` (T0 + D). `durationSec` e `warmupSec` continuam relativos. Todo uso de `durationSec` como "fim" (laço, área final do WIP, tempos restantes do estado final, esteiras, janela dos indicadores) passa a `endSec`. O corte fica em `startSec + warmupSec`. Log, estado final e fatias da série usam instantes absolutos | Tempo absoluto é o que dá a igualdade bit a bit com o regime estável de 2T. Deslocar o relógio para 0 somaria e subtrairia T0 em cada tempo, e o arredondamento mudaria o último bit (pesquisa, seção 9) |
| Séries | `createSeries(startSec, endSec)`: fatias de 60 s desde `startSec`. `addWipArea` e `recordSeriesExit` indexam a fatia por `(t − início da primeira fatia) / 60`. `addWipArea` começa a área no início da primeira fatia quando o WIP vem de antes dele | O WIP herdado tem `sinceSec` < T0. Com T0 = 0, as contas são as de hoje |
| O que o estado salvo guarda | Um tipo próprio, separado do `FinalState` de exibição (pesquisa, seção 5):<br>• **Execução (`SavedState`):** a versão do motor; a semente; o instante do fim; a estrutura (o `id` e o `type` de cada elemento, e o `from` e o `to` de cada conexão, na ordem do documento); e as replicações.<br>• **Cada replicação (`SavedReplication`):** o estado de cada sequência, pela chave; os eventos pendentes na ordem de agendamento, como `{ kind, elementIndex, tSec }`; o estado de cada elemento; as peças na linha; o próximo número de peça; a área do WIP; e as contagens de `counts`, menos `stepCount`.<br>• **Cada elemento:** as peças em ordem de fila; desde quando a primeira peça está pronta (`null` para nenhuma); a última peça cujo destino ele decidiu; se está em reparo; o processamento que ficou devendo; o estado da correia; as contagens de chegada, perda, conclusão e defeito; o relógio dos quatro estados; e, nas esteiras, `transitSec` e `spacingSec`.<br>• **Cada peça:** número, chegada, entrada no elemento, leitura da correia na entrada, destino decidido e retrabalhos | É o que o `Run` tem além do que a planta compilada dá. Os acumuladores vão junto para a fotografia no T0 dar a mesma subtração do regime estável. Só as peças na linha são guardadas: guardar os vetores por peça inteiros cresceria com todas as peças desde 0 |
| Peças | Mantêm o número. Na restauração, os vetores por peça ganham o tamanho do próximo número − 1, com as posições das peças que já saíram preenchidas e nunca lidas | O número de peça é o tamanho do vetor de chegadas (`arrive`). Renumerar mudaria o log em relação ao regime estável |
| Eventos pendentes | Guardados por `(kind, elementIndex)` na ordem de agendamento e reagendados nessa ordem, o que preserva a ordem relativa das sequências. Um evento cujo encaixe sumiu (a falha de uma estação que o cenário tirou, com a estação funcionando) é descartado | A fila desempata pelo número de sequência; só a ordem relativa importa. Os encaixes mudam quando o cenário acrescenta ou tira uma falha |
| Eventos já sorteados com o parâmetro antigo | Valem como foram sorteados: a próxima chegada, o fim do processamento em curso, a próxima falha e o reparo em curso. O parâmetro novo vale do próximo sorteio em diante | É o que "o gerador continua" e "aceitar troca de parâmetros" dão juntos, sem sorteio extra. A interface explica isso quando mostrar o modo |
| Falha acrescentada pelo cenário | Sequências novas de falha e reparo, na subsequência da replicação, como num turno. A primeira falha é sorteada a partir de T0, só para a estação cuja replicação salva não tem evento de falha nem de reparo pendente. Uma estação com falha na origem sempre tem um dos dois: a falha, funcionando, ou o reparo, parada (`failStation` e `repairStation`) | Como uma estação com falha no começo de um turno, que falha no relógio de calendário desde 0 (RN-SIM-015) |
| Sequências que não existiam na origem | Roteamento que passa a ser por percentual, ou falha nova: a sequência começa no início da subsequência da replicação. Sequências guardadas que o cenário não usa mais são ignoradas | Mesma regra do turno, pela chave. A semente é a mesma (recusada se não for), então a chave dá a mesma sequência que um turno usaria |
| Destino já decidido | Vale como foi decidido (RN-SIM-019, uma decisão por passagem). Exceção: num elemento cuja primeira peça está pronta para sair (`availableSinceSec` finito), com destino "fila mais curta", e cuja regra não é mais essa, a peça é decidida de novo na restauração, pela regra nova, como peça boa, na ordem do documento. Só a peça pronta: as outras guardam o destino da passagem anterior (`enter` não o apaga), que nunca é lido, porque elas decidem de novo quando ficam prontas | Com outra regra, o elemento não tem mais a lista de destinos da fila mais curta, e a peça ficaria presa. Ela é boa, porque uma estação com defeitos exige a regra por qualidade (RN-SIM-004), então a regra antiga era de uma estação com taxa 0. Olhar todas as peças pegaria destinos antigos e sortearia números a mais, o que quebraria a igualdade com o regime estável (achado do revisor) |
| Esteira | Recusar quando a esteira tem peças no estado salvo e o `transitSec` ou o `spacingSec` compilado muda. Ou seja, quando muda o comprimento, a velocidade **ou a capacidade**, porque o espaçamento é o tempo de trânsito dividido pela capacidade. Esteira vazia aceita qualquer troca; vazia, ela tem sempre a entrada aberta, porque o espaçamento não passa do trânsito | Decisão do usuário (04/12/2026 para comprimento e velocidade, 08/12/2026 para a capacidade). A capacidade entra porque muda o espaçamento já agendado; isso estreita o "aceitar capacidade maior" só nesse caso |
| Capacidade abaixo das peças guardadas | Recusar quando uma fonte guarda mais peças que a `queueCapacity` nova, ou um buffer mais que a `capacity` nova, em alguma das N replicações que continuam | Decisão do usuário. A esteira já cai na linha anterior. A estação tem capacidade 1 fixa |
| Códigos | Novos em `RunIssueCode`, um por motivo, para a interface explicar cada um:<br>• `MISSING_SAVED_STATE`: caminho `['scenarios', i, 'mode']`;<br>• `SAVED_STATE_ENGINE_CHANGED`: caminho `[]`;<br>• `SAVED_STATE_PLANT_CHANGED`: caminho `[]`;<br>• `SAVED_STATE_SEED_CHANGED`: `['scenarios', i, 'seed']`;<br>• `SAVED_STATE_TOO_FEW_REPLICATIONS`: `['scenarios', i, 'replicationCount']`;<br>• `SAVED_STATE_OVER_CAPACITY`, com `elementId`: caminho do parâmetro, na sobreposição do cenário se houver, senão no elemento, como o `EMPTY_TRUNCATION`;<br>• `SAVED_STATE_CONVEYOR_CHANGED`, com `elementId`: o caminho da primeira sobreposição do cenário nessa esteira entre `lengthM`, `speedMPerMin` e `capacity`; sem sobreposição (a planta base mudou), `['elements', índice, 'params']`;<br>• `SAVED_STATE_REPAIR_REMOVED`, com `elementId`: caminho do parâmetro `failure`, como o de capacidade | RN-SIM-007 e UC-SIM-002 3a pedem `INVALID_PLANT`. Um código genérico não diria ao professor o que mudou |
| Ordem das verificações | Depois das verificações que a compilação já faz (`EMPTY_TRUNCATION`, `STREAM_COLLISION`). Sem estado: só `MISSING_SAVED_STATE`. Versão diferente: só `SAVED_STATE_ENGINE_CHANGED`. Estrutura diferente: só `SAVED_STATE_PLANT_CHANGED`. Senão, todos os outros de uma vez: semente, replicações e, por elemento na ordem do documento, um problema por código, juntando as N replicações que continuam | Com outra versão ou outra estrutura, o resto não pode ser lido com segurança. Os outros são independentes, e mostrar todos poupa idas e vindas |
| Onde fica a verificação | `findSavedStateIssues` em `model/check-saved-state.ts`, chamada pela `compilePlant` depois de compilar os elementos (precisa do `transitSec` e do `spacingSec` novos). `CompiledPlant` ganha `savedState: SavedState \| null`, `null` fora do continuar | Os outros `INVALID_PLANT` já saem da compilação. Com o estado dentro da planta compilada, `simulateReplication` não muda de assinatura, e os chamadores dela nos specs ficam como estão |
| Chave de cada sequência | `streamKeyOf(elementId, purpose)` em `model/stream-key.ts`, usada pela compilação (que hoje monta as chaves com template) e pelo salvamento. `purpose` é `'interarrival' \| 'cycle' \| 'defect' \| 'failure' \| 'repair' \| 'routing'` | Uma chave escrita em dois lugares diverge sem ninguém ver |
| Teto de eventos | `stepCount` não vai no estado; a continuação começa do 0 | Cada execução tem o próprio teto (ADR-0011). O resultado não depende disso |
| Aviso da RN-SIM-011 | Só no turno, como hoje (`scenario.mode === 'shift'`) | A continuação não começa vazia, e o aviso fala do enchimento da linha |
| Teste da M/M/1 com k peças iniciais (pesquisa, seção 8, caso 4) | Fora | A igualdade com o regime estável já liga o continuar à validação da literatura do 6b. Para esse caso, a origem fabricada (fonte fixa de 1 s, estação fixa de 21 s) deixa uma chegada e um processamento de 1 s pendentes, que deslocam o alvo de k = 20. E a faixa de ±4 erros-padrão, [4,00; 7,95], só pega erros grosseiros, que o caso determinístico (tarefa 5) pega com valores exatos |
| Versão do motor | `0.2.0` → `0.3.0` na tarefa 3, com a entrada `0.3.0` do `GOLDEN_RUNS` para o par [turno, regime estável]. Na tarefa 5, a impressão dessa entrada passa a ser a do trio [turno, regime estável, continuar do turno]. A tarefa 2 prova antes, com a entrada `0.2.0` passando, que o relógio absoluto não muda nenhum valor | O resultado ganha `startSec` e `savedState` na tarefa 3 (RN-SIM-001), e os testes das tarefas 4 e 5 precisam do estado que o `run` devolve, sem um helper que repita o `run`. Trocar a impressão da `0.3.0` na tarefa 5 não fere a regra de `sim-engine.md` ("não troque a impressão de uma versão já registrada"): a `0.3.0` não chegou à `main`, e as duas tarefas vão no mesmo PR |

## Foco de revisão

1. Modo continuar sem `savedState` nas opções: `MISSING_SAVED_STATE`.
2. Estado salvo de outra versão do motor: `SAVED_STATE_ENGINE_CHANGED`, mesmo que a estrutura também tenha mudado.
3. Estrutura diferente: um elemento a mais ou a menos, um `id` trocado, um `type` trocado, uma conexão a mais ou a menos, ou a mesma conexão em outra ordem (a ordem decide o desempate das entradas): `SAVED_STATE_PLANT_CHANGED`.
4. Semente diferente: `SAVED_STATE_SEED_CHANGED`.
5. N maior que o número de replicações salvas: `SAVED_STATE_TOO_FEW_REPLICATIONS`. N menor: as N primeiras continuam.
6. Buffer ou fila da fonte com capacidade nova abaixo das peças guardadas: `SAVED_STATE_OVER_CAPACITY`. Igual às peças guardadas é aceito. Acima também.
7. Esteira com peças e comprimento, velocidade ou capacidade novos: `SAVED_STATE_CONVEYOR_CHANGED`, com o caminho da sobreposição. Esteira vazia com parâmetros novos: aceita.
8. Estação em reparo no estado salvo e cenário sem falha: `SAVED_STATE_REPAIR_REMOVED`. Estação funcionando e cenário sem falha: aceita, e a falha pendente some.
9. Vários problemas de uma vez (semente e capacidade): todos na lista.
10. Estado salvo passado no turno ou no regime estável: ignorado, e o resultado é o de sempre.
11. Peça herdada que sai na continuação: lead time desde a chegada original.
12. Evento pendente exatamente em T0, que a origem não processou porque estava no fim: é processado no começo da continuação.
13. Estado salvo que passou por `JSON.stringify` e `JSON.parse`: a continuação dá o mesmo resultado.
14. Continuar uma continuação: igual ao regime estável de 3T com aquecimento 2T.
15. Troca de ciclo com peça em processo: a peça termina no instante já sorteado, e a próxima usa o ciclo novo.
16. Falha acrescentada pelo cenário: a primeira falha vem a partir de T0.
17. Peça pronta com destino "fila mais curta" num elemento que passou a outra regra: decidida de novo, sem ficar presa. Peça que já saiu do elemento de fila mais curta (destino antigo ainda gravado): não é decidida de novo, e nenhum número de roteamento é sorteado a mais.
18. Teto de eventos: conta só os passos da continuação.
19. Turno e regime estável: os mesmos valores de antes (entrada `0.2.0` do resultado fixo até a tarefa 3).
20. Continuação de uma linha carregada: sem aviso `HIGH_BOTTLENECK_LOAD`.
21. Estação em reparo no estado salvo, com a falha mantida: a próxima falha só vem depois do reparo, uma vez (sem agendar a falha de novo na restauração).

## Segurança

| Ameaça (ADR de origem) | Como este plano trata | Tarefa e teste |
| --- | --- | --- |
| Planta ou estado desenhado para travar o motor (ADR-0011) | O teto de eventos vale para a continuação, contado desde 0, e o teto de duração vale para D. Um estado salvo adulterado com tempos ou peças estranhas ainda para no teto de eventos. A exceção é o `nextPartId`: a restauração aloca os vetores por peça com esse tamanho antes de contar qualquer passo, então o custo dela cresce com ele. Hoje o estado só vem do próprio motor; o teto do `nextPartId` e das contagens entra na pendência do esquema Zod | 5: `RN-SIM-007: the event limit counts only the steps of the continuation` |
| Estado salvo vindo de fora sem validação (ADR-0008) | Hoje o estado só vem do resultado do próprio motor, na mesma sessão. O motor confere versão, estrutura, semente, replicações e capacidades. A forma dele com Zod estrito, com tetos para o `nextPartId` e as contagens, fica como pendência do roteiro para a borda que o receber de fora (persistência ou importação), antes de existir essa borda | 1: pendência nova no roteiro |
| Estado salvo grande demais (ADR-0011) | Só as peças na linha, limitadas pelas capacidades da planta, e não todas as peças desde 0. Os vetores por elemento são limitados pelo teto de elementos. Na memória da continuação, os vetores por peça crescem com o `nextPartId`, como já crescem numa execução longa | 3: o teste do estado salvo da linha determinística confere só duas peças |
| Dado do usuário em erro, log ou estado (ADR-0007) | Os erros novos levam só caminho, `elementId` e código. O estado salvo só tem IDs, números e booleanos da planta e da execução | Revisão de código |
| Erro esperado que perde o `code` no `postMessage` (ADR-0013) | Os códigos novos entram em `issues`, dados simples. O estado salvo é JSON puro | 3: `the saved state survives JSON` |
| Código do motor acessando o DOM ou a rede (ADR-0011) | Sem mudança: `tsc` sem `DOM` e lint | — |

## Plano de testes

| Requisito, regra ou linha do foco de revisão | Nível | Teste | Tarefa |
| --- | --- | --- | --- |
| Relógio absoluto sem mudar turno nem regime (foco 19) | unitário | `createSeries starts its slices at the start of the run`; `addWipArea starts the area at the first slice when the WIP comes from before it`; `RN-SIM-007: a shift and a steady state compile a start of 0 and an end at the duration`; resultado fixo existente na entrada `0.2.0` | 2 |
| Estado salvo e resultado (foco 13; segurança) | unitário | `streamKeyOf` (tabela); `describeStructure` da `fullPlant`; `RN-SIM-007: a shift saves its parts, its pending events and its streams`; `RN-SIM-007: the saved state survives JSON`; `UC-SIM-002: a run returns its start and the state it saved`; resultado fixo na entrada `0.3.0` (par) | 3 |
| RN-SIM-007, compatibilidade (focos 1 a 10) | unitário | `RN-SIM-007: continuing without a saved state cannot run`; `RN-SIM-007: a saved state from another engine version cannot continue`; `RN-SIM-007: a saved state from a plant with $change cannot continue` (tabela do foco 3); `RN-SIM-007: a saved state with another seed cannot continue`; `RN-SIM-007: a scenario with more replications than the saved state cannot continue`; `RN-SIM-007: a $element below the parts it saved cannot continue` (fonte e buffer); `RN-SIM-007: a $element equal to or above the parts it saved continues` (tabela); `RN-SIM-007: a conveyor holding parts with a new $param cannot continue` (comprimento, velocidade, capacidade); `RN-SIM-007: an empty conveyor with new parameters continues`; `RN-SIM-007: a station under repair whose failure the scenario removes cannot continue`; `RN-SIM-007: every incompatibility is listed at once`; `RN-SIM-007: a compatible saved state compiles a start at its end`; `RN-SIM-007: a shift ignores a saved state in the options`; `UC-SIM-002: a continue run returns its mode, its start and a cut of 0` | 4 |
| UC-SIM-002 passo 3 (focos 11, 12, 14 a 18, 21) | unitário | `UC-SIM-002: a fixed line continued for a second shift has 411 arrivals, 412 exits, WIP 4319/2880 and lead time 105 s`; `UC-SIM-002: continuing a shift of the full plant equals the steady state that ran through it`; `UC-SIM-002: continuing a continuation equals the steady state of three periods`; `RN-SIM-007: a part in process keeps the end drawn before a cycle change`; `RN-SIM-007: a failure the scenario adds first fails from the start of the continuation`; `RN-SIM-007: a part waiting for the shortest queue is routed again when the rule changes`; `RN-SIM-019: continuing with the same rules draws no extra routing number`; `RN-SIM-015: a station under repair in the saved state fails again only after the repair`; `RN-SIM-007: the event limit counts only the steps of the continuation`; `RN-SIM-007: an event at the end of the saved run happens at the start of the continuation`; `RN-SIM-007: a station whose failure the scenario removes never fails in the continuation` | 5 |
| UC-SIM-002 no `run` (focos 5, 10, 13, 20) | unitário | `UC-SIM-002: each replication continues from the saved replication with its number`; `UC-SIM-002: a run continued from a saved state that went through JSON gives the same result`; `RN-SIM-011: a continuation does not warn of a loaded bottleneck`; `RN-SIM-001: two continuations from the same saved state give identical results`; `RN-SIM-001: a shift, a steady-state and a continue run give the fingerprint recorded for this engine version` (entrada `0.3.0`, trio) | 5 |
| Igualdade com o regime estável em qualquer planta | propriedade | `RN-SIM-007: a shift continued for the same length equals the steady state that ran through it, for any plant` | 6 |

- **Níveis:** unitário (compilação, replicação e `run`, com plantas pequenas de tempos fixos e a `fullPlant`) e propriedade (fast-check, ADR-0009). Não há teste estatístico novo: a igualdade bit a bit com o regime estável herda a validação do 6b (decisão técnica "Teste da M/M/1 com k peças iniciais"). Não há integração, API nem ponta a ponta: o motor não tem banco, rota nem interface.
- **Dados de teste:**
  - **Construtores e validação:** os construtores do motor (`makeFixedSource`, `makeFixedStation`, `makeFailingStation`, `makeLinePlant`, `makeGraphPlant`, `makeScenario`), validados por `requireValidPlant`.
  - **A linha determinística da pesquisa** (seção 8, T2): fonte fixa de 70 s, estações fixas de 50 e 55 s, T = 28.800 s. O primeiro turno tem 411 chegadas e 409 saídas, com WIP médio de 1723/1152. No estado salvo:
    - a peça 410 está na segunda estação, com 5 s de processamento restante;
    - a peça 411 está na primeira, com 20 s restantes;
    - a próxima chegada é em 28.840 s;
    - o próximo número de peça é 412.

    No segundo turno há 411 chegadas e 412 saídas, com WIP médio de 4319/2880 e lead time de 105 s. São valores exatos, comparados com `toBe`. As contas são inteiras até a divisão final.
  - **Igualdades com o regime estável:** usam T = 1.800 s, múltiplo de 60, para as fatias de [T, 2T) coincidirem.
- **Casos de borda e de segurança:** cada linha do foco de revisão e da segurança tem teste na tabela.
- **Metas:**
  - **Cobertura e mutação:** 90% de linhas e ramificações, e mutação de pelo menos 80% no motor (ADR-0009). Nenhuma exclusão nova: os testes novos são rápidos e entram na mutação.
  - **Tempo da propriedade:** `numRuns: 100` e `timeout: 30_000`, como as do 6b. Ela roda três execuções de 1 h no total por caso, contra duas da propriedade do corte (estimativa: menos de 2× o tempo dela). Se passar de 30 s com cobertura, o passo para e o assunto vai ao usuário.
- **Como rodar:**
  - `pnpm nx test sim-engine --coverage`;
  - `pnpm nx lint sim-engine` e `pnpm nx typecheck sim-engine`;
  - `pnpm nx run sim-engine:mutate`;
  - `pnpm exec prettier --check .`;
  - no fim, `pnpm nx run-many -t lint typecheck test`.

## Desvios do guia de estilo

Nenhum.

## Registros novos propostos

Nenhum. As decisões seguem a RN-SIM-007, o PDR-0020 e o ADR-0011, e vão para as regras na tarefa 1. O formato do estado salvo é reversível: ele carrega a versão do motor, e uma versão nova recusa o estado antigo.

## Cerimônia observada

Nenhuma.

---

## Tarefa 1: regras, códigos, caso de uso e roteiro

**Arquivos:**
- Modificar:
  - `docs/product/rules/simulation.md` (RN-SIM-001, 007, 008, 010, 015, 018 e 019);
  - `docs/product/rules/README.md` (códigos);
  - `docs/product/use-cases/uc-sim-002-executar-simulacao.md`;
  - `docs/product/glossary.md`;
  - `docs/plans/2026-11-04-roteiro-motor.md`;
  - `docs/plans/README.md`.

- [x] **Passo 1: RN-SIM-007.** Acrescentar, em "Quando violada", os detalhes do continuar:
  - a replicação i continua da i, e N vai até o número salvo;
  - o gerador continua;
  - o relógio é absoluto;
  - o lead time conta desde a chegada original;
  - os eventos já sorteados valem, e o parâmetro novo vale do próximo sorteio;
  - as séries começam em T0;
  - o teto de eventos conta só a continuação;
  - a falha pendente some quando o cenário tira a falha de uma estação funcionando;
  - a exceção ao "uma decisão por passagem" (peça pronta com destino "fila mais curta" num elemento que mudou de regra);
  - os oito códigos, com o que cada um recusa;
  - a origem (pesquisa do continuar e decisões do usuário de 04/12/2026);
  - e tirar a linha "Em aberto" da RN-SIM-007.
- [x] **Passo 2: as outras regras que o continuar muda.**
  - **RN-SIM-001:** no continuar, o resultado depende também do estado salvo, que registra a versão do motor e a semente.
  - **RN-SIM-008:** "séries desde 0" e "o teto conta a replicação inteira" valem no turno e no regime estável; no continuar, as séries começam em T0 e o teto conta a continuação.
  - **RN-SIM-010:** no continuar, a comparação justa exige também o mesmo estado salvo.
  - **RN-SIM-015:** "a primeira falha conta desde o instante 0" vale para quem começa vazio; no continuar, a falha pendente vale como sorteada, e a falha acrescentada pelo cenário conta desde T0.
  - **RN-SIM-018:** a replicação cobre [0, T) no turno e no regime estável, e [T0, T0 + D) no continuar.
  - **RN-SIM-019:** a exceção da peça decidida de novo, com remissão à RN-SIM-007.
- [x] **Passo 3: códigos.** Uma linha por código novo na tabela de problemas de `rules/README.md`, com o contexto "Execução", como o `MISSING_WARMUP`.
- [x] **Passo 4: UC-SIM-002.** Mudanças no caso de uso:
  - **Passo 3:** o estado salvo da replicação de mesmo número, com o relógio continuando de T0.
  - **Extensão 3a:** os códigos.
  - **Garantia de sucesso:** o estado salvo e o instante de início no resultado.
  - **"Pendentes":** tirar "compatibilidade do estado salvo (RN-SIM-007)".
  - **Data:** atualizar.
- [x] **Passo 5: glossário.** "estado salvo" → `savedState` e "início da execução" → `startSec`, se ainda não houver.
- [x] **Passo 6: roteiro.** Mudanças no roteiro:
  - linha 6c com status "Em andamento" e o link deste plano;
  - pendência do 6c marcada como decidida, com as respostas;
  - pendência nova, sem sub-plano dono ainda: "esquema Zod estrito do `SavedState` na borda que o receber de fora (persistência ou importação), ADR-0008";
  - na linha do sub-plano 7, a nota "(se escolher guardar o estado, passa a depender do 6c)" com a resposta: o 6c entrega o estado salvo.
- [x] **Passo 7: índice.** Status deste plano em `docs/plans/README.md` passa a "Aprovado" quando o usuário aprovar.
- [x] **Passo 8:** `pnpm exec prettier --check .` · Esperado: sem avisos.

**Diferenças na execução (08/12/2026):**
- **RN-SIM-007:** o exemplo ganhou o caso "turno das 8 h às 16 h, continuado das 16 h às 24 h com o cenário 'M3 mais rápida'", e o "Quando violada" aponta para a lista de recusas.
- **Roteiro, linha do 7:** a resposta foi na coluna "Sub-plano que decide", onde estava a nota.

**Commit sugerido:** `docs: write the continue-mode rules of the engine run` · arquivos: os listados.

---

## Tarefa 2: relógio absoluto

**Arquivos:**
- Modificar:
  - `libs/sim-engine/src/model/compiled-plant.ts`;
  - `libs/sim-engine/src/model/compile-plant.ts`;
  - `libs/sim-engine/src/stats/series.ts`;
  - `libs/sim-engine/src/replication/simulate-replication.ts`;
  - `libs/sim-engine/src/replication/summarize-replication.ts`;
  - `libs/sim-engine/src/replication/conveyors.ts`.
- Testar:
  - `libs/sim-engine/src/stats/series.spec.ts`;
  - `libs/sim-engine/src/model/compile-plant.spec.ts`.

**Interfaces:**
- Produz:
  - `CompiledPlant.startSec: number` e `CompiledPlant.endSec: number`;
  - `createSeries(startSec: number, endSec: number): SeriesTotals`.

- [x] **Passo 1: testes que falham.**
  - **`series.spec.ts`:**
    - `createSeries starts its slices at the start of the run`: `createSeries(1800, 1950)` tem as fatias [1800, 1860), [1860, 1920) e [1920, 1950).
    - `addWipArea starts the area at the first slice when the WIP comes from before it`: `addWipArea(createSeries(1800, 1920), 1750, 1830, 2)` dá área 60 na primeira fatia e 0 na segunda.
    - `recordSeriesExit` em 1865 cai na segunda fatia de `createSeries(1800, 1920)`.
  - **`compile-plant.spec.ts`:** `RN-SIM-007: a shift and a steady state compile a start of 0 and an end at the duration`. O teste existente `UC-SIM-002: compiles each element...` ganha `startSec: 0` e `endSec: 28_800`.
- [x] **Passo 2: rodar e ver falhar.** `pnpm nx test sim-engine` · Esperado: FALHA (assinatura de `createSeries`, campos ausentes).
- [x] **Passo 3: implementar.**
  - A compilação devolve `startSec: 0` e `endSec: durationSec`.
  - O laço roda enquanto o próximo evento for `< plant.endSec`. A fotografia sai no primeiro instante `>= plant.startSec + plant.warmupSec`.
  - `addWipArea` final, `summarizeIndicators` (fim e janela), `remainingSecOf`, `repairRemainingSec` e `describeConveyor` usam `plant.endSec`.
  - O índice da fatia é `Math.floor((t − slices[0].startSec) / 60)`. O início da área é `Math.max(fromSec, slices[0].startSec)`.
- [x] **Passo 4: rodar e ver passar.** `pnpm nx test sim-engine --coverage` · Esperado: PASSA, **inclusive o resultado fixo na entrada `0.2.0`**. Isso prova que turno e regime estável não mudaram de valor.

**Diferenças na execução (08/12/2026):**
- **`series.spec.ts`:** os três testes que já existiam passam a chamar `createSeries(0, 150)`, pela assinatura nova. O teste do `recordSeriesExit` se chama `recordSeriesExit finds the slice from the start of the run`.
- **`compile-plant.spec.ts`:** o teste do turno e do regime estável é uma tabela `it.each` com os dois modos, `RN-SIM-007: a $mode compiles a start of 0 and an end at the duration`.

**Commit sugerido:** `refactor(sim-engine): run the replication on an absolute clock from its start`.

---

## Tarefa 3: salvar o estado e devolvê-lo em todo resultado

**Arquivos:**
- Criar:
  - `libs/sim-engine/src/replication/saved-state.ts` (tipos);
  - `libs/sim-engine/src/replication/save-replication.ts`;
  - `libs/sim-engine/src/model/stream-key.ts`;
  - `libs/sim-engine/src/model/describe-structure.ts`.
- Modificar:
  - `libs/sim-engine/src/model/compile-plant.ts` (usa `streamKeyOf`);
  - `libs/sim-engine/src/replication/replication-result.ts`;
  - `libs/sim-engine/src/replication/simulate-replication.ts`;
  - `libs/sim-engine/src/modes/run.ts`;
  - `libs/sim-engine/src/modes/run-result.ts`;
  - `libs/sim-engine/src/version.ts`;
  - `libs/sim-engine/package.json`;
  - `libs/sim-engine/src/tests/fixtures/golden-runs.ts`;
  - `libs/sim-engine/src/index.ts` (exporta os tipos do estado salvo).
- Testar:
  - `libs/sim-engine/src/replication/save-replication.spec.ts`;
  - `libs/sim-engine/src/model/stream-key.spec.ts`;
  - `libs/sim-engine/src/model/describe-structure.spec.ts`;
  - `libs/sim-engine/src/modes/run.spec.ts`;
  - `libs/sim-engine/src/modes/golden-run.spec.ts`.

**Interfaces:**
- Produz:
  - **`StreamPurpose` e `streamKeyOf`:**
    - `type StreamPurpose = 'interarrival' | 'cycle' | 'defect' | 'failure' | 'repair' | 'routing'`;
    - `streamKeyOf(elementId: string, purpose: StreamPurpose): string`.
  - **Os tipos do estado salvo** (campos na decisão técnica "O que o estado salvo guarda"):
    - `SavedState`, `SavedStructure`, `SavedReplication`, `SavedElement`, `SavedPart`, `SavedEvent`;
    - `SavedStream { key: string; state: RandomStream }`;
    - `SavedTimeWeightedValue { value, sinceSec, area }`.

    Todos com campos `readonly`. `SavedStructure` é `{ elements: readonly { id, type }[]; connections: readonly { from, to }[] }`.
  - **`describeStructure`:** `describeStructure(plant: Plant): SavedStructure`, usada pelo `run` e, na tarefa 4, pela verificação. É o único lugar que sabe o que é "a estrutura".
  - **`saveReplication`:** `saveReplication(run: Run): SavedReplication`.
  - **`CompletedReplication.saved: SavedReplication`.**
  - **Resultado:** `RunResult.startSec: number` e `RunResult.savedState: SavedState`.
  - **Versão:** `ENGINE_VERSION = '0.3.0'`.

- [x] **Passo 1: testes que falham.**
  - **`stream-key.spec.ts`:** a tabela `streamKeyOf('m1', 'cycle')` → `'m1:cycle'`, uma linha por propósito. A compilação existente continua achando as mesmas sequências: os testes de `compile-plant.spec.ts` não mudam.
  - **`describe-structure.spec.ts`:** `describeStructure` da `fullPlant` dá o `id` e o `type` de cada elemento e o `from` e o `to` de cada conexão, na ordem do documento.
  - **`save-replication.spec.ts`**, com a linha determinística de 28.800 s, pelo `run(plant, 'base', options).savedState.replications[0]`:
    - **`RN-SIM-007: a shift saves its parts, its pending events and its streams`:**
      - `parts`: as peças 410 e 411, com chegada em 28.700 e 28.770;
      - `nextPartId`: 412;
      - `events`, na ordem de agendamento: o fim de processamento da segunda estação em 28.805 (agendado em 28.750), a chegada da fonte em 28.840 e o fim de processamento da primeira em 28.820 (os dois agendados em 28.770, a chegada primeiro, porque o evento roda antes do movimento das peças);
      - `streams`: as chaves `src1:interarrival`, as de `cycle` e as de `defect` das duas estações, e nada mais.
    - **`RN-SIM-007: the saved state survives JSON`:** `JSON.parse(JSON.stringify(savedState))` é igual a `savedState` com `toStrictEqual`, que, ao contrário do `toEqual`, não ignora campo `undefined`. Isso prova que não há `Infinity` nem `undefined`.

    Os instantes vêm da pesquisa (seção 8). A ordem vem do laço da replicação (`arrive` agenda a próxima chegada; `moveParts` roda depois dos eventos do instante).
  - **`run.spec.ts`:** `UC-SIM-002: a run returns its start and the state it saved`. No turno, `startSec` é 0, e `savedState` traz `engineVersion` `'0.3.0'`, a semente do cenário, `endSec` igual à duração, a estrutura da planta e N replicações.
  - **`golden-run.spec.ts`:** o par [turno, regime estável] na entrada nova `0.3.0`.
- [x] **Passo 2: rodar e ver falhar.** `pnpm nx test sim-engine` · Esperado: FALHA porque `saveReplication`, `describeStructure` e os campos do resultado não existem.
- [x] **Passo 3: implementar.**
  - **Eventos:** `saveReplication` lê os encaixes agendados (`positions[slot] !== -1`) e os ordena pela sequência. Cada um é guardado com o `kind` e o `elementIndex` do encaixe.
  - **Sequências:** a chave de cada encaixe sorteado vem de `streamKeyOf`. A de chegada é `interarrival`, a de fim de processamento é `cycle`, e as de falha e reparo têm o próprio nome. As sequências de roteamento e defeito vêm dos mapas.
  - **Valores:** os vetores por elemento vão por cópia. `Infinity` em `availableSinceSec` vira `null`.
  - **Onde roda:** `simulateReplication` chama `saveReplication` só na replicação completa.
  - **Resultado:** o `run` devolve `startSec: compiled.startSec` e `savedState: { engineVersion: ENGINE_VERSION, seed, endSec: compiled.endSec, structure: describeStructure(plant), replications: completed.map(({ saved }) => saved) }`.
  - **Versão:** sobe o `package.json` e o `ENGINE_VERSION` e acrescenta a entrada `0.3.0` ao `GOLDEN_RUNS`, sem mexer nas outras (`sim-engine.md`, "Quando o resultado muda de propósito").
- [x] **Passo 4: rodar e ver passar.** `pnpm nx test sim-engine --coverage` · Esperado: PASSA.

**Diferenças na execução (08/12/2026):**
- **Replicações nos testes:** o esquema exige pelo menos 5. O teste do estado salvo da linha determinística roda 5 replicações, todas iguais, e confere a `replications[0]`. O teste do JSON roda a `fullPlant` em 1 h com 5 replicações.
- **Versão no `run.spec.ts`:** o teste compara `savedState.engineVersion` com `ENGINE_VERSION`, como o teste existente da versão do resultado, em vez do literal `'0.3.0'`. A troca de versão já é coberta pelo resultado fixo.
- **Nomes dos campos** (o plano só listava o conteúdo):
  - `SavedElement` usa `partIds`, `availableSinceSec`, `decidedPartId`, `down`, `pausedRemainingSec`, `beltRunning`, `beltSec`, `beltSinceSec`, `entryOpen`, `lastEntryBeltSec`, `transitSec` e `spacingSec` (`null` fora da esteira), `arrivalCount`, `lostCount`, `finishCount`, `defectCount` e `statusClock`;
  - `SavedPart` usa `partId`, `arrivalSec`, `entrySec`, `entryBeltSec`, `destination` e `reworkCount`;
  - as contagens do `SavedReplication` ficam soltas (`exitCount`, `leadTimeSumSec`, `scrapCount`, `reworkCount`), sem um objeto `counts`.
- **Ordem guardada:**
  - as sequências vão na ordem dos encaixes sorteados, depois as de defeito e as de roteamento, por elemento;
  - as peças vão por número.
- **Resultado fixo:** a entrada `0.3.0` do par é `fa53985c3c98edb8`. A tarefa 5 a troca pela do trio.

**Commit sugerido:** `feat(sim-engine): save the state of each replication and return it in every result`.

---

## Tarefa 4: compilar o continuar e recusar estados incompatíveis

**Arquivos:**
- Criar: `libs/sim-engine/src/model/check-saved-state.ts`.
- Modificar:
  - `libs/sim-engine/src/model/compile-plant.ts`;
  - `libs/sim-engine/src/model/compiled-plant.ts`;
  - `libs/sim-engine/src/replication/run-options.ts`;
  - `libs/sim-engine/src/errors/simulation-error.ts`.
- Testar:
  - `libs/sim-engine/src/model/check-saved-state.spec.ts`;
  - `libs/sim-engine/src/model/compile-plant.spec.ts` (o teste do continuar como defeito sai);
  - `libs/sim-engine/src/modes/run.spec.ts`.

**Interfaces:**
- Consome: `RunResult.savedState` e `describeStructure` (tarefa 3). Os testes montam o estado salvo com `run(plant, 'first', options).savedState`, no Arrange.
- Produz:
  - **Opções:** `RunOptions.savedState?: SavedState`.
  - **Planta compilada:** `CompiledPlant.savedState: SavedState | null`. No continuar, `startSec = savedState.endSec`.
  - **Verificação:** `findSavedStateIssues(input: SavedStateCheck): RunIssue[]`, com `SavedStateCheck` = `{ plant: Plant, scenario: Scenario, scenarioIndex: number, elements: readonly CompiledElement[], savedState: SavedState | undefined }`. A estrutura vem de `describeStructure(plant)`; as capacidades, a falha e o `transitSec` e o `spacingSec`, de `elements`.
  - **Códigos:** os oito códigos em `RunIssueCode`.

- [x] **Passo 1: testes que falham.** Os testes da tabela do plano de testes, linha "RN-SIM-007, compatibilidade", mais `UC-SIM-002: a continue run returns its mode, its start and a cut of 0` (em `run.spec.ts`, conferindo só os metadados). Plantas:
  - **Fonte e buffer:** a linha `src1 → m1 → b1 → m2 → snk1`, com `m2` lenta, para o buffer encher.
  - **Esteira:** a linha com uma esteira no meio, cortada enquanto há peça em cima.
  - **Reparo:** uma estação com falha fixa cortada durante o reparo (`makeFailingStation`).

  Cada teste confere `code: 'INVALID_PLANT'` e a lista exata de `issues`, com `elementId` e `path`. O teste "aceita" confere `startSec` igual ao `endSec` salvo, `endSec` igual a `startSec + durationSec`, e `warmupSec` 0.
- [x] **Passo 2: rodar e ver falhar.** `pnpm nx test sim-engine` · Esperado: FALHA porque o continuar ainda lança o defeito.
- [x] **Passo 3: implementar.**
  - A `compilePlant` tira o defeito do continuar. Ela chama `findSavedStateIssues` depois de compilar os elementos e lança `INVALID_PLANT` com as `issues`, se houver.
  - O caminho do parâmetro (sobreposição ou elemento) sai do `findEmptyTruncations` para uma função local compartilhada, `paramPathOf`, sem mudar o comportamento dele.
  - Fora do continuar, `savedState` é `null` e `startSec` é 0.
- [x] **Passo 4: rodar e ver passar.** `pnpm nx test sim-engine --coverage` · Esperado: PASSA.

**Diferenças na execução (08/12/2026):**
- **`MISSING_SAVED_STATE`:**
  - a `compilePlant` o lança antes da verificação, e `SavedStateCheck.savedState` passa a ser `SavedState`, sem `undefined`;
  - assim a verificação não tem um ramo impossível ("sem problemas e sem estado"), que daria um mutante equivalente.
- **`paramPathOf`:** fica em `model/param-path.ts`, um arquivo próprio, porque a compilação e a verificação usam a função.
- **Teste `UC-SIM-002: a continue run returns its mode, its start and a cut of 0`:**
  - vai para a tarefa 5;
  - até existir a restauração, uma replicação do continuar começaria vazia em T0, e a primeira saída cairia antes da primeira fatia da série;
  - entre os commits das tarefas 4 e 5, o `run` no continuar ainda não funciona; os dois vão no mesmo PR.
- **Testes além da tabela do plano** (os 6 primeiros vieram da leitura dos mutantes prováveis, e os 3 últimos, dos sobreviventes da mutação nos arquivos novos):
  - o início e o fim de uma conexão trocados, em linhas separadas da tabela da estrutura;
  - buffer e esteira da planta base (sem sobreposição), com o caminho no elemento;
  - esteira com peças, mais comprida e com o mesmo espaçamento;
  - estação em reparo que mantém a falha, e estação funcionando que perde a falha (foco 8);
  - capacidade conferida em qualquer replicação que continua, e não nas que não continuam;
  - estação em reparo e esteira com peças em só algumas replicações;
  - esteira com peças e a mesma correia.
- **Planta da esteira:** ganha um buffer depois da esteira. Assim a primeira sobreposição de `capacity` é de outro elemento, e o teste prova que o caminho procura a esteira certa.
- **Revisão de código (08/12/2026):**
  - o caminho do `SAVED_STATE_CONVEYOR_CHANGED` continua na primeira sobreposição da esteira, mesmo quando ela não muda nada (decisão do usuário: caso raro, e o `elementId` aponta a esteira certa);
  - o `@param scenarioId` do `run` ("in the shift or the steady-state mode") é corrigido na tarefa 5, quando o `run` passa a rodar o continuar.
- **Mutação dos arquivos novos** (`stryker run ... --mutate` em `check-saved-state.ts` e `param-path.ts`): 100%.
  - No `compile-plant.ts`, os sobreviventes são os equivalentes já conhecidos: as mensagens de erro, o cenário desconhecido (o `itemAt` lança o defeito do mesmo jeito) e as chaves de sequência a mais, que não mudam os números das outras.
  - Entre esses, a única linha nova é a mensagem do estado salvo.

**Commit sugerido:** `feat(sim-engine): compile the continue mode and refuse incompatible saved states`.

---

## Tarefa 5: continuar cada replicação do estado salvo

**Arquivos:**
- Criar: `libs/sim-engine/src/replication/restore-run.ts`.
- Modificar:
  - `libs/sim-engine/src/replication/simulate-replication.ts`;
  - `libs/sim-engine/src/tests/fixtures/golden-runs.ts`.
- Testar:
  - `libs/sim-engine/src/modes/continue.spec.ts`;
  - `libs/sim-engine/src/modes/golden-run.spec.ts`.

**Interfaces:**
- Consome: `CompiledPlant.savedState`, `startSec` e `endSec` (tarefas 2 e 4); `RunResult.savedState` (tarefa 3).
- Produz: `restoreRun(run: Run, saved: SavedReplication): void`, só para `simulateReplication`.

- [x] **Passo 1: testes que falham.** Os testes da tabela, linhas "UC-SIM-002 passo 3" e "UC-SIM-002 no `run`", todos pelo `run`.
  - **Igualdade com o regime estável:** compara a continuação de 1.800 s depois de um turno de 1.800 s com o regime estável de 3.600 s e aquecimento de 30 min, na `fullPlant`, com N = 1:
    - `replications[0]` (indicadores e estado final) e `savedState.replications` iguais;
    - `series` igual a `steady.series.slice(30)`;
    - `log` igual aos eventos do regime com `tSec >= 1800`.
  - **Encadeado:** o mesmo, com 3 × 1.200 s contra o regime de 3.600 s com aquecimento de 40 min.
  - **Fila mais curta seguida de percentual:** planta com um buffer de fila mais curta que alimenta duas estações, cujas saídas vão a um buffer por percentual. Com os mesmos cenários, a continuação é igual ao regime estável. Isso prova que a restauração não decide de novo destinos antigos de peças que já saíram do elemento de fila mais curta.
  - **Teto de eventos:** origem na linha determinística de 8 h (411 chegadas, muito mais de 100 passos) com o teto dos testes, e continuação de 360 s com teto de 100 passos, que passa.
  - **Evento no fim da origem:** fonte fixa de 60 s e T = 1.800 s. A chegada de 1.800 s fica pendente no estado salvo e é a primeira do log da continuação, com `tSec` 1.800.
  - **Falha tirada:** estação com falha fixa, funcionando no fim da origem, e um cenário que continua com `failure: null`. Nenhum `fail` no log da continuação.
  - **Reparo em curso com a falha mantida:** estação com falha fixa, em reparo no fim da origem. Na continuação, a próxima falha só vem depois do fim do reparo, uma vez.
  - **Resultado fixo:** o cenário `next` (continuar, 1 h, 5 replicações) entra. O trio é `[turno, regime estável, run(goldenPlant, 'next', { ...options, savedState: turno.savedState })]`, e a impressão da entrada `0.3.0` é trocada pela do trio (decisão técnica "Versão do motor").
- [x] **Passo 2: rodar e ver falhar.** `pnpm nx test sim-engine` · Esperado: FALHA porque a continuação começa vazia.
- [x] **Passo 3: implementar.** `simulateReplication` chama `restoreRun` com `itemAt(plant.savedState.replications, replication)` quando o estado existe; senão, agenda chegadas e falhas em 0, como hoje. `restoreRun` faz, em ordem:
  1. copia os campos de cada elemento e das peças, sem compartilhar referência com o estado recebido;
  2. reconstrói as sequências pela chave, copiando a guardada quando existe;
  3. reagenda os eventos guardados, na ordem, descartando os sem encaixe;
  4. agenda a primeira falha, a partir de T0, só das estações com falha cuja replicação salva não tem evento de falha nem de reparo pendente (a origem não tinha falha ali);
  5. em cada elemento, na ordem do documento, cuja primeira peça está pronta para sair (`availableSinceSec` finito), com destino "fila mais curta", e cuja regra não é mais essa: decide o destino de novo, pela regra nova, como peça boa. As outras peças têm o destino decidido quando ficam prontas, como hoje.
- [x] **Passo 4: rodar e ver passar.** `pnpm nx test sim-engine --coverage` · Esperado: PASSA.

**Diferenças na execução (09/12/2026):**
- **Vermelho:** os 17 testes falharam antes do código com `Index -N is outside the array`: a continuação começava vazia em 0, e a primeira saída caía antes da primeira fatia da série.
- **N = 5, e não 1:** o esquema exige ao menos 5 replicações por cenário. As igualdades com o regime estável comparam os indicadores e o estado final da replicação 0, a série da execução, o log e o estado salvo das 5 replicações.
- **Planta "fila mais curta seguida de percentual":**
  - a do plano (duas estações que levam a um buffer por percentual) não tem peça com destino antigo "fila mais curta" num elemento que sorteia: as peças que saíram do buffer de fila mais curta ficam nas estações, em processo, e as estações têm uma só saída;
  - a usada tem o buffer `b1` (fila mais curta) com duas saídas: a estação `m1`, que divide por percentual entre `m2` e o sumidouro, e o buffer `bA`, que divide por percentual entre `m2` e `m3`;
  - assim o teste pega os dois descuidos possíveis da restauração: decidir de novo a peça em processo numa estação que sorteia (`m1`) e a peça que não é a primeira num buffer que sorteia (`bA`).
- **Teste da troca de regra:** buffer de fila mais curta com duas estações de 1.000 s, as duas ocupadas no fim da origem, e a continuação troca a regra por percentual 50/50. O teste confere que a peça 5, a primeira do buffer, sai dele na continuação, sem depender da estação que o sorteio escolhe.
- **Teste das replicações por número:** a origem tem 6 replicações, e a continuação e o regime estável, 5. Isso cobre também o foco 5 ("N menor: as N primeiras continuam").
- **`drawnStreamKey` em `run-state.ts`:** o mapa do tipo de evento para o propósito da sequência estava em `save-replication.ts`, e a restauração também precisa dele. Fica num lugar só, pela decisão técnica "Chave de cada sequência".
- **`TimeWeightedValue`:** a documentação passa a dizer "depois que a replicação começa, mude só por `changeTimeWeightedValue`", porque a restauração copia os campos direto.
- **Documentação do `run` e do `simulateReplication`:** falam do modo continuar (a correção do `@param scenarioId` registrada na tarefa 4).
- **Resultado fixo:** a impressão da `0.3.0` passa de `fa53985c3c98edb8` (par) para `975b241e6201756b` (trio).
- **Sonda descartada:** um spec temporário confirmou que o turno da linha carregada do teste da RN-SIM-011 avisa (`activeRatio` 0,90). O spec foi apagado.
- **Revisão de código (09/12/2026), com a primeira mutação de `restore-run.ts` em 93,75% (5 sobreviventes):**
  - **Falha acrescentada:** a restauração confere se o encaixe de falha ou o de reparo ficou agendado na fila, em vez de varrer os eventos guardados de cada estação. É o mesmo critério, custa menos e acaba com os 3 sobreviventes da varredura.
  - **Peça presa na fila mais curta:** sai a condição "a regra não é mais fila mais curta". Com essa regra, decidir de novo devolve o mesmo destino sem sortear, então a condição era um mutante equivalente.
  - **Teste novo `RN-SIM-007: a finished part waiting for the shortest queue is routed again as a good part`:** a estação termina a peça e quebra no mesmo instante, fica em reparo no fim da origem, e a continuação troca a regra para qualidade. O teste passou já com o código existente; ele mata o sobrevivente "como peça defeituosa".
  - **Sequências sem uso levadas adiante (decisão do usuário):** a decisão técnica "Sequências que não existiam na origem" dizia que as guardadas sem uso eram ignoradas. Assim, uma sequência que some numa continuação (uma falha tirada, um percentual que vira fila mais curta) recomeçaria do início se voltasse depois, repetindo os números já sorteados. Agora o `Run` ganha `carriedStreams`, a restauração põe ali as sequências guardadas que a planta não usa, e o salvamento as devolve depois das outras. A RN-SIM-007 ganha a frase correspondente. Teste novo: `RN-SIM-007: a stream the continuation does not use is saved for a later one` (vermelho antes do código: o estado salvo não tinha `b1:routing`).
- **Mutação** (`stryker run ... --mutate` em `restore-run.ts`, `save-replication.ts` e no trecho novo do `simulate-replication.ts`), depois da revisão: 100%.

**Commit sugerido:** `feat(sim-engine): continue each replication from its saved state`.

---

## Tarefa 6: propriedade da igualdade e fechamento

**Arquivos:**
- Modificar:
  - `libs/sim-engine/src/replication/properties.spec.ts`;
  - `docs/architecture/sim-engine.md`;
  - `docs/plans/2026-11-04-roteiro-motor.md`;
  - `docs/plans/README.md`;
  - este plano.

- [x] **Passo 1: propriedade.** `RN-SIM-007: a shift continued for the same length equals the steady state that ran through it, for any plant`.
  - **Entrada:** `arbitraryPlant()`, com os cenários `first` (turno de 0,5 h), `next` (continuar de 0,5 h) e `steady` (regime de 1 h com aquecimento de 30 min).
  - **Replicação 0:** indicadores, estado final e `saved` iguais; a série é `steady.series.slice(30)`; o log são os eventos com `tSec >= 1800`.
  - **Configuração:** `seed: 42`, `numRuns: 100`.

  É um teste escrito depois do código. Ele precisa matar mutantes do `restore-run.ts` na mutação; os que sobreviverem vão para o relatório.
- [x] **Passo 2: mutação.** `pnpm nx run sim-engine:mutate` · Esperado: pelo menos 80%. Ler cada sobrevivente novo e registrar em `sim-engine.md` como faltando teste ou equivalente.
- [x] **Passo 3: docs.**
  - **`sim-engine.md`:** seção "Continuar (sub-plano 6c)", com o relógio absoluto, o estado salvo, a restauração, os códigos, a versão `0.3.0` com a impressão nova, "Testes do sub-plano 6c" e "Mutação (sub-plano 6c)".
  - **Roteiro:** linha 6c "Concluído (DD/MM/AAAA)".
  - **Índice e plano:** status "Concluído".
- [x] **Passo 4: verificação final.** `pnpm nx run-many -t lint typecheck test` e `pnpm exec prettier --check .` · Esperado: tudo passa; ler a saída inteira do lint.

**Diferenças na execução (09/12/2026):**
- **Propriedade no nível da replicação**, como a do corte: o turno roda pelo `run` (5 replicações, sem log) só para dar o estado salvo, porque o esquema exige 5 replicações no cenário; a continuação e o regime rodam só a replicação 0. Medido: 1,6 s, contra 1,0 s da propriedade do corte (o plano estimava menos de 2×).
- **Mutação completa:** 94,98%, em 164 min, contra 84 no 6b; o único sobrevivente nas linhas do 6c é a mensagem do erro do estado salvo, equivalente (detalhes em `sim-engine.md`, "Mutação (sub-plano 6c)").
- **`sim-engine.md`:** além das seções novas, as frases das seções anteriores que o 6c deixou erradas ("o modo `continue` é defeito até o 6c", "fatias desde 0", a forma da `CompiledPlant`, o argumento de `takeStatisticsSnapshot`, os campos do `RunResult`) ganharam a forma de hoje ou uma remissão à seção do continuar.

**Commit sugerido:** `test(sim-engine): check that continuing a shift equals the steady state, for any plant`, e `docs: close sub-plan 6c`.

---

## Revisão

| # | Achado | Fonte | Aceito? | Motivo |
| --- | --- | --- | --- | --- |
| 1 | Interfaces da tarefa 4 com uma frase de dúvida sobre de onde vinha o estado salvo | autorrevisão | Sim | Reescrita |
| 2 | Campo `applied` sobrando na entrada da verificação | autorrevisão | Sim | A verificação usa só `plant` e os elementos compilados |
| 3 | Ordem dos eventos salvos da linha determinística errada | autorrevisão | Sim | Refeita pelo laço: o fim da segunda estação foi agendado antes da chegada e do fim da primeira |
| 4 | Foco 12 (evento em T0) sem teste | autorrevisão | Sim | Teste na tarefa 5 |
| 5 | Foco 8 (falha tirada com a estação funcionando) sem teste | autorrevisão | Sim | Teste na tarefa 5 |
| 6 | Esteira com a entrada fechada sem teste | autorrevisão | Sim | Depois trocado pelo achado 15 |
| 7 | A restauração poderia alterar o estado salvo recebido | autorrevisão | Sim | Restrição global e teste de dois `run` do mesmo estado |
| 8 | Determinismo do continuar (linha do roteiro) sem teste com o nome da regra | autorrevisão | Sim | `RN-SIM-001: two continuations from the same saved state give identical results` |
| 9 | Linha sobre o debate entre agentes na tabela de decisões | autorrevisão | Sim | Não é decisão do plano; saiu |
| 10 | O passo 4 da restauração agendaria falha numa estação em reparo, que já tem o reparo pendente: defeito no `scheduleSlot` ou falha dupla | plan-reviewer | Sim | Conferido em `stations.ts` (`failStation` agenda o reparo; `repairStation`, a falha). Só estações sem evento de falha nem de reparo pendente; foco 21 e teste |
| 11 | O novo roteamento pegaria destinos antigos (`enter` não apaga o destino) e sortearia números a mais, quebrando a igualdade | plan-reviewer | Sim | Conferido em `move-parts.ts`. Só a primeira peça pronta; teste com fila mais curta seguida de percentual |
| 12 | RN-SIM-008, 015, 018 e 019 contradizem o continuar e não estavam na tarefa 1; "Em aberto" da RN-SIM-007 ficava | plan-reviewer | Sim | Conferido em `simulation.md`. Passos 1 e 2 da tarefa 1 |
| 13 | Helper `saveRun` sem spec e repetindo o `run`; "estrutura" sem função dona | plan-reviewer | Sim | O `run` devolve o estado já na tarefa 3; `describeStructure` é a função dona; o helper saiu |
| 14 | `toEqual` ignora `undefined` no teste do JSON | plan-reviewer | Sim | `toStrictEqual` |
| 15 | Conferência antes do Act no teste do teto | plan-reviewer | Sim | Origem de 8 h, com mais de 100 passos pela construção |
| 16 | Caminho do problema da esteira ignorava a sobreposição | plan-reviewer | Sim | Caminho da primeira sobreposição da esteira, senão o do elemento |
| 17 | Esteira vazia com a entrada fechada não acontece | plan-reviewer | Sim | O espaçamento não passa do trânsito; o caso saiu, e a regra ficou "esteira com peças" |
| 18 | O teto de eventos não protege da alocação pelo `nextPartId` | plan-reviewer | Sim | Linhas de segurança corrigidas; tetos na pendência do Zod |
| 19 | Referência "T5" errada para a M/M/1 com k peças | plan-reviewer | Sim | É o caso 4 da seção 8 |
| 20 | Pressupostos a confirmar: eventos já sorteados mantidos; estado de outro cenário e duração diferente aceitos; capacidade da esteira; peça decidida de novo como boa; falha pendente descartada | plan-reviewer | Em parte | Os três primeiros grupos vão ao usuário. "Peça boa" é fato do código (taxa 0 nunca sorteia defeito). A falha descartada segue de "aceitar troca de parâmetros" e vai junto da primeira pergunta |
