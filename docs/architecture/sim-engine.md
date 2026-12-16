# Motor de simulação (`@takt/sim-engine`)

> **Resumo.** Como o motor é construído hoje. O motor é um núcleo funcional em TypeScript puro, sem React, Three.js nem DOM, que roda num Web Worker do `takt-web-app`. O porquê está no [ADR-0011](../adr/0011-motor-de-simulacao-e-esquema.md) e no [ADR-0013](../adr/0013-erros-esperados.md); o plano que o constrói é o [roteiro do motor](../plans/2026-11-04-roteiro-motor.md). Este documento cresce a cada sub-plano.

Atualizado em 16/12/2026 (medição D4 refeita no Chromium 159, seção "Entre motores"; antes, no mesmo dia, sub-plano 9 concluído: os tetos padrão medidos, o teto de eventos da chamada dividido entre as replicações, o teto de fatias, os testes longos de tempo e memória, o M/M/1/K e o [relatório de validação](../product/validacao-do-motor.md); a versão continua 0.4.0). Antes: 15/12/2026 (sub-plano 9, tarefa 1: a medição dos tetos no Node e nos três navegadores, e os padrões que a tarefa 2 aplica). Antes: 15/12/2026 (sub-plano 8 concluído: a execução passo a passo `startStepRun`, com `step` e `advanceUntil`, sobre o laço da replicação dividido em início, avanço e fim; a versão continua 0.4.0). Antes: 14/12/2026 (sub-plano 7 concluído: o assistente de aquecimento `suggestWarmup`, com o MSER-5 sobre as pilotos 100 a 104, e o aviso do turno pela segunda metade, `LONG_TRANSIENT`, na versão 0.4.0). Antes: 09/12/2026 (sub-plano 6c concluído: o modo continuar, com o relógio absoluto, o estado salvo em todo resultado, a verificação, a restauração e a versão 0.3.0). Antes: 04/12/2026 (sub-plano 6b concluído: os testes do regime, os longos no CI noturno e a mutação). Antes: 03/12/2026 (sub-plano 6b, tarefa 6: as faixas da literatura no turno passam para z = 3,5 e 4). Antes: 03/12/2026 (sub-plano 6b, tarefa 5: as propriedades do corte e a LL.2 na janela). Antes: 03/12/2026 (sub-plano 6b, tarefa 4: o `run` no regime estável, com `warmupSec` no resultado, o aviso da carga do gargalo só no turno e a versão 0.2.0). Antes: 02/12/2026 (sub-plano 6b, tarefa 3: os indicadores de uma replicação medem só a janela depois do aquecimento, pela fotografia das estatísticas no corte). Antes: 02/12/2026 (sub-plano 6b, tarefa 2: a compilação aceita o regime estável, com o aquecimento em segundos inteiros, `MISSING_WARMUP` e `INVALID_WARMUP`). Antes: 01/12/2026 (sub-plano 6a concluído: a função pública `run` no modo turno, com N replicações, média e IC pela t, gargalo entre replicações, aviso da carga do gargalo, `PLANT_DEADLOCK`, versão do motor e resultado fixo). Antes: 30/11/2026 (sub-plano 5 concluído: falhas e reparos, defeitos, retrabalho e refugo, esteira, as três regras de roteamento, linha travada, OEE e gargalo; RN-SIM-015 a 020). Antes: 26/11/2026 (sub-plano 4: compilação da planta, lista de eventos, uma replicação no modo turno, indicadores e séries; [ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md) e RN-SIM-018).

## Estrutura

Pastas por conceito ([guia de estilo](code-style.md), seção 7), dentro de `libs/sim-engine/src/`:

| Pasta | O que tem | Sub-plano |
| --- | --- | --- |
| `errors/` | `SimulationError`, o erro esperado do motor; a união `AnySimulationError` e a guarda `isSimulationError` (sub-plano 6a) | 1 e 6a |
| `tests/helpers/` | Auxiliares só de teste (`catchError`, `drawUniforms`, `summarizeUniforms`, `drawTimesSec`, `sampleMean`, `sampleVariance`, `relativeError`; e, do sub-plano 2, `toBits`, `fromBits`, `ulpDistance`, `findFdlibmMismatches` e `maxUlpDistance`), cada um com o spec ao lado; do sub-plano 4, `makePlant` e os construtores de elementos e cenário, `testLimits`, `withUncheckedOverride`, `scheduleSlots`, `takeAllSlots`, `sortSlotsByEventOrder`, as consultas ao log (`exitTimesSec`, `selectLogEvents`, `selectPartIds`, `countUnaccountedParts`), `sumTimeInWindowSec` e `arbitraryLine` (plantas geradas pelo fast-check); do sub-plano 5, `makeConveyor`, `makeScrap`, `makeGraphPlant`, `makeFixedSource`, `makeFixedStation`, `makeFailingStation`, `makeQualityStation`, `requireCompleted`, `requireValidPlant`, `meanOverReplications`, `exitShare`, `selectStationEvents`, `selectConveyorEvents`, `eventTimesSec`, `selectDefectFlags`, `passesPerLeftPart`, `scrapShare` e `arbitraryPlant`; do sub-plano 6a, as plantas fixas compartilhadas (`test-plants.ts`: `plantA`, `failingPlantElements`, `reworkLoopPlant`, `exponentialFailure`, `fullPlant`) e `fingerprintJson`; do sub-plano 7, `makeMeanSeries` (série média a partir de colunas) e `makeMm1Plant` (o M/M/1 da RN-SIM-009, antes copiado em dois specs de literatura); do sub-plano 8, `advanceToEach` e `stepToEnd` (`advance-step-run.ts`), que avançam uma execução passo a passo; do sub-plano 9, as plantas de referência dos tetos, `makeWidePlant`, `makeChainPlant` e `makeHoldPlant`, e a capacidade da fila da fonte no `makeMm1Plant`; não saem pelo `index.ts`, não entram no *build* (`exclude` do `tsconfig.lib.json`) nem na mutação (`mutate` da Stryker), mas contam na cobertura; o lint do motor proíbe importá-los fora dos specs (`no-restricted-imports`, com caso no teste de conformidade) | 1 |
| `math/` | `log` (`log.ts`) e `exp` (`exp.ts`), ports do fdlibm 5.3 que dá os mesmos bits em todo motor JavaScript ([ADR-0014](../adr/0014-log-e-exp-proprios-no-motor.md)); bits altos e baixos de um `double` (`float-words.ts`) | 2 |
| `tests/fixtures/` | Casos de referência de `log` e `exp` (`fdlibm-cases.ts`, gerado; tipos em `fdlibm-case.ts`); ver "Casos de referência de `log` e `exp`". Do sub-plano 6a, as impressões digitais do resultado fixo por versão (`golden-runs.ts`) | 2 e 6a |
| `rng/` | Gerador MRG32k3a (`mrg32k3a.ts`), saltos por potência de matriz (`jump.ts`), índice da sequência por chave (`stream-index.ts`) | 1 |
| `distributions/` | `Variability` e `drawTimeSec` (`variability.ts`); quantis da exponencial (`exponential.ts`), da triangular (`triangular.ts`) e da normal truncada (`truncated-normal.ts`, com `truncationMass` desde o 4); quantil, função de distribuição e cauda superior da normal padrão (`normal.ts`) | 1 |
| `collections/` | `itemAt`, leitura de vetor que lança defeito fora do tamanho (o `noUncheckedIndexedAccess` tipa a leitura como `T \| undefined`, e escrever fora de um vetor tipado é ignorado em silêncio) | 4 |
| `model/` | `compilePlant` (`compile-plant.ts`), `CompiledPlant` e `CompiledElement` (`compiled-plant.ts`), `toVariability` (`to-variability.ts`); do sub-plano 6c, a verificação do estado salvo (`check-saved-state.ts`), a estrutura da planta (`describe-structure.ts`), o caminho de um parâmetro (`param-path.ts`) e a chave de cada sequência (`stream-key.ts`) | 4 e 6c |
| `events/` | A lista de eventos (`event-queue.ts`) | 4 |
| `replication/` | `simulateReplication` (`simulate-replication.ts`; desde o 8, dividido em `startReplication`, `advanceBefore`, `advanceThrough` e `finishReplication`), `chooseInput` (`choose-input.ts`), os tipos do resultado (`replication-result.ts`) e das opções (`run-options.ts`); do sub-plano 5, por conceito: o estado da replicação (`run-state.ts`), processamento, falha e reparo (`stations.ts`), esteira (`conveyors.ts`), movimento das peças (`move-parts.ts`), roteamento (`routing.ts`), sequência de um elemento (`stream-of.ts`), linha travada (`deadlock.ts`), indicadores e estado final (`summarize-replication.ts`); do sub-plano 6b, a fotografia das estatísticas no corte (`statistics-snapshot.ts`); do sub-plano 6c, os tipos do estado salvo (`saved-state.ts`), o salvamento (`save-replication.ts`) e a restauração (`restore-run.ts`); do sub-plano 8, `takeRecordedEvents` (`run-state.ts`) e `describeStateAt` (`summarize-replication.ts`) | 4, 5, 6b, 6c e 8 |
| `stats/` | Valor ponderado pelo tempo (`time-weighted.ts`) e séries por fatia (`series.ts`); OEE e gargalo (`oee.ts`, sub-plano 5); quantil da t (`t-quantile.ts`), média com IC (`estimate.ts`) e gargalo entre replicações (`bottleneck-summary.ts`), do sub-plano 6a; do sub-plano 7, a média simples e a ponderada (`mean-of.ts`), o MSER-5 (`mser.ts`), a série média das pilotos (`mean-series.ts`) e os cortes de cada indicador com a sugestão (`warmup-cuts.ts`) | 4, 5, 6a e 7 |
| `modes/` | A função pública `run` (`run.ts`), o resumo das replicações (`summarize-run.ts`) e os tipos do resultado (`run-result.ts`); do sub-plano 7, o laço das replicações com o `PLANT_DEADLOCK` (`simulate-replications.ts`), a função pública `suggestWarmup` (`suggest-warmup.ts`) e o tipo do resultado dela (`warmup-suggestion.ts`), e o aviso do turno (`transient-warning.ts`); do sub-plano 8, a execução passo a passo (`step-run.ts`); do sub-plano 9, a conferência do teto de fatias (`check-slice-count.ts`) | 6a, 7, 8 e 9 |
| `version.ts` | `ENGINE_VERSION`, a versão do motor | 6a |

O `src/index.ts` é a API pública: os valores `run`, `suggestWarmup`, `startStepRun` (desde o 8), `SHIFT_WIP_DEFICIT_WARNING_RATIO`, `ENGINE_VERSION`, `SimulationError` e `isSimulationError`, e os tipos que aparecem neles: o resultado (`RunResult` e as partes dele, `Estimate`, `BottleneckSummary`, os indicadores e o estado final de uma replicação, `LogEvent`, e, desde o 6c, o estado salvo, `SavedState` e as partes dele), a sugestão de aquecimento (`WarmupSuggestion`, `WarmupCuts`, `IndicatorCut` e `MeanSeriesSlice`, desde o 7), a execução passo a passo (`StepRun`, `StepRunOptions` e `StepSegment`, desde o 8), as opções (`RunOptions`, `SimulationLimits`, `SimulationLimit`, e o valor `DEFAULT_SIMULATION_LIMITS`, desde o 9) e os erros (`AnySimulationError`, `SimulationErrorCode`, `SimulationErrorDetails`, `RunIssue`, `RunIssueCode`). O resto é interno.

## Erros

- **Erro esperado:** `SimulationError<C>`, com `code` literal, `details` tipados pelo código (`SimulationErrorDetails[C]`) e `name = 'SimulationError'`. `SIMULATION_LIMIT_EXCEEDED` traz `{ limit, replication }`: `limit` é `'elementCount'`, `'durationSec'`, `'eventCount'` ou `'sliceCount'` (desde o 9), e `replication` é o número da replicação que passou da parte dela no teto de eventos, para rodá-la de novo, ou `null` nos tetos de elementos e duração, verificados na compilação, e no de fatias, verificado antes de qualquer replicação. `INVALID_PLANT` traz `{ issues }`, a lista `{ elementId?, path, code }` das [regras](../product/rules/README.md), com os códigos de execução `EMPTY_TRUNCATION`, `STREAM_COLLISION`, `MISSING_WARMUP` (regime estável sem aquecimento) e `INVALID_WARMUP` (aquecimento que, em segundos inteiros, chega à duração; RN-SIM-007) e, desde o 6c, os do estado salvo no continuar (ver "Continuar (sub-plano 6c)"). `PLANT_DEADLOCK` traz `{ deadlockedCount, replicationCount, first: { replication, tSec, elementIds } }` (RN-SIM-017). A mensagem é interna, para o log, e só leva IDs, que o esquema restringe a ASCII.
- **União por código:** `AnySimulationError` une um `SimulationError<C>` por código, e `isSimulationError(error)` (um `instanceof`) devolve esse tipo. Conferir `code` estreita `details`, então a casca do Worker posta `{ code, details }` sem *cast*. Um teste de tipo (`expectTypeOf`) prova o estreitamento.
- **Defeito:** qualquer outro erro, sem `code` (ADR-0013).
- **Teste:** em código síncrono, `catchError(fn)` devolve o erro lançado e falha se nada for lançado; `fn` tem tipo `() => void`, e a regra `no-misused-promises` do typescript-eslint recusa no lint uma função assíncrona; em código assíncrono, `await expect(promise).rejects.toMatchObject({ code })`.
- **Conferência do ADR-0013 ("Em aberto"), feita em 04/11/2026 com o Vitest 5.0.5:** `toMatchObject` e `rejects.toMatchObject` verificam o `code` de uma subclasse de `Error`, e um `code` diferente falha. Testes em `src/errors/simulation-error.spec.ts`: `toMatchObject checks the code of a simulation error`, `toMatchObject fails on a different code` e `rejects.toMatchObject checks the code of a rejected simulation error`. Pelos critérios da skill de registros, isso confirma o ADR-0013 e não pede registro novo.

## Gerador

**MRG32k3a** (L'Ecuyer 1999; L'Ecuyer et al. 2002), escrito a partir do artigo, sem código copiado do RngStreams.

- **Constantes:** m1 = 4294967087, m2 = 4294944443, a12 = 1403580, a13n = 810728, a21 = 527612, a23n = 1370589, norm = 1 / (m1 + 1). Estado inicial do pacote: 12345 nos seis valores.
- **Sequências e subsequências:** `findStreamStart(índice)` salta `índice · 2¹²⁷` passos a partir do estado do pacote, uma vez por chave, e lança `RangeError` com índice fora de 0 a 2⁶⁴ − 1; `createRandomStream(início, replicação)` salta `replicação · 2⁷⁶` passos e lança `RangeError` (defeito) com replicação negativa, que daria em silêncio a mesma subsequência da replicação 0, ou a partir de 2⁵¹ (2¹²⁷ / 2⁷⁶ subsequências por sequência), que cairia em silêncio na sequência seguinte. Os saltos usam matrizes 3 × 3 módulo m em `bigint` (`jump.ts`), só na preparação: desde o sub-plano 4, as tabelas de A^(2^k) (k de 0 a 63 para as sequências, de 0 a 50 para as subsequências, nos dois componentes) são calculadas uma vez ao carregar o módulo (`powerOfTwoTable`), e cada salto só aplica matriz × vetor para cada bit ligado do número de passos (`applyPowerTable`). **Medição** (26/11/2026, Node 24.22.2, WSL na máquina do fundador, script temporário fora do repositório): `findStreamStart` para 1000 índices levava de 222 a 376 ms (3 rodadas) e passou a levar de 30 a 158 ms (8 rodadas, mediana de cerca de 40 ms); `createRandomStream` para 1000 chaves × 30 replicações, de 489 a 617 ms para de 150 a 368 ms (mediana de cerca de 180 ms). A variação entre rodadas é grande, mas o pior depois fica abaixo do melhor antes. Os estados de 2⁶⁴ − 1 (sequência) e 2⁵¹ − 1 (replicação), gerados pelo script abaixo com esses índices no laço final, fixaram o resultado antes da troca. O `jump.spec.ts` testa a potência e o produto com módulo 7 e entradas entre 2 e 6: com 0 ou 1 nos dados, trocar `*` por `/` não muda o resultado e o mutante sobrevive.
- **Geração:** `nextUniform` usa `number`; o invariante abaixo de 2⁵³ é o único comentário do gerador além da fonte, por decisão do usuário de 05/11/2026 (comentário de invariante só quando a correção depende dele; o outro do motor é a ordem dos coeficientes em `normal.ts`, do maior grau para o menor, da qual depende o Horner). Todos os produtos ficam abaixo de 2⁵³ (o maior, a12 · s, é cerca de 6,0×10¹⁵), por isso a conta é exata e igual em qualquer motor JavaScript; só a multiplicação final por `norm` é arredondada, e é a mesma operação do pacote de referência. A saída fica estritamente em (0, 1): com p₁ ≤ p₂ soma-se m1, então p₁ = p₂ dá m1 · norm, não 0.
- **Mutantes equivalentes conhecidos:** a mensagem do `RangeError` da tabela de saltos (`applyPowerTable`, que desde o sub-plano 4 é quem recusa o índice e a replicação fora da faixa) trocada por texto vazio sobrevive, porque os testes nunca verificam mensagens; e trocar `p1 < 0` por `p1 <= 0` grava m1 em vez de 0 no estado, mas toda conta seguinte é módulo m1, onde os dois valem o mesmo; nenhum número sorteado muda.

### Dados de referência

- **Arquivo oficial:** `tests/test2RngStream.res` da [versão Apache 2.0 do RngStreams](https://github.com/umontreal-simul/RngStreams) (commit `b47f576`, lido em 04/11/2026), gerado pelo segundo caso de `tests/testRngStream.cpp`. Usados nos testes: os estados iniciais de `g1`, `g2` e `g3` (sequências 0, 1 e 2), os 5 primeiros valores de `g3` na subsequência inicial e na quarta seguinte (replicações 0 e 4) e a soma "dos 100 primeiros valores de `g3`" (53,98590159232), que na verdade são os valores 2 a 101 da sequência 2, porque o programa sorteia um valor de `g3` antes.
- **Fora dos testes,** porque a API não os expõe: o salto arbitrário de 2⁵ + 3 passos, a precisão aumentada (`IncreasedPrecis`), os valores antitéticos, a semente do pacote diferente de 12345 e o salto para trás; também as somas de 100 000 valores, que usam a precisão aumentada ou valores antitéticos.
- **Valores exatos:** o arquivo imprime 13 algarismos. Os testes comparam com igualdade exata contra o script abaixo (Python 3.10.12, inteiros de precisão arbitrária), que reproduz o arquivo nos 13 algarismos e também dá o índice alto 2⁶³ + 5 (replicações 0 e 7), conferido por um caminho independente do código do motor. Para rodar: `python3 -I mrg32k3a_reference.py`.

```python
import sys

M1, M2 = 4294967087, 4294944443
A12, A13N, A21, A23N = 1403580, 810728, 527612, 1370589
A1 = [[0, 1, 0], [0, 0, 1], [(-A13N) % M1, A12, 0]]
A2 = [[0, 1, 0], [0, 0, 1], [(-A23N) % M2, 0, A21]]


def mul(a, b, m):
    return [[sum(a[i][k] * b[k][j] for k in range(3)) % m for j in range(3)] for i in range(3)]


def power(a, e, m):
    result = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    while e:
        if e & 1:
            result = mul(result, a, m)
        a = mul(a, a, m)
        e >>= 1
    return result


def apply(a, v, m):
    return [sum(a[i][k] * v[k] for k in range(3)) % m for i in range(3)]


def state(stream, replication):
    s1 = apply(power(A1, stream * 2**127 + replication * 2**76, M1), [12345] * 3, M1)
    s2 = apply(power(A2, stream * 2**127 + replication * 2**76, M2), [12345] * 3, M2)
    return s1 + s2


def uniforms(s, count):
    s = list(s)
    out = []
    for _ in range(count):
        p1 = (A12 * s[1] - A13N * s[0]) % M1
        s[0], s[1], s[2] = s[1], s[2], p1
        p2 = (A21 * s[5] - A23N * s[3]) % M2
        s[3], s[4], s[5] = s[4], s[5], p2
        out.append(((p1 - p2) if p1 > p2 else (p1 - p2 + M1)) * (1.0 / (M1 + 1)))
    return out


for stream, replication in [(1, 0), (2, 0), (2, 4), (2**63 + 5, 0), (2**63 + 5, 7)]:
    s = state(stream, replication)
    print(stream, replication, s, [repr(u) for u in uniforms(s, 5)])
print("m1*norm", repr(M1 * (1.0 / (M1 + 1))))

total = 0.0
for u in uniforms(state(2, 0), 101)[1:]:
    total += u
print("sum of values 2..101 of stream 2", repr(total))
```

## Índice da sequência

- **Regra:** a sequência de uma chave é a de número **FNV-1a de 64 bits de `<semente>:<chave>`**, com a chave no formato `<id do elemento>:<propósito>` (decisão do usuário de 04/11/2026; o porquê está no plano do sub-plano 1). `findStreamIndex(semente, chave)` dá o número; `assignStreamIndices(semente, chaves)` dá o de cada chave de uma execução. Renomear o ID de um elemento muda os sorteios dele.
- **FNV-1a:** `fnv1a64(texto)`, um byte por caractere, multiplicação módulo 2⁶⁴ em `bigint` (`BigInt.asUintN`). Constantes da [RFC 9923](https://www.rfc-editor.org/rfc/rfc9923) (fev. 2026, o *draft* do IETF citado no plano virou RFC): base de deslocamento `0xCBF29CE484222325` e primo `0x100000001B3`.
- **Só ASCII:** cada caractere vira exatamente um byte, sem `TextEncoder` (ausente no `lib` do motor). Um caractere fora do ASCII lança `RangeError`: é defeito, porque o esquema (sub-plano 3) define o formato dos IDs.
- **Colisões:** **estimativa:** com 10⁴ chaves sem intenção, a chance de duas coincidirem é da ordem de (10⁴)² / 2⁶⁵ ≈ 3×10⁻¹². O FNV-1a não resiste a colisões fabricadas, e plantas podem ser importadas; por isso dois índices iguais, chave repetida inclusive, lançam `SimulationError('INVALID_PLANT')`, um erro da entrada e não defeito; a mensagem do log cita as duas chaves.
- **Dados de teste:** os seis vetores de 64 bits da seção 8.3 da RFC (`""`, `"a"` e `"foobar"`, com e sem o byte NUL final, de `FNV64svalues` e `FNV64bvalues`); o vetor com bytes fora do ASCII (`"Hello!\x01\xFF\xED"`) fica de fora, porque a função os recusa. Os demais literais (o caractere `\x7f` e as chaves `42:m1:cycle` e `42:m1:failure`) vêm do script abaixo, que reproduz antes os seis vetores da RFC. Para rodar: `python3 -I fnv_reference.py`.
- **Mutantes equivalentes conhecidos:** as mensagens do `RangeError` e do `SimulationError` trocadas por texto vazio sobrevivem, porque os testes nunca verificam mensagens.

```python
OFFSET_BASIS = 0xCBF29CE484222325
PRIME = 0x00000100000001B3


def fnv1a64(data: bytes) -> int:
    h = OFFSET_BASIS
    for octet in data:
        h ^= octet
        h = (h * PRIME) % 2**64
    return h


rfc = {b"": 0xcbf29ce484222325, b"a": 0xaf63dc4c8601ec8c, b"foobar": 0x85944171f73967e8,
       b"\0": 0xaf63bd4c8601b7df, b"a\0": 0x089be207b544f1e4, b"foobar\0": 0x34531ca7168b8f38}
assert all(fnv1a64(k) == v for k, v in rfc.items()), "RFC 9923 vectors"
for text in ["\x7f", "42:m1:cycle", "42:m1:failure"]:
    print(repr(text), fnv1a64(text.encode("ascii")))
```

## Distribuições

Método da inversão: cada amostra é a inversa da função de distribuição aplicada a **um único** número uniforme (ADR-0011, item 6), o que mantém o pareamento dos números aleatórios comuns entre cenários (RN-SIM-010).

- **Tipo interno:** `Variability`, com `kind` e tempos em segundos: `fixed` (`valueSec`), `exponential` (`meanSec`), `triangular` (`minSec`, `modeSec`, `maxSec`), `truncatedNormal` (`meanSec`, `standardDeviationSec`, `minSec`, `maxSec`, com `maxSec` podendo ser `Infinity`). O esquema da planta (sub-plano 3) tem outro formato; a compilação (sub-plano 4) converte um no outro.
- **`drawTimeSec(variabilidade, sequência)`:** `switch` exaustivo sobre `kind`, sem `default`. A fixa **não consome** número aleatório; as demais consomem exatamente um. Os testes conferem o estado da sequência depois do sorteio.
- **Exponencial:** `−média · ln(1 − u)`, com o `log` próprio de `src/math/` (ADR-0014), igual em todo motor JavaScript. Os testes da inversa usam `toBeCloseTo` com 12 casas, escritos antes da troca, quando ela usava `Math.log`.
- **Triangular:** fórmula fechada por partes, `mín + √(u · (máx − mín) · (moda − mín))` até u = (moda − mín) / (máx − mín), e `máx − √((1 − u) · (máx − mín) · (máx − moda))` acima. Só usa `Math.sqrt`, que a especificação manda arredondar corretamente: o resultado é igual em todo motor, e os testes da inversa comparam com igualdade exata, com valores de u e parâmetros escolhidos para dar raízes exatas, inclusive a moda nos dois extremos.
- **Mutante equivalente na prática:** trocar `u <=` por `u <` na triangular. Na fronteira os dois ramos dão a moda em aritmética exata; só o arredondamento poderia separá-los, e só com u exatamente igual à fração da moda.

### Momentos

Com a sequência 0, replicação 0 e 10⁵ amostras, a média e a variância amostrais (divisor n − 1) ficam dentro do intervalo de confiança de 95% dos valores teóricos ([simulation.md](../product/simulation.md); ADR-0009). Os limites estão nos testes como literais: valor teórico ± 1,96 erros-padrão, arredondados para fora.

| Distribuição | Média teórica | Limites da média | Variância teórica | Limites da variância | Média e variância obtidas (z) |
| --- | --- | --- | --- | --- | --- |
| Exponencial, média 30 | 30 | 29,814 a 30,186 | 900 | 884,22 a 915,78 | 29,9346 (−0,69); 896,40 (−0,45) |
| Triangular (20, 25, 35) | 80/3 | 26,6473 a 26,686 | 175/18 | 9,6509 a 9,7936 | 26,6624 (−0,43); 9,6689 (−1,47) |

- **Erro-padrão da média:** √(σ² / n).
- **Erro-padrão da variância:** √((μ₄ − σ⁴) / n), a aproximação de amostra grande; μ₄ é o 4º momento central. **Cálculo próprio:** exponencial, μ₄ = 9θ⁴ (conferido por integração numérica: 8,9999999998·θ⁴); triangular (20, 25, 35), μ₄ = 6125/27, isto é 12/5·σ⁴ (curtose em excesso −3/5), por integração exata da densidade por partes com frações.
- **Script:** acrescentado ao script do gerador (seção "Gerador"), no lugar do laço final; reproduz a tabela acima.

```python
import math
from fractions import Fraction as F


def poly_int(coeffs, lo, hi):
    return sum(c * (hi ** (k + 1) - lo ** (k + 1)) / (k + 1) for k, c in enumerate(coeffs))


def poly_mul(p, q):
    r = [F(0)] * (len(p) + len(q) - 1)
    for i, x in enumerate(p):
        for j, y in enumerate(q):
            r[i + j] += x * y
    return r


def tri_central(a, b, c, k, mean):
    a, b, c = F(a), F(b), F(c)
    left = [-2 * a / ((c - a) * (b - a)), 2 / ((c - a) * (b - a))]
    right = [2 * c / ((c - a) * (c - b)), -2 / ((c - a) * (c - b))]
    dev = [F(1)]
    for _ in range(k):
        dev = poly_mul(dev, [-mean, F(1)])
    return poly_int(poly_mul(dev, left), a, b) + poly_int(poly_mul(dev, right), b, c)


a, b, c = 20, 25, 35
mean = tri_central(a, b, c, 1, F(0))
var = tri_central(a, b, c, 2, mean)
mu4 = tri_central(a, b, c, 4, mean)
print("triangular", mean, var, mu4, mu4 / var**2)


def inv_exp(u):
    return -30.0 * math.log(1.0 - u)


def inv_tri(u):
    if u <= (b - a) / (c - a):
        return a + math.sqrt(u * (c - a) * (b - a))
    return c - math.sqrt((1 - u) * (c - a) * (c - b))


n = 100_000
us = uniforms(state(0, 0), n)
for name, f, m, v, m4 in [("exp", inv_exp, 30.0, 900.0, 9 * 30.0**4),
                          ("tri", inv_tri, float(mean), float(var), float(mu4))]:
    xs = [f(u) for u in us]
    sm = sum(xs) / n
    sv = sum((x - sm) ** 2 for x in xs) / (n - 1)
    se_m, se_v = math.sqrt(v / n), math.sqrt((m4 - v * v) / n)
    print(name, sm, (sm - m) / se_m, m - 1.96 * se_m, m + 1.96 * se_m,
          sv, (sv - v) / se_v, v - 1.96 * se_v, v + 1.96 * se_v)
```

### Normal truncada

`truncatedNormalQuantile(u, média, desvio, mínimo, máximo)`, com `maxSec` podendo ser `Infinity`. Com o intervalo padronizado [a, b], a = (mínimo − média)/desvio:

- **a ≥ 0** (o intervalo inteiro na média ou acima dela): trabalha com a cauda superior, p = Q(a) − u·(Q(a) − Q(b)) e z = −Φ⁻¹(p). Assim, um intervalo longe na cauda não perde os algarismos que 1 − Φ perderia. O plano dizia "acima de 0"; a = 0 entrou no mesmo ramo sem custo (o teste com u = 0,999999999 cobre o caso).
- **Limite de precisão conhecido (medido):** no outro ramo, com u perto de 1, p fica perto de 1 e 1 − p perde algarismos. Com o maior uniforme do gerador (1 − 2,3×10⁻¹⁰), o erro é de 1,5×10⁻¹⁰ desvios-padrão no caso realista (média 30, desvio 5, mínimo 0) e chega a 7,3×10⁻⁸ quando o intervalo começa logo abaixo da média (a = −10⁻⁹). Invisível no produto, pelo mesmo critério da decisão sobre Hart; o sub-plano 4 reavalia, junto com guardar Φ(a) e Φ(b) na compilação, se um terceiro ramo (escolher a cauda pelo lado em que p < 0,5) vale o código.
- **Senão:** p = Φ(a) + u·(Φ(b) − Φ(a)) e z = Φ⁻¹(p). Os dois ramos são crescentes em u.
- **Resultado** = média + desvio·z, **limitado a [mínimo, máximo]**: o arredondamento nunca põe um tempo fora do intervalo. **Probabilidade zero em dupla precisão** (por exemplo [40, 41] ou [40, ∞) desvios; o Hart dá 0 a partir de 37): a área calculada é 0 e a função devolve a **borda mais próxima da média** (o mínimo no ramo da cauda superior, o máximo no outro), que é onde a massa de uma normal cortada longe na cauda se concentra. Antes da revisão final, o ±∞ do Φ⁻¹ ia para o limite: [40, 41] dava 41, a borda errada, e [40, ∞) dava `Infinity`, um tempo infinito no laço de eventos (corrigido em 06/11/2026, com teste). Desde o sub-plano 4, a compilação recusa esse caso com `INVALID_PLANT` (`EMPTY_TRUNCATION`), por `truncationMass(média, desvio, mínimo, máximo)`, a área que o sorteio reescala, com as mesmas funções (`normalSurvival`, `normalCdf`) e o mesmo ramo (`a ≥ 0`) do sorteio, para as duas contas não divergirem se o Hart for trocado. O sorteio não chama `truncationMass`: calcularia Φ três vezes em vez de duas.

### Φ⁻¹: AS 241 (Wichura 1988)

- `normalQuantile(p)`, o PPND16, com as três regiões do artigo (|q| ≤ 0,425; r ≤ 5; r > 5). Escrito a partir do artigo ([PDF](https://csg.sph.umich.edu/abecasis/gas_power_calculator/algorithm-as-241-the-percentage-points-of-the-normal-distribution.pdf)).
- **Coeficientes:** os 52 do artigo, conferidos pelas três somas de conferência (*hash sums*) que o próprio artigo imprime. No código, cada coeficiente é o menor decimal que dá o mesmo `double` que o valor de 20 algarismos do artigo, porque o lint (`no-loss-of-precision`) recusa literais com mais algarismos do que um `double` guarda; a equivalência foi conferida coeficiente a coeficiente por script.
- **Fora de (0, 1):** p ≤ 0 dá −∞ e p ≥ 1 dá +∞, os limites matemáticos. O artigo devolve 0 com um indicador de falha; aqui, ±∞ é o limite matemático; a normal truncada não chega a chamar Φ⁻¹ com área 0 (devolve a borda antes).
- **Testes:** os três dados de teste do artigo (z₀,₂₅, z₀,₀₀₁ e z₁₀⁻²⁰; o literal de z₁₀⁻²⁰ é −9,262340089798409, o mesmo `double` que o −9,262 340 089 798 408 impresso) e pontos nas três regiões e perto de 0 e de 1 (10⁻¹⁰ e 1 − 10⁻¹⁰), contra o `statistics.NormalDist().inv_cdf` do Python 3.10.12, que implementa o mesmo AS 241: as duas implementações deram resultados bit a bit iguais em ~1300 pontos de 10⁻²⁹⁹ a 1 − 10⁻¹⁵. Tolerância: 13 casas.
- Dois dos três dados do artigo diferem do resultado em `double` no último algarismo (≈ 3×10⁻¹⁶): o artigo foi calculado num IBM 3081, em base 16. Fica dentro dos "about 16 figures" que ele declara.

### Φ e Q: Hart (1968), na forma de West (2005)

- `normalCdf(x)` e `normalSurvival(x)` = Φ(−x), pelo algoritmo da Figura 2 de West, ["Better approximations to cumulative normal functions"](https://s2.smu.edu/~aleskovs/emis/sqc2/accuratecumnorm.pdf): função racional para |x| < 7,07106781186547, fração contínua com 4 termos acima, e 0 para |x| > 37. A cauda é sempre calculada direto (Φ para x ≤ 0, Q para x ≥ 0), sem 1 − Φ.
- **Precisão medida (fato):** West afirma "accurate to double precision throughout the real line", mas isso só vale para o erro **absoluto**. O erro **relativo**, medido em `double` contra Q com 100 algarismos (conferido contra Φ(−1) conhecido e contra o `erfc` da glibc), é:

| \|x\| | Erro relativo de Φ(−\|x\|) |
| --- | --- |
| até 3 | ≤ 1,5×10⁻¹⁴ |
| 4 | 1,2×10⁻¹³ |
| 5 | 4,6×10⁻¹¹ |
| 7 | 2,6×10⁻⁹ |
| 8 | 8,7×10⁻⁹ (o pior) |
| 10 | 3,2×10⁻⁹ |
| 37 | 9,2×10⁻¹⁴ |

  Marsaglia (2004) chega à mesma conclusão sobre Hart ("would taper off to about 9 digits at x = 12").
- **Efeito no produto: nenhum visível.** Numa normal truncada com o intervalo inteiro em [8, 9] desvios, o tempo sorteado erra ~10⁻⁹ desvios-padrão (medido); perto da média, ~10⁻¹⁶. Com o caso realista (por exemplo, média 30 s, desvio 1 s, mínimo 0), o corte fica em −30 desvios e o erro some.
- **Decisão do usuário (05/11/2026):** manter Hart, publicado e simples, em vez de uma combinação própria mais precisa. A alternativa estudada (Marsaglia 2004 para |x| < 5 e a fração contínua de Laplace com 40 termos acima, erro relativo ≤ 3,7×10⁻¹⁴ medido) está em [Precisão da função de distribuição da normal](../research/precisao-da-normal.md), para o dia em que o motor precisar de Φ na cauda com erro relativo pequeno (por exemplo, um p-valor extremo).
- **Tolerâncias dos testes** (das medições, com folga): 10⁻¹³ até |x| = 3, 10⁻¹² em 4, 10⁻¹⁰ em 5 e 2×10⁻⁸ de 8 a 10 (erro relativo, pelo auxiliar `relativeError`); 10⁻¹² em 37; Φ(−37,5) = 0, o corte publicado (o valor verdadeiro é 4,6×10⁻³⁰⁸). Normal truncada: 14 casas onde a cauda superior é calculada direto ([−1, 1], [0, ∞) com u = 0,5 e com u = 0,999999999, este a 6,1 desvios) e 8 casas nos intervalos inteiros longe na cauda ([8, 9], [9, 10], [−9, −8]), onde o erro relativo de Hart pesa.

### Momentos da normal truncada

Normal com média 10 e desvio 1, truncada em [9, 11] (a padrão em [−1, 1]), sequência 0, replicação 0, 10⁵ amostras: média 9,99951 (z = −0,29) e variância 0,28984 (z = −1,44), dentro do IC de 95%. **Cálculo próprio:** variância 1 − 2φ(1)/(Φ(1) − Φ(−1)) = 0,291125094772793 e 4º momento central 3·variância − 2φ(1)/(Φ(1) − Φ(−1)) = 0,164500379091173 (por integração por partes; conferido por integração numérica, 0,164500379091170). Limites nos testes: média de 9,99665 a 10,00335; variância de 0,28937 a 0,29288.

### Funções matemáticas usadas

| Função | Onde | Igual em todo motor? |
| --- | --- | --- |
| `Math.sqrt` | triangular; AS 241 (caudas) | Sim: a especificação exige arredondamento correto |
| `log` (`src/math/log.ts`) | exponencial; AS 241 (caudas) | Sim: port do fdlibm só com as quatro operações (ADR-0014) |
| `exp` (`src/math/exp.ts`) | Hart (Φ e Q) | Sim: port do fdlibm só com as quatro operações (ADR-0014) |

Até o sub-plano 2 eram `Math.log` e `Math.exp`, que dão bits diferentes por navegador ([medição](../research/precisao-de-log-e-exp.md)). A troca não mudou nenhum valor esperado dos testes nem os exemplos dos JSDoc: nesses casos, o `Math.log` do Node 24 já era o fdlibm, e o `Math.exp` só difere dele em `exp(1)`. O lint do motor recusa as funções aproximadas de `Math` e `**` sobre `number` (ver "`log` e `exp` próprios"); o `2 ** 51` do gerador virou `Number(2n ** 51n)`, uma potência de `bigint`, exata.

### Mutantes equivalentes da normal

- No `evaluatePolynomial`, trocar `+ coefficient` por `- coefficient` inverte o sinal de todo polinômio; numerador e denominador passam pela mesma função, e a razão não muda.
- Fronteiras em que os dois lados dão o mesmo resultado ou valem igualmente: |q| = 0,425 e r = 5 no AS 241; x = 7,07106781186547 no Hart; `x >= 0` em Φ (em 0 os dois lados dão 0,5).
- `q <= 0` nos dois lugares do ramo das caudas do AS 241: ali |q| > 0,425, então q nunca é 0.

### Script de referência da normal

Gera todos os literais dos testes da normal, inclusive Q (pela simetria Q(x) = Φ(−x)) e a linha [−9, −8] da truncada (Python 3.10.12, `decimal` com 100 algarismos; Q por série até |x| = 5 e pela fração contínua de Laplace, Abramowitz e Stegun 26.2.14, acima). Para rodar: `python3 -I normal_reference.py`.

```python
import math
from decimal import Decimal as D, getcontext
from statistics import NormalDist

getcontext().prec = 100
PI = D("3.141592653589793238462643383279502884197169399375105820974944592307816406286208998628034825342117068")

# Wichura (1988): the article's hash sums check the transcription of the coefficients in normal.ts
AB = "3.3871328727963666080 1.3314166789178437745 1.9715909503065514427 1.3731693765509461125 4.5921953931549871457 6.7265770927008700853 3.3430575583588128105 2.5090809287301226727 4.2313330701600911252 6.8718700749205790830 5.3941960214247511077 2.1213794301586595867 3.9307895800092710610 2.8729085735721942674 5.2264952788528545610"
CD = "1.42343711074968357734 4.63033784615654529590 5.76949722146069140550 3.64784832476320460504 1.27045825245236838258 2.41780725177450611770 2.27238449892691845833 7.74545014278341407640 2.05319162663775882187 1.67638483018380384940 6.89767334985100004550 1.48103976427480074590 1.51986665636164571966 5.47593808499534494600 1.05075007164441684324"
EF = "6.65790464350110377720 5.46378491116411436990 1.78482653991729133580 2.96560571828504891230 2.65321895265761230930 1.24266094738807843860 2.71155556874348757815 2.01033439929228813265 5.99832206555887937690 1.36929880922735805310 1.48753612908506148525 7.86869131145613259100 1.84631831751005468180 1.42151175831644588870 2.04426310338993978564"
for name, mantissas, printed in [("AB", AB, "55.8831928806149014439"), ("CD", CD, "49.33206503301610289036"), ("EF", EF, "47.52583317549289671629")]:
    print("hash", name, sum(D(m) for m in mantissas.split()) == D(printed))


def density(x):
    return (-(x * x) / 2).exp() / (2 * PI).sqrt()


def upper(x):  # Q(x) at 100 digits: erf series for |x| < 5, Laplace continued fraction (A&S 26.2.14) beyond
    x = D(x)
    if x <= -5:
        return 1 - upper(-x)
    if x >= 5:
        acc = x
        for k in range(3000, 0, -1):
            acc = x + D(k) / acc
        return density(x) / acc
    z, term, total, n = x / D(2).sqrt(), None, None, 0
    term = total = z
    while abs(term) > D(10) ** -110:
        n += 1
        term = term * (-z * z) / n
        total += term / (2 * n + 1)
    return (1 - 2 / PI.sqrt() * total) / 2


def lower(x):
    return upper(-D(x))


def inverse(target, from_above):  # Newton at 100 digits: Q(z) = target or Phi(z) = target
    t = D(target)
    z = D(-NormalDist().inv_cdf(float(t)) if from_above else NormalDist().inv_cdf(float(t)))
    for _ in range(8):
        step = ((upper(z) if from_above else lower(z)) - t) / density(z)
        z = z + step if from_above else z - step
    return z


def truncated(u, a, b):  # standard normal truncated to [a, b], at the uniform u
    u = D(u)
    if a >= 0:
        qa, qb = upper(a), (upper(b) if b != math.inf else D(0))
        return inverse(qa - u * (qa - qb), True)
    pa, pb = lower(a), (lower(b) if b != math.inf else D(1))
    return inverse(pa + u * (pb - pa), False)


print("quantiles", [repr(NormalDist().inv_cdf(p)) for p in (0.975, 1e-10, 1 - 1e-10)])
print("Phi", ["%.17g" % float(lower(x)) for x in (-37, -10, -8, -5, -4, -3, -1, 1, 3)])
print("Q", ["%.17g" % float(upper(x)) for x in (1, 4, 8, 10)])
print("truncated", ["%.17g" % float(truncated(u, a, b)) for u, a, b in
                    [(0.3, -1, 1), (0.5, 0, math.inf), (0.999999999, 0, math.inf), (0.5, 8, 9), (0.1, 8, 9), (0.5, 9, 10), (0.5, -9, -8)]])
print("one draw, mean 30, sd 5, [0, 40], u = 0.7285097861965271:", "%.17g" % float(30 + 5 * truncated(0.7285097861965271, -6, 2)))
mass = lower(1) - lower(-1)
var = 1 - 2 * density(D(1)) / mass
print("[-1, 1]: variance", "%.15g" % float(var))
mu4 = 3 * var - 2 * density(D(1)) / mass
print("[-1, 1]: fourth central moment", "%.15g" % float(mu4), "(Simpson gave 0.164500379091170)")
n = 100_000
se_mean, se_var = (float(var) / n) ** 0.5, ((float(mu4) - float(var) ** 2) / n) ** 0.5
print("bounds: mean 10 +-", 1.96 * se_mean, "variance", float(var) - 1.96 * se_var, float(var) + 1.96 * se_var)
```

## Compilação da planta (sub-plano 4)

`compilePlant(plant, scenarioId, options)` recebe uma planta já aceita pelo `validatePlant` (o motor não revalida) e devolve `CompiledPlant { durationSec, elements }` (a forma de hoje, com o relógio absoluto e o estado salvo, está em "Continuar (sub-plano 6c)"), nesta ordem:

1. **Teto de elementos:** mais elementos que `limits.elementCount` → `SIMULATION_LIMIT_EXCEEDED` (`limit: 'elementCount'`), antes de qualquer outra conta (UC-SIM-002, 2a).
2. **Cenário:** `scenarioId` inexistente é defeito de quem chama; o modo `continue` compila desde o sub-plano 6c (ver "Continuar (sub-plano 6c)"); o regime estável sem aquecimento (`warmupMin` nulo) → `INVALID_PLANT` com `MISSING_WARMUP` (RN-SIM-007).
3. **Cenário aplicado** pelo `applyScenario` do esquema, importado de `@takt/plant-schema/apply-scenario` ([ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md)): cada sobreposição troca o valor inteiro do campo, sem mesclagem, o que fecha a poluição de protótipo (ADR-0008). Teste de defesa em profundidade: uma sobreposição com `__proto__` (montada por `withUncheckedOverride`, porque o modo estrito do esquema recusa a chave) não muda o `Object.prototype`.
4. **Duração em segundos inteiros:** `Math.round(durationH × 3600)`, porque o produto nem sempre é exato (1,1 h dá 3960,0000000000005 s, e um evento em 3960 s aconteceria contra a RN-SIM-018); o esquema exige pelo menos 1 minuto, então a duração nunca arredonda para 0. **Teto de duração:** acima de `limits.durationSec` → `SIMULATION_LIMIT_EXCEEDED` (`limit: 'durationSec'`). **Aquecimento em segundos inteiros:** `warmupSec = Math.round(warmupMin × 60)`, 0 no turno. O esquema compara `warmupMin / 60 < durationH` sem arredondar, então um aquecimento logo abaixo da duração pode arredondar até ela (59,995 min numa hora dá 3600 s): `warmupSec >= durationSec` → `INVALID_PLANT` com `INVALID_WARMUP`.
5. **Normais truncadas sem probabilidade:** um `EMPTY_TRUNCATION` por distribuição, todos num só `INVALID_PLANT`. O caminho é o do documento do usuário, como no `validatePlant`: a sobreposição do cenário quando é ela que traz a distribuição (`['scenarios', i, 'overrides', k, 'value']`), senão o parâmetro do elemento (`['elements', 1, 'params', 'cycle']`).
6. **Sequências:** chaves `<id>:interarrival` (fonte) e `<id>:cycle` (estação), com a semente do cenário; colisão → `INVALID_PLANT` com `STREAM_COLLISION`.
7. **Elementos**, na ordem do documento, discriminados por `kind`: `source` (`interarrival`, `queueCapacity`, `streamStart`, `outputIndex`), `station` (`cycle`, `streamStart`, `inputIndices`, `outputIndex`), `buffer` (`capacity`, `inputIndices`, `outputIndex`) e `sink` (`inputIndices`). As entradas ficam na ordem das conexões no documento. `TimeDistribution` vira `Variability` por `toVariability` (`dist` → `kind`; `maxSec: null` → `Infinity`).

Desde o sub-plano 5, a compilação aceita toda a planta v1; o que mudou está em "Compilação de toda a planta (sub-plano 5)".

## Lista de eventos (sub-plano 4)

`events/event-queue.ts`: um *heap* binário indexado sobre **posições fixas**, uma por evento possível (a próxima chegada de cada fonte e o fim de processamento de cada estação), em vetores tipados (`Float64Array` de tempos e de ordem de agendamento, `Uint8Array` de prioridades, `Int32Array` do *heap* e das posições). Nenhum objeto é criado por evento (guia, seção 7).

- **Ordem** (ADR-0011, item 3; RN-SIM-018): tempo; depois o tipo (`finishProcessing` antes de `arrival`); depois a ordem de agendamento.
- `scheduleSlot(fila, posição, t)` lança **defeito** com tempo não finito (a guarda única contra um sorteio infinito, pendência do sub-plano 1), com posição já agendada (reagendar é do sub-plano 5, que adia o fim de processamento durante o reparo) ou fora da lista. `takeNextSlot` devolve −1 com a lista vazia; `slotTimeSec` lê o tempo de uma posição, que continua lá depois de tirada.
- **Propriedade:** para 200 conjuntos de eventos gerados (tempos inteiros de 0 a 100, para forçar empates), a lista devolve cada evento uma vez, na ordem de uma ordenação estável por (tempo, tipo), o oráculo `sortSlotsByEventOrder`.

## Uma replicação (sub-plano 4)

`simulateReplication(plantaCompilada, replicação, opções)` roda uma replicação sobre [0, T), no turno ou no regime estável (desde o 6c, sobre [T0, T0 + D) no relógio absoluto; ver "Continuar (sub-plano 6c)"), e devolve `{ replication, indicators, series, finalState, log }`.

- **Laço, por instante:** enquanto o próximo evento (`nextEventTimeSec`, `Infinity` com a lista vazia) vem antes de T, processa **todos** os eventos daquele instante (fins de processamento, depois chegadas, depois a ordem de agendamento), só então as peças andam, e só então cada fila de fonte acima da capacidade perde a chegada mais nova. Assim, peças que ficam disponíveis no mesmo instante por eventos diferentes empatam de verdade e a ordem das conexões decide (RN-SIM-018), mesmo com a estação livre; antes da revisão de código, as peças andavam depois de cada evento, e a peça do evento agendado antes ganhava. Um fim de processamento agendado durante o movimento para o mesmo instante (ciclo 0) forma um novo lote no mesmo t. Um evento exatamente em T não acontece, então uma saída em T não conta. Cada evento processado soma 1 e, passando de `limits.eventCount`, lança `SIMULATION_LIMIT_EXCEEDED` (`limit: 'eventCount'`). Desde o sub-plano 9, o `limits.eventCount` que a replicação recebe já é a parte dela no teto da chamada (ver "Tetos medidos").
- **Chegada:** agenda a próxima em t + sorteio; a primeira vem depois do primeiro intervalo, não em 0 (RN-SIM-018). A peça recebe o próximo número, a partir de 1, perdida ou não (o que liga `arrive` e `lose` no log), e entra na fila da fonte; depois do movimento do instante, se a fila ficou acima da capacidade, a última sai e conta como perdida (RN-SIM-013). Com fila 0, a chegada passa direto se o destino tem vaga naquele instante.
- **Fim de processamento:** a estação fica com a peça pronta, disponível desde t. Se o destino não tem vaga, ela fica bloqueada (bloqueio depois do serviço, RN-SIM-014).
- **As peças andam:** os elementos com vaga (estação vazia, buffer abaixo da capacidade, expedição sempre), **na ordem do documento**, puxam de uma entrada; a varredura se repete até uma passada inteira não mover nada. A estação que recebe começa a processar e agenda o fim em t + sorteio. Uma estação pode ficar "bloqueada por 0 s" dentro de um instante: soma 0 s aos estados e aparece no log só como `finish` seguido de `move` no mesmo t.
- **De onde se puxa** (RN-SIM-014 e 018): `chooseInput(entradas, disponívelDesde)` escolhe a entrada cuja peça espera há mais tempo (menor instante de disponibilidade: entrada na fila da fonte ou no buffer, ou fim de processamento numa estação bloqueada), com empate pela ordem das conexões; −1 quando nenhuma tem peça. Lê vetores do estado, sem montar lista de candidatas.
- **Sequências:** `createRandomStream(início, replicação)` por chave; a fixa não consome número.
- **Log** só com `recordLog: true`; senão `log: null`. Eventos: `arrive`, `lose`, `move`, `start`, `finish`, com `tSec` e o número da peça.
- **Estado final:** as peças na linha (elemento e chegada), cada estação (`busy` com o tempo que falta, `blocked` ou `starved`) e a próxima chegada de cada fonte, na ordem do documento e, dentro de cada elemento, na ordem da fila.
- **Divisão (sub-plano 8):** o laço é `startReplication`, `advanceBefore` até T e `finishReplication`, para que o passo a passo use as mesmas partes (ver "Passo a passo (sub-plano 8)"); o resultado não mudou.

## Indicadores e séries (sub-plano 4)

Sobre a janela [corte, T), de comprimento T − corte: o turno inteiro [0, T) no modo turno e [aquecimento, T) no regime estável (RN-SIM-008; ver "Janela depois do aquecimento", abaixo):

| Indicador | Definição |
| --- | --- |
| `throughputPerHour` | Saídas nas expedições × 3600 ÷ janela. Igual em matemática a saídas ÷ (janela ÷ 3600), mas 300 ÷ 3600 não é exato em dupla precisão, e a planta de 300 s daria um vizinho de 60 |
| `wipAverage` | Peças nas filas das fontes, nos buffers e nas estações (inclusive bloqueadas), média ponderada pelo tempo (RN-SIM-013) |
| `leadTimeAverageSec` | Da chegada à fonte até a expedição, média das peças que saíram na janela; a que chegou antes do corte conta o tempo inteiro desde a chegada. `null` quando nenhuma saiu. As que ficam na linha não contam (o fim corta o tempo delas) |
| `arrivalCount`, `lostArrivalCount`, `exitCount` | Chegadas (perdidas inclusive), perdidas e saídas; `sources` dá chegadas e perdidas por fonte |
| `stations` | Por estação, `busyRatio` (a utilização), `blockedRatio` e `starvedRatio`: três valores 0 ou 1 ponderados pelo tempo, que somam 1 |

- **Média ponderada pelo tempo** (`stats/time-weighted.ts`): o valor guarda desde quando vale e a área acumulada; cada mudança soma valor × duração (`timeWeightedArea` lê a área até um instante); a média da janela é (área até T − área até o corte) ÷ janela. As áreas de durações inteiras são somas exatas, e os testes comparam as razões com igualdade (por exemplo `110 / 300`).
- **Janela depois do aquecimento** (`replication/statistics-snapshot.ts`, sub-plano 6b): `takeStatisticsSnapshot(run, corte)` (o corte é `startSec + warmupSec` desde o 6c) guarda as áreas (WIP e os quatro estados de cada elemento) e os contadores (saídas, soma dos lead times, refugo, retrabalho e, por elemento, chegadas, perdidas, fins e defeitos) antes do primeiro instante com t ≥ corte, ou depois do laço quando nenhum evento chega ao corte. Cada indicador é o total em T menos a fotografia, sobre a janela; um evento exatamente no corte conta na janela. O laço, o log, as séries e o estado final não mudam, e o contador de eventos não é zerado: o teto de eventos conta o aquecimento. No turno a fotografia é em 0, toda zero, e x − 0 = x deixa o resultado igual bit a bit: com a fotografia e ainda sem o campo `warmupSec` no resultado, o resultado fixo da 0.1.0 continuou passando.
- **Séries** (`stats/series.ts`): fatias de 60 s (`SERIES_SLICE_SEC`) desde o início da execução (0 no turno e no regime estável; T0 no continuar, desde o 6c), a última menor quando T não é múltiplo de 60, cada uma com `startSec`, `endSec`, `exitCount`, `wipAverage` (área do WIP dividida entre as fatias, sobre o comprimento da própria fatia) e `leadTimeAverageSec` das peças que saíram nela, `null` sem saída ([ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md)). Uma saída em t pertence à fatia que contém t.
- **Lei de Little em janela finita (Little 2011, LL.2):** a soma, peça a peça, de min(saída, T) − chegada sobre as chegadas aceitas é igual à área do WIP (`wipAverage × T`, no turno). O auxiliar `sumTimeInWindowSec(log, saídas, de, até)` calcula a soma pelo log, para cada peça aceita max(0, min(saída, até) − max(chegada, de)), com as expedições e os refugos como saídas; o teste unitário (fonte exponencial de 60 s, duas estações e um buffer, 8 h, semente 42) e a propriedade sobre 100 linhas geradas exigem erro relativo menor que 10⁻⁹.

## Testes do sub-plano 4

- **Plantas de referência** com tempos fixos, valores calculados à mão (`simulate-replication.spec.ts`): a fonte que perde chegadas com a fila cheia (21 perdas, saídas em 60, 110, 160, 210 e 260 s, vazão 60/h, WIP 2,8, lead time 114 s); fila 0; estação bloqueada por outra e por um buffer cheio; junção de duas fontes, com e sem empate; cada regra da RN-SIM-018.
- **Linha em série** com tempos fixos (pesquisa da literatura do motor, Dₙ = a + Σt + (n − 1)·max(a, t_max)): três configurações de 8 h, ligadas direto e com buffers.
- **Propriedades** (`properties.spec.ts`, fast-check 4.10.3, `seed: 42`, `numRuns: 100`, sobre `arbitraryLine`: uma ou duas fontes que se juntam numa estação, de 1 a 4 estações ou buffers, uma expedição, tempos fixos, exponenciais ou triangulares): conservação (chegadas = perdidas + saídas + peças dentro), determinismo (RN-SIM-001: duas execuções com log, `toEqual`) e LL.2.
- **RN-EDT-003:** fonte, estação e expedição com os padrões do editor rodam e entregam peças.
- **Cobertura** (26/11/2026): 100% das instruções (688/688), dos ramos (267/267) e das linhas (674/674) do motor.

## Mutação (sub-plano 4)

Rodada completa em 26/11/2026 (`pnpm nx run sim-engine:mutate`, 28 min, `concurrency: 4`; ver [workspace.md](workspace.md#testes-cobertura-e-mutação)): **92,08%** no motor (787 mortos, 38 por tempo esgotado, 71 sobreviventes), acima do corte de 80%. Ela achou lacunas que as rodadas por arquivo das tarefas não mostraram, todas fechadas no mesmo dia e conferidas por nova rodada dos arquivos:

- **`truncationMass`** só tinha testes que davam 0 ou com média 0 e desvio 1, que não separam `(mínimo − média) / desvio` de outras contas; nem a escolha do ramo pela cauda. Testes novos: média 10 e desvio 2 em [8, 12], e [8, 9] e [−9, −8] desvios com erro relativo menor que 10⁻⁷ contra Q(8) − Q(9) = 6,21983198586583×10⁻¹⁶ (100 algarismos, pela função `upper` do script da normal); no ramo errado, o cancelamento erra cerca de 7%. `truncated-normal.ts`: de 76,92% para 97,44%.
- **`compilePlant`:** nenhum teste compilava um cenário que não fosse o primeiro (teste novo com dois cenários, que confere a duração e a semente do pedido), roteamento numa fonte ou num buffer (duas linhas a mais na tabela de defeitos), nem uma normal truncada **com** probabilidade (com o mutante, toda truncada seria recusada). E a compilação calculava o índice de cada chave duas vezes; agora usa o que o `assignStreamIndices` devolve, lido por `streamIndexOf` (defeito se a chave não foi atribuída), e apagar a atribuição ou esvaziar as chaves quebra os testes. `compile-plant.ts`: de 76,19% para 86,75%, só com mensagens sobrevivendo.
- **`createRandomStream`:** a guarda da replicação fora de 0 a 2⁵¹ − 1 ficou redundante na tarefa 3 (o `applyPowerTable` já lança `RangeError` com um bit além da tabela, inclusive para negativos) e foi removida; os testes de replicação negativa e de 2⁵¹ continuam passando. `mrg32k3a.ts`: de 81,82% para 96,97%.

**Depois da revisão de código** (lote por instante, duração em segundos inteiros e caminho da sobreposição; ver "Uma replicação" e "Compilação da planta"), nova rodada de `simulate-replication.ts`, `event-queue.ts` e `compile-plant.ts`. Ela mostrou que a prioridade do tipo de evento já não muda nenhum indicador: com o instante inteiro processado antes do movimento, ela só decide a ordem no log (o fim de processamento antes da chegada, como pede o ADR-0011, item 3). Teste novo: `RN-SIM-018: at the same instant, the log shows the end of processing before the arrival`. E a busca da sobreposição só era testada com uma sobreposição; teste novo com sobreposições de outro elemento e de outro parâmetro antes da certa. Resultado: `simulate-replication.ts` 99,40%, `compile-plant.ts` 88,18% e `event-queue.ts` 90,91%, só com os equivalentes abaixo.

**Sobreviventes equivalentes dos arquivos do sub-plano 4:**

- Mensagens de erro trocadas por texto vazio (`item-at.ts`, `compile-plant.ts`, `event-queue.ts`, `simulate-replication.ts`, `jump.ts`, `stream-index.ts`): os testes nunca verificam mensagens (ADR-0013).
- `event-queue.ts`, em `comesBefore`: `timeA <= timeB` e `priorityA <= priorityB` estão dentro de um ramo em que os dois valores já são diferentes; e a ordem de agendamento com `<=` só difere de `<` com a mesma posição dos dois lados, comparação que o *heap* nunca faz.
- `compile-plant.ts`: a guarda do cenário inexistente trocada por `false` ou apagada; o `itemAt` seguinte lança o mesmo defeito, só sem a mensagem própria.
- `event-queue.ts`, em `siftDown`: `left <= queue.size` e `right < queue.size` trocado por `true`. O `siftDown` só desce a posição que saiu do fim do *heap*, então a posição `size` ainda guarda a própria posição que desce, e `comesBefore(x, x)` é falso: o laço para no mesmo lugar.
- `truncated-normal.ts`, `lower >= 0` por `lower > 0`: em a = 0 os dois ramos dão o mesmo valor matemático (Q(0) − Q(b) = Φ(b) − Φ(0)), como o `x >= 0` de Φ.

Os demais sobreviventes são os já registrados nos sub-planos 1 e 2 (gerador, normal, triangular, `log` e `exp`).

## Compilação de toda a planta (sub-plano 5)

- **Elementos novos:** `conveyor` (`transitSec = lengthM × 60 / speedMPerMin`, `spacingSec = transitSec / capacity`, `capacity`, entradas e roteamento) e `scrap` (só entradas). A estação ganha `idealCycleSec`, `defectRate`, `defectStreamStart` e `failure` (`CompiledFailure`: `timeToFailure`, `repairTime` e as duas sequências) ou `null`. `CompiledPlant` ganha `reworkLimit`, o do cenário aplicado (RN-SIM-006).
- **Roteamento compilado** (`CompiledRouting`): `single` (`toIndex`, sem regra e uma saída), `byQuality` (`goodIndex`, `reworkIndex` ou −1, `scrapIndex`), `byPercentage` (`toIndices` e `cumulativePct` na ordem de `shares`, com a sequência) e `shortestQueue` (`toIndices` na ordem das conexões). Sem regra e com mais de uma saída é defeito, que o esquema não deixa passar.
- **Sequências por chave** (RN-SIM-010): além de `<id>:interarrival` e `<id>:cycle`, `<id>:defect` em **toda** estação, `<id>:failure` e `<id>:repair` em toda estação que falha, e `<id>:routing` em todo elemento por percentual. Cada propósito tem a própria sequência, então mudar um elemento não desloca os sorteios de outro (números aleatórios comuns).
- **`EMPTY_TRUNCATION`** vale também para o tempo até a falha e o reparo, no elemento ou na sobreposição.

## Lista de eventos (sub-plano 5)

- **Seis tipos,** nesta ordem no mesmo instante: `finishProcessing`, `repair`, `failure`, `conveyorExit`, `conveyorSpace`, `arrival`. O fim antes da falha é obrigatório: a peça que termina no instante da falha conta no `finishCount` e espera desde t. Com a falha antes, o fim seria cancelado com 0 s restantes, e isso mudaria quem espera há mais tempo e, com um reparo que passa do fim do turno, o OEE. Entre os outros tipos, a ordem só muda o log.
- **`cancelSlot(fila, posição)`** tira uma posição agendada do *heap* (defeito se ela não está agendada), e a posição pode ser agendada de novo. Usos: a falha cancela o fim pendente, e a correia que para cancela o espaço na entrada.
- **Posições:** primeiro as sorteadas (`DrawnSlot`: chegada, fim, falha e reparo, cada uma com o tempo que sorteia e o início da sequência), depois as duas de cada esteira (`ConveyorSlot`: `conveyorExit` e `conveyorSpace`). `indexSlots` preenche numa passada os vetores de posição por elemento; `scheduleDrawn` agenda uma posição sorteada.

## Uma replicação (sub-plano 5)

- **Laço, por instante:** os eventos do instante (cada um soma 1 ao teto); as peças andam (`moveParts`, cada movimento também soma 1, então uma peça que vai e volta entre dois buffers no mesmo instante para em `SIMULATION_LIMIT_EXCEEDED`); as filas das fontes acima da capacidade perdem a chegada mais nova; as correias assentam (`settleConveyors`); e, se algo pode ter prendido peças, procura-se a linha travada.
- **Desfecho:** `{ outcome: 'completed', replication, indicators, series, finalState, log }` ou `{ outcome: 'deadlocked', replication, deadlock: { tSec, elementIds }, log }`, sem indicadores. O log vem só com `recordLog: true`; travada, vem até o instante da trava. O sub-plano 6 conta as travadas e lança `PLANT_DEADLOCK` uma vez.
- **Estado da estação:** `statusOf` dá `down`, `starved`, `blocked` ou `busy`, regra única usada pela falha, pelo reparo, pela linha travada e pelo estado final.
- **Log:** os eventos novos `fail`, `repair` (com `stationId`), `conveyorStop` e `conveyorStart` (com `conveyorId`); `finish` ganha `defective`.
- **Estado final:** cada estação ganha o reparo que falta e a próxima falha; cada esteira, se a correia anda, quanto de correia cada peça ainda precisa e quanto falta para a próxima entrada; cada peça, o contador de retrabalho.

### Falhas e reparos (RN-SIM-015)

- **Relógio de calendário:** a primeira falha conta desde 0, com a máquina como recém-reparada; cada reparo agenda a próxima falha a partir do fim dele. O tempo até a falha corre faminta, bloqueada ou processando.
- **Falha:** cancela o fim pendente e guarda o restante. Uma peça já terminada fica na estação: `acceptsHead` recusa a peça de uma estação em reparo, e `hasRoom` recusa a entrada. O `availableSinceSec` não muda, então, depois do reparo, a peça volta a disputar pela hora em que terminou.
- **Reparo:** devolve o estado por `statusOf`, agenda o fim em "fim do reparo + restante" e a próxima falha, e liga a procura da linha travada. Um reparo de 0 s volta ao estado anterior no mesmo instante, sem nenhuma peça andar no meio.
- O restante não passa por `Math.max(0, …)`: no mesmo instante o fim roda antes da falha, então o fim pendente vem sempre depois dela, e `a − b` com `a ≥ b` nunca é negativo em IEEE 754.

### Defeito, retrabalho e refugo (RN-SIM-004, 006 e 014)

- **Sorteio do defeito:** toda estação sorteia um uniforme da sequência `<id>:defect` em cada fim de processamento, mesmo com `defectRate` 0, sem ramo no código. A peça é defeituosa com u < `defectRate`.
- **Regra por qualidade:** a boa vai à saída boa; a defeituosa vai ao retrabalho enquanto o contador da peça está abaixo do limite e há saída de retrabalho, senão ao refugo. O contador é da peça, somado entre estações, e sobe no envio ao retrabalho, qualquer que seja o elemento de destino (estação, buffer ou esteira).
- **Peça retrabalhada:** toda peça com contador acima de 0. No empate de quem espera há mais tempo, ela é puxada primeiro, em todo elemento por onde passar depois (`chooseInput` recebe o predicado `headReworkedAt`).
- **Refugo:** a peça que entra sai da linha e soma em `scrapCount`, não em `exitCount` nem na vazão.

### Roteamento (RN-SIM-005 e 019)

- **Quando a peça escolhe:** quando fica pronta para sair do elemento: na estação, no fim do processamento; na fonte e no buffer, quando chega à frente da fila; na esteira, quando chega ao fim. Uma vez por passagem (`decideDestination`).
- **Percentual:** o destino é o primeiro `i` de `shares` com 100·u < soma acumulada até `i` (`pickShare`). A peça **espera** o destino sorteado, mesmo com outro livre, para que os percentuais valham.
- **Fila mais curta:** decidida na hora de andar (`SHORTEST_QUEUE`), entre os destinos com vaga naquele instante, pelo menor número de peças guardadas (buffer: as peças; estação: 0 ou 1, contando a bloqueada; esteira: as peças na correia; expedição e refugo: 0); empate pela ordem das conexões (`chooseShortestQueue`).
- **Fonte com fila 0 e regra por percentual:** a chegada sorteia o destino ao chegar à frente da fila, antes de saber se fica. Se ela se perde, o sorteio já foi gasto. É determinístico e só acontece com fila 0.

### Esteira (RN-SIM-016)

- **Relógio de correia:** os segundos em que a correia andou. Lido em t, é `beltSec + (t − beltSinceSec)` com a correia andando, senão `beltSec`. Cada peça guarda a leitura ao entrar e chega ao fim quando a correia andou `transitSec` desde então. A entrada exige menos de `capacity` peças e uma correia que andou `spacingSec` desde a última entrada.
- **Invariante da correia andando:** o espaço na entrada está agendado se e só se a entrada está fechada, e a chegada ao fim está agendada se e só se há peça e a primeira não está no fim. Com a correia parada, nada está agendado.
- **Assentamento no fim do instante** (`settleConveyors`): a correia que anda com a primeira peça no fim para (cancela o espaço pendente, registra `conveyorStop` e liga a procura da linha travada); a parada cuja primeira peça saiu volta a andar e reagenda os dois eventos pelas leituras do relógio (`conveyorStart`). Assim o log só mostra a correia que termina o instante em outro estado, e a parada não guarda restante: os espaços entre as peças não se desfazem.
- **Atrasos recalculados** passam por `Math.max(0, …)` (`beltToEndSec`, `beltToEntrySec`), para que um arredondamento nunca agende no passado; o estado final usa as mesmas contas.
- Uma peça pode entrar com a correia parada, se o espaço já estava liberado; essa entrada liga a procura da linha travada, porque pode deixar a esteira sem vaga sem nenhuma parada nova.

### Linha travada (RN-SIM-017)

- **Preso:** um elemento sem vaga cuja primeira peça está pronta, mas nenhum destino possível dela tem vaga: estação bloqueada fora de reparo, buffer cheio, esteira parada sem vaga (por capacidade ou espaçamento). Não contam: estação processando ou em reparo, esteira andando, fonte, expedição e refugo. Destinos possíveis: o escolhido, ou todas as saídas na fila mais curta (`isStuck`, regra única).
- **Ciclo** (`findDeadlockCycle`): de `S`, os presos, tira-se todo elemento com um destino possível fora de `S`, até nada mudar; a linha travou se sobrar um ciclo, e o resultado mostra os elementos dele na ordem do documento. Um buffer cheio que só alimenta o ciclo fica fora da lista.
- **Quando procurar:** no fim do instante em que uma estação terminou, uma peça entrou num buffer, um reparo acabou, uma correia parou ou uma peça entrou numa correia parada (`deadlockCheckDue`), e só com pelo menos dois presos (`countStuck`, sem alocação, antes de montar o `waitsOn` em `describeWaits`). Saída de peça só abre vaga, e entrada em estação, expedição ou refugo não prende ninguém.

## Indicadores do sub-plano 5

| Indicador | Definição |
| --- | --- |
| `scrapCount`, `reworkCount` | Peças que entraram num refugo e envios ao retrabalho |
| `stations[].downRatio` | Fração da janela em reparo; agora `busyRatio + blockedRatio + starvedRatio + downRatio = 1` |
| `stations[].finishCount`, `defectCount` | Fins na janela e fins defeituosos, passagens de retrabalho inclusive |
| `stations[].oee` | `{ availability, performance, quality, oee }` (RN-SIM-020, abaixo) |
| `bottleneckId` | A estação de maior tempo ativo; `null` sem estação |
| `oee` | O OEE da estação gargalo; `null` sem estação |

- **OEE por estação** (`computeOee`, sobre a janela J): D = (J − tempo em reparo) / J; P = `idealCycleSec` × fins / (J − tempo em reparo), sem teto em 1, `null` sem tempo disponível; Q = fins sem defeito / fins, `null` sem fins. O OEE vem da forma fechada D × P × Q = `idealCycleSec` × fins sem defeito / J, que nunca divide por 0: é 0 quando P ou Q é `null`. O tempo em reparo é a área do relógio `down` na janela (área até T − área até o corte), não `downRatio × J`, que arredondaria de novo.
- **Gargalo** (`findBottleneck`): a maior soma, em **segundos**, das áreas processando e em reparo, com empate para a primeira estação no documento. Somar as frações arredondadas desfaz empates (100/1000 + 200/1000 dá 0,30000000000000004, maior que 300/1000), e a segunda estação ganharia contra a RN-SIM-020. A incerteza do gargalo entre replicações é do sub-plano 6.

## Testes do sub-plano 5

- **Plantas de referência** com tempos fixos e valores calculados à mão para cada foco de revisão do [plano](../plans/2026-11-26-motor-falhas-defeitos-esteira-roteamento.md): falha no instante do fim, reparo de 0 s, falha com a estação bloqueada, faminta ou processando, reparo além do turno; refugo sem retrabalho e com limite 0; percentual com destino cheio; fila mais curta com destinos cheios e com expedição; esteira de capacidade 1, parada e retomada; linha travada num laço de retrabalho, em buffers que se enchem num instante de chegadas, com estação em reparo e com esteira parada; OEE e gargalo.
- **Estatísticos** com semente fixa e intervalo de 95%: percentual 70/30; passagens por peça (1 − pⁿ⁺¹)/(1 − p) e refugo pⁿ⁺¹; disponibilidade de 0,94291 em 1.000 turnos de 480 min com MTBF 240 min e MTTR 15 min. Cada um roda em menos de 1 s.
- **Propriedades** (`properties.spec.ts`, `seed: 42`): conservação (chegadas = perdidas + saídas + refugadas + peças dentro) e LL.2, com o refugo como saída, sobre 100 plantas de `arbitraryPlant` (uma ou duas fontes; uma estação que junta, com ou sem falha; de 1 a 3 estações com ou sem falha, buffers ou esteiras; um buffer que divide por percentual ou fila mais curta entre duas estações paralelas; uma estação de qualidade com defeito, refugo e, às vezes, retrabalho para a frente; limite de retrabalho de 0 a 3; 1 h). Uma sonda temporária sobre as 100 plantas da semente 42 achou refugo em 49, retrabalho em 33, falhas em 89, correia parada em 23, percentual em 53 e nenhuma travada. Determinismo (RN-SIM-001) numa planta fixa de 8 h com falha, defeito, retrabalho, esteira e percentual. Números aleatórios comuns (RN-SIM-010, `numRuns: 50`): com semente de 0 a 2³² − 1 e ciclo de `m3` de 61 a 120 s (acima do intervalo de 60 s da fonte, então `m1` bloqueia), os instantes das falhas de `m1` e os 10 primeiros defeitos sorteados por ela não mudam.
- **Testes da mutação:** quatro testes novos fecharam as lacunas da seção seguinte.
- **Planta de exemplo** (`demo-line.spec.ts`, `libs/plant-schema/examples/demo-line.json`, 30 replicações por cenário): a vazão média de `m3_faster` é maior que a de `base`, e a de `with_failures` é menor; na replicação 0, o gargalo é `m3` em `base` e `m4` em `m3_faster`.

## Mutação (sub-plano 5)

Rodada completa em 30/11/2026 (`pnpm nx run sim-engine:mutate`, **130 min**, `concurrency: 4`, que a Stryker divide em 2 verificadores de tipo e 2 executores de teste): **93,47%** no motor (1.196 mortos, 50 por tempo esgotado, 81 sobreviventes e 6 sem cobertura, sobre 1.848 mutantes), acima do corte de 80%. A primeira tentativa parou na rodada inicial, porque os testes da planta de exemplo passaram dos 5 s do Vitest com a instrumentação (1 a 1,8 s sem ela); o `demo-line.spec.ts` ganhou `{ timeout: 30_000 }`, como os specs das distribuições.

**Lacunas achadas e fechadas** (testes escritos depois do código; uma rodada da Stryker só nas linhas, `--mutate <arquivo>:<linha>-<linha>`, matou cada mutante):

- **Contagem de defeitos** (`stations.ts`): nenhum teste da replicação tinha `defectCount` acima de 0. Teste novo: `RN-SIM-020: a station counts its defective finishes, and its quality falls with them` (taxa 1, dois fins, `defectCount` 2, Q = 0).
- **OEE da linha** (`summarize-replication.ts`): em todo teste com OEE da linha, o gargalo era a primeira estação, e trocar a busca pela primeira estação sobrevivia. Teste novo: `RN-SIM-020: the line OEE is the bottleneck's, even when it is not the first station`.
- **Estação em reparo sem peça** (`summarize-replication.ts`): o estado final só tinha a estação em reparo com peça. Teste novo: `UC-SIM-002: the final state of a station under repair with no part shows no processing left`.
- **Sorteio por passagem** (`run-state.ts`): sortear de novo a cada entrada no buffer sobrevivia ao teste do foco 10, porque o buffer enche em 60 s e a vazão do mutante continua abaixo do limite folgado de 30/h. Teste novo: `RN-SIM-019: a part keeps the destination it drew while other parts enter its buffer`. O esperado vem dos uniformes da sequência `b1:routing` (semente 42, replicação 0: 0,409, 0,053, 0,175, 0,297, 0,953, …), que conferem um a um com o log: `p2` sorteia `m1` e só sai aos 1.010 s; com o mutante, gastaria u₃ a u₅ nas entradas de 30, 40 e 50 s e iria a `m2` aos 50 s.

**Sobreviventes equivalentes dos arquivos do sub-plano 5:**

- Mensagens de erro trocadas por texto vazio (`event-queue.ts` no `cancelSlot`, `compile-plant.ts`, `run-state.ts`, `stream-of.ts`): os testes não verificam mensagens (ADR-0013).
- **Só desempenho, sem mudar resultado:** `deadlockCheckDue` começando ligado, nunca desligado ou sempre testado, e a contagem prévia trocada por `false` (`simulate-replication.ts`), e `countStuck` contando todo elemento (`deadlock.ts`). A procura do ciclo roda mais vezes, e com menos de dois presos não há ciclo. Também `compile-plant.ts`: chaves de falha, reparo e roteamento atribuídas a elementos que não as usam; uma sequência sem uso não muda nenhum sorteio, e só mudaria o resultado numa colisão de chaves (palpite: probabilidade desprezível com o FNV-1a de 64 bits).
- **Valor inicial nunca lido:** o `chosenReworked` inicial em `chooseInput`, que o primeiro candidato sempre sobrescreve; as posições −1 por elemento (`indexSlots`), lidas só nos elementos que têm aquela posição; `UNDECIDED` com o sinal trocado, nunca lido antes da decisão; e os `push` iniciais de `entryBeltSecByPart` e `destinationByPart`, que a atribuição seguinte faz crescer do mesmo jeito.
- **Caminhos que levam ao mesmo valor:** `defective` verdadeiro na decisão da esteira, da fonte e do buffer, que nunca têm regra por qualidade (o esquema só a aceita em estação); o caso `buffer` apagado em `hasRoom` e em `isStuck`, que cai no da esteira e dá o mesmo valor, porque o buffer nunca fecha a entrada e um buffer cheio tem peça à frente; `true && holdsPartInProcess` no estado final, porque uma estação bloqueada ou faminta nunca guarda peça em processo.
- **Espaço reagendado com a entrada já aberta** (`startBelt`): agenda um evento no mesmo instante, que abre uma entrada já aberta. Só muda a contagem do teto de eventos.
- **`u <= defectRate`** em vez de `<`: o uniforme fica estritamente em (0, 1), então as taxas 0 e 1 dão o mesmo resultado; nas outras, a igualdade exata só é possível em teoria.
- **Sinal da linha travada na entrada em correia parada** (`enterConveyor`): previsto no plano. A entrada só acontece com espaço já liberado, e a análise não achou trava que só esse gatilho detecte (palpite). O gatilho fica como defesa.
- Os de `event-queue.ts` (`comesBefore` e `siftDown`, agora também `right <= queue.size`) e `compile-plant.ts` (cenário inexistente) já registrados no sub-plano 4.

**Sem cobertura,** por defesa inalcançável com uma planta válida: `hasRoom` de uma fonte, peça entrando numa fonte ou saindo de expedição ou refugo (`move-parts.ts`), e sequência ausente (`stream-of.ts`).

**Rodada mais leve** (30/11/2026, depois do sub-plano 5): sem o `demo-line.spec.ts` na mutação ([workspace.md](workspace.md#testes-cobertura-e-mutação)), a rodada completa levou **37 min**, contra 130, e deu **93,86%** (1.201 mortos, 53 por tempo esgotado, 76 sobreviventes e 6 sem cobertura), já com os quatro testes acima. Os sobreviventes são os mesmos da rodada anterior, menos os seis que esses testes matam e mais um: `left <= queue.size` no `siftDown`, já listado como equivalente no sub-plano 4. Ele vale também para o `cancelSlot`, que desce a última posição do mesmo jeito. Na rodada anterior, ele contou como morto pela planta de exemplo (palpite: o teste passou do tempo-limite do Vitest com o mutante, e a Stryker conta isso como morto).

Os dois `Math.max(0, …)` da esteira não sobreviveram: a Stryker não apaga a chamada, e a troca por `Math.min` morre. A previsão do plano, de que seriam equivalentes, não se confirmou para os operadores que a ferramenta aplica.

## Estatística das replicações (sub-plano 6a)

### Quantil da t

`tQuantile975(ν)` (`src/stats/t-quantile.ts`) lê o quantil 0,975 da t de Student numa tabela de 99 constantes, com ν de 1 a 99. Com "k de N" (RN-SIM-003), ν = k − 1 vai de 1 a 99, porque o esquema aceita de 5 a 100 replicações. Um ν fora da tabela, inclusive fracionário, é defeito (`Error` sem `code`). A tabela não chama `Math`, então é igual em todo motor JavaScript (ADR-0014).

- **Fonte:** as formas exatas de A(t | ν) = P(|T| < t) para ν inteiro, Abramowitz e Stegun 26.7.3 (ν ímpar) e 26.7.4 (ν par), p. 948, resolvidas para A = 0,95 ([pesquisa da saída das replicações](../research/saida-das-replicacoes.md), seção 3).
- **Conferência:**
  - ν = 1 e 2 batem bit a bit com as formas fechadas tan(π(p − ½)) e (2p − 1)/√(2p(1 − p)) (Hill, Algoritmo 396, 1970), calculadas pelo mesmo script;
  - ν = 4, 9, 19, 29, 49 e 99 batem com a tabela do NIST/SEMATECH em três casas.

### Script de referência da t

Gera a tabela de `t-quantile.ts` e as formas fechadas de ν = 1 e 2 (Python 3.10.12, `decimal` com 60 algarismos; arco tangente por série, com o argumento reduzido abaixo de 0,1; bissecção em [0, 100] com 220 passos). Para rodar: `python3 -I t_reference.py`.

```python
from decimal import Decimal as D, getcontext

getcontext().prec = 60
PI = D("3.14159265358979323846264338327950288419716939937510582097494459")


def atan(x):  # odd series after halving the argument until it is below 0.1: atan(x) = 2 atan(x / (1 + sqrt(1 + x^2)))
    doublings = 0
    while x > D("0.1"):
        x = x / (1 + (1 + x * x).sqrt())
        doublings += 1
    term, total, n = x, x, 1
    while abs(term) > D(10) ** -70:
        term = -term * x * x
        n += 2
        total += term / n
    return total * (2 ** doublings)


def two_sided(t, nu):  # A(t | nu) = P(|T| < t), Abramowitz and Stegun 26.7.3 (nu odd) and 26.7.4 (nu even), p. 948
    cos2 = D(nu) / (nu + t * t)
    sin = t / (nu + t * t).sqrt()
    if nu % 2 == 0:
        term, total = D(1), D(1)
        for k in range(2, nu - 1, 2):
            term = term * (k - 1) / k * cos2
            total += term
        return sin * total
    theta = atan(t / D(nu).sqrt())
    if nu == 1:
        return 2 * theta / PI
    cos = cos2.sqrt()
    term, total = cos, cos
    for k in range(3, nu - 1, 2):
        term = term * (k - 1) / k * cos2
        total += term
    return 2 / PI * (theta + sin * total)


def quantile975(nu):  # bisection on [0, 100] for A(t | nu) = 0.95
    low, high = D(0), D(100)
    for _ in range(220):
        middle = (low + high) / 2
        if two_sided(middle, nu) < D("0.95"):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def tan(x):  # sin / cos by their series
    sin, cos, term, n = D(0), D(0), D(1), 0
    while abs(term) > D(10) ** -70:
        if n % 2 == 0:
            cos += term if n % 4 == 0 else -term
        else:
            sin += term if n % 4 == 1 else -term
        n += 1
        term = term * x / n
    return sin / cos


values = [quantile975(nu) for nu in range(1, 100)]
print("closed form nu = 1, tan(pi (p - 1/2)) (Hill 1970):", repr(float(tan(PI * D("0.475")))))
print("closed form nu = 2, (2p - 1) / sqrt(2 p (1 - p)) (Hill 1970):", repr(float(D("0.95") / (2 * D("0.975") * D("0.025")).sqrt())))
print("table:")
print(", ".join(repr(float(value)) for value in values))
```

### Média e IC

`estimateMean(values)` (`src/stats/estimate.ts`) devolve `Estimate { mean, halfWidth, count }` sobre os valores que não são `null` (RN-SIM-003, "k de N"):
- **Fórmula** (Law, WSC 2004 e 2023): X̄ ± t₀,₉₇₅,ₖ₋₁ · S/√k, com S² sobre k − 1, calculada na ordem `t * (S / Math.sqrt(k))`, que fixa o último bit. A variância sai em duas passadas, primeiro a média e depois a soma dos quadrados dos desvios, para não cancelar com valores grandes.
- **Sem valor:** `count` 0 dá `mean` e `halfWidth` `null`; `count` 1 dá a média sem IC (`halfWidth` `null`).
- **Valores todos iguais:** a média é o primeiro valor e a meia-largura é 0, sem conta, porque Σx/k de cópias iguais nem sempre volta ao valor ((0,1 + 0,1 + 0,1)/3 dá 0,10000000000000002).

### Gargalo entre replicações

`summarizeBottleneck` (`src/stats/bottleneck-summary.ts`, RN-SIM-020) devolve `BottleneckSummary { elementId, runnerUpId, distinguishable, leaderCounts }`:
- o gargalo é a estação de maior fração ativa média (processando ou em reparo) e o segundo, a de segunda maior; os empates vão para a primeira na planta;
- `distinguishable` vale quando o IC de 95% da diferença pareada dⱼ = fração ativa do gargalo − a do segundo, replicação a replicação, fica todo acima de 0 (Law 2023, seção 6; Roser 2001);
- com uma só estação, `runnerUpId` é `null` e `distinguishable` é `true`; sem estação, `elementId` e `runnerUpId` são `null` e `distinguishable` é `false`;
- `leaderCounts` conta em quantas replicações cada estação foi o gargalo.

## `run` no modo turno (sub-plano 6a)

`run(plant, scenarioId, options)` (`src/modes/run.ts`) recebe uma planta aceita pelo `validatePlant` e:
1. compila a planta para o cenário (`compilePlant`), o que, no continuar, confere o estado salvo (desde o 6c);
2. roda as replicações de 0 a N − 1, em ordem; só a 0 recebe `recordLog` das opções, e as outras não alocam log (desde o 7, pela `simulateReplications`, o mesmo laço das pilotos do assistente);
3. se alguma travou, lança `PLANT_DEADLOCK` depois de rodar todas, com a contagem e a primeira trava (RN-SIM-017); um teto de eventos para na hora, com `SIMULATION_LIMIT_EXCEEDED` e o número da replicação, mesmo que uma anterior tenha travado; nos dois casos não há resultado parcial;
4. resume as replicações (`summarizeRun`): um `Estimate` por indicador, por estação, por fonte e por fatia da série; o OEE da linha é o da estação gargalo, `null` sem estação; o OEE de uma estação é a média dos OEE das replicações, não o produto das médias de D, P e Q;
5. devolve `RunResult` com `engineVersion`, `rng: 'MRG32k3a'`, `scenarioId`, `mode`, `seed`, `replicationCount`, `startSec` (desde o 6c; 0 fora do continuar), `durationSec`, `warmupSec` (desde o 6b; 0 no turno), `indicators`, `series`, `replications` (indicadores, série e estado final de cada uma), `log` (o da replicação 0, ou `null`), `warnings` e, desde o 6c, `savedState`.

**Aviso (RN-SIM-011):** até a versão 0.3.0, `{ code: 'HIGH_BOTTLENECK_LOAD', elementId, activeRatio }` quando havia gargalo e a fração ativa média dele passava de `SHIFT_LOAD_WARNING_RATIO` (0,85, estimativa), estritamente, e só no modo turno; no regime estável, `warnings` vem vazio (desde o 6b). Na planta de exemplo, os três cenários avisavam (fração ativa do gargalo de 0,988 a 0,994), porque ela é sobrecarregada de propósito (PDR-0022). **Desde a 0.4.0** (sub-plano 7, [PDR-0024](../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md)), o aviso é `LONG_TRANSIENT`, pela segunda metade do turno (ver "Aviso do turno (sub-plano 7)"): o critério da fração ativa avisava com buffers pequenos mesmo sem viés.

### Versão do motor e resultado fixo

- **Versão:** `ENGINE_VERSION` (`src/version.ts`) é igual ao `version` do `package.json` do motor (teste `RN-SIM-001: the engine version equals the package version`). Um resultado diferente para a mesma planta, cenário e semente exige subir a versão (RN-SIM-001), inclusive quando a mudança vem do `applyScenario` do esquema.
- **Resultado fixo:** `golden-run.spec.ts` roda a `fullPlant` com 5 replicações de 1 h e o log em dois cenários, o turno (`base`) e o regime estável com aquecimento de 10 min (`steady`, desde a versão 0.2.0), mais a continuação do turno (`next`, desde a 0.3.0) e a sugestão de aquecimento do `steady` (desde a 0.4.0), e compara a impressão digital deles com `GOLDEN_RUNS[ENGINE_VERSION]` (`src/tests/fixtures/golden-runs.ts`). A impressão digital é o FNV-1a de 64 bits (`fnv1a64`, o mesmo do índice da sequência) do JSON com as chaves ordenadas em todo nível, em 16 dígitos hexadecimais. A da versão 0.1.0 (só o turno) é `fe66e2251f2ace1e`; a da 0.2.0 (o par) é `ae71d3bb019016fe`; a da 0.3.0 (o trio, com a continuação do turno por 1 h no cenário `next`, desde o 6c) é `975b241e6201756b`; a da 0.4.0 (o trio e a sugestão do `steady`, desde o 7) é `2ee2c19cb598714b`; todas conferidas só no Node. Sem o regime estável no resultado fixo, uma mudança só no resumo da janela passaria sem subir a versão.
- **Quando o resultado muda de propósito:**
  1. suba o `version` do `package.json` do motor e o `ENGINE_VERSION` juntos;
  2. rode `pnpm nx test sim-engine`: o teste do resultado fixo falha com `expected '<impressão nova>' to be undefined`;
  3. acrescente a entrada `'<versão nova>': '<impressão nova>'` ao `GOLDEN_RUNS`, sem mexer nas existentes, e diga no PR por que o resultado mudou.
- **Quando o resultado muda sem querer:** o teste falha com a versão atual. Não troque a impressão de uma versão já registrada: ache a mudança que alterou o resultado.

## Testes do sub-plano 6a

- **Estatística:** o quantil da t contra as formas fechadas e o NIST; a tabela `RN-SIM-003: estimates $values`, a precisão com valores grandes e os casos do gargalo.
- **Resumo e `run`:** replicações determinísticas com meia-largura 0, lead time com "k de N", OEE médio, série média, metadados do resultado, log da replicação 0, uma replicação sozinha igual à mesma dentro do `run`, linha travada, teto depois de uma trava, teto na replicação 3, planta sem estação e o aviso acima e exatamente em 0,85.
- **Propriedade:** `RN-SIM-001: two runs of the same plant give identical results` (`run.spec.ts`, `arbitraryPlant` com 5 replicações, `numRuns` 20).
- **Literatura no turno** (`literature-shift.spec.ts`), M/M/1 com chegadas de média 75 s, serviço de média 60 s (ρ = 0,8) e fila da fonte de 10.000:
  - o WIP médio de 1.000 replicações de 28.800 s fica entre 3,5981 e 3,9855 (3,7918 da [pesquisa da literatura do motor](../research/literatura-do-motor.md) ± 3,5 × 1,75/√1.000, com o desvio por replicação medido), o que ainda exclui o 4 do regime estável (a maior faixa que o exclui corresponde a z ≈ 3,7); medido: 3,7915;
  - as peças na linha em 600 s, sobre 10.000 replicações, ficam entre 1,9443 e 2,1157 (E[L(10)] = 2,030 da pesquisa, cálculo próprio dela, ± 4 × 2,143/√10.000, com o desvio medido numa sonda em 01/12/2026); medido: 2,0545.
  - As faixas eram de 1,96 σ até o sub-plano 6b, que as alargou para z = 3,5 e 4: com 1,96, cada mudança no consumo de aleatórios tinha 5% de chance de quebrar cada teste por acaso.
- **Planta de exemplo** (`demo-line.spec.ts`): no `base`, o gargalo do `run` é a `m3`, distinguível, e há o aviso `HIGH_BOTTLENECK_LOAD` na `m3` (até a 0.3.0; desde a 0.4.0, o teste espera `LONG_TRANSIENT`).
- **Versão e resultado fixo:** ver a seção anterior; o `fingerprintJson` tem a tabela dele, com os esperados de um FNV-1a escrito à parte em Python (RFC 9923).

## Mutação (sub-plano 6a)

Rodada completa em 01/12/2026 (`pnpm nx run sim-engine:mutate`, **79 min**, `concurrency: 4`): **93,87%** no motor (1.287 mortos, 46 por tempo esgotado, 81 sobreviventes e 6 sem cobertura, sobre 2.085 mutantes), acima do corte de 80%. Ficam de fora da mutação o `demo-line.spec.ts`, o `literature-shift.spec.ts` e o `golden-run.spec.ts` ([workspace.md](workspace.md#testes-cobertura-e-mutação)).

- **Teste inicial:** falhou antes de ganhar o `timeout: 30_000` nas propriedades das replicações e na do `run`, que passavam dos 5 s do Vitest com a cobertura por teste. A causa não foi isolada (ver [workspace.md](workspace.md#testes-cobertura-e-mutação)).
- **Duração:** 79 min, contra 37 na rodada mais leve do sub-plano 5. Palpite, não medido: com o tempo-limite de 30 s, um mutante que deixa uma propriedade lenta demora mais para cair por tempo esgotado.
- **Sobreviventes novos** (5, todos nos arquivos do 6a, todos equivalentes):
  - no `run.ts`, `recordLog: true` nas replicações depois da 0 e `true ? options : unlogged`: as outras replicações gravam o log, mas o resultado só leva o da 0, então nada observável muda; só a memória;
  - as mensagens de erro do `run.ts` (`PLANT_DEADLOCK`), do `bottleneck-summary.ts` (estação sem replicação) e do `t-quantile.ts` (ν fora da tabela) trocadas por texto vazio: os testes conferem o `code` ou o tipo do erro, nunca a mensagem (ADR-0009).
- **Os outros 76** são os da rodada mais leve do sub-plano 5, já listados como equivalentes ou sem cobertura nas seções anteriores.

## Regime estável (sub-plano 6b)

`run(plant, scenarioId, options)` roda também um cenário com `mode: 'steadyState'` (RN-SIM-007 e 008; UC-SIM-002).

- **Corte:** `warmupSec`, o aquecimento em segundos inteiros (ver "Compilação da planta", item 4); sem aquecimento, `INVALID_PLANT` com `MISSING_WARMUP`; arredondado até a duração, `INVALID_WARMUP`. Um aquecimento de 0 roda e dá os mesmos indicadores do turno.
- **Janela [corte, T):** os indicadores de cada replicação são os totais em T menos a fotografia das estatísticas no corte (ver "Janela depois do aquecimento", em "Indicadores e séries"). O lead time é o da peça que sai na janela, contado desde a chegada, mesmo antes do corte.
- **O que o corte não muda:** os eventos, o log, as séries (fatias desde 0) e o estado final; o teto de eventos conta o aquecimento.
- **Resultado:** `RunResult.warmupSec`, 0 no turno. O aviso do turno (RN-SIM-011; `HIGH_BOTTLENECK_LOAD` até a 0.3.0, `LONG_TRANSIENT` desde a 0.4.0) só existe no turno.
- **Propriedades** (`properties.spec.ts`, `arbitraryPlant`, corte sorteado de 0 a 59 min, `seed: 42`, `numRuns: 100`): o corte não muda log, séries nem estado final em relação ao turno com a mesma semente; e a LL.2 vale na janela, com `sumTimeInWindowSec` desde o corte igual a `wipAverage × (3600 − corte)`, com diferença de até 10⁻⁹ · max(1, área) (o erro relativo dividiria por 0 numa janela sem peças).
- **Versão:** 0.2.0, porque o resultado ganhou o campo `warmupSec`; o resultado fixo passou a ser o par [turno, regime estável] (ver "Versão do motor e resultado fixo").

## Testes do sub-plano 6b

- **Compilação** (`compile-plant.spec.ts`): regime estável sem aquecimento (`MISSING_WARMUP`) e com aquecimento que arredonda até a duração (`INVALID_WARMUP`) não rodam; o turno compila um corte de 0.
- **Janela** (`warm-up.spec.ts`, RN-SIM-008, plantas de tempos fixos com valores calculados à mão): indicadores só da janela; peça que cruza o corte com o lead time inteiro; evento no corte conta na janela; estação parada, bloqueada ou sem evento depois do corte; perdas dos dois lados; defeitos, retrabalhos e refugos de peça que chegou antes do corte; uma janela por fonte e estação; o teto de eventos conta o aquecimento.
- **`run`** (`run.spec.ts`): metadados com o modo e o corte (0 no turno); aquecimento de 0 dá os indicadores do turno; nenhum aviso da carga do gargalo fora do turno.
- **Propriedades** (`properties.spec.ts`): ver "Regime estável".
- **Resultado fixo** (`golden-run.spec.ts`): o par [turno, regime estável] na versão 0.2.0.
- **Literatura em regime no CI de PR** (`literature-steady-state.spec.ts`, semente 42, faixas de cerca de 4 erros-padrão da [pesquisa do corte do aquecimento e dos testes em regime](../research/corte-do-aquecimento-e-testes-em-regime.md), seção 7; medidos em 03/12/2026):
  - M/M/1 com ρ = 0,8 (chegadas de média 75 s, serviço de média 60 s, fila de 10.000; N = 10, aquecimento de 500 min, 510.000 s): L em 4 ± 0,6 (medido 4,0738), W em 300 ± 45 s (306,3) e ocupação em 0,8 ± 0,02 (0,7988); Little entre as médias dentro de 1% (0,12%);
  - disponibilidade (fonte fixa de 55 s, fila de 1.000, estação fixa de 60 s com falha exponencial de média 240 min e reparo de média 15 min; N = 10, aquecimento de 100 min, 1.506.000 s): a estação nunca fica faminta, a disponibilidade fica em 240/255 ± 0,01 (0,94162) e a vazão em 60 × 240/255 ± 0,6 por hora (56,496);
  - linha em série de 40, 60 e 50 s e três estações paralelas de 90 s, com tempos fixos: valores exatos (vazão de 60 e 120 por hora, meia-largura 0, ocupações 2/3, 1 e 5/6, gargalo na estação de 60 s).
- **Literatura longa no CI noturno** (`literature-steady-state.long.spec.ts`, alvo `sim-engine:test-long`, ver [workspace.md](workspace.md#testes-cobertura-e-mutação)):
  - M/M/1 com N = 20 e 2.190.000 s: L em 4 ± 0,2 (medido 3,9796) e W em 300 ± 15 s (298,4);
  - cobertura do IC da disponibilidade em 200 sementes (1 a 200), pelo helper `countCoveringSeeds`: pelo menos 177 intervalos contêm 240/255 (medido: 193, com 2 abaixo e 5 acima). O 177 é estimativa do planejamento: com cobertura de 0,95, a binomial com 200 fica abaixo de 177 com chance de 7 × 10⁻⁵.
- **Faixas do turno:** passaram para z = 3,5 e 4 (ver "Testes do sub-plano 6a").

## Mutação (sub-plano 6b)

Rodada completa em 04/12/2026 (`stryker run libs/sim-engine/stryker.config.mjs`, o comando do alvo `mutate`, **84 min**, `concurrency: 4`): **94,02%** no motor (1.335 mortos, 48 por tempo esgotado, 82 sobreviventes e 6 sem cobertura, sobre 2.154 mutantes), acima do corte de 80%. O teste inicial rodou 537 testes; ficam de fora da mutação os quatro specs listados em [workspace.md](workspace.md#testes-cobertura-e-mutação) e os specs longos.

- **Duração:** 84 min, contra 79 no 6a; o planejamento estimava cerca de 10 min a mais pelas propriedades do corte.
- **Sobreviventes nas linhas do 6b** (2, equivalentes): as mensagens de erro do `compile-plant.ts` para o modo continuar (que trocou a do 6a, já equivalente) e para o aquecimento que não roda (`MISSING_WARMUP`, `INVALID_WARMUP`), trocadas por texto vazio: os testes conferem o `code` e os `issues`, nunca a mensagem (ADR-0009). A fotografia das estatísticas (`statistics-snapshot.ts`), a janela no `summarize-replication.ts`, o `oee.ts` e o `run.ts` do 6b não deixaram sobrevivente novo.
- **Os outros 80** são os das rodadas anteriores, já listados como equivalentes ou sem cobertura nas seções de mutação dos sub-planos 4, 5 e 6a.

## Continuar (sub-plano 6c)

`run(plant, scenarioId, { ...options, savedState })` roda um cenário com `mode: 'continue'` a partir do estado salvo de outra execução da mesma planta (RN-SIM-007; UC-SIM-002 passo 3 e 3a). Nos outros modos, o `savedState` das opções é ignorado.

- **Relógio absoluto:**
  - `CompiledPlant` tem `startSec` (T0) e `endSec` (T0 + D); `durationSec` e `warmupSec` continuam relativos. T0 é 0 no turno e no regime estável, e o `endSec` do estado salvo no continuar.
  - O laço vai até `endSec`, o corte fica em `startSec + warmupSec` (o continuar não tem aquecimento), e o log, o estado final e as fatias da série usam instantes absolutos.
  - As fatias de 60 s começam em `startSec` (`createSeries(startSec, endSec)`); `addWipArea` começa a área na primeira fatia quando o WIP vem de antes dela.
  - Com T0 = 0, as contas são as de antes: o resultado fixo da 0.2.0 continuou passando com o relógio absoluto. Deslocar o relógio para 0 no continuar somaria e subtrairia T0 em cada tempo, e o arredondamento mudaria o último bit (a [pesquisa do continuar](../research/continuar-do-turno-anterior.md), seção 9).
- **Estado salvo** (`replication/saved-state.ts`): todo resultado traz `savedState`, em JSON puro (um `availableSinceSec` sem peça vira `null`):
  - **execução:** a versão do motor, a semente, o instante do fim, a estrutura (`describeStructure`: `id` e `type` de cada elemento, `from` e `to` de cada conexão, na ordem do documento) e as replicações;
  - **cada replicação** (`saveReplication`): a posição de cada sequência pela chave (`streamKeyOf(id, purpose)`, como `m1:cycle`); os eventos pendentes na ordem de agendamento, como `{ kind, elementIndex, tSec }`; o estado de cada elemento (peças em ordem de fila, disponibilidade, última peça decidida, reparo, processamento devido, correia, contagens e relógio dos estados; nas esteiras, também `transitSec` e `spacingSec`); só as peças na linha (número, chegada, entrada no elemento, leitura da correia, destino e retrabalhos); o próximo número de peça; a área do WIP; e as contagens, menos a de passos.
- **Verificação** (`findSavedStateIssues` em `model/check-saved-state.ts`, chamada pela `compilePlant` depois de compilar os elementos), tudo num só `INVALID_PLANT`:
  - sem estado nas opções: `MISSING_SAVED_STATE`;
  - outra versão do motor: só `SAVED_STATE_ENGINE_CHANGED`; outra estrutura: só `SAVED_STATE_PLANT_CHANGED`;
  - senão, todos de uma vez: `SAVED_STATE_SEED_CHANGED`, `SAVED_STATE_TOO_FEW_REPLICATIONS` e, por elemento na ordem do documento, juntando as N replicações que continuam, `SAVED_STATE_OVER_CAPACITY` (fonte ou buffer com capacidade abaixo das peças guardadas), `SAVED_STATE_CONVEYOR_CHANGED` (esteira com peças cujo `transitSec` ou `spacingSec` muda) e `SAVED_STATE_REPAIR_REMOVED` (estação em reparo cuja falha o cenário tira);
  - os caminhos apontam a sobreposição do cenário, senão o parâmetro do elemento (`paramPathOf`); a esteira sem sobreposição aponta `['elements', i, 'params']`;
  - com menos replicações que as salvas, as N primeiras continuam.
- **Restauração** (`restoreRun` em `replication/restore-run.ts`): quando a planta compilada tem estado salvo, o `simulateReplication` restaura a replicação salva com o mesmo número, em vez de agendar chegadas e falhas em 0. Em ordem:
  1. copia os campos de cada elemento e das peças, sem compartilhar referência com o estado recebido; os vetores por peça ganham o tamanho do próximo número − 1, e as posições das peças que já saíram nunca são lidas;
  2. sequências pela chave: a guardada continua de onde parou; a que não existia começa no início da subsequência da replicação, como num turno; a guardada que a planta não usa (uma falha tirada, um roteamento que deixou de ser por percentual) vai para `carriedStreams` e volta, sem mudar, no estado salvo seguinte;
  3. reagenda os eventos guardados na ordem, o que preserva o desempate pela ordem de agendamento; um evento sem encaixe (a falha que o cenário tirou) some;
  4. sorteia a partir de T0 a primeira falha que o cenário acrescentou: a da estação cujos encaixes de falha e de reparo ficaram vazios;
  5. a primeira peça pronta de um elemento, com destino "fila mais curta", decide de novo pela regra atual, como peça boa; com a mesma regra, o destino não muda e nada é sorteado (RN-SIM-019).

  Os eventos já sorteados valem como foram sorteados; o parâmetro novo vale do próximo sorteio. O teto de eventos começa do 0. Uma peça herdada que sai conta o lead time desde a chegada original.
- **Resultado:** `mode: 'continue'`, `startSec` igual a T0, `warmupSec` 0; o aviso do turno (RN-SIM-011) continua só no turno.
- **Igualdade com o regime estável:** continuar um turno de T por mais T dá, bit a bit, a replicação do regime estável de 2T com aquecimento T: indicadores, estado final, estado salvo, a série desde a fatia de T e o log desde T. Continuar uma continuação dá o regime de 3T com aquecimento 2T.
- **Versão:** 0.3.0, porque o resultado ganhou `startSec` e `savedState`; o resultado fixo passou a ser o trio (ver "Versão do motor e resultado fixo").
- **Pendência:** o esquema Zod estrito do `SavedState`, com tetos para o `nextPartId` e as contagens, na borda que o receber de fora (persistência ou importação); hoje o estado só vem do resultado do próprio motor ([roteiro](../plans/2026-11-04-roteiro-motor.md), pendências).

## Testes do sub-plano 6c

- **Relógio** (tarefa 2): `createSeries` começa as fatias no início; `addWipArea` começa a área na primeira fatia; o turno e o regime compilam início 0 e fim na duração; o resultado fixo da 0.2.0 passou.
- **Estado salvo** (`save-replication.spec.ts`, `stream-key.spec.ts`, `describe-structure.spec.ts`): a linha determinística de 70, 50 e 55 s em 8 h guarda as peças 410 e 411, os eventos pendentes e as sequências; o estado passa pelo JSON sem mudar; o `run` devolve o início e o estado salvo.
- **Verificação** (`check-saved-state.spec.ts`): um teste por código e caminho, as estruturas diferentes em tabela, capacidade igual ou acima aceita, esteira vazia aceita qualquer troca, estação funcionando aceita perder a falha, todos os problemas de uma vez e o estado ignorado fora do continuar.
- **Continuar** (`continue.spec.ts`):
  - a linha determinística continuada por mais um turno: 411 chegadas, 412 saídas, WIP 4319/2880 e lead time de 105 s, valores exatos;
  - igualdade com o regime estável na `fullPlant` (turno de 1.800 s continuado por 1.800 s) e encadeada (3 × 1.200 s contra 3.600 s com aquecimento de 40 min);
  - troca de ciclo com peça em processo, falha acrescentada, falha tirada, estação em reparo que só falha depois do reparo, evento no fim da origem, teto de eventos da continuação;
  - peça presa na fila mais curta (buffer e estação em reparo), sequência sem uso guardada para depois, e nenhum sorteio a mais com as mesmas regras (fila mais curta seguida de percentual, numa estação e num buffer);
  - replicação i continua da i com menos replicações, estado que passou pelo JSON, duas continuações iguais, sem aviso de carga e os metadados do resultado.
- **Propriedade** (`properties.spec.ts`, `arbitraryPlant`, `seed: 42`, `numRuns: 100`): `RN-SIM-007: a shift continued for the same length equals the steady state that ran through it, for any plant`. O turno de 0,5 h roda pelo `run` (5 replicações, sem log) para dar o estado salvo; a continuação de 0,5 h e o regime de 1 h com aquecimento de 30 min rodam só a replicação 0. Medido em 09/12/2026: 1,6 s, contra 1,0 s da propriedade do corte.
- **Resultado fixo** (`golden-run.spec.ts`): o trio na versão 0.3.0.

## Mutação (sub-plano 6c)

Rodada completa em 09/12/2026 (`pnpm nx run sim-engine:mutate`, **164 min**, `concurrency: 4`): **94,98%** no motor (1.529 mortos, 78 por tempo esgotado, 79 sobreviventes e 6 sem cobertura), acima do corte de 80%. O teste inicial rodou 607 testes.

- **Duração:** 164 min, contra 84 no 6b; os mutantes por tempo esgotado passaram de 48 para 78. Palpite, não medido: a propriedade nova e as igualdades do `continue.spec.ts` rodam contra os mutantes do laço e da restauração, e um mutante que deixa uma delas lenta só cai pelo tempo-limite.
- **Arquivos novos do 6c:** `restore-run.ts`, `save-replication.ts`, `check-saved-state.ts`, `describe-structure.ts`, `param-path.ts` e `stream-key.ts` sem sobrevivente.
- **Sobrevivente nas linhas do 6c** (1, equivalente, conferido por `git blame` das linhas sobreviventes contra os commits do 6c): a mensagem do erro do estado salvo no `compile-plant.ts` trocada por texto vazio; os testes conferem o `code` e os `issues`, nunca a mensagem (ADR-0009).
- **Os outros 78** são os das rodadas anteriores, já listados como equivalentes ou sem cobertura nas seções de mutação dos sub-planos 4, 5, 6a e 6b; no total, são 79 sobreviventes, contra 82 no 6b.

## Assistente de aquecimento (sub-plano 7)

`suggestWarmup(plant, scenarioId, { limits })` (`src/modes/suggest-warmup.ts`) sugere o aquecimento de um cenário de regime estável (UC-SIM-003, RN-SIM-009):

1. **Cenário:** precisa existir e estar no regime estável; senão, `Error` sem `code` (defeito de quem chama). O `warmupMin` do cenário é ignorado e pode ser `null`.
2. **Pilotos:** as replicações 100 a 104. A 100 é o teto de replicações do esquema (`PLANT_LIMITS.maxReplicationCount`), e uma execução numera as suas de 0 a 99, então nenhuma usa as subsequências das pilotos. Elas rodam numa cópia da planta em que o cenário pedido vira um turno sem aquecimento, na mesma posição (os caminhos de `INVALID_PLANT` apontam o cenário pedido), compilada pela `compilePlant` e simulada pela `simulateReplications`, sem log.
3. **Duração:** n₀ = máx(⌈`durationSec` / 60⌉, 100) fatias de 60 s, só fatias inteiras: 3000 s viram 6000, e 7230 s viram 7260.
4. **Série média** (`meanSeriesOf`, `stats/mean-series.ts`): por fatia, a média das saídas e do WIP entre as pilotos (`meanOf`) e o lead time ponderado pelas saídas (`leadTimeOf`, pela `weightedMeanOf`), `null` sem saída em nenhuma. A média de valores iguais devolve o valor, sem o resíduo de Σx/k (três cópias de 0,1 dariam 0,10000000000000002), para que pilotos iguais deem exatamente a série de cada uma. O `estimateMean` usa a mesma `meanOf`.
5. **MSER-5** (`stats/mser.ts`; White, Cobb e Spratt 2000, na variante do AutoSimOA):
   - lotes de 5 fatias (`toBatchMeans`); as que não fecham um lote ficam no fim e são descartadas;
   - d de 0 a b − 6 que minimiza Σ(Yⱼ − Ȳd)² / (b − d)², com empate no menor d (`mserTruncation`); a soma de cada cauda vem da recorrência de Welford (1962), do fim para o começo, que dá exatamente 0 numa cauda constante; com 5 lotes ou menos, `Error` sem `code`;
   - o corte é válido só se 2d ≤ b − 5 (`isValidTruncation`), e vale 5d minutos (`truncationMinOf`).
6. **Cortes** (`cutsOf`, `stats/warmup-cuts.ts`), cada um `{ status: 'valid', cutMin }`, `{ status: 'invalid' }` ou `{ status: 'noData' }`:
   - vazão: o MSER-5 das saídas médias por fatia; WIP: o do WIP médio;
   - lead time: lotes ponderados pelas saídas. Os lotes antes do primeiro com saída (j₀) contam no corte. Sem nenhuma saída, ou com um lote vazio depois de j₀, `noData`; com j₀ fora da validade, `invalid`; senão, j₀ mais o MSER-5 dos lotes de j₀ em diante, conferido pela validade.
7. **Sugestão** (`suggestedWarmupMinOf`): o maior corte válido, quando a vazão e o WIP são válidos e o lead time é válido ou `noData`. Senão, nova tentativa com ⌊b₀/10⌋ lotes a mais (b₀ = ⌊n₀/5⌋), simulada de novo desde 0: a parte já simulada sai igual (RN-SIM-001). Depois de 10 tentativas sem sugestão, `warmupMin: null`. No pior caso, as 10 somam cerca de 14,5 vezes a primeira (estimativa do plano).
8. **Resultado** (`WarmupSuggestion`, dados simples): `engineVersion`, `rng`, `scenarioId`, `seed`, `pilotReplications`, `attemptCount`, `pilotDurationSec` (a da última tentativa), `warmupMin`, `cuts` e `series` (os da última tentativa). A sugestão pode passar da duração de um cenário mais curto que as pilotos; aplicada, a compilação a recusa com `INVALID_WARMUP`.

**Erros:** os do `run`. `SIMULATION_LIMIT_EXCEEDED` sem replicação quando as pilotos passam do teto de duração (numa tentativa estendida também), e com a replicação da piloto no teto de eventos; `INVALID_PLANT` como a `compilePlant`; `PLANT_DEADLOCK` com `replicationCount` 5 e a primeira piloto travada.

**Limite conhecido (RN-SIM-009):** numa linha de tempos fixos cujo período não divide 300 s, os lotes oscilam e o MSER-5 acha cortes espúrios. A fonte de 76 s com a estação de 50 s recebe 35 min (estimativa dos revisores, confirmada no motor), contra um transiente de cerca de 2 min. Num cenário ruidoso de 100 min, a `fullPlant` precisou de 1 a 10 tentativas conforme a semente (medido em 10/12/2026: semente 3 → 1, 1 → 2, 7 → 7, 2 → 9, 42 → 10).

## Aviso do turno (sub-plano 7)

`transientWarningsOf(series)` (`src/modes/transient-warning.ts`), chamada pelo `run` só no modo turno, com as séries das replicações completas (RN-SIM-011, [PDR-0024](../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md)):

- em cada replicação, só as fatias de 60 s inteiras; com n delas, a segunda metade são as últimas ⌊n/2⌋; com n < 2, não avisa;
- aᵢ e hᵢ são o WIP médio das n fatias e o da segunda metade (`meanOf`), e gᵢ = hᵢ − aᵢ;
- avisa `{ code: 'LONG_TRANSIENT', wipAverage, secondHalfWipAverage }`, com as médias de a e de h entre as replicações, quando ḡ − meia-largura > 0 (o IC de 95% do `estimateMean`) e ḡ > `SHIFT_WIP_DEFICIT_WARNING_RATIO` × h̄ (0,1, estimativa). Exatamente 10% não avisa, nem h̄ = 0; uma replicação só, que não tem intervalo, também não avisa (decisão de 10/12/2026);
- o `wipAverage` do aviso conta só as fatias inteiras, então, num turno que não fecha em minutos inteiros, pode diferir um pouco do `indicators.wipAverage`.

**Planta de exemplo** (motor 0.4.0, sementes 1 a 20, medido em 10/12/2026): os três cenários de 8 h e um turno de 2 h do `base` avisam em 18 a 20 das 20 sementes com N = 5 e em todas com N = 30; o controle, o mesmo cenário continuado de um turno de 24 h, não avisa em nenhuma; a `fullPlant` não avisa em nenhuma. Na semente 42 com N = 30, o `base` avisa com WIP de 36,41 no turno e 42,45 na segunda metade.

**Versão 0.4.0:** o aviso muda o resultado do turno (RN-SIM-001), e a sugestão entrou no resultado fixo (ver "Versão do motor e resultado fixo").

## Testes do sub-plano 7

- **MSER-5** (`mser.spec.ts`, `mean-of.spec.ts`): lotes com sobra no fim e de valores iguais; série constante, degrau sem ruído em k = 3 e 14, a tabela em que o menor erro-padrão fica em d = 1, a busca que sempre deixa 6 lotes, menos de 6 lotes, os limites da validade (7 e 8 de 20, 8 e 9 de 21) e o corte em minutos; duas propriedades (`seed: 42`, 100 execuções): qualquer série constante e qualquer degrau sem ruído. A média e a média ponderada de valores iguais devolvem o valor.
- **Série média e cortes** (`mean-series.spec.ts`, `warmup-cuts.spec.ts`, com `makeMeanSeries`): média por fatia e lead time ponderado; um corte por indicador; validade de 35 e 40 fatias; lote de lead time ponderado; lotes antes da primeira saída (5 e 25 fatias); primeira saída na segunda metade e nos últimos 5 lotes; corte depois de j₀ fora da validade; sem saída; lote vazio depois de j₀; e a sugestão com lead time válido, `noData` ou inválido e com vazão ou WIP inválido.
- **`suggestWarmup`** (`suggest-warmup.spec.ts`, plantas de tempos fixos com valores calculados à mão, todos confirmados no motor): linha equilibrada (5 min, série média e duração das pilotos), aquecimento do cenário ignorado, esteira de 50 min (5 tentativas, 55 min), esteira de 60 min num cenário de 60 min (7 tentativas, 65 min), linha sobrecarregada (10 tentativas, sem sugestão), planta sem saída (0 min, lead time `noData`), os dois tetos, `PLANT_DEADLOCK`, cenário que não é de regime ou não existe, `INVALID_PLANT` com o caminho do cenário, as replicações 100 a 104, a série média igual à das pilotos e o determinismo (`fullPlant` com a semente 3), a piloto estendida que repete as fatias da curta e a linha de 76 s/50 s (35 min). O laço tem o próprio spec (`simulate-replications.spec.ts`: só a primeira grava o log).
- **Literatura** (`literature-warmup.spec.ts`, `makeMm1Plant`): no M/M/1 com ρ = 0,8, os três cortes válidos, e o WIP médio do `run` com o aquecimento sugerido em (3,4; 4,6).
- **Aviso** (`transient-warning.spec.ts`, `run.spec.ts`, `continue.spec.ts`, `demo-line.spec.ts`): exatamente 10% não avisa e 20% avisa; déficit dentro do ruído; turno vazio; uma replicação; menos de 2 fatias inteiras; exatamente 2; última fatia curta; número ímpar de fatias; a linha sobrecarregada de 100 min avisa com WIP de 40,595 e 60,6 (8119/200 e 303/5); turno equilibrado, regime estável e continuação sem aviso; o `base` da demo avisa. Esses testes substituem os do aviso antigo listados nas seções dos sub-planos 6a a 6c.
- **Resultado fixo** (`golden-run.spec.ts`): o trio e a sugestão na versão 0.4.0.

## Mutação (sub-plano 7)

Rodada completa em 14/12/2026 (`pnpm nx run sim-engine:mutate`, `concurrency: 4`), **interrompida aos 240 min** pelo limite de 4 h que o comando tinha: 2.764 de 2.777 mutantes testados (99%), 86 sobreviventes e 83 por tempo esgotado. O teste inicial rodou 683 testes. A Stryker só imprime o placar e a lista dos sobreviventes no fim, então essa rodada não deu nem um nem outra; o usuário aceitou a rodada parcial (14/12/2026).

- **Placar:** estimativa, não medido: fica acima do corte de 80% mesmo que os 13 mutantes que faltaram sobrevivessem.
- **Sobreviventes:** 86, contra 79 no 6c, sem a lista. Nos arquivos do sub-plano 7, as rodadas por arquivo das tarefas deram só equivalentes: as 2 mensagens de erro do `mser.ts`, os 9 da tarefa 3 (6 mensagens de erro, o `recordLog: true` das pilotos, o `scenario.id === scenarioId` trocado por `true` e a guarda do `-1` no `leadTimeCutOf`) e o `mean - halfWidth <= 0` trocado por `< 0` no `transient-warning.ts` ([plano](../plans/2026-12-09-motor-assistente-de-aquecimento.md)). Palpite, não conferido: a diferença de 7 vem desses equivalentes, menos os sobreviventes do `run.ts` que o `simulate-replications.spec.ts` passou a matar e os do aviso antigo, que saiu do código.
- **Duração:** mais de 240 min, contra 164 no 6c; os mutantes por tempo esgotado passaram de 78 para 83, a maioria na segunda metade da rodada. Palpite, não medido: as pilotos do `suggestWarmup` simulam de novo até 10 vezes, e um mutante que deixa o laço lento só cai pelo tempo-limite.

## Passo a passo (sub-plano 8)

`startStepRun(plant, scenarioId, { limits, savedState })` (`src/modes/step-run.ts`) roda a replicação animada, a 0, um pouco de cada vez (UC-SIM-004, [plano](../plans/2026-12-14-motor-passo-a-passo.md)). Compila a planta como o `run` (mesmos erros da compilação) e devolve um `StepRun` com `engineVersion`, `rng`, `scenarioId`, `mode`, `seed`, `startSec`, `durationSec`, `warmupSec` e dois métodos:

- `step()`: processa o próximo instante com eventos, inteiro, com todas as passadas do laço nele (um ciclo ou reparo de 0 s faz várias, RN-SIM-018), e para nele; se esse instante está no fim ou depois, termina a replicação sem processá-lo, como o `run`;
- `advanceUntil(t)`: processa os instantes antes de t e para em t; os eventos exatamente em t ficam para a próxima chamada. Com t no fim ou depois, termina a replicação. t antes do relógio ou `NaN` lança `RangeError`, antes de mexer no estado, e a execução continua utilizável.

Cada chamada devolve um `StepSegment`, sempre com `tSec`, `events` (os do trecho, na ordem do log) e `state` (o `FinalState` da linha em `tSec`), e um `outcome`:

- `'running'`: a replicação continua;
- `'completed'`: chegou ao fim; traz `indicators` e `series` da janela, e o `state` é o estado final;
- `'deadlocked'`: a linha travou em `tSec`, com `deadlockedElementIds` (os elementos do ciclo, na ordem do documento); sem `PLANT_DEADLOCK`, porque só a replicação animada roda (RN-SIM-017).

Os trechos somam o log da replicação 0 do `run` com o mesmo cenário, e o último traz os indicadores dela, nos três modos. O teto de eventos conta toda a replicação, somando as chamadas. Depois de `'completed'`, `'deadlocked'` ou de um erro no meio de um instante (o teto), qualquer chamada lança `Error` sem código, defeito de quem chama. O trecho concluído não traz estado salvo (decisão de 15/12/2026).

**Partes do laço** (`replication/simulate-replication.ts`), as mesmas do `simulateReplication`:

- `startReplication(plant, replication, options)`: cria o `Run`, agenda as primeiras chegadas e falhas ou restaura o estado salvo;
- `advanceBefore(run, untilSec)`: processa os instantes antes de `untilSec`; `advanceThrough(run, tSec)`: processa os instantes até `tSec`, inclusive, com todas as passadas dele; os dois devolvem a trava (`Deadlock`) ou `null`;
- `finishReplication(run)`: tira a fotografia do corte se nenhum evento chegou a ele (`cutSecOf`) e resume a replicação;
- `describeStateAt(run, tSec)` (`summarize-replication.ts`): o estado da linha em `tSec`, com o tempo que falta a cada processamento, reparo e peça na correia contado desde `tSec`; no fim, é o estado final de antes;
- `takeRecordedEvents(run)` (`run-state.ts`): tira do log os eventos gravados desde a última chamada.

## Testes do sub-plano 8

- **Passo a passo** (`step-run.spec.ts`, 31 testes, valores calculados à mão e confirmados no motor):
  - início e identificação no turno, a continuação que começa no fim do estado salvo e a recusa do que o `run` recusa;
  - na linha fixa, eventos em t que ficam para a próxima chamada, trecho com eventos e estado, um passo, avanço até o relógio (trecho vazio), passo sem evento antes do fim, passo até um evento exatamente no fim (que não é processado) e, na linha de ciclo 0, as passadas de um instante pelo `step` e pelo `advanceUntil`;
  - igualdade com o `run` na `fullPlant` (5 replicações de 1 h): trechos, passos e a mistura dão o log da replicação 0; o último trecho traz os indicadores, a série e o estado final; o regime estável parado antes e depois do corte; a continuação;
  - extensões: t antes do relógio e `NaN`, execução que continua depois do `RangeError`, chamada depois do fim, trava pelo `advanceUntil` e pelo `step`, chamada depois da trava, teto de eventos (também somado entre chamadas) e chamada depois do erro;
  - estado num instante: estação em reparo (120 s) e estação ocupada com esteira (143 s).
- **Auxiliares** (`run-state.spec.ts`, `advance-step-run.spec.ts`): `takeRecordedEvents` com e sem log; `advanceToEach` e `stepToEnd`.
- **Propriedade** (`properties.spec.ts`, `arbitraryPlant`, `seed: 42`, `numRuns: 100`): `UC-SIM-004: advancing any plant in segments gives the events and the indicators of the run`. Até 5 paradas sorteadas em [0, 3600 s), inteiras ou não, ordenadas, e o fim; as inteiras podem cair num instante com eventos das plantas de tempos fixos, o que acontece em 2 dos 100 casos; os eventos dos trechos somam o log da replicação 0 do `simulateReplication`, e o último trecho é `'completed'` com os indicadores dela. Medido em 15/12/2026: 1,2 s rodando sozinha, sem cobertura.
- **Resultado fixo:** a divisão do laço não mudou a impressão da 0.4.0 (`2ee2c19cb598714b`).

## Mutação (sub-plano 8)

Só rodadas por arquivo (`pnpm exec stryker run libs/sim-engine/stryker.config.mjs --mutate <arquivo>`); a rodada completa fica para o CI noturno, porque a do sub-plano 7 passou de 4 h.

- **Tarefa 1** (divisão do laço): `conveyors.ts` 96,15%, `summarize-replication.ts` 98,00% e `simulate-replication.ts` 92,59%. A primeira rodada achou a conta do corte repetida no `finishReplication`, que virou a função privada `cutSecOf`. Os 14 sobreviventes são os equivalentes da seção "Mutação (sub-plano 5)".
- **Tarefa 2** (passo a passo): `step-run.ts` 94,74%, com os 2 sobreviventes nas mensagens do `Error` e do `RangeError`, equivalentes (os testes não leem mensagens); `advanceThrough` 100%; os 5 mutantes do `takeRecordedEvents` não compilam. Trocar `nextSec >= compiled.endSec` por `>` sobrevivia e caiu com o teste `UC-SIM-004: a step to an event at the end completes the replication without it`.

## Tetos medidos (sub-plano 9)

Os valores padrão dos tetos de segurança vêm de uma medição ([plano do sub-plano 9](../plans/2026-12-15-motor-tetos-e-fechamento.md), tarefa 1), porque não há literatura para eles (ADR-0011, "Em aberto"). Como rodar está no [workspace.md](workspace.md), "Medição dos tetos".

**Onde:** 15/12/2026, um notebook com Intel Core i7-1355U (12 threads) e 7,6 GB de memória, Linux no WSL2 (kernel 6.18). Ambientes: Node 24.22.2 (V8 13.6), e Chromium 158, Firefox 159 e WebKit 27.2 do Playwright, sem interface. Um ambiente por vez; rodados lado a lado, eles se atrasam (fato: na primeira rodada, feita assim, o Node caiu de cerca de 15 mil para 9 mil passos/s na planta larga).

**Plantas de referência** (`src/tests/helpers/`):
- `demo`: a planta de exemplo do produto (12 elementos, ciclos fixos);
- `wide` (`makeWidePlant(50)`): 50 linhas paralelas de 10 elementos, com chegadas e ciclos exponenciais, no teto de 500 elementos do esquema;
- `chain` (`makeChainPlant(249)`): uma linha em série de 500 elementos, com um buffer de capacidade 1 antes de cada estação, travada por uma última estação de 600 s, que guarda uma peça por chegada na fila da fonte até a fila de 10.000 encher.

**Passos por segundo** (eventos mais movimentos de peças, como o teto conta), na replicação 0 de um turno de 8 h, pela mediana de 3 rodadas depois de uma sem cronômetro. Os passos são os mesmos nos quatro ambientes: 8.454 na `demo`, 314.733 na `wide` e 250.168 na `chain`.

| Ambiente | `demo` | `wide` | `chain` |
| --- | --- | --- | --- |
| Chromium 158 | 687 mil | 46 mil | 250 mil |
| Firefox 159 | 169 mil | 26 mil | 180 mil |
| WebKit 27.2 | 384 mil | 25 mil | 190 mil |
| Node 24.22.2 | 427 mil | 20 mil | 128 mil |

Estimativa: a mesma taxa varia até cerca de 60% entre rodadas iguais nesta máquina (a `demo` no Firefox deu 384 mil numa rodada e 169 mil na seguinte); a tabela é da última rodada, e a menor taxa, a do Node na `wide`, ficou entre 17,8 mil e 20 mil nas duas rodadas em série; a causa não foi isolada (palpite: o WSL e a frequência variável do processador). Os padrões usam a menor taxa, a do Node na `wide`.

**A planta larga é a mais cara por passo,** cerca de 20 vezes a `demo` no Node. Fato, no código: a cada instante, o `moveParts` percorre todos os elementos da planta até uma passada não mover nada; com 50 linhas independentes e tempos exponenciais, quase todo evento cai num instante só seu. A `chain` não é a pior: a busca da trava só roda nos instantes em que uma estação termina, um reparo acaba, uma peça entra num buffer ou numa esteira parada, ou uma esteira para, e na linha travada isso só acontece na cascata depois que a última estação termina, a cada 600 s. A `chain` entrou pelo que guarda, uma peça por chegada na fila da fonte, mas não é a pior para a memória: a fila de 10.000 a limita a cerca de 10.500 peças, e encher a linha custa cerca de 187 mil passos nos primeiros 10 min. O teste longo de memória usa a `makeHoldPlant` (abaixo).

**Bytes do resultado em JSON** (iguais em todo ambiente), pelo pior das três plantas, a partir do `run` com 5 replicações de 1 h e de 8 h:

| Medida | Bytes |
| --- | --- |
| Evento do log | 87 (`wide`) |
| Peça guardada (estado final mais estado salvo) | 238 (`wide`) |
| Fatia (uma replicação × um minuto, a série da execução incluída) | 178 (`wide`) |
| Parte fixa de uma replicação, sem peças | 473.711 (`chain`; 11.339 na `demo`) |

**Os padrões** (`DEFAULT_SIMULATION_LIMITS`, tarefa 2), arredondados para baixo a dois algarismos significativos, com 1 MB = 10⁶ bytes:
- `eventCount` = **420.000**: o menor entre 30 s × 20.028 passos/s = 600.830 (tempo), 5 × 100 MB ÷ 87 B = 5,7 milhões (log da replicação animada) e 100 MB ÷ 238 B = 420.417 (peças guardadas, no pior caso de uma por evento). Quem decide é a memória das peças. A conta vale para uma chamada que parte do zero: no continuar, as peças restauradas do estado salvo chegaram em chamadas anteriores e não contam nos eventos desta, então uma linha que nunca esvazia, continuada k vezes, pode guardar até k × 420 mil peças, limitadas só pelas capacidades da planta (até 10.000 por fila ou buffer). Fica na pendência das plantas grandes, no roteiro;
- `sliceCount` = **290.000**: (100 MB − 100 replicações × 473.711 B) ÷ 178 B = 296.387; por exemplo, 100 replicações de 48 h;
- `elementCount` = 500 e `durationSec` = 2.592.000, os do esquema ([ADR-0016](../adr/0016-limites-do-esquema-no-motor.md)).

**O que os padrões deixam rodar:** a `demo` gasta 8.454 passos por replicação de 8 h, então cabem cerca de 49 replicações de 8 h numa chamada. A `wide` gasta 314.733, e não cabe nem uma replicação e meia. Estimativa: uma planta de uns 50 elementos movimentados, com o cenário padrão de 30 replicações de 8 h, já passa do teto. Fica como pendência no [roteiro](../plans/2026-11-04-roteiro-motor.md), por decisão do usuário (15/12/2026): os tetos ficam os medidos, e resolver as plantas grandes pede puxar só os elementos afetados a cada instante e limitar as peças guardadas pela capacidade da planta, em vez de uma por evento.

**Como os tetos se aplicam** (tarefa 2):
- **Sem tetos nas opções**, valem os padrões: o `run`, o `suggestWarmup` (cujas opções ficaram opcionais) e o `startStepRun` resolvem `options.limits ?? DEFAULT_SIMULATION_LIMITS`, e as funções internas recebem `ResolvedRunOptions`, com os tetos já resolvidos.
- **O teto de eventos é da chamada:** o `simulateReplications` dá a cada replicação `eventShareOf(limits, n)`, o piso do teto sobre as n replicações. No `suggestWarmup`, as tentativas dividem o teto: as 5 pilotos de cada uma dividem o que as anteriores deixaram, pela contagem de passos de cada replicação completa (`CompletedReplication.stepCount`). No passo a passo, a replicação animada recebe a parte da replicação 0 do `run` do mesmo cenário, para que o que roda passo a passo também rode inteiro.
- **O teto de fatias** (`checkSliceCount`) conta as replicações vezes ⌈duração ÷ 60 s⌉ antes de qualquer replicação, com `replication: null`: no `run`, em cada tentativa das pilotos e no passo a passo, este com as replicações do cenário. Uma continuação conta só a própria duração.

**Testes longos** (tarefa 3, `src/modes/limits.long.spec.ts`, noturno), com os tetos padrão:
- **Tempo:** a `wide` com 5 replicações de 130 min, sem log, em que a replicação mais cara gasta 81.644 passos, 97,2% da parte dela (84.000), termina em menos de 56 s, o orçamento do Node: 30 s × 1,249 (o WebKit, o navegador mais lento na `wide`, sobre o Node) × 1,5 de folga. Levou 20,9 s e 34,3 s em duas rodadas (16/12/2026), a mesma variação entre rodadas da medição.
- **Memória:** a `makeHoldPlant(50)`, com 50 linhas de fonte de chegadas fixas a cada 1 s e fila de 10.000, estação de ciclo de um ano e expedição, em 5 replicações de 28 min com o log, gasta exatamente 84.000 passos por replicação e guarda 419.750 peças na chamada, o pior caso que fixou o teto. O resultado tem 80,6 MB em JSON, abaixo dos 300 MB do orçamento (séries, log e peças, 100 MB cada); levou 1,9 s.

**Normal truncada:** o peso de trocar os ciclos fixos da `demo` por normais truncadas (mesma média, desvio de 25% da média, limites em ± 2 desvios), por passo, em 72 h e pela mediana de 15 rodadas de cada, alternadas, foi +14% no Chromium, −14% no Firefox, +4% no Node e +1% no WebKit. Fica abaixo dos 20% em todos os ambientes, então, pela regra do plano, guardar Φ(a) e Φ(b) na compilação não ganha dono. Numa rodada anterior, sem alternar, deu de −24% a +26%: uma rodada inteira de um lado antes do outro pegava as variações da máquina.

## M/M/1/K (sub-plano 9)

O teste `UC-SIM-002: M/M/1/K with ρ = 0.8 and K = 5 loses 1024/11529 of the arrivals` (`literature-steady-state.spec.ts`) roda o `makeMm1Plant` com a fila da fonte K − 1 = 4 e estima a fração perdida pela média, entre as 10 replicações, de perdidas ÷ chegadas na janela de 480.000 s depois do aquecimento de 500 min. O valor esperado é p_K = ρ^K(1 − ρ)/(1 − ρ^(K+1)) = 1024/11529 ≈ 0,088819, e a faixa, de 4 erros-padrão pela variância teórica, é [0,0804; 0,0972].

**Variância (estimativa, cálculo próprio):** sem fonte publicada para este estimador, `measurements/literature/mm1k_variance.py` a calcula com frações, numa cadeia de nascimento e morte de 6 estados, pela equação de Poisson com a matriz de desvio D = (Π − Q)⁻¹ − Π e pelo método delta na razão. O erro-padrão de uma replicação é 0,006658, e o da média de 10, 0,002105. Uma conferência com 200 replicações do motor (sonda temporária, 16/12/2026) deu média de 0,088667 e desvio-padrão de 0,006278 por replicação, a 6% do teórico. Para refazer a conta, na raiz do repositório:

```bash
python3 -I libs/sim-engine/measurements/literature/mm1k_variance.py
```

## Testes do sub-plano 9

- **Medição** (tarefa 1, fora da suíte): ver "Tetos medidos".
- **Caminho dos limites do esquema** ([ADR-0016](../adr/0016-limites-do-esquema-no-motor.md)): `limits path: exports PLANT_LIMITS` no esquema; casos de lint nos dois projetos (o motor importa `PLANT_LIMITS` de `@takt/plant-schema/limits` e não da raiz; os arquivos de subcaminho do esquema só importam tipos).
- **Padrões** (`run-options.spec.ts`, `run.spec.ts`, `suggest-warmup.spec.ts`, `step-run.spec.ts`): elementos e duração iguais aos do esquema; `run`, `suggestWarmup` e `startStepRun` sem tetos usam os padrões.
- **Divisão do teto de eventos:** no `run`, 5 replicações de 45 passos passam com 225 e param na replicação 0 com 224, e um teto abaixo do número de replicações para a replicação 0 no primeiro evento; no `suggestWarmup`, as pilotos dividem o teto de uma tentativa e as tentativas dividem o da chamada; o passo a passo recebe a parte da replicação 0 do `run`; uma replicação completa conta os passos (`stepCount`).
- **Teto de fatias:** 5 replicações de 60 min (300 fatias) param com 299, antes de qualquer replicação, e passam com 300; 61 s contam 2 fatias; a continuação conta só a própria duração; a tentativa estendida das pilotos passa do teto sem replicação; o passo a passo conta as replicações do cenário.
- **Longos:** tempo e memória no teto de eventos (ver "Tetos medidos").
- **Literatura:** o M/M/1/K (seção anterior). O resultado de todos os casos está no [relatório de validação](../product/validacao-do-motor.md).

## Mutação (sub-plano 9)

Só nos seis arquivos mudados pela tarefa 2, em 15/12/2026: **92,04%** (102 mortos, 2 por tempo esgotado, 9 sobreviventes), com `run.ts` e `run-options.ts` em 100%, `step-run.ts` em 92,7%, `simulate-replications.ts` em 92,3%, `suggest-warmup.ts` em 90,0% e `check-slice-count.ts` em 88,9%. Dos sobreviventes, 5 só mudam textos de mensagens de erro, que os testes não conferem por regra, e 2 são equivalentes e anteriores no `suggest-warmup.ts` (a planta piloto só compila o cenário pedido; o log das pilotos só custa tempo). O `recordLog` sem efeito passado ao `compilePlant` no passo a passo saiu na revisão de código. A mutação não rodou de novo depois da revisão; a rodada completa fica com o CI noturno.

## "Em aberto" do ADR-0011

O ADR-0011, aceito, não muda; cada item do "Em aberto" dele foi resolvido assim:
- **Valores dos tetos de segurança:** medidos no sub-plano 9 ("Tetos medidos").
- **Replicações piloto e tentativas do assistente:** 5 pilotos e até 10 tentativas, no sub-plano 7 ("Assistente de aquecimento").
- **Quantos Workers usar em paralelo:** um só no marco 2 ([roteiro do marco 2](../plans/2026-12-16-roteiro-marco-2.md), decisão do usuário de 16/12/2026), porque o motor não tem chamada que rode só parte das replicações e a fábrica de exemplo roda as 30 em cerca de 1 s (estimativa). O conjunto de Workers volta quando as plantas do usuário deixarem a execução lenta; o motor já garante a condição para ele, porque uma replicação rodada sozinha é igual à mesma replicação no conjunto (sub-plano 6a).
- **Documentos de arquitetura:** este documento, desde o sub-plano 1, e o [plant-schema.md](plant-schema.md), desde o 3.

## Casos de referência de `log` e `exp` (sub-plano 2)

`src/tests/fixtures/fdlibm-cases.ts` guarda, para cada entrada, o que o fdlibm 5.3 compilado em C dá, o valor corretamente arredondado, todos como bits de `double` em hexadecimal (todo `NaN` é `7ff8000000000000`), e se o caso é "quase difícil" (`nearMidpoint`). É gerado, não editado à mão; fica no `.prettierignore` e fora da cobertura (código gerado, exclusão prevista no ADR-0009). Cada caso passa por uma função tipada (`toCase`), porque milhares de objetos literais com um campo booleano fazem o TypeScript montar uma união complexa demais (TS2590).

- **Entradas** (`measurements/math/make_cases.py`, semente 20261118): valores especiais; 1 ± k·ulp (k de 1 a 50); os dois lados de cada fronteira de ramo do `e_log.c` (normalização em `(hx + 0x95f64) & 0x100000`, sinal de `i | j`, \|f\| < 2⁻²⁰) e do `e_exp.c` (`o_threshold`, `u_threshold`, filtro do expoente, 0,5·ln 2, 1,5·ln 2, 2⁻²⁸, cada um com os dois sinais e os vizinhos); 201 pontos entre −745,2 e −707, onde `k` cruza −1021; amostra espalhada por todos os expoentes; entradas como as do motor (u e 1 − u no `log`; −x²/2 com x em [0, 37] no `exp`); e mil casos **"quase difíceis"** por função: de 10⁶ candidatos sorteados (sementes 20261119 e 20261120; `log` sobre todos os expoentes normais, `exp` em [−708, 709]), os mil cujo resultado exato fica mais perto do meio entre dois `double`, medido pelo `decimal`. São casos inventados, no lugar dos casos difíceis de Lefèvre, que não declaram licença (decisão do usuário, 18/11/2026). Resultado em 18/11/2026: 2683 casos de `log` e 2785 de `exp`; o fdlibm difere do valor corretamente arredondado em 305 e 655, sempre por 1 ulp, o que confirma o "less than 1 ulp" dos dois arquivos. Nos casos "quase difíceis" a diferença é de 26,5% (`log`) e 49,8% (`exp`), contra 2,4% e 8,9% no resto: é ali que uma libm corretamente arredondada e uma que não é se separam. Gerar duas vezes dá o mesmo arquivo, em ~2 min 20 s.
- **Oráculo:** `measurements/math/fdlibm_oracle.c`, que só lê entradas e chama `__ieee754_log` e `__ieee754_exp`. O fdlibm não fica no repositório: `e_log.c` (1.3, 95/01/18), `e_exp.c` (1.6, 04/04/22) e `fdlibm.h`, baixados de `https://netlib.org/fdlibm/` em 18/11/2026 num diretório vazio, com SHA-256 `a2b1bd1b367026a35f36da53425cd618386c3bf69d23ac224a40791aa9855ac9`, `04c96195b7ced914d659b5fd204724c182f091af8631fe42016ad6e27cb302ef` e `64113c472c2676499288bc35a821b0867916552930bc52c7445d2c50dddf0e71`. Compilado com o gcc 11.4.0 do Ubuntu 22.04: `gcc -O0 -ffp-contract=off -fno-strict-aliasing -D__LITTLE_ENDIAN -I <fdlibm> fdlibm_oracle.c <fdlibm>/e_log.c <fdlibm>/e_exp.c -o fdlibm_oracle`. O `-D__LITTLE_ENDIAN` é obrigatório no x86_64: o `fdlibm.h` só o define para i386 e afins, e sem ele `__HI` e `__LO` leem as palavras trocadas. O aviso "`__P` redefined" vem do conflito do `fdlibm.h` com o `sys/cdefs.h` e não muda nada. Conferência antes de usar: log 1 = 0, log 2 e exp 0 iguais ao valor correto; exp 1 dá `4005bf0a8b14576a`, 1 ulp acima do correto (`…5769`).
- **Referência corretamente arredondada:** `decimal` do Python 3.10.12 com 100 algarismos (`ln` e `exp` sobre o valor exato do `double`), convertido com `float`; o `InvalidOperation` de `log` de negativo vira `NaN`, e o `Overflow` de `exp` de um valor enorme (10³⁰⁰ passa do expoente do contexto) vira +∞.
- **Verificações do gerador, antes de gravar:** o oráculo e o `decimal` precisam dar log 1 = 0, log 2 e exp 0 = 1 certos; senão o script para sem tocar no fixture.
- **Regerar:** `python3 -I libs/sim-engine/measurements/math/make_cases.py <fdlibm_oracle> libs/sim-engine/src/tests/fixtures/fdlibm-cases.ts`.
- **Observado de passagem:** o `Math.exp(1)` do Node 24.22.2 (V8 13.6) dá `2.718281828459045`, o valor correto, e não o do fdlibm 5.3; o fdlibm "modificado" do V8 antigo não é idêntico ao original. Por isso nenhum motor serve de oráculo do port, só o C.

## `log` e `exp` próprios (sub-plano 2, [ADR-0014](../adr/0014-log-e-exp-proprios-no-motor.md))

- **Por quê:** `Math.log` e `Math.exp` dão bits diferentes conforme o navegador ([medição](../research/precisao-de-log-e-exp.md)); as funções de `src/math/` usam só as quatro operações e operações de bits, que a especificação obriga a serem iguais em todo motor.
- **`log`** (`log.ts`): port linha a linha de `__ieee754_log` do `e_log.c` do fdlibm 5.3, com o aviso de licença da Sun no topo como comentário legal (`/*! ... */`). As constantes estão na forma decimal mais curta que dá o mesmo `double` dos hexadecimais do arquivo C (conferido em Python), por causa do `no-loss-of-precision`; `0.33333333333333333` do C vira `0.3333333333333333`, o mesmo `double`. Nomes como no C, no formato do lint: constantes `LN2_HI`, `LG1`; locais `hx`, `k`, `f`, `s`, `r`, `hfsq`, `dk`.
- **Lint:** no código do motor (fora dos specs e de `src/tests/`), `no-restricted-properties` recusa `Math.acos`, `acosh`, `asin`, `asinh`, `atan`, `atanh`, `atan2`, `cbrt`, `cos`, `cosh`, `exp`, `expm1`, `hypot`, `log`, `log1p`, `log10`, `log2`, `pow`, `sin`, `sinh`, `tan` e `tanh`, e `no-restricted-syntax` recusa `**` com lado esquerdo que não seja literal `bigint` e `**=`. Como uma regra redefinida substitui a anterior, o bloco do código do motor repete as proibições de não determinismo (constantes compartilhadas no `eslint.config.mjs`). Testes de conformidade: recusa de `Math.log`, `Math.exp`, `Math.pow`, `2 ** 51` e `**=`; aceitação de `Math.sqrt` e `2n ** 127n`; `Math.log` permitido num spec.
- **Entre motores** (18/11/2026, Linux): com as funções próprias, os uniformes, `log`, `exp` e os três sorteios dão os mesmos bits no Node 24, Chromium 158, Firefox 159 e WebKit 27.2, e iguais ao fdlibm em C; o workflow `math-measurement.yml` repete a prova em Ubuntu, macOS e Windows a cada merge que mude o motor, exigindo `uniforms`, `fdlibm.` e `draws.` idênticos. Em 16/12/2026, com o Playwright 1.65.2, a medição foi refeita no Linux com o Chromium 159: bits iguais nos quatro ambientes, e o `log` e o `exp` nativos do Chromium 159 continuam arredondados corretamente (0 diferenças do valor correto).
- **Bits do `double`** (`float-words.ts`): `highWord` (com sinal, como o `int hx` do C), `lowWord` (sem sinal) e `fromWords`, por um `DataView` com ordem de bytes explícita, para dar as mesmas palavras em toda plataforma.
- **Prova:** igual bit a bit ao fdlibm em C nos 2683 casos de `log` do fixture e a no máximo 1 ulp do valor corretamente arredondado; cobertura de 100% dos ramos pelas fronteiras de ramo do fixture.
- **Atalho de \|f\| < 2⁻²⁰:** o `e_log.c` tem um caminho curto para x perto de 1 ou de uma potência de 2. A primeira rodada de mutação mostrou que apagá-lo não mudava nenhum caso do fixture. Uma busca em Python (os dois caminhos reproduzidos com os mesmos `double`, semente 11, até 2·10⁵ palavras baixas por combinação de expoente e mantissa perto da fronteira) achou entradas em que os dois caminhos arredondam diferente, só com k = 0 (x logo acima ou abaixo de 1): `3feffffe37cb539d`, `3feffffe38ee39cc`, `3fefffff2d487e07`, `3fefffff3626a717`, `3ff00000f02b63b3`, `3ff00000ff558342`, `3ff000018081e4fd` e `3ff00001f8f4f410`, que entraram no fixture como casos fixos.
- **Mutantes equivalentes do `log`** (oito, na rodada de 18/11/2026; `log.ts` com 93,10%): trocar `hx < 0x00100000` por `<=` (em 2⁻¹⁰²² o ramo dos subnormais só multiplica por 2⁵⁴ e desconta 54 do expoente, ambos exatos); apagar o atalho de `f === 0` ou trocar o `k === 0` dele por `false` (o caminho seguinte dá o mesmo valor, inclusive o zero positivo); trocar cada `k === 0 ? A : B` das linhas finais por `false` (com k = 0, B vale `0 − (… − f)`, que no IEEE é o mesmo `double` de A, porque negar uma diferença arredondada é exato); e `i > 0` por `i >= 0` (`i` é o OR de dois valores que não se anulam ao mesmo tempo, então nunca vale 0).
- **`exp`** (`exp.ts`): port de `__ieee754_exp` do `e_exp.c` 1.6, pelas mesmas regras do `log`. Duas adaptações, comentadas no código: as tabelas `halF[2]`, `ln2HI[2]` e `ln2LO[2]`, indexadas pelo sinal, viram a escolha do valor com sinal (a negação é exata, os bits são os mesmos, e um índice de vetor seria `number | undefined` com `noUncheckedIndexedAccess`); e o `if (huge + x > one)` do caminho de \|x\| < 2⁻²⁸, sempre verdadeiro, que no C só aciona o sinalizador "inexato", vira o `return 1 + x` direto. A conversão `(int)` do C, que trunca, é `| 0`. Igual bit a bit ao fdlibm nos 2785 casos de `exp`.
- **Atalho de \|x\| < 2⁻²⁸ do `exp`:** aprendida a lição do `log`, os casos que separam o atalho do caminho geral foram procurados antes da mutação (busca em Python, semente 13): o atalho e o caminho geral arredondam diferente em parte das entradas abaixo de 2⁻²⁸ e em ~3% das que têm a palavra alta exatamente em 2⁻²⁸. Doze entradas entraram no fixture: `3e2000002ff7c0fc`, `3e2000006fcfd73d`, `3e201000cffaea0c`, `3e202000efeffc4f`, `3e2030008fbff9ba`, `3e2030006ffd7de0`, `3e205000cff4ffa4`, `3e205000efea1afe`, `3e30000067888144`, `3e30000047e4ee73`, `be300000846503c2` e `be3000005c7809e4`. O caminho especial de 0,5·ln 2 < \|x\| < 1,5·ln 2, ao contrário, dá os mesmos bits que o caminho geral: ali o k geral é sempre ±1 e `x − 1·LN2_HI` é `x − LN2_HI`.
- **Mutação do `exp` e casos acrescentados:** a primeira rodada deixou o `exp.ts` em 87,96%, com quatro lacunas reais: um `NaN` negativo (`fff8…`, que um `exp` sem o filtro de `NaN` levaria a 0); entradas muito abaixo de −745 (sem o limite de *underflow*, a escala do expoente dá a volta e devolve lixo); e as faixas da palavra alta em `0x3fd62e42` (0,5·ln 2) e `0x3ff0a2b2`, que contém o próprio 1,5·ln 2 (acima dele, o caminho especial usa k = 1 e o geral, k = 2). Entraram no fixture o `NaN` negativo (também no `log`), ±1000, ±2⁶⁴ e ±10³⁰⁰, e oito entradas das duas faixas achadas por busca em Python (semente 17), conferida contra o oráculo em C: `3fd62e422335e9e2`, `3fd62e42cd425ec3`, `bfd62e42de27660b`, `bfd62e428e8b88c2`, `3ff0a2b2c0d64421`, `3ff0a2b2f391361a`, `bff0a2b2cf8f95c3` e `bff0a2b2d6c500f4`.
- **Mutantes equivalentes do `exp`** (sete, na rodada de 18/11/2026; `exp.ts` com 93,52%): o filtro de \|x\| ≥ 709,78 trocado por `true` (fora da faixa, as comparações seguintes são falsas e o caminho continua); o filtro de ∞ e `NaN` desligado, apagado ou com `>` (∞ cai nos limites de estouro com o mesmo resultado, e `NaN` atravessa as contas como `NaN`); `value + value` por `value - value` (ambos `NaN`); o caminho especial de 0,5·ln 2 < \|x\| < 1,5·ln 2 trocado por `false` (o geral calcula o mesmo k = ±1 e os mesmos `hi` e `lo`); e `k >= -1021` por `k > -1021` (com k = −1021, o outro caminho de escala também é exato).
- **Custo** (medido em 18/11/2026, Node 24.22.2, 10⁶ chamadas sobre (0, 1), cinco rodadas): `Math.log` ~20 ms, `log` ~55 ms; `Math.exp` ~20 ms, `exp` ~50 ms (sobre −x²/2 com x em [0, 37], as entradas do Hart). Cerca de 30 a 35 ns a mais por chamada, desprezível para os milhares de sorteios de um turno.
