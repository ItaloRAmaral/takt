# Plano: falhas, defeitos, esteira, roteamento e retrabalho (sub-plano 5)

| Campo | Valor |
| --- | --- |
| Status | Concluído (30/11/2026) |
| Data | 26/11/2026 |
| Pedido | "pode começar o planejamento do sub-plano 5" (26/11/2026), para a linha 5 do roteiro aprovado: "Falhas e reparos, defeitos, refugo, esteira, regras de roteamento (por qualidade, por percentual, fila mais curta, com desempate), limite de retrabalho; OEE e gargalo" |
| Contexto | [Roteiro](2026-11-04-roteiro-motor.md) (linha 5, interfaces, segurança, pendências do 5), [UC-SIM-002](../product/use-cases/uc-sim-002-executar-simulacao.md) passos 4 e 6, [RN-SIM-004 a 006, 010 e 013 a 018](../product/rules/simulation.md), [códigos](../product/rules/README.md) (`PLANT_DEADLOCK`), [PDR-0014](../pdr/0014-roteamento-definido-pelo-usuario.md), [PDR-0022](../pdr/0022-modelo-de-fluxo-da-planta.md), [ADR-0011](../adr/0011-motor-de-simulacao-e-esquema.md) itens 3, 5, 6 e "Riscos de segurança", [ADR-0013](../adr/0013-erros-esperados.md), [ADR-0009](../adr/0009-estrategia-de-testes.md), [ADR-0014](../adr/0014-log-e-exp-proprios-no-motor.md), [ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md), [simulation.md](../product/simulation.md) (indicadores e validação), [sim-engine.md](../architecture/sim-engine.md), [pesquisa da literatura do motor](../research/literatura-do-motor.md) (OEE, gargalo, fila mais curta, disponibilidade, retrabalho), [pesquisa do modelo de fluxo](../research/modelo-de-fluxo-da-planta.md) e debates, [plano do sub-plano 4](2026-11-26-motor-nucleo-e-linha-simples.md), [code-style.md](../architecture/code-style.md) seções 3, 5, 7 e 10 |
| Roteiro | [Esquema da planta e motor (marco 1)](2026-11-04-roteiro-motor.md), sub-plano 5 |

**Objetivo:** uma replicação do turno passa a rodar toda planta válida do esquema v1: falhas e reparos no relógio de calendário, defeitos com retrabalho até o limite e refugo, esteira por comprimento e velocidade, as três regras de roteamento e a linha travada; e devolve também OEE por estação e o gargalo.

**Arquitetura:** o código continua em `libs/sim-engine/src`, nas pastas por conceito do sub-plano 4. `model/` compila tudo o que hoje recusa. `events/` ganha os tipos de evento novos e o cancelamento de uma posição. `replication/` se divide por conceito: o estado da replicação, as estações (processamento, falha, reparo), a esteira, o movimento e o roteamento, e a linha travada. Os indicadores e o estado final ficam num arquivo próprio. `stats/` ganha o OEE e o gargalo. A função pública `run` continua sendo do sub-plano 6.

**Regras e registros:** UC-SIM-002 (passos 4 e 6; a extensão nova 4b); RN-SIM-001, 004, 005, 006, 010, 013 a 018, e as novas RN-SIM-019 e 020 (tarefa 1); PDR-0014; PDR-0022, itens 1 a 8; ADR-0011, itens 3, 5, 6 e "Riscos de segurança"; ADR-0013; ADR-0009; ADR-0014; ADR-0015.

## Restrições globais

- **Só o modo turno.** `continue` e `steadyState` continuam como defeito na compilação até o sub-plano 6. Uma replicação por chamada.
- **Entrada já validada** pelo `validatePlant` (ADR-0008). O motor não revalida o que o esquema garante: regra presente com mais de uma saída, regra por qualidade em estação com defeito, percentuais que somam 100, refugo como elemento de refugo, limite de retrabalho de 0 a 10, e tempo de falha fixo acima de 0.
- **Sequências por chave** (roteiro, interface do gerador): `<id>:failure` e `<id>:repair` em toda estação com `failure` diferente de `null`; `<id>:defect` em **toda** estação; `<id>:routing` em todo elemento com regra `byPercentage`. As chaves que já existem (`interarrival`, `cycle`) não mudam. Cada chave é independente das outras, então os números aleatórios comuns valem (RN-SIM-010).
- **Sorteio sempre consumido** (pendência do 4): toda estação sorteia um uniforme de defeito em cada fim de processamento, mesmo com `defectRate` 0, sem ramo no código. Toda peça roteada por percentual sorteia um uniforme, uma vez por elemento. Como cada propósito tem a própria sequência, sortear ou não com p = 0 não muda nenhum resultado; a regra existe para o código não ter o ramo, e nenhum teste a afirma.
- **Recursos ainda não implementados:** do fim da tarefa 3 até a tarefa que implementa cada recurso, `createRun` lança defeito (erro sem `code`) para esteira, refugo, `defectRate` acima de 0, falha e regra diferente de uma saída única. Cada tarefa tira a sua parte. Assim a compilação já aceita tudo, e nenhuma replicação ignora um recurso em silêncio.
- **Tempo em segundos**, `number`. Nenhuma função aproximada de `Math` nem `**` (ADR-0014). O trânsito da esteira é `lengthM / speedMPerMin × 60`, sem `log` nem `exp`.
- **Nenhuma comparação de `number` decide se um evento aconteceu.** Um evento agendado liga um estado (chegou ao fim da esteira, há espaço na entrada, o reparo acabou). Todo atraso recalculado sai de `Math.max(0, …)`, para que um arredondamento nunca agende no passado.
- **Erros:** um defeito é `Error` sem `code` (ADR-0013). A linha travada **não** lança erro dentro da replicação, que devolve o desfecho `deadlocked`. O `run` do sub-plano 6 lança `PLANT_DEADLOCK` uma vez, com a contagem (decisões técnicas). As mensagens levam só IDs (ADR-0007).
- **Movimentos contam no teto de eventos.** Cada peça que anda soma 1 ao contador de `limits.eventCount`, que passa a contar "eventos processados e movimentos de peças". Sem isso, uma planta válida faz o `moveParts` mover a mesma peça para sempre dentro de um instante (foco 25). Os testes do sub-plano 4 que usam o valor exato do teto mudam de número.
- **Nenhuma dependência nova.**

## Decisões tomadas com o usuário

| Pergunta | Resposta | Data |
| --- | --- | --- |
| Fila mais curta: o que é fila, destino cheio e desempate (pendência do roteiro; nenhuma fonte define) | A fila é o número de peças que o destino guarda: no buffer, as peças; na estação, 0 ou 1, contando a bloqueada; na esteira, as peças na correia; na expedição e no refugo, 0. A peça escolhe só entre os destinos com vaga naquele instante, então nunca espera um destino cheio se outro tem vaga. O empate segue a ordem das conexões de saída na planta, como na RN-SIM-018. Rejeitados: empate por sorteio (o aluno não preveria o destino) e fila só com as peças em espera (trataria a estação ocupada como vazia) | 26/11/2026 |
| Definição do OEE (pendência do roteiro; pesquisa: só uma leitura fecha o caso dos 94,1%) | Por estação. D = (T − tempo em reparo) / T. P = `idealCycleSec` × peças terminadas / (T − tempo em reparo), então faminto e bloqueado viram perda de desempenho. Q = terminadas sem defeito / terminadas na estação: a peça mandada ao retrabalho conta como perda na estação do defeito (OEE.com, *first pass yield*). P não tem teto em 1. O OEE da linha é o da estação gargalo. Rejeitados: D pela leitura da ISO 22400-2 dos fornecedores (tempo processando / T), que pune o faminto e não fecha os 94,1%; e Q pelo rendimento final, que esconde o retrabalho | 26/11/2026 |
| O que é "peça retrabalhada" no desempate da RN-SIM-014 | Toda peça com contador de retrabalho acima de 0, em todo elemento por onde passar depois. Rejeitado: só a peça que volta pela conexão do retrabalho | 26/11/2026 |
| Destino sorteado por percentual cheio, com outro livre (pesquisa: decisão em aberto; achado do revisor) | A peça espera o destino sorteado, e os percentuais valem de verdade. Rejeitado: tentar outro destino com vaga, como o "Priority" do Simul8, que desfaz os percentuais com a linha carregada | 26/11/2026 |
| Teste de 94,1% de disponibilidade, listado no 5 pelo roteiro aprovado | Vai para o sub-plano 6, com o modo regime estável. O 5 testa o mesmo mecanismo no turno de 480 min (0,94291) | 26/11/2026 |

## Decisões técnicas deste plano

Pendências do roteiro e lacunas resolvidas sem pergunta, porque seguem de uma regra aceita ou não mudam número de produto:

| Pendência ou lacuna | Decisão | Motivo |
| --- | --- | --- |
| Quando a peça escolhe o destino | Quando fica pronta para sair do elemento: na estação, no fim do processamento; na fonte e no buffer, quando chega à frente da fila; na esteira, quando chega ao fim. Uma vez por passagem da peça pelo elemento. Na fila mais curta, a escolha acontece na hora de andar, entre os destinos com vaga | Uma regra só para os três casos; a regra por qualidade precisa do defeito sorteado no fim |
| Ordem dos destinos no sorteio por percentual | A ordem de `shares` na regra; o destino é o primeiro `i` com 100·u < soma de `sharePct` até `i` | Determinístico e legível no documento |
| Quando sobe o contador de retrabalho | Quando a regra por qualidade manda a peça ao retrabalho, no fim do processamento | RN-SIM-006: "o contador sobe nesse envio"; a peça já disputa a entrada do destino como retrabalhada |
| Primeira falha | Conta desde o instante 0, com a máquina como recém-reparada | É a condição do caso de 94,29% no turno de `simulation.md` ("começando com a máquina ligada") |
| Falha com peça terminada (estação bloqueada) | A peça fica até o fim do reparo. Depois, volta a disputar pela hora em que terminou | RN-SIM-015 ("nada entra nem sai"); RN-SIM-018 (espera há mais tempo) |
| Ordem dos tipos no mesmo instante | `finishProcessing`, `repair`, `failure`, `conveyorExit`, `conveyorSpace`, `arrival`. As peças só andam depois de todos os eventos do instante (sub-plano 4). O fim antes da falha é **obrigatório**: a peça termina no instante t, conta no `finishCount` e espera desde t. Com a falha antes, o fim seria cancelado com 0 s restantes e repetido no fim do reparo. Isso mudaria a ordem de quem espera há mais tempo e, com um reparo que passa do fim do turno, o OEE. Entre os outros tipos, a ordem muda só o log | RN-SIM-018 (fim antes de chegada; espera há mais tempo); RN-SIM-015 |
| Fim de processamento durante o reparo | A falha cancela o fim pendente (`cancelSlot`) e guarda o restante; o reparo agenda o fim de novo em "fim do reparo + restante" | O *heap* do 4 recusa reagendar uma posição pendente |
| Esteira | Um relógio de correia por esteira: os segundos em que a correia andou. Cada peça guarda a leitura desse relógio quando entrou. Ela chega ao fim quando a correia andou `transitSec` desde a entrada. A entrada exige menos de `capacity` peças e uma correia que andou `spacingSec = transitSec / capacity` desde a última entrada. Dois eventos por esteira: chegada da primeira peça ao fim, e espaço na entrada. A correia para quando a primeira peça está no fim e não sai no instante; aí os dois eventos são cancelados, e o que falta fica guardado. Ela volta a andar no instante em que essa peça sai, e os eventos são reagendados. Uma peça pode entrar com a correia parada, se o espaço já estava liberado. O log registra `conveyorStop` e `conveyorStart` só quando a correia termina o instante em outro estado | RN-SIM-016; "gaps do not get squashed" (Simul8) e o espaçamento de entrada da pesquisa (D7) |
| Linha travada: o que conta | Um elemento conta como **preso** quando não tem vaga e a primeira peça dele está pronta, mas nenhum destino possível dela tem vaga. Isso vale para a estação bloqueada fora de reparo, o buffer cheio e a esteira parada sem vaga (por capacidade ou por espaçamento, como no `hasRoom`). Não contam: estação processando ou em reparo (a pendência "sem contar máquina em reparo"), esteira andando, fonte, expedição e refugo. Destinos possíveis: o escolhido, ou todas as saídas na fila mais curta. Tira-se de `S` (os presos) todo elemento com um destino possível fora de `S`, e repete-se até nada mudar. A linha travou se sobrar algum elemento de `S` num ciclo dentro de `S`; o resultado mostra esses, na ordem do documento | RN-SIM-017 ("esperam umas pelas outras em ciclo"); uma máquina em reparo pode voltar a andar, então a detecção espera o reparo acabar; os elementos que só esperam pelo ciclo não fazem parte dele |
| Quando procurar a linha travada | No fim de todo instante em que uma estação terminou uma peça, uma peça entrou num buffer, um reparo acabou ou uma esteira parou, e só quando pelo menos dois elementos estão presos (uma contagem sem alocação vem antes). Buffers enchem uns aos outros em instantes só com chegadas (achado 2 do revisor), então "só fins, reparos e paradas" não basta. Mas saída de peça só abre vaga, e entrada em estação, expedição ou refugo não prende ninguém, então "qualquer movimento" é amplo demais (revisão de código da tarefa 6) | Correção sem varredura nos instantes em que nada pode prender; custo medido no sub-plano 9 |
| Desfecho da replicação travada | `simulateReplication` para no instante e devolve `{ outcome: 'deadlocked', replication, deadlock: { tSec, elementIds }, log }`, sem indicadores. A replicação normal devolve `{ outcome: 'completed', … }`. O sub-plano 6 roda todas, conta as travadas e lança `PLANT_DEADLOCK` uma vez | RN-SIM-017 (contar quantas travaram, sem média das outras); ADR-0013 (um erro esperado é lançado uma vez, no fim) |
| Contagem da qualidade | Por estação: `finishCount` (fins em [0, T)) e `defectCount` (fins defeituosos), inclusive passagens de retrabalho | Decisão do OEE acima |
| Casos sem divisor no OEE | O OEE é sempre um número: D × P × Q = `idealCycleSec` × terminadas sem defeito / T, e o motor o calcula por essa forma. Sem nenhum fim, Q é `null` e o OEE é 0. Sem tempo disponível (em reparo o turno todo), P é `null` e o OEE é 0. Sem estação na planta, o gargalo e o OEE da linha são `null` | Uma razão 0/0 não é número, mas o produto tem forma fechada que nunca divide por 0; segue o `null` do lead time do 4 para P e Q |
| Gargalo | A estação de maior `busyRatio + downRatio`, com empate para a primeira no documento. A incerteza entre replicações é do sub-plano 6 | `simulation.md` ("processando ou em reparo"); Roser et al. (2001) |
| Arquivo da replicação | O `simulate-replication.ts` (495 linhas) se divide por conceito, com cada função exportada documentada: `replication/run-state.ts`, `stations.ts`, `conveyors.ts`, `move-parts.ts`, `routing.ts`, `deadlock.ts`, `summarize-replication.ts`; `stats/oee.ts` | Com falha, esteira, roteamento e linha travada, o arquivo passaria de 1.000 linhas; cada arquivo é uma intenção com nome (guia, seção 3) |

## Foco de revisão

1. Falha e fim de processamento no mesmo instante, na mesma estação: a peça sai no fim do reparo.
2. Reparo de 0 s: a falha e o reparo caem no mesmo instante, e a estação volta ao estado anterior sem nenhuma peça andar no meio.
3. Tempo até a falha minúsculo (exponencial com média de 0,001 s) e reparo de 0 s: `SIMULATION_LIMIT_EXCEEDED` com `limit: 'eventCount'`, nunca um laço sem fim.
4. Falha com a estação bloqueada: a peça terminada fica, mesmo com o destino livre, e sai no fim do reparo.
5. Falha com a estação faminta: nenhuma peça entra durante o reparo.
6. Falha com a estação processando: a peça termina o restante depois do reparo.
7. Reparo que passa do fim do turno: o estado final mostra o reparo e o processamento que faltam.
8. Peça defeituosa sem saída de retrabalho, ou com limite 0: vai para o refugo no primeiro defeito.
9. `defectRate` 0 com regra por qualidade: nenhuma peça defeituosa, e o sorteio é consumido.
10. Destino sorteado por percentual cheio, com o outro livre: a peça espera.
11. Fila mais curta com todos os destinos cheios: a peça espera e escolhe quando algum abrir vaga.
12. Fila mais curta com expedição ou refugo entre os destinos: fila 0, sempre com vaga.
13. Esteira de capacidade 1: a próxima peça só entra depois que a anterior sai do fim.
14. Atraso recalculado da esteira nunca negativo.
15. Esteira com várias entradas (puxa a que espera há mais tempo) e com regra de roteamento na saída.
16. Linha travada: um ciclo de dois elementos; um buffer cheio que só alimenta o ciclo fica fora da lista; uma estação em reparo adia a detecção; na fila mais curta, uma saída livre impede a trava.
17. Replicação travada pedida com log: o log vem até o instante da trava.
18. OEE sem fim, sem tempo disponível e planta sem estação: P ou Q `null`, OEE 0, e gargalo `null` sem estação, como nas decisões técnicas.
19. Ciclo real menor que o ideal: P acima de 1, sem teto.
20. `reworkLimit` sobreposto pelo cenário: vale o do cenário.
21. Normal truncada sem massa no tempo até a falha ou no reparo, no elemento ou numa sobreposição: `EMPTY_TRUNCATION` no caminho do campo.
22. Fonte que manda peças ao refugo por percentual: contam como refugo, não como vazão.
23. Destino de retrabalho que é um buffer ou uma esteira: o contador sobe do mesmo jeito.
24. Estação sem defeito com regra por percentual ou fila mais curta.
25. Peça que vai e volta entre dois buffers no mesmo instante (`b2` com fila mais curta para `b1` e para a expedição, `b2→b1` primeiro): `SIMULATION_LIMIT_EXCEEDED`, nunca um laço sem fim.
26. Buffers que se enchem um ao outro num instante só de chegadas: linha travada detectada nesse instante.

## Segurança

| Ameaça (ADR de origem) | Como este plano trata | Tarefa e teste |
| --- | --- | --- |
| Planta desenhada para travar o motor (ADR-0011) | Linha travada detectada e devolvida como desfecho; falhas e reparos sem fim param no teto de eventos; movimentos contam no teto, então uma peça que vai e volta num instante também para; o limite de retrabalho de 0 a 10 vem do esquema | 4: `UC-SIM-002: a part moving back and forth at one instant stops with SIMULATION_LIMIT_EXCEEDED`; 6: `RN-SIM-017: ...`; 7: `UC-SIM-002: endless failures and repairs stop with SIMULATION_LIMIT_EXCEEDED` |
| Tempo não finito ou negativo no laço de eventos (pendência do 1) | `scheduleSlot` continua recusando tempo não finito; os atrasos da esteira e do reparo saem de `Math.max(0, …)` | 8: `RN-SIM-016: a belt that stops and restarts keeps the spacing` (atrasos recalculados); 2: testes do `cancelSlot` |
| Poluição de protótipo (ADR-0008) | Sem mudança: o `applyScenario` aplica campo a campo, inclusive `failure` e `routing` | Teste existente do 4 |
| Log de eventos muito grande (ADR-0011) | Sem mudança: log só com `recordLog: true`; a replicação travada devolve o log só se foi pedido | 6: `RN-SIM-017: a deadlocked replication returns its log only when asked` |
| Código do motor acessando o DOM ou a rede (ADR-0011) | Sem mudança: `tsc` sem `DOM` e lint, com conformidade | — |
| Dado do usuário em mensagem de erro ou log (ADR-0007) | Mensagens e `deadlock.elementIds` só com IDs, que o esquema restringe ao padrão ASCII | Revisão de código |
| Corpo enorme (ADR-0008) | Sem mudança: o esquema limita a 500 elementos; o teto do motor vem das opções | — |

## Plano de testes

| Requisito, regra ou linha do foco de revisão | Nível | Teste | Tarefa |
| --- | --- | --- | --- |
| Lista de eventos: tipos novos e cancelamento | unitário e propriedade | `takes events by time, then kind (finish, repair, failure, conveyor exit, conveyor space, arrival), then scheduling order`; `a cancelled slot no longer comes out and can be scheduled again`; `refuses to cancel a slot that is not scheduled`; propriedade `takes every scheduled and not cancelled event once, in (time, kind, sequence) order` | 2 |
| Compilação de tudo | unitário | quatro testes `UC-SIM-002: compiles a <regra> rule ...` (`byQuality` com e sem retrabalho, `byPercentage`, `shortestQueue`; a saída única está no teste da planta padrão); `UC-SIM-002: compiles a conveyor into transit and spacing in seconds` (5 m, 10 m/min, capacidade 5 → 30 s e 6 s); `UC-SIM-002: compiles failures, defects and scraps`; `RN-SIM-010: assigns failure, repair, defect and routing streams by key`; `RN-SIM-006: compiles the rework limit of the scenario` (foco 20) | 3 |
| Foco 21 | unitário | `UC-SIM-002: refuses failure times with no probability with EMPTY_TRUNCATION at the element or at the override` | 3 |
| Roteamento e refugo (RN-SIM-004, 005, 019) | unitário | `pickShare` (tabela de uniformes nas bordas); `chooseShortestQueue` (tabela); `RN-SIM-019: shortest queue sends the part to the destination holding fewest parts, ties by connection order, only to one with room` (focos 11, 12); `RN-SIM-019: a part waits for the destination it drew` (foco 10); `RN-SIM-005: percentage routing splits 70/30 within the 95% interval`; `UC-SIM-002: parts sent to a scrap count as scrap, not throughput` (foco 22); `RN-SIM-019: a station without defects may route by percentage` (foco 24); `RN-SIM-019: a sink among shortest-queue destinations always has room` (foco 12); `UC-SIM-002: a part moving back and forth at one instant stops with SIMULATION_LIMIT_EXCEEDED` (foco 25) | 4 |
| Defeito e retrabalho (RN-SIM-006, 014, 018) | unitário | `RN-SIM-006: a part goes to scrap at the defect after its last allowed rework, counting reworks across stations`; `RN-SIM-006: a defective part goes to scrap with no rework exit or a limit of 0` (foco 8); `RN-SIM-004: byQuality sends good parts to the good exit and draws the defect even at a rate of 0` (foco 9); `RN-SIM-018: on a tie, a part that was reworked is pulled first`; `RN-SIM-006: a rework exit through a buffer counts the rework` (foco 23); `RN-SIM-006: passes per part follow (1 − p^(n+1))/(1 − p) and scrap p^(n+1)` (estatístico) | 5 |
| Linha travada (RN-SIM-017) | unitário | `findDeadlockCycle` (tabela: ciclo, cadeia que alimenta um ciclo, fila mais curta com escape, nada preso); `RN-SIM-017: a rework loop with blocking deadlocks at 35 s in m1 and rw1`; `RN-SIM-017: buffers that fill each other at an arrival instant deadlock` (foco 26); `RN-SIM-017: a deadlocked replication returns its log only when asked` (foco 17) | 6 |
| Falhas (RN-SIM-015) | unitário e estatístico | `RN-SIM-017: a station under repair is not counted as stuck: the deadlock is found when the repair ends` (foco 16); `RN-SIM-015: a failure interrupts processing and the part finishes the remainder after the repair` (foco 6); `RN-SIM-015: no part enters a station under repair` (foco 5); `RN-SIM-015: a finished part stays in a station under repair, even when the next station frees` (foco 4); `RN-SIM-015: a repair of 0 s returns the station to its state at the same instant` (foco 2); `RN-SIM-015: a part that finishes at the instant of a failure counts at that instant and leaves at the end of the repair` (foco 1); `UC-SIM-002: endless failures and repairs stop with SIMULATION_LIMIT_EXCEEDED` (foco 3); `UC-SIM-002: the final state shows the repair and the processing left` (foco 7); `UC-SIM-002: availability over 1000 shifts of 480 min matches 0.94291 with MTBF 240 min and MTTR 15 min (calendar clock)` | 7 |
| Esteira (RN-SIM-016) | unitário | `RN-SIM-016: a part crosses 5 m at 10 m/min in 30 s`; `RN-SIM-016: parts enter a conveyor every 6 s of belt movement`; `RN-SIM-016: a belt that stops and restarts keeps the spacing` (focos 14 e 13 numa tabela de capacidade 1 à parte); `UC-SIM-002: a fixed conveyor between two stations adds its transit to every exit without changing the time between exits`; `UC-SIM-002: the final state shows the belt and the parts on it`; `RN-SIM-018: a conveyor fed by two sources takes the part that waited longest and routes by shortest queue at its end` (foco 15) | 8 |
| OEE e gargalo (RN-SIM-020) | unitário | `computeOee` (tabela, com os `null` e o OEE 0 do foco 18 e P > 1 do foco 19); `findBottleneck` (tabela: maior fração ativa, empate, sem estação); `RN-SIM-020: OEE of a station with failures is 0.85 × 0.47 × 1 = 0.4`; `RN-SIM-020: the bottleneck is the highest active fraction, not the highest utilization` | 9 |
| Números aleatórios comuns (RN-SIM-010) | propriedade | `RN-SIM-010: changing m3's cycle leaves m1's failure instants and defect draws unchanged` | 10 |
| Conservação, Little, determinismo com tudo | propriedade | `arrivals = lost + exits + scrapped + parts left inside, for any plant`; `the time of every part inside the shift equals the WIP area, for any plant` (LL.2, com o refugo como saída); `RN-SIM-001: two runs of the same input give identical results` (planta com falhas, defeitos, esteira e percentual) | 10 |
| Planta de exemplo (PDR-0022, consequências) | unitário | `UC-SIM-002: in the demo plant, a faster m3 raises the mean throughput of 30 replications and failures on m3 lower it` | 10 |

- **Níveis usados e por quê:** unitário (funções do motor, planta a planta), propriedade (fast-check: lista de eventos, conservação, LL.2, números aleatórios comuns, como pede o ADR-0009) e estatístico com semente fixa e tolerância pelo IC de 95% (ADR-0009). Sem integração, API nem ponta a ponta: o motor não tem banco, rota nem interface.
- **Dados de teste:** plantas montadas com os construtores de teste do motor, conferidas pelo `validatePlant` nos specs (ADR-0015), com pelo menos 60 s de duração (`PLANT_LIMITS.minDurationH`). Tempos fixos nos casos calculados à mão. Semente 42 nos casos aleatórios. Geradores do fast-check com `seed: 42` e `numRuns` fixo. Valores derivados do log saem de auxiliares com spec, nunca de contas no teste.
- **Casos de borda e de segurança:** cada linha do foco de revisão e da segurança tem teste na tabela.
- **Metas:** 90% de linhas e ramificações; mutação de 80% no motor (ADR-0009). Nenhuma exclusão nova.
- **Tempo dos testes:** cada teste estatístico deste plano roda em menos de 5 s (estimativa: 10⁴ peças ou 1.000 turnos de uma estação). Se algum passar de 5 s, o passo para e traz ao usuário, porque o teste longo no CI noturno é decisão do sub-plano 6.
- **Como rodar:** `pnpm nx test sim-engine --coverage`, `pnpm nx lint sim-engine`, `pnpm nx typecheck sim-engine`, `pnpm nx run sim-engine:mutate`, `pnpm exec prettier --check .` e, no fim, `pnpm nx run-many -t lint typecheck test`.

## Desvios do guia de estilo

Nenhum.

## Registros novos propostos

Nenhum PDR ou ADR. As três decisões do usuário viram regras (tarefa 1). Elas mudam números, mas não ficam salvas: um resultado é recalculado a cada execução, e a versão do motor vai no resultado (UC-SIM-002). Por isso não são difíceis de reverter, e falta um dos três critérios de registro.

- **RN-SIM-019, "Roteamento na execução"**: quando a peça escolhe o destino; a espera pelo destino sorteado; a fila mais curta (a decisão do usuário).
- **RN-SIM-020, "OEE e gargalo"**: as fórmulas, os casos `null` e o critério do gargalo.
- **Ajustes de detalhe**:
  - RN-SIM-010: a sequência própria é por elemento e propósito (chegada, ciclo, falha, reparo, defeito, roteamento), inclusive em buffers e esteiras com regra por percentual;
  - RN-SIM-017: o que conta como preso, e a máquina em reparo, que adia a detecção;
  - RN-SIM-015: a primeira falha conta desde 0, e a peça terminada fica até o fim do reparo;
  - RN-SIM-018: a "peça retrabalhada" é a de contador acima de 0;
  - RN-SIM-006: o contador sobe no fim do processamento que manda ao retrabalho;
  - UC-SIM-002: a extensão 4b, linha travada.

## Cerimônia observada

Nenhuma.

---

## Tarefa 1: regras, caso de uso e indicadores

**Arquivos:**
- Modificar: `docs/product/rules/simulation.md` (RN-SIM-006, 010, 015, 017 e 018; novas RN-SIM-019 e 020; data), `docs/product/use-cases/uc-sim-002-executar-simulacao.md` (extensão 4b; RN-SIM-013 a 020 na linha "Regras e decisões"), `docs/product/simulation.md` (OEE e gargalo em "Indicadores do MVP", com link para a RN-SIM-020; "Definição fechada no sub-plano 5" sai), `docs/product/glossary.md` (fila mais curta, disponibilidade, desempenho, qualidade, fração ativa, peça retrabalhada, com os nomes de código)

- [x] **Passo 1:** escrever a RN-SIM-019 no formato das outras.
  - **Enunciado:**
    - a peça escolhe o destino quando fica pronta para sair: no fim do processamento, na estação; ao chegar à frente da fila, na fonte e no buffer; ao chegar ao fim, na esteira;
    - **por qualidade:** a peça boa vai à saída boa; a defeituosa vai ao retrabalho enquanto o contador estiver abaixo do limite e houver saída de retrabalho, senão ao refugo;
    - **por percentual:** a peça sorteia o destino uma vez e espera por ele, mesmo com outro destino livre;
    - **fila mais curta:** a peça escolhe na hora de andar, entre os destinos com vaga naquele instante, o que guarda menos peças (definição de fila da decisão do usuário), com empate pela ordem das conexões de saída na planta.
  - **Origem:** PDR-0014, PDR-0022 e a decisão do fundador de 26/11/2026.
  - **Exemplos:**
    - duas estações livres atrás de uma fonte com fila mais curta: a primeira peça vai à primeira conexão, e a segunda à outra;
    - com 70/30, a peça que sorteou a linha A espera a linha A abrir vaga.
  - **Quando violada:** é um invariante do motor.
- [x] **Passo 2:** escrever a RN-SIM-020.
  - **Enunciado:**
    - D = (T − tempo em reparo) / T;
    - P = `idealCycleSec` × peças terminadas / (T − tempo em reparo), sem teto em 1;
    - Q = terminadas sem defeito / terminadas;
    - OEE = D × P × Q = `idealCycleSec` × terminadas sem defeito / T, por estação;
    - sem nenhuma peça terminada, Q fica vazio e o OEE é 0; sem tempo disponível, P fica vazio e o OEE é 0;
    - o gargalo é a estação de maior fração ativa (processando + em reparo), com empate para a primeira na planta; o OEE da linha é o do gargalo.
  - **Origem:** PDR-0022, item 8; decisão do fundador de 26/11/2026; OEE.com (qualidade de primeira passagem); Roser, Nakano e Tanaka (2001) (fração ativa).
  - **Exemplo:** estação com 60 s em reparo num turno de 400 s, duas peças terminadas, ciclo ideal de 80 s e nenhum defeito. D = 0,85, P = 160/340 ≈ 0,47, Q = 1, OEE = 0,4.
  - **Quando violada:** não se aplica (definição de indicador).
  - **Em aberto:** a incerteza do gargalo entre replicações, no sub-plano 6.
- [x] **Passo 3:** ajustes de detalhe.
  - **RN-SIM-010:** "cada elemento tem uma sequência própria por propósito (chegada, ciclo, falha, reparo, defeito, roteamento)".
  - **RN-SIM-017:** o que conta como preso (decisões técnicas, em palavras de produto), e "uma máquina em reparo não conta como presa: a trava é detectada quando o reparo acaba".
  - **RN-SIM-015:** "a primeira falha conta desde o instante 0, com a máquina recém-reparada", e "uma peça terminada fica na máquina até o fim do reparo".
  - **RN-SIM-018:** "a peça retrabalhada (contador de retrabalho acima de 0, RN-SIM-006) vem antes da ordem das conexões".
  - **RN-SIM-006:** "o contador sobe no fim do processamento em que a regra manda a peça ao retrabalho".
  - **UC-SIM-002, extensão 4b:** "Peças bloqueadas passam a esperar umas pelas outras em ciclo (RN-SIM-017). A replicação para e informa o instante e os elementos do ciclo. A execução termina com `PLANT_DEADLOCK` e o número de replicações travadas, sem indicadores."
  - **simulation.md e glossário:** atualizados.

**Commit sugerido:** `docs: write the routing, OEE and bottleneck rules of the engine` · arquivos: os listados.

---

## Tarefa 2: tipos de evento e cancelamento na lista de eventos

**Arquivos:**
- Modificar: `libs/sim-engine/src/events/event-queue.ts`, `libs/sim-engine/src/tests/helpers/scheduled-slots.ts` (se a ordenação de referência depender dos tipos)
- Testar: `libs/sim-engine/src/events/event-queue.spec.ts`, `libs/sim-engine/src/tests/helpers/scheduled-slots.spec.ts`

**Interfaces:**
- Produz:
  - `type EventKind = 'finishProcessing' | 'repair' | 'failure' | 'conveyorExit' | 'conveyorSpace' | 'arrival'`, com prioridades de 0 a 5, nessa ordem;
  - `cancelSlot(queue: EventQueue, slot: number): void`, que tira uma posição agendada do *heap*. Ela fica livre e pode ser agendada de novo. A posição guarda o tempo, para o `slotTimeSec`. Cancelar uma posição livre é defeito (erro sem `code`).

- [x] **Passo 1: testes que falham:**
  - `takes events by time, then kind (...)`: uma posição de cada tipo, todas no mesmo tempo, saem na ordem dos tipos;
  - `a cancelled slot no longer comes out and can be scheduled again`;
  - `refuses to cancel a slot that is not scheduled` (`catchError`, `toBeInstanceOf(Error)`, sem `code`);
  - a propriedade existente passa a intercalar agendar e cancelar e compara com a ordenação de referência das posições ainda agendadas.
- [x] **Passo 2:** rodar `pnpm nx test sim-engine` · Esperado: FALHA (tipos e `cancelSlot` não existem).
- [x] **Passo 3:** implementar. O cancelamento põe a última posição do *heap* no lugar da cancelada e a sobe ou desce.
- [x] **Passo 4:** rodar `pnpm nx test sim-engine` · Esperado: PASSA.

**Commit sugerido:** `feat(sim-engine): add failure, repair and conveyor events and slot cancelling` · arquivos: os listados.

---

## Tarefa 3: compilação de toda a planta v1

**Arquivos:**
- Modificar: `libs/sim-engine/src/model/compiled-plant.ts`, `libs/sim-engine/src/model/compile-plant.ts`, `libs/sim-engine/src/tests/helpers/make-plant.ts` (construtores novos)
- Testar: `libs/sim-engine/src/model/compile-plant.spec.ts`, `libs/sim-engine/src/tests/helpers/make-plant.spec.ts`

**Interfaces:**
- Consome: `toVariability`, `assignStreamIndices`, `streamIndexOf`, `findStreamStart`, `truncationMass` (sub-plano 4).
- Produz:
  - `type CompiledRouting`:
    - `{ rule: 'single'; toIndex: number }` (uma saída, sem regra);
    - `{ rule: 'byQuality'; goodIndex: number; reworkIndex: number; scrapIndex: number }`, com `reworkIndex` −1 sem retrabalho;
    - `{ rule: 'byPercentage'; toIndices: readonly number[]; cumulativePct: readonly number[]; streamStart: StreamStart }`, na ordem de `shares`;
    - `{ rule: 'shortestQueue'; toIndices: readonly number[] }`, na ordem das conexões de saída;
  - `CompiledElement`:
    - `outputIndex` vira `routing: CompiledRouting` em fonte, estação, buffer e esteira;
    - a estação ganha `idealCycleSec: number`, `defectRate: number`, `defectStreamStart: StreamStart` e `failure: { timeToFailure: Variability; repairTime: Variability; failureStreamStart: StreamStart; repairStreamStart: StreamStart } | null`;
    - tipos novos: `{ kind: 'conveyor'; id; index; transitSec: number; spacingSec: number; capacity: number; inputIndices: readonly number[]; routing: CompiledRouting }` e `{ kind: 'scrap'; id; index; inputIndices: readonly number[] }`;
  - `CompiledPlant` ganha `reworkLimit: number`, o de `settings` do cenário aplicado;
  - construtores de teste em `make-plant.ts`:
    - `makeGraphPlant(elements: readonly PlantElement[], links: readonly (readonly [string, string])[], scenario?: Scenario): Plant`, com as conexões na ordem de `links`;
    - `makeFailingStation(fields: { id?: string; cycleSec: number; timeToFailureSec: number; repairSec: number }): StationElement`, com tempos fixos e `idealCycleSec` igual a `cycleSec`;
    - a esteira usa o `makeConveyor` que já existe.

- [x] **Passo 1: testes que falham** (nomes no "Plano de testes", tarefa 3).
  - **Roteamento:** cada regra vira os índices certos; `reworkIndex` é −1 com `rework: null`; `cumulativePct` de 70/30 é `[70, 100]`.
  - **Esteira:** 5 m a 10 m/min, capacidade 5 → `transitSec` 30 e `spacingSec` 6.
  - **Falhas:** `failure` compilado com as duas variabilidades.
  - **Sequências:** as chaves `m1:failure`, `m1:repair`, `m1:defect` e `b1:routing` dão as sequências de `findStreamStart(findStreamIndex(seed, key))`.
  - **Limite:** o `reworkLimit` sobreposto pelo cenário vale.
  - **EMPTY_TRUNCATION:** no tempo até a falha, com o caminho `['elements', i, 'params', 'failure', 'timeToFailure']`; numa sobreposição de `failure`, com `['scenarios', s, 'overrides', k, 'value', 'repairTime']`.
  - **Defeito que sai:** a tabela `throws a defect for a plant with $feature until its sub-plan` perde as linhas de esteira, refugo, defeito, falha e roteamento e fica só com os modos.
- [x] **Passo 2:** rodar `pnpm nx test sim-engine` · Esperado: FALHA.
- [x] **Passo 3:** implementar.
  - `timesOf` passa a incluir `failure.timeToFailure` e `failure.repairTime`, com o caminho do campo.
  - `streamKeysOf` passa a incluir as chaves novas, nas regras das restrições globais.
  - A replicação passa a ler o destino de `routing.toIndex` (regra `single`), e `createRun` ganha a recusa temporária das restrições globais. Os testes da tabela que saiu da compilação (esteira, refugo, defeito, falha e roteamento) passam a chamar `simulateReplication` e esperar o mesmo defeito, até cada tarefa tirar a sua linha.
- [x] **Passo 4:** rodar `pnpm nx test sim-engine` e `pnpm nx typecheck sim-engine` · Esperado: PASSA.

**Diferenças na execução (30/11/2026):**
- O tipo `CompiledFailure` ficou exportado, com os dois tempos e as duas sequências.
- A recusa temporária está em `refuseUnsupported`, chamada no começo de `simulateReplication`, não em `createRun`; o efeito é o mesmo. Até as tarefas 4 e 8, o `pullInto` pula esteira e refugo, porque a recusa já barrou os dois antes.
- **Além do previsto:** a compilação lança defeito para um elemento sem regra e com mais de uma saída, que o esquema não deixa passar. Antes, ela pegaria a primeira saída em silêncio. O teste `throws a defect for an element with two outputs and no routing rule` foi escrito depois do código; ele precisa matar o mutante na mutação.
- **TDD:** os testes da compilação, dos construtores e da tabela que passou para a replicação falharam antes do código.

**Commit sugerido:** `feat(sim-engine): compile failures, defects, conveyors, scraps and routing rules` · arquivos: os listados.

---

## Tarefa 4: divisão da replicação, roteamento e refugo

**Arquivos:**
- Criar: `libs/sim-engine/src/replication/run-state.ts`, `move-parts.ts`, `routing.ts`, `summarize-replication.ts` (cada um com spec quando tiver função exportada testável sozinha: `routing.spec.ts`)
- Modificar: `libs/sim-engine/src/replication/simulate-replication.ts`, `choose-input.ts`, `replication-result.ts`
- Testar: `libs/sim-engine/src/replication/routing.spec.ts`, `choose-input.spec.ts`, `simulate-replication.spec.ts`

**Interfaces:**
- Consome: `CompiledRouting`, `CompiledElement` (tarefa 3).
- Produz:
  - `pickShare(cumulativePct: readonly number[], uniform: number): number`: a posição do primeiro `i` com `100 × uniform < cumulativePct[i]`;
  - `chooseShortestQueue(toIndices: readonly number[], heldCountByElement: readonly number[], hasRoom: (index: number) => boolean): number`: o destino com vaga de menor contagem, com empate pela ordem de `toIndices`; −1 sem destino com vaga;
  - `chooseInput(inputIndices: readonly number[], availableSinceSec: readonly number[], acceptsFrom: (fromIndex: number) => boolean): number`: entre as entradas aceitas, a de menor `availableSinceSec`; no empate, a ordem das conexões. O `acceptsFrom` de cada destino é criado uma vez por replicação. A tarefa 5 acrescenta o empate da retrabalhada;
  - auxiliar de teste `exitShare(log: readonly LogEvent[] | null, exitId: string, exitIds: readonly string[]): number`: a fração das saídas em `exitIds` que foram para `exitId`, com spec;
  - em `replication-result.ts`: `ReplicationIndicators` ganha `scrapCount: number` e `reworkCount: number` (a tarefa 5 o preenche);
  - `run-state.ts` exporta a interface `Run` e `createRun`, e as funções de estado que os outros arquivos usam (`record`, `changeWip`, `changeStatus`, `refreshHeadAvailability`).

- [x] **Passo 1: dividir sem mudar comportamento.** Mover o estado e as funções de `simulate-replication.ts` para os arquivos novos. Rodar `pnpm nx test sim-engine` · Esperado: PASSA, sem teste novo.
- [x] **Passo 2: testes que falham** (nomes no "Plano de testes", tarefa 4).
  - **`pickShare`:** com `[70, 100]`, 0,0001 → 0, 0,6999 → 0, 0,7 → 1, 0,9999 → 1.
  - **`chooseShortestQueue`:** contagens `[1, 0]` → o segundo; `[0, 0]` → o primeiro; o de menor contagem sem vaga é pulado; nenhum com vaga → −1.
  - **`chooseInput`:** uma entrada não aceita é pulada.
  - **Fila mais curta (calculado à mão):**
    - planta: fonte fixa de 10 s (fila de 10, regra `shortestQueue`) com saídas `mA` e `mB`, nessa ordem; as duas com ciclo fixo de 25 s, ligadas a `snk1`; duração de 60 s;
    - as peças 1 a 4 entram em `mA`, `mB`, `mA` e `mB`, nos instantes 10, 20, 35 e 45;
    - a peça 3 espera na fila de 30 a 35, com as duas cheias.
  - **Espera pelo destino sorteado:**
    - planta: fonte fixa de 10 s → `b1` (capacidade 5, `byPercentage` 50/50 para `m1` e `m2`); `m1` com ciclo de 1.000 s e `m2` de 1 s, os dois para `snk1`; turno de 8 h;
    - `throughputPerHour < 30`. Trocando de destino, a vazão ficaria perto de 360 por hora, porque quase tudo iria à `m2`. Com a espera, as peças sorteadas para `m1` seguram a frente do buffer.
  - **70/30:**
    - planta: fonte fixa de 10 s com `byPercentage` 70/30 para `snkA` e `snkB`; 28 h (10 079 chegadas); semente 42;
    - `exitShare(log, 'snkA', ['snkA', 'snkB'])` fica em 0,7 ± 0,009 (1,96·√(0,21/10 079) = 0,00895).
  - **Expedição entre os destinos:** fonte fixa de 10 s com `shortestQueue` para `m1` (ciclo de 100 s) e `snk1`, nessa ordem; 60 s. p1 entra em `m1` aos 10 s (empate em 0), e p2 vai direto a `snk1` aos 20 s.
  - **Vai e volta:**
    - planta: `src1` (fixa de 10 s) → `b1` (capacidade 1) → `b2` (capacidade 1); `b2` com `shortestQueue` para `b1` e `snk1`, com `b2→b1` primeiro; 60 s;
    - `limits.eventCount` 1.000;
    - aos 10 s, p1 vai de `b1` a `b2` e volta a `b1` sem parar (empate em 0, primeira conexão);
    - resultado: `SIMULATION_LIMIT_EXCEEDED` com `details.limit` `'eventCount'`.
  - **Refugo:**
    - planta: fonte fixa de 10 s com 50/50 para `snk1` e `scr1`; 1 h; semente 42;
    - `countUnaccountedParts(log, ['snk1', 'scr1'], finalState.parts.length)` é 0;
    - `scrapCount` é igual a `exitTimesSec(log, ['scr1']).length`, e `exitCount` a `exitTimesSec(log, ['snk1']).length`.
  - **Percentual numa estação:** uma estação sem defeito com `byPercentage` roda.
- [x] **Passo 3:** rodar `pnpm nx test sim-engine` · Esperado: FALHA nos novos.
- [x] **Passo 4:** implementar.
  - **Destino da peça:** um vetor `destinationByPart` guarda o destino escolhido quando ela fica pronta (decisões técnicas), ou −1 na fila mais curta. O `byPercentage` sorteia aí, na sequência do elemento.
  - **Puxada:** o elemento com vaga puxa de uma entrada só se a peça da frente for para ele, ou, na fila mais curta, se `chooseShortestQueue` o escolher naquele momento.
  - **Refugo:** recebe sem limite, tira a peça do WIP, soma em `scrapCount` e não entra no lead time.
  - **Recusa temporária:** tirar as linhas de refugo e de regra de roteamento, mantendo `byQuality` até a tarefa 5.
  - **Teto:** cada movimento soma 1 ao contador de eventos; atualizar o JSDoc de `SimulationLimits.eventCount` e os números dos testes do teto do sub-plano 4.
- [x] **Passo 5:** rodar `pnpm nx test sim-engine --coverage` e `pnpm nx typecheck sim-engine` · Esperado: PASSA, com 90% nas duas métricas.

**Diferenças na execução (30/11/2026):**
- **Arquivos:**
  - `createRun` ficou em `simulate-replication.ts`, não em `run-state.ts`. Ele monta os predicados de cada elemento (`acceptsFromByElement`, `hasRoomAt`) com funções de `move-parts.ts`, e no `run-state.ts` isso criaria um ciclo de importação.
  - `stations.ts` (início e fim de processamento) nasceu já nesta tarefa, na divisão do passo 1.
- **`chooseShortestQueue`** recebe `partsByElement` em vez de um vetor de contagens montado a cada chamada.
- **Recusa temporária:** a regra `byQuality` saiu da recusa já nesta tarefa. Com o defeito ainda recusado, toda peça é boa e vai à saída boa, que é o comportamento certo para `defectRate` 0.
- **Teto:** os testes do teto exato passaram de 33/34 para 44/45, conferidos à mão (34 eventos e 11 movimentos na planta A) e renomeados para "events and moves".
- **Ramos de defesa sem teste:** peça entrando numa fonte, peça saindo de expedição ou refugo, e elemento por percentual sem a sua sequência. Nenhum é alcançável com uma planta válida, e todos vão na lista de mutantes sem cobertura.
- **TDD:** os nove testes novos falharam antes do código.
- **Revisão de código (30/11/2026):**
  - `destinationByPart` cresce com `push(UNDECIDED)` na chegada, como os outros vetores por peça; antes, uma decisão fora de ordem deixava buracos no vetor (guia, seção 7);
  - JSDoc de `simulateReplication` e do `Run` atualizados para o roteamento e o refugo;
  - `createRoutingStreams` extraído de `createRun`.
  - **Pendência para a tarefa 10:** registrar em `sim-engine.md` que, numa fonte com fila 0 e regra por percentual, uma chegada que se perde já gastou o sorteio de roteamento. É determinístico, e só acontece com fila 0.

**Commit sugerido:** `feat(sim-engine): route parts by percentage and shortest queue, and scrap them` · arquivos: os listados (e os da tarefa 3, se forem juntos).

---

## Tarefa 5: defeitos, regra por qualidade e retrabalho

**Arquivos:**
- Criar: `libs/sim-engine/src/replication/stations.ts` (início e fim de processamento, com o sorteio do defeito)
- Modificar: `libs/sim-engine/src/replication/run-state.ts`, `move-parts.ts`, `routing.ts`, `replication-result.ts`, `simulate-replication.ts`
- Testar: `libs/sim-engine/src/replication/simulate-replication.spec.ts`, `choose-input.spec.ts`

**Interfaces:**
- Consome: `chooseInput` (tarefa 4).
- Produz:
  - `chooseInput(inputIndices: readonly number[], availableSinceSec: readonly number[], headReworked: readonly boolean[], acceptsFrom: (fromIndex: number) => boolean): number`, com o empate da retrabalhada antes da ordem das conexões (teste novo na tabela do `chooseInput`);
  - auxiliares de teste `passesPerLeftPart(indicators: ReplicationIndicators, stationId: string): number` (fins da estação sobre `exitCount + scrapCount`) e `scrapShare(indicators: ReplicationIndicators): number` (`scrapCount` sobre `exitCount + scrapCount`), com spec;
  - o log `finish` ganha `defective: boolean` (o tipo `start` fica separado de `finish` no `LogEvent`);
  - `StationIndicators` ganha `finishCount: number` e `defectCount: number`;
  - `PartInLine` ganha `reworkCount: number`;
  - `reworkCount` dos indicadores: total de envios ao retrabalho.

- [x] **Passo 1: testes que falham** (nomes no "Plano de testes", tarefa 5; todos com `defectRate` 0 ou 1, então sem sorteio a conferir, exceto o estatístico).
  - **Limite entre estações:**
    - planta: fonte fixa de 1.000 s; `m1`, `m2` e `m3` com ciclo de 10 s e `defectRate` 1; `m4` com ciclo de 10 s, taxa 0, para `snk1`;
    - regras: `m1` com boa `snk1`, retrabalho `m2` e refugo `scr1`; `m2` com boa `snk1`, retrabalho `m3` e refugo `scr1`; `m3` com boa `snk1`, retrabalho `m4` e refugo `scr1`;
    - `reworkLimit` 2; duração de 1.500 s;
    - a peça 1 faz `src1→m1`, `m1→m2`, `m2→m3` e `m3→scr1`, nunca `m3→m4`; `reworkCount` 2, `scrapCount` 1, `exitCount` 0;
    - `m3` tem saída de retrabalho, então só o contador somado entre estações chegando a 2 manda a peça ao refugo; um contador por estação, ou um limite ignorado, mandaria a `m4`.
  - **Direto ao refugo:** com `rework: null` em `m1`, e também com `reworkLimit` 0, a peça faz `m1→scr1`.
  - **Taxa 0:** `defectRate` 0 com `byQuality` → tudo em `snk1` e `defectCount` 0.
  - **Retrabalhada primeiro no empate:**
    - elementos: `src1`, `src2`, `m1`, `b1`, `m2`, `snk1`, `scr1`;
    - `src1` com intervalo fixo de 100 s → `m1` (ciclo de 10 s, taxa 1, boa `snk1`, retrabalho `b1`, refugo `scr1`); `b1` (capacidade 10) → `m2`; `src2` com intervalo fixo de 110 s → `m2`; `m2` com ciclo de 10 s, taxa 0 → `snk1`;
    - a conexão `src2→m2` vem antes de `b1→m2`; `reworkLimit` 2; 125 s;
    - p1 chega aos 100 s e vai a `b1` aos 110 s; p2 chega em `src2` aos 110 s;
    - as duas esperam desde 110 s, e `m2` puxa p1 aos 110 s; p2 começa em `m2` aos 120 s.
    - Pela ordem das conexões, `m2` puxaria p2 aos 110 s.
  - **Retrabalho por buffer:** o envio a um buffer de retrabalho soma 1 ao contador.
  - **Estatístico:**
    - planta: fonte fixa de 100 s; `m1` com ciclo de 10 s, `defectRate` 0,5, regra boa `snk1`, retrabalho `brw1` e refugo `scr1`; `brw1` com capacidade 10 000, de volta para `m1`;
    - `reworkLimit` 2; 280 h (10 079 chegadas); semente 42;
    - `passesPerLeftPart(indicators, 'm1')` fica em 1,75 ± 0,017 (E[N] = (1 − 0,5³)/(1 − 0,5); σ = 0,829; 1,96·σ/√10 079 = 0,0162, mais 0,0003 de censura das peças ainda dentro);
    - `scrapShare(indicators)` fica em 0,125 ± 0,0066 (1,96·√(0,125·0,875/10 079)).
    - **Estimativa:** derivação própria da [pesquisa](../research/modelo-de-fluxo-da-planta.md), com p constante por passagem.
- [x] **Passo 2:** rodar `pnpm nx test sim-engine` · Esperado: FALHA.
- [x] **Passo 3:** implementar.
  - **No fim do processamento:** um uniforme da sequência de defeito; `defective = u < defectRate`.
  - **Regra por qualidade:** decide o destino; no envio ao retrabalho, o contador da peça sobe.
  - **Destino:** as outras regras ignoram `defective`, que só pode ser verdadeiro com `byQuality` (RN-SIM-004, garantido pelo esquema).
  - **Recusa temporária:** tirar as linhas de defeito e de `byQuality`.
- [x] **Passo 4:** rodar `pnpm nx test sim-engine --coverage` · Esperado: PASSA.

**Diferenças na execução (30/11/2026):**
- `chooseInput` recebe `headReworked` como predicado `(fromIndex) => boolean`, criado uma vez por replicação (`run.headReworkedAt`), como o `acceptsFrom`. Um vetor exigiria atualizar a marca a cada troca de peça na frente de cada fila.
- O sorteio do defeito usa `streamOf`, em `replication/stream-of.ts`, que lê a sequência de um elemento num mapa e lança defeito se ela não existir. O roteamento por percentual passou a usar a mesma função. Ela ficou num arquivo próprio porque, em `run-state.ts`, criaria um ciclo de importação com `routing.ts`.
- O teste da taxa 0 virou `RN-SIM-004: a quality rule with a defect rate of 0 sends every part to the good exit`. O sorteio consumido não se observa (restrições globais).
- Os auxiliares `passesPerLeftPart` e `scrapShare` ficaram em `src/tests/helpers/indicator-ratios.ts`.
- **Testes antigos:** os quatro com o log exato ganharam `defective: false` nos eventos `finish`. Os dois de frações passaram de `toEqual` para `toMatchObject`, porque as estações ganharam `finishCount` e `defectCount`, que têm testes próprios.
- **TDD:** os testes do `chooseInput` falharam pelo comportamento. O spec da replicação e o do auxiliar falharam ao carregar, porque o auxiliar ainda não existia. Pelo comportamento, todos os testes novos da replicação falhariam: os de defeito porque a replicação ainda recusava `defectRate` acima de 0, e o da taxa 0 porque as estações ainda não tinham `finishCount`.
- O teste estatístico roda em menos de 0,5 s.
- **Revisão de código (30/11/2026):** `makeQualityStation` saiu do spec da replicação para `make-plant.ts`, com teste (guia, seção 10: auxiliares de teste em `src/tests/helpers/`); o JSDoc do `chooseInput` volta a garantir que os dois predicados só são consultados para entradas com peça disponível; o de `simulateReplication` fala do defeito e do retrabalho.

**Commit sugerido:** `feat(sim-engine): draw defects and send parts to rework up to the limit, then to scrap` · arquivos: os listados.

---

## Tarefa 6: linha travada

**Arquivos:**
- Criar: `libs/sim-engine/src/replication/deadlock.ts`, `libs/sim-engine/src/tests/helpers/require-completed.ts` (com spec)
- Modificar: `libs/sim-engine/src/replication/simulate-replication.ts`, `replication-result.ts`, todos os specs que leem `result.indicators`, `result.series` ou `result.finalState` (passam por `requireCompleted`), `libs/sim-engine/src/tests/helpers/log-queries.ts` (`selectPartIds` só aceita tipos de evento com `partId`)
- Testar: `libs/sim-engine/src/replication/deadlock.spec.ts`, `simulate-replication.spec.ts`, `require-completed.spec.ts`

**Interfaces:**
- Consome: `destinationByPart`, `hasRoom` e o estado das estações (tarefas 4 e 5).
- Produz:
  - `findDeadlockCycle(waitsOn: readonly (readonly number[] | null)[]): number[]`. Para cada elemento, recebe `null` quando ele não está preso, ou os destinos possíveis da primeira peça quando está (decisões técnicas). Devolve os índices dos elementos presos que estão num ciclo, em ordem crescente, ou `[]`;
  - `type ReplicationResult = CompletedReplication | DeadlockedReplication`:
    - `CompletedReplication`: `outcome: 'completed'` e os campos atuais;
    - `DeadlockedReplication`: `{ readonly outcome: 'deadlocked'; readonly replication: number; readonly deadlock: { readonly tSec: number; readonly elementIds: readonly string[] }; readonly log: readonly LogEvent[] | null }`;
  - `requireCompleted(result: ReplicationResult): CompletedReplication`, auxiliar de teste que lança `Error` numa replicação travada.

- [x] **Passo 1: testes que falham** (nomes no "Plano de testes", tarefa 6).
  - **`findDeadlockCycle`:**
    - `[[1], [0]]` → `[0, 1]`;
    - `[[1], [2], [1]]` → `[1, 2]` (o 0 só alimenta o ciclo);
    - `[[1, 2], [0], null]` → `[]` (escape pelo 2);
    - `[null, null]` → `[]`.
  - **Laço de retrabalho (calculado à mão):**
    - planta: elementos `src1`, `m1`, `rw1`, `snk1`, `scr1`; fonte fixa de 10 s (fila de 10); `m1` com ciclo de 5 s, taxa 1, boa `snk1`, retrabalho `rw1` e refugo `scr1`; `rw1` com ciclo de 20 s, taxa 0, para `m1`; `reworkLimit` 2; 100 s;
    - p1 entra em `m1` aos 10 s, vai a `rw1` aos 15 s e termina lá aos 35 s;
    - p2 entra em `m1` aos 20 s e termina aos 25 s; `rw1` está ocupada, então `m1` bloqueia;
    - aos 35 s, `rw1` quer mandar p1 a `m1`, que está cheia;
    - desfecho `deadlocked`, com `tSec` 35 e `elementIds` `['m1', 'rw1']`.
  - **Reparo adia:** a mesma planta, com `rw1` falhando aos 35 s (tempo até a falha fixo de 35 s, reparo fixo de 10 s) → `tSec` 45. Usa a falha da tarefa 7, então este teste entra na tarefa 7.
  - **Buffers que se enchem num instante de chegadas:**
    - planta: `src1` e `src2` com intervalo fixo de 10 s → `b1` (capacidade 1) → `b2` (capacidade 1); `b2` com `byPercentage` 50/50 para `b1` e `snk1`; conexões na ordem `src1→b1`, `src2→b1`, `b1→b2`, `b2→b1`, `b2→snk1`; 1 h; semente 42;
    - quando a peça em `b2` sorteia `b1` e outra peça espera numa fonte desde o mesmo instante, `b1` puxa a da fonte (empate, conexão anterior), e as duas ficam presas. Com 360 instantes de chegada e sorteio de 50%, a trava acontece em 1 h (estimativa; se a semente 42 não travar, parar e trazer ao usuário);
    - desfecho `deadlocked`, com `elementIds` `['b1', 'b2']`; a planta não tem estação, então a detecção só por fins e reparos nunca acharia a trava.
  - **Log:** com `recordLog: false`, o `log` da travada é `null`; com `true`, o último evento é o `finish` de `rw1` aos 35 s.
- [x] **Passo 2:** rodar `pnpm nx test sim-engine` · Esperado: FALHA.
- [x] **Passo 3:** implementar `findDeadlockCycle` (ponto fixo e ciclos pela busca a partir de cada elemento preso; no máximo 500 elementos). A replicação monta `waitsOn` no fim dos instantes das decisões técnicas e para ao achar um ciclo. Trocar o tipo do resultado e passar os specs existentes por `requireCompleted`.
- [x] **Passo 4:** rodar `pnpm nx test sim-engine --coverage` e `pnpm nx typecheck sim-engine` · Esperado: PASSA.

**Diferenças na execução (30/11/2026):**
- `describeWaits(run)` monta o `waitsOn` e fica em `deadlock.ts`, ao lado de `findDeadlockCycle`.
- O sinal para procurar o ciclo é `run.deadlockCheckDue`, ligado quando uma estação termina ou uma peça entra num buffer. As tarefas 7 e 8 acrescentam o fim do reparo e a parada da esteira. Antes de montar o `waitsOn`, `countStuck` conta os elementos presos sem alocar nada, e com menos de dois não há ciclo.
- **Revisão de código (30/11/2026):** a primeira versão ligava o sinal a cada movimento, o que montava o `waitsOn` em quase todo instante (guia, seção 7). Agora o sinal só liga no fim de processamento e na entrada em buffer, com a contagem prévia; `isStuck` é a regra única de preso, usada pela contagem e pelo `describeWaits`.
- **Fica para a tarefa 7:** `selectPartIds` só aceitar eventos com `partId`. Hoje todo evento do log tem `partId`; os eventos `fail` e `repair`, que não têm, chegam na tarefa 7.
- Os 45 lugares dos specs que leem o resultado direto passaram por `requireCompleted` (41 no spec da replicação, 4 nas propriedades). O teste "reparo adia a trava" fica na tarefa 7, como previsto.
- **Além do previsto:** o teste `RN-SIM-017: a shortest-queue buffer whose every destination is stuck is part of the deadlock` exercita o ramo da fila mais curta em `describeWaits`. A planta foi calculada à mão: trava aos 75 s, com `m1`, `b1` e `m2`. Ele foi escrito depois do código e passou na primeira execução; a mutação mostra se ele mata mutantes.
- **TDD:** os testes de `findDeadlockCycle`, do auxiliar e da replicação falharam ao carregar, porque os módulos ainda não existiam. Pelo comportamento, falhariam também, porque a replicação não tinha o campo `outcome`.

**Commit sugerido:** `feat(sim-engine): stop a replication whose parts wait on each other in a cycle` · arquivos: os listados.

---

## Tarefa 7: falhas e reparos

**Arquivos:**
- Modificar: `libs/sim-engine/src/replication/stations.ts`, `run-state.ts`, `simulate-replication.ts`, `summarize-replication.ts`, `replication-result.ts`, `deadlock.ts` (a estação em reparo não está presa), `libs/sim-engine/src/tests/helpers/` (`meanOverReplications`, com spec)
- Testar: `libs/sim-engine/src/replication/simulate-replication.spec.ts`

**Interfaces:**
- Consome: `cancelSlot`, `EventKind` (tarefa 2); `failure` compilado (tarefa 3).
- Produz:
  - `StationStatus` ganha `'down'`; `StationIndicators` ganha `downRatio: number`;
  - log: `{ tSec; type: 'fail' | 'repair'; stationId }`;
  - `FinalStation`:
    - `remainingSec`: o processamento que falta, também com a estação em reparo;
    - `repairRemainingSec: number | null`;
    - `nextFailureSec: number | null`, que é `null` sem falhas ou em reparo;
  - `meanOverReplications(plant: CompiledPlant, replicationCount: number, options: RunOptions, read: (result: CompletedReplication) => number): number` (auxiliar de teste).

- [x] **Passo 1: testes que falham** (nomes no "Plano de testes", tarefa 7). Os casos foram calculados à mão.
  - **Falha durante o processamento:**
    - planta: fonte fixa de 100 s; `m1` com ciclo de 80 s, tempo até a falha fixo de 150 s e reparo fixo de 30 s; `snk1`; duração de 400 s;
    - log de `m1`: `start` p1 aos 100 s, `fail` aos 150, `repair` aos 180, `finish` p1 aos 210, `start` p2 aos 210, `finish` p2 aos 290, `start` p3 aos 300, `fail` aos 330, `repair` aos 360;
    - `exitCount` 2;
    - frações: `busyRatio` 0,575 (230 s), `downRatio` 0,15, `starvedRatio` 0,275, `blockedRatio` 0;
    - estado final de `m1`: `busy`, `remainingSec` 10, `repairRemainingSec` `null`, `nextFailureSec` 510.
  - **Estado final em reparo:** a mesma planta com 340 s. `m1` fica `down`, com `remainingSec` 50, `repairRemainingSec` 20 e `nextFailureSec` `null`.
  - **Fim e falha no mesmo instante (foco 1):**
    - planta: fonte fixa de 10 s (fila de 10); `m1` com ciclo de 50 s, tempo até a falha fixo de 60 s e reparo fixo de 30 s; `snk1`; 120 s;
    - log de `m1`: `finish` p1 aos 60 s, `fail` aos 60, `repair` aos 90; p1 anda `m1→snk1` aos 90 s; `finishCount` 1.
  - **Nada entra no reparo:**
    - planta: fonte fixa de 10 s (fila de 10); `m1` com ciclo de 5 s, tempo até a falha de 20 s e reparo de 30 s; `m2` com ciclo de 25 s; `snk1`; 60 s;
    - p2 chega aos 20 s e começa em `m1` aos 50 s.
  - **Peça terminada fica:**
    - a mesma planta com tempo até a falha de 30 s e 70 s de duração;
    - p2 termina em `m1` aos 25 s, e `m1` falha aos 30 s, bloqueada;
    - `m2` fica livre aos 40 s, mas p2 só anda `m1→m2` aos 60 s;
    - aos 60 s, `m1` puxa p3, que espera desde 30 s.
  - **Reparo de 0 s:** o reparo fixo de 0 s dá `fail` e `repair` no mesmo instante, e a estação continua no que fazia.
  - **Teto de eventos:** tempo até a falha exponencial com média de 0,001 s, reparo fixo de 0 s e `limits.eventCount` 1.000 → `SIMULATION_LIMIT_EXCEEDED` com `details.limit` `'eventCount'`.
  - **Reparo adia a trava:** o teste da tarefa 6.
  - **Disponibilidade no turno:**
    - planta: fonte fixa de 3.600 s; `m1` com ciclo de 50 s e falha exponencial (14 400 s até a falha, 900 s de reparo); `snk1`; turno de 480 min; replicações 0 a 999; semente 42;
    - a média de `downRatio` fica em 0,05709 ± 0,0037 (1 − 0,94291); na tarefa 9, o teste passa a ler `oee.availability`, em 0,94291 ± 0,0037;
    - E[D(T)] = A + (1 − A)·(1 − e^(−(λ+μ)T))/((λ+μ)T), com A = 240/255 e (λ+μ)T = 34 (processo alternado de dois estados; a pesquisa dá 0,9429);
    - tolerância: 1,96·σ/√1000, com σ ≈ 5,9 p.p. por turno, tirado da meia-largura de ±2,2 p.p. com 30 turnos da [pesquisa](../research/literatura-do-motor.md); o revisor calculou σ ≈ 5,7 p.p. assintótico, então a tolerância é um pouco folgada. **Estimativa.**
- [x] **Passo 2:** rodar `pnpm nx test sim-engine` · Esperado: FALHA.
- [x] **Passo 3:** implementar.
  - **Ao começar:** agenda a primeira falha em 0 + sorteio.
  - **Na falha:** cancela o fim pendente e guarda o restante; a peça terminada fica indisponível; nada entra.
  - **No reparo:** agenda a próxima falha; retoma o processamento, ou a peça bloqueada, com o `availableSinceSec` do fim original.
  - **Na linha travada:** a estação em reparo dá `null` em `waitsOn`.
  - **Recusa temporária:** tirar a linha de falha.
- [x] **Passo 4:** rodar `pnpm nx test sim-engine --coverage` · Esperado: PASSA, e o teste da disponibilidade em menos de 5 s.

**Diferenças na execução (30/11/2026):**
- **Posições de evento com tipo:** `run.slots` troca o `slotElements`. Cada posição guarda o tipo, o elemento, o tempo que sorteia (intervalo, ciclo, tempo até a falha ou reparo) e o início da sequência. A estação com falha ganha duas posições, uma de falha e uma de reparo (`failureSlotByElement`, `repairSlotByElement`). `scheduleDrawn(run, slot, tSec)` agenda qualquer posição pelo seu sorteio. `run.sources` e `run.stations` substituem os filtros sobre `slotElements`.
- **Estado único da estação:** `statusOf(run, station)` dá `down`, `starved`, `blocked` ou `busy`. A falha, o reparo, a linha travada (`isStuck`) e o estado final usam essa mesma regra.
- **Peça terminada em reparo:** o `availableSinceSec` da estação não muda. Em vez disso, `acceptsHead` recusa a peça de uma estação em reparo, e `hasRoom` recusa a entrada. Assim a peça volta a disputar pela hora em que terminou sem guardar nem restaurar nada.
- **Sem `Math.max(0, …)` no restante:** o fim pendente nunca vem antes da falha, porque no mesmo instante o fim roda primeiro. Uma subtração `a − b` com `a ≥ b` nunca dá negativo em IEEE 754, então o `Math.max` seria um mutante equivalente.
- **Auxiliares além do previsto:** `selectStationEvents` (com spec), e `selectLogEvents` passa a devolver o tipo do evento pedido. Com isso, `selectPartIds` aceita só tipos com `partId`, e o filtro redundante de `time-in-window` saiu.
- **Testes:** o caso "falha durante o processamento" virou dois testes, um com o log e outro com as frações (`RN-SIM-015: a station under repair counts as down: busy 0.575, down 0.15, starved 0.275`). O teste existente do estado final ganhou os dois campos novos.
- **Erro no cálculo à mão:** no teste do reparo de 0 s, eu tinha esquecido o `finish` de p3 aos 380 s, dentro dos 400 s. O motor estava certo e o esperado foi corrigido.
- **TDD:** o spec da replicação falhou ao carregar, porque o auxiliar novo ainda não existia; o mesmo valeu para o spec de `meanOverReplications`. O teste de `selectStationEvents` falhou pelo comportamento. Pelo comportamento, os testes da replicação falhariam também, porque `createRun` recusava a falha.
- **Disponibilidade:** o teste levou 442 ms.
- **Revisão de código (30/11/2026):**
  - O teste do teto com falhas usava a fonte padrão num turno de 8 h. Só as chegadas já passavam de 1.000 passos, então o teste não conseguia falhar. Agora a fonte é fixa de 100 s e o turno tem 60 s, sem nenhuma chegada: só as falhas e os reparos contam.
  - `createRun` achava as posições com um `findIndex` por elemento e por tipo, o que é quadrático. Agora `indexSlots` preenche os três vetores numa passada só.
  - A regra "peça em processamento" ficou num lugar só, `holdsPartInProcess`, usada por `statusOf` e pelo estado final.
  - O JSDoc de `deadlock.ts` foi requebrado.

**Commit sugerido:** `feat(sim-engine): fail and repair stations on the calendar clock` · arquivos: os listados.

---

## Tarefa 8: esteira

**Arquivos:**
- Criar: `libs/sim-engine/src/replication/conveyors.ts`
- Modificar: `run-state.ts`, `move-parts.ts`, `simulate-replication.ts`, `summarize-replication.ts`, `replication-result.ts`, `deadlock.ts` (a esteira parada sem espaço está presa)
- Testar: `libs/sim-engine/src/replication/simulate-replication.spec.ts`

**Interfaces:**
- Consome: `cancelSlot`, `conveyorExit`, `conveyorSpace` (tarefa 2); esteira compilada (tarefa 3).
- Produz:
  - log: `{ tSec; type: 'conveyorStop' | 'conveyorStart'; conveyorId }`;
  - `FinalState` ganha `conveyors: readonly FinalConveyor[]`, com `FinalConveyor { readonly elementId: string; readonly running: boolean; readonly partRemainingSec: readonly number[]; readonly nextEntryInSec: number }`:
    - `partRemainingSec`: os segundos de correia que faltam a cada peça, da frente para trás;
    - `nextEntryInSec`: os segundos de correia até a próxima entrada, 0 quando já pode entrar.

- [x] **Passo 1: testes que falham** (nomes no "Plano de testes", tarefa 8). Os casos foram calculados à mão; a esteira tem 5 m, 10 m/min e capacidade 5, ou seja, trânsito de 30 s e espaço de 6 s.
  - **Trânsito:** fonte fixa de 100 s → `cv1` → `snk1`, com 200 s. p1 entra aos 100 s e sai aos 130 s.
  - **Espaçamento:** fonte fixa de 1 s (fila de 100) → `cv1` → `snk1`, com 60 s. As entradas são a cada 6 s desde 1 s, e `exitTimesSec` dá `[31, 37, 43, 49, 55]`.
  - **Duas entradas e fila mais curta na saída (foco 15):**
    - planta: `src1` e `src2` com intervalo fixo de 20 s → `cv1`, com `src1→cv1` primeiro; `cv1` com `shortestQueue` para `mA` e `mB` (ciclo de 100 s cada) → `snk1`; 60 s;
    - aos 20 s, p1 (de `src1`) entra, pelo empate na ordem das conexões; p2 entra aos 26 s, quando o espaço libera;
    - p1 anda `cv1→mA` aos 50 s (empate em 0), e p2 anda `cv1→mB` aos 56 s (`mA` sem vaga).
  - **Para e retoma:**
    - planta: fonte fixa de 6 s (fila de 100) → `cv1` → `m1` (ciclo fixo de 60 s) → `snk1`; 120 s;
    - p1 sai de `cv1` aos 36 s;
    - a correia para aos 42 s, com p2 no fim;
    - p2 anda `cv1→m1` aos 96 s, e p7 entra aos 96 s;
    - a correia volta a andar aos 96 s, e p3 chega ao fim aos 102 s, 48 s de correia;
    - log de `cv1`: `conveyorStop` aos 42 s, `conveyorStart` aos 96 s, `conveyorStop` aos 102 s.
  - **Capacidade 1:** com capacidade 1, p2 só entra quando p1 sai do fim.
  - **Estado final:**
    - a planta "para e retoma", com 100 s;
    - `running` `true`, `partRemainingSec` `[2, 8, 14, 20, 26]` e `nextEntryInSec` 2.
  - **Caso de validação:**
    - planta: fonte fixa de 60 s → `m1` (50 s) → `cv1` → `m2` (40 s) → `snk1`; 500 s;
    - `exitTimesSec` dá `[180, 240, 300, 360, 420, 480]`, isto é, 150 + 30 + 60·(n − 1); sem a esteira, seriam 150 + 60·(n − 1);
    - `leadTimeAverageSec` 120.
- [x] **Passo 2:** rodar `pnpm nx test sim-engine` · Esperado: FALHA.
- [x] **Passo 3:** implementar o relógio de correia e os dois eventos (decisões técnicas).
  - O passo de acomodar as esteiras roda depois de mover as peças e de perder as chegadas que não cabem: ele para as correias com a primeira peça no fim e retoma as que liberaram o fim.
  - Na linha travada, a esteira parada sem espaço na entrada dá os destinos possíveis em `waitsOn`.
  - **Recusa temporária:** tirar a última linha (esteira) e a própria recusa de `createRun`, com o teste dela.
- [x] **Passo 4:** rodar `pnpm nx test sim-engine --coverage` · Esperado: PASSA.

**Diferenças na execução (30/11/2026):**
- **Posições de evento em duas partes:** `drawnSlots` são as posições que sorteiam o tempo (chegada, fim, falha, reparo), de 0 a `drawnSlots.length − 1`. `conveyorSlots` são as duas de cada esteira (`conveyorExit`, `conveyorSpace`), logo depois. As sequências (`streams`) existem só para as sorteadas, então `scheduleDrawn` nunca recebe uma posição de esteira.
- **Estado da correia por elemento:** `beltRunningByElement`, `beltSecByElement`, `beltSinceSecByElement`, `entryOpenByElement`, `lastEntryBeltSecByElement` e `entryBeltSecByPart`. É o mesmo padrão de vetores por elemento do resto do `Run`.
- **Invariante da correia andando:** o espaço na entrada está agendado se e só se a entrada está fechada, e a chegada ao fim está agendada se e só se há peça e a primeira não está no fim. Com a correia parada, nada está agendado. Quando ela volta a andar, os dois tempos são recalculados pelas leituras do relógio de correia, com `Math.max(0, …)`. Por isso a parada não precisa guardar nenhum restante.
- **Linha travada:** a entrada de peça numa correia já parada também liga o `deadlockCheckDue`, além da parada. Essa entrada pode deixar a esteira sem vaga sem nenhuma parada nova; uma correia andando nunca está presa.
- **Recusa temporária:** `refuseUnsupported` e o teste dela saíram; o motor roda toda a planta v1.
- **Testes além do previsto,** escritos depois do código, para cobrir ramos que a cobertura mostrou sem teste:
  - `RN-SIM-016: a belt that stops right after an entry keeps the spacing for the next one`: a correia para com o espaço ainda pendente, e o espaço é cancelado e reagendado;
  - `RN-SIM-016: an empty belt moves again when its last part leaves`;
  - `RN-SIM-017: a stopped conveyor without room is part of a deadlock`: o laço de retrabalho com uma esteira de capacidade 1 trava aos 45 s.

  Os três foram calculados à mão e passaram na primeira execução; a mutação da tarefa 10 mostra se matam mutantes.
- **TDD:** os testes do plano falharam pelo comportamento, porque o motor recusava a esteira, e passaram com a primeira implementação.
- **Fica para a tarefa 10:** os dois `Math.max(0, …)` dos atrasos recalculados (foco 14), em `beltToEndSec` e `beltToEntrySec`, não têm caso exato que os dispare, então os mutantes que os removem devem ser equivalentes. O sinal da linha travada na entrada em correia parada também deve sobreviver (palpite: os outros gatilhos já cobrem o caso). Listar os dois na mutação.
- **Revisão de código (30/11/2026):**
  - O estado final e o agendamento passaram a usar as mesmas contas, `beltToEndSec` e `beltToEntrySec`. Antes eram quatro `Math.max`, agora são dois.
  - O sinal da linha travada liga só na entrada em correia parada, e não mais em toda entrada.
  - `beltSecAt` soma `beltSec + (tSec − beltSinceSec)`: a leitura acumulada mais o tempo andado desde a última retomada, que é o que a conta quer dizer. A ordem antiga, `(beltSec + tSec) − beltSinceSec`, somava dois tempos grandes antes de subtrair.
  - O teste das duas fontes trocou de nome: o caso só exercita o empate pela ordem das conexões.

**Commit sugerido:** `feat(sim-engine): carry parts on non-accumulating conveyors` · arquivos: os listados.

---

## Tarefa 9: OEE e gargalo

**Arquivos:**
- Criar: `libs/sim-engine/src/stats/oee.ts` (com spec)
- Modificar: `libs/sim-engine/src/replication/summarize-replication.ts`, `replication-result.ts`, o teste da disponibilidade (tarefa 7), que passa a ler `oee.availability`
- Testar: `libs/sim-engine/src/stats/oee.spec.ts`, `libs/sim-engine/src/replication/simulate-replication.spec.ts`

**Interfaces:**
- Produz:
  - `interface StationOee { readonly availability: number; readonly performance: number | null; readonly quality: number | null; readonly oee: number }`;
  - `computeOee(fields: { durationSec: number; downSec: number; finishCount: number; defectCount: number; idealCycleSec: number }): StationOee`;
  - `findBottleneck(stations: readonly { elementId: string; busyRatio: number; downRatio: number }[]): string | null`;
  - `StationIndicators` ganha `oee: StationOee`; `ReplicationIndicators` ganha `bottleneckId: string | null` e `oee: StationOee | null`, o da estação gargalo.

- [x] **Passo 1: testes que falham** (nomes no "Plano de testes", tarefa 9).
  - **`computeOee`:**
    - 400 s, 60 s em reparo, 2 fins, 0 defeito e ideal de 80 s → `availability` 0,85, `performance` 160/340, `quality` 1, `oee` 0,4 (`toBeCloseTo` com 12 casas);
    - 0 fim → `quality` `null` e `oee` 0;
    - 400 s em reparo → `performance` `null` e `oee` 0;
    - 10 fins de ideal 50 s em 400 s sem reparo → `performance` 1,25 (foco 19);
    - 4 fins com 1 defeito → `quality` 0,75.
  - **`findBottleneck`:**
    - 0,9 + 0 contra 0,85 + 0,1 → o segundo;
    - empate → o primeiro;
    - lista vazia → `null`.
  - **OEE na replicação:** a planta "falha durante o processamento" da tarefa 7 dá o OEE da RN-SIM-020.
  - **Gargalo pela fração ativa:**
    - planta: fonte fixa de 10 s (fila de 10 000) → `m2` (52 s, sem falha) → `b1` (10) → `m3` (50 s, tempo até a falha fixo de 14 400 s, reparo fixo de 3.600 s) → `snk1`; turno de 8 h;
    - `bottleneckId` `'m3'` e `m2.busyRatio > m3.busyRatio`;
    - estimativa no passo, a conferir: `m2` ≈ 0,89 ocupada; `m3` ≈ 0,86 ocupada e ≈ 0,98 ativa. Se o motor der outra coisa, parar e trazer ao usuário.
- [x] **Passo 2:** rodar `pnpm nx test sim-engine` · Esperado: FALHA.
- [x] **Passo 3:** implementar.
- [x] **Passo 4:** rodar `pnpm nx test sim-engine --coverage` · Esperado: PASSA.

**Diferenças na execução (30/11/2026):**
- **Tempo em reparo:** `timeWeightedArea(weighted, endSec)` entrou em `stats/time-weighted.ts`, com teste. `computeOee` recebe a área do relógio `down`, em vez de `downRatio × T`, que arredondaria de novo. `timeWeightedAverage` passou a usar essa função.
- **OEE da linha:** é o `oee` da estação cujo `elementId` é o `bottleneckId`, ou `null` sem estação.
- **Testes:**
  - os casos de `computeOee` foram escritos um por cenário, porque cada um afirma campos diferentes;
  - o caso de 4 fins com 1 defeito afirma também `oee` 0,375, a forma fechada;
  - `findBottleneck` ficou numa tabela de três linhas.
- **Gargalo conferido:** o motor deu `m2` 0,893 ocupada, e `m3` 0,854 ocupada, 0,125 em reparo e 0,979 ativa, como na estimativa.
- **TDD:** o spec de `oee` falhou ao carregar, porque o módulo não existia. Os testes da replicação e o da área falharam pelo comportamento.
- O teste da disponibilidade passou a ler `oee.availability` (0,94291 ± 0,0037) e levou 599 ms.
- **Revisão de código (30/11/2026):**
  - **Interface do gargalo:** `findBottleneck` passou a receber `{ elementId, activeSec }`, os segundos processando ou em reparo, e não mais `busyRatio` e `downRatio`. A soma de duas frações arredondadas desfaz um empate que os segundos mantêm (fato): 100/1000 + 200/1000 dá 0,30000000000000004, maior que 300/1000. Com isso, o gargalo ia para a segunda estação, contra a RN-SIM-020.
  - **Teste do empate:** `RN-SIM-020: stations with the same active time tie to the first in the plant, whatever the rounding of their ratios` falhou antes da correção (dava `m2`).
  - **Teste do foco 18:** `RN-SIM-020: a plant without stations has no bottleneck and no line OEE` foi escrito depois do código e passou na primeira execução.

**Commit sugerido:** `feat(sim-engine): measure OEE per station and find the bottleneck by active fraction` · arquivos: os listados.

---

## Tarefa 10: propriedades, planta de exemplo, mutação e documentação

**Arquivos:**
- Modificar: `libs/sim-engine/src/tests/helpers/arbitrary-line.ts`, `libs/sim-engine/src/replication/properties.spec.ts`, `docs/architecture/sim-engine.md`, `docs/plans/2026-11-04-roteiro-motor.md`, `docs/plans/README.md`, este plano
- Criar: `libs/sim-engine/src/replication/demo-line.spec.ts`

**Interfaces:**
- Consome: tudo das tarefas 2 a 9.
- Produz: `arbitraryPlant(): fc.Arbitrary<Plant>`.
  - Gera o que o `arbitraryLine` gera e, além disso: falhas exponenciais ou fixas; estações com defeito e regra por qualidade para um refugo, com retrabalho só para a frente, para não travar; esteiras; e um elemento com `byPercentage` ou `shortestQueue` para duas estações paralelas que se juntam depois.
  - Toda planta gerada passa no `validatePlant`.
  - O `arbitraryLine` continua para os testes do sub-plano 4.

- [x] **Passo 1: propriedades** (nomes no "Plano de testes", tarefa 10).
  - **Conservação e LL.2:** usam `arbitraryPlant`, com o refugo como saída no `countUnaccountedParts` e no `sumTimeInWindowSec`.
  - **Determinismo:** uma planta fixa com tudo ligado.
  - **Números aleatórios comuns:**
    - planta: `src1` com intervalo fixo de 60 s → `m1` (ciclo fixo de 30 s; falhas exponenciais com 600 s até a falha e 60 s de reparo; `defectRate` 0,1; qualidade para `b1` e `scr1`) → `b1` (capacidade 2) → `m3` → `snk1`; 1 h;
    - gerar a semente (0 a 2³² − 1) e o ciclo fixo de `m3` (1 a 120 s), que muda quando `m1` bloqueia;
    - entre o cenário base e outro com outro ciclo em `m3`, ficam iguais os instantes dos `fail` de `m1` e os 10 primeiros `defective` dos `finish` de `m1`;
    - os dois saem de auxiliares de teste com spec: `eventTimesSec(log, type, elementId)` e `selectDefectFlags(log, stationId, count)`;
    - `numRuns` 50.
  - Rodar `pnpm nx test sim-engine` · Esperado: PASSA. Os testes vêm depois do código, então provam seu valor na mutação.
- [x] **Passo 2: planta de exemplo.**
  - Ler `libs/plant-schema/examples/demo-line.json` como no `defaults.spec.ts` do esquema.
  - `meanOverReplications` com 30 replicações por cenário: a vazão média de `m3_faster` é maior que a de `base`, e a de `with_failures` é menor que a de `base`.
  - Na replicação 0, `bottleneckId` é `'m3'` em `base` e `'m4'` em `m3_faster`.
  - Se algum falhar, **parar e trazer ao usuário**: a planta de exemplo é do demo e não muda sem a decisão dele (PDR-0022, consequências).
- [x] **Passo 3: mutação.**
  - Rodar `pnpm nx run sim-engine:mutate` (sozinho, em segundo plano, sem outro Vitest em paralelo; `sim-engine.md`, seção de mutação) · Esperado: pelo menos 80%.
  - Ler cada sobrevivente nos arquivos novos e mudados: se falta um teste, escrevê-lo; se o mutante é equivalente, listá-lo com o motivo.
- [x] **Passo 4: documentação.**
  - **`sim-engine.md`:** seções do sub-plano 5 (compilação, lista de eventos, falhas, defeito e retrabalho, roteamento, esteira, linha travada, OEE e gargalo, testes, mutação), com as decisões técnicas deste plano.
  - **Roteiro:**
    - linha 5 "Concluído", com link;
    - pendências novas no 6: o caso de 94,1% em regime estável, a incerteza do gargalo entre replicações, o `PLANT_DEADLOCK` com a contagem a partir do desfecho `deadlocked`, e a média entre replicações de P e Q quando algumas são `null`;
    - as pendências do 5 marcadas como decididas.
  - **README dos planos e este plano:** "Concluído", com as diferenças na execução.
- [x] **Passo 5: verificação final.** Rodar `pnpm nx run-many -t lint typecheck test`, `pnpm nx test sim-engine --coverage` e `pnpm exec prettier --check .` · Esperado: tudo verde, cobertura de pelo menos 90%.

**Diferenças na execução (30/11/2026):**
- **Auxiliares:** `eventTimesSec(log, type, stationId)` aceita só os tipos de evento de estação. `selectDefectFlags` lança erro quando a estação terminou menos peças que o pedido, para a comparação nunca passar com duas listas curtas. `requireValidPlant`, com spec, entrou além do previsto: ele lê a planta de exemplo e confere as plantas fixas das propriedades pelo `validatePlant`.
- **`arbitraryPlant`** ficou em `arbitrary-line.ts`, ao lado do `arbitraryLine`, com quem divide os geradores de tempo. Ele gera:
  - uma ou duas fontes que se juntam em `m1`, com ou sem falha;
  - de 1 a 3 estações (com ou sem falha), buffers ou esteiras;
  - o buffer `d1`, por percentual ou fila mais curta, para `pa` e `pb`;
  - a estação de qualidade `q1`, com defeito de 0 a 50%, refugo `scr1` e, às vezes, o retrabalho `rw1`, que vai à expedição;
  - limite de retrabalho de 0 a 3.

  Falha e reparo são fixos ou exponenciais, de 1 a 600 s. Teste novo: `arbitraryPlant generates only plants that validatePlant accepts`.
- **Uso confirmado por uma sonda temporária,** já apagada, sobre as 100 plantas da semente 42: refugo em 49, retrabalho em 33, falhas em 89, correia parada em 23, percentual em 53 e nenhuma travada.
- **Testes divididos:**
  - as propriedades da linha continuam; as da planta inteira são testes novos;
  - o determinismo com tudo ligado é um teste unitário sobre uma planta fixa de 8 h, além da propriedade do sub-plano 4;
  - os números aleatórios comuns viraram dois testes, um para os instantes das falhas e outro para os 10 primeiros defeitos (uma afirmação por Act);
  - a planta de exemplo virou dois testes de vazão e uma tabela do gargalo.
- **Planta de exemplo:** passou nos três critérios na primeira execução, então não houve o que trazer ao usuário. O spec ganhou `{ timeout: 30_000 }`: com a instrumentação da Stryker, ele passou dos 5 s do Vitest e parou a primeira rodada de mutação (sem ela, leva de 1 a 1,8 s).
- **Mutação:** 93,47% em 130 min. Detalhes, equivalentes e lacunas estão em `sim-engine.md`, "Mutação (sub-plano 5)". Quatro testes novos fecharam as lacunas reais. Foram escritos depois do código, e uma rodada da Stryker só nas linhas mostrou que cada um mata o seu mutante:
  - `RN-SIM-020: a station counts its defective finishes, and its quality falls with them`;
  - `RN-SIM-020: the line OEE is the bottleneck's, even when it is not the first station`;
  - `UC-SIM-002: the final state of a station under repair with no part shows no processing left`;
  - `RN-SIM-019: a part keeps the destination it drew while other parts enter its buffer`.

  A planta do gargalo virou a constante `activeBottleneckPlant`, usada por dois testes.
- **Previsões da tarefa 8:**
  - os dois `Math.max(0, …)` da esteira **não** sobreviveram, porque a Stryker troca a chamada por `Math.min` e não a apaga;
  - o sinal da linha travada na entrada em correia parada sobreviveu, como previsto.
- **Revisão de código (30/11/2026):**
  - o `arbitraryPlant` ganhou linhas em branco e construtores com nome: `makeTimedStation`, `makeSplitter` e `makeQualityCheck`. Os tipos `PlantStage` e `Split` passaram a ser escritos à mão, sem depender do gerador. As plantas geradas são as mesmas;
  - nas duas propriedades dos números aleatórios comuns, o ciclo de `m3` passou a ir de 61 a 120 s, acima do intervalo de 60 s da fonte, para que `m1` bloqueie em toda execução (decisão do usuário). Com 1 a 120 s, as execuções com 30 s ou menos comparavam duas rodadas iguais por construção;
  - a planta de exemplo calcula a vazão de `base` uma vez, num `beforeAll` com tempo-limite de 30 s (decisão do usuário). Antes, os dois testes de vazão repetiam as mesmas 30 replicações.
- **Pendência levada ao roteiro:** a mutação levou 130 min. Fica proposto tirar o `demo-line.spec.ts` da mutação e medir um `concurrency` maior; isso muda a configuração e depende do usuário.

**Commit sugerido:** `test(sim-engine): check conservation, Little's law and common random numbers on full plants` (passos 1 e 2) e `docs: close sub-plan 5 of the engine roadmap` (passo 4) · arquivos: os listados.

---

## Revisão

Autorrevisão: 10 correções. `plan-reviewer` (critérios 2 e 5: regras RN e determinismo do motor), uma passada: 4 erros e 7 sugestões, todos aceitos depois de conferidos. As três premissas que ele mandou confirmar foram resolvidas assim: duas viraram decisões do usuário (percentual e 94,1%), e o OEE `null` deixou de existir pela forma fechada.

| # | Achado | Fonte | Aceito? | Motivo |
| --- | --- | --- | --- | --- |
| 1 | O teste "reparo adia a trava" estava na tarefa 6, mas usa a falha da tarefa 7 | autorrevisão | Sim | Movido para a linha da tarefa 7 no plano de testes |
| 2 | Entre as tarefas 3 e 8, a compilação aceitaria recursos que a replicação ainda ignoraria em silêncio, e o typecheck da tarefa 3 não fecharia | autorrevisão | Sim | Recusa temporária em `createRun`, tirada recurso a recurso; a tarefa 3 já lê `routing.toIndex` |
| 3 | O teste do refugo fazia conta na asserção | autorrevisão | Sim | Usa `countUnaccountedParts` e `exitTimesSec` |
| 4 | O teste da retrabalhada no empate deixava os tempos para o implementador | autorrevisão | Sim | Planta e instantes calculados à mão |
| 5 | O caso de validação da esteira esquecia a saída aos 480 s, dentro dos 500 s | autorrevisão | Sim | Seis saídas |
| 6 | O OEE de 0,4 dependia de um `idealCycleSec` que o construtor não fixava | autorrevisão | Sim | `makeFailingStation` usa `idealCycleSec = cycleSec` |
| 7 | `chooseShortestQueue` pedia um vetor de vagas montado a cada chamada | autorrevisão | Sim | Recebe um predicado, como o `acceptsFrom` |
| 8 | A propriedade dos números aleatórios comuns cortava prefixos no teste | autorrevisão | Sim | Planta fixa e auxiliares `eventTimesSec` e `selectDefectFlags` |
| 9 | O plano dizia que um teste mostraria o sorteio consumido com p = 0, o que não se observa com uma sequência por propósito | autorrevisão | Sim | Restrição reescrita: sem ramo no código e sem teste que a afirme |
| 10 | Linha da tarefa 3 com "Consome: `cancelSlot` não" | autorrevisão | Sim | Removido |
| 11 | Uma planta válida (`b1 ⇄ b2` com fila mais curta) faz o `moveParts` mover a mesma peça para sempre, sem contar evento | plan-reviewer (erro) | Sim | Conferido em `flow-graph.ts` e `routing-rules.ts`: o esquema aceita. Movimentos contam no teto de eventos; foco 25 e teste na tarefa 4 |
| 12 | Procurar a trava só depois de fim, reparo ou parada perde ciclos de buffers formados em instantes de chegada | plan-reviewer (erro) | Sim | Exemplo conferido à mão. A busca roda também quando alguma peça andou; foco 26 e teste na tarefa 6 |
| 13 | O teste do limite de retrabalho passava sem limite e com contador por estação (`m3` sem saída de retrabalho) | plan-reviewer (erro) | Sim | `m3` ganha retrabalho para `m4`; só o contador somado manda ao refugo |
| 14 | Focos 1, 12 e 15 sem teste | plan-reviewer (erro) | Sim | Testes novos nas tarefas 7, 4 e 8 |
| 15 | A ordem "fim antes de falha" muda resultado, não só o log | plan-reviewer (sugestão) | Sim | Conferido: muda `availableSinceSec` e `finishCount`. A decisão diz que a ordem é obrigatória e por quê |
| 16 | Cenários de 50 e 52 s abaixo do mínimo de 60 s do esquema | plan-reviewer (sugestão) | Sim | `PLANT_LIMITS.minDurationH` é 1/60 h; durações passam a 60 s, com os valores esperados conferidos |
| 17 | As regras não diziam o que conta como preso, e a RN-SIM-010 falava só de fonte e estação | plan-reviewer (sugestão) | Sim | Ajustes de RN-SIM-010 e 017 na tarefa 1; "uma vez por passagem" |
| 18 | Esteira parada e cheia com o espaçamento já liberado não contava como presa | plan-reviewer (sugestão) | Sim | "Sem vaga (capacidade ou espaçamento)", como no `hasRoom` |
| 19 | Contas nos testes (frações, `1 − downRatio`) | plan-reviewer (sugestão) | Sim | Auxiliares `exitShare`, `passesPerLeftPart`, `scrapShare`; a disponibilidade lê `downRatio` contra 0,05709 até a tarefa 9 |
| 20 | `makeFixedConveyor` repete o `makeConveyor` | plan-reviewer (sugestão) | Sim | Removido |
| 21 | Média de P e Q `null` entre replicações; nome do teste do foco 3; empate da retrabalhada testado só na tarefa 5 | plan-reviewer (sugestão) | Sim | Pendência no 6; teste renomeado; `headReworked` entra no `chooseInput` só na tarefa 5. Além disso, conferindo a sugestão sobre o OEE, notei que D × P × Q = `idealCycleSec` × boas / T sempre tem valor: o OEE deixa de ser `null` |

