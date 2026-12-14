# Plano: assistente de aquecimento (sub-plano 7)

| Campo | Valor |
| --- | --- |
| Status | Concluído (14/12/2026) |
| Data | 09/12/2026 |
| Pedido | "continue" (09/12/2026), depois do 6c concluído, para a linha 7 do roteiro: "`suggestWarmup`: replicações piloto, MSER-5 por indicador, maior corte, nova tentativa quando o corte cai na segunda metade (UC-SIM-003)", com as pendências que o roteiro dá ao 7. Respostas do usuário: "pode seguir com as recomendações A, A e A" e "1 A 2 A". Revisão: "verifica se faz sentido na literatura também ok ? Da pra fazer um forum de agentes para chegar no resultado" e "continue" (10/12/2026) |
| Contexto | [Roteiro](2026-11-04-roteiro-motor.md) (linha 7 e pendências); [UC-SIM-003](../product/use-cases/uc-sim-003-sugerir-aquecimento.md); [RN-SIM-001, 008, 009 e 011](../product/rules/simulation.md); [códigos](../product/rules/README.md); [PDR-0020](../pdr/0020-modos-de-simulacao-e-aquecimento.md); [ADR-0011](../adr/0011-motor-de-simulacao-e-esquema.md) (item 7); [ADR-0013](../adr/0013-erros-esperados.md); [ADR-0009](../adr/0009-estrategia-de-testes.md); [ADR-0014](../adr/0014-log-e-exp-do-motor.md); [ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md) (item 8); [pesquisa da literatura do motor](../research/literatura-do-motor.md), seção do MSER-5; [pesquisa da saída das replicações](../research/saida-das-replicacoes.md), seção 5; [pesquisa do corte do aquecimento](../research/corte-do-aquecimento-e-testes-em-regime.md); [`sim-engine.md`](../architecture/sim-engine.md); [`code-style.md`](../architecture/code-style.md) seções 3, 7 e 10; [pesquisa do assistente de aquecimento e do aviso do turno](../research/assistente-de-aquecimento-e-aviso-do-turno.md); [PDR-0024](../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md) |
| Roteiro | [Esquema da planta e motor (marco 1)](2026-11-04-roteiro-motor.md), sub-plano 7 |

**Objetivo:** a função pública `suggestWarmup` roda 5 replicações piloto de um cenário de regime estável e aplica o MSER-5 à série média de vazão, WIP e lead time. Ela sugere o maior dos cortes e estende as pilotos enquanto o corte é inválido, até 10 tentativas. O aviso do turno (RN-SIM-011) passa a comparar, por replicação, o WIP médio da segunda metade do turno com o do turno inteiro (PDR-0024).

**Arquitetura:** o MSER-5 é uma função pura sobre números (ADR-0011, item 7).
- **`stats/`:** lotes, truncamento e validade do corte (`mser.ts`); a série média entre replicações (`mean-series.ts`); os cortes de cada indicador (`warmup-cuts.ts`).
- **`modes/`:**
  - `suggestWarmup` (`suggest-warmup.ts`) roda as pilotos com a mesma `compilePlant` e a mesma `simulateReplication` do `run`, sobre uma cópia da planta em que o cenário vira um turno sem aquecimento;
  - o laço das replicações e o `PLANT_DEADLOCK` saem do `run` para uma função comum (`simulate-replications.ts`);
  - o aviso do turno fica em `transient-warning.ts`.
- **Extensão:** simula de novo desde 0, com a piloto mais longa. A parte já simulada sai igual (RN-SIM-001), e o 6c não muda.

**Regras e registros:**
- UC-SIM-003: cenário principal e extensões 2a, 4a e 4b;
- RN-SIM-009 (fecha o "Em aberto");
- RN-SIM-011 (troca o critério);
- RN-SIM-001 (versão 0.4.0) e RN-SIM-008 (séries desde o início, sem corte);
- PDR-0020, PDR-0023 e PDR-0024 (substitui o PDR-0023);
- ADR-0011, ADR-0013, ADR-0009, ADR-0014 e ADR-0015.
- O "Em aberto" do ADR-0011 ("número de replicações piloto ... e de tentativas") não é editado, porque o ADR já foi aceito: a resposta fica na RN-SIM-009.

## Restrições globais

- **Entrada já validada** pelo `validatePlant` (ADR-0008). O cenário pedido precisa estar no modo regime estável; outro modo é defeito de quem chama (`Error` sem `code`, ADR-0013). O `warmupMin` do cenário é ignorado e pode ser `null`.
- **Determinismo** (RN-SIM-001): a sugestão depende só da planta, do cenário e da versão do motor. Sem `Math.random`, sem relógio, e toda iteração em ordem conhecida.
- **Nada de `Math` aproximado** nem `**` (ADR-0014). O MSER-5 só usa soma, subtração, multiplicação e divisão. `Math.ceil`, `Math.round` e `Math.max` são exatos e permitidos.
- **Valores do MSER-5** (AutoSimOA, analisador final, e Hoad e Robinson 2011, na pesquisa da literatura do motor):
  - 5 replicações piloto;
  - pelo menos 100 observações (fatias de 60 s);
  - lotes de 5 observações; as que não fecham um lote ficam no fim e são descartadas;
  - a busca para quando restam 5 lotes;
  - o corte é válido só se 2d ≤ b − 5 (Lsol ≤ ⌊m(b₀ − c)/2⌋, com c = 5);
  - cada nova tentativa acrescenta ⌊b₀/10⌋ lotes (10%, arredondado para baixo);
  - depois de 10 cortes inválidos seguidos, para.
- **Erros** (ADR-0013):
  - `SIMULATION_LIMIT_EXCEEDED` e `PLANT_DEADLOCK` com os mesmos detalhes do `run`;
  - mensagens só com IDs e números (ADR-0007).
- **Resultado em dados simples:** números, textos, `null` e vetores. Ele cruza o `postMessage`.
- **Nenhuma dependência nova.**

## Decisões tomadas com o usuário

| Pergunta | Resposta | Data |
| --- | --- | --- |
| Valores do MSER-5 | Os do AutoSimOA (seção "Restrições globais"), com a variante que busca na série toda menos a cauda e depois rejeita o corte fora da primeira metade; divisor (b − d)²; empate no menor d (White, Cobb e Spratt 2000: "any ties are resolved by selecting the earliest truncation point"); resto descartado no fim; +10% sobre b₀ (estimativa: a fonte escreve ⌊z·b₀⌋, lido como o b₀ da primeira tentativa) | 09/12/2026 (aceitos sem objeção) |
| Pilotos com aquecimento 0 | Sim: o `warmupMin` do cenário é ignorado | 09/12/2026 (aceito sem objeção) |
| Lead time nas fatias sem saída | O lote de lead time é a média ponderada pelas saídas, juntando as 5 fatias do lote e as 5 pilotos. Os lotes vazios do começo entram no corte desse indicador (palpite). Um lote vazio depois do primeiro com saída, ou nenhuma saída, deixa o lead time sem corte, e a sugestão usa só vazão e WIP | 09/12/2026 |
| Comprimento das pilotos | A duração do cenário, arredondada para cima em minutos inteiros, com mínimo de 100 min | 09/12/2026 |
| Sequências das pilotos | Replicações 100 a 104, que nenhuma execução usa (o esquema permite no máximo 100 replicações, numeradas de 0 a 99) | 09/12/2026 |
| Aviso da RN-SIM-011 | Trocar o limite de 0,85 pelo corte do MSER-5 na série média de WIP do turno: avisa quando o corte passa de um quarto da duração. Turno com menos de 100 min inteiros não avisa. **Substituída** pela linha de 10/12/2026 sobre o PDR-0024 | 09/12/2026 |
| Como estender as pilotos | Simular de novo desde 0, com a duração maior (opção A). A pergunta surgiu porque o continuar acha a replicação salva pela posição (`itemAt(savedState.replications, replication)`), e a piloto 100 não tem posição 100 | 09/12/2026 |
| Código do aviso | Código novo `LONG_TRANSIENT` com `{ cutMin }`, no lugar de `HIGH_BOTTLENECK_LOAD`; a constante `SHIFT_LOAD_WARNING_RATIO` vira `SHIFT_TRANSIENT_WARNING_FRACTION = 0.25`. **Substituída** pela linha de 10/12/2026 sobre o PDR-0024 | 09/12/2026 |
| O critério novo contraria o item 4 do PDR-0020 (achado do revisor) | Um PDR novo, "Proposto", que substitui só esse item: [PDR-0023](../pdr/0023-aviso-de-transiente-longo-no-turno.md) | 10/12/2026 |
| Arredondamento dos +10%, fim da busca do corte e lead time na série do gráfico | ⌊b₀/10⌋ lotes, como a fonte (revisto em 10/12/2026; antes ⌈b₀/10⌉, palpite); d de 0 a b − 6 (AutoSimOA, "b₀ − c test statistic values"; KSL e kim-convergence também); a série devolvida usa o lead time ponderado pelas saídas, o mesmo dos lotes do MSER-5, e difere um pouco da série do `run`, que usa a média simples | 10/12/2026 |
| A literatura sustenta o plano? ([pesquisa](../research/assistente-de-aquecimento-e-aviso-do-turno.md), três frentes e um debate de três revisores) | O MSER-5 se sustenta, com a validade 2d ≤ b − 5 e a extensão de ⌊b₀/10⌋ lotes da fonte, o corte inválido sem `cutMin`, e dois testes novos (o prefixo da piloto estendida e a linha de tempos fixos de 76 s/50 s). O aviso do PDR-0023 não se sustenta e é trocado pelo do PDR-0024. A versão 0.4.0 e o golden ficam na tarefa 4 | 10/12/2026 (recomendações do relatório; revisão aprovada pelo usuário) |
| Aviso da RN-SIM-011 (revisto) | A regra do [PDR-0024](../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md): por replicação, g = WIP médio da segunda metade − WIP médio do turno, nas fatias de 1 min inteiras; avisa quando a média de g passa de 10% da média da segunda metade e o IC de 95% de g fica acima de 0. Código `LONG_TRANSIENT` com `{ wipAverage, secondHalfWipAverage }`. Aceito em 10/12/2026 | 10/12/2026 |
| Esperado da planta de exemplo e aviso com uma replicação (tarefa 4) | O teste da demo passa a esperar `[{ code: 'LONG_TRANSIENT' }]` no cenário `base`, sem fixar os WIPs. Uma replicação só não tem intervalo e não avisa; a frase entra na RN-SIM-011 na tarefa 5 | 10/12/2026 |

## Decisões técnicas deste plano

| Pendência ou lacuna | Decisão | Motivo |
| --- | --- | --- |
| Assinatura | `suggestWarmup(plant: Plant, scenarioId: string, options: Pick<RunOptions, 'limits'>): WarmupSuggestion` | O roteiro fixou `suggestWarmup(plant, scenarioId, options)`. As pilotos não gravam log nem usam estado salvo, então só os tetos entram |
| Como as pilotos rodam | Uma cópia da planta em que o cenário pedido vira `{ ...scenario, mode: 'shift', warmupMin: null, durationH: sliceCount / 60 }`, compilada pela `compilePlant` com `{ limits, recordLog: false }`, e `simulateReplications(compiled, [100, 101, 102, 103, 104], options)` | Reusa a compilação inteira: tetos, `EMPTY_TRUNCATION` e `STREAM_COLLISION` saem com os caminhos certos, porque o cenário fica na mesma posição. `Math.round(sliceCount / 60 × 3600)` devolve `sliceCount × 60` |
| Número da primeira piloto | `PILOT_FIRST_REPLICATION = 100`, constante interna em `suggest-warmup.ts`. Um teste confere que ela é igual a `PLANT_LIMITS.maxReplicationCount` | O motor não pode importar valores do `@takt/plant-schema` (ADR-0015, item 2), mas os specs podem |
| Comprimento inicial | n₀ = máx(⌈`durationSec` / 60⌉, 100) fatias, com `durationSec = Math.round(durationH × 3600)`, como na compilação | Só fatias inteiras: uma última fatia mais curta teria menos saídas e puxaria a vazão para baixo |
| Extensão | Tentativa k (k = 0 a 9): n₀ + k × 5 × ⌊b₀ / 10⌋ fatias, com b₀ = ⌊n₀ / 5⌋. No máximo 10 tentativas, e cada uma simula desde 0 | +10% dos lotes sobre b₀, arredondado para baixo como na fonte (AutoSimOA, ⌊z·b₀⌋). Como n₀ ≥ 100, b₀ ≥ 20 e o passo nunca é 0. Com n₀ = 100, cada tentativa acrescenta 10 fatias. O custo extra só aparece quando o corte é inválido; no pior caso, a soma das 10 tentativas dá cerca de 14,5× a primeira (estimativa) |
| Série média | `meanSeriesOf(series: readonly (readonly SeriesSlice[])[]): MeanSeriesSlice[]`, fatia por fatia: a média das saídas e do WIP entre as replicações, e o lead time ponderado pelas saídas, `Σ(lead × saídas) / Σ saídas`, `null` sem saída em nenhuma. A média de valores iguais devolve o valor (`meanOf`, a mesma regra do `estimateMean`) | É a "série média" do UC-SIM-003, que vai para o gráfico. A regra dos valores iguais faz 5 pilotos iguais (as de uma linha de tempos fixos) darem exatamente a série de cada uma; sem ela, o arredondamento de Σx/k desempataria os cortes. A série só fica constante quando o período da linha divide 300 s (ver "Linha de tempos fixos") |
| Lotes | `toBatchMeans(values: readonly number[]): number[]`: médias de grupos de 5 seguidos, pela `meanOf`, descartando o resto no fim | Pasupathy e Schmeiser (2010): o resto fica no fim |
| Estatística e empate | `mserTruncation(batchMeans: readonly number[]): number` devolve o d de 0 a b − 6 que minimiza Σⱼ≥d (Yⱼ − Ȳd)² / (b − d)², com empate no menor d. A soma dos quadrados de cada cauda vem da recorrência de Welford, do fim para o começo, em O(b). Com 5 lotes ou menos, `Error` sem `code` (defeito) | A busca para quando restam 5 lotes, então a última cauda tem 6. A recorrência de Welford dá soma exatamente 0 numa cauda de valores iguais, porque cada desvio é 0. Assim, um degrau sem ruído corta exatamente no fim dele. As somas acumuladas da pesquisa, com a média global subtraída, deixam resíduos de arredondamento nas caudas constantes |
| Validade | `isValidTruncation(truncatedBatchCount: number, batchCount: number): boolean` = `2 × d <= b − 5` | Lsol ≤ ⌊m(b₀ − c)/2⌋ (AutoSimOA, analisador final), com c = 5, comparado sem divisão. Só difere do `<` com b ímpar (b = 21, d = 8) |
| Corte de cada indicador | `cutsOf(series: readonly MeanSeriesSlice[]): WarmupCuts`, com `WarmupCuts = { throughput, wip, leadTime }`, cada um `IndicatorCut`:<br>• **vazão:** MSER-5 sobre as saídas médias por fatia;<br>• **WIP:** sobre o WIP médio;<br>• **lead time:** lotes ponderados pelas saídas. Sendo j₀ o primeiro lote com saída: sem nenhum, ou com um lote vazio depois de j₀, `{ status: 'noData' }`; se `2 × j₀ > b − 5`, `{ status: 'invalid' }`; senão, d = j₀ + `mserTruncation` dos lotes de j₀ em diante.<br>Nos três, o d final passa por `isValidTruncation(d, b)`; no lead time, também quando j₀ é válido e j₀ + d′ não é.<br>O corte em minutos é `d × MSER_BATCH_SIZE × SERIES_SLICE_SEC / 60` (5 × d), pela função `truncationMinOf(truncatedBatchCount: number): number` em `mser.ts` | Decisão do usuário sobre o lead time. A vazão por hora seria só uma escala da contagem por fatia, e o mínimo do MSER não muda com a escala |
| `IndicatorCut` | `{ status: 'valid'; cutMin: number } \| { status: 'invalid' } \| { status: 'noData' }` | O corte inválido não é um resultado: pelo AutoSimOA, ele pede mais dados. Tirar um campo de um contrato publicado quebra quem o usa, e acrescentar depois não (pesquisa, divergência 1). A interface explica o lead time sem corte |
| Tentativa válida | A vazão e o WIP têm corte válido, e o lead time tem corte válido ou `noData`. A sugestão é o maior `cutMin` dos cortes válidos (RN-SIM-009) | Decisão do usuário: o lead time sem dados não invalida |
| Resultado | `WarmupSuggestion`:<br>• `engineVersion`, `rng: 'MRG32k3a'`, `scenarioId`, `seed`, como o `RunResult` (RN-SIM-001);<br>• `pilotReplications: readonly number[]` (100 a 104);<br>• `attemptCount` (de 1 a 10);<br>• `pilotDurationSec`, a duração da última tentativa;<br>• `warmupMin: number \| null`, a sugestão, `null` depois de 10 tentativas inválidas (4b);<br>• `cuts: WarmupCuts`, os da última tentativa;<br>• `series: readonly MeanSeriesSlice[]`, a série média da última tentativa | O UC-SIM-003 pede a sugestão, o corte de cada indicador e as séries médias. A versão, a semente e as replicações reproduzem a sugestão (RN-SIM-001) |
| Sugestão acima da duração | Devolvida como está. Com um cenário mais curto que as pilotos (menos de 100 min), o corte pode passar da duração do cenário; aplicado, a compilação recusa com `INVALID_WARMUP` | O usuário aceita ou edita (RN-SIM-009), e a recusa já tem código. Cortar ou marcar a sugestão seria uma regra que ninguém pediu |
| Linha de tempos fixos | Sem tratamento especial. Quando o período da linha não divide 300 s, os lotes oscilam e o MSER-5 acha cortes espúrios: 20 a 130 min, ou nenhuma sugestão, em cerca de 10% a 15% dos ciclos, contra um transiente real de 1 a 4 min (estimativa dos revisores, conferida no motor 0.3.0). Fica na RN-SIM-009 como limite conhecido e num teste | Cortar demais não cria viés, e os ciclos redondos de aula (60 a 150 s) dão de 0 a 10 min. Detectar a cauda periódica ou mudar o lote seria regra nova sem fonte (pesquisa, seção 2) |
| Laço das replicações | `simulateReplications(compiled: CompiledPlant, replications: readonly number[], options: RunOptions): CompletedReplication[]` em `modes/simulate-replications.ts`, tirado do `run`. Grava o log só da primeira da lista (quando `recordLog`) e, depois de rodar todas, lança `PLANT_DEADLOCK` com `deadlockedCount`, `replicationCount` = tamanho da lista e a primeira travada | O `run` e as pilotos precisam do mesmo laço e do mesmo erro. O `run` passa `[0, ..., N − 1]` e não muda de comportamento |
| Aviso do turno | `transientWarningsOf(series: readonly (readonly SeriesSlice[])[]): RunWarning[]` em `modes/transient-warning.ts` (PDR-0024):<br>• em cada replicação, só as fatias de `SERIES_SLICE_SEC` inteiros; com n < 2 delas em alguma replicação, `[]`;<br>• aᵢ = `meanOf` do WIP das n fatias; hᵢ = `meanOf` do WIP das últimas ⌊n/2⌋; gᵢ = hᵢ − aᵢ;<br>• `estimateMean(g)` dá ḡ e a meia-largura; h̄ = `meanOf(h)`;<br>• avisa `{ code: 'LONG_TRANSIENT', wipAverage: meanOf(a), secondHalfWipAverage: h̄ }` quando `ḡ − halfWidth > 0` e `ḡ > SHIFT_WIP_DEFICIT_WARNING_RATIO × h̄`. Exatamente 10% não avisa, e h̄ = 0 não avisa.<br>O `run` chama só no turno, com as séries das replicações completas | As replicações são independentes, então o IC t de uma diferença por replicação é o de Law (WSC 2023), o mesmo do gargalo (RN-SIM-020). Sem a trava do IC, o alarme falso chega a 31% com N = 5 (pesquisa, seção 5). O `run` deixa de depender do MSER-5. A regra fica num lugar só: a constante (code-style, seção 2) |
| Constante exportada | `SHIFT_WIP_DEFICIT_WARNING_RATIO = 0.1`, definida em `modes/transient-warning.ts`, substitui `SHIFT_LOAD_WARNING_RATIO` no `index.ts` | PDR-0024 (estimativa). A interface pode citar o valor no texto do aviso |
| Versão do motor | `0.3.0` → `0.4.0` na tarefa 4, com a entrada `0.4.0` do `GOLDEN_RUNS` sobre [turno, regime estável, continuar do turno, sugestão do regime estável] | O aviso muda o resultado do turno (RN-SIM-001). A sugestão entra na impressão para que uma mudança nela também exija versão nova |
| Teste no M/M/1 | Corte válido nos três indicadores; e, com o aquecimento sugerido, o WIP médio na faixa [3,4; 4,6] do teste do 6b, em vez de "o IC cobre L = 4" do roteiro | A pesquisa do corte do aquecimento mostra que "alvo dentro do IC de 95%" falha por acaso em 5% das mudanças no consumo de aleatórios. A faixa fixa do 6b quase nunca falha à toa |
| Referência da recorrência | Welford, B. P. 1962. "Note on a method for calculating corrected sums of squares and products". *Technometrics* 4(3): 419–420. Já está em `references.md` (pesquisa de 10/12/2026); a tarefa 2 só confere a entrada | Fórmula da literatura no código leva a fonte numa linha (comments.md) |

## Foco de revisão

1. Cenário que não é de regime estável: `Error` sem `code`.
2. Regime estável com `warmupMin` `null` ou com valor: a mesma sugestão.
3. Cenário com menos de 100 min: as pilotos rodam 100 min.
4. Cenário com duração fora de minutos inteiros (7230 s): as pilotos rodam 7260 s.
5. Série constante: corte 0, sem resíduo de arredondamento.
6. Degrau sem ruído: corte exatamente no fim do degrau.
7. Corte no limite da validade: com b = 20, d = 7 é válido e d = 8 é inválido; com b = 21, d = 8 é válido e d = 9 é inválido.
8. Observações que não fecham um lote: 1003 dá os mesmos lotes que 1000.
9. Lead time: nenhuma saída, lote vazio no meio, lotes vazios no começo, primeira saída depois da metade, e lote com saídas de pesos diferentes.
10. Corte inválido que fica válido numa tentativa seguinte (4a), e 10 inválidos seguidos (4b).
11. Pilotos que passam do teto de duração ou do teto de eventos (2a), na primeira tentativa ou numa extensão.
12. Piloto que trava: `PLANT_DEADLOCK` com a replicação da piloto.
13. Sugestão maior que a duração de um cenário curto: devolvida como está.
14. Determinismo: duas sugestões iguais, e as pilotos usam as replicações 100 a 104.
15. Aviso do turno: déficit de exatamente 10% (não avisa), acima (avisa), ruído com o IC cruzando 0 (não avisa), h̄ = 0, menos de 2 fatias inteiras, última fatia mais curta, número ímpar de fatias, e regime estável e continuar sem aviso.
16. Planta de exemplo: conferir quais dos três cenários avisam, com várias sementes, N = 5 e 30, e o controle no modo continuar.
17. Linha de tempos fixos cujo período não divide 300 s: o corte espúrio fica fixado num teste.
18. Extensão: as primeiras fatias da piloto estendida são iguais às da piloto curta.

## Segurança

| Ameaça (ADR de origem) | Como este plano trata | Tarefa e teste |
| --- | --- | --- |
| Planta desenhada para travar o motor (ADR-0011) | Cada piloto respeita o teto de eventos e o de duração, inclusive a estendida. São no máximo 10 tentativas de 5 pilotos, então o trabalho total fica abaixo de 50 vezes o teto de eventos | 3: `UC-SIM-003: pilots longer than the duration limit throw SIMULATION_LIMIT_EXCEEDED`; `UC-SIM-003: a pilot past the event limit throws SIMULATION_LIMIT_EXCEEDED with its replication` |
| Linha travada que devolve números (ADR-0011, RN-SIM-017) | A piloto travada lança `PLANT_DEADLOCK`, como no `run`; nenhuma sugestão sai de pilotos travadas | 3: `RN-SIM-017: a pilot that deadlocks throws PLANT_DEADLOCK` |
| Erro esperado que perde o `code` no `postMessage` (ADR-0013) | Os erros são os do `run`, e a sugestão é feita de dados simples | 3: os testes de erro conferem `code` e `details` |
| Dado do usuário em erro ou log (ADR-0007) | Nenhuma mensagem nova leva texto da planta, só IDs e números | Revisão de código |
| Código do motor acessando o DOM ou a rede (ADR-0011) | Sem mudança: `tsc` sem `DOM` e lint | — |

## Plano de testes

| Requisito, regra ou linha do foco de revisão | Nível | Teste | Tarefa |
| --- | --- | --- | --- |
| MSER-5 (focos 5 a 8) | unitário | `meanOf` (tabela); `RN-SIM-009: MSER-5 batches drop the observations that do not fill a batch at the end`; `RN-SIM-009: a batch of equal observations has that value as its mean`; `RN-SIM-009: MSER-5 cuts nothing from a constant series`; `RN-SIM-009: MSER-5 cuts a step without noise where it ends: $k batches`; `RN-SIM-009: MSER-5 picks the batch that leaves the smallest squared standard error`; `RN-SIM-009: MSER-5 needs more than 5 batches`; `RN-SIM-009: a cut is valid only in the first (b − 5)/2 batches: $d of $b` | 2 |
| MSER-5 em qualquer série | propriedade | `RN-SIM-009: MSER-5 cuts nothing from any constant series`; `RN-SIM-009: MSER-5 cuts any step without noise where it ends` | 2 |
| Série média e cortes (focos 9, 17 e 18) | unitário | `RN-SIM-009: the mean series averages each slice over the replications`; `RN-SIM-009: the mean lead time of a slice weighs each replication by its exits`; `RN-SIM-009: each indicator gets its own MSER-5 cut, in minutes`; `RN-SIM-009: a cut past the first (b − 5)/2 batches is invalid: $slices slices`; `RN-SIM-009: a lead time batch weighs each slice by its exits`; `RN-SIM-009: the batches before the first exit count in the lead time cut`; `RN-SIM-009: lead time whose first exit comes in the second half is invalid`; `RN-SIM-009: lead time has no cut when no part leaves`; `RN-SIM-009: lead time has no cut when a batch after the first exit has none` | 3 |
| UC-SIM-003 (focos 1 a 4, 10 a 14) | unitário | ver a tarefa 3 | 3 |
| UC-SIM-003 no M/M/1 | literatura | `UC-SIM-003: M/M/1 with ρ = 0.8 gets a valid cut for each indicator`; `UC-SIM-003: M/M/1 with ρ = 0.8 run with the suggested warm-up holds 4 parts` | 3 |
| RN-SIM-011 (focos 15 e 16) | unitário | ver a tarefa 4 | 4 |
| RN-SIM-001 | unitário | `RN-SIM-001: a shift, a steady-state and a continue run and a warm-up suggestion give the fingerprint recorded for this engine version` (entrada `0.4.0`) | 4 |

- **Níveis:**
  - **Unitário:** funções puras do MSER-5 com séries sintéticas, e `suggestWarmup` e `run` com plantas pequenas de tempos fixos, cujos valores são calculados à mão abaixo.
  - **Propriedade:** fast-check com `seed: 42` (ADR-0009) sobre o MSER-5.
  - **Literatura:** o M/M/1 da RN-SIM-009.
  - Integração, API e ponta a ponta não se aplicam: o motor não tem banco, rota nem interface.
- **Dados de teste:**
  - **Construtores:** `makeFixedSource`, `makeFixedStation`, `makeConveyor`, `makeSink`, `makeLinePlant` e `makeScenario`, validados por `requireValidPlant`. Séries sintéticas por um auxiliar novo, `makeMeanSeries`, com o spec ao lado.
  - **Linha equilibrada:** fonte fixa de 60 s, estação fixa de 50 s e regime estável de 100 min. A primeira chegada é em 60 s (RN-SIM-018), e cada peça sai 50 s depois.
    - WIP: 0 na fatia 0 e 50/60 nas outras, então o corte é 1 lote (5 min).
    - Saídas: 0 na fatia 0 e 1 nas outras, então o corte é 5 min.
    - Lead time: 50 s em todos os lotes, então o corte é 0.
    - Sugestão: 5 min na primeira tentativa, com pilotos de 6000 s.
    - No turno de 100 min, o WIP médio é 0,99 × 50/60 = 0,825 e o da segunda metade é 50/60: déficit de 1%, não avisa.
  - **Linha de ciclo quebrado:** fonte fixa de 76 s, estação fixa de 50 s, regime estável de 100 min. Vazão e WIP `{ status: 'valid', cutMin: 35 }` na primeira tentativa, lead time `{ status: 'valid', cutMin: 0 }`, sugestão de 35 min (estimativa dos revisores M e S, calculada fora do motor; o valor do motor vai ao usuário no vermelho). O transiente real é de cerca de 2 min.
  - **Esteira de 50 min:** fonte fixa de 60 s com fila de 10, esteira de 50 m a 1 m/min (trânsito de 3000 s) com capacidade de 100 (espaçamento de 30 s), expedição, e regime estável de 100 min.
    - WIP: k na fatia k até a fatia 50, e 50 daí em diante. Constante a partir do lote 10, então o corte é de 50 min, válido a partir de b = 25.
    - Saídas: a primeira em 3060 s (fatia 51), então o lote 10 tem média 0,8 e os seguintes têm 1. O corte é de 55 min, válido a partir de b = 27.
    - Lead time: 3000 s, com o primeiro lote com saída em j₀ = 10, então o corte é de 50 min.
    - Tentativas: b = 20, 22, 24, 26 e 28. A quinta é a primeira válida, com pilotos de 8400 s e sugestão de 55 min.
  - **Esteira de 60 min, cenário de 60 min:** a mesma planta com esteira de 60 m. As pilotos começam em 100 min. Cortes: WIP 60, lead time 60 e vazão 65 min, válidos a partir de b = 31 (a tentativa com b = 30 ainda é inválida). Sétima tentativa, pilotos de 9600 s e sugestão de 65 min, acima dos 60 min do cenário.
  - **Linha sobrecarregada:** fonte fixa de 30 s com fila de 1000, estação fixa de 50 s, e 100 min.
    - WIP: sobe 4 peças por lote de 300 s, com o mesmo desenho em todo lote depois do primeiro. Num trecho linear, Σ(Y − Ȳ)²/m² = s²(m² − 1)/(12m) cresce com o tamanho m da cauda, então o mínimo fica na última cauda, d = b − 6, que é inválida.
    - Lead time: sobe 120 s por lote, com o mesmo argumento.
    - Saídas: 5 no lote 0 e 6 nos outros, então o corte é de 5 min, válido.
    - 10 tentativas inválidas (b final 38): `warmupMin` `null`, pilotos de 11.400 s, e WIP e lead time `{ status: 'invalid' }`.
    - No turno de 100 min, o WIP médio das 100 fatias é 8119/200 = 40,595, e o das fatias 50 a 99 é 303/5 = 60,6: déficit de 33%, igual em toda replicação (meia-largura 0): avisa.
  - **Planta sem saída:** fonte fixa de 7200 s (nenhuma chegada nos 100 min). Vazão 0, WIP 0 e lead time `noData`; sugestão de 0 min.
  - **M/M/1:** o `makeMm1Plant` (chegadas exponenciais de 75 s, serviço exponencial de 60 s, 510.000 s, 10 replicações). Hoje ele é privado do `literature-steady-state.spec.ts` e do `.long.spec.ts`. A tarefa 3 o move para `tests/helpers/mm1-plant.ts`, com o spec ao lado, porque o terceiro uso pediria a terceira cópia (code-style, seção 2), e ele passa a receber `warmupMin` como parâmetro.
  - **Linha que trava:** a `reworkLoopPlant()` (`test-plants.ts`), que trava em 35 s em toda replicação, com um cenário de regime estável de 100 min.
  - **Planta com sorteios:** a `fullPlant` (`test-plants.ts`) num regime estável de 100 min, para os testes de determinismo e das replicações 100 a 104. Numa planta de tempos fixos, toda replicação dá a mesma série, e esses testes passariam com qualquer replicação.
  - Os valores de tempos fixos acima foram calculados à mão. Se algum der diferente no vermelho, a execução para e mostra ao usuário, em vez de trocar o esperado.
- **Metas:** 90% de linhas e ramificações; mutação de pelo menos 80% (ADR-0009). Os arquivos novos são mutados sozinhos nas tarefas 2 a 4, e o motor inteiro na tarefa 5.
- **Como rodar:**
  - `pnpm nx test sim-engine`;
  - `pnpm nx test sim-engine --coverage`;
  - `pnpm nx lint sim-engine`;
  - `pnpm nx typecheck sim-engine`;
  - `pnpm nx run sim-engine:mutate`;
  - `pnpm exec prettier --check .`;
  - mutação de arquivos escolhidos: `pnpm exec stryker run libs/sim-engine/stryker.config.mjs --mutate "<arquivos>" --reporters clear-text`.

## Desvios do guia de estilo

Nenhum.

## Registros novos propostos

[PDR-0024](../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md), aceito em 10/12/2026: substitui o PDR-0023 inteiro, depois que a pesquisa mostrou, no motor, que o corte do MSER-5 acima de um quarto do turno avisa quase igual com e sem viés. A aceitação escreveu a RN-SIM-011 nova; a tarefa 1 escreve os códigos e o parágrafo "Aviso".

Antes: [PDR-0023](../pdr/0023-aviso-de-transiente-longo-no-turno.md), aceito em 10/12/2026: substitui o item 4 do [PDR-0020](../pdr/0020-modos-de-simulacao-e-aquecimento.md), aceito, que decide o "aviso de utilização do gargalo". O critério novo da RN-SIM-011 não mede mais o gargalo, e um plano não quebra um PDR aceito (CLAUDE.md). O usuário escolheu o registro novo e o aceitou em 10/12/2026. A RN-SIM-011 derivada é escrita na tarefa 1. O ADR-0011 só delega o MSER-5 a uma função pura e não precisa de registro novo.

## Cerimônia observada

Nenhuma.

---

## Tarefa 1: regras, códigos, caso de uso, glossário e roteiro

**Arquivos:**
- Modificar:
  - `docs/product/rules/simulation.md` (RN-SIM-009 e 011);
  - `docs/product/rules/README.md` (tabela de avisos);
  - `docs/product/simulation.md` (aviso do turno);
  - `docs/product/use-cases/uc-sim-003-sugerir-aquecimento.md`;
  - `docs/product/glossary.md`;
  - `docs/plans/2026-11-04-roteiro-motor.md`;
  - `docs/plans/README.md`;
  - `docs/research/literatura-do-motor.md`.

- [x] **Passo 1: RN-SIM-009.** Escrever, no enunciado ou em "Quando violada", os detalhes:
  - os valores do AutoSimOA e as escolhas da tabela "Decisões tomadas com o usuário": variante, divisor, empate e fim da busca (com as fontes), resto, validade 2d ≤ b − 5, +⌊b₀/10⌋ lotes e 10 tentativas;
  - as pilotos: replicações 100 a 104, desde o vazio, com aquecimento 0, pela duração do cenário em minutos inteiros e no mínimo 100 min;
  - a extensão, que simula de novo desde 0;
  - o lead time em lotes ponderados, e os casos sem corte;
  - a tentativa válida;
  - a sugestão em minutos, múltiplo de 5;
  - as pilotos separadas das replicações da execução (Law 2015, §9.5.2);
  - os limites conhecidos, uma linha cada: linha de tempos fixos cujo período não divide 5 min (corte espúrio de até 130 min, ou sem sugestão); lead time sem corte em linhas lentas, com a sugestão que pode não cobrir o lead time das primeiras peças; sugestão que varia com a semente quando o enchimento é longo; ao comparar cenários, usar o maior aquecimento sugerido (RN-SIM-010);
  - a origem: pesquisa da literatura do motor, pesquisa do assistente de aquecimento e do aviso do turno, e decisões do usuário de 09 e 10/12/2026.
  - Tirar a linha "Em aberto".
- [x] **Passo 2: RN-SIM-011** (a aceitação do PDR-0024 já escreveu a regra em 10/12/2026; este passo só confere o texto abaixo).
  - Novo título: "Aviso de transiente longo no turno".
  - Novo enunciado: no modo turno, por replicação, g = WIP médio da segunda metade (últimas ⌊n/2⌋ fatias de 1 min inteiras) − WIP médio do turno. O resultado avisa quando a média de g passa de 10% da média da segunda metade e o IC de 95% de g fica acima de 0. Exatamente 10% não avisa; menos de 2 fatias inteiras não avisa.
  - "Padrão" 0,1, como estimativa da pesquisa da saída das replicações, seção 5.
  - Origem: PDR-0024.
  - Exemplo: "WIP médio do turno: 36,4; da segunda metade: 42,5. Neste turno, o WIP e o lead time medem sobretudo o enchimento da linha; para um turno que já começa com peças, use o modo continuar; para a capacidade de longo prazo, o regime estável."
  - Tirar o "Em aberto".
- [x] **Passo 3: códigos.** Em `rules/README.md`, a linha `HIGH_BOTTLENECK_LOAD` vira `LONG_TRANSIENT`, com a descrição nova e os detalhes `{ wipAverage, secondHalfWipAverage }`.
- [x] **Passo 4: `simulation.md`.**
  - O parágrafo "Aviso" passa a descrever o critério do PDR-0024, sem o 0,85.
  - A linha "MSER-5 no M/M/1" da tabela de validação passa ao critério novo: corte válido nos três indicadores, e o WIP médio na faixa [3,4; 4,6] com o aquecimento sugerido.
- [x] **Passo 5: UC-SIM-003.**
  - **Passo 2:** pilotos 100 a 104, pela duração do cenário em minutos inteiros e no mínimo 100 min.
  - **Garantia de sucesso:** tentativas e duração das pilotos, e o lead time que pode ficar sem corte.
  - **4a:** +10% dos lotes iniciais, simulando de novo.
  - **4b:** 10 tentativas.
  - O que o aluno lê, uma linha por caso: "sem sugestão" (4b); o corte inválido não é desenhado como corte; "lead time: sem corte", com o motivo; a sugestão maior que a duração pede aumentar a duração; o corte 0 vem explicado; numa planta sem variabilidade, o gráfico manda.
  - **1a (nova):** a planta ou o cenário não pode rodar (`INVALID_PLANT`, como no UC-SIM-002).
  - **"Regras e decisões":** tirar o "Pendente na regra".
  - **Data:** atualizar.
- [x] **Passo 6: glossário.**
  - "Aquecimento" → `warmup` (`warmupMin`);
  - "Replicação piloto" → `pilot replication` (`pilotReplications`);
  - "Corte (do aquecimento)" → `cut` (`cutMin`);
  - "Sugestão de aquecimento" → `WarmupSuggestion`;
  - atualizar a data.
- [x] **Passo 7: roteiro.**
  - Linha 7: "Em andamento", com o link deste plano.
  - Pendências do 7 marcadas como decididas, com as respostas: o lead time `null` no MSER-5, o aviso da RN-SIM-011, os valores do AutoSimOA e a extensão 2a.
  - A nota "(se escolher guardar o estado, passa a depender do 6c ...)" recebe a resposta: simula de novo e não depende do 6c.
  - A célula "Testes que provam a entrega" da linha 7 troca "IC da média truncada cobre L = 4" pela faixa [3,4; 4,6].
- [x] **Passo 8: índice.** A linha deste plano entra em `docs/plans/README.md`, com status "Aprovado" quando o usuário aprovar.
- [x] **Passo 9: pesquisa da literatura do motor.** Três correções que a pesquisa nova pede em `docs/research/literatura-do-motor.md`: a variante da primeira metade detecta o corte inválido quando o mínimo cai em ⌊n/2⌋; a citação "will increasingly underestimate the truncate point..." fica marcada como não encontrada; as pilotos separadas passam a ter fonte (Law 2015, §9.5.2).
- [x] **Passo 10:** `pnpm exec prettier --check .` · Esperado: sem avisos.

**Diferenças na execução (10/12/2026):**
- **RN-SIM-011 (passo 2):** já escrita no aceite do PDR-0024; conferida contra o texto do passo, sem mudança.
- **RN-SIM-009:** os limites conhecidos ficaram num item próprio, "Limites conhecidos", depois de "Quando violada", em vez de soltos no enunciado.
- **UC-SIM-003:** além do pedido no passo 5, a extensão 2b (piloto que trava: `PLANT_DEADLOCK`), que o plano já testa na tarefa 3 e o caso de uso não citava; e os casos de "o que o aluno lê" numa seção própria.
- **`simulation.md` e a tabela de códigos:** já descrevem o aviso do PDR-0024, que o motor só ganha na tarefa 4, no mesmo pull request.
- **Pesquisa da literatura do motor (passo 9):** a correção da variante também na tabela de conferência, que repetia "nunca detecta corte inválido".

**Commit sugerido:** `docs: write the warm-up assistant rules of the engine` · arquivos: os listados.

---

## Tarefa 2: MSER-5

**Arquivos:**
- Criar: `libs/sim-engine/src/stats/mean-of.ts`, `libs/sim-engine/src/stats/mser.ts`
- Modificar: `libs/sim-engine/src/stats/estimate.ts` (usa `meanOf`)
- Testar: `libs/sim-engine/src/stats/mean-of.spec.ts`, `libs/sim-engine/src/stats/mser.spec.ts`

**Interfaces:**
- Produz:
  - `meanOf(values: readonly number[]): number`: Σx/k, ou o primeiro valor quando todos são iguais a ele; `Error` sem `code` num vetor vazio;
  - `MSER_BATCH_SIZE = 5`, `MSER_MIN_OBSERVATION_COUNT = 100`, `MSER_KEPT_BATCH_COUNT = 5`;
  - `toBatchMeans(values: readonly number[]): number[]`;
  - `mserTruncation(batchMeans: readonly number[]): number`, em lotes;
  - `isValidTruncation(truncatedBatchCount: number, batchCount: number): boolean`;
  - `truncationMinOf(truncatedBatchCount: number): number`, o corte em minutos.

- [x] **Passo 1: testes que falham.**
  - `meanOf`:
    - `the mean of equal values is that value` (três cópias de 0.1, que pela soma dariam 0.10000000000000002; confirmar no vermelho);
    - `the mean of different values is their sum over their count` ([1, 2, 6] → 3);
    - `an empty list has no mean` (`Error` sem `code`).
  - `RN-SIM-009: MSER-5 batches drop the observations that do not fill a batch at the end`: `toBatchMeans` de 1003 valores igual ao dos 1000 primeiros (200 lotes).
  - `RN-SIM-009: a batch of equal observations has that value as its mean`: 5 cópias de 5/6 → `[5/6]`.
  - `RN-SIM-009: MSER-5 cuts nothing from a constant series`: 20 lotes de 5/6 → 0.
  - `RN-SIM-009: MSER-5 cuts a step without noise where it ends: $k batches`: 20 lotes, os k primeiros com 10 e o resto com 0, para k = 3 e k = 14 → k.
  - `RN-SIM-009: MSER-5 picks the batch that leaves the smallest squared standard error`. Lotes: 6, depois 0, 1, 0, 1 ... até completar 20 (o lote 1 é 0). Valores de MSER(d):
    - d = 0: 33,75/400;
    - d = 1: (90/19)/361;
    - d = 2: 4,5/324;
    - d = 3: (72/17)/289;
    - e crescem daí em diante.
    - Esperado: 1.
  - `RN-SIM-009: MSER-5 needs more than 5 batches`: 5 lotes → `Error` sem `code`.
  - `RN-SIM-009: a cut is valid only in the first (b − 5)/2 batches: $d of $b`: (7, 20) → `true`; (8, 20) → `false`; (8, 21) → `true`; (9, 21) → `false`.
  - `RN-SIM-009: a cut of d batches lasts 5 × d minutes`: 3 → 15.
  - Propriedades, com `seed: 42` e 100 execuções:
    - `RN-SIM-009: MSER-5 cuts nothing from any constant series`: b de 6 a 400 lotes, valor inteiro de −10⁶ a 10⁶;
    - `RN-SIM-009: MSER-5 cuts any step without noise where it ends`: b de 6 a 400, k de 0 a b − 6, dois níveis inteiros diferentes.
- [x] **Passo 2: rodar e ver falhar.** `pnpm nx test sim-engine` · Esperado: FALHA, porque os módulos não existem.
- [x] **Passo 3: implementar.**
  - **`meanOf`:** o `estimateMean` passa a usar a `meanOf` para a média.
  - **`mserTruncation`:** uma passada do fim para o começo, com média e soma dos quadrados pela recorrência de Welford (fonte numa linha). Guarda o menor MSER(d) com `<=`, para que o menor d vença o empate.
  - **`references.md`:** conferir a entrada de Welford (1962), que a pesquisa de 10/12/2026 já incluiu.
- [x] **Passo 4: rodar e ver passar.**
  - `pnpm nx test sim-engine`, `pnpm nx lint sim-engine` e `pnpm nx typecheck sim-engine` · Esperado: PASSA.
  - Mutação de `mean-of.ts` e `mser.ts` · Esperado: nenhum sobrevivente sem leitura registrada.

**Diferenças na execução (10/12/2026):**
- **Teste a mais:** `RN-SIM-009: MSER-5 never cuts into the last 5 batches` (degrau de 15 lotes em 20 → 0; depois renomeado, ver a revisão abaixo). A mutação mostrou que trocar `tailCount <= 5` por `< 5` sobrevivia: nenhum teste conferia o fim da busca em b − 6. O teste foi escrito depois do código e passou na hora; a prova de que ele falha é o mutante, que ele mata.
- **`toBatchMeans`** usa um laço, em vez de `Array.from` com o índice, porque o lint proíbe o parâmetro `_`.
- **Vermelho:** os testes falharam porque os módulos não existiam. O valor 0.10000000000000002 de (0,1 + 0,1 + 0,1)/3 foi conferido no Node antes do código.
- **Mutação** (`mean-of.ts` e `mser.ts`): 96,61%, 57 mortos, 2 sobreviventes, ambos mensagens de `Error` (equivalentes: os testes não conferem mensagens, ADR-0013); 11 erros de compilação dos mutantes.
- **`references.md`:** a entrada de Welford (1962) já estava lá, com o DOI; conferida.
- **Revisão de código (10/12/2026), três achados aplicados:** o teste do fim da busca virou `RN-SIM-009: MSER-5 always leaves at least 6 batches after the cut` (o nome antigo dizia outra coisa); o `estimateMean` perdeu o desvio próprio dos valores iguais, que só ficou para k = 1, porque a `meanOf` já devolve o valor e os desvios dão meia-largura 0; o teste das sobras usa 18 valores literais e o esperado `[2, 7, 12]`, sem conta no teste.

**Commit sugerido:** `feat(sim-engine): truncate a series by MSER-5` · arquivos: os listados.

---

## Tarefa 3: `suggestWarmup`

**Arquivos:**
- Criar:
  - `libs/sim-engine/src/stats/mean-series.ts`;
  - `libs/sim-engine/src/stats/warmup-cuts.ts`;
  - `libs/sim-engine/src/modes/simulate-replications.ts`;
  - `libs/sim-engine/src/modes/suggest-warmup.ts`;
  - `libs/sim-engine/src/modes/warmup-suggestion.ts` (tipo do resultado);
  - `libs/sim-engine/src/tests/helpers/make-mean-series.ts`;
  - `libs/sim-engine/src/tests/helpers/mm1-plant.ts`.
- Modificar: `libs/sim-engine/src/modes/run.ts` (usa `simulateReplications`), `libs/sim-engine/src/index.ts`, e os dois specs de literatura do regime, `modes/literature-steady-state.spec.ts` e `modes/literature-steady-state.long.spec.ts`, que passam a importar o `makeMm1Plant`.
- Testar:
  - `libs/sim-engine/src/stats/mean-series.spec.ts`;
  - `libs/sim-engine/src/stats/warmup-cuts.spec.ts`;
  - `libs/sim-engine/src/modes/suggest-warmup.spec.ts`;
  - `libs/sim-engine/src/modes/literature-warmup.spec.ts` (`timeout: 30_000`, como o do 6b);
  - `libs/sim-engine/src/tests/helpers/make-mean-series.spec.ts`;
  - `libs/sim-engine/src/tests/helpers/mm1-plant.spec.ts`.

**Interfaces:**
- Consome: a tarefa 2.
- Produz:
  - `MeanSeriesSlice = { startSec; endSec; exitCount; wipAverage; leadTimeAverageSec: number | null }`, todos `readonly`;
  - `meanSeriesOf(series: readonly (readonly SeriesSlice[])[]): MeanSeriesSlice[]`;
  - `IndicatorCut`, `WarmupCuts`, `cutsOf(series: readonly MeanSeriesSlice[]): WarmupCuts`;
  - `simulateReplications(compiled: CompiledPlant, replications: readonly number[], options: RunOptions): CompletedReplication[]`;
  - `WarmupSuggestion` e `suggestWarmup(plant, scenarioId, options: Pick<RunOptions, 'limits'>): WarmupSuggestion`;
  - no `index.ts`: `suggestWarmup` e os tipos `WarmupSuggestion`, `WarmupCuts`, `IndicatorCut` e `MeanSeriesSlice`;
  - para os testes: `makeMeanSeries(columns: { readonly exitCounts: readonly number[]; readonly wipAverages: readonly number[]; readonly leadTimesSec: readonly (number | null)[]; readonly endSec?: number })`. Gera fatias de 60 s desde 0, e a última termina em `endSec`, quando dado.

- [x] **Passo 1: testes que falham (`stats/`).**
  - `RN-SIM-009: the mean series averages each slice over the replications`: duas replicações de duas fatias. Confere a média das saídas e do WIP e o `null` na fatia sem saída em nenhuma.
  - `RN-SIM-009: the mean lead time of a slice weighs each replication by its exits`: na mesma fatia, saídas 1 e 3 com lead time 10 e 50 → 40.
  - `cutsOf`, com séries de 100 fatias de `makeMeanSeries`:
    - `RN-SIM-009: each indicator gets its own MSER-5 cut, in minutes`:
      - WIP com 10 nas 10 primeiras fatias e 0 no resto → `{ status: 'valid', cutMin: 10 }`;
      - saídas com 2 nas 15 primeiras e 1 no resto → `{ status: 'valid', cutMin: 15 }`;
      - lead time constante de 50 → `{ status: 'valid', cutMin: 0 }`.
    - `RN-SIM-009: a cut past the first (b − 5)/2 batches is invalid: $slices slices`: WIP com degrau de 35 fatias → `{ status: 'valid', cutMin: 35 }`; de 40 → `{ status: 'invalid' }`.
    - `RN-SIM-009: a lead time batch weighs each slice by its exits`:
      - primeiro lote com saídas [1, 3, 1, 1, 1] e lead time [10, 50, 40, 40, 40];
      - o resto com 1 saída de 40;
      - ponderado, o lote dá 280/7 = 40, então o lead time é `{ status: 'valid', cutMin: 0 }`;
      - a média simples daria 36 e corte de 5.
    - `RN-SIM-009: the batches before the first exit count in the lead time cut`: sem saída nas 25 primeiras fatias, e 1 saída de 50 s no resto → `{ status: 'valid', cutMin: 25 }`.
    - `RN-SIM-009: lead time whose first exit comes in the second half is invalid`: sem saída nas 40 primeiras (j₀ = 8, 16 > 15) → `{ status: 'invalid' }`.
    - `RN-SIM-009: lead time is invalid when its cut after the first exit passes the first (b − 5)/2 batches`: sem saída nas 10 primeiras fatias (j₀ = 2), depois 1 saída por fatia, com lead time 100 até a fatia 49 e 50 daí em diante → d = 2 + 8 = 10 → `{ status: 'invalid' }`.
    - `RN-SIM-009: lead time has no cut when no part leaves` → `{ status: 'noData' }`.
    - `RN-SIM-009: lead time has no cut when a batch after the first exit has none`: sem saída nas fatias 50 a 54 → `{ status: 'noData' }`.
  - O spec do `makeMeanSeries`: as colunas viram fatias de 60 s desde 0, e a última termina no `endSec` dado.
- [x] **Passo 2: testes que falham (`suggestWarmup`).** As plantas são as de "Dados de teste".
  - `UC-SIM-003: a fixed line that fills in its first minute gets a suggestion of 5 min`. Esperado:
    - `engineVersion: ENGINE_VERSION`, `scenarioId` e `seed` do cenário, `pilotReplications: [100, 101, 102, 103, 104]`;
    - `warmupMin: 5`, `attemptCount: 1`, `pilotDurationSec: 6000`;
    - cortes: vazão `{ status: 'valid', cutMin: 5 }`, WIP `{ status: 'valid', cutMin: 5 }`, lead time `{ status: 'valid', cutMin: 0 }`.
  - `UC-SIM-003: the suggestion returns the mean series of the pilots`: linha equilibrada, `series` com 100 fatias. Fatia 0: `{ startSec: 0, endSec: 60, exitCount: 0, wipAverage: 0, leadTimeAverageSec: null }`; fatia 1: `{ startSec: 60, endSec: 120, exitCount: 1, wipAverage: 50 / 60, leadTimeAverageSec: 50 }`.
  - `UC-SIM-003: the pilots run the scenario duration in whole minutes, at least 100: $durationSec s`: 3000 → 6000; 7230 → 7260 (`pilotDurationSec`, linha equilibrada).
  - `UC-SIM-003: the pilots ignore the scenario warm-up`: a linha equilibrada com `warmupMin` 30 dá o mesmo resultado que com `null`.
  - `UC-SIM-003: a cut in the second half extends the pilots by 10% of the batches until it is valid`: esteira de 50 min → `attemptCount: 5`, `pilotDurationSec: 8400`.
  - `RN-SIM-009: the suggestion is the largest valid cut`: esteira de 50 min → `warmupMin: 55`; cortes vazão 55, WIP 50 e lead time 50, todos válidos.
  - `UC-SIM-003: a suggestion may pass the duration of a scenario shorter than the pilots`: esteira de 60 min com cenário de 60 min → `warmupMin: 65`, `attemptCount: 7`, `pilotDurationSec: 9600`.
  - `UC-SIM-003: after 10 invalid cuts in a row the result has no suggestion`: linha sobrecarregada. Esperado:
    - `warmupMin: null`, `attemptCount: 10`, `pilotDurationSec: 11_400`;
    - cortes: vazão `{ status: 'valid', cutMin: 5 }`, WIP `{ status: 'invalid' }`, lead time `{ status: 'invalid' }`.
  - `UC-SIM-003: a line where no part leaves suggests from throughput and WIP` → `warmupMin: 0`, lead time `{ status: 'noData' }`.
  - `UC-SIM-003: pilots longer than the duration limit throw SIMULATION_LIMIT_EXCEEDED`: linha sobrecarregada com `durationSec: 6000` → `{ code: 'SIMULATION_LIMIT_EXCEEDED', details: { limit: 'durationSec', replication: null } }`. A primeira tentativa, igual ao teto, roda; a segunda passa.
  - `UC-SIM-003: a pilot past the event limit throws SIMULATION_LIMIT_EXCEEDED with its replication`: linha equilibrada com `eventCount: 10` → `details: { limit: 'eventCount', replication: 100 }`.
  - `RN-SIM-017: a pilot that deadlocks throws PLANT_DEADLOCK`: `reworkLoopPlant()` (defeito em toda peça, trava em 35 s em toda replicação) com um cenário de regime estável de 100 min → `{ code: 'PLANT_DEADLOCK', details: { deadlockedCount: 5, replicationCount: 5, first: { replication: 100, tSec: 35, elementIds: ['m1', 'rw1'] } } }`.
  - `UC-SIM-003: a scenario that is not a steady state is a defect of the caller`: cenário de turno → `Error` sem `code`.
  - `UC-SIM-003: a plant the scenario cannot run throws INVALID_PLANT`: estação com normal truncada sem massa → `{ code: 'INVALID_PLANT', details: { issues: [{ code: 'EMPTY_TRUNCATION' }] } }`, com o caminho do cenário pedido, como no teste da `compilePlant`.
  - `UC-SIM-003: the pilots are replications 100 to 104, which no run uses`: `pilotReplications` igual a `[100, 101, 102, 103, 104]`, e a primeira igual a `PLANT_LIMITS.maxReplicationCount`.
  - `RN-SIM-009: the mean series is the mean of pilot replications 100 to 104`. É a `fullPlant` em regime estável de 100 min. No Arrange, `compilePlant` de uma cópia em turno de 6000 s, `simulateReplication` de 100 a 104 e `meanSeriesOf`. Act: `suggestWarmup`. Assert: `series` igual.
  - `RN-SIM-001: two suggestions for the same plant and scenario are identical` (`fullPlant`).
  - `RN-SIM-009: an extended pilot repeats the slices of the shorter one`: `fullPlant` compilada em turnos de 6000 s e 6600 s; `simulateReplications` da replicação 100 nas duas; as 100 primeiras fatias da longa iguais às da curta.
  - `UC-SIM-003: a fixed line whose cycle does not divide 5 min gets a cut longer than its transient`: linha de ciclo quebrado ("Dados de teste") → `warmupMin: 35`, `attemptCount: 1`, vazão e WIP `{ status: 'valid', cutMin: 35 }`. Se o motor der outro valor no vermelho, parar e mostrar ao usuário.
- [x] **Passo 3: literatura.** Antes, mover o `makeMm1Plant` para `tests/helpers/mm1-plant.ts`, com o spec (a planta é válida e tem ρ = 0,8), e trocar a cópia dos dois specs de literatura pelo import.
  - `UC-SIM-003: M/M/1 with ρ = 0.8 gets a valid cut for each indicator`: os três cortes com `status: 'valid'`, e `warmupMin` não nulo.
  - `UC-SIM-003: M/M/1 with ρ = 0.8 run with the suggested warm-up holds 4 parts`. Arrange: `suggestWarmup` e a planta com `warmupMin` igual à sugestão. Act: `run`. Assert: WIP médio em (3,4; 4,6).
  - São testes de literatura: se um corte vier inválido depois das 10 tentativas, ou o WIP sair da faixa, a execução para e mostra ao usuário, em vez de trocar a semente ou a faixa.
- [x] **Passo 4: rodar e ver falhar.** `pnpm nx test sim-engine` · Esperado: FALHA, porque os módulos não existem.
- [x] **Passo 5: implementar.**
  - `meanSeriesOf`, com a `meanOf`.
  - `cutsOf`.
  - `simulateReplications`, tirado do `run`, sem mudar o resultado: os testes do `run` e o resultado fixo `0.3.0` continuam passando.
  - `suggestWarmup`: as decisões técnicas "Como as pilotos rodam", "Comprimento inicial", "Extensão" e "Tentativa válida". O laço é de no máximo 10 tentativas, e cada uma compila e simula de novo.
  - JSDoc em toda exportação.
- [x] **Passo 6: rodar e ver passar.**
  - `pnpm nx test sim-engine --coverage`, lint e typecheck · Esperado: PASSA, com 90% nas duas metas.
  - Mutação dos arquivos novos · Esperado: nenhum sobrevivente sem leitura registrada.

**Diferenças na execução (10/12/2026):**
- **Vermelho:** os seis specs novos falharam porque os módulos não existiam. `an empty list has no weighted mean` passou no vermelho: chamar uma função que não existe lança `TypeError`, que já é um `Error` sem `code`.
- **Valores calculados à mão:** todos bateram no motor, inclusive os 35 min da linha de ciclo quebrado (estimativa dos revisores).
- **`fullPlant` com a semente 3** nos testes da série média e do determinismo. Com a semente 7, a `fullPlant` em regime estável de 100 min não tem corte válido na primeira tentativa: as pilotos rodam 160 fatias, e o teste que montava o esperado com 6000 s falhou. Em outras sementes, as tentativas variaram: 42 → 10, 1 → 2, 2 → 9, 3 → 1. O usuário escolheu a semente 3 (opção A, 10/12/2026).
- **`weightedMeanOf`** (nova, em `mean-of.ts`, com três testes): a média ponderada com a mesma regra dos valores iguais da `meanOf`. Sem ela, 5 pilotos iguais com lead time de 0,1 s dariam 0,10000000000000002. A série média e os lotes de lead time a usam, pela `leadTimeOf` exportada de `mean-series.ts`.
- **`suggestedWarmupMinOf`** (a regra "Tentativa válida") saiu de `suggest-warmup.ts` e virou exportação de `warmup-cuts.ts`, com dois testes em tabela. O mutante que troca `leadTime.status === 'invalid'` por `false` sobrevivia, e nenhuma planta pequena dá lead time inválido com vazão e WIP válidos.
- **`makeMm1Plant`** recebe os campos do cenário (`durationSec`, `warmupMin`, `replicationCount`), em vez de só o `warmupMin`, porque o spec longo usa 2.190.000 s e 20 replicações. Foi movido antes de ter spec, então o spec passou na hora.
- **Testes a mais, escritos depois do código** (cada um mata um mutante ou cobre uma linha):
  - `UC-SIM-003: an unknown scenario is a defect of the caller` (linha sem cobertura);
  - `only the first replication given records the log`, em `simulate-replications.spec.ts`, que o plano não listava;
  - `RN-SIM-009: lead time whose first exit comes in the last 5 batches is invalid`: a guarda de j₀ evita o `Error` da `mserTruncation`;
  - `RN-SIM-009: the batches before the first exit count in the lead time cut` virou tabela, com 5 e 25 fatias (j₀ = 1 mata `=== +1`);
  - `RN-SIM-009: lead time is invalid when its cut after the first exit passes the first (b − 5)/2 batches` já estava no passo 1, mas faltava no "Plano de testes".
- **`leadTimeOf`** perdeu a condição `exitCount > 0`: fatia sem saída já tem lead time `null`, e os dois mutantes dela sobreviviam.
- **Cobertura:** 99,74% das linhas e 99,26% das ramificações no motor; os arquivos novos ficaram com 100%.
- **Mutação** dos arquivos novos e do `run.ts`: 92,74%. Os 9 sobreviventes são equivalentes:
  - 6 mensagens de erro (os testes não conferem mensagens, ADR-0013);
  - `recordLog: true` nas pilotos: o log delas nunca sai;
  - `scenario.id === scenarioId` trocado por `true`: a compilação só lê o cenário pedido;
  - a guarda do `-1` em `leadTimeCutOf`, removida ou trocada por `false`: sem ela, `slice(-1)` pega o último lote, que é `null`, e o resultado também é `noData`.
- **Revisão de código (10/12/2026), quatro ajustes aplicados, sem mudança de comportamento:** o JSDoc do `cutsOf` reescrito em duas frases; o comentário da `EXTENSION_BATCH_DIVISOR` diz ⌊b₀ / 10⌋ lotes; o exemplo da `suggestedWarmupMinOf` mostra os cortes de entrada; as exportações do `index.ts` voltaram à ordem dos caminhos.

**Commit sugerido:** `feat(sim-engine): suggest the warm-up from MSER-5 pilot replications` · arquivos: os listados.

---

## Tarefa 4: aviso do turno pela segunda metade e versão 0.4.0

**Pré-requisito:** o PDR-0024, aceito em 10/12/2026.

**Arquivos:**
- Criar: `libs/sim-engine/src/modes/transient-warning.ts`
- Modificar:
  - `libs/sim-engine/src/modes/run.ts`;
  - `libs/sim-engine/src/modes/run-result.ts` (`RunWarning`);
  - `libs/sim-engine/src/index.ts`;
  - `libs/sim-engine/src/version.ts`;
  - `libs/sim-engine/package.json` (`version`, que o `version.spec.ts` compara com o `ENGINE_VERSION`);
  - `libs/sim-engine/src/tests/fixtures/golden-runs.ts`;
  - `libs/sim-engine/src/modes/golden-run.spec.ts`;
  - `libs/sim-engine/src/modes/run.spec.ts`;
  - `libs/sim-engine/src/modes/continue.spec.ts`;
  - `libs/sim-engine/src/replication/demo-line.spec.ts`.
- Testar: `libs/sim-engine/src/modes/transient-warning.spec.ts`

**Interfaces:**
- Consome: `meanOf` (tarefa 2), `estimateMean` e `SERIES_SLICE_SEC`.
- Produz:
  - `RunWarning = { readonly code: 'LONG_TRANSIENT'; readonly wipAverage: number; readonly secondHalfWipAverage: number }`;
  - `transientWarningsOf(series: readonly (readonly SeriesSlice[])[]): RunWarning[]`;
  - `SHIFT_WIP_DEFICIT_WARNING_RATIO = 0.1`, exportada no lugar de `SHIFT_LOAD_WARNING_RATIO`;
  - `ENGINE_VERSION = '0.4.0'`.

- [x] **Passo 1: testes que falham.**
  - `transientWarningsOf`, com 5 replicações de `makeMeanSeries` (as fatias têm os campos de `SeriesSlice`):
    - `RN-SIM-011: a shift warns when its WIP falls more than 10% below the second half's: $emptySlices empty slices`. 100 fatias, WIP 0 nas primeiras e 10 no resto, igual nas 5: 10 vazias → `[]` (a = 9, h = 10, exatamente 10%; 0,1 × 10 é exato); 20 vazias → `[{ code: 'LONG_TRANSIENT', wipAverage: 8, secondHalfWipAverage: 10 }]`.
    - `RN-SIM-011: a deficit within the noise of the replications does not warn`: 2 fatias, a segunda com WIP 10 e a primeira com 2, 14, 2, 14, 2 → ḡ = 1,6 > 1, mas a meia-largura é cerca de 4,1 → `[]`.
    - `RN-SIM-011: an empty shift does not warn`: WIP 0 em tudo → `[]`.
    - `RN-SIM-011: a shift with fewer than 2 whole minutes does not warn`: 1 fatia inteira e uma de 30 s → `[]`.
    - `RN-SIM-011: a last slice shorter than a minute does not count`: fatias inteiras com WIP 10 e 10 e uma última de 30 s com 100 → `[]` (contada, avisaria).
    - `RN-SIM-011: the second half of an odd shift is its last ⌊n/2⌋ minutes`: 3 fatias com WIP 0, 6 e 10 → `secondHalfWipAverage: 10` e `wipAverage: 16 / 3` (com ⌈n/2⌉ seria 8).
  - No `run.spec.ts`, os testes `RN-SIM-011: warns above an active fraction of 0.85` saem, e entram:
    - `RN-SIM-011: an overloaded shift warns of a long transient`: linha sobrecarregada em turno de 100 min → um aviso `LONG_TRANSIENT` com `wipAverage` 40,595 e `secondHalfWipAverage` 60,6 (`toBeCloseTo`, 9 casas; frações 8119/200 e 303/5);
    - `RN-SIM-011: a balanced shift does not warn`: linha equilibrada em turno de 100 min → `[]`;
    - `RN-SIM-011: a steady state does not warn`: linha sobrecarregada em regime estável de 100 min com aquecimento de 10 → `[]`.
  - No `continue.spec.ts`, o teste `RN-SIM-011: a continuation does not warn of a loaded bottleneck` vira `RN-SIM-011: a continuation does not warn of a long transient`. A planta passa a ser a linha sobrecarregada, com turno e continuação de 100 min cada: no turno ela avisa, e a continuação, com o WIP ainda subindo, avisaria se o `run` não olhasse o modo.
  - Golden: `RN-SIM-001: a shift, a steady-state and a continue run and a warm-up suggestion give the fingerprint recorded for this engine version`. Os resultados ganham `suggestWarmup(goldenPlant, 'steady', options)`, e a impressão nova vai para a entrada `0.4.0`. As entradas antigas não mudam.
- [x] **Passo 2: rodar e ver falhar.** `pnpm nx test sim-engine` · Esperado: FALHA, porque `transientWarningsOf` não existe e o `run` ainda avisa pela fração ativa.
- [x] **Passo 3: implementar.**
  - `transientWarningsOf`, pela decisão técnica "Aviso do turno".
  - O `run` troca `warningsOf` por `transientWarningsOf(completed.map(({ series }) => series))`, só no turno.
  - A versão sobe para `0.4.0` no `package.json` e no `ENGINE_VERSION`, com a entrada nova no `GOLDEN_RUNS`.
- [x] **Passo 4: planta de exemplo.**
  - Num script temporário no scratchpad (não versionado), rodar o `run` dos três cenários da `demo-line`, um turno de 120 min dela e a `fullPlant` (retrabalho e esteira), com sementes 1 a 20 e N = 5 e 30, cada um contra o controle no modo continuar (o mesmo cenário continuado de um turno de 24 h). Esse é o "Em aberto" do PDR-0024.
  - Mostrar ao usuário quais avisam e com que WIPs, antes de fixar o esperado no `demo-line.spec.ts`. O critério mudou, então o esperado pode mudar, mas a mudança passa por ele.
  - Registrar o resultado em "Diferenças na execução".
- [x] **Passo 5: rodar e ver passar.**
  - `pnpm nx run-many -t lint typecheck test` · Esperado: PASSA.
  - Mutação de `transient-warning.ts` e `run.ts` · Esperado: nenhum sobrevivente sem leitura registrada.

**Diferenças na execução (10/12/2026):**
- **Vermelho:**
  - `transient-warning.spec.ts` falhou porque o módulo não existia;
  - `RN-SIM-011: an overloaded shift warns of a long transient` falhou porque o `run` ainda avisava pela fração ativa;
  - o golden falhou porque a impressão mudou;
  - `a balanced shift does not warn`, `a steady state does not warn` e `a continuation does not warn of a long transient` passaram no vermelho, porque a regra antiga também não avisa nesses casos.
- **Valores calculados à mão:** a linha sobrecarregada avisou com 40,595 e 60,6, como esperado.
- **Teste da linha sobrecarregada:** usa `toBeCloseTo` em cada campo, em vez de `expect.closeTo` dentro do objeto, porque o lint recusa o `any` que este devolve.
- **Uma replicação só (N = 1):** a regra não dizia nada, porque não há intervalo. O motor não avisa, com o teste `RN-SIM-011: a single replication has no interval and does not warn`, escrito depois do código. O usuário aprovou em 10/12/2026, e a frase entra na RN-SIM-011 na tarefa 5.
- **Golden `0.4.0`:** `2ee2c19cb598714b`.
- **Planta de exemplo (passo 4)**, motor 0.4.0, sementes 1 a 20. O spec temporário rodou dentro de `src/`, porque o vitest só lê lá, e foi apagado. O N = 5 são as replicações 0 a 4 do N = 30.

  | Caso | Avisa (N = 5 / N = 30) | Controle no continuar (N = 5 / N = 30) | Semente 42, N = 30: WIP do turno / da 2ª metade |
  | --- | --- | --- | --- |
  | demo `base`, 8 h | 19/20 / 20/20 | 0/20 / 0/20 | 36,41 / 42,45 |
  | demo `m3_faster`, 8 h | 20/20 / 20/20 | 0/20 / 0/20 | 34,82 / 45,00 |
  | demo `with_failures`, 8 h | 18/20 / 20/20 | 0/20 / 0/20 | 37,18 / 42,46 |
  | demo `base`, 2 h | 19/20 / 20/20 | 0/20 / 0/20 | 20,59 / 28,83 |
  | `fullPlant`, 8 h | 0/20 / 0/20 | 0/20 / 0/20 | não avisa |

  O usuário aprovou o esperado novo da demo, `[{ code: 'LONG_TRANSIENT' }]` sem fixar os WIPs (10/12/2026).
- **Mutação** (`transient-warning.ts` e `run.ts`): na primeira rodada, 94,74%, com 2 sobreviventes. O teste `RN-SIM-011: a shift of 2 whole minutes may warn`, escrito depois do código, mata o `< 2` → `<= 2`. Na segunda rodada, `transient-warning.ts` ficou com 96,55%, e o `run.ts` já tinha 100%. O único sobrevivente é `mean - halfWidth <= 0` → `< 0`, equivalente: com meia-largura 0, a igualdade exige ḡ = 0, que a condição dos 10% já barra; com meia-largura positiva, exigiria uma igualdade exata entre floats calculados.
- **Revisão de código (10/12/2026), três ajustes aplicados, só em comentários:** o JSDoc da `transientWarningsOf` deixou de citar o PDR-0024; o do `RunWarning` diz o critério ("more than 10% below ... beyond the noise"), em vez de "clearly"; os campos `wipAverage` e `secondHalfWipAverage` dizem que contam só as fatias de 1 min inteiras. Num turno que não fecha em minutos inteiros, o WIP do aviso pode diferir um pouco do `indicators.wipAverage`.
- **Segunda revisão (14/12/2026):** a extensão 7a do UC-SIM-002 ainda descrevia o aviso pela fração ativa acima de 0,85; a tarefa 1 não a tinha atualizado. Foi reescrita para o critério da RN-SIM-011 e entra neste commit, que é o que muda o comportamento.

**Commit sugerido:** `feat(sim-engine): warn of a long transient when a shift's WIP lags its second half` · arquivos: os listados.

---

## Tarefa 5: documentação viva, mutação completa e fechamento

**Arquivos:**
- Modificar:
  - `docs/architecture/sim-engine.md`;
  - `docs/product/rules/simulation.md` (RN-SIM-011: uma replicação só não avisa, decisão de 10/12/2026);
  - `docs/plans/2026-11-04-roteiro-motor.md`;
  - `docs/plans/README.md`;
  - este plano.

- [x] **Passo 1: `sim-engine.md`.**
  - Atualizar a data.
  - Na tabela de estrutura, os arquivos novos de `stats/` e `modes/`, e `makeMeanSeries` nos auxiliares.
  - Na API pública: `suggestWarmup`, `SHIFT_WIP_DEFICIT_WARNING_RATIO` e os tipos novos, sem `SHIFT_LOAD_WARNING_RATIO`.
  - Seções novas "Assistente de aquecimento (sub-plano 7)", "Testes do sub-plano 7" e "Mutação (sub-plano 7)".
  - Trocar o `HIGH_BOTTLENECK_LOAD` nas seções antigas pelo aviso novo, com a nota da mudança.
  - A impressão `0.4.0`.
  - Na RN-SIM-011, depois de "Com menos de 2 fatias inteiras, não avisa": "Com uma replicação só, que não tem intervalo de confiança, também não avisa."
- [x] **Passo 2: mutação completa.**
  - `pnpm nx run sim-engine:mutate`, sem limite curto de tempo: a do 6c levou 164 min.
  - Ler cada sobrevivente novo e registrar o placar, o tempo e as leituras.
- [x] **Passo 3: verificação final.** `pnpm nx run-many -t lint typecheck test` e `pnpm exec prettier --check .` · Esperado: PASSA, sem avisos. Ler a saída inteira do lint.
- [x] **Passo 4: fechar.**
  - Status "Concluído (data)" neste plano, na linha 7 do roteiro e no índice.
  - No índice, "sub-planos 1 a 5, 6a, 6b, 6c e 7 concluídos".

**Diferenças na execução (14/12/2026):**

- **RN-SIM-011** ganhou a frase da replicação única, decidida na tarefa 4 (10/12/2026).
- **Mutação completa interrompida:** o comando rodou com um limite de 4 h, contra o "sem limite curto de tempo" do passo 2, e parou aos 240 min, com 2.764 de 2.777 mutantes testados (99%), 86 sobreviventes e 83 por tempo esgotado. Sem o fim da rodada, a Stryker não imprimiu o placar nem a lista dos sobreviventes. O usuário aceitou a rodada parcial ("se ja testou 99% ja ta bão, pode prosseguir", 14/12/2026). As leituras estão em [`sim-engine.md`](../architecture/sim-engine.md#mutação-sub-plano-7); os sobreviventes dos arquivos do sub-plano 7 são os equivalentes das rodadas por arquivo das tarefas 2 a 4.
- **Verificação final:** lint sem avisos, typecheck e testes passam (697 no motor e 259 no esquema), e o Prettier passa.

**Commit sugerido:** `docs: close sub-plan 7` · arquivos: os listados.

---

## Revisão

| # | Achado | Fonte | Aceito? | Motivo |
| --- | --- | --- | --- | --- |
| 1 | O teste da piloto travada usava o `deadlockingPlant` do `run.spec.ts`, que trava em só 4 de 5 replicações, por sorteio: as pilotos 100 a 104 podiam não travar | autorrevisão | Sim | Trocado pela `reworkLoopPlant()`, que trava em 35 s em toda replicação |
| 2 | O primeiro teste da sugestão não conferia `engineVersion`, `scenarioId`, `seed` e `pilotReplications` | autorrevisão | Sim | Incluídos |
| 3 | O teste do M/M/1 não dizia o que fazer se o corte viesse inválido | autorrevisão | Sim | Parar e mostrar ao usuário |
| 4 | O teste do 6c "a continuação não avisa" ficaria sem sentido com o critério novo | autorrevisão | Sim | Renomeado, com a condição de a planta avisar no turno |
| 5 | Os testes de determinismo e das replicações 100 a 104 usavam o `plantA`, de tempos fixos, em que toda replicação dá a mesma série | plan-reviewer | Sim | Conferido em `test-plants.ts`; trocado pela `fullPlant` |
| 6 | A tarefa 4 não sobe o `package.json`, que o `version.spec.ts` compara com o `ENGINE_VERSION` | plan-reviewer | Sim | Conferido em `version.spec.ts`; incluído |
| 7 | `simulation.md` (tabela de validação) e a linha 7 do roteiro ainda diriam "o IC cobre L = 4" | plan-reviewer | Sim | Incluídos na tarefa 1 |
| 8 | O aviso comparava com um 4 fixo, e o corte em minutos com um 5 fixo, enquanto a constante pública dizia 0,25 | plan-reviewer | Sim | Comparação pela constante e `truncationMinOf` em `mser.ts` |
| 9 | O item 4 do PDR-0020, aceito, decide um aviso pela utilização do gargalo, e o critério novo não mede o gargalo | plan-reviewer | Sim | Conferido no PDR. O usuário escolheu um registro novo (10/12/2026): PDR-0023. O título da RN-SIM-011 muda |
| 10 | A `loadedLine` do teste do continuar roda 3600 s e nunca avisaria pelo critério novo | plan-reviewer (sugestão) | Sim | Conferido em `continue.spec.ts`; a linha sobrecarregada com 100 min nos dois cenários |
| 11 | O `makeMm1Plant` é privado de dois specs; o terceiro uso pediria outra cópia | plan-reviewer (sugestão) | Sim | Movido para `tests/helpers/mm1-plant.ts` |
| 12 | "Dados de teste" ainda citava o `deadlockingPlant` | plan-reviewer (sugestão) | Sim | Corrigido |
| 13 | O lead time com j₀ válido e j₀ + d′ inválido não tinha regra escrita nem teste | plan-reviewer (sugestão) | Sim | Regra e teste incluídos |
| 14 | O `INVALID_PLANT` da compilação não tinha teste nem extensão no UC-SIM-003 | plan-reviewer (sugestão) | Sim | Teste com `EMPTY_TRUNCATION` e extensão 1a |
| 15 | O resultado não trazia o `rng`, que a RN-SIM-001 lista | plan-reviewer (suposição) | Sim | Campo incluído, como no `RunResult` |
| 16 | Arredondamento dos +10% (⌈b₀/10⌉), fim da busca (d até b − 6) e lead time ponderado também na série do gráfico | plan-reviewer (suposições) | Sim | O usuário concordou com as três recomendações (10/12/2026) |
| 17 | Validade `2d < b − 5` e extensão ⌈b₀/10⌉ diferem da fonte (2d ≤ b − 5; ⌊z·b₀⌋) | pesquisa (frente 1) | Sim | Alinhados à fonte; testes (8, 21) e (9, 21) |
| 18 | O critério T/4 do aviso avisa quase igual com e sem viés, e muda com a semente | pesquisa (frente 3) e debate | Sim | PDR-0024; tarefa 4 reescrita |
| 19 | Linhas de tempos fixos com período que não divide 300 s dão cortes espúrios | pesquisa (frentes 1 e 2) e debate | Sim | Documentado na RN-SIM-009 e fixado num teste |
| 20 | A extensão supõe que a piloto longa repete a curta, sem teste | pesquisa (frente 2) | Sim | Teste do prefixo |
| 21 | O corte inválido com `cutMin` | debate (M e S; P contra) | Sim | Tirado do contrato |
