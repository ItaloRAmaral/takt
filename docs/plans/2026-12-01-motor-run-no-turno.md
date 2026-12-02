# Plano: `run` no modo turno (sub-plano 6a)

| Campo | Valor |
| --- | --- |
| Status | Concluído (01/12/2026) |
| Data | 01/12/2026 |
| Pedido | "PR mergeado, pode planejar o sub-plano 6" (30/11/2026), para a linha 6 do roteiro: "`run`: N replicações, média e IC de 95% pela t, log só da primeira, modos turno, continuar e regime estável, aviso do gargalo, versão, semente e modo no resultado (UC-SIM-002 completo)". O usuário dividiu o 6 em 6a (este plano, modo turno) e 6b (regime estável e continuar) e pediu que cada decisão fosse conferida na literatura |
| Contexto | [Roteiro](2026-11-04-roteiro-motor.md) (linha 6 e pendências do 6); [UC-SIM-002](../product/use-cases/uc-sim-002-executar-simulacao.md) passos 6 a 8 e extensões 2a, 4a, 4b e 7a; [RN-SIM-001, 003, 011, 012, 017 e 020](../product/rules/simulation.md); [códigos](../product/rules/README.md); [PDR-0008](../pdr/0008-simulacao-com-reproducao.md); [PDR-0020](../pdr/0020-modos-de-simulacao-e-aquecimento.md); [ADR-0011](../adr/0011-motor-de-simulacao-e-esquema.md) itens 8 a 10; [ADR-0013](../adr/0013-erros-esperados.md); [ADR-0009](../adr/0009-estrategia-de-testes.md); [ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md); [pesquisa da saída das replicações](../research/saida-das-replicacoes.md); [pesquisa da literatura do motor](../research/literatura-do-motor.md) (IC e alvos do turno); [`simulation.md`](../product/simulation.md); [`sim-engine.md`](../architecture/sim-engine.md); [`code-style.md`](../architecture/code-style.md) seções 3, 5, 7 e 10 |
| Roteiro | [Esquema da planta e motor (marco 1)](2026-11-04-roteiro-motor.md), sub-plano 6a |

**Objetivo:** a função pública `run` executa um cenário no modo turno com N replicações e devolve:
- a média e o IC de 95% de cada indicador, contando as replicações que têm valor;
- as séries médias por fatia;
- o gargalo com a sua incerteza e o aviso do turno;
- o log da primeira replicação e o estado final de cada uma;
- a versão do motor, o gerador, a semente e o modo.

Uma linha travada termina em `PLANT_DEADLOCK`, e um teto passado termina em `SIMULATION_LIMIT_EXCEEDED`.

**Arquitetura:** o código fica em `libs/sim-engine/src`, nas pastas por conceito:
- `stats/` ganha o quantil da t, a média com IC e o resumo do gargalo;
- uma pasta nova, `modes/`, que as regras do motor já preveem (`.claude/rules/engine.md`), tem o `run`, os tipos do resultado e o resumo das replicações;
- `errors/` ganha `PLANT_DEADLOCK`, a replicação no erro de teto e a união discriminada;
- `src/version.ts` guarda a versão do motor.

O `run` só orquestra `compilePlant` e `simulateReplication`, que já existem. Os modos regime estável e continuar continuam como defeito até o 6b.

**Regras e registros:** UC-SIM-002 (passos 6 a 8; extensões 2a, 4a, 4b e 7a); RN-SIM-001, 003, 011, 012, 017 e 020, com os ajustes da tarefa 1; PDR-0008; PDR-0020; ADR-0011, itens 8 a 10; ADR-0013; ADR-0009; ADR-0014; ADR-0015.

## Restrições globais

- **Só o modo turno.** `continue` e `steadyState` continuam como defeito na compilação até o 6b.
- **Entrada já validada** pelo `validatePlant` (ADR-0008). O motor confia no esquema para as replicações (de 5 a 100, `PLANT_LIMITS`) e a semente (0 a 2³² − 1).
- **Nada de `Math` aproximado** nem `**` (ADR-0014). O IC usa `Math.sqrt`, que é exato, e a tabela da t é constante, sem conta em tempo de execução.
- **Determinismo** (RN-SIM-001): o `run` itera as replicações de 0 a N − 1, em ordem, e toda agregação percorre vetores em ordem conhecida.
- **Erros** (ADR-0013):
  - `PLANT_DEADLOCK` e `SIMULATION_LIMIT_EXCEEDED` são `SimulationError` com `code` literal e `details` tipados;
  - um defeito é um `Error` sem `code`;
  - as mensagens levam só IDs e números (ADR-0007);
  - nenhum resultado parcial acompanha um erro (decisão com o usuário).
- **Avisos com código, nunca frases:** o resultado leva `warnings` com `code` e dados, e a interface escreve o texto (RN-SIM-012 e a regra "códigos, nunca frases" do `CLAUDE.md`).
- **Log** só da replicação 0, e só com `recordLog: true` (ADR-0011, item 8; "Riscos de segurança").
- **Nenhuma dependência nova.**

## Decisões tomadas com o usuário

Todas conferidas na [pesquisa da saída das replicações](../research/saida-das-replicacoes.md) (30/11/2026), feita a pedido do usuário. Onde ela refinou a escolha, a linha diz qual foi o refinamento.

| Pergunta | Resposta | Data |
| --- | --- | --- |
| Um plano para o sub-plano 6 inteiro? | Não. Fica dividido em 6a, o `run` no turno (este plano), e 6b, regime estável e continuar com os testes da literatura em regime. O 6b depende de decisões do PDR-0020 ainda abertas: quando um estado salvo é compatível, e se o gerador continua | 30/11/2026 |
| Indicador sem valor numa replicação: lead time sem saída, P sem tempo disponível, Q sem fim | Média e IC só sobre as replicações com valor, com a contagem (`count`, "k de N"). Com menos de 2, não há IC. A pesquisa confirmou a validade para o estimando condicional e sugeriu a razão agregada ΣA/ΣB para lead time, P e Q. O usuário manteve a média, que é o método das replicações de Law, e a razão agregada fica como refinamento futuro | 30/11/2026 e 01/12/2026 |
| OEE médio de uma estação | A média dos OEE de cada replicação, que nunca é vazio. Não é o produto das médias de D, P e Q, que são tiradas sobre conjuntos diferentes de replicações (pesquisa, seção 1) | 01/12/2026 |
| Aviso da RN-SIM-011 | 0,85 sobre a média da fração ativa (processando + em reparo) do gargalo, rotulado como estimativa. A escolha inicial era a fração processando. Trocou porque a carga efetiva com falhas é a fração ativa, o que é **palpite** da pesquisa (tempo efetivo de processo do *Factory Physics*, não conferido). Ela também mostrou que um limite fixo só vale para um ciclo e uma variabilidade (Whitt 1989). Por isso o sub-plano 7 troca o critério pelo corte do MSER-5 na série de WIP do turno | 30/11/2026 e 01/12/2026 |
| Versão do motor (RN-SIM-001; palpite do ADR-0015) | `ENGINE_VERSION`, igual ao `version` do `package.json` do motor, mais um teste de resultado fixo. Ele guarda a impressão digital do resultado de uma planta fixa por versão, então um resultado diferente sem subir a versão falha, venha a mudança do motor ou do `applyScenario`. O resultado registra também o gerador (`MRG32k3a`), como pede o STRESS-DES 5.2 | 30/11/2026 |
| Gargalo entre replicações (pendência da RN-SIM-020) | A estação de maior fração ativa média, com empate para a primeira, e a contagem de replicações em que cada estação foi o gargalo. Refinamento escolhido: o IC pareado da diferença de fração ativa entre as duas primeiras diz se o gargalo é distinguível (Law 2023, seção 6; Roser 2001). Ficou de fora o IC de Wilson na contagem | 30/11/2026 e 01/12/2026 |
| O que o `run` devolve ao passar de um teto | Só o erro, sem resultado parcial (pendência do ADR-0013 e do UC-SIM-002). O erro leva o índice da replicação, para reproduzi-la (pesquisa, seção 6) | 30/11/2026 |
| IC da diferença pareada entre cenários (pendência do sub-plano 3) | Sai do 6. Vai para o marco 6, que traz a comparação de cenários (`milestones.md`) | 30/11/2026 |

## Decisões técnicas deste plano

| Pendência ou lacuna | Decisão | Motivo |
| --- | --- | --- |
| Fonte do quantil da t (pendência do 6) | Tabela de 99 constantes t₀,₉₇₅,ν, com ν de 1 a 99. Ela é gerada pelas fórmulas exatas de Abramowitz e Stegun 26.7.3 e 26.7.4 (p. 948), por bissecção com o `decimal` do Python, e o script fica em `sim-engine.md`, como o da normal. A conferência é contra as formas fechadas de ν = 1 e 2 (Hill 1970) e contra a tabela do NIST. Um ν fora de 1 a 99 é defeito | Com "k de N", o ν vai de 1 a 99. A tabela não chama `Math`, então é idêntica em todo motor JavaScript (ADR-0014) |
| IC | Law: X̄ ± t₀,₉₇₅,ₖ₋₁ · S/√k, com S² sobre k − 1, na ordem `t * (S / Math.sqrt(k))` e com `S = Math.sqrt(Σd² / (k − 1))`. A ordem fixa o último bit, e os literais dos testes saíram dela, conferidos no Node. A variância é calculada em duas passadas: primeiro a média, depois a soma dos quadrados dos desvios. **Valores todos iguais:** quando todo valor é igual ao primeiro, a média é esse valor e a meia-largura é 0, sem conta. A média Σx/k de cópias iguais nem sempre volta ao valor: (0,1 + 0,1 + 0,1)/3 dá 0,10000000000000002 (conferido no Node). Sem isso, S sairia minúsculo e positivo, e o rótulo "sem variação observada" da interface não teria um 0 exato | Fórmula de Law (WSC 2004 e 2023). Duas passadas evitam o cancelamento de Σx² − n·x̄² com valores grandes. O caso dos iguais é achado do revisor |
| Forma de um indicador agregado | `Estimate { mean: number \| null; halfWidth: number \| null; count: number }`. Com `count` 0, `mean` é `null`; com `count` menor que 2, `halfWidth` é `null` | Um tipo só para todo indicador e para as fatias das séries |
| Fração ativa por replicação | `StationIndicators` ganha `activeRatio` = (área processando + área em reparo) / T, uma única divisão. O gargalo do resumo compara as médias de `activeRatio` | Somar `busyRatio + downRatio` arredonda duas vezes e desfaz empates, como na revisão da tarefa 9 do sub-plano 5 |
| Diferença do gargalo | Com o líder (maior média) e o segundo (a segunda maior média), dⱼ = activeRatio(líder)ⱼ − activeRatio(segundo)ⱼ. Os dois empates vão para a primeira estação na planta. `distinguishable` vale `mean − halfWidth > 0`. Com uma só estação, o segundo é `null` e `distinguishable` é `true`. Sem estação, `elementId` e `runnerUpId` são `null` e `distinguishable` é `false` | Law (2023), seção 6. A meia-largura nunca é `null` aqui, porque N ≥ 5 pelo esquema |
| Aviso | `{ code: 'HIGH_BOTTLENECK_LOAD', elementId, activeRatio }` quando há gargalo e a média de `activeRatio` do gargalo passa de 0,85 (estritamente). O `run` não confere o modo no 6a: a compilação só deixa passar o turno, e uma condição de modo seria um ramo inalcançável com um mutante sobrevivente. O 6b, que traz os outros modos, acrescenta a condição. A constante é `SHIFT_LOAD_WARNING_RATIO = 0.85`, com JSDoc que a rotula como estimativa | RN-SIM-011 ajustada; valor do PDR-0020 |
| Linha travada no `run` | O `run` roda todas as replicações. Se alguma travou, lança uma vez `PLANT_DEADLOCK` com `{ deadlockedCount, replicationCount, first: { replication, tSec, elementIds } }`, em que `first` é a de menor número. O erro não leva indicadores nem log | RN-SIM-017 ("quantas travaram"; o exemplo mostra o primeiro ciclo); ADR-0013 (lançado uma vez) |
| Teto dentro de uma replicação | `SIMULATION_LIMIT_EXCEEDED` passa a ter `{ limit, replication: number \| null }`. É `null` para os tetos da compilação (elementos, duração), e o número para o de eventos. O teto vence a linha travada: ele para o `run` na hora, então uma trava numa replicação anterior não aparece no erro. Rodar o resto depois de um teto seria trabalho que pode passar do teto de novo | O aluno reproduz a replicação pelo número (pesquisa, seção 6) |
| União discriminada (pendência do 4) | Tipo `AnySimulationError` = união de `SimulationError<C>` para cada código, e a guarda `isSimulationError(error: unknown): error is AnySimulationError`. Com ela, `error.code === 'PLANT_DEADLOCK'` estreita `details` | A casca do Worker posta `{ code, details }` sem *cast* |
| Séries no resultado | Cada replicação mantém a série dela. O resumo traz a série média, um `Estimate` por campo e por fatia: saídas, WIP e lead time com "k de N" | ADR-0011, item 8; o MSER-5 do sub-plano 7 usa a média entre replicações; a pendência "fatias com lead time `null` nas médias" fica resolvida pelo `count` |
| Forma do resultado | `RunResult` traz `engineVersion`, `rng: 'MRG32k3a'`, `scenarioId`, `mode`, `seed`, `replicationCount`, `durationSec`, `indicators` (o resumo), `series`, `replications`, `log` e `warnings`. Cada item de `replications` tem `replication`, `indicators`, `series` e `finalState` | UC-SIM-002, garantia de sucesso e passo 8; RN-SIM-001; STRESS-DES 5.1 e 5.2 |
| Valor de `ENGINE_VERSION` | `'0.1.0'`, e o `package.json` do motor passa de `0.0.1` para `0.1.0`, porque a API pública ganha o `run`. A regra "resultado diferente para a mesma entrada exige subir a versão" fica no JSDoc de `ENGINE_VERSION` e na RN-SIM-001 | SemVer 2.0.0 pede uma API pública declarada |
| Teste de resultado fixo | `src/tests/fixtures/golden-runs.ts` guarda um mapa `versão → impressão digital`, em que só se acrescentam entradas. O teste confere `GOLDEN_RUNS[ENGINE_VERSION] === fingerprintRun(run(plantaFixa))`. A impressão digital é o FNV-1a de 64 bits (`fnv1a64`, já no motor) do JSON canônico, com as chaves ordenadas em todo nível. A planta fixa é a "planta com tudo" das propriedades do sub-plano 5, com 5 replicações de 1 h, para custar pouco na mutação | Determinismo exato em todo motor (ADR-0011 e ADR-0014). Editar uma entrada existente fica visível na revisão |
| Testes fora da mutação | O `vitest.mutation.config.mts` passa a excluir uma lista de specs, cada um com a guarda de existência. Entram `modes/literature-shift.spec.ts`, que roda milhares de replicações sobre código que os testes unitários já cobrem, e `modes/golden-run.spec.ts`. O teste de resultado fixo mataria quase todo mutante do motor e esconderia testes fracos, e a mutação existe para provar que os testes com o nome da regra verificam algo (ADR-0009). O teste da versão igual ao `package.json` fica no `version.spec.ts`, dentro da mutação | Risco "mutação lenta" do roteiro, que já prevê os testes da literatura fora da mutação com justificativa |
| Alvos do M/M/1 no turno (pesquisa da literatura do motor) | Chegadas exponenciais de média 75 s, serviço exponencial de média 60 s (ρ = 0,8; unidade de tempo = 60 s) e fila da fonte de 10.000 (a fonte nunca bloqueia). Há dois testes: o WIP médio de 1.000 replicações de 480 unidades (28.800 s) fica a menos de 0,1023 de 3,7918, e o 4 fica fora; o número médio de peças no instante de 10 unidades (600 s), sobre 10.000 replicações, fica perto de 2,030. A tolerância do segundo vem do desvio-padrão medido no passo 1 da tarefa 8, porque a pesquisa não calculou essa variância | A pesquisa (seção do 3,79) dá 3,7918 com desvio por replicação de 1,65: 1,96 × 1,65/√1000 = 0,1023. O E[L(10)] = 2,030 vem da integração de Kolmogorov |

## Foco de revisão

1. Nenhuma replicação com saída: o lead time do resumo tem `mean` e `halfWidth` `null` e `count` 0.
2. Só uma replicação com saída: `count` 1, com média e sem IC.
3. Replicações determinísticas: média igual ao valor da replicação e meia-largura 0 em todo indicador, mesmo quando Σx/k não volta exatamente ao valor.
4. Uma replicação trava e as outras não: `PLANT_DEADLOCK` depois de rodar todas, com `deadlockedCount`, `replicationCount` e a primeira trava. Nenhum resultado parcial.
5. A replicação 3 passa do teto de eventos: `SIMULATION_LIMIT_EXCEEDED` com `{ limit: 'eventCount', replication: 3 }`.
5a. A replicação 1 trava e a 3 passa do teto: o erro é o do teto, com `replication: 3`.
6. Teto da compilação: `replication: null`.
7. Planta sem estação: gargalo `null`, sem aviso, OEE da linha `null`.
8. Uma só estação: segundo `null` e `distinguishable` verdadeiro.
9. Duas estações idênticas e determinísticas: diferenças todas 0, gargalo na primeira e `distinguishable` falso.
10. Fração ativa média do gargalo exatamente em 0,85: sem aviso (o critério é estrito).
11. `recordLog: false`: `log` é `null`. Com `true`, só a replicação 0 grava o log; as outras não alocam log.
12. Uma replicação rodada sozinha dá o mesmo que a mesma replicação dentro do `run` (ADR-0011, item 10).
13. A média de valores grandes não perde precisão (variância em duas passadas).
14. ν fora de 1 a 99, ou não inteiro, na tabela da t: defeito.
15. `ENGINE_VERSION` diferente do `version` do `package.json`: o teste falha.
16. Resultado diferente sem nova entrada no mapa de resultados fixos: o teste falha. A impressão digital não depende da ordem das chaves.
17. A guarda `isSimulationError` aceita os três códigos e recusa um `Error` comum, um objeto com `code` e um valor que não é objeto.

## Segurança

| Ameaça (ADR de origem) | Como este plano trata | Tarefa e teste |
| --- | --- | --- |
| Planta desenhada para travar o motor (ADR-0011) | Cada replicação respeita o teto de eventos, e o esquema limita N a 100, então o trabalho total fica em até 100 vezes o teto. A linha travada vira `PLANT_DEADLOCK` | 6: `UC-SIM-002: a run whose replication 3 passes the event limit throws SIMULATION_LIMIT_EXCEEDED for replication 3`; `RN-SIM-017: a run where some replications deadlock throws PLANT_DEADLOCK with the count and the first deadlock` |
| Log de eventos muito grande (ADR-0011) | Log só da replicação 0 | 6: `UC-SIM-002: the log of a run is the log of replication 0` |
| Dado do usuário em erro, log ou aviso (ADR-0007) | Os erros e avisos levam só IDs, que o esquema restringe a ASCII, e números | Revisão de código |
| Erro esperado que perde o `code` no `postMessage` (ADR-0013) | `details` são dados simples e serializáveis; a guarda estreita por código | 4: testes da guarda |
| Poluição de protótipo (ADR-0008) | Sem mudança: o `run` usa o `compilePlant`, que aplica o cenário campo a campo | Teste existente do 4 |
| Código do motor acessando o DOM ou a rede (ADR-0011) | Sem mudança: `tsc` sem `DOM` e lint, com conformidade. O teste de resultado fixo e o de versão leem arquivos só nos specs | — |

## Plano de testes

| Requisito, regra ou linha do foco de revisão | Nível | Teste | Tarefa |
| --- | --- | --- | --- |
| Quantil da t (foco 14) | unitário | `the 0.975 quantile of t with 1 and 2 degrees of freedom matches the closed forms`; tabela `matches the NIST table at ν = $degreesOfFreedom` (4, 9, 19, 29, 49, 99); tabela `rejects ν = $degreesOfFreedom` (0, 100 e 1.5) | 2 |
| IC (RN-SIM-003; focos 1 a 3, 13) | unitário | tabela `RN-SIM-003: estimates $values` com 5 casos (média, IC, contagem); `RN-SIM-003: keeps precision for large values` | 3 |
| Gargalo (RN-SIM-020; focos 7 a 9) | unitário | `RN-SIM-020: the bottleneck is the highest mean active fraction, with the count per station`; `RN-SIM-020: the bottleneck is not distinguishable when the paired interval contains 0`; `RN-SIM-020: a single station is distinguishable and has no runner-up`; `RN-SIM-020: no station, no bottleneck` | 3 |
| `activeRatio` por replicação | unitário | `RN-SIM-020: a station's active ratio is its busy and down time over the shift` (planta das falhas: 290/400) | 3 |
| Erros (focos 5, 6 e 17) | unitário | `UC-SIM-002: a compile limit has no replication`; `UC-SIM-002: the event limit names its replication`; tabela da guarda; teste de tipo do estreitamento (`expectTypeOf`) | 4 |
| Resumo das replicações (RN-SIM-003 e 020) | unitário | `RN-SIM-003: a run of deterministic replications has half-widths of 0`; `RN-SIM-003: lead time counts only the replications with exits`; `RN-SIM-020: the station OEE is the mean of the replication OEEs`; `RN-SIM-003: the mean series has one estimate per slice` | 5 |
| `run` (UC-SIM-002; focos 4, 5, 5a, 7, 10 a 12) | unitário | `UC-SIM-002: a run returns the version, generator, seed and mode`; `UC-SIM-002: a limit after a deadlock throws the limit error`; `RN-SIM-020: a run of a plant without stations has no bottleneck, no line OEE and no warning`; `UC-SIM-002: the log of a run is the log of replication 0`; `UC-SIM-002: a replication alone equals the same replication in the run`; `RN-SIM-017: a run where some replications deadlock throws PLANT_DEADLOCK with the count and the first deadlock`; `UC-SIM-002: a run whose replication 3 passes the event limit throws SIMULATION_LIMIT_EXCEEDED for replication 3`; tabela `RN-SIM-011: warns above an active fraction of 0.85: $activeSec s` (casos acima e exatamente em 0,85) | 6 |
| Versão (RN-SIM-001; focos 15 e 16) | unitário | `RN-SIM-001: the engine version equals the package version`; `RN-SIM-001: a run gives the fingerprint recorded for this engine version`; tabela `hashes the JSON with sorted keys with 64-bit FNV-1a: $label` | 7 |
| Determinismo do `run` (RN-SIM-001) | propriedade | `RN-SIM-001: two runs of the same plant give identical results` (`arbitraryPlant`, 5 replicações, `numRuns` 20) | 8 |
| Literatura no turno (UC-SIM-002; roteiro) | estatístico | `UC-SIM-002: M/M/1 with ρ = 0.8 over 480 time units from empty averages 3.7918, not 4`; `UC-SIM-002: M/M/1 with ρ = 0.8 holds 2.030 parts at 10 time units from empty` | 8 |
| Planta de exemplo (pendência do sub-plano 3: aviso e história do demo) | unitário | `UC-SIM-002: the demo base scenario warns that the shift mostly measures fill-up`; `RN-SIM-020: the demo bottleneck m3 is distinguishable in base` | 8 |

- **Níveis:** unitário (funções do motor e o `run`, planta a planta), propriedade (fast-check, como pede o ADR-0009) e estatístico com semente fixa e tolerância pelo IC (ADR-0009). Não há integração, API nem ponta a ponta: o motor não tem banco, rota nem interface.
- **Dados de teste:**
  - plantas dos construtores do motor, validadas por `requireValidPlant`;
  - tempos fixos nos casos calculados à mão;
  - semente 42;
  - os literais da t e das meias-larguras saem do script da tarefa 2, já rodado no planejamento: t₀,₉₇₅ = 12,706204736174705 (ν = 1), 4,302652729749464 (2), 2,7764451051977943 (4), 2,0452296421327043 (29), 1,9842169515864174 (99). Meias-larguras: [1, 2, 3, 4, 5] → 1,9632431614775576; [1, null, 3] → 12,706204736174705; [10⁹ + 1, 10⁹ + 2, 10⁹ + 3] → 2,484137711750331.
- **Casos de borda e de segurança:** cada linha do foco de revisão e da segurança tem teste na tabela.
- **Metas:** 90% de linhas e ramificações; mutação de pelo menos 80% no motor (ADR-0009). Exclusões novas da mutação: `literature-shift.spec.ts` e `golden-run.spec.ts`, com o motivo nas decisões técnicas.
- **Tempo dos testes:** cada teste roda em menos de 5 s (estimativa: o M/M/1 tem poucas peças por replicação). Se algum passar de 5 s, o passo para e o assunto vai ao usuário, junto com a pendência dos testes longos no CI noturno, que é do 6b.
- **Como rodar:**
  - `pnpm nx test sim-engine --coverage`;
  - `pnpm nx lint sim-engine` e `pnpm nx typecheck sim-engine`;
  - `pnpm nx run sim-engine:mutate`;
  - `pnpm exec prettier --check .`;
  - no fim, `pnpm nx run-many -t lint typecheck test`.

## Desvios do guia de estilo

Nenhum.

## Registros novos propostos

Nenhum. As decisões seguem registros aceitos (PDR-0008, PDR-0020, ADR-0011, ADR-0013) e vão para as regras na tarefa 1. Este plano fecha três "Em aberto" de registros aceitos, que não são editados (regra do `CLAUDE.md`). Pelos critérios da skill `writing-decision-records`, nenhum deles pede registro: os três são fáceis de reverter, seguem de regras aceitas e não têm troca real. O fechamento vai para os documentos vivos:
- **ADR-0013, resultados parciais ao passar de um teto:** não há; o erro leva a replicação. Vai para o UC-SIM-002 (4a) e a `sim-engine.md`.
- **ADR-0015, a versão do esquema na versão do motor:** o teste de resultado fixo cobra subir a `ENGINE_VERSION` quando o `applyScenario` muda o resultado. Vai para a RN-SIM-001 e a `sim-engine.md`.
- **ADR-0015, o `null` das fatias nas médias entre replicações:** "k de N" por fatia. Vai para a RN-SIM-003 e a `sim-engine.md`. O MSER-5 continua do sub-plano 7.

## Cerimônia observada

Nenhuma.

---

## Tarefa 1: regras, caso de uso, códigos e roteiro

**Arquivos:**
- Modificar: `docs/product/rules/simulation.md`, `docs/product/rules/README.md`, `docs/product/simulation.md`, `docs/product/use-cases/uc-sim-002-executar-simulacao.md`, `docs/plans/2026-11-04-roteiro-motor.md`, `docs/plans/README.md`

- [x] **Passo 1: regras.**
  - **RN-SIM-001:** o resultado registra a versão do motor e o gerador. Um resultado diferente para a mesma entrada exige subir a versão, e o teste de resultado fixo cobra isso.
  - **RN-SIM-003:**
    - média e IC pela t sobre as replicações em que o indicador tem valor, com o número delas ("k de N");
    - com menos de 2, não há IC;
    - o OEE médio é a média dos OEE de cada replicação.
  - **RN-SIM-011:** o limite é 0,85 sobre a média da fração ativa do gargalo. O 0,85 é rotulado como **estimativa** (calibrado para ciclo de cerca de 60 s, Whitt 1989), e a fração ativa como **palpite** (*Factory Physics*, não conferido), com a fonte da pesquisa. O "Em aberto" passa a dizer que o sub-plano 7 troca o critério pelo corte do MSER-5.
  - **RN-SIM-017:** o `PLANT_DEADLOCK` leva quantas replicações travaram e o primeiro ciclo.
  - **RN-SIM-020:**
    - gargalo entre replicações pela maior fração ativa média, com a contagem por estação;
    - "não distinguível" quando o IC pareado da diferença entre as duas primeiras contém 0;
    - o "Em aberto" é resolvido.
- [x] **Passo 2: códigos.** Em `rules/README.md`:
  - os `details` de `PLANT_DEADLOCK`;
  - a `replication` no `SIMULATION_LIMIT_EXCEEDED`;
  - o aviso `HIGH_BOTTLENECK_LOAD`, numa tabela de avisos nova, se não houver uma;
  - o índice, que ainda diz `RN-SIM-001` a `018`, passa a ir até `020`.
- [x] **Passo 2a: `simulation.md`.**
  - o aviso: fração ativa média do gargalo acima de 0,85;
  - o gargalo: "distinguível ou não", com a contagem por estação;
  - "Todos com média e intervalo de confiança de 95%" passa a dizer "k de N", sem IC abaixo de 2.
- [x] **Passo 3: UC-SIM-002.**
  - os passos 7 e 8 ganham o "k de N", o gargalo com a contagem e a versão com o gerador;
  - a extensão 4a ganha a replicação no erro;
  - a 4b, "m de N" e o primeiro ciclo;
  - a 7a, a fração ativa;
  - nas pendências do campo "Regras e decisões", saem o limite do aviso e os resultados parciais.
- [x] **Passo 4: roteiro.**
  - **Linha 6:** vira 6a (este plano, "Em andamento") e 6b ("Regime estável e continuar": tudo de regime e continuar da linha 6 atual, "A planejar", depende de 6a).
  - **Pendências decididas:** quantil da t, resultados parciais, limite do aviso, versão do motor, união do `SimulationError`, fatias `null` nas médias, a média de P e Q `null`, a incerteza do gargalo e o `PLANT_DEADLOCK` com a contagem.
  - **Pendências que mudam de dono:**
    - IC da diferença pareada entre cenários → marco 6;
    - 94,1%, testes longos no CI noturno e estado salvo → 6b;
    - razão agregada para lead time, P e Q → refinamento futuro, sem sub-plano;
    - nova pendência do 7: trocar o critério do aviso da RN-SIM-011 pelo corte do MSER-5 na série média de WIP do turno.
- [x] **Passo 5: README dos planos.** A linha deste plano, "Proposto" até a aprovação e "Aprovado" desde 01/12/2026.

**Diferenças na execução (01/12/2026):**
- **UC-SIM-002, 2a e 4a:** o teto de duração simulada passou da 4a para a 2a. O código já o verifica na compilação, antes de rodar (`compile-plant.ts`), então ele sai sem número de replicação; a 4a ficou só com o teto de eventos.
- **Roteiro:** os sub-planos 7 e 8 passaram a depender de "6a e 6b", no lugar de "6". As linhas de estratégia de testes, interfaces e segurança que citavam o 6 dizem agora qual das duas partes.

**Commit sugerido:** `docs: write the run rules for the shift mode of the engine` · arquivos: os listados.

---

## Tarefa 2: quantil da t

**Arquivos:**
- Criar: `libs/sim-engine/src/stats/t-quantile.ts`, `libs/sim-engine/src/stats/t-quantile.spec.ts`
- Modificar: `docs/architecture/sim-engine.md` (o script)

**Interfaces:**
- Produz: `tQuantile975(degreesOfFreedom: number): number`, o quantil 0,975 da t de Student com ν de 1 a 99. Um ν fora da faixa ou não inteiro lança defeito (`Error` sem `code`).

- [x] **Passo 1: testes que falham.**
  - ν = 1 e 2 contra as formas fechadas, com `toBe` exato: 12,706204736174705 e 4,302652729749464;
  - a tabela do NIST com três casas (`toBeCloseTo(x, 3)`): ν = 4 → 2,776; 9 → 2,262; 19 → 2,093; 29 → 2,045; 49 → 2,010; 99 → 1,984;
  - ν = 0, 100 e 1,5 → defeito, pelo `catchError`.
- [x] **Passo 2: rodar** `pnpm nx test sim-engine` · Esperado: FALHA ao carregar, porque o módulo não existe.
- [x] **Passo 3: implementar.**
  - **Script:** em `sim-engine.md`, seção nova "Script de referência da t", com o `decimal` de 60 algarismos, as fórmulas 26.7.3 e 26.7.4 com θ = arctan(t/√ν), cos²θ = ν/(ν + t²) e sin θ = t/√(ν + t²), `atan` por série com redução de argumento, e bissecção em [0, 100] com 220 passos. Ele imprime os 99 valores com `repr(float(...))`.
  - **Código:** a tabela vai para `t-quantile.ts` como `readonly number[]`, com um comentário de uma linha com a fonte (A&S 26.7.3/26.7.4, p. 948) e o nome da seção do script.
- [x] **Passo 4: rodar** · Esperado: PASSA.

**Diferenças na execução (01/12/2026):** a guarda é só `quantile === undefined`. A posição de um ν fracionário já não existe na tabela, então um `Number.isInteger` a mais seria um mutante equivalente. Na mutação do arquivo, só a mensagem do erro sobrevive, a classe de equivalentes já listada em `sim-engine.md`.

**Commit sugerido:** `feat(sim-engine): add the exact 0.975 quantile of Student's t for 1 to 99 degrees of freedom`.

---

## Tarefa 3: média com IC e resumo do gargalo

**Arquivos:**
- Criar: `libs/sim-engine/src/stats/estimate.ts`, `libs/sim-engine/src/stats/estimate.spec.ts`, `libs/sim-engine/src/stats/bottleneck-summary.ts`, `libs/sim-engine/src/stats/bottleneck-summary.spec.ts`
- Modificar: `libs/sim-engine/src/replication/replication-result.ts` (`activeRatio`), `libs/sim-engine/src/replication/summarize-replication.ts`, `libs/sim-engine/src/replication/simulate-replication.spec.ts`, `libs/sim-engine/src/tests/helpers/indicator-ratios.spec.ts` (fixture)

**Interfaces:**
- Consome: `tQuantile975` (tarefa 2).
- Produz:
  - `interface Estimate { readonly mean: number | null; readonly halfWidth: number | null; readonly count: number }`;
  - `estimateMean(values: readonly (number | null)[]): Estimate`, com o IC de Law sobre os valores não `null` e a variância em duas passadas;
  - `interface BottleneckSummary { readonly elementId: string | null; readonly runnerUpId: string | null; readonly distinguishable: boolean; readonly leaderCounts: readonly { readonly elementId: string; readonly replicationCount: number }[] }`;
  - `summarizeBottleneck(stations: readonly { readonly elementId: string; readonly activeRatios: readonly number[] }[], leaderIds: readonly (string | null)[]): BottleneckSummary`. `stations` vem na ordem da planta. `leaderIds` é o `bottleneckId` de cada replicação, e `leaderCounts` vem na ordem da planta, só com as estações que lideraram;
  - `StationIndicators.activeRatio: number`.

- [x] **Passo 1: testes que falham.**
  - **`estimateMean`**, numa tabela de literais:
    - [1, 2, 3, 4, 5] → média 3, meia-largura 1,9632431614775576, contagem 5;
    - [null, null] → `null`, `null`, 0;
    - [7] → 7, `null`, 1;
    - [2, 2, 2, 2, 2] → 2, 0, 5;
    - [1, null, 3] → 2, 12,706204736174705, 2;
    - [0,1, 0,1, 0,1] → 0,1, 0, 3, o caso em que Σx/k não volta ao valor.
  - **Valores grandes:** [10⁹ + 1, 10⁹ + 2, 10⁹ + 3] → meia-largura 2,484137711750331.
  - **`summarizeBottleneck`:**
    - líder pela maior média, com a contagem;
    - "não distinguível" com diferenças que cruzam o 0 (fração ativa de m1 [0,9, 0,8, 0,9, 0,8, 0,9] e de m2 [0,8, 0,9, 0,8, 0,9, 0,85]);
    - uma estação só;
    - nenhuma estação;
    - duas estações idênticas (empate para a primeira, não distinguível).
  - **`activeRatio`**, pela planta das falhas de 400 s (`failingPlantElements`): (230 + 60)/400 = 0,725.
- [x] **Passo 2: rodar** · Esperado: FALHA, porque os módulos e o campo não existem.
- [x] **Passo 3: implementar.** `activeRatio` = (`timeWeightedArea(busy)` + `timeWeightedArea(down)`) / T, a mesma soma que o `findBottleneck` já usa.
- [x] **Passo 4: rodar** · Esperado: PASSA. Os testes existentes que comparam `stations` com `toEqual` ganham o campo novo.

**Diferenças na execução (01/12/2026):**
- **Ordem da meia-largura:** a ordem fixada nas decisões técnicas, `t * (S / Math.sqrt(k))`, não reproduz o literal de [1, 2, 3, 4, 5]: dá 1,9632431614775578. O literal 1,9632431614775576 sai de `(t * S) / Math.sqrt(k)`, que também reproduz os outros dois e lê t·S/√k da esquerda para a direita. O código usa essa ordem.
- **Valores grandes:** os dados passaram de [10⁹ + 1, 10⁹ + 2, 10⁹ + 3] para [10⁹ + 1, 10⁹ + 2, 10⁹ + 4], com média 1000000002,3333334 e meia-largura 3,794583033596763. Com média inteira, (v + m)(v − m) também é exato, então os mutantes que trocam um `−` por `+` na soma dos quadrados sobreviviam. Com os dados novos, eles dão `NaN` e a conta ingênua Σx² − k·x̄² dá 0. Esta mudança foi feita depois do código, pela mutação.
- **Testes a mais**, escritos depois do código, pela cobertura e pela mutação:
  - uma quarta estação no primeiro teste do gargalo, abaixo do segundo colocado, que não toma o lugar dele;
  - `RN-SIM-020: a tie for the runner-up goes to the first in the plant`, que mata o `>=` no segundo colocado;
  - `a station without any replication is a defect`, porque a média de uma estação sem replicação seria `null`.
- **Mutação dos arquivos** (`estimate.ts`, `bottleneck-summary.ts` e as linhas do `activeRatio` em `summarize-replication.ts`): só a mensagem do defeito sobrevive, a classe de equivalentes já listada em `sim-engine.md`.

**Commit sugerido:** `feat(sim-engine): estimate means with t intervals and summarize the bottleneck across replications`.

---

## Tarefa 4: erros do `run`

**Arquivos:**
- Modificar: `libs/sim-engine/src/errors/simulation-error.ts`, `libs/sim-engine/src/errors/simulation-error.spec.ts`, `libs/sim-engine/src/replication/run-state.ts` (`countStep`), `libs/sim-engine/src/replication/simulate-replication.ts` (guardar a replicação no `Run`), `libs/sim-engine/src/model/compile-plant.ts`, os specs que conferem `details`

**Interfaces:**
- Produz:
  - `SimulationErrorCode` ganha `'PLANT_DEADLOCK'`;
  - `SimulationErrorDetails`:
    - `SIMULATION_LIMIT_EXCEEDED: { limit; replication: number | null }`;
    - `PLANT_DEADLOCK: { deadlockedCount: number; replicationCount: number; first: { replication: number; tSec: number; elementIds: readonly string[] } }`;
  - `type AnySimulationError = { [C in SimulationErrorCode]: SimulationError<C> }[SimulationErrorCode]`;
  - `isSimulationError(error: unknown): error is AnySimulationError`, que é `error instanceof SimulationError`.

- [x] **Passo 1: testes que falham.**
  - o teto de elementos com `replication: null`;
  - o de eventos com `replication` igual ao número passado ao `simulateReplication`, usando a replicação 3 numa planta que passa do teto;
  - a tabela da guarda: verdadeiro para os três códigos; falso para `new Error()`, `{ code: 'INVALID_PLANT' }`, `null` e `'x'`;
  - `expectTypeOf` do estreitamento por `code`.
- [x] **Passo 2: rodar** · Esperado: FALHA.
- [x] **Passo 3: implementar.** `Run` ganha `replication: number`, que o `countStep` lê.
- [x] **Passo 4: rodar** · Esperado: PASSA. Os testes do teto que conferem `details` ganham `replication`.

**Diferenças na execução (01/12/2026):**
- **Guarda:** o `new Error()` saiu da tabela dos recusados para um teste próprio, porque a tabela só pode ter literais. Os três códigos aceitos ficam numa tabela de código e `details` literais, com o erro construído no corpo.
- **Estreitamento:** o teste confere `Extract<AnySimulationError, { code: 'PLANT_DEADLOCK' }>['details']` com `expectTypeOf`, sem `if` no teste. O typecheck do projeto cobre os specs, e uma sonda temporária, já apagada, que esperava os `details` de `INVALID_PLANT` falhou com TS2344.
- **Documentação:** a seção "Erros" do `sim-engine.md` já descreve o `replication`, o `PLANT_DEADLOCK` e a guarda, achado da revisão de código, para o documento não ficar atrás do código até a tarefa 8.
- **Mutação dos trechos mudados:** `simulation-error.ts` com 100%. Os sobreviventes de `compile-plant.ts`, `run-state.ts` e `simulate-replication.ts` são os equivalentes já listados em `sim-engine.md`: mensagens, a guarda do cenário inexistente e o `deadlockCheckDue`.

**Commit sugerido:** `feat(sim-engine): name the replication in limit errors and add PLANT_DEADLOCK with a narrowing guard`.

---

## Tarefa 5: resumo das replicações

**Arquivos:**
- Criar: `libs/sim-engine/src/modes/run-result.ts`, `libs/sim-engine/src/modes/summarize-run.ts`, `libs/sim-engine/src/modes/summarize-run.spec.ts`, `libs/sim-engine/src/tests/helpers/test-plants.ts`, `libs/sim-engine/src/tests/helpers/test-plants.spec.ts`
- Modificar: `libs/sim-engine/src/replication/simulate-replication.spec.ts`, `libs/sim-engine/src/replication/properties.spec.ts` (passam a importar as plantas)

**Interfaces:**
- Consome: `estimateMean` e `summarizeBottleneck` (tarefa 3); `CompletedReplication`.
- Produz:
  - em `test-plants.ts`, as plantas fixas que hoje são `const` privadas dos specs e que as tarefas 5 a 7 usam:
    - `plantA` e `failingPlantElements`, de `simulate-replication.spec.ts`;
    - `reworkLoopPlant`, com um parâmetro `replicationCount` (padrão 30, como hoje);
    - `fullPlant`, de `properties.spec.ts`.
    O spec confere que toda planta passa no `validatePlant`, e os specs antigos passam a importar delas;
  - em `run-result.ts`:
    - `RunIndicators`, com os campos de `ReplicationIndicators` como `Estimate`;
    - `stations[]`, com `elementId`, os `Estimate` das frações, de `finishCount`, de `defectCount` e o `oee` com `availability`, `performance`, `quality` e `oee` como `Estimate`;
    - `sources[]` com `Estimate`;
    - `bottleneck: BottleneckSummary`;
    - `oee`, que é o `oee` da estação do gargalo do resumo ou `null`;
    - `RunSeriesSlice { startSec; endSec; exitCount: Estimate; wipAverage: Estimate; leadTimeAverageSec: Estimate }`;
    - `RunWarning = { readonly code: 'HIGH_BOTTLENECK_LOAD'; readonly elementId: string; readonly activeRatio: number }`;
    - `RunReplication { replication; indicators; series; finalState }`;
    - `RunResult`, com os campos das decisões técnicas;
  - `summarizeRun(replications: readonly CompletedReplication[]): { indicators: RunIndicators; series: readonly RunSeriesSlice[] }`. Toda replicação tem as mesmas estações, fontes e fatias, na mesma ordem: é a mesma planta compilada.

- [x] **Passo 0: plantas de teste.** Mover as plantas para `test-plants.ts`, com o spec de validade. A suíte inteira tem de continuar passando sem mudar nenhum valor esperado.
- [x] **Passo 1: testes que falham.** Os testes usam replicações reais de plantas com tempos fixos.
  - **Determinísticas:** cinco réplicas da planta A do sub-plano 4 dão as meias-larguras 0 e as médias da replicação.
  - **Lead time:** fonte exponencial de média 86,6 s (chance de cerca de 1/2 de chegar antes de 60 s), estação de ciclo fixo de 1 s, expedição, turno de 60 s e 5 replicações.
    - O esperado vem dos primeiros sorteios de `src1:interarrival` das replicações 0 a 4, pelo `drawTimesSec` já existente: uma replicação tem saída se a primeira chegada vem antes de 59 s (chegada + 1 s de ciclo antes de 60 s), e o lead time dela é 1 s mais a espera, que é 0.
    - A contagem é o número dessas replicações e a média é 1. Se a semente 42 der 0 ou 5, o passo troca a média da fonte e registra o valor no plano.
  - **OEE:** a média dos OEE de cada replicação, não o produto das médias.
  - **Séries:** uma estimativa por fatia, com o número de fatias da replicação.
- [x] **Passo 2: rodar** · Esperado: FALHA ao carregar.
- [x] **Passo 3: implementar**, com um `estimateMean` por campo, percorrendo as replicações em ordem.
- [x] **Passo 4: rodar** · Esperado: PASSA.

**Diferenças na execução (01/12/2026):**
- **Plantas de teste:** `test-plants.ts` exporta também `exponentialFailure`, as falhas da `fullPlant`, porque a `commonNumbersLine` de `properties.spec.ts` usa as mesmas. O spec confere a validade das plantas e que `reworkLoopPlant(5)` roda 5 replicações.
- **Lead time:** com a semente 42 e média de 86,6 s, as 5 replicações tiveram saída. As primeiras chegadas de `src1:interarrival` nas replicações 0 a 4 foram 5,31, 5,18, 15,38, 40,89 e 3,17 s, medidas por uma sonda temporária já apagada. Pelo passo, a média da fonte passou a 150 s, que deixa a replicação 3 sem saída. As saídas são 2, 1, 1, 0 e 1, o lead time é exatamente 1 s em cada replicação com saída, e o esperado é `{ mean: 1, halfWidth: 0, count: 4 }`.
- **OEE:** estação por qualidade com ciclo de 1 s e taxa de defeito de 0,5, fonte exponencial de 150 s e turno de 600 s. Os OEE das replicações foram medidos por sonda. A média dá 0,006, com meia-largura 0,003462835445611893, e o produto das médias daria 0,00625.
- **Determinísticas:** o teste usa a planta com falhas (`failingPlantElements`, 400 s) no lugar da planta A, e confere o resumo inteiro com `toEqual`. As frações processando, faminta, em reparo e ativa são diferentes entre si, então uma troca de campo por cópia falha o teste. O Stryker não gera esse tipo de mutante. Trocas entre campos que valem 0 nessa planta (bloqueada, defeitos, perdidos, refugo, retrabalho) continuam sem teste que as separe.
- **Teste a mais**, escrito depois do código, pela mutação: `RN-SIM-020: the line OEE is the OEE of the bottleneck across replications`, com duas estações e o gargalo na segunda. Ele mata o `find` sempre verdadeiro.
- **Revisão do código:** as fontes e as fatias ganharam `estimateSource` e `estimateSlice`, como as estações, e as estações de cada replicação são lidas uma vez só, para as estimativas e para o gargalo. Os cenários dos testes deixaram de declarar `replicationCount`, que o resumo não lê.
- **Mutação de `summarize-run.ts`:** 100%, com 4 mortos e 50 recusados pelo verificador de tipos. O ramo `?? null` da planta sem estação fica para o teste da tarefa 6, que passa pelo `summarizeRun`.

**Commit sugerido:** `feat(sim-engine): summarize replications into estimates, mean series and the bottleneck`.

---

## Tarefa 6: `run`

**Arquivos:**
- Criar: `libs/sim-engine/src/modes/run.ts`, `libs/sim-engine/src/modes/run.spec.ts`, `libs/sim-engine/src/version.ts`
- Modificar: `libs/sim-engine/src/index.ts`, `libs/sim-engine/package.json` (`0.1.0`)

**Interfaces:**
- Consome: `compilePlant`, `simulateReplication`, `summarizeRun` (tarefa 5) e os erros (tarefa 4).
- Produz:
  - `ENGINE_VERSION = '0.1.0'` em `version.ts`, com o JSDoc da regra de versão, e o `package.json` em `0.1.0`;
  - `run(plant: Plant, scenarioId: string, options: RunOptions): RunResult`;
  - o `index.ts` exporta `run`, `isSimulationError`, `ENGINE_VERSION`, `SHIFT_LOAD_WARNING_RATIO` e os tipos de `run-result.ts`, `Estimate`, `BottleneckSummary`, `RunOptions`, `SimulationLimits` e `AnySimulationError`.

- [x] **Passo 1: testes que falham** (nomes no plano de testes).
  - **Metadados:** `engineVersion`, `rng: 'MRG32k3a'`, `seed`, `mode: 'shift'`, `replicationCount` e `durationSec` do cenário pedido.
  - **Log:** só a replicação 0 o grava. Com `recordLog: false`, é `null`.
  - **Replicação sozinha:** a replicação 3 de `simulateReplication` tem os mesmos `indicators`, `series` e `finalState` que `result.replications[3]`.
  - **Linha travada:** com `reworkLoopPlant(5)`, num cenário de 5 replicações (tempos fixos e taxa de defeito 1, então toda replicação trava aos 35 s), o erro é `{ deadlockedCount: 5, replicationCount: 5, first: { replication: 0, tSec: 35, elementIds: ['m1', 'rw1'] } }`.
  - **Trava e teto juntos:** uma planta cuja replicação 1 trava e cuja 3 passa do teto dá o erro do teto com `replication: 3`. A planta sai do mesmo estudo do caso anterior, ou fica registrada no plano como impossível de montar com o motor atual.
  - **Planta sem estação:** fonte → expedição, validada por `requireValidPlant`. `warnings` é `[]`, `indicators.oee` é `null` e o gargalo é `null`.
  - **Teto de eventos:** um teto que só a replicação 3 passa. A planta e o teto são escolhidos no passo pela contagem de passos de cada replicação, medida numa sonda temporária que é apagada depois. O erro é `{ limit: 'eventCount', replication: 3 }`.
  - **Aviso:** uma estação com falhas fixas num turno de 400 s, cuja fração ativa é 360/400 = 0,9 num caso e 340/400 = 0,85 no outro, calculadas à mão. Há aviso só no primeiro. A média de cinco valores 340/400 dá o literal 0,85 (conferido no Node durante o planejamento), então o caso de fronteira é exato.
- [x] **Passo 2: rodar** · Esperado: FALHA ao carregar.
- [x] **Passo 3: implementar.**
  - compila;
  - roda as replicações de 0 a N − 1, com `recordLog` só na 0;
  - junta as travadas e, se houver, lança o `PLANT_DEADLOCK` depois do laço;
  - resume as completas;
  - monta o aviso.
- [x] **Passo 4: rodar** · Esperado: PASSA.

**Diferenças na execução (01/12/2026):**
- **Plantas de teste:** `reworkLoopPlant` passou a receber um objeto com `replicationCount`, `defectRate`, `durationSec` e `seed`, com os padrões 30, 1, 100 e 42 de antes. O spec dela confere os quatro campos.
- **Linha travada:** o teste usa `reworkLoopPlant` com taxa de defeito de 0,2, 300 s e semente 4, no lugar de `reworkLoopPlant(5)`, em que as 5 replicações travam e `deadlockedCount` seria igual a `replicationCount`. Nessa planta, as replicações 0, 1, 2 e 4 travam, aos 75, 35, 200 e 45 s, em `m1` e `rw1`, e a 3 completa. Os valores vieram de uma sonda temporária, já apagada. O esperado é `{ deadlockedCount: 4, replicationCount: 5, first: { replication: 0, tSec: 75, elementIds: ['m1', 'rw1'] } }`. A replicação 1 trava antes da 0 no tempo, então o teste também prova que a primeira é a de menor número.
- **Trava e teto juntos:** a mesma planta com o teto de eventos de 100. Pela sonda, as replicações 0 a 2 param na trava com 28, 12 e 85 passos, e a 3 precisaria de 120. O erro é `{ limit: 'eventCount', replication: 3 }`.
- **Teto de eventos:** a linha padrão (fonte exponencial de 60 s, estação fixa de 50 s), com 600 s e semente 4. Pela sonda, as replicações 0 a 3 dão 20, 42, 44 e 46 passos, e o teto é 45. Com a semente 42, nenhuma linha testada deixou a replicação 3 com mais passos que as anteriores (durações de 300 a 3.600 s e médias da fonte de 30 a 120 s).
- **Metadados:** a planta tem dois cenários, e o teste roda o segundo (`fast`, semente 7, 5 replicações, 300 s), então nenhum valor coincide com os padrões do primeiro.
- **Log:** o caso `recordLog: false` ficou num teste à parte, `UC-SIM-002: a run that does not ask for the log has none`.
- **Aviso, escrito depois do código, pela mutação:** a primeira versão tinha uma só estação, e o mutante do `find` sempre verdadeiro sobreviveu. As plantas passaram a ter uma estação rápida `m1` de 10 s antes da estação com falhas `m2`. A `m2` recebe a primeira peça em I + 10 s e não fica mais faminta, então os intervalos de 30 e 50 s dão as frações 360/400 e 340/400, calculadas à mão e confirmadas pelo teste.
- **Implementação:** o laço separa as replicações completas das travadas, e o `replicationCount` do erro vem do cenário. Um filtro das completas depois do `throw` gerava um mutante equivalente, porque ali toda replicação é completa.
- **Mutação de `run.ts`:** 25 mortos e 3 sobreviventes (89,29%).
  - Dois ligam o log nas outras replicações (`recordLog: true` em `unlogged`, e `true ? options : unlogged`). Esses logs são descartados, então os mutantes só gastam tempo e memória: são equivalentes.
  - O terceiro é a mensagem do erro, equivalente como nas tarefas anteriores.
  - O `ENGINE_VERSION` vazio sobrevive em `version.ts` até o `version.spec.ts` da tarefa 7.
- **`summarize-run.ts`:** o ramo `?? null` passou a ser coberto pelo teste da planta sem estação.
- **Revisão do código:**
  - **Nome do teste do log:** passou a `UC-SIM-002: the log of a run is the log of replication 0`. O teste prova só que o log do resultado é o da replicação 0. Não prova que as outras replicações não gravam log, que é o que os dois mutantes equivalentes mostram.
  - **Exportações:** o `index.ts` passou a exportar também os tipos que o resultado usa: `ReplicationIndicators`, `StationIndicators`, `SourceIndicators`, `StationOee`, `SeriesSlice`, `FinalState`, `PartInLine`, `FinalStation`, `FinalConveyor`, `FinalSource`, `StationStatus` e `LogEvent`. Sem eles, a casca do Worker e a cena 3D não teriam como dar nome aos tipos do resultado.

**Commit sugerido:** `feat(sim-engine): run every replication of a shift and return estimates, the bottleneck and the warning`.

---

## Tarefa 7: versão do motor e resultado fixo

**Arquivos:**
- Criar: `libs/sim-engine/src/version.spec.ts`, `libs/sim-engine/src/modes/golden-run.spec.ts`, `libs/sim-engine/src/tests/fixtures/golden-runs.ts`, `libs/sim-engine/src/tests/helpers/fingerprint-run.ts`, `libs/sim-engine/src/tests/helpers/fingerprint-run.spec.ts`

**Interfaces:**
- Consome: `ENGINE_VERSION` e `run` (tarefa 6).
- Produz:
  - `fingerprintRun(result: RunResult): string`, o FNV-1a de 64 bits do JSON com as chaves ordenadas em todo nível, em hexadecimal de 16 dígitos;
  - `GOLDEN_RUNS: Readonly<Record<string, string>>`.

- [x] **Passo 1: testes que falham.**
  - a versão é igual à do `package.json`, lido com `readFileSync` no spec;
  - `fingerprintRun` dá o mesmo valor para objetos com as chaves em outra ordem, e outro valor para um número diferente;
  - `GOLDEN_RUNS[ENGINE_VERSION]` é igual a `fingerprintRun(run(plantaFixa, 'base', ...))`. A impressão digital entra no mapa depois da primeira execução, e o teste falha antes disso.
- [x] **Passo 2: rodar** · Esperado: FALHA.
- [x] **Passo 3: implementar** o auxiliar e gravar a impressão digital da versão `0.1.0`.
- [x] **Passo 4: rodar** · Esperado: PASSA.

**Diferenças na execução (01/12/2026):**
- **Auxiliar:** ficou `fingerprintJson(value: unknown): string`, em `tests/helpers/fingerprint-json.ts`, no lugar de `fingerprintRun(result: RunResult)`. O teste da ordem das chaves usa objetos literais pequenos, reordenados em todo nível, sem montar um `RunResult` à mão. As chaves vão em ordem pela comparação de unidades UTF-16 (`<`), que não depende de localidade.
- **Teste do auxiliar:** é uma tabela com três casos: as chaves em ordem, as chaves em outra ordem em todo nível e um número trocado. Os valores esperados (`9c42b21fdca84fd1` e `e3e03acb6e31258c`) vêm de um FNV-1a de 64 bits escrito à parte em Python, pela RFC 9923, sobre o JSON com as chaves ordenadas (`json.dumps(sort_keys=True)`).
- **Versão:** o teste passou já na primeira execução, porque `ENGINE_VERSION` e o `package.json` vieram da tarefa 6. A mutação prova que ele pode falhar: o mutante de `ENGINE_VERSION` vazio, que sobrevivia na tarefa 6, agora morre (`version.ts` com 100%).
- **Resultado fixo:**
  - a planta é a `fullPlant` com 5 replicações de 1 h, validada por `requireValidPlant`;
  - o `run` grava o log, então a impressão digital também guarda o log da replicação 0;
  - o teste falhou com o mapa vazio (`expected 'fe66e2251f2ace1e' to be undefined`);
  - a impressão digital da versão `0.1.0` é `fe66e2251f2ace1e`, e o teste passou duas vezes seguidas com ela.
- **Só no Node:** o resultado fixo foi conferido só no Node. Se ele é o mesmo em outros motores JavaScript depende do ADR-0014 e das medições do D4. Não rodei esse teste em outro motor.

**Commit sugerido:** `feat(sim-engine): record the engine version and guard results with a fingerprint per version`.

---

## Tarefa 8: propriedade, literatura, planta de exemplo, mutação e documentação

**Arquivos:**
- Criar: `libs/sim-engine/src/modes/literature-shift.spec.ts`
- Modificar: `libs/sim-engine/src/modes/run.spec.ts`, `libs/sim-engine/src/replication/properties.spec.ts`, `libs/sim-engine/src/replication/demo-line.spec.ts`, `libs/sim-engine/vitest.mutation.config.mts`, `docs/architecture/sim-engine.md`, `docs/architecture/workspace.md`, `docs/plans/2026-11-04-roteiro-motor.md`, `docs/plans/README.md`, este plano

- [x] **Passo 1: literatura no turno.**
  - **Planta:** fonte exponencial de média 75 s com fila de 10.000; estação exponencial de média 60 s; expedição.
  - **WIP:** 1.000 replicações de 28.800 s, por `meanOverReplications`. O WIP médio fica entre 3,6895 e 3,8941 (3,7918 ± 0,1023), o que deixa o 4 de fora.
  - **Peças no instante:** 10.000 replicações de 600 s, com o número de peças no estado final.
    - Antes do teste, uma sonda temporária, depois apagada, mede o desvio-padrão por replicação; a tolerância é 1,96 × desvio/√10.000.
    - O valor medido entra no plano.
    - Se a média ficar fora de 2,030 ± tolerância, o passo para e o assunto vai ao usuário: o alvo vem de cálculo próprio da pesquisa, não de fonte publicada.
- [x] **Passo 2: propriedade.** Determinismo do `run` sobre `arbitraryPlant`, com o cenário trocado para 5 replicações e `numRuns` 20.
- [x] **Passo 3: planta de exemplo** (pendência do sub-plano 3).
  - `run` do cenário `base`: o gargalo é `m3` e distinguível, e há o aviso `HIGH_BOTTLENECK_LOAD`.
  - **Estimativa:** `m3` tem ciclo de 56 s contra chegadas de 45 s em média, então fica saturada e a fração ativa passa de 0,85.
  - Se o resultado divergir, o passo para e o assunto vai ao usuário. A planta de exemplo é do demo (PDR-0022, consequências).
  - Se o aviso aparecer nos três cenários, isso também vai ao usuário, porque muda a história do demo.
- [x] **Passo 4: mutação.**
  - **Config:** o `vitest.mutation.config.mts` passa a excluir `['src/replication/demo-line.spec.ts', 'src/modes/literature-shift.spec.ts', 'src/modes/golden-run.spec.ts']`, cada um com a guarda de existência.
  - **Rodada:** `pnpm nx run sim-engine:mutate` · Esperado: pelo menos 80%.
  - **Sobreviventes:** cada um nos arquivos novos e mudados vira um teste ou entra na lista de equivalentes, com o motivo.
- [x] **Passo 5: documentação.**
  - **`sim-engine.md`:** seções do `run`, da estatística (t, IC, "k de N", gargalo, aviso), dos erros, da versão, dos testes e da mutação.
  - **`workspace.md`:** a lista de exclusões da mutação.
  - **Roteiro:** 6a "Concluído", com o link.
  - **README dos planos e este plano:** "Concluído", com as diferenças na execução.
- [x] **Passo 6: verificação final.** `pnpm nx run-many -t lint typecheck test`, `pnpm nx test sim-engine --coverage` e `pnpm exec prettier --check .` · Esperado: tudo verde, com pelo menos 90% de cobertura.

**Diferenças na execução (01/12/2026):**
- **Literatura no turno:**
  - uma sonda temporária, depois apagada, mediu os dois alvos antes do teste: o WIP médio de 1.000 replicações deu 3,7915, com desvio por replicação de 1,75 (a pesquisa dá 1,65); as peças em 600 s, sobre 10.000 replicações, deram 2,0545, com desvio por replicação de 2,143;
  - a tolerância do segundo teste é 1,96 × 2,143/√10.000 = 0,042, então a média fica entre 1,988 e 2,072, e 2,0545 está dentro;
  - os dois testes passaram já na primeira execução, porque o código é das tarefas anteriores e dos sub-planos 4 e 5. Eles falhariam se a primeira chegada fosse em 0 s (RN-SIM-018) ou se a fila da fonte não contasse no WIP. Ficam fora da mutação, como o plano previa;
  - tempos sem cobertura: 2,6 s e 1,8 s. Com `--coverage`, que é como o CI de cada PR roda os testes, o do WIP leva 10,1 s e passa do limite de 5 s do plano. Levado ao usuário, como o plano pedia. **Decisão do usuário (01/12/2026):** mantê-lo no CI de PR, com `timeout: 30_000` no `describe`; a pendência "testes longos no PR ou só no noturno" continua do 6b.
- **Propriedade:** ficou no `run.spec.ts`, e não no `properties.spec.ts`, porque testa o `run`. Passou na primeira execução. Ela falharia se o `run` guardasse estado entre chamadas ou usasse algo fora da entrada.
- **Planta de exemplo:**
  - a sonda confirmou a estimativa no `base`: o gargalo é a `m3`, distinguível, gargalo nas 30 replicações, com fração ativa média de 0,9936;
  - o aviso aparece **nos três cenários**: no `m3_faster` o gargalo vira a `m4` (0,9876) e no `with_failures` continua a `m3` (0,9937). A causa é a sobrecarga de propósito do PDR-0022: chegadas a cada 45 s em média, contra 56 s da `m3` e 50 s da `m4`;
  - levado ao usuário, como o passo pedia. **Decisão do usuário (01/12/2026):** manter a planta, testar só o `base` e registrar os três avisos. Palpite registrado: numa linha sobrecarregada o gargalo satura logo, então a frase "o turno mede sobretudo o enchimento" pode enganar no demo. A pendência do sub-plano 7 no roteiro ganhou a conferência do aviso na planta de exemplo;
  - o teste do aviso ficou `RN-SIM-011: the demo base scenario warns of a high load on m3`, no lugar de `UC-SIM-002: the demo base scenario warns that the shift mostly measures fill-up`: a regra do aviso é a RN-SIM-011, e o teste confere o código do aviso, não a frase.
- **Mutação:**
  - o teste inicial da Stryker falhou duas vezes: `arrivals = lost + exits + scrapped + parts left inside, for any plant` e, depois, a propriedade nova do `run` passaram dos 5 s do Vitest com a cobertura por teste (0,3 e 0,5 s sem ela);
  - a causa não foi isolada. Pular a propriedade nova e devolver o `golden-run.spec.ts` à mutação não mudou nada, e a máquina estava ociosa. Palpite: a instrumentação da rodada completa ficou mais pesada com o código das tarefas 1 a 7; as rodadas por arquivo dessas tarefas instrumentavam só os arquivos delas;
  - solução já usada no repositório: `timeout: 30_000` no `describe` das propriedades das replicações e no teste da propriedade do `run`. Com isso, o teste inicial passou (514 testes em 1 min 30 s);
  - o comentário do `stryker.config.mjs` passou a citar as três exclusões;
  - rodada completa: **93,87%** em 79 min (1.287 mortos, 46 por tempo esgotado, 81 sobreviventes, 6 sem cobertura). Os 5 sobreviventes novos são todos equivalentes, com o motivo na `sim-engine.md`: os dois do log no `run.ts` e três mensagens de erro.

**Commit sugerido:** `test(sim-engine): check the shift against M/M/1 and the demo plant, and run determinism` (passos 1 a 4) e `docs: close sub-plan 6a of the engine roadmap` (passo 5).

---

## Revisão

| # | Achado | Fonte | Aceito? | Motivo |
| --- | --- | --- | --- | --- |
| 1 | `ENGINE_VERSION` nascia "provisória" na tarefa 6 e era criada de novo na 7 | autorrevisão | Sim | `version.ts` e o `package.json` vão para a tarefa 6; a 7 só traz os testes e o resultado fixo |
| 2 | O teste da linha travada esperava 5 travadas, mas o cenário padrão do `makeScenario` tem 30 replicações | autorrevisão | Sim | Cenário de 5 replicações; conferido que o `reworkLoopPlant` é determinístico |
| 3 | O teste do lead time "só em algumas replicações" tirava o esperado do próprio motor | autorrevisão | Sim | Esperado pelos sorteios da sequência da fonte (`drawTimesSec`), como no teste do roteamento por percentual |
| 4 | O caso de fronteira do aviso (exatamente 0,85) podia falhar por arredondamento da média | autorrevisão | Sim | Conferido no Node que a média de cinco valores 340/400 é o literal 0,85 |
| 5 | Réplicas iguais não dão meia-largura 0 com Σx/k: (0,1 + 0,1 + 0,1)/3 dá 0,10000000000000002 | plan-reviewer (erro) | Sim | Conferido no Node. Valores todos iguais devolvem o valor com meia-largura 0; caso novo na tabela |
| 6 | As plantas fixas que as tarefas 5 a 7 usam são `const` privadas de outros specs | plan-reviewer (erro) | Sim | Conferido em `simulate-replication.spec.ts` (linhas 45, 86 e 111) e `properties.spec.ts` (42). Passo 0 da tarefa 5 as move para `test-plants.ts` |
| 7 | A condição de modo do aviso é inalcançável no 6a | plan-reviewer (sugestão) | Sim | Conferido em `compile-plant.ts`: outro modo é defeito. Ela entra no 6b |
| 8 | Trava e teto na mesma execução sem regra | plan-reviewer (sugestão) | Sim | O teto vence, porque para na hora. Foco 5a e teste |
| 9 | `BottleneckSummary` sem `distinguishable` para zero estações e sem a regra do empate do segundo | plan-reviewer (sugestão) | Sim | `false` sem estação; empate para a primeira; a frase da "diferença" saiu da linha da forma |
| 10 | A fração ativa aparecia como achado, mas a pesquisa a rotula como palpite | plan-reviewer (sugestão) | Sim | Rótulos corrigidos na decisão e no texto previsto da RN-SIM-011 |
| 11 | `simulation.md` e o índice das regras ficariam desatualizados | plan-reviewer (sugestão) | Sim | Conferido: linhas 32, 41 e 45, e índice até 018. Os dois entram na tarefa 1 |
| 12 | O teste de resultado fixo mascararia sobreviventes na mutação | plan-reviewer (sugestão) | Sim | Spec próprio, fora da mutação |
| 13 | Os literais da meia-largura dependem da ordem das operações | plan-reviewer (sugestão) | Sim | Conferido: t·S/√k e t·(S/√k) diferem no último bit. A ordem `t * (S / Math.sqrt(k))` reproduz os literais e fica fixada |
| 14 | Planta sem estação testada só na função, não no `run` | plan-reviewer (sugestão) | Sim | Caso fonte → expedição no `run.spec.ts` |
| 15 | Os "Em aberto" do ADR-0013 e do ADR-0015 fechados sem dizer onde, e sem pendência nova para o 7 | plan-reviewer (sugestão) | Sim | "Registros novos propostos" diz onde cada um fecha e por que não pede registro; pendência do 7 no roteiro |
