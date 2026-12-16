# Plano: tetos medidos e fechamento do marco 1 (sub-plano 9)

| Campo | Valor |
| --- | --- |
| Status | Concluído (16/12/2026) |
| Data | 15/12/2026 |
| Pedido | "mergeado, pode prosseguir" (15/12/2026), depois do PR #17, para a linha 9 do roteiro: "Valores padrão dos tetos, medidos; relatório dos testes contra a literatura para o post", com "Teste de desempenho que fixa os tetos". Às três perguntas do planejamento o usuário respondeu "continue", e as recomendações foram adotadas; depois confirmou: "escreve o ADR-0016, tentativas dividem o teto, valores confirmados" |
| Contexto | [ADR-0011](../adr/0011-motor-de-simulacao-e-esquema.md) ("Em aberto", itens 2, 8 e 10, riscos); [ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md) (o motor só importa tipos e o `applyScenario` do esquema); [ADR-0009](../adr/0009-estrategia-de-testes.md); [ADR-0013](../adr/0013-erros-esperados.md); [UC-SIM-002](../product/use-cases/uc-sim-002-executar-simulacao.md) (2a, 4a), [UC-SIM-003](../product/use-cases/uc-sim-003-sugerir-aquecimento.md) (2a), [UC-SIM-004](../product/use-cases/uc-sim-004-avancar-ate-instante.md) (3a); [simulation.md](../product/simulation.md), "Validação contra a literatura"; [milestones.md](../product/milestones.md); [`sim-engine.md`](../architecture/sim-engine.md); [`code-style.md`](../architecture/code-style.md) seções 3, 7 e 10 |
| Roteiro | [Esquema da planta e motor (marco 1)](2026-11-04-roteiro-motor.md), sub-plano 9, o último |

**Objetivo:** dar aos tetos de segurança valores padrão medidos no Node e nos três navegadores, limitar também o tamanho do resultado, publicar o relatório dos testes contra a literatura e fechar o roteiro do motor e o marco 1.

**Arquitetura:**
- **Medição** (`libs/sim-engine/measurements/limits/`), no molde da medição da D4: a mesma função roda no Node e no Chromium, Firefox e WebKit pelo modo navegador do Vitest, e grava um JSON por ambiente. Ela mede eventos por segundo, bytes do resultado por fatia e por evento do log, e o peso da normal truncada.
- **Tetos** (`replication/run-options.ts`, `modes/`): `DEFAULT_SIMULATION_LIMITS` com os valores tirados da medição por fórmula; as opções deixam de exigir os tetos; o teto de eventos passa a valer para a chamada inteira, dividido igualmente entre as replicações que ela roda; teto novo `sliceCount` (replicações × fatias de 60 s).
- **Fechamento:** um teste de desempenho no CI noturno, o caso M/M/1/K que a tabela de validação promete e nenhum teste verifica, o relatório da literatura e os documentos de fechamento.

**Regras e registros:** UC-SIM-002 (garantia mínima, 2a e 4a), UC-SIM-003 (2a), UC-SIM-004 (3a); RN-SIM-001 (o resultado de uma execução que termina não muda; a versão fica 0.4.0); ADR-0011 ("Em aberto": valores dos tetos), ADR-0015 (item 1), ADR-0009, ADR-0013.

## Restrições globais

- O motor não importa valores do pacote principal do esquema, só tipos, e o `applyScenario` pelo caminho próprio (ADR-0015, item 1; regra de lint `plantSchemaImportPattern`). Specs e auxiliares de teste podem importar valores (ADR-0015, item 2). Importar `PLANT_LIMITS` pede o registro novo proposto abaixo.
- Limites do esquema (`libs/plant-schema/src/limits.ts`): `elementCount` 500, `durationH` 720 (2.592.000 s), `minReplicationCount` 5, `maxReplicationCount` 100.
- Um valor igual ao teto é aceito (`SimulationLimits`, JSDoc atual).
- `SIMULATION_LIMIT_EXCEEDED` traz `{ limit, replication }`; `replication` é `null` para os tetos conferidos antes de qualquer replicação (ADR-0013, `simulation-error.ts`).
- O resultado de uma execução que termina não muda: o resultado fixo da 0.4.0 (`2ee2c19cb598714b`) continua passando, sem versão nova.
- `performance.now` é proibido pelo lint em todo o projeto do motor, inclusive specs e `measurements/` (o primeiro bloco de `eslint.config.mjs` não tem `files`). A tarefa 1 libera só em `measurements/**` e `**/*.long.spec.ts`, com casos no `lint-conformance.spec.ts`.
- Mutação só por arquivo; a completa fica no CI noturno (decisão do sub-plano 8).

## Decisões tomadas com o usuário

| Pergunta | Resposta | Data |
| --- | --- | --- |
| Quanto tempo a maior execução permitida pode levar no navegador | 30 s, no navegador mais lento medido nesta máquina (recomendação adotada; confirmado pelo usuário em 15/12/2026: "valores confirmados"). Palpite: não há literatura (ADR-0011, "Em aberto") | 15/12/2026 |
| Como limitar o tamanho do resultado | Teto novo `sliceCount` (replicações × fatias), com orçamento de 100 MB de JSON para as séries, mais 100 MB para o log da replicação animada (recomendação adotada; confirmado pelo usuário em 15/12/2026: "valores confirmados"). Sem registro novo: o ADR-0011 exige a série de cada replicação, e o teto não a tira | 15/12/2026 |
| Arredondamento dos padrões e limite da normal truncada | Cada padrão arredondado para baixo a dois algarismos significativos; a normal truncada vira pendência com dono se pesar mais de 20% do tempo da replicação (palpites do autor; confirmado pelo usuário em 15/12/2026: "valores confirmados") | 15/12/2026 |
| Forma do relatório dos testes contra a literatura | Documento em `docs/product/` com cada caso, e um rascunho do post do LinkedIn entregue na conversa, para o usuário revisar (recomendação adotada; confirmado pelo usuário em 15/12/2026: "valores confirmados") | 15/12/2026 |
| Plantas grandes passam do teto de eventos medido (tarefa 1) | Fixar os tetos medidos agora e registrar a pendência no roteiro, com dono no marco 2: "fixa os tetos agora e registra a pendência das plantas grandes" | 15/12/2026 |

## Decisões técnicas deste plano

- **Teto de eventos por chamada, dividido entre as replicações.** Hoje o `eventCount` vale por replicação, e uma execução de 100 replicações pode gastar 100 vezes o teto. Passa a valer para a chamada: o `simulateReplications` (o `run` e cada tentativa das pilotos) dá a cada replicação ⌊`eventCount` / quantas roda⌋. Assim o total fica limitado, a replicação que passa continua identificada (o erro continua reprodutível) e cada replicação conhece o seu teto antes de rodar, o que mantém possível rodar replicações em Workers paralelos (ADR-0011, item 10). O passo a passo recebe ⌊`eventCount` / `replicationCount` do cenário⌋, o mesmo da replicação 0 no `run`: o que roda passo a passo também roda no `run`, e o log fica no orçamento. No `suggestWarmup`, o teto vale para a chamada inteira: as 5 pilotos de cada tentativa recebem ⌊(`eventCount` − passos já gastos nas tentativas anteriores) / 5⌋, o que limita as 10 tentativas ao orçamento de 30 s (confirmado pelo usuário em 15/12/2026: "tentativas dividem o teto"; a alternativa, um teto por tentativa, deixa o pior caso em cerca de 14,5 × 30 s, uns 7 min, pela estimativa do sub-plano 7).
- **Teto de fatias.** `sliceCount` limita replicações × ⌈`durationSec` / 60⌉, conferido antes de qualquer replicação, com `replication: null`: no `simulateReplications` (o `run` com N; cada tentativa das pilotos com 5) e no `startStepRun` (com o `replicationCount` do cenário, para recusar o que o `run` recusa).
- **Elementos e duração num só lugar.** `DEFAULT_SIMULATION_LIMITS.elementCount` é `PLANT_LIMITS.elementCount`, e `durationSec` é `PLANT_LIMITS.durationH × 3600`, importados por um caminho próprio do esquema, `@takt/plant-schema/limits`, como o do `applyScenario` (`limits.ts` não importa nada). Pede o [ADR-0016](../adr/0016-limites-do-esquema-no-motor.md), aceito, que complementa o item 2 do ADR-0011 e o item 1 do ADR-0015 (o usuário escolheu o registro em 15/12/2026: "escreve o ADR-0016"; a alternativa, repetir os dois números no motor com um teste de igualdade, quebra o item "Duplicação" do guia sem um critério da seção 3 que se aplique).
- **Tetos opcionais nas opções.** `RunOptions.limits` passa a ser opcional; `run`, `suggestWarmup` e `startStepRun` resolvem uma vez `options.limits ?? DEFAULT_SIMULATION_LIMITS`. As funções internas recebem `ResolvedRunOptions` (`RunOptions` com `limits` obrigatório), para que nenhuma esqueça o padrão.
- **Fórmulas dos padrões**, cada número arredondado para baixo a dois algarismos significativos:
  - `eventCount` = o menor entre: 30 s × a menor taxa de eventos e movimentos por segundo entre os ambientes e as plantas de referência; 5 × 100 MB ÷ o maior número de bytes por evento do log (a replicação animada recebe no máximo `eventCount` / 5 eventos, porque toda execução tem pelo menos 5 replicações); e 100 MB ÷ o maior número de bytes por peça guardada no estado final e no estado salvo (cada peça guardada chegou por um evento da chamada, então a chamada guarda no máximo `eventCount` peças; vale para uma chamada que parte do zero, porque no continuar as peças restauradas chegaram em chamadas anteriores, achado da segunda revisão de código da tarefa 1 e registrado na pendência das plantas grandes);
  - `sliceCount` = (100 MB − 100 × a maior parte fixa por replicação, sem peças) ÷ o maior número de bytes por fatia;
  - `elementCount` = 500 e `durationSec` = 2.592.000, os do esquema.
- **Bytes medidos em JSON** (`JSON.stringify`), aproximação do que o `postMessage` copia. Palpite: o objeto na memória ocupa mais que o JSON; o orçamento de 100 MB tem essa folga implícita.
- **Normal truncada:** a medição compara a replicação 0 da planta de exemplo com os ciclos originais e com cada ciclo trocado por uma normal truncada de mesma média, desvio-padrão de 25% da média e limites em média ± 2 desvios; o peso é a razão entre os dois tempos, menos 1. Guardar Φ(a) e Φ(b) na compilação (pendência do sub-plano 1) fica fora deste plano; se o peso medido passar de 20% do tempo da replicação (palpite), vira pendência com dono no roteiro.

## Foco de revisão

1. `eventCount` que não divide pelo número de replicações: cada uma recebe o piso; a soma fica abaixo do teto.
2. `eventCount` menor que o número de replicações: o teto de cada uma é 0, e a replicação 0 para no primeiro evento, com o número dela.
3. Fatias exatamente no teto: aceito; uma a mais: recusado antes de rodar.
4. Duração que não é múltipla de 60 s: a última fatia, menor, conta inteira (⌈`durationSec` / 60⌉).
5. Modo continuar: as fatias contam a duração da continuação, não o relógio absoluto.
6. Tentativa estendida das pilotos que passa do teto de fatias: `SIMULATION_LIMIT_EXCEEDED` com `replication: null`, como o teto de duração hoje.
7. Opções sem `limits`: usam o padrão; opções com `limits`: usam os dados, sem misturar campo a campo.
8. A medição num ambiente que não grava o arquivo (o navegador sem `server.commands`): falha o teste da medição, que espera o `writeFile`, não passa em silêncio.
9. Planta que guarda muitas peças (filas e buffers grandes, estações lentas): o resultado fica no orçamento, porque as peças guardadas não passam das chegadas da chamada.
10. Planta desenhada para custar caro por evento (linha em série de 500 elementos, travada pelo fim): a taxa dela entra na fórmula do `eventCount`.
11. O passo a passo e o `run` com os mesmos tetos: o que um aceita o outro aceita, para a replicação 0.

## Segurança

| Ameaça (ADR de origem) | Como este plano trata | Tarefa e teste |
| --- | --- | --- |
| Planta desenhada para travar o motor (ADR-0011, riscos) | Padrões medidos, com a taxa da pior planta de referência (a linha em série travada, que exercita a busca da trava a cada instante); teto de eventos por chamada, que limita o total de 100 replicações e das tentativas das pilotos | 1: planta em série; 2: testes da divisão; 3: teste de desempenho |
| Resultado grande demais para a memória do navegador e o `postMessage` (ADR-0011, item 8; pendência do 6a) | `sliceCount` para as séries; o `eventCount` limitado também pelo log e pelas peças guardadas | 2: testes do `sliceCount`; 3: teste do tamanho do resultado |
| Log de eventos muito grande (ADR-0011, riscos) | O `eventCount` padrão também respeita 100 MB de log na replicação animada (fórmula em "Decisões técnicas"); o acúmulo dos trechos do passo a passo na cena é do marco 2 | 1: bytes por evento; 5: pendência para o marco 2 |
| Código do motor acessando o DOM ou a rede (ADR-0011, riscos) | Não se aplica: a medição fica fora do código do motor (`measurements/`), e o código do motor não muda de fronteira | — |
| Corpo enorme ou muito aninhado (ADR-0008) | Não se aplica: o tamanho do arquivo importado (RN-JSN-005) é do marco 3 | — |
| Dados pessoais em logs (ADR-0007) | Não se aplica: a medição grava só números, o nome do ambiente e o *user agent* do navegador, como a da D4 | — |

## Plano de testes

| Requisito, regra ou linha do foco de revisão | Nível | Teste | Tarefa |
| --- | --- | --- | --- |
| Medição determinística entre ambientes; foco 8 | medição | `records the steps, the time and the bytes of the reference runs` (passos iguais aos esperados em todo ambiente; espera o `writeFile`) | 1 |
| Plantas de referência de 500 elementos; foco 10 | unitário | `makeWidePlant: builds a plant the schema accepts with the given number of lines`; `makeChainPlant: builds a serial line the schema accepts with the given number of stations` | 1 |
| `performance.now` só na medição e nos testes longos | unitário (lint) | casos novos no `lint-conformance.spec.ts`: `rejects performance.now in engine code`, `accepts performance.now in measurements and long specs` | 1 |
| Caminho próprio dos limites do esquema (ADR-0016) | unitário (lint) | motor: `accepts importing @takt/plant-schema/limits in engine code`, `rejects PLANT_LIMITS imported from the schema root in engine code`; esquema: `rejects a value import in the files of the package subpaths`, `accepts a type import in the files of the package subpaths` | 2 |
| Caminho próprio dos limites do esquema (ADR-0016) | unitário | `limits path: exports PLANT_LIMITS` (esquema, no molde de `apply-scenario-path.spec.ts`) | 2 |
| Padrões; foco 7 | unitário | `UC-SIM-002: a run without limits uses the default limits`; `... the default element limit equals the plant schema limit`; `... the default duration limit equals the plant schema limit` | 2 |
| Divisão do teto; focos 1, 2 e 11 | unitário | `UC-SIM-002: the event limit is shared evenly among the replications of a run`; `... a limit below the replication count stops replication 0 at its first event`; `UC-SIM-004: a step run gets the event limit of replication 0 of the run`; `UC-SIM-003: the attempts of a warm-up suggestion share the event limit` | 2 |
| Teto de fatias; focos 3 a 6 | unitário | `UC-SIM-002: a run whose replications times slices pass the limit throws SIMULATION_LIMIT_EXCEEDED before any replication`; `... accepts slices exactly at the limit`; `... counts a shorter last slice`; `... a continue run counts the slices of its own duration`; `UC-SIM-003: an extended pilot attempt past the slice limit throws SIMULATION_LIMIT_EXCEEDED without a replication`; `UC-SIM-003: the pilots share the event limit of an attempt`; `UC-SIM-004: a step run counts the slices of its one replication` | 2 |
| Desempenho no teto | longo (noturno) | `UC-SIM-002: a run of the wide plant that spends the default event limit finishes within the Node budget` | 3 |
| Tamanho do resultado; foco 9 | longo (noturno) | `UC-SIM-002: a run that holds a part per arrival up to the default event limit returns a result within the memory budget` | 3 |
| M/M/1/K | literatura | `makeMm1Plant: sets the source queue capacity`; `UC-SIM-002: M/M/1/K with ρ = 0.8 and K = 5 loses 1024/11529 of the arrivals` | 4 |

- **Níveis:** unitário e literatura, como nos sub-planos anteriores; longo para o desempenho, porque o tempo depende da máquina e não deve barrar um PR; medição, fora da suíte, como a da D4. Propriedade não se aplica: os tetos têm fronteiras fixas, e os testes de fronteira as cobrem.
- **Dados de teste:** a linha fixa dos testes de teto do `simulate-replication.spec.ts` (passos por replicação conhecidos, iguais em toda replicação); `makeMm1Plant` com a fila da fonte K − 1; a planta larga `makeWidePlant(lineCount)` e a linha em série `makeChainPlant(stationCount)`; `testLimits` ganha `sliceCount: 100_000_000` e `eventCount: 1_000_000_000`, para que nenhum teste existente bata nos tetos novos.
- **Metas:** 90% de linhas e ramos no motor e no esquema; mutação de 80% no motor, por arquivo, nos arquivos mudados.
- **Como rodar:** `pnpm nx test sim-engine`, `pnpm nx test sim-engine --coverage`, `pnpm nx run sim-engine:test-long`, `pnpm nx run sim-engine:measure-limits` (alvo novo, tarefa 1), `pnpm nx run-many -t lint typecheck test`, `pnpm exec prettier --check .`.

## Desvios do guia de estilo

Nenhum. Repetir os limites do esquema no motor quebraria o item "Duplicação" sem um critério da seção 3 que se aplique; por isso o registro abaixo.

## Registros novos propostos

- **[ADR-0016](../adr/0016-limites-do-esquema-no-motor.md) (aceito em 15/12/2026), o motor importa os limites do esquema por um caminho próprio.** Complementa o item 2 do ADR-0011 e o item 1 do ADR-0015: `@takt/plant-schema/limits`, em `exports`, apontando para `limits.ts`; a regra de lint do motor passa a aceitar `apply-scenario` e `limits`, e o lint do esquema passa a recusar importações de valores nos dois arquivos dos caminhos próprios. Escrito e aceito em 15/12/2026.
- Os valores dos tetos não viram registro: são medidos e mudam com o motor; ficam no `sim-engine.md` e nas regras (critérios do `writing-decision-records`: fácil de reverter). O "Em aberto" do ADR-0011 não é editado (registro aceito); a indicação de onde cada item foi resolvido fica no roteiro e no `sim-engine.md`.

## Cerimônia observada

Nenhuma.

---

## Tarefa 1: medir

**Arquivos:**
- Criar:
  - `libs/sim-engine/src/tests/helpers/wide-plant.ts` (`makeWidePlant(lineCount: number): Plant`) e `chain-plant.ts` (`makeChainPlant(stationCount: number): Plant`), cada um com o spec ao lado;
  - `libs/sim-engine/measurements/limits/measure-limits.ts` (`measureLimits(environment: string, userAgent: string, now: () => number): LimitsMeasurement`);
  - `libs/sim-engine/measurements/limits/limits.node.measure.ts` e `limits.browser.measure.ts`;
  - `libs/sim-engine/measurements/limits/expected-steps.ts` (os passos esperados de cada execução de referência);
  - `libs/sim-engine/vitest.limits.config.mts`.
- Modificar: `libs/sim-engine/package.json` (alvo `measure-limits`), `libs/sim-engine/vitest.measure.config.mts` (o `include` passa a `measurements/math/**`, para não rodar a medição dos tetos no `measure-math`), `libs/sim-engine/eslint.config.mjs` (libera `performance.now` só em `measurements/**` e `**/*.long.spec.ts`) e `libs/sim-engine/src/lint-conformance.spec.ts` (os dois casos).

**Interfaces:**
- Produz:
  - `makeWidePlant(lineCount)`: `lineCount` linhas paralelas de 10 elementos (fonte exponencial de média 60 s, 4 estações exponenciais de média 50 s, 4 buffers de capacidade 5, expedição), num cenário de turno de 8 h, 5 replicações; `makeWidePlant(50)` tem os 500 elementos do teto do esquema.
  - `makeChainPlant(stationCount)`: uma fonte exponencial de média 1 s com fila de 10.000, `stationCount` estações em série de ciclo fixo 1 s com buffers de capacidade 1 entre elas, a última de ciclo fixo 600 s, e uma expedição; `makeChainPlant(249)` tem 500 elementos, fica travada pelo fim e guarda uma peça por chegada na fila da fonte. É a planta adversária: a busca da trava roda a cada instante sobre a cadeia inteira (`deadlock.ts`).
  - `LimitsMeasurement`, por planta de referência (`demo`, a planta de exemplo; `wide`; `chain`): os passos e os milissegundos da replicação 0 em 8 h; os bytes de JSON do `run` com 5 replicações em 1 h e em 8 h, para separar a parte fixa por replicação da parte por fatia; os bytes por evento do log; os bytes por peça guardada (estado final mais estado salvo, pela `chain` em dois instantes com contagens de peças diferentes); e, só na `demo`, o peso da normal truncada ("Decisões técnicas").

- [x] **Passo 0: lint.** Os dois casos do `lint-conformance.spec.ts`, vermelhos, e a liberação no `eslint.config.mjs`.
- [x] **Passo 1: plantas de referência**, testes primeiro: `makeWidePlant: builds a plant the schema accepts with the given number of lines` e `makeChainPlant: builds a serial line the schema accepts with the given number of stations` (`validatePlant` aceita as duas com 500 elementos).
- [x] **Passo 2: a medição.** O teste de cada ambiente grava o JSON em `test-output/limits-measurement/<ambiente>.json` e afirma que os passos de cada execução são os de `expected-steps.ts`. Primeiro valor conhecido: 8.454 passos na replicação 0 da planta de exemplo em 8 h (medido no Node em 15/12/2026); os outros entram na primeira rodada no Node e são conferidos nos navegadores.
- [x] **Passo 3: rodar** `pnpm nx run sim-engine:measure-limits` · Esperado: PASSA nos 4 ambientes, com os mesmos passos.
- [x] **Passo 4: calcular e registrar** os padrões pelas fórmulas de "Decisões técnicas", e a razão entre a taxa do Node e a do navegador mais lento na `chain` (a tarefa 3 usa), com a tabela de cada ambiente no `sim-engine.md` (seção nova "Tetos medidos (sub-plano 9)"), data, máquina e versões dos navegadores. Se o peso da normal truncada passar de 20%, a pendência do sub-plano 1 ganha dono no roteiro. **Parar e mostrar os números ao usuário antes da tarefa 2.**

**Diferenças na execução (15/12/2026):**

- **A planta adversária é a larga, não a em série.** Na `chain`, a busca da trava só roda quando uma estação termina (a última, a cada 600 s); quem custa caro por passo é a `wide`, porque o `moveParts` percorre todos os elementos a cada instante e quase todo evento dela tem um instante só seu. A menor taxa, a do Node na `wide`, entra na fórmula; a tarefa 3 passa a usar a `wide` no teste de tempo e mantém a `chain` no de memória.
- **`makeChainPlant` tem um buffer antes de cada estação**, o primeiro entre a fonte e a primeira estação. Com buffers só entre as estações, como o plano descrevia, `makeChainPlant(249)` teria 499 elementos, não 500.
- **`measureLimits(environment, details, demoPlant, now)`** recebe a planta de exemplo, porque o navegador não lê arquivos; o teste do Node a lê com `readFileSync`, e o do navegador, pelo `server.commands.readFile` do Vitest.
- **O log é medido só no `run` de 1 h**, numa execução à parte com o log: medir também o de 8 h custava mais de 100 s na `wide` e dava os mesmos bytes por evento.
- **A normal truncada é comparada em 72 h, com 15 rodadas de cada, alternadas**, contra a `demo` com os ciclos fixos nas mesmas condições: em 8 h e com 3 rodadas, os tempos (20 a 70 ms) ficavam no ruído, e sem alternar (todas as fixas antes, achado da revisão de código) o peso por passo variou de −24% a +26%. Alternadas, deu de −14% a +14%, abaixo dos 20% em todos os ambientes: sem pendência nova, pela regra do plano.
- **Um ambiente por vez.** Na primeira rodada, o Vitest rodou os quatro ao mesmo tempo, e o Node caiu de cerca de 15 mil para 9 mil passos/s na `wide`; com `maxWorkers: 1`, o Node ainda rodava junto com os navegadores. O alvo `measure-limits` passou a rodar o projeto `node` e depois o `browser`, em dois comandos, e o config desliga o paralelismo. Os passos foram os mesmos nos quatro ambientes em todas as rodadas.
- **Script do cálculo** no repositório, `measurements/limits/compute_limits.py`, no molde do `compare.py` da D4, para que os padrões possam ser refeitos; o comando entrou no `CLAUDE.md` e no `workspace.md`.
- **Casos de lint:** o `rejects performance.now in engine code` do plano já existia (`rejects performance.now() in the engine`). Entraram `accepts performance.now in` a medição e um spec longo (vermelhos antes da liberação), e três que já passavam antes dela e guardam o alcance da liberação: `rejects performance.now in a spec that is not long` e `still rejects` `Date.now()` na medição e `Math.random()` num spec longo.
- **Resultado:** `eventCount` = 420.000 (decidido pela memória das peças guardadas; o tempo daria 600.830 na última rodada) e `sliceCount` = 290.000, iguais nas quatro rodadas; a tabela está no `sim-engine.md`, "Tetos medidos". A planta larga não roda nem uma replicação e meia de 8 h no teto: pendência no roteiro com dono no marco 2, por decisão do usuário.
- **Verificação:** os 744 testes do motor e os 259 do esquema passam; lint, typecheck e Prettier passam; `measure-limits` passa nos quatro ambientes.
- **Revisão de código (15/12/2026), 7 ajustes aplicados:** o JSDoc do `makeChainPlant` deixou de dizer que ela é a mais cara por passo; as rodadas da normal truncada passaram a se alternar, e a medição foi refeita; o `measure-limits.ts` entrou na lista da tarefa 2 (fica fora do `grep` em `src/`); o `compute_limits.py` diz qual ambiente falta; dois textos corrigidos; o campo `sliceCount` de `RunSize`, que o cálculo não usava, saiu; um log `null` lança erro em vez de gravar zero.
- **Segunda revisão de código (15/12/2026), 6 ajustes aplicados:** a conta da memória das peças vale só para uma chamada que parte do zero (no continuar, as peças restauradas não contam nos eventos), registrado no `sim-engine.md` e na pendência das plantas grandes; o `compute_limits.py` para com mensagem clara quando um padrão não é positivo e quando os bytes diferem entre ambientes (testado com cópias alteradas dos JSONs); o 28_800 repetido virou `SHIFT_SEC`; o `makeChainPlant` usa `PLANT_LIMITS.gridCells`; o `workspace.md` ensina a medir um ambiente só.

**Commit sugerido:** `feat(sim-engine): measure the cost of runs in Node and the browsers` · arquivos: os listados.

---

## Tarefa 2: tetos padrão, por chamada, e teto de fatias

**Pré-requisito:** o ADR-0016 aceito pelo usuário.

**Arquivos:**
- Modificar:
  - `libs/plant-schema/package.json` (`exports` ganha `./limits`) e `libs/sim-engine/eslint.config.mjs` (`plantSchemaImportPattern` aceita `apply-scenario` e `limits`), com os casos no `lint-conformance.spec.ts` do motor;
  - `libs/plant-schema/eslint.config.mjs` (bloco para `src/apply-scenario.ts` e `src/limits.ts` que recusa importações de valores e aceita as de tipo; ADR-0016, item 3), com os casos no `lint-conformance.spec.ts` do esquema;
  - `libs/sim-engine/src/replication/run-options.ts` (`sliceCount`, `limits` opcional, `ResolvedRunOptions`, `DEFAULT_SIMULATION_LIMITS` a partir de `PLANT_LIMITS`);
  - `libs/sim-engine/src/modes/simulate-replications.ts` (divisão do teto de eventos, teto de fatias);
  - `libs/sim-engine/src/modes/run.ts`, `suggest-warmup.ts` e `step-run.ts` (padrão; o passo a passo confere as fatias com o `replicationCount` do cenário);
  - as funções internas que recebem `RunOptions` passam a receber `ResolvedRunOptions` (`compile-plant.ts`, `simulate-replication.ts`), e com elas os specs e o auxiliar `tests/helpers/mean-over-replications.ts` que declaram `RunOptions` e chamam funções internas (os 19 arquivos de `grep -rl RunOptions libs/sim-engine/src`, menos os que só chamam `run`, `suggestWarmup` e `startStepRun`);
  - `libs/sim-engine/src/errors/simulation-error.ts` (JSDoc: `sliceCount` com `replication: null`);
  - `libs/sim-engine/src/index.ts` (exporta `DEFAULT_SIMULATION_LIMITS`);
  - `libs/sim-engine/src/tests/helpers/make-plant.ts` (`testLimits`);
  - `libs/sim-engine/measurements/limits/measure-limits.ts`, fora de `src/` e por isso fora do `grep`: passa `RunOptions` ao `compilePlant` e ao `startReplication`, e passa a usar `{ ...DEFAULT_SIMULATION_LIMITS, eventCount: Number.MAX_SAFE_INTEGER }` em vez de repetir os limites do esquema;
  - os specs com teto de eventos próprio que passam pela divisão (`grep -n "eventCount: [0-9]"`): o teto é multiplicado pelo número de replicações da chamada, e cada teste mantém a intenção e a replicação esperada:
    - `run.spec.ts`, "a limit after a deadlock throws the limit error" (100 → 500; a extensão 4a: as replicações anteriores travam e a 3 passa do teto) e "a run whose replication 3 passes the event limit" (45 → 45 × 5);
    - `continue.spec.ts`, "the event limit counts only the steps of the continuation" (100 → 500);
    - `suggest-warmup.spec.ts`, "a pilot past the event limit" (10 → 50);
    - `step-run.spec.ts`, os três testes do teto (1, 3 e 1, multiplicados pelo `replicationCount` do cenário da linha fixa);
    - os de `simulate-replication.spec.ts` e `warm-up.spec.ts` chamam o `simulateReplication` direto, que não divide, e só mudam de tipo;
- Criar: `libs/plant-schema/src/limits-path.spec.ts`, `libs/sim-engine/src/modes/check-slice-count.ts` (`checkSliceCount(compiled: CompiledPlant, replicationCount: number, limits: SimulationLimits): void`) e os testes nos specs de `run`, `suggest-warmup`, `step-run` e no spec novo `run-options.spec.ts`.

**Interfaces:**
- Consome: os números da tarefa 1.
- Consome também: `PLANT_LIMITS` de `@takt/plant-schema/limits`.
- Produz: `SimulationLimits { elementCount; durationSec; eventCount; sliceCount }`; `SimulationLimit` ganha `'sliceCount'`; `DEFAULT_SIMULATION_LIMITS: SimulationLimits`; `RunOptions.limits?: SimulationLimits`; `ResolvedRunOptions = RunOptions & { readonly limits: SimulationLimits }`; `suggestWarmup(plant, scenarioId, options: Pick<RunOptions, 'limits'> = {})`.

Testes, cada um vermelho antes do código (nomes e níveis em "Plano de testes"):
- [x] **Passo 1: caminho próprio e padrões.** Primeiro o caminho do ADR-0016: o teste `limits path: exports PLANT_LIMITS` e os casos de lint do motor e do esquema, cada um vermelho antes da mudança no `package.json` e nos dois `eslint.config.mjs`. Depois, o sem-teto usa o padrão: um cenário de 720 h com 100 replicações numa linha mínima lança `{ limit: 'sliceCount', replication: null }` sem opção de tetos, antes de rodar (vale se o padrão de fatias da tarefa 1 ficar abaixo de 4.320.000, como a estimativa indica; se não, o teste usa o primeiro cenário acima dele). Os dois testes de igualdade com `PLANT_LIMITS` (500; 720 × 3600) guardam o caminho novo.
- [x] **Passo 2: divisão do teto de eventos.** Com a linha fixa de tempos fixos do teste `UC-SIM-002: accepts a run whose events and moves reach exactly the limit` (`simulate-replication.spec.ts`), cujas replicações têm todas os mesmos S passos, e 5 replicações: teto 5S passa; 5S − 1 lança com `replication: 0`. Teto 4 com 5 replicações para a replicação 0 no primeiro evento.
- [x] **Passo 3: teto de fatias.** 5 replicações de 60 min = 300 fatias: teto 299 lança `{ limit: 'sliceCount', replication: null }`; 300 aceita. 61 s conta 2 fatias. Continuação de 60 min a partir de 3600 s conta 60. As pilotos: a tentativa estendida passa do teto e lança sem replicação; o teto de eventos de uma tentativa é dividido pelas 5. O passo a passo confere as fatias com o `replicationCount` do cenário e recebe o teto de eventos da replicação 0 do `run`. As tentativas do `suggestWarmup` dividem o teto da chamada: com um teto que a primeira tentativa gasta quase todo, a segunda para na primeira piloto com o número dela.
- [x] **Passo 4: rodar** `pnpm nx test sim-engine --coverage`, `pnpm nx test plant-schema --coverage`, lint e typecheck dos dois · Esperado: PASSA, resultado fixo da 0.4.0 sem entrada nova, cobertura acima de 90%.
- [x] **Passo 5: mutação** de `run-options.ts`, `simulate-replications.ts`, `check-slice-count.ts`, `run.ts`, `suggest-warmup.ts` e `step-run.ts`. Cada sobrevivente lido e registrado.

**Diferenças na execução (15/12/2026):**

- **Sem `resolveRunOptions`.** A função chegou a ser criada, mas o `suggestWarmup` e o passo a passo não recebem `recordLog`; cada ponto de entrada resolve o padrão com `options.limits ?? DEFAULT_SIMULATION_LIMITS`.
- **`CompletedReplication.stepCount`**, campo novo com o teste `UC-SIM-002: a completed replication counts its events and moves` (45 na planta A): as tentativas do `suggestWarmup` somam o que as pilotos gastaram para passar à seguinte o que sobrou do teto (`runAttempt(attemptCount, earlierStepCount)`). O `pilotSeriesOf` virou `runPilots` e devolve as replicações.
- **A parte de cada replicação** é `eventShareOf(limits, replicationCount)`, em `run-options.ts`, fora do `index.ts`, usada pelo `simulateReplications` e pelo passo a passo (achado da revisão de código), para que as duas contas não divirjam.
- **Tetos com folga nos testes do `suggestWarmup` e do passo a passo** (1.000, 5.500 e 600), escolhidos para que a replicação esperada não dependa dos passos de cada piloto contados à mão.
- **Nomes:** o teste de fatias do passo a passo virou `a step run counts the slices of every replication of its scenario` (o plano dizia "of its one replication"); a continuação usa o cenário `short`, de 360 s com 5 replicações e teto 30, em vez de 60 min a partir de 3600 s: a mesma conta, numa planta que o spec já tinha.
- **Testes a mais:** "sem tetos usa o padrão" também no `suggestWarmup` (balancedLine, 5 min numa tentativa) e no passo a passo, além do `run`.
- **Testes que passaram antes do código**, registrados como guardas: o lint `accepts a type import in` `apply-scenario.ts`/`limits.ts` do esquema; o `PLANT_LIMITS` de `@takt/plant-schema` (raiz) no motor; a continuação que conta só as próprias fatias; "the pilots share the event limit of an attempt" (a divisão já existia no `simulateReplications`); a tentativa estendida que passa do teto de fatias.
- **`measure-limits.ts`** também tira o teto de `sliceCount` (`Number.MAX_SAFE_INTEGER`), além do de eventos, para que a medição não pare em nenhum teto; o plano só previa o de eventos.
- **Lint do esquema:** o padrão dos auxiliares de teste virou `testHelperPattern`, usado pelo bloco geral e pelo bloco novo dos arquivos de subcaminho.
- **JSDoc** de `run`, `simulateReplications`, `suggestWarmup`, `startStepRun`, `simulateReplication`, `startReplication` e dos detalhes de `SimulationError` descreve o teto por chamada e as fatias antes de qualquer replicação.
- **Verificação:** motor com 79 arquivos de teste, 99,76% das linhas e 99,3% dos ramos; esquema com 264 testes, 99,1% e 97,6%; lint e typecheck dos dois passam; o resultado fixo da 0.4.0 não mudou.
- **Mutação dos seis arquivos: 92,04%** (102 mortos, 2 por tempo, 9 sobreviventes, 3 min 10 s): `run.ts` e `run-options.ts` 100%, `step-run.ts` 92,7%, `simulate-replications.ts` 92,3%, `suggest-warmup.ts` 90,0%, `check-slice-count.ts` 88,9%. Sobreviventes: 5 só mudam mensagens de erro (os testes não as conferem, por regra); `scenario.id === scenarioId` → `true` e `recordLog: false` → `true` nas pilotos são anteriores e equivalentes (a planta piloto só compila o cenário pedido; o log das pilotos só custa tempo); o `recordLog: true` passado ao `compilePlant` no passo a passo, que ele não lê, saiu na revisão: o passo a passo voltou a montar um `logged` só, usado nas duas chamadas. A mutação não foi rodada de novo depois da revisão.
- **Revisão de código (15/12/2026), 3 ajustes aplicados:** o `logged` único no passo a passo; o `eventShareOf`; o `@throws` do `run` cita as fatias antes de qualquer replicação.

**Commit sugerido:** `feat(sim-engine): default the safety limits, share the event limit and cap the slices` · arquivos: os listados.

---

## Tarefa 3: teste de desempenho

**Arquivos:**
- Criar: `libs/sim-engine/src/modes/limits.long.spec.ts`; `libs/sim-engine/src/tests/helpers/hold-plant.ts` e `hold-plant.spec.ts` (ver as diferenças).

- [x] **Passo 1:** `UC-SIM-002: a run of the wide plant that spends the default event limit finishes within the Node budget`. A `makeWidePlant(50)` (a planta mais cara por passo, medida na tarefa 1) com 5 replicações e a duração em minutos inteiros em que a replicação de mais passos fica entre 90% e 100% do teto dela (`eventCount` / 5), achada rodando as 5 e escrita como literal no teste. O orçamento do Node é 30 s × (taxa do navegador mais lento ÷ taxa do Node), a razão medida na tarefa 1, com folga de 50% (palpite) para a diferença entre o executor do CI e a máquina medida: 30 s × 1,244 × 1,5 = 56 s. É uma guarda contra o motor ficar mais lento sem os tetos baixarem.
- [x] **Passo 1a:** `UC-SIM-002: a run that holds a part per arrival up to the default event limit returns a result within the memory budget`. A `makeChainPlant(249)` com 5 replicações e a duração achada do mesmo jeito: o JSON do resultado fica abaixo de 300 MB (séries, log e peças guardadas, 100 MB cada).
- [x] **Passo 2: rodar** `pnpm nx run sim-engine:test-long` · Esperado: PASSA, com o tempo anotado.

**Diferenças na execução (16/12/2026):**

- **O teste de memória usa uma planta nova, `makeHoldPlant(50)`, e não a `makeChainPlant(249)`**, por decisão do usuário (16/12/2026). Uma sonda temporária (apagada) mostrou que a `chain` gasta cerca de 187 mil passos nos primeiros 10 min, só para se encher: com 5 replicações, cada uma com 84 mil, nenhuma terminaria, e a execução lançaria `SIMULATION_LIMIT_EXCEEDED`. Além disso, a fila da fonte, de 10.000, limita a `chain` a cerca de 10.500 peças, longe das 420 mil que fixaram o teto. A `makeHoldPlant(lineCount)`, em `tests/helpers/hold-plant.ts` com o spec ao lado, tem `lineCount` linhas de uma fonte de chegadas fixas a cada 1 s com fila de 10.000, uma estação de ciclo fixo de um ano (`PLANT_LIMITS.timeSec`) e um sumidouro: cada chegada é um passo e uma peça guardada.
- **Durações**, achadas com sondas temporárias (apagadas): a `wide` em 130 min (7.800 s), com a replicação mais cara em 81.644 passos, 97,2% dos 84.000; a `makeHoldPlant(50)` em 28 min (1.680 s), com exatamente 84.000 passos em cada replicação, 100%.
- **Log:** o teste de tempo roda sem log, porque as taxas da tarefa 1, de onde vem o orçamento, foram medidas sem ele; o de memória roda com log, porque o orçamento de 300 MB conta séries, log e peças. Decisão do usuário (16/12/2026); o plano não dizia.
- **Bytes** contados como na medição: o JSON do resultado inteiro em UTF-8 (`TextEncoder`).
- **Os dois testes passaram de primeira**, como esperado de guardas sobre um comportamento que já existe. Eles falham se o motor ficar mais lento (a `wide` passar de 56 s) ou se o resultado crescer (passar de 300 MB).
- **Resultado** (Node, máquina da tarefa 1, 16/12/2026): a `wide` levou 20,9 s, contra o orçamento de 56 s; a `makeHoldPlant(50)` levou 1,9 s e devolveu 80,6 MB, com 419.750 peças guardadas na chamada e 84.050 eventos no log, contra 300 MB. O `test-long` inteiro levou 5 min 25 s, quase todo no teste da disponibilidade (314 s).
- **Verificação:** os 80 arquivos de teste do motor passam, com cobertura inalterada (99,76% das linhas e 99,3% dos ramos); lint, typecheck e Prettier passam.
- **Revisão de código (16/12/2026), 1 ajuste aplicado:** as durações e os orçamentos do spec viraram constantes com nome (`WIDE_DURATION_AT_LIMIT_SEC`, `HOLD_DURATION_AT_LIMIT_SEC`, `NODE_BUDGET_MS`, `RESULT_BUDGET_BYTES`). Na rodada depois do ajuste, a `wide` levou 34,3 s, contra 20,9 s na primeira, ainda abaixo dos 56 s: a mesma variação entre rodadas que a tarefa 1 registrou nesta máquina (estimativa: até cerca de 60%).
- **Para a tarefa 5:** o `sim-engine.md` ainda diz que a `chain` é a pior planta para a memória e que a tarefa 3 a usa; o texto deve passar a citar a `makeHoldPlant` e os números acima.

**Commit sugerido:** `test(sim-engine): check that a run at the default event limit stays within 30 s` · arquivos: o listado.

---

## Tarefa 4: o caso M/M/1/K

**Arquivos:**
- Modificar: `libs/sim-engine/src/tests/helpers/mm1-plant.ts` (`makeMm1Plant(changes: Partial<Scenario> & { readonly durationSec?: number } = {}, queueCapacity = 10_000): Plant`) e o spec dele (`makeMm1Plant: sets the source queue capacity`); `libs/sim-engine/src/modes/literature-steady-state.spec.ts`.
- Criar: `libs/sim-engine/measurements/literature/mm1k_variance.py`, o cálculo da variância teórica, com o modo de rodar no `sim-engine.md` (também modificado).

- [x] **Passo 1:** `UC-SIM-002: M/M/1/K with ρ = 0.8 and K = 5 loses 1024/11529 of the arrivals`. Fila da fonte K − 1 = 4; p_K = ρ^K(1 − ρ)/(1 − ρ^(K+1)) = 1024/11529 ≈ 0,088819 ([simulation.md](../product/simulation.md), "Validação contra a literatura"). Estimador: perdidas ÷ chegadas na janela, média entre as replicações, no regime estável com o aquecimento do `makeMm1Plant`. **Tolerância:** 4 erros-padrão pela variância teórica, como manda o critério de `simulation.md`: a variância assintótica das perdas vem da cadeia de nascimento e morte de 6 estados (K = 5), pela matriz fundamental, e a da razão perdidas ÷ chegadas pelo método delta; o script em Python a calcula com `fractions`. Uma conferência com 200 replicações, só na tarefa, confere a ordem de grandeza. Se a conta não fechar, parar e levar ao usuário a troca de critério. O comportamento já existe; o teste deve passar de primeira, e isso fica registrado.
- [x] **Passo 2: rodar** `pnpm nx test sim-engine` · Esperado: PASSA.

**Diferenças na execução (16/12/2026):**

- **A conta fechou.** O script dá p_K = 1024/11529 ≈ 0,088819, variância assintótica de Y(T)/T de 3,782×10⁻³ por segundo (Y soma 1 − p_K por chegada perdida e −p_K por aceita), erro-padrão de 0,006658 numa replicação de 480.000 s e de 0,002105 na média de 10. A faixa do teste, de 4 erros-padrão arredondados para dentro na quarta casa, é [0,0804; 0,0972]. A variância sai da equação de Poisson com a matriz de desvio D = (Π − Q)⁻¹ − Π (a matriz fundamental do plano menos Π), sem fonte publicada para este estimador: fica como estimativa, cálculo próprio, no `sim-engine.md`.
- **Conferência com 200 replicações** do motor, numa sonda temporária (apagada): média de 0,088667 e desvio-padrão de 0,006278 por replicação, a 6% do teórico; as 10 do teste dão 0,087906.
- **O teste passou de primeira**, como o plano previa. Ele usa o `meanOverReplications` sobre o plano compilado, no molde do `literature-shift.spec.ts`; com isso, o `options` do spec passou a ser `ResolvedRunOptions`.
- **`makeMm1Plant`:** o JSDoc diz que a fila de 10.000 do padrão na prática nunca enche com ρ = 0,8, e que a fila K − 1 faz do M/M/1 o M/M/1/K.
- **`sim-engine.md`:** seção nova "M/M/1/K (sub-plano 9)", com a faixa, a variância, a conferência e o comando do script. A linha de data do topo fica para a tarefa 5.
- **Verificação:** os 80 arquivos de teste do motor passam, com cobertura inalterada (99,76% das linhas e 99,3% dos ramos); lint, typecheck e Prettier passam.
- **Revisão de código (16/12/2026), 2 ajustes aplicados:** no script, `fundamental` virou `pi_minus_generator` e `h_plus_mean` virou `fundamental_times_g`, e a linha da média de Y diz que deve dar 0; o docstring diz que as taxas, a janela e as replicações acompanham o `makeMm1Plant` e o teste. A saída do script não mudou.

**Commit sugerido:** `test(sim-engine): check the lost arrivals of M/M/1/K` · arquivos: os listados.

---

## Tarefa 5: relatório da literatura e fechamento

**Arquivos:**
- Criar: `docs/product/validacao-do-motor.md`.
- Modificar: `docs/product/simulation.md` (link para o relatório; o critério do M/M/1/K), `docs/PRODUCT.md` (mapa), `docs/architecture/sim-engine.md`, `docs/product/use-cases/uc-sim-002-executar-simulacao.md` (2a com o teto de fatias; 4a com o teto dividido; tira "Pendentes nesses docs: valores dos tetos (ADR-0011)" de "Regras e decisões"), `docs/product/references.md` (a linha de Kleinrock passa a embasar também o M/M/1/K), `docs/adr/README.md` (o ADR-0016), `uc-sim-003-sugerir-aquecimento.md` (2a), `uc-sim-004-avancar-ate-instante.md` (3a: o passo a passo recebe o teto inteiro), `docs/product/rules/README.md` (`SIMULATION_LIMIT_EXCEEDED` com `sliceCount`), `docs/product/glossary.md` (teto de fatias), `docs/product/milestones.md`, `docs/plans/2026-11-04-roteiro-motor.md`, `docs/plans/README.md`, este plano.

- [x] **Passo 1: relatório.** Para cada caso da tabela de validação: fonte, condição do modelo, valor esperado, tolerância e se ela é teórica ou medida, semente, replicações e duração, valor medido no motor 0.4.0, nome do teste e onde roda (PR ou noturno). O valor medido sai de uma sonda temporária, apagada depois; com a mesma semente, o teste dá o mesmo valor (RN-SIM-001). Um caso sem teste aparece como tal.
- [x] **Passo 2: rascunho do post** na conversa, a partir do relatório, para o usuário revisar; não entra no repositório.
- [x] **Passo 3: documentos vivos** listados em "Arquivos".
- [x] **Passo 4: fechar o roteiro.** Linha 9 "Concluído (data)"; status do roteiro "Concluído"; cada pendência sem dono ganha destino (o esquema Zod do `SavedState` vai para o marco 3, com a importação; os Workers em paralelo e o acúmulo de eventos do passo a passo na cena, para o marco 2; a razão agregada ΣA/ΣB fica como refinamento futuro); o roteiro e o `sim-engine.md` dizem onde cada item do "Em aberto" do ADR-0011 foi resolvido; o ADR-0011, aceito, não muda.
- [x] **Passo 5: revisão do marco 1** em `milestones.md`: o que saiu, o que mudou e o tempo-alvo do marco 2, com as respostas do usuário (perguntas na hora, no máximo 3).
- [x] **Passo 6: verificação final.** `pnpm nx run-many -t lint typecheck test` e `pnpm exec prettier --check .` · Esperado: PASSA, sem avisos. Ler a saída inteira do lint.
- [x] **Passo 7:** status "Concluído (data)" neste plano e no índice.

**Diferenças na execução (16/12/2026):**

- **Relatório:** os 12 casos da tabela de validação têm teste, e todos passam no motor 0.4.0. Os valores medidos saíram de uma sonda temporária de 16/12/2026, apagada depois, com as plantas, as sementes e as replicações dos testes; a cobertura do IC da disponibilidade em 200 sementes deu 193, como no 6b. Achado: os testes da disponibilidade no turno e do retrabalho, do sub-plano 5, ainda usam faixas de 95% (1,96 σ), abaixo do critério de cerca de 4 erros-padrão do `simulation.md`; o usuário decidiu alargá-los agora ("alarga agora", 16/12/2026). As faixas passaram a z = 4 com os mesmos desvios do plano do sub-plano 5, arredondadas para dentro: passagens em [1,7167; 1,7833] (σ = 0,829, mais 0,0003 de censura), refugo em [0,1119; 0,1381] e disponibilidade no turno em [0,93545; 0,95037] (σ ≈ 0,059 por turno, sobre 1.000 turnos). Os valores medidos não mudam, porque a semente e a planta são as mesmas, e os testes passam antes e depois: alargar uma faixa não tem fase vermelha. O relatório deixou de marcá-los.
- **UC-SIM-004, 3a:** o plano dizia "o passo a passo recebe o teto inteiro", mas a tarefa 2 deu a ele a parte da replicação 0 do `run` (teste `a step run gets the event limit of replication 0 of the run`); o caso de uso descreve o que o código faz.
- **Documentos a mais:** o `workspace.md` (o spec longo novo dos tetos) e o `PRODUCT.md` (o relatório no mapa). O `sim-engine.md` ganhou as seções "Testes do sub-plano 9", "Mutação (sub-plano 9)" e "\"Em aberto\" do ADR-0011", e a "Tetos medidos" ganhou "Como os tetos se aplicam" e os testes longos.
- **Roteiro:** além das pendências listadas no passo 4, fecharam a do teto de elementos num só lugar (ADR-0016), a do evento no instante t (sub-plano 8), a dos valores dos tetos e a da memória do resultado (teto de fatias); a do acúmulo dos trechos do passo a passo na cena entrou como linha nova, com dono no marco 2.

- **Código fora dos arquivos:** `libs/sim-engine/src/replication/simulate-replication.spec.ts`, pelas faixas acima. O `docs/adr/README.md` já trazia o ADR-0016 desde a aceitação e não mudou.
- **Marco 1:** a revisão está em `milestones.md`. O marco levou cerca de 6 semanas (de 03/11 a 16/12/2026) contra 2 a 3 estimadas; o tempo-alvo do marco 2 é de 4 a 5 semanas, e o usuário não acrescentou nada a "o que mudou".
- **Verificação:** `pnpm nx run-many -t lint typecheck test --skip-nx-cache` passou: 769 testes no motor, 264 no esquema, lint sem avisos. `pnpm exec prettier --check .` passou.

**Commit sugerido:** `docs: close the engine roadmap and milestone 1` · arquivos: os listados e o spec acima.

---

## Revisão

| # | Achado | Fonte | Aceito? | Motivo |
| --- | --- | --- | --- | --- |
| 1 | O plano citava o UC-SIM-003 dizendo "cada tentativa respeita os tetos", frase que não está nele | autorrevisão | Sim | Conferido no UC-SIM-003 (só a 2a); a fonte certa é o `sim-engine.md` |
| 2 | Faltavam duas ameaças do ADR-0011: log muito grande e acesso ao DOM | autorrevisão | Sim | Conferido na tabela de riscos do ADR-0011 |
| 3 | A linha fixa de S passos não dizia de onde vem | autorrevisão | Sim | Aponta o teste existente |
| 4 | O spec das pilotos com teto de eventos próprio também muda com a divisão | autorrevisão | Sim | Conferido em `suggest-warmup.spec.ts` |
| 5 | O `suggestWarmup` sem tetos ainda exigiria um objeto de opções | autorrevisão | Sim | Opções com padrão `{}` |
| 6 | `performance.now` é proibido também em specs e em `measurements/`: o primeiro bloco do lint não tem `files` | plan-reviewer | Sim | Conferido em `eslint.config.mjs`; liberação só em `measurements/**` e `**/*.long.spec.ts`, com casos de conformidade |
| 7 | A divisão do teto quebra specs não listados, entre eles o da extensão 4a | plan-reviewer | Sim | Conferido em `continue.spec.ts` e `run.spec.ts`; todos os specs com teto próprio listados |
| 8 | Com `limits` opcional, os specs e o auxiliar que passam `RunOptions` a funções internas não compilam | plan-reviewer | Sim | Conferido: 19 arquivos usam `RunOptions`; listados na tarefa 2 |
| 9 | O tamanho do resultado ignora as peças guardadas no estado final e no estado salvo | plan-reviewer | Sim | Conferido em `saved-state.ts`; termo novo na fórmula do `eventCount` e teste longo |
| 10 | As plantas de referência não cobrem o pior custo por evento (a busca da trava numa linha em série travada) | plan-reviewer | Sim | Conferido em `deadlock.ts`; `makeChainPlant` entra na medição |
| 11 | O desvio do guia não cita critério da seção 3 | plan-reviewer | Sim | Conferido em `code-style.md`; troca pelo ADR-0016, escolhido pelo usuário |
| 12 | A guarda noturna no Node não pega uma lentidão que quebre o orçamento do navegador | plan-reviewer (sugestão) | Sim | Orçamento do Node pela razão medida |
| 13 | O passo a passo e as tentativas das pilotos escapam do orçamento por chamada | plan-reviewer (sugestão) | Sim | Passo a passo com o teto da replicação 0; tentativas dividem o teto da chamada, confirmado pelo usuário |
| 14 | A medição da normal truncada não fixava desvio, limites nem a razão | plan-reviewer (sugestão) | Sim | Fixados em "Decisões técnicas" |
| 15 | A assinatura nova do `makeMm1Plant` e o teste dele faltavam | plan-reviewer (sugestão) | Sim | Escritos na tarefa 4 |
| 16 | A tolerância do M/M/1/K fugia do critério da variância teórica de `simulation.md` | plan-reviewer (sugestão) | Sim | Variância teórica pela cadeia de nascimento e morte e método delta |
| 17 | A fonte do M/M/1/K falta em `references.md` | plan-reviewer (sugestão) | Sim | A linha de Kleinrock passa a cobri-lo |
| 18 | Resto de texto no UC-SIM-002 e frase ambígua sobre editar o ADR-0011 | plan-reviewer (sugestão) | Sim | Corrigidos na tarefa 5 |
| 19 | O foco 8 não tinha teste | plan-reviewer (sugestão) | Sim | É o teste da medição, que espera o `writeFile` |
