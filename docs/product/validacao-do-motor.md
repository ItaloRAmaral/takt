# Validação do motor contra a literatura

> **Resumo.** Os 12 casos da [tabela de validação](simulation.md#validação-contra-a-literatura) têm teste automático, e todos passam no motor 0.4.0. Para cada caso, este relatório dá a fonte, as condições do modelo, o valor esperado, a faixa e de onde ela vem, o desenho da execução, o valor medido, o teste e onde ele roda. Toda faixa estatística tem cerca de 4 erros-padrão.

Atualizado em 16/12/2026 · motor 0.4.0 · [plano do sub-plano 9](../plans/2026-12-15-motor-tetos-e-fechamento.md), tarefa 5.

## Como ler

- **Critério** ([simulation.md](simulation.md#validação-contra-a-literatura)): cada caso estatístico passa quando a média cai numa faixa fixa de cerca de 4 erros-padrão em torno do valor analítico, com o erro-padrão da variância teórica. Os casos sem aleatoriedade comparam valores exatos.
- **Faixa teórica ou medida:** teórica quando o erro-padrão vem de uma fórmula ou de uma conta exata; medida quando vem do desvio das próprias replicações, numa sonda anterior ao teste.
- **Semente:** 42, a padrão dos testes, salvo onde está dito. Com a mesma semente, o teste dá sempre o mesmo valor (RN-SIM-001).
- **Medido:** o valor do motor 0.4.0, numa sonda temporária de 16/12/2026, apagada depois, com as mesmas plantas, sementes e replicações dos testes.
- **Onde roda:** "PR" é a suíte de cada pull request (`pnpm nx test sim-engine`); "noturno" é o alvo `sim-engine:test-long`, no CI noturno.
- **Unidades:** as fontes usam unidades de tempo; o motor, segundos. No M/M/1, a chegada média de 75 s e o serviço médio de 60 s dão ρ = 0,8, e a unidade de tempo vale 60 s.

## Resumo dos casos

| # | Caso | Fonte | Esperado | Medido (0.4.0) | Faixa | Onde roda |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Linha em série, tempos fixos | Hopp e Spearman | 1 peça por maior ciclo; saída da n-ésima peça em a + Σt + (n − 1)·max(a, t_max) | igual | exata | PR |
| 2 | M/M/1, ρ = 0,8 | Kleinrock | L = 4; W = 5 unidades (300 s); utilização 0,8 | 4,0738; 306,30 s; 0,7988 (PR) · 3,9796; 298,38 s (noturno) | teórica, z ≈ 4 | PR e noturno |
| 3 | M/M/1/K, K = 5 | Kleinrock | perdas = 1024/11529 ≈ 0,088819 | 0,087906 | teórica, z = 4 | PR |
| 4 | Lei de Little em regime | Little (1961) | WIP = vazão × lead time | diferença de 0,12% | fixa, 1% | PR |
| 5 | Disponibilidade, MTBF 240 min e MTTR 15 min | definição | 240/255 ≈ 0,941176 em regime; 0,94291 no turno de 480 min | 0,94162; 193 de 200 intervalos cobrem; 0,94493 no turno | teórica, z ≈ 4 (regime); z = 4 com σ da pesquisa (turno) | PR e noturno |
| 6 | Vazão A/c da estação saturada | definição | 60 × 240/255 ≈ 56,47 por hora | 56,496 | z ≈ 4 | PR |
| 7 | Retrabalho, p = 0,5 e limite 2 | geométrica truncada | 1,75 passagens por peça; refugo de 0,125 | 1,75206; 0,12293 | teórica, z ≈ 4 | PR |
| 8 | Esteira determinística | RN-SIM-016 | lead time + trânsito, mesma vazão | igual | exata | PR |
| 9 | Turno vazio, M/M/1, T = 480 | pesquisa sobre aquecimento | L médio de 3,7918; 2,030 peças em t = 10 | 3,7915; 2,0545 | medida, z = 3,5 e 4 | PR |
| 10 | Little em janela finita (LL.2) | Little (2011) | soma dos tempos = área do WIP | erro relativo < 10⁻⁹ | exata (ponto flutuante) | PR |
| 11 | MSER-5 no M/M/1 | literatura do motor | cortes válidos; L na faixa com o aquecimento sugerido | cortes de 0, 5 e 10 min; L de 4,0514 | [3,4; 4,6] | PR |
| 12 | k estações paralelas | Hopp e Spearman | vazão = k/c | igual | exata | PR |

## Casos

### 1. Linha em série com tempos fixos

- **Fonte:** Hopp e Spearman, *Factory Physics*: a vazão de uma linha em série é limitada pela estação mais lenta. A saída da n-ésima peça, Dₙ = a + Σt + (n − 1)·max(a, t_max), vem da [pesquisa da literatura do motor](../research/literatura-do-motor.md).
- **Condições:** tempos fixos, sem falhas, bloqueio depois do serviço.
- **Testes:**
  - `UC-SIM-002: the n-th part leaves a fixed serial line at a + Σt + (n − 1)·max(a, t_max)`, três casos (`simulate-replication.spec.ts`), uma replicação de 8 h, estações de 40, 56 e 44 s. Com chegadas a cada 60 s e sem buffers: 477 saídas, a primeira em 200 s, a segunda em 260 s e a última em 28.760 s. Com chegadas a cada 30 s, com e sem buffers de 2: 512 saídas, em 170, 226 e 28.786 s.
  - `UC-SIM-002: a serial line with fixed times makes one part per longest cycle and its stations work cycle over longest cycle` (`literature-steady-state.spec.ts`), regime estável, 5 replicações de 4.200 s, aquecimento de 10 min, estações de 40, 60 e 50 s: vazão de 60 por hora com meia-largura 0, ocupações 2/3, 1 e 5/6, gargalo na estação de 60 s.
- **Faixa:** valores exatos. **Medido:** iguais. **Roda:** PR.

### 2. M/M/1 com ρ = 0,8

- **Fonte:** Kleinrock, *Queueing Systems*, v. 1: L = ρ/(1 − ρ) = 4 itens no sistema, W = 1/(μ − λ) = 5 unidades de tempo, utilização ρ.
- **Condições:** fila da fonte de 10.000, que na prática nunca enche, então a fonte nunca bloqueia e a fila é ilimitada; o WIP conta a fila da fonte (RN-SIM-013).
- **Testes:**
  - `UC-SIM-002: M/M/1 with ρ = 0.8 holds 4 parts, keeps each 5 time units and is busy 80% of the time`, PR: 10 replicações de 510.000 s, aquecimento de 500 min. L em 4 ± 0,6 (medido 4,0738), W em 300 ± 45 s (306,30 s), utilização em 0,8 ± 0,02 (0,7988).
  - `UC-SIM-002: M/M/1 with ρ = 0.8 over 20 long replications holds 4 parts within 5% and keeps each 5 time units within 5%`, noturno: 20 replicações de 2.190.000 s. L em 4 ± 0,2 (3,9796), W em 300 ± 15 s (298,38 s).
- **Faixa:** teórica, de z = 4 a 4,5, pela variância assintótica de Whitt (1989) para L e por cálculo próprio para W e a utilização ([pesquisa do corte do aquecimento e dos testes em regime](../research/corte-do-aquecimento-e-testes-em-regime.md), seção 7).

### 3. M/M/1/K com K = 5

- **Fonte:** Kleinrock: a fração de chegadas perdidas é p_K = ρ^K(1 − ρ)/(1 − ρ^(K+1)) = 1024/11529 ≈ 0,088819.
- **Condições:** o M/M/1 acima com fila da fonte K − 1 = 4; a estação guarda uma peça, então cabem K = 5 peças; a chegada que encontra a fila cheia é perdida.
- **Teste:** `UC-SIM-002: M/M/1/K with ρ = 0.8 and K = 5 loses 1024/11529 of the arrivals`, PR: média, entre 10 replicações, de perdidas ÷ chegadas na janela de 480.000 s depois do aquecimento de 500 min. Faixa [0,0804; 0,0972]; medido 0,087906.
- **Faixa:** teórica, z = 4. **Estimativa, cálculo próprio:** sem fonte publicada para este estimador, a variância vem de uma conta exata na cadeia de 6 estados (`libs/sim-engine/measurements/literature/mm1k_variance.py`, explicada no [sim-engine.md](../architecture/sim-engine.md#mm1k-sub-plano-9)). Uma conferência com 200 replicações deu desvio 6% abaixo do teórico.

### 4. Lei de Little em regime

- **Fonte:** Little (1961): L = λW.
- **Teste:** `UC-SIM-002: M/M/1 with ρ = 0.8 keeps Little's law between the means within 1%`, PR, na mesma execução do caso 2: |WIP − vazão × lead time| ÷ WIP ≤ 1%. Medido: 0,12%.
- **Faixa:** fixa, de 1%, do plano do regime estável. Entre médias de replicações, a igualdade não é exata.

### 5. Disponibilidade com MTBF 240 min e MTTR 15 min

- **Fonte:** definição: A = MTBF/(MTBF + MTTR) = 240/255 ≈ 0,941176. No turno de 480 min que começa com a máquina ligada, a média é 0,94291 (processo alternado de dois estados, com (λ + μ)T = 34).
- **Condições:** falhas no relógio de calendário, MTBF contado do fim do reparo, a peça retoma depois do reparo, e a disponibilidade não conta tempo faminto nem bloqueado (RN-SIM-015 e 020).
- **Testes:**
  - `UC-SIM-002: a station that never starves is available 240/255 of the time and makes 60 × 240/255 parts per hour`, PR: fonte fixa de 55 s, estação fixa de 60 s, 10 replicações de 1.506.000 s, aquecimento de 100 min. Disponibilidade em 240/255 ± 0,01 (medido 0,94162), estação nunca faminta (0).
  - `UC-SIM-002: the 95% interval of the availability holds 240/255 in at least 177 of 200 seeds`, noturno: o mesmo desenho com as sementes 1 a 200. Medido: 193 intervalos contêm 240/255. O limiar de 177 é estimativa do planejamento: com cobertura real de 0,95, ficar abaixo dele tem chance de 7 × 10⁻⁵.
  - `UC-SIM-002: availability over 1000 shifts of 480 min matches 0.94291 with MTBF 240 min and MTTR 15 min (calendar clock)` (`simulate-replication.spec.ts`), PR: 1.000 turnos, fonte fixa de 3.600 s, estação fixa de 50 s. Faixa [0,93545; 0,95037]; medido 0,94493.
- **Faixa:** no regime, teórica, z = 4, com σ² = 2A(1 − A)/(1/MTBF + 1/MTTR) (cálculo próprio da pesquisa, seção 7). No turno, z = 4, com σ ≈ 0,059 por turno, tirado da meia-largura de 30 turnos simulados na pesquisa da literatura do motor (estimativa); era de 1,96 σ até 16/12/2026.

### 6. Vazão A/c da estação saturada

- **Fonte:** definição: uma estação que nunca fica faminta, com ciclo fixo c e disponibilidade A, produz A/c peças por unidade de tempo. Só vale com retomada do ciclo depois do reparo, que é o que o motor faz.
- **Teste:** o mesmo do caso 5 no PR: vazão em 60 × 240/255 ± 0,6 por hora (≈ 56,47); medido 56,496.
- **Faixa:** z ≈ 4, da mesma variância da disponibilidade.

### 7. Retrabalho com probabilidade p e limite n

- **Fonte:** distribuição geométrica truncada: passagens esperadas por peça = (1 − pⁿ⁺¹)/(1 − p); refugo com probabilidade pⁿ⁺¹. Com p = 0,5 e n = 2: 1,75 passagens e 0,125 de refugo.
- **Condições:** p constante por passagem; o limite conta retrabalhos por peça, somados entre estações (RN-SIM-006).
- **Teste:** `RN-SIM-006: passes per part follow (1 − p^(n+1))/(1 − p) and scrap p^(n+1)` (`simulate-replication.spec.ts`), PR: uma replicação de 280 h, cerca de 10.079 chegadas. Passagens em [1,7167; 1,7833] (medido 1,75206); refugo em [0,1119; 0,1381] (0,12293).
- **Faixa:** teórica, z = 4, com σ = 0,829 passagem por peça e o desvio binomial do refugo (derivação própria do plano do sub-plano 5), mais 0,0003 de censura das peças ainda dentro nas passagens. Era de 1,96 σ até 16/12/2026.

### 8. Esteira determinística entre duas estações

- **Fonte:** RN-SIM-016: a esteira soma o trânsito ao lead time sem mudar a vazão.
- **Teste:** `UC-SIM-002: a fixed conveyor between two stations adds its transit to every exit without changing the time between exits` (`simulate-replication.spec.ts`), PR: chegadas a cada 60 s, estações de 50 e 40 s, 500 s. Saídas em 180, 240, 300, 360, 420 e 480 s, a cada 60 s; lead time de 120 s.
- **Faixa:** exata. **Medido:** igual.

### 9. Turno vazio, M/M/1 com ρ = 0,8 e T = 480

- **Fonte:** [pesquisa sobre aquecimento](../research/aquecimento-em-simulacao-didatica.md): começar vazio dá L médio de 3,7918 em 480 unidades, não 4; E[L(10)] = 2,030 é cálculo próprio da pesquisa.
- **Testes** (`literature-shift.spec.ts`), PR, modo turno:
  - `UC-SIM-002: M/M/1 with ρ = 0.8 over 480 time units from empty averages 3.7918, not 4`: 1.000 replicações de 28.800 s. Faixa [3,5981; 3,9855], que deixa o 4 de fora; medido 3,7915.
  - `UC-SIM-002: M/M/1 with ρ = 0.8 holds 2.030 parts at 10 time units from empty`: 10.000 replicações de 600 s. Faixa [1,9443; 2,1157]; medido 2,0545.
- **Faixa:** medida, z = 3,5 e 4, com os desvios por replicação de uma sonda (1,75 e 2,143). O z = 3,5 é o maior que ainda separa 3,79 de 4.

### 10. Lei de Little em janela finita (LL.2)

- **Fonte:** Little (2011), LL.2: numa janela com peças no início e no fim, a soma dos tempos de cada peça dentro da janela é igual à área do WIP.
- **Testes:** `UC-SIM-002: the time of every part inside the shift equals the WIP area (Little 2011, LL.2)` (`simulate-replication.spec.ts`), PR, com erro relativo abaixo de 10⁻⁹; e a mesma igualdade como propriedade em 100 plantas geradas, no turno e na janela depois do aquecimento (`properties.spec.ts`).
- **Faixa:** exata, a menos do arredondamento de ponto flutuante.

### 11. MSER-5 no M/M/1 com ρ = 0,8

- **Fonte:** [literatura do motor](../research/literatura-do-motor.md): o MSER-5 dá corte válido nos três indicadores; o corte típico é pequeno.
- **Testes** (`literature-warmup.spec.ts`), PR:
  - `UC-SIM-003: M/M/1 with ρ = 0.8 gets a valid cut for each indicator`: medido, cortes válidos de 0 min na vazão, 5 min no WIP e 10 min no lead time; sugestão de 10 min.
  - `UC-SIM-003: M/M/1 with ρ = 0.8 run with the suggested warm-up holds 4 parts`: o M/M/1 do caso 2 com o aquecimento sugerido dá L em [3,4; 4,6]; medido 4,0514.
- **Faixa:** a mesma do caso 2.

### 12. k estações paralelas idênticas

- **Fonte:** Hopp e Spearman: a capacidade de k estações paralelas de tempo c é k/c.
- **Teste:** `UC-SIM-002: three parallel stations with fixed times make three parts per cycle` (`literature-steady-state.spec.ts`), PR: chegadas a cada 20 s, um buffer que divide pela fila mais curta, três estações de 90 s, 5 replicações de 4.200 s. Vazão de 120 por hora com meia-largura 0.
- **Faixa:** exata. **Medido:** igual.

## O que fica de fora

- **Validação não é verificação:** comparar com modelos analíticos verifica o código; não valida as regras próprias do Takt, como o modelo de fluxo ([Sargent, 2010](https://www.informs-sim.org/wsc10papers/016.pdf)).
- **Desempenho e memória** não são literatura: os tetos e os testes longos que os guardam estão no [sim-engine.md](../architecture/sim-engine.md#tetos-medidos-sub-plano-9).
