# Mecânica do MSER-5 do assistente de aquecimento: conferência com a literatura

Notas de pesquisa para o [plano do sub-plano 7](../../../plans/2026-12-09-motor-assistente-de-aquecimento.md) (seções "Restrições globais", "Decisões tomadas com o usuário", "Decisões técnicas deste plano" e Tarefa 2). Elas conferem a mecânica do MSER-5 escolhida pelo plano, item por item, e complementam as [notas de MSER-5 da literatura do motor](../literatura-do-motor/mser5-e-analise-de-saida.md) sem repeti-las, exceto para corrigir.

Convenções:
- **[Fato]**: afirmação com fonte lida, com link e, quando possível, citação exata.
- **[Estimativa]**: inferência bem apoiada nos fatos, ou cálculo próprio com o método descrito.
- **[Palpite]**: opinião com pouco apoio direto.

## Como li as fontes

- Os dois relatórios .doc do AutoSimOA (Parte 2 e analisador final) foram lidos pelo texto completo do Word. As fórmulas deles são objetos "Equation.3" embutidos, que as notas anteriores não conseguiram ler. Desta vez decodifiquei esses objetos com um leitor próprio do formato MTEF v3 (Equation Editor 3.0), feito só com a biblioteca padrão do Python. Por isso, quatro fórmulas que antes eram lacunas agora têm texto: b₀ = ⌊n/m⌋, a validade Lsol ≤ ⌊m(b₀ − c)/2⌋, a extensão ⌊z·b₀⌋ e a estatística (7). **[Estimativa]** A associação entre cada objeto e o lugar dele no texto foi feita pelo conteúdo e pela contagem. Há exatamente dois objetos ⌊m(b₀ − c)/2⌋ e dois lugares do texto que comparam Lsol com um limite. Há também exatamente dois objetos ⌊z·b₀⌋ e dois lugares que falam da quantidade de dados extras.
- Os PDFs da WSC foram lidos pelo texto extraído dos fluxos do PDF. As ligaduras "fi" e "fl" somem na extração, e as citações abaixo as recolocam.
- O código das implementações publicadas foi lido direto do GitHub, nos commits indicados na lista de fontes.

---

## 1. Variante: buscar em tudo menos a cauda e rejeitar depois, ou buscar só na primeira metade

**Veredito: a literatura publica as duas variantes. A do plano é exatamente a do AutoSimOA, que é a fonte que o plano cita. Uma afirmação da pesquisa anterior está errada: a variante da primeira metade também detecta o caso inválido.**

**[Fato] A variante original do MSER-5 busca só na primeira metade.** No artigo que testou o MSER-5 pela primeira vez numa comparação publicada: "For the MSER and MSER-5 rules, equation (2) is evaluated over the initial half of the test sequences for candidate truncation points d = 1, …, ⌊n/2⌋. If the argument is nonincreasing, resulting in d* = ⌊n/2⌋, then it is concluded that the sample size n is inadequate." ([White, Cobb & Spratt 2000](https://www.informs-sim.org/wsc00papers/099.PDF), seção 3.1). Não consegui conferir no PDF renderizado se o primeiro candidato é d = 1 ou d = 0, porque a extração só mostra "d =1,…". A equação (2) do mesmo artigo vai de d = 0 em diante.

**[Fato]** Mokashi et al. repetem essa definição: "d* = argmin_{0 ≤ d ≤ ⌊k/2⌋} z_{1−α/2} S_Z(k,d)/√(k−d); but if d* = ⌊k/2⌋, then MSER-5 fails because of inadequate sample size". Eles acrescentam que White, Cobb & Spratt "do not suggest a method for increasing the sample size" ([Mokashi et al. 2010](https://www.informs-sim.org/wsc10papers/088.pdf), seção 2).

**[Fato]** Pasupathy e Schmeiser chamam isso de sugestão comum: "A common suggestion in the recent literature is to choose K = {0, 1, 2, …, ⌊n/2⌋}, so that no more than half of the data can be deleted". Também escrevem: "The recent concensus upper limit is k = n/2" ([Pasupathy & Schmeiser 2010](https://www.informs-sim.org/wsc10papers/017.pdf), seções 6.1 e 7.1).

**[Fato] A variante do AutoSimOA busca até restarem c lotes e depois rejeita.** O analisador final calcula a estatística "until only c (default is c = 5) batches are remaining". Em seguida, "The estimate is only valid if it falls into the first (b0 - c)/2 batches". Na seção do algoritmo: "Lsol is considered valid when Lsol ≤ ⌊m(b0 − c)/2⌋" (a fórmula foi decodificada do objeto embutido) ([AutoSimOA, analisador final](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc)). Hoad e Robinson resumem: "if an estimated truncation point falls within the second half of the data series …, this estimate is considered invalid, and more data are produced (default amount is 10% more batches)" ([Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf)). White e Franklin também descrevem a regra como prática geral: "Implementations of MSER include a rule that forces more data to be collected if the selected d* falls in the second half of the collected sample" ([White & Franklin 2010](https://www.informs-sim.org/wsc10papers/086.pdf), seção 4.4).

**[Fato] Uma fonte posterior descreve as duas variantes como uma só.** Wang e Glynn escrevem que "works such as White et al. [2000] and Hoad et al. [2010] let the argmin range over k = 0, …, ⌊n/2⌋ − 1. A truncation value of ⌊n/2⌋ − 1 is taken to mean that a longer simulation time horizon is required" ([Wang & Glynn 2016](https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf), seção 3). Para o AutoSimOA, o próprio relatório desmente essa leitura, porque busca além da metade (ver acima). O artigo do JORS de 2010 não pôde ser aberto (403).

**[Fato] Implementações publicadas em código:**

| Implementação | Faixa de busca | O que faz com um corte tardio |
| --- | --- | --- |
| AutoSimOA (relatório) | d de 0 até restarem c = 5 lotes | Rejeita se Lsol > ⌊5(b₀ − 5)/2⌋ e pede mais dados |
| [kim-convergence](https://github.com/openkim/kim-convergence/blob/7cc777aef1fbc8fb8dc69bff8ba4112f25368a4f/kim_convergence/ucl/mser_m.py) (OpenKIM), `mser_m` | `d[:-ignore_end]`, com `ignore_end` padrão = máx(1, mín(5, b//4)), ou seja, d ≤ b − 6 | Rejeita se `truncate_index > processed_sample_size // 2`, metade de **todos** os dados, e não (b₀ − c)/2 |
| [KSL](https://github.com/rossetti/KSL/blob/35779a087d879828850a11d35a5e9931a5f0e351/KSLCore/src/main/kotlin/ksl/observers/welch/WelchDataFileAnalyzer.kt) (Rossetti), `computeMSER` | `for (d in 0..<m - 5)`, ou seja, d ≤ b − 6 | Não rejeita nada |
| [pyMSER](https://github.com/IBM/pymser/blob/797a8ed33450ed9c97e4b981a0549743e3cf66f4/src/pymser/pymser.py) (IBM) | `range(n - 2)`, ou seja, d ≤ b − 3 | Só avisa ("t0 > 75% of the data") |
| [JMT](https://github.com/Java-Modelling-Tools/jmt/blob/f45246fd8c84be3d85d85ce55c2cb55987a591be/jmt-engine/src/main/java/dataAnalysis/NewDynamicDataAnalyzer.java) (Java Modelling Tools), `deleteTransient` | Só a primeira metade, `index = data / 2` | Aceita o corte só se `d - 1 <= nSamples / 25` |

Sánchez e White citam o JMT como adoção do MSER-5 ([Sánchez & White 2011](https://www.informs-sim.org/wsc11papers/043.pdf)).

**[Estimativa]** As duas variantes não são equivalentes. A da primeira metade só falha quando o mínimo cai na fronteira ⌊n/2⌋. Se a curva tem um mínimo local no começo e um mínimo global mais baixo depois da metade, ela aceita o mínimo local. O AutoSimOA, nesse mesmo caso, rejeita e estende. A escolha do plano (AutoSimOA) continua coerente com a RN-SIM-009 e com a fonte citada.

**[Correção]** A [pesquisa da literatura do motor](../../literatura-do-motor.md) diz que o MSER-GM "nunca detecta o caso inválido". Isso está errado para a definição de White, Cobb & Spratt (2000) e de Mokashi et al. (2010), que declaram amostra insuficiente quando d* = ⌊n/2⌋. A afirmação certa é outra: essa variante detecta menos casos inválidos, porque só olha a fronteira.

## 2. Estatística MSER(d) = Σ_{j>d}(Y_j − Ȳ_d)² / (b − d)² sobre lotes de 5

**Veredito: confirmada. O divisor (b − d)² é o da formulação original e o do AutoSimOA. Nenhuma fonte mede o efeito de trocar o divisor.**

**[Fato]** A equação (7) do analisador final, decodificada do objeto embutido, é d* = argmin_{n>d≥0} [1/(n−d)²] Σ_{i=d+1}^{n} (Y_i − Ȳ_{n,d})². O MSER-5 aplica essa equação aos lotes: "MSER-m (unlike MCR or MSER) applies equation (7) to a series of [b] batch averages instead of to the raw output data series" ([AutoSimOA, analisador final](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc)). A mesma forma aparece em:
- [White, Cobb & Spratt 2000](https://www.informs-sim.org/wsc00papers/099.PDF), eq. (2);
- [White & Franklin 2010](https://www.informs-sim.org/wsc10papers/086.pdf): "MSER(d, n) = 1/(n−d)² Σ_{t=d+1}^{n} (y_t − ȳ(n,d))²";
- [Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf).

Mokashi et al. usam S²_Z(k,d) = (1/(k−d)) Σ(Z_j − Z̄)² e minimizam z·S_Z/√(k−d). O argmin é o mesmo ([Mokashi et al. 2010](https://www.informs-sim.org/wsc10papers/088.pdf)).

**[Fato]** A alternativa é a do MSER-LLM, que "divides by n − k − 1", e os autores registram: "One could argue about whether to divide by n − k or n − k − 1" ([Pasupathy & Schmeiser 2010](https://www.informs-sim.org/wsc10papers/017.pdf)). O KSL calcula `v * (nd - 1.0) / (nd * nd)` a partir da variância não viesada, o que dá de novo Σ/(n − d)² ([KSL](https://github.com/rossetti/KSL/blob/35779a087d879828850a11d35a5e9931a5f0e351/KSLCore/src/main/kotlin/ksl/observers/welch/WelchDataFileAnalyzer.kt)). O pyMSER usa `sum_sq_diff / (n - k)**2` ([pyMSER](https://github.com/IBM/pymser/blob/797a8ed33450ed9c97e4b981a0549743e3cf66f4/src/pymser/pymser.py)). A estatística do JMT foge da fórmula publicada: `z = sumSquare / sumW`, uma variância ponderada sem a segunda divisão pelo tamanho da cauda ([JMT](https://github.com/Java-Modelling-Tools/jmt/blob/f45246fd8c84be3d85d85ce55c2cb55987a591be/jmt-engine/src/main/java/dataAnalysis/NewDynamicDataAnalyzer.java)).

**[Estimativa]** O divisor importa pouco, mas não é neutro. A razão entre as duas formas é (b − d)/(b − d − 1). Ela é quase 1 no começo e chega a 6/5 na última cauda que o plano avalia (6 lotes). Portanto, o divisor (b − d)(b − d − 1) pune um pouco mais as caudas curtas e só muda o argmin quando o mínimo está perto do fim, que já é a região inválida. Nenhuma fonte compara os dois divisores isoladamente.

## 3. Fim da faixa de candidatos: d até b − 6 ou até b − 5

**Veredito: o texto do AutoSimOA favorece b − 6 em duas de três frases, e duas implementações publicadas usam b − 6. O palpite do plano passa a ter apoio.**

**[Fato]** Três frases do [analisador final](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc):
- "This is repeated until only c (default is c = 5) batches are remaining." Essa frase é compatível com o último d = b₀ − 5.
- "Once the b0 - c test statistic values have been calculated". São b₀ − c valores, de d = 0 a d = b₀ − c − 1 = b₀ − 6.
- "The letter c (default value = 5) is the number of batches at the end of the data for which a test statistic is not calculated." Essa frase não estava nas notas anteriores e também dá d ≤ b₀ − 6, se cada estatística fica associada ao primeiro lote que ela mantém.

Hoad e Robinson escrevem "stop calculating the test statistic at a default of 5 batches (5x5=25 data points) from the end of the data series", o que não desfaz a dúvida ([Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf)). Os relatórios de 2008 diziam "a default value of 5 points" ([AutoSimOA Parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc); [Hoad, Robinson & Davies 2008](https://www.informs-sim.org/wsc08papers/063.pdf)).

**[Fato]** O kim-convergence (`d[:-ignore_end]`, com 5 lotes ignorados) e o KSL (`0..<m - 5`) param em d = b − 6 (links na seção 1).

**[Estimativa]** As notas anteriores dizem que o ±1 "só afeta o último ponto, que nunca é válido". Isso é quase certo, mas não totalmente. O ponto d = b − 5 é sempre inválido, mas, se ele fosse o mínimo global, transformaria em inválida uma tentativa que, sem ele, poderia ter argmin válido. O efeito é pequeno e só aparece na tentativa em que a cauda de 5 lotes é a mais "lisa".

## 4. Empate pelo menor d

**Veredito: tem fonte primária. O plano pode trocar o "palpite" por fato.**

**[Fato]** "Otherwise, any ties are resolved by selecting the earliest truncation point." ([White, Cobb & Spratt 2000](https://www.informs-sim.org/wsc00papers/099.PDF), seção 3.1). É o artigo que introduziu o MSER-5 numa comparação publicada, com Spratt (1998) como origem.

**[Fato]** O código publicado segue a mesma regra, com exceções:
- o KSL devolve o primeiro índice ("For ties, this returns the first found", `KSLArrays.indexOfMin`);
- o kim-convergence usa `np.nanargmin`, e o `numpy.argmin` documenta "In case of multiple occurrences of the minimum values, the indices corresponding to the first occurrence are returned" ([NumPy](https://numpy.org/doc/stable/reference/generated/numpy.argmin.html));
- o pyMSER usa `torch.argmin`: "If there are multiple minimal values then the indices of the first minimal value are returned" ([PyTorch](https://docs.pytorch.org/docs/2.15/generated/torch.argmin.html)).
- Exceções: Wang e Glynn definem, para a análise assintótica deles, d(n) = **max** argmin_{0≤k≤⌊γn⌋} g_n(k) ([Wang & Glynn 2016](https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf)). O JMT percorre do meio para o começo com `<` estrito e, por isso, fica com o maior d empatado.

**[Estimativa]** O menor d é o que faz os dois testes determinísticos do plano funcionarem: a série constante dá 0, e o degrau sem ruído corta no fim do degrau. Com o maior d, a série constante cortaria em b − 6. A escolha do plano (varrer do fim para o começo e guardar com `<=`) implementa a regra de White, Cobb & Spratt.

## 5. Observações que não fecham um lote

**Veredito: descartadas no fim. Há fonte direta.**

**[Fato]** Fontes que fixam o descarte no fim:
- White, Cobb & Spratt definem os lotes como Z_j = (1/m) Σ_{p=1}^{m} Y_{m(j−1)+p}, com b = ⌊n/m⌋, "where ⌊·⌋ is the maximum integer function". Os lotes usam as b·m primeiras observações ([White, Cobb & Spratt 2000](https://www.informs-sim.org/wsc00papers/099.PDF), eq. 3).
- Mokashi et al. usam a mesma forma, com k = ⌊N/5⌋ ([Mokashi et al. 2010](https://www.informs-sim.org/wsc10papers/088.pdf)).
- O AutoSimOA dá b₀ = ⌊n/m⌋ (fórmula decodificada) e "the length of the data used to construct this batched data set is therefore n* = b0·m" ([AutoSimOA, analisador final](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc)).
- Pasupathy e Schmeiser falam das "orphaned observations at the end of the data series" ([Pasupathy & Schmeiser 2010](https://www.informs-sim.org/wsc10papers/017.pdf)).
- No código, o pyMSER comenta "this will remove the last points to make a closed batch", e o kim-convergence usa `time_series_data[:processed_sample_size]`.

## 6. Valores do laço: n ≥ 100, 5 pilotos, +10%, 10 tentativas, maior corte

**Veredito: todos confirmados. O texto decodificado traz duas novidades: a extensão é ⌊z·b₀⌋ (piso, sobre b₀), e a validade usa ≤.**

**[Fato]** Valores confirmados no [analisador final](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc):
- **Mínimo:** "The initial length n should be greater or equal to 100, giving at least 20 batches."
- **Pilotos e média por índice:** "run the simulation model with k replications (default, k = 5) and average the output data over these replications to create one set of data, Yn, of length n".
- **Extensão:** "Enough data to create a further ⌊z·b0⌋ [batches] are produced (where the default for z is set at 10%)". A fórmula entre colchetes foi decodificada do objeto embutido: **piso** de z·b₀. As notas anteriores leram "[z·b]".
- **Limite de tentativas:** "If 10 invalid estimates occur in a row the program pauses, informs the user and asks if the user wishes to continue."
- **Maior corte:** "The user can decide to run the model for other scenarios, using the largest warm-up period, number of replications or run-length estimated for all the output variables of interest."

**[Estimativa] A extensão incide sobre b₀ e não cresce composta.**
- O símbolo é b₀, que o relatório define como "the initial number of batches".
- Depois que o usuário pede um salto maior, "the algorithm then continues running using the default value of ⌊z·b0⌋", o que trata ⌊z·b₀⌋ como uma quantidade fixa.
- Nos testes da Parte 2, cada série rejeitada recebeu "successively 100 more data points", ou seja, 10% fixos de n = 1000 ([AutoSimOA Parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc)).

Resta uma ambiguidade: b₀ é redefinido a cada execução do MSER-5 ("b = b0, the initial number of batches" do laço). A leitura "b₀ da primeira tentativa" é a mais provável, mas o texto não a afirma.

**[Fato] Arredondamento.** A fonte usa piso: ⌊b₀/10⌋. O plano usa teto: ⌈b₀/10⌉. Com b₀ ≥ 20, o piso nunca dá zero. Os dois coincidem quando b₀ é múltiplo de 10 (n₀ = 100 dá 2 lotes nos dois) e diferem nos outros casos: b₀ = 25 dá 2 pelo piso e 3 pelo teto.

**[Fato] Validade com ≤.** "Lsol is considered valid when Lsol ≤ ⌊m(b0 − c)/2⌋" e "Any Lsol value > ⌊m(b0 − c)/2⌋ is rejected" (fórmula decodificada). Com Lsol = 5d e m = 5, isso equivale a **2d ≤ b − 5**. O plano usa `2 × d < b − 5`:
- com b par, b − 5 é ímpar e as duas regras coincidem; é o caso do exemplo do plano, b = 20: d = 7 é válido, d = 8 é inválido;
- com b ímpar, elas diferem: com b = 21, d = 8 é válido na fonte e inválido no plano.

O b ímpar acontece no Takt, por exemplo com n₀ = 105 fatias (b₀ = 21) ou com b₀ = 22 e o teto do +10% (22 + 3 = 25).

**[Fato] Evidência de que estender resolve.** Nos testes da Parte 2, "for all of the data sets a valid Lsol value … was returned by the time the data length was doubled (i.e. n = 2000)", e "for the other data types [que não o ARMA(5,5)] a further 100 or 200 data points would suffice" ([AutoSimOA Parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc)). **[Estimativa]** Com 10 tentativas de +10% sobre b₀, a última piloto tem cerca de 1,9 × n₀, um pouco abaixo do dobro em que a Parte 2 viu todas as séries ficarem válidas. Isso é coerente com "10 invalid estimates in a row": a décima estimativa inválida acontece em n₀ + 9 incrementos.

**[Fato]** Comprimento da piloto: "It is strongly advised that the user does not use a run-length, n, for warm-up that is much greater than the n that will be used in subsequent runs" ([AutoSimOA, analisador final](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc)). Num teste com N(100, 19) e transiente linear de 50 pontos, porém, 75% dos conjuntos tiveram o mesmo corte com n = 1100 e no primeiro corte válido ([Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf), seção 3.4).

## 7. Numérica: Welford de trás para frente

**Veredito: não achei orientação publicada sobre a estabilidade numérica do MSER em si. A escolha do plano tem precedente numa implementação publicada (JMT) e apoio na literatura geral de variância.**

**[Fato]** O JMT calcula a soma dos quadrados de cada cauda com uma recorrência de Welford ponderada, do fim para o começo: `y = (miniB_elem / miniW_elem) - oldMean; mean = oldMean + (miniW_elem * y / sumW); sumSquare += miniW_elem * y * y - miniW_elem * miniW_elem * y * y / sumW` ([JMT](https://github.com/Java-Modelling-Tools/jmt/blob/f45246fd8c84be3d85d85ce55c2cb55987a591be/jmt-engine/src/main/java/dataAnalysis/NewDynamicDataAnalyzer.java)). O kim-convergence usa somas acumuladas ingênuas (Σy² − (Σy)²/(b − d)) e, para não depender delas, trata a série constante à parte, por tolerância absoluta: "Special case if timeseries is constant", e devolve corte 0 ([kim-convergence](https://github.com/openkim/kim-convergence/blob/7cc777aef1fbc8fb8dc69bff8ba4112f25368a4f/kim_convergence/ucl/mser_m.py)). O pyMSER troca os valores abaixo de 1e-9 pelo máximo, para "Remove potential too low values that apears artificially on last points" ([pyMSER](https://github.com/IBM/pymser/blob/797a8ed33450ed9c97e4b981a0549743e3cf66f4/src/pymser/pymser.py)). O KSL e o pyMSER recalculam cada cauda do zero, em O(b²).

**[Fato]** Fontes gerais:
- a recorrência é de [Welford 1962](https://doi.org/10.1080/00401706.1962.10490022) (*Technometrics* 4(3):419–420, DOI conferido no Crossref);
- a análise de erro clássica dos algoritmos de variância, que desaconselha a fórmula de uma passada Σx² − (Σx)²/n, é de [Chan, Golub & LeVeque 1983](https://doi.org/10.1080/00031305.1983.10483115) (*The American Statistician* 37(3):242–247; li só os metadados, não o texto).

**[Estimativa]** A afirmação do plano sobre caudas iguais está certa. Na recorrência, δ = y − média é exatamente 0 quando y é igual à média corrente, de modo que média e soma dos quadrados ficam exatamente como estão. Uma cauda bit a bit constante dá MSER = 0 exato. Isso vale só para valores **idênticos em ponto flutuante**. A regra do `meanOf` (média de valores iguais devolve o valor) é o que garante essa igualdade nos lotes e na série média, e a abordagem é melhor que a tolerância do kim-convergence porque não cria um limiar arbitrário.

## 8. Modos de falha conhecidos

**[Fato] Viés fraco ou que cai depressa leva a corte subestimado.** Sobre a severidade: "As the severity decreases, MSER-5 is more likely to underestimate the warm-up period and to remove an increasingly lower percentage of the bias". Sobre a forma: "The more sharply the initial bias declines, the more likely MSER-5 is to underestimate the warm-up period" ([AutoSimOA Parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc), conclusões). White e Franklin derivam um limiar de sinal/ruído "below which bias cannot be detected. In effect, the bias gets lost in the noise", e o limiar sobe com a autocorrelação ([White & Franklin 2010](https://www.informs-sim.org/wsc10papers/086.pdf)).

**[Correção]** A pesquisa da literatura do motor atribui à Parte 2 a frase "will increasingly underestimate the truncate point for decreasing severity of bias". Não a encontrei no texto completo da Parte 2 nem no artigo da WSC 2008. A frase verificada é a da Parte 2 citada acima.

**[Fato] Falso mínimo no fim.** "Sometimes the last few batch values, through chance can be relatively close in value, thus producing a very low (and indeed minimum) standard error (test statistic) value, hence causing the algorithm to recommend a truncation point at the end of the data series" ([Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf)). Usar a média das pilotos agrava o problema: "Using averaged data rather than single run data increases the probability of getting an 'end point' Lsol value but also increases the probability of procuring a more accurate estimate of L" ([AutoSimOA Parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc)).

**[Fato] Saídas discretas têm empates em zero no fim.** "If the Y_j's are discrete rvs, then the event {Y_{n−l} = Y_{n−l+1} = ··· = Y_{n−1}} typically has positive probability … so that g_n(n − l) = 0". Num M/M/1 com indicador de excedência, os poucos cortes não nulos "occurred near the maximum allowable index for the argmin", porque "consecutive observations near the end of the simulation output can be identically equal to 1". Os autores notam, porém, que "all MSER-LLM and MSER-5 truncation values were equal to 0" nesse exemplo ([Wang & Glynn 2016](https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf), seções 3 e 5). **[Estimativa]** No Takt, a vazão por fatia é uma contagem inteira. Com o lote de 5 e a média de 5 pilotos, a chance de 6 lotes finais idênticos cai muito, mas não chega a zero em linhas quase determinísticas.

**[Fato] Autocorrelação alta.** 7,4% de 201.600 execuções foram rejeitadas, "over 88% of these were from the highly auto-correlated ARMA(5,5) data sets" ([AutoSimOA Parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc)). No tempo de espera de um M/M/1 com ρ = 0,9, partindo vazio e com uma corrida só, o MSER-5 (variante da primeira metade) falhou em 290, 222, 134 e 59 de 1.000 corridas, com N = 10⁴, 2×10⁴, 5×10⁴ e 2×10⁵ ([Mokashi et al. 2010](https://www.informs-sim.org/wsc10papers/088.pdf), Tabela 1).

**[Fato] Viés oscilatório.** "No heuristic was consistently good in detecting bias in the underdamped oscillation cases" ([Franklin & White 2008](https://www.informs-sim.org/wsc08papers/064.pdf)).

**[Fato] Série sem viés.** "For data with no initial bias, it was found that MSER-5 returned a correct zero truncation value approximately 71% of the time", e o resto veio principalmente do AR(1) e do ARMA(5,5) ([AutoSimOA Parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc)).

**[Fato] Dados cumulativos.** Só 7% de cortes válidos ([Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf)), já registrado nas notas anteriores.

**[Fato] Indicador que esconde o estado.** Wang e Glynn mostram dois exemplos "nonpathological" em que "at least one variant of MSER fails". No primeiro, todas as variantes falham, e "the efficacy of a deletion procedure is sensitive to the choice of performance measure" ([Wang & Glynn 2016](https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf)).

**Série determinística periódica.** Não achei fonte que trate o MSER numa saída determinística periódica, que é o caso da linha de tempos fixos do Takt. **[Estimativa, cálculo próprio]** Montei o MSER-5 do plano em Python (lotes de 5, Welford do fim para o começo, d até b − 6, empate no menor d, validade `2d < b − 5`, +⌈b₀/10⌉ lotes por tentativa, até 10). Apliquei-o à contagem de saídas por minuto de uma linha determinística com takt de 1,1 a 9,9 min (passo de 0,1), n₀ de 100, 120, 240 e 480 e duas fases, num total de 712 casos:
- 650 (91%) tiveram corte válido na primeira tentativa;
- 61 precisaram de 2 a 10 tentativas;
- 1 caso (takt 4,9 min, n₀ = 480) terminou sem corte válido.

A causa é o falso mínimo no fim. Quando o período da série não divide o lote de 5, os lotes oscilam, e uma cauda de 6 lotes pode ter variância menor que a série inteira. Exemplo: o padrão 1,0,1,1,0,1,0 (período 7) dá d = 0 com n = 100 e d = 90 = b − 6 com n = 480. O cálculo não usa o WIP nem a média de pilotos diferentes. Numa linha determinística, as 5 pilotos são iguais, e a média não suaviza nada.

---

## O que o plano deveria mudar

1. **Validade com ≤.** Trocar `isValidTruncation` para `2 × d <= b − 5`, que é a fórmula da fonte (Lsol ≤ ⌊m(b₀ − c)/2⌋). O teste "(7, 20) → true; (8, 20) → false" continua certo, mas não distingue as duas regras. Acrescentar "(8, 21) → true" e "(9, 21) → false". Ajustar o texto da Restrição global ("cai nos primeiros (b₀ − 5)/2 lotes") e o da RN-SIM-009, se este usar "<". O aviso do turno continua correto: um corte inválido tem d > (b − 5)/2, que passa de b/4 para b ≥ 10.
2. **Arredondamento dos +10%.** A fonte usa ⌊z·b₀⌋, o piso. Ou o plano troca ⌈b₀/10⌉ por ⌊b₀/10⌋ (com b₀ ≥ 20, nunca dá zero), ou registra o teto como desvio consciente. Nos dois casos, a parte "sobre b₀" deixa de ser palpite e vira estimativa com apoio (fórmula com b₀, "default value of ⌊z·b0⌋" e passos fixos de 100 pontos na Parte 2).
3. **Empate no menor d: de palpite para fato.** A fonte é White, Cobb & Spratt (2000), "any ties are resolved by selecting the earliest truncation point". Incluir a referência em `references.md` na Tarefa 2, ao lado de Welford.
4. **d até b − 6: de palpite para estimativa com fonte.** "the b0 - c test statistic values" e "c … batches at the end of the data for which a test statistic is not calculated" (AutoSimOA), mais o KSL e o kim-convergence.
5. **Divisor (b − d)², lotes de 5, resto descartado no fim, n ≥ 100, 5 pilotos, 10 tentativas e maior corte:** nada a mudar.
6. **Welford do fim para o começo:** nada a mudar. Opcionalmente, citar o JMT como precedente no plano (não no código).
7. **Testes a considerar (estimativa):**
   - uma série determinística periódica cujo período não divide 5, por exemplo o padrão 1,0,1,1,0,1,0, que dá corte válido com n = 100 e inválido com n = 480; o teste registra o comportamento, que é o do método;
   - uma cauda de exatamente 6 lotes iguais depois de ruído, que deve dar d = b − 6, inválido;
   - no item 16 do foco de revisão (planta de exemplo), conferir também se uma linha de tempos fixos chega a `warmupMin: null`. Pelo cálculo acima, isso é raro, mas possível.
8. **Correções na pesquisa da literatura do motor**, fora do plano:
   - "MSER-GM … nunca detecta o caso inválido" deve virar "detecta só quando o mínimo cai na fronteira ⌊n/2⌋";
   - a citação "will increasingly underestimate the truncate point…" não foi encontrada na Parte 2 e deve ser trocada pela frase verificada da seção 8.

---

## Fontes

**Lidas no texto completo:**
- AutoSimOA (Hoad, K.; Robinson, S.; Davies, R.). "Automating discrete event simulation output analysis: automatic estimation of number of replications, warm-up period and run length" (relatório do analisador final, .doc, sem data no arquivo). https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc. Fórmulas lidas por decodificação dos objetos Equation.3.
- AutoSimOA. "Automating warm-up length estimation. Part 2: MSER-5 – a full analysis" (.doc), 2008. https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc
- Franklin, W. W.; White, K. P., Jr. 2008. "Stationarity tests and MSER-5: Exploring the intuition behind mean-squared-error-reduction in detecting and correcting initialization bias". *Proceedings of the 2008 WSC*, 541–546. DOI 10.1109/WSC.2008.4736111. https://www.informs-sim.org/wsc08papers/064.pdf
- Hoad, K.; Robinson, S.; Davies, R. 2008. "Automating warm-up length estimation". *Proceedings of the 2008 WSC*, 532–540. DOI 10.1109/WSC.2008.4736110. https://www.informs-sim.org/wsc08papers/063.pdf
- Hoad, K.; Robinson, S. 2011. "Implementing MSER-5 in commercial simulation software and its wider implications". *Proceedings of the 2011 WSC*, 495–503. DOI 10.1109/WSC.2011.6147779. https://www.informs-sim.org/wsc11papers/044.pdf
- Mokashi, A. C.; Tejada, J. J.; Yousefi, S.; Tafazzoli, A.; Xu, T.; Wilson, J. R.; Steiger, N. M. 2010. "Performance comparison of MSER-5 and N-Skart on the simulation start-up problem". *Proceedings of the 2010 WSC*, 971–982. DOI 10.1109/WSC.2010.5679094. https://www.informs-sim.org/wsc10papers/088.pdf
- Pasupathy, R.; Schmeiser, B. 2010. "The initial transient in steady-state point estimation: Contexts, a bibliography, the MSE criterion, and the MSER statistic". *Proceedings of the 2010 WSC*, 184–197. DOI 10.1109/WSC.2010.5679163. https://www.informs-sim.org/wsc10papers/017.pdf
- Sánchez, P. J.; White, K. P., Jr. 2011. "Interval estimation using replication/deletion and MSER truncation". *Proceedings of the 2011 WSC*, 488–494. DOI 10.1109/WSC.2011.6147778. https://www.informs-sim.org/wsc11papers/043.pdf
- Wang, R. J.; Glynn, P. W. 2016. "On the marginal standard error rule and the testing of initial transient deletion methods". *ACM Transactions on Modeling and Computer Simulation* 27(1), artigo 1, 1–30. DOI 10.1145/2961052. https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf. As notas anteriores só tinham lido o resumo.
- White, K. P., Jr.; Cobb, M. J.; Spratt, S. C. 2000. "A comparison of five steady-state truncation heuristics for simulation". *Proceedings of the 2000 WSC*, vol. 1, 755–760. DOI 10.1109/WSC.2000.899843. https://www.informs-sim.org/wsc00papers/099.PDF. As notas anteriores tentaram `104.pdf` e receberam 404; o arquivo certo é o `099.PDF`.
- White, K. P., Jr.; Franklin, W. W. 2010. "Parametric expression for MSER with geometrically decaying bias". *Proceedings of the 2010 WSC*, 957–964. DOI 10.1109/WSC.2010.5679096. https://www.informs-sim.org/wsc10papers/086.pdf

**Código lido (commit):**
- IBM. pyMSER, `src/pymser/pymser.py`, commit 797a8ed (08/05/2025). https://github.com/IBM/pymser/blob/797a8ed33450ed9c97e4b981a0549743e3cf66f4/src/pymser/pymser.py. Artigo associado: pyMSER, *J. Chem. Theory Comput.* (2024), DOI 10.1021/acs.jctc.4c00417. Não li o artigo, só o código.
- Java Modelling Tools. `jmt-engine/src/main/java/dataAnalysis/NewDynamicDataAnalyzer.java`, commit f45246f (02/11/2026). https://github.com/Java-Modelling-Tools/jmt/blob/f45246fd8c84be3d85d85ce55c2cb55987a591be/jmt-engine/src/main/java/dataAnalysis/NewDynamicDataAnalyzer.java
- OpenKIM. kim-convergence, `kim_convergence/ucl/mser_m.py` e `kim_convergence/batch.py`, commit 7cc777a (19/06/2026). https://github.com/openkim/kim-convergence/blob/7cc777aef1fbc8fb8dc69bff8ba4112f25368a4f/kim_convergence/ucl/mser_m.py
- Rossetti, M. D. KSL, `WelchDataFileAnalyzer.kt` e `KSLArrays.kt`, commit 35779a0 (27/11/2026). https://github.com/rossetti/KSL/blob/35779a087d879828850a11d35a5e9931a5f0e351/KSLCore/src/main/kotlin/ksl/observers/welch/WelchDataFileAnalyzer.kt

**Documentação de bibliotecas:**
- NumPy, `numpy.argmin`. https://numpy.org/doc/stable/reference/generated/numpy.argmin.html
- PyTorch, `torch.argmin` (2.15). https://docs.pytorch.org/docs/2.15/generated/torch.argmin.html

**Só metadados (Crossref), sem o texto:**
- Welford, B. P. 1962. "Note on a method for calculating corrected sums of squares and products". *Technometrics* 4(3):419–420. DOI 10.1080/00401706.1962.10490022. https://doi.org/10.1080/00401706.1962.10490022
- Chan, T. F.; Golub, G. H.; LeVeque, R. J. 1983. "Algorithms for computing the sample variance: Analysis and recommendations". *The American Statistician* 37(3):242–247. DOI 10.1080/00031305.1983.10483115. https://doi.org/10.1080/00031305.1983.10483115
- White, K. P., Jr. 1997. "An effective truncation heuristic for bias reduction in simulation output". *Simulation* 69(6):323–334. DOI 10.1177/003754979706900601. **Não aberto** (acesso pago, não tentei baixar).

**Não abertos:**
- Hoad, K.; Robinson, S.; Davies, R. 2010. "Automating warm-up length estimation". *Journal of the Operational Research Society* 61(9):1389–1403. DOI 10.1057/jors.2009.87. As duas cópias abertas devolveram 403: https://dspace.lboro.ac.uk/dspace-jspui/bitstream/2134/14601/3/Warm-up%20methods%20paper%20JORS%20version.pdf e https://core.ac.uk/download/288379303.pdf
- Hoad, K.; Robinson, S.; Davies, R. 2011. "AutoSimOA: a framework for automated analysis of simulation output". *Journal of Simulation* 5(1):9–24. DOI 10.1057/jos.2010.22. Não tentei de novo; as notas anteriores registram que o WRAP não tem o arquivo.
- White, K. P., Jr.; Robinson, S. 2010. "The problem of the initial transient (again), or why MSER works". *Journal of Simulation* 4(4):268–272. DOI 10.1057/jos.2010.19. https://link.springer.com/content/pdf/10.1057/jos.2010.19.pdf devolveu uma página HTML, não o PDF.
- Spratt, S. C. 1998. "Heuristics for the startup problem". Dissertação de mestrado, University of Virginia. https://libraetd.lib.virginia.edu/public_view/2514nk53w devolveu 403. Também não confirmei se esse registro é a dissertação.
- Law, A. M. 2015. *Simulation Modeling and Analysis*, 5ª ed., pp. 520–522, citado por Wang e Glynn sobre o MSER-5 em amostras pequenas. É livro, e não o li.
