# Debate do sub-plano 7, rodada 1: revisão M (metodologia de análise de saída)

> **Resumo.** O MSER-5 do assistente (sub-plano 7) está bem apoiado pela literatura. Proponho três ajustes de fidelidade à fonte, todos baratos e anteriores ao código:
> - validade com `2d ≤ b − 5`;
> - extensão com ⌊b₀/10⌋;
> - um teste de igualdade do prefixo das pilotos.
>
> Para as linhas de tempos fixos, recomendo aceitar o artefato periódico, documentá-lo e fixá-lo num teste. Não recomendo remendar o método.
>
> O aviso do turno do PDR-0023 **não se sustenta**. Refiz a simulação da frente 3 com código próprio, e o resultado se confirmou: o corte do MSER-5 sobre o WIP do turno avisa quase na mesma taxa com e sem viés inicial. Exigir corte válido também não resolve, porque o corte válido acima de T/4 aparece em cerca de 10% dos casos em qualquer carga, com ou sem viés. Recomendo trocá-lo, por um PDR novo, por uma comparação entre replicações: a média do turno contra a média da segunda metade, com IC de 95%. Na minha simulação, essa regra teve alarme falso de até 5% e poder alto com o N padrão de 30.

Revisor M, rodada 1, 10/12/2026. Rótulos: **[Fato]** (com fonte), **[Estimativa]** (cálculo meu, com método), **[Palpite]**.

## Como conferi

- **Fonte primária relida:** baixei o PDF de [Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf) e extraí o texto com um extrator próprio, só com a biblioteca padrão do Python. Três citações das notas conferem palavra por palavra:
  - "if an estimated truncation point falls within the second half of the data series …, this estimate is considered invalid, and more data are produced (default amount is 10% more batches)" (§2);
  - "Sometimes the last few batch values, through chance can be relatively close in value … This is just an artefact of calculating standard error for a very small sample size" (§2);
  - "it is necessary for the simulation to run on from where it previously terminated … the end state of every replication needs to be stored" (§3.1).
- **Cálculos próprios** (Python puro, fora do repositório): o MSER-5 do plano, com lotes de 5, d de 0 a b − 6, empate no menor d e Welford de trás para frente.
  - **(a)** A linha determinística da frente 2: fonte fixa de c s, estação fixa de 50 s, c de 55 a 180 s, n₀ = 100 e 480.
  - **(b)** O aviso do turno: M/M/1 com ciclo de 60 s, T = 480 min, partindo vazia e partindo da distribuição estacionária, N = 5 e 30, 500 macrorreplicações.
  - **(c)** Uma linha de 3 estações com CV 0,25 (gama), vazia contra pré-aquecida por 2000 min, 200 macrorreplicações.
- **Repositório:** o cenário padrão é um turno de 8 h com **30 replicações** (`createDefaultScenario`, `libs/plant-schema/src/defaults.ts`). Na compilação, `durationSec` só entra no teto e no `endSec` (`compile-plant.ts`, linhas 92 a 144).

---

## 1. Validade: `2d < b − 5` ou `2d ≤ b − 5`

**Posição: trocar para `2d ≤ b − 5`.**

- **[Fato]** A fórmula decodificada do analisador final é "Lsol is considered valid when Lsol ≤ ⌊m(b₀ − c)/2⌋" ([mecânica do MSER, §6](../mecanica-do-mser.md)). A prosa diz o mesmo: "falls into the first (b0 − c)/2 batches". Um corte de d lotes "cai nos primeiros k lotes" exatamente quando d ≤ k.
- **[Fato]** Hoad & Robinson (2011, §2, relido) só dizem "second half" / "first half". Isso não decide a fronteira, mas não contradiz o ≤.
- **[Estimativa]** As duas regras só diferem com b ímpar e no ponto d = (b − 5)/2. O efeito estatístico é nulo na prática. A razão para trocar é outra: o plano diz seguir o AutoSimOA, e o ≤ elimina um desvio sem custo nenhum. Os testes ganham (8, 21) → válido e (9, 21) → inválido, como a frente 1 propôs.

## 2. Extensão: ⌈b₀/10⌉ ou ⌊z·b₀⌋

**Posição: trocar para ⌊b₀/10⌋.**

- **[Fato]** A fonte usa ⌊z·b₀⌋ com z = 10% e trata o valor como fixo ("continues running using the default value of ⌊z·b0⌋"). Na Parte 2, os passos foram fixos, de 100 pontos ([mecânica do MSER, §6](../mecanica-do-mser.md)). Hoad & Robinson 2011 confirmam os "10% more batches" (relido).
- **[Estimativa] Casos com b₀ pequeno:** o plano garante n₀ ≥ 100, então b₀ ≥ 20 e o piso nunca dá 0 (o mínimo é 2 lotes, 10 min). Piso e teto só diferem com b₀ fora dos múltiplos de 10. No turno padrão de 8 h, b₀ = 96: 9 lotes pelo piso e 10 pelo teto. Nenhum dos dois tem vantagem estatística. A troca, de novo, só tira um "palpite" do plano.
- **[Estimativa]** Na minha varredura determinística, trocar < por ≤ e o teto pelo piso muda **quais** ciclos falham, mas não **quantos** (seção 3). Isso confirma que a escolha é neutra.

## 3. Linhas de tempos fixos: lotes periódicos e cortes espúrios

**Conferência [Estimativa, cálculo próprio]:** reproduzi os números da frente 2.
- **n₀ = 100:** 76 s/50 s → 35 min na vazão e no WIP, na 1ª tentativa; 58 s → WIP 30 min; 86 s → WIP 50 min, na 5ª; 148 s → 65 min, na 7ª. São 19 de 126 ciclos com sugestão ≥ 20 min, para um enchimento real de 1 a 2 min. Nenhum fica sem sugestão.
- **n₀ = 480 (o turno padrão de 8 h), achado novo:** as sugestões chegam a 130 min (149 s), e **3 a 5 de 126 ciclos terminam sem sugestão** depois de 10 tentativas (77, 151 e 154 s pela regra do plano; 73, 74, 146, 148 e 151 s com ≤ e piso). É pior que a estimativa da frente 1 (1 em 712).

**Leitura metodológica:**
- **[Fato]** O AutoSimOA declara que dado cíclico está fora do escopo: "cyclic data cannot be input directly … The cycle would need to be taken out of the data by averaging over the cyclic periods". Hoad & Robinson chamam de "artefact" o falso mínimo no fim ([séries e pilotos, §2](../series-e-pilotos.md); 2011, §2, relido).
- **[Estimativa]** Numa série determinística, cortar demais **não cria viés**: depois do enchimento real, a série é periódica e a média truncada é a de regime. O custo é só jogar dados fora, e a variância entre replicações é zero de qualquer jeito. O dano é didático: um número maior do que o gráfico mostra. Há também o caso `warmupMin: null`, que já tem saída no UC-SIM-003 (4b): o usuário decide olhando o gráfico.
- **[Estimativa]** Os remédios não compensam no MVP:
  - **médias por ciclo:** o período da série é mmc(c, 60)/60 fatias, até 149 fatias para c = 149 s;
  - **lote maior:** deixa de ser o MSER-5 validado e só reduz a amplitude;
  - **tolerância numérica:** limiar arbitrário;
  - **tratar à parte as pilotos idênticas:** uma regra nova para um caso de borda.

**Posição: aceitar, documentar e fixar num teste.**
- Na RN-SIM-009 (e no UC-SIM-003, garantia ou extensão 4b): "numa linha de tempos fixos cujo ciclo não divide 5 min, a série oscila em regime. O corte sugerido pode passar do enchimento visível, ou não sair; o gráfico mostra a série, e o usuário edita".
- No plano: corrigir a frase da decisão "Série média" ("a linha de tempos fixos dá uma série exatamente constante"), que só vale quando o período divide 300 s.
- Um teste na tarefa 3: `UC-SIM-003: a fixed line whose cycle does not divide 5 min may get a cut past its filling`, com fonte de 76 s e estação de 50 s em regime de 100 min. Esperado pelo meu cálculo: vazão e WIP `{ status: 'valid', cutMin: 35 }`, 1ª tentativa. Se o motor der outro número, o caso vai ao usuário, pela regra do próprio plano.
- **[Palpite]** Se a interface do marco 2 mostrar que isso confunde alunos, o remédio vira um registro próprio, então com dados de uso.

## 4. Lead time ponderado pelas saídas, lotes vazios do começo no corte, lote vazio depois → `noData`

**Posição: sólido; manter. Só acrescentar documentação.**

- **[Fato]** O lote ponderado é a desagregação de Hoad & Robinson 2011 (§3.3), Dᵢ = (Nᵢyᵢ − Nᵢ₋₁yᵢ₋₁)/(Nᵢ − Nᵢ₋₁), sobre uma fatia de 5 min. O AutoSimOA chama de "logically incorrect" o zero na fatia vazia ([séries e pilotos, §1](../series-e-pilotos.md)). O `noData` do plano evita esse zero.
- **[Estimativa] Lotes vazios do começo no corte: correto, e há um argumento a favor.** Pela RN-SIM-008, o lead time de regime conta as peças que saem depois do corte c, com o tempo desde a chegada. As peças que saem em [c, c + W), sendo W o lead time típico, chegaram durante o enchimento e têm lead time curto. Logo, o lead time precisa de cerca de c_WIP + W. É uma dedução da definição do indicador, no espírito da lei de Little, e não um resultado publicado. Ela justifica o MSER-5 próprio do lead time e o máximo entre indicadores (o AutoSimOA também pede o maior; [séries e pilotos, §6](../series-e-pilotos.md)).
- **[Estimativa] O outro lado do argumento:** quando o lead time fica `noData`, o que acontece abaixo de cerca de 12 peças/h pela tabela Poisson da frente 2, a sugestão, feita só com vazão e WIP, pode ficar curta em cerca de um lead time. Recomendo escrever isso na RN-SIM-009: "sem corte do lead time, a sugestão pode não cobrir o lead time das primeiras peças". Não recomendo regra nova.
- **[Fato]** A literatura é silenciosa sobre lacunas no meio da série ([séries e pilotos, §1](../series-e-pilotos.md)). O `noData` é a escolha honesta: não inventa valor.

## 5. Simular de novo desde 0 e pilotos 100 a 104

**Posição: sem objeção metodológica. O teste de igualdade do prefixo vale o custo e deve entrar.**

- **[Fato]** O AutoSimOA continua de onde parou e pede que o software salve o estado final de cada replicação (Hoad & Robinson 2011, §3.1, relido). Simular de novo com a mesma subsequência dá o mesmo resultado **se** o prefixo sai idêntico, e essa equivalência vem do determinismo do Takt, não da literatura.
- **[Fato, repositório]** Na compilação, o horizonte só entra no teto e no `endSec`. A minha leitura sugere que o prefixo sai igual: a fatia [5940, 6000) é a mesma integral nas duas corridas, e um evento em 6000 cai na fatia seguinte. Mas a frase do plano "A parte já simulada sai igual (RN-SIM-001)" não tem teste, e uma mudança futura (um calendário de falhas gerado até o horizonte, por exemplo) a quebraria em silêncio. O teste custa um caso com a `fullPlant`: as primeiras n₀ fatias da piloto de n₀ + 10 são iguais às da piloto de n₀.
- **[Fato]** A separação das pilotos é "more correct statistically", embora o reuso seja aceitável quando m ≫ l (Law 2015, §9.5.2, p. 523–524, via [séries e pilotos, §4](../series-e-pilotos.md); não reli o livro). As subsequências 100 a 104 do MRG32k3a são disjuntas das 0 a 99, e o plano amarra 100 a `PLANT_LIMITS.maxReplicationCount` num teste. Sem objeção.
- **[Estimativa] Uma ressalva para documentar, sem mudar o plano.** O corte sai da média de 5 pilotos, mas a execução final usa N = 30 por padrão. O viés que sobra depois do corte não encolhe com N, e o IC encolhe com 1/√N: um resíduo invisível com 5 pilotos pode ficar perto da meia-largura com 30. O AutoSimOA usa k = 5 por padrão, sem casar com N ([séries e pilotos, §3](../series-e-pilotos.md)). Vale uma frase na RN-SIM-009 e no texto da interface ("a sugestão é um ponto de partida; com muitas replicações, prefira um aquecimento maior").

## 6. O aviso do turno (PDR-0023)

**Conferência [Estimativa, simulação própria].** Critério A = o do PDR-0023. Critério B = só corte válido acima de T/4. Critério D = comparação entre replicações (descrita abaixo).

M/M/1, ciclo de 60 s, T = 480 min, 500 macrorreplicações:

| ρ | Viés real do turno vazio | A, vazio, N=30 | A, **sem viés**, N=30 | B, qualquer caso | D, vazio, N=30 | D, **sem viés**, N=30 | D, vazio, N=5 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0,5 | 1% | 0,05 | 0,08 | 0,02–0,06 | 0,00 | 0,00 | 0,04 |
| 0,8 | 5–6% | 0,43 | 0,39 | 0,07–0,10 | 0,14 | 0,05 | 0,05 |
| 0,9 | 19% | 0,80 | 0,64 | 0,08–0,18 | 0,57 | 0,04 | 0,14 |
| 0,95 | 44% | 0,95 | 0,78 | 0,10–0,11 | 0,91 | 0,03 | 0,21 |

Linha de 3 estações, CV 0,25, 200 macrorreplicações, N = 30:

| ρ | Viés do turno vazio contra o pré-aquecido | A, vazio | A, pré-aquecido | D, vazio | D, pré-aquecido | Regra 0,85 |
| --- | --- | --- | --- | --- | --- | --- |
| 0,90 | 2% | 0,24 | 0,26 | 0,00 | 0,00 | avisa |
| 0,95 | 5% | 0,74 | 0,64 | 0,00 | 0,00 | avisa |
| 0,98 | 28% | 1,00 | 0,80 | 0,92 | 0,00 | avisa |

**O que os números dizem:**
- **[Estimativa]** Confirmo a frente 3. O critério A avisa quase na mesma taxa sem viés inicial; na M/M/1, 52% a 68% das execuções com ρ ≥ 0,9 dão corte inválido. É a falha (2) de Wang & Glynn (2016): "the minimizer of the usual MSER statistic exceeds n/2" ([aviso do turno, §4](../aviso-do-turno.md)). Com corte inválido, o MSER-5 diz que **não há dados suficientes**, e não que há transiente longo (AutoSimOA). Usar o inválido como prova de transiente contraria o significado que a fonte lhe dá.
- **[Estimativa]** Exigir corte válido (B) não salva o critério: B fica em cerca de 0,1 em qualquer ρ, com ou sem viés. O MSER-5 subestima o corte quando o viés é gradual ([Fato], AutoSimOA Parte 2: "the more sharply the initial bias declines … underestimate"; [mecânica do MSER, §8](../mecanica-do-mser.md)). Com o T/4, o corte quase nunca é válido.
- **[Fato]** A regra antiga de 0,85 vem de Whitt, (1 − ρ)⁻², mas foi calibrada para variabilidade exponencial e ciclo de cerca de 60 s ([saída das replicações, §5](../../../saida-das-replicacoes.md)). **[Estimativa]** Na linha de CV 0,25, ela avisa em ρ = 0,9 e 0,95 com 2% a 5% de viés. É o defeito que motivou o PDR-0023.
- **[Fato]** A fórmula de Whitt só cobre filas que se aproximam por movimento browniano refletido (GI/G/1, tandem de Jackson) ([aviso do turno, §3](../aviso-do-turno.md)). Ela não cobre falhas, bloqueio nem retrabalho.

**Critério D:**
- **Cálculo:** em cada replicação i, gᵢ = (WIP médio da segunda metade) − (WIP médio do turno inteiro). O resultado avisa quando:
  - o IC de 95% de ḡ (a t de Student, a mesma `estimateMean` com a tabela t₀,₉₇₅ que o motor já tem) fica inteiro acima de 0;
  - **e** ḡ passa de 10% da média da segunda metade.
- **Desempenho** (bilateral a 95%, para reusar a tabela existente):
  - na M/M/1, alarme falso de até 3% e poder de 44% (ρ = 0,9) e de 87% (ρ = 0,95) com N = 30;
  - com t₀,₉₅ unilateral, alarme falso de até 5% e poder de 57% e 91% (tabela acima).
- **[Fato]** A base estatística é a mais sólida do repertório do Takt. As replicações são independentes e identicamente distribuídas, então o IC t sobre uma diferença por replicação é o de Law, sem estimar a variância de uma série autocorrelacionada ([saída das replicações, §2](../../../saida-das-replicacoes.md); Law, WSC 2023). A família "comparar partes da corrida" é a de Schruben (1982) e de Goldsman, Schruben e Swain (1994), vista só pelo resumo ([aviso do turno, §2](../aviso-do-turno.md)).
- **[Estimativa]** Nenhuma fonte publica essa regra exata, nem o limite de 10%; os dois ficam rotulados como estimativa, como o 0,25 e o 0,85 ficavam. A segunda metade ainda carrega viés, então ḡ subestima o viés, e o erro é para o lado conservador: avisa menos, nunca à toa.
- **[Estimativa]** Uma linha determinística dá S = 0 e meia-largura 0. A regra então se reduz a "ḡ > 10%", que é a resposta exata.
- **Com N < 2**, não há IC e não avisa. Com N = 5, o poder é baixo e o aviso quase nunca aparece. Isso deve estar escrito, mas o padrão é 30.

**[Palpite] Didática.** "O WIP médio do turno ficou 25% abaixo do da segunda metade" se lê direto no gráfico de WIP, é estável entre sementes (com N = 30) e não pede que o aluno entenda "corte inválido". Responde à pergunta do PDR-0020: o enchimento pesa no número do turno?

**Posição: trocar o critério do PDR-0023 pelo D, num PDR novo que o substitua**, antes da tarefa 4. O critério D:
- tira o MSER-5 do turno e o mínimo de 100 min;
- muda os detalhes do `LONG_TRANSIENT` (por exemplo, `{ gapRatio }` no lugar de `{ cutMin }`; o nome fica com o usuário);
- deixa o sub-plano 7 mais simples: a tarefa 4 deixa de depender da tarefa 2.

Se o usuário não quiser outro PDR agora, a segunda melhor opção é **retirar o aviso** até o D ser decidido. Um aviso que aparece numa série sem viés ensina o aluno a desconfiar da ferramenta. Voltar ao 0,85 é a terceira: estável, mas errado para linhas de baixa variabilidade.

## 7. Outras discordâncias com a literatura

1. **Comparação de cenários e o maior aquecimento.** **[Fato]** O AutoSimOA, em "Multiple Scenarios", manda usar "the largest warm-up period … estimated for all" ([séries e pilotos, §6](../series-e-pilotos.md)). A RN-SIM-010 exige o mesmo aquecimento nos cenários comparados, mas nem a RN-SIM-009 nem o UC-SIM-003 dizem qual. Basta uma frase: ao comparar, usar o maior entre as sugestões dos cenários. É documentação; a interface fica para o marco 2.
2. **A frase "série exatamente constante" do plano** (decisão "Série média") só vale quando o período divide 300 s (seção 3). Corrigir.
3. **O máximo entre indicadores puxa o corte para cima** **[Estimativa, frente 2]**. É o comportamento pedido pelo AutoSimOA. Não muda, mas é o que torna a seção 3 visível: o máximo herda o corte espúrio do indicador mais periódico.
4. **Nada mais contradiz a literatura:** divisor (b − d)², d até b − 6, empate no menor d (White, Cobb & Spratt 2000), resto descartado no fim, n ≥ 100, 5 pilotos, 10 tentativas e Welford. Concordo com as frentes 1 e 2.

---

## Mudanças que recomendo

| # | Mudança | Onde |
| --- | --- | --- |
| 1 | `isValidTruncation` = `2d ≤ b − 5`; testes (8, 21) → válido e (9, 21) → inválido; texto da restrição global | plano (e RN-SIM-009 na tarefa 1) |
| 2 | Extensão de ⌊b₀/10⌋ lotes, rotulada como fonte (AutoSimOA) e não como palpite | plano (e RN-SIM-009) |
| 3 | Empate no menor d e d até b − 6 deixam de ser palpite (White, Cobb & Spratt 2000; AutoSimOA), como a frente 1 propôs | plano; `references.md` na tarefa 2 |
| 4 | Linhas de tempos fixos: documentar o corte espúrio e a possível falta de sugestão; teste 76 s/50 s → 35 min | documentação (RN-SIM-009, UC-SIM-003) e plano (teste na tarefa 3) |
| 5 | Corrigir "a linha de tempos fixos dá série exatamente constante" | plano |
| 6 | Teste do prefixo: as n₀ primeiras fatias da piloto estendida iguais às da piloto curta (`fullPlant`) | plano (tarefa 3) |
| 7 | Lead time `noData`: a sugestão pode ficar curta em cerca de um lead time; 5 pilotos e N = 30 | documentação (RN-SIM-009) |
| 8 | Comparar cenários com o maior aquecimento entre as sugestões | documentação (RN-SIM-009 ou UC-SIM-003) |
| 9 | Trocar o aviso do turno pelo critério D (IC de 95% da diferença por replicação acima de 0 e ḡ > 10% da segunda metade), sem MSER-5 no turno; se não houver PDR agora, retirar o aviso | PDR novo que substitui o PDR-0023, depois plano (tarefa 4) |
| 10 | Citar Law 2015, §9.5.2, na separação das pilotos | documentação (RN-SIM-009, `references.md`) |

## Fontes

**Relida nesta revisão (texto do PDF):**
- Hoad, K.; Robinson, S. 2011. "Implementing MSER-5 in commercial simulation software and its wider implications". *Proceedings of the 2011 WSC*, 495–503. https://www.informs-sim.org/wsc11papers/044.pdf

**Citadas pelas notas das frentes 1 a 3**, que conferi quanto à coerência e não reli:
- AutoSimOA, relatório do analisador final (.doc). https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc
- AutoSimOA, "Automating warm-up length estimation. Part 2: MSER-5 – a full analysis" (.doc), 2008. https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc
- Law, A. M. 2015. *Simulation Modeling and Analysis*, 5ª ed., §9.5.2, p. 523–524. McGraw-Hill.
- Law, A. M. 2023. "Design and analysis of simulation experiments using three simple statistical formulas". *Proceedings of the 2023 WSC*. https://www.informs-sim.org/wsc23papers/124.pdf
- Wang, R. J.; Glynn, P. W. 2016. "On the marginal standard error rule and the testing of initial transient deletion methods". *ACM TOMACS* 27(1). https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf
- White, K. P.; Cobb, M. J.; Spratt, S. C. 2000. "A comparison of five steady-state truncation heuristics for simulation". *Proceedings of the 2000 WSC*, 755–760. https://www.informs-sim.org/wsc00papers/099.PDF
- Whitt, W. 1989. "Planning queueing simulations". *Management Science* 35(11):1341–1366 (só o resumo).
- Schruben, L. 1982. "Detecting initialization bias in simulation output". *Operations Research* 30(3):569–590 (só o resumo).
- Goldsman, D.; Schruben, L. W.; Swain, J. J. 1994. "Tests for transient means in simulated time series". *Naval Research Logistics* 41(2):171–187 (só o resumo).

**Notas do projeto:** [mecânica do MSER](../mecanica-do-mser.md), [séries e pilotos](../series-e-pilotos.md), [aviso do turno](../aviso-do-turno.md), [saída das replicações](../../../saida-das-replicacoes.md).

**Cálculos próprios:** scripts temporários fora do repositório. O método está descrito em "Como conferi" e nas seções 3 e 6, para poder ser refeito no motor.
