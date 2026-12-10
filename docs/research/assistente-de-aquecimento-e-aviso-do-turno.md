# O MSER-5 se sustenta no assistente de aquecimento, mas não no aviso do turno

> **Resumo.** Pesquisa de 10/12/2026. Pergunta: "As escolhas do sub-plano 7 (assistente de aquecimento `suggestWarmup`, MSER-5) e do PDR-0023 (aviso de transiente longo no turno) se sustentam na literatura e no motor?" Método: três frentes de pesquisa (mecânica do MSER-5; séries e pilotos; aviso do turno) e um debate de revisores em duas rodadas, com três revisores. Os revisores rodaram Python e o motor real (versão 0.3.0) a partir de um scratchpad temporário, fora do repositório; os scripts não foram guardados. Resultado:
>
> - **Assistente:** a mecânica do plano se sustenta. Dois detalhes divergem da fonte (validade com `<` em vez de `≤`, extensão com teto em vez de piso), e corrigi-los é cosmético. Faltam dois testes baratos (prefixo das pilotos estendidas e linha de tempos fixos com ciclo "quebrado") e a documentação de limites conhecidos.
> - **Aviso do turno:** o critério do PDR-0023 (corte do MSER-5 acima de T/4) **não se sustenta**. Ele não tem fonte, e no motor avisa de 12% a 82% das vezes num turno sem enchimento. A premissa do PDR sobre o 0,85 na planta de exemplo também não se sustenta: ali o 0,85 acertava.
> - **Os três revisores convergiram** numa regra substituta sem MSER-5: o déficit de WIP entre a segunda metade e o turno inteiro, por replicação, com trava pelo IC de 95%. Ela pede um PDR novo que substitua o PDR-0023. O limite de 10% não tem fonte publicada.

Data: 10/12/2026. Pedido: conferir na literatura e no motor as escolhas do [plano do sub-plano 7](../plans/2026-12-09-motor-assistente-de-aquecimento.md) e do [PDR-0023](../pdr/0023-aviso-de-transiente-longo-no-turno.md). Usada no plano do sub-plano 7 e no PDR a propor que substitui o PDR-0023. Notas por frente em [notes/assistente-de-aquecimento/](notes/assistente-de-aquecimento/):
- [mecânica do MSER-5](notes/assistente-de-aquecimento/mecanica-do-mser.md);
- [séries e pilotos](notes/assistente-de-aquecimento/series-e-pilotos.md);
- [aviso do turno](notes/assistente-de-aquecimento/aviso-do-turno.md).

O debate está em [notes/assistente-de-aquecimento/debate/](notes/assistente-de-aquecimento/debate/).

**Convenção de rótulos.**
- **[Fato]**: vem de fonte lida, com link, ou do repositório do Takt, com o caminho. "[Fato, só resumo]" e "[Fato, trecho de busca]" marcam o que não foi lido na íntegra.
- **[Estimativa]**: cálculo, simulação ou medição no motor, com o método nas notas ou no debate, ou dedução com a premissa declarada. As medições dos revisores ficam como estimativa, e não como fato, porque os scripts não foram guardados e não podem ser refeitos sem reescrevê-los.
- **[Palpite]**: opinião de produto ou inferência sem apoio direto.

Os rótulos vêm das notas e das revisões e não foram promovidos.

**Como as fontes foram lidas.** Os PDFs da WSC foram lidos por extratores de texto próprios, só com a biblioteca padrão do Python. Os dois relatórios .doc do AutoSimOA foram lidos pelo texto completo do Word. As fórmulas deles são objetos "Equation.3" embutidos, que a frente 1 decodificou com um leitor próprio do formato MTEF v3. **[Estimativa]** A associação de cada fórmula ao seu lugar no texto foi feita pelo conteúdo e pela contagem. É evidência boa, não certeza, como o revisor S lembrou.

## O debate de revisores

**[Estimativa, opinião de revisores]** Depois das três frentes, um debate com três revisores, cada um com crítica independente (rodada 1) e réplica às críticas dos outros (rodada 2):
- **M:** metodologia de análise de saída;
- **P:** engenharia de produção, ensino e produto;
- **S:** sênior cético.

Onde cada um mediu:
- **S, nas duas rodadas:** no motor real (`run` da versão 0.3.0, importado do código-fonte na árvore do commit `bdc3aaf`, que só tem mudanças em docs) e num MSER-5 próprio em Python, escrito como o plano o descreve.
- **M e P, na rodada 1:** só em Python. P modelou a planta de exemplo sem as falhas.
- **M e P, na rodada 2:** também no motor.

Nada foi gravado no repositório.

**Posições finais.** Os três convergiram na regra do aviso da seção "Aviso do turno", **com a trava pelo IC de 95%**:
- **M** propôs a trava na rodada 1 (o "critério D").
- **P** a recusou na rodada 1 e mudou de posição na rodada 2: "A trava entra. [...] fico com o D, na forma de S" ([2-replica-p](notes/assistente-de-aquecimento/debate/2-replica-p.md)).
- **S** a deixava como opção na rodada 1 e mudou de posição na rodada 2: "fico com a regra de M (IC de 95% da diferença por replicação acima de 0 **e** diferença acima de 10% da segunda metade)" ([2-replica-s](notes/assistente-de-aquecimento/debate/2-replica-s.md)).

A [réplica de M](notes/assistente-de-aquecimento/debate/2-replica-m.md) foi escrita em paralelo às outras. Ela diz que "P e S a deixam como opção" e lista a trava como disputa. Isso reflete a rodada 1 e não vale mais: nas réplicas, P e S apoiam a trava. Pela mesma razão, a disputa de P sobre a carga do aviso ("os dois WIPs contra `gapRatio` ou `deficitRatio`") também ficou para trás: na rodada 2, M e S já propõem os dois WIPs.

---

## 1. Mecânica do MSER-5

### Variante: buscar em tudo menos a cauda e rejeitar depois

**Veredito: sustentada.** A variante do plano é exatamente a do AutoSimOA, que o plano cita.
- **[Fato]** O analisador final calcula a estatística "until only c (default is c = 5) batches are remaining". Em seguida, "Lsol is considered valid when Lsol ≤ ⌊m(b₀ − c)/2⌋" ([AutoSimOA, analisador final](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc)). Hoad e Robinson resumem: um corte "within the second half of the data series" é "considered invalid, and more data are produced (default amount is 10% more batches)" ([Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf), §2, relido pelo revisor M).
- **[Fato]** A outra variante publicada busca só na primeira metade e declara amostra insuficiente quando d* = ⌊n/2⌋ ([White, Cobb & Spratt 2000](https://www.informs-sim.org/wsc00papers/099.PDF), §3.1; [Mokashi et al. 2010](https://www.informs-sim.org/wsc10papers/088.pdf), §2). Pasupathy e Schmeiser a chamam de "common suggestion" ([WSC 2010](https://www.informs-sim.org/wsc10papers/017.pdf)).
- **[Estimativa]** As duas variantes não são equivalentes. A da primeira metade aceita um mínimo local no começo mesmo que exista um mínimo global mais baixo depois da metade; o AutoSimOA, nesse caso, rejeita e estende.
- **Correções na [pesquisa da literatura do motor](literatura-do-motor.md):**
  - **[Fato]** A afirmação de que essa variante "nunca detecta o caso inválido" está errada: ela detecta, mas só quando o mínimo cai na fronteira ⌊n/2⌋.
  - **[Fato]** Wang e Glynn atribuem a variante da primeira metade também a Hoad et al. (2010). O relatório do AutoSimOA desmente isso, porque busca além da metade ([Wang & Glynn 2016](https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf), §3).

### Estatística e divisor (b − d)²

**Veredito: sustentada.**
- **[Fato]** A equação (7) do analisador final, decodificada, é d* = argmin [1/(n−d)²] Σ(Yᵢ − Ȳ)², aplicada a "a series of [b] batch averages". A mesma forma aparece em White, Cobb e Spratt (2000), eq. (2), em [White & Franklin 2010](https://www.informs-sim.org/wsc10papers/086.pdf) e em Hoad e Robinson (2011).
- **[Fato]** O código publicado também divide por (n − d)²:
  - o KSL ([Rossetti, `WelchDataFileAnalyzer.kt`](https://github.com/rossetti/KSL/blob/35779a087d879828850a11d35a5e9931a5f0e351/KSLCore/src/main/kotlin/ksl/observers/welch/WelchDataFileAnalyzer.kt));
  - o pyMSER ([IBM](https://github.com/IBM/pymser/blob/797a8ed33450ed9c97e4b981a0549743e3cf66f4/src/pymser/pymser.py)).

  O MSER-LLM divide por n − k − 1, e os autores admitem: "One could argue about whether to divide by n − k or n − k − 1" (Pasupathy & Schmeiser 2010).
- **[Estimativa]** A razão entre os dois divisores chega a 6/5 só na última cauda avaliada (6 lotes), que já é a região inválida. Nenhuma fonte compara os dois.

### Fim da busca: d até b − 6

**Veredito: sustentada; o "palpite" do plano passa a ter fonte.**
- **[Fato]** Duas de três frases do analisador final dão d ≤ b₀ − 6:
  - "Once the b0 - c test statistic values have been calculated";
  - "c [...] is the number of batches at the end of the data for which a test statistic is not calculated".
- **[Fato]** O KSL (`0..<m - 5`) e o [kim-convergence](https://github.com/openkim/kim-convergence/blob/7cc777aef1fbc8fb8dc69bff8ba4112f25368a4f/kim_convergence/ucl/mser_m.py) (`d[:-ignore_end]`) param no mesmo ponto.
- **[Estimativa]** O ±1 quase nunca importa. O ponto d = b − 5 é sempre inválido, mas, se fosse o mínimo global, tornaria inválida uma tentativa que sem ele teria argmin válido.

### Empate pelo menor d

**Veredito: sustentada, agora com fonte primária.**
- **[Fato]** "Otherwise, any ties are resolved by selecting the earliest truncation point" ([White, Cobb & Spratt 2000](https://www.informs-sim.org/wsc00papers/099.PDF), §3.1).
- **[Fato]** O código publicado segue a mesma regra, porque o `argmin` devolve a primeira ocorrência: KSL, kim-convergence, pela [documentação do NumPy](https://numpy.org/doc/stable/reference/generated/numpy.argmin.html), e pyMSER, pela [do PyTorch](https://docs.pytorch.org/docs/2.15/generated/torch.argmin.html).
- **[Fato]** Há duas exceções: Wang e Glynn usam o max argmin na análise assintótica, e o JMT fica com o maior d empatado.
- **[Estimativa]** O menor d é o que faz funcionar os testes determinísticos do plano: a série constante dá 0, e o degrau sem ruído corta no fim dele.

### Observações que não fecham um lote

**Veredito: sustentada.**
- **[Fato]** As fontes descartam a sobra no fim:
  - White, Cobb e Spratt (2000), eq. 3, com b = ⌊n/m⌋;
  - Mokashi et al. (2010);
  - o AutoSimOA ("n* = b0·m");
  - Pasupathy e Schmeiser ("orphaned observations at the end of the data series");
  - pyMSER e kim-convergence, no código.

### Validade: `2d < b − 5` no plano, `2d ≤ b − 5` na fonte

**Veredito: o plano diverge da fonte num detalhe cosmético.**
- **[Fato]** A fórmula decodificada é "Lsol is considered valid when Lsol ≤ ⌊m(b0 − c)/2⌋", e "Any Lsol value > ⌊m(b0 − c)/2⌋ is rejected" (analisador final). Com Lsol = 5d e m = 5, isso equivale a 2d ≤ b − 5.
- **[Estimativa]** As duas regras só diferem com b ímpar, no ponto d = (b − 5)/2. Com b = 21, d = 8 é válido na fonte e inválido no plano.
- **[Fato, repositório]** O b ímpar aparece no Takt:
  - com n₀ = 105 fatias (b₀ = 21);
  - com o teto do plano e n₀ = 120 (passo de 3 lotes);
  - com o piso da fonte e n₀ = 480 (passo de 9 lotes).
- **[Estimativa, medição de S]** Nas linhas de tempos fixos, trocar `<` por `≤` não mudou nenhuma sugestão. Em 1.120 séries de WIP com sorteio, mudou 19 (1,7%).
- **[Estimativa]** Os testes do plano com n₀ = 100 (b = 20, 22, ..., 38, sempre par) não mudam de esperado. O teste "(7, 20) → `true`; (8, 20) → `false`" continua certo, mas não distingue as duas regras.

Os três revisores recomendam adotar `≤`, com os testes (8, 21) → válido e (9, 21) → inválido, para alinhar à fonte. A regra do lead time do plano ("se `2 × j₀ ≥ b − 5`, inválido") muda junto, para `2 × j₀ > b − 5`.

### Extensão: ⌈b₀/10⌉ no plano, ⌊z·b₀⌋ na fonte

**Veredito: o plano diverge da fonte num detalhe cosmético.**
- **[Fato]** "Enough data to create a further ⌊z·b0⌋ [batches] are produced (where the default for z is set at 10%)" (analisador final). A fórmula entre colchetes, decodificada, é o **piso**. As notas anteriores tinham lido "[z·b]".
- **[Estimativa]** A extensão incide sobre b₀ e não cresce composta:
  - o relatório define b₀ como "the initial number of batches";
  - ele fala em "continues running using the default value of ⌊z·b0⌋";
  - na Parte 2, cada série rejeitada recebeu "successively 100 more data points", ou seja, 10% fixos de 1.000 ([AutoSimOA, Parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc)).

  Resta uma ambiguidade: o laço redefine b₀ a cada execução, e o texto não afirma que é o da primeira tentativa.
- **[Estimativa]** Com n₀ ≥ 100, b₀ ≥ 20, e o piso nunca dá zero. Piso e teto só diferem fora dos múltiplos de 10. No turno de 8 h, b₀ = 96: 9 lotes pelo piso e 10 pelo teto.
- **[Estimativa, medição de S]** Em 1.120 séries com sorteio, o piso mudou 93 sugestões (8,3%). Em 45, as duas variantes dão corte válido, com diferença mediana de 5 min. Nas outras 48, uma das duas fica sem sugestão. Nenhuma das duas é "mais certa": cada uma tenta outro comprimento de piloto e pega outro sorteio do mesmo ruído.

Os três revisores recomendam o piso, ou o teto como desvio declarado. S: "Não vale discussão".

### n ≥ 100, 5 pilotos, 10 tentativas, maior corte

**Veredito: sustentados.**
- **[Fato]** O analisador final diz:
  - "The initial length n should be greater or equal to 100, giving at least 20 batches";
  - "k replications (default, k = 5)";
  - "If 10 invalid estimates occur in a row the program pauses";
  - "using the largest warm-up period [...] estimated for all the output variables of interest".
- **[Fato]** Estender resolve: na Parte 2, "for all of the data sets a valid Lsol value [...] was returned by the time the data length was doubled".
- **[Estimativa]** Com 10 tentativas de +10% sobre b₀, a última piloto tem cerca de 1,9 × n₀.

### Numérica: Welford de trás para frente

**Veredito: sem orientação publicada para o MSER em si; a escolha tem precedente.**
- **[Fato]** O [JMT](https://github.com/Java-Modelling-Tools/jmt/blob/f45246fd8c84be3d85d85ce55c2cb55987a591be/jmt-engine/src/main/java/dataAnalysis/NewDynamicDataAnalyzer.java) usa uma recorrência de Welford ponderada, do fim para o começo. O kim-convergence usa somas ingênuas e trata a série constante à parte, por tolerância. A recorrência é de [Welford 1962](https://doi.org/10.1080/00401706.1962.10490022). A análise que desaconselha Σx² − (Σx)²/n é de [Chan, Golub & LeVeque 1983](https://doi.org/10.1080/00031305.1983.10483115) (só os metadados).
- **[Estimativa]** Uma cauda bit a bit constante dá MSER = 0 exato. Isso vale só para valores idênticos em ponto flutuante, e é a regra do `meanOf` (a média de valores iguais devolve o valor) que garante essa igualdade nos lotes e na série média.
- **[Estimativa, medição de P]** Sem essa regra, a média em ponto flutuante transformou as linhas de 75 s e 150 s em `warmupMin: null`. Com frações exatas, as duas dão 5 min. A regra não é exagero.

### Modos de falha conhecidos

- **[Fato]** O corte fica subestimado quando o viés é fraco ou cai depressa: "As the severity decreases, MSER-5 is more likely to underestimate the warm-up period"; "The more sharply the initial bias declines, the more likely MSER-5 is to underestimate" (Parte 2).
- **[Fato]** Há o falso mínimo no fim: "Sometimes the last few batch values, through chance can be relatively close in value [...] causing the algorithm to recommend a truncation point at the end of the data series" (Hoad & Robinson 2011). Usar a média das pilotos "increases the probability of getting an 'end point' Lsol value" (Parte 2).
- **[Fato]** Autocorrelação alta faz rejeitar: das rejeições, "over 88% of these were from the highly auto-correlated ARMA(5,5) data sets" (Parte 2).
- **[Fato]** Nenhuma heurística foi "consistently good" no viés oscilatório subamortecido ([Franklin & White 2008](https://www.informs-sim.org/wsc08papers/064.pdf)).
- **[Fato]** Divergência entre as notas: a [frente 3](notes/assistente-de-aquecimento/aviso-do-turno.md), §4, cita da Parte 2 a frase "MSER-5 will increasingly underestimate the truncate point for decreasing severity of bias" (seção 3.3.2). A [frente 1](notes/assistente-de-aquecimento/mecanica-do-mser.md), §8, não a achou no texto completo da Parte 2 nem no artigo da WSC 2008. **[Estimativa]** Até ser conferida, a frase não deve ser citada; a frase verificada é a da severidade, acima.

## 2. Linhas de tempos fixos: cortes espúrios

**Veredito: é um limite do método, que a literatura não cobre.** O dano é didático, não numérico. Os três revisores recomendam aceitar o comportamento, documentá-lo e fixá-lo num teste.

### O que acontece

- **[Estimativa]** Numa linha de tempos fixos cujo ciclo não divide 300 s (um lote de 5 fatias de 60 s), a contagem e o WIP por fatia são periódicos. Os lotes oscilam em regime, e o MSER-5 toma a oscilação por transiente.
- **[Estimativa, medição de S]** A oscilação é minúscula: os lotes de WIP vão de 0,640 a 0,667 com chegada a cada 77 s. Sem ruído, porém, qualquer padrão periódico pesa como se fosse transiente.
- **[Estimativa, medição de S]** As 5 pilotos não ajudam, porque sem sorteio dão a mesma série. Com o defeito de 2%, a média das 5 deu o mesmo WIP que a planta sem defeito.
- **[Estimativa, medição de S]** O modelo analítico da linha "fonte fixa de c s, estação fixa de 50 s" reproduz o motor exatamente: em c = 76, 77 e 151 s, as saídas são iguais e a diferença máxima do WIP é 0,0.
- **[Fato]** "Currently, cyclic data cannot be input directly into AutoSimOA" (analisador final). As fontes falam de ciclos do modelo (turnos, almoço), não deste efeito de amostragem. Nenhuma fonte trata o MSER numa saída determinística periódica.

### Os números

Linha de uma estação de 50 s, chegada fixa de 55 a 180 s (126 ciclos):

| Duração das pilotos | Sugestão de 20 min ou mais | Sem sugestão depois de 10 tentativas | Exemplos | Quem mediu |
| --- | --- | --- | --- | --- |
| n₀ = 100 | 19 de 126 | 0 | 76 s → 35 min na 1ª tentativa; 86 s → 50 min na 5ª; 148 s → 65 min na 7ª | frente 2, M e S |
| n₀ = 480 (regime de 8 h) | 19 de 126 | 3 (77, 151 e 154 s) pela regra do plano; 5 (73, 74, 146, 148 e 151 s) com `≤` e piso | 149 s → 130 min na 9ª | M, P e S |

Os números da tabela são **[Estimativa]**.

**[Estimativa, medição no motor de S]** O efeito não some com mais estações. Na planta de exemplo com a fonte fixa de 57 a 180 s (124 períodos):
- com n₀ = 100, 18 dão 20 min ou mais e 2 ficam sem sugestão (147 e 153 s);
- com n₀ = 480, são 12, com 1 sem sugestão.

**[Estimativa, medição de P]** Também numa linha de 5 estações de 40, 44, 56, 50 e 42 s, com n₀ = 480:
- 9% dos ciclos ficam entre 20 e 130 min;
- 1 fica sem sugestão.

**[Estimativa, medição de P]** Os valores "redondos" de sala de aula (60, 75, 80, 90, 100, 120, 150 e 180 s) dão todos de 0 a 10 min.

**[Estimativa, frente 1]** Numa varredura de takt de 1,1 a 9,9 min, com n₀ de 100 a 480 (712 casos):
- 650 deram corte válido na primeira tentativa;
- 61 precisaram de mais tentativas;
- 1 ficou sem sugestão.

S reproduziu a ordem de grandeza (62 ou 63 e 2, conforme a fase).

### Quanto pesa

- **[Estimativa]** Para o número do regime estável, o dano é quase nulo. Depois do enchimento real (1 a 4 min), a série é periódica, e cortar 35 ou 130 min só descarta dados sem viés. P estima o efeito de borda em menos de 1% numa janela de várias horas.
- **[Palpite]** Para o aluno, o dano é real: um corte de 35 a 130 min sobre um gráfico plano, ou "sem sugestão" numa linha trivial, ensina que o aquecimento é "um número mágico". É o contrário do que o PDR-0020 quer ensinar.
- **[Fato, repositório]** A decisão técnica "Série média" do plano diz que a regra do `meanOf` "faz a linha de tempos fixos dar uma série exatamente constante". Isso só vale quando o período divide 300 s. Os casos do plano (60/50 s e 30/50 s) escapam por acaso.

### Decisão recomendada

Os três revisores convergiram:
1. **Aceitar o comportamento**, sem guarda nem remendo no motor. **[Estimativa]** Os remédios não compensam no MVP:
   - médias por ciclo: o período chega a 149 fatias;
   - lote maior: deixa de ser o MSER-5 validado;
   - tolerância numérica: um limiar arbitrário;
   - detector de cauda periódica: exige igualdade exata em ponto flutuante, que se perde com ciclos fracionários.
2. **Fixar o comportamento num teste** (tarefa 3): fonte de 76 s, estação de 50 s, regime de 100 min. Pelo modelo, vazão e WIP dão `{ status: 'valid', cutMin: 35 }` na 1ª tentativa. Com n₀ = 100, b = 20 é par, então o teste não depende de `<` ou `≤`, nem de piso ou teto. Se o motor der outro número no vermelho, o caso vai ao usuário, pela regra do próprio plano.
3. **Corrigir a frase** "série exatamente constante" no plano.
4. **Documentar na RN-SIM-009 e no UC-SIM-003:** numa linha de tempos fixos cujo ciclo não divide 5 min, a sugestão pode passar do enchimento visível, ou faltar. O gráfico mostra a série, e o usuário edita.

## 3. Séries e lead time

### Vazão por fatia e WIP médio por fatia

**Veredito: sustentados.**
- **[Fato]** A Tabela 5 do analisador final lista, como dados para o aquecimento, "Number of completed jobs per time slice" e "Average number in queue per time slice".
- **[Fato]** Law usa a contagem por intervalo como série do aquecimento ([Law 2015](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf), Exemplo 9.25, com o método de Welch).
- **[Fato]** Hoad e Robinson pedem nunca usar dados cumulativos: "Prevent the determination of warm-up on cumulative data". As séries do plano são por fatia.
- **[Fato]** Os dados de teste do MSER-5 são contínuos ([Hoad, Robinson & Davies 2008](https://www.informs-sim.org/wsc08papers/063.pdf), §4.1). Nenhuma fonte lida testa o MSER-5 em contagens pequenas e discretas: a literatura é silenciosa.
- **[Fato]** Wang e Glynn mostram que saídas discretas têm empates em zero no fim da série: "consecutive observations near the end of the simulation output can be identically equal". **[Estimativa]** Com lotes de 5 e a média de 5 pilotos, a chance de 6 lotes finais idênticos cai muito, mas não some nas linhas quase determinísticas (seção 2).

### Lead time: lotes ponderados pelas saídas, indexados pela saída

**Veredito: a escolha do plano tem o melhor apoio entre as alternativas. A lacuna no meio da série é decisão própria, sem fonte.**
- **[Fato]** O AutoSimOA recomenda fatias de tempo, e não dados por entidade: "We therefore suggest that time slicing is used rather than entity data" (analisador final).
- **[Fato]** Hoad e Robinson desagregam a média cumulativa por fatia como Dᵢ = (Nᵢyᵢ − Nᵢ₋₁yᵢ₋₁)/(Nᵢ − Nᵢ₋₁), com Dᵢ = 0 na fatia vazia (2011, §3.3). O analisador final chama esse zero de "logically incorrect" e propõe incluir a idade das peças em andamento.
- **[Estimativa]** O lote do plano é exatamente a média desagregada de Hoad e Robinson numa fatia de 5 min, juntando as 5 pilotos. Indexar pela saída casa com o estimador que o corte vai truncar (RN-SIM-008: as peças que saem depois do corte). O remédio do AutoSimOA mede outra coisa, e o [ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md) já o recusou para a série do gráfico. O `noData` não inventa valor.
- **[Estimativa, M]** Contar os lotes vazios do começo no corte do lead time é coerente. As peças que saem logo depois do corte do WIP chegaram durante o enchimento e têm lead time curto. Por isso, o lead time precisa de cerca de "corte do WIP + um lead time". É uma dedução da definição do indicador, não um resultado publicado.
- **[Estimativa]** O outro lado: sem corte do lead time, a sugestão, feita só com vazão e WIP, pode ficar curta em cerca de um lead time. M e P recomendam escrever isso na RN-SIM-009, sem regra nova.

### Linhas lentas: lead time sem corte

**[Estimativa, frente 2]** Com saídas Poisson de taxa λ por minuto, a chance de um lote de 25 minutos-piloto vazio é e^(−25λ). Com b = 20, fica assim a chance de pelo menos um lote vazio depois do primeiro:

| Vazão | Lote vazio | Pelo menos um em 19 lotes |
| --- | --- | --- |
| 3 peças/h | 29% | ≈ 100% |
| 6 peças/h | 8,2% | 80% |
| 12 peças/h | 0,67% | 12% |
| 18 peças/h | 0,06% | 1% |

- Saídas reais são mais regulares que Poisson, então a tabela é pessimista. Mesmo assim, abaixo de cerca de 12 peças/h o lead time tende a ficar sem corte.
- **[Estimativa, P]** Numa linha de tempos fixos com chegada acima de 300 s, o lead time fica **sempre** `noData`.
- **Decisão recomendada pelos três:** documentar no UC-SIM-003 (garantia de sucesso) e na RN-SIM-009, com o motivo que a interface mostra. Os dois motivos, "nenhuma saída" e "janela vazia", saem da série que o resultado já traz. Sem regra nova: os remédios (lotes maiores só no lead time, ou a idade das peças em andamento) não têm evidência comparativa.

### Maior corte entre indicadores

**Veredito: sustentado, com a ressalva de que o máximo herda o corte espúrio do indicador mais ruidoso ou mais periódico.**
- **[Fato]** O AutoSimOA estima um aquecimento "for each output of interest" e manda usar "the largest warm-up period". Hoad e Robinson lembram que "we tell students [...] they should warm-up every output that they are interested in".
- **[Fato]** Nenhuma fonte define a validade conjunta. A regra do plano (vazão e WIP válidos; lead time válido ou `noData`) é decisão própria, compatível com rodar o processo por saída.
- **[Fato, M]** A RN-SIM-010 exige o mesmo aquecimento nos cenários comparados, mas nem a RN-SIM-009 nem o UC-SIM-003 dizem qual. O AutoSimOA, em "Multiple Scenarios", manda usar o maior. Os três revisores recomendam escrever isso.

### WIP, não vazão, para o aviso

**[Estimativa, medição no motor de M]** A vazão do turno quase não tem viés em 8 h (de −0,4% a −4,3%). A mesma regra aplicada às saídas nunca avisou em 8 h, nem na `m3_faster`, que tem 32% de viés no WIP. **[Estimativa, P]** Na M/M/1, o viés relativo da vazão fica limitado por L/(λT): 1,0%, 2,1% e 4,2% em ρ = 0,8, 0,9 e 0,95, contra 5%, 19% e 44% no WIP.

O texto do aviso, portanto, deve falar de WIP e lead time, não dos "números do turno".

## 4. Pilotos

### Média por índice das 5 pilotos

**Veredito: sustentada.**
- **[Fato]** O AutoSimOA: "tests showed MSER-5 to perform better on data averaged from replications". Na Parte 2, 76% das execuções válidas com dados médios removeram pelo menos 95% do viés, contra 52% e 67% com uma só corrida. Law repete a recomendação (2015, p. 521).
- **[Estimativa, M]** O corte vem de 5 pilotos, mas a execução final usa N = 30 por padrão (`createDefaultScenario`). O viés que sobra depois do corte não encolhe com N, e o IC encolhe com 1/√N. Um resíduo invisível com 5 pilotos pode ficar perto da meia-largura com 30. Os três revisores recomendam uma frase na RN-SIM-009, sem mudar o método.
- **[Estimativa, medição no motor de S]** Na planta de exemplo em regime de 8 h, com 20 sementes, a sugestão variou:
  - `base`: de 120 a 310 min, com 1 sem sugestão;
  - `with_failures`: de 115 a 310 min, com 1 sem sugestão;
  - `m3_faster`: 7 de 20 sem sugestão.

  É o método funcionando sobre um enchimento real de 150 a 400 min. Mas pede texto na extensão 4b do UC-SIM-003 **[Palpite]**.

### Subsequências separadas (replicações 100 a 104)

**Veredito: sustentada, com fonte direta.**
- **[Fato]** Law discute a questão: reusar as pilotos "is usually not a problem" quando m ≫ l, "Strictly speaking, however, it is more correct statistically to base the replication/deletion approach on two independent sets of replications" ([Law 2015](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf), §9.5.2, p. 523–524). O AutoSimOA, no exemplo do analisador final, reaproveita as pilotos.
- **[Fato]** Clark et al. dão o mecanismo do viés de reusar os mesmos dados: "by definition, MSER picks the truncation point which minimizes the estimated standard error" ([Clark, Cole & Michel 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11736681/), §4.6.2). O contexto deles é dinâmica molecular com uma só corrida.
- **[Fato]** Sánchez e White, que escolhem o corte e estimam com os mesmos dados, tiveram cobertura de 79% e 86,5% num IC de 90%. Eles atribuem a falha ao viés do estimador ([WSC 2011](https://www.informs-sim.org/wsc11papers/043.pdf)).
- **[Estimativa]** O custo da separação é pequeno, e os números aleatórios comuns (RN-SIM-010) valem entre as sugestões de cenários diferentes, porque todas usam as pilotos 100 a 104.
- O palpite da pesquisa da literatura do motor ("uma dependência [...] que nenhuma fonte discute") está superado: Law a discute.

### Simular de novo desde 0

**Veredito: a literatura é silenciosa; a escolha vale pelo determinismo do Takt, e falta um teste.**
- **[Fato]** O AutoSimOA continua de onde parou: "the end state of every replication needs to be stored so the model can be run on from this point" (Hoad & Robinson 2011, §3.1, relido por M).
- **[Estimativa]** Simular de novo com a mesma subsequência equivale a continuar **se** o prefixo sai idêntico. Isso falharia se algo na compilação ou na simulação dependesse do horizonte, como um calendário de falhas gerado até a duração.
- **[Fato, repositório; M]** Na compilação, `durationSec` só entra no teto e no `endSec` (`compile-plant.ts`).
- **[Estimativa, medição no motor de S]** Na planta de exemplo com falhas, 5 replicações de 8 h e de 10 h têm as 480 primeiras fatias idênticas. A equivalência vale hoje.
- **[Fato, repositório]** Nenhum teste a protege. A frase do plano "A parte já simulada sai igual (RN-SIM-001)" não tem teste próprio. O teste de propriedade do 6c confere outra coisa: o continuar contra o regime.
- **[Estimativa]** O custo de simular de novo chega a cerca de 14,5× a primeira tentativa no pior caso, contra ≈ 1,9× continuando. O plano já registra esse custo.
- **Decisão recomendada pelos três:** um teste na tarefa 3, com a `fullPlant`: as n₀ primeiras fatias da piloto estendida são iguais às da piloto de n₀.

### Comprimento das pilotos

**Veredito: sustentado, com a ressalva dos cenários curtos.**
- **[Fato]** Hoad e Robinson acham "advisable [...] not to use MSER-5 to analyze data of a run length much longer than the intended experimental run length". Estendendo de 100 a 1.100 pontos, porém, 75% das séries mantiveram o corte (2011, §3.4).
- **[Estimativa]** Num cenário de 30 min, as pilotos de 100 min ficam 3,3× mais longas. Pelos dados de Hoad e Robinson e de Law (Exemplo 9.28), o efeito deve ser pequeno.

## 5. Aviso do turno

### O critério T/4 do PDR-0023 não tem fonte

- **[Fato]** Nenhuma fonte lida usa o corte do MSER-5 como fração da corrida para medir o transiente ou para diagnosticar uma simulação terminante. O MSER foi feito para regime estável. Os limiares publicados mais próximos têm outros papéis:
  - **T/2:** é a validade do próprio MSER-5.
  - **T/4:** Robinson recomenda "the run length is at least four times longer than the estimated length of the initial transient", para que média e desvio sejam calculados em regime ([Robinson 2002](https://www.informs-sim.org/wsc02papers/055.pdf)). Ele dimensiona a corrida piloto de outro método de aquecimento, não diz quando um turno é dominado pelo enchimento.
  - **T/10:** Rossetti atribui a Banks et al. "the rule of thumb that the run length should be at least 10 times the amount of data deleted" ([Rossetti, cap. 5](https://rossetti.github.io/RossettiArenaBook/05-Chapter5.html)).
- **[Fato]** O corte depende da quantidade de dados: "the estimated truncation point is dependent in some part upon the amount of data provided" (Hoad & Robinson 2011). Logo, a razão corte/T não é uma grandeza fixa do sistema.
- **[Fato]** Nenhuma ferramenta encontrada avisa que um turno terminante é dominado pelo aquecimento:
  - o Simul8 deixa ao julgamento do usuário ([Simul8 Help, Warm Up Time](https://support.minitab.com/en-us/simul8/help-and-how-to/getting-started/warm-up-time/));
  - o FlexSim só tem um campo que zera estatísticas (trecho de busca do fórum);
  - as recomendações de Hoad e Robinson aos fornecedores não incluem avisos para corridas terminantes.

### O critério T/4 avisa sem viés, e muda com a semente

**[Estimativa, simulação em Python da frente 3, refeita por M e P]** Na M/M/1 com ciclo de 60 s e T = 480 min, o critério do PDR-0023 avisa quase na mesma taxa quando a fila começa vazia e quando começa na distribuição estacionária, sem viés nenhum:

| ρ | Viés real do turno | Turno vazio, N = 5 | Sem viés, N = 5 |
| --- | --- | --- | --- |
| 0,5 | 0% | 0,15 | 0,17 |
| 0,8 | 4–5% | 0,37 | 0,39 |
| 0,9 | 19–21% | 0,66 | 0,65 |
| 0,95 | 43% | 0,80 | 0,75 |

A maior parte dos avisos vem de **cortes inválidos**: em ρ = 0,9 com N = 5, 56% das execuções deram corte inválido, contra 66% de avisos.
- **[Fato]** Para o AutoSimOA, um corte inválido quer dizer "dados insuficientes", e não "transiente longo". Usar o inválido como prova de transiente contraria o significado que a fonte lhe dá.
- **[Fato]** É a falha (2) de Wang e Glynn: "the minimizer of the usual MSER statistic exceeds n/2".

**[Estimativa, medição no motor de S]** Com buffers finitos, na planta de exemplo e em variantes dela (40 sementes, turno de 480 min), o controle é o mesmo turno no modo continuar, depois de 24 h, ou seja, sem enchimento:

| Variante | Viés real do WIP | PDR-0023 no turno (N = 5 / 30) | PDR-0023 no **controle sem enchimento** (N = 5 / 30) |
| --- | --- | --- | --- |
| `base` | −14% | 97% / 100% | 30% / 20% |
| `m3_faster` | −32% | 100% / 100% | 55% / 53% |
| `with_failures` | −13% | 95% / 100% | 25% / 12% |
| fonte de 60 s, estações fixas | −13% | 68% / 75% | 80% / 82% |
| fonte de 60 s, estações exponenciais | −17% | 80% / 97% | 75% / 68% |
| fonte de 75 s, estações exponenciais | −3,6% | 42% / 35% | 45% / 30% |

Outras medições:
- **[Estimativa, medição no motor de S]** Nas linhas de tempos fixos, o critério avisa **sempre**, em qualquer semente, em cerca de 10% dos ciclos: 13 de 126 numa estação, e 12 de 124 na planta de exemplo com fonte fixa. Os cortes vão de 370 a 450 min, todos inválidos, numa linha que se acomoda em cerca de 4 min. P mediu o mesmo em Python.
- **[Estimativa, M, P e S]** Avisar só nos cortes válidos não conserta o critério:
  - o corte válido acima de T/4 aparece em cerca de 10% dos casos em qualquer carga, com ou sem viés;
  - essa regra erraria o pior caso, a `m3_faster` (32% de viés, 0% de aviso com N = 30), em que o corte é **legitimamente** inválido, porque o transiente dura o turno inteiro.

  O MSER-5 não separa "o transiente toma o turno todo" de "ruído ou periodicidade".
- **[Palpite]** Para o aluno, um aviso que aparece numa série sem viés, ou que some ao trocar a semente, ensina a desconfiar da ferramenta. Um `cutMin` perto de 450 min não marca nada visível no gráfico.

### A premissa do PDR-0023 sobre o 0,85

**Veredito: o fato citado está certo, mas a leitura dele não.** O PDR-0023 cita, como defeito do 0,85, que "com o 0,85, a planta de exemplo avisa nos três cenários".
- **[Estimativa, medição no motor de S, reproduzida por M]** Os três turnos têm viés real de −13% a −32% no WIP médio. Avisar estava **certo**.
- **[Fato, repositório]** A planta é "sobrecarregada de propósito (PDR-0022)" ([roteiro](../plans/2026-11-04-roteiro-motor.md), pendência do 6a).

O defeito real do 0,85 é outro, e o PDR-0023 não o cita:
- **[Estimativa, medição no motor de S e M]** Com buffers e fila da fonte de 2, o 0,85 avisa em 99% a 100% das sementes turnos com viés de 1% a 2%.
- **[Estimativa, P]** Ele avisa linhas balanceadas de tempos fixos sem fila (4 de 126 e 10 de 125 ciclos).
- **[Estimativa, medição no motor de S]** Ele se cala num turno de 2 h com 13% de viés (fonte de 75 s, estações exponenciais).
- **[Estimativa, P e M]** A causa comum: a utilização sozinha não diz o tamanho da fila. A fila depende da variabilidade (Kingman, ou VUT, [Wikipedia](https://en.wikipedia.org/wiki/Kingman%27s_formula)) e do teto que os buffers põem no WIP.
- **[Estimativa]** A seção "Ganhamos" do PDR-0023 ("o aviso mede o transiente da planta que o aluno montou") é contrariada pelas medições: o critério mede sobretudo ruído e periodicidade.

### Alternativas descartadas pelos revisores

- **Critério pelo modelo (Whitt, Kingman):**
  - **[Estimativa, frente 3]** Na M/M/1, a fórmula 1/((1 − ρ)²T) acerta o viés do turno de ρ = 0,8 a 0,9 (simulado 4–5%, 9% e 19–21%, contra 5,2%, 9,3% e 20,8%). Numa linha de 3 estações com CV 0,25, porém, exagera de 2 a 5 vezes.
  - **[Fato]** As fórmulas valem para processos aproximáveis por movimento browniano refletido, como a GI/G/1 ([Whitt 1989](https://ideas.repec.org/a/inm/ormnsc/v35y1989i11p1341-1366.html), só resumo), e para a rede de Jackson em série ([Dieker & Warren 2010](https://arxiv.org/abs/0808.0513)). Não cobrem falhas, bloqueio nem retrabalho.
  - **[Estimativa, S]** Com buffers de 2, o viés real cai para 1%, e nenhuma fórmula de fila infinita vê isso.
- **Testes de viés de inicialização** (Schruben 1982; Goldsman, Schruben & Swain 1994; só resumos):
  - **[Fato]** O AutoSimOA rejeitou o "max test" de Schruben "for robustness reasons" e suspendeu os outros ([AutoSimOA, Parte 1](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part1_review_of_methods_and_shortlisting.doc)).
  - **[Estimativa]** Eles respondem "há viés?", e não "o viés domina?". Num turno que começa vazio, sempre há viés. Para responder à pergunta do aviso, falta um tamanho de efeito.

### A regra convergida

**[Estimativa, convergência dos três revisores]** No modo turno, e só nele:
- **Série:** o WIP médio de cada replicação completa, só nas fatias inteiras de 1 min. Sendo n o número delas, a segunda metade são as últimas ⌊n/2⌋ fatias. Com n < 2, não avisa.
- **Por replicação i:** aᵢ é o WIP médio do turno inteiro, hᵢ o da segunda metade, e **gᵢ = hᵢ − aᵢ**.
- **Regra:** `estimateMean(g)` dá ḡ e a meia-largura de 95% (t de Student bilateral, N − 1 graus, a tabela `tQuantile975` que o motor já tem). Avisa quando as duas condições valem:
  1. **trava de ruído:** ḡ − meia-largura > 0;
  2. **déficit:** ḡ > 10% de h̄, a média de hᵢ. Em código, sem divisão: `10 × ḡ > h̄`. Exatamente 10% não avisa, e h̄ = 0 não avisa.
- **Sai do `run`:** o MSER-5, o mínimo de 100 min, a constante `SHIFT_TRANSIENT_WARNING_FRACTION` e o `cutMin` no aviso.
- **N mínimo:** nenhum novo; o esquema já exige N ≥ 5, e a trava se ajusta a N sozinha.
- **O resultado carrega** `{ code: 'LONG_TRANSIENT', shiftWipAverage, secondHalfWipAverage }`, ou seja, ā e h̄: os dois números que o aluno confere no gráfico. Os nomes ficam com o usuário.
- **Texto:** mostra os dois WIPs e o déficit. Sugere o modo continuar, para um turno típico que já começa com peças, e o regime estável, para a capacidade de longo prazo. Fala de WIP e lead time, não da vazão.
- **Linha determinística:** a meia-largura é 0, e a regra se reduz ao déficit exato.

**Por que funciona [Estimativa]:**
- Como as fatias têm o mesmo tamanho, a média da série média sobre a segunda metade é exatamente h̄, e ḡ = h̄ − ā. A "metade" de P, o "déficit" de S e o "critério D" de M olham o mesmo número.
- Se o enchimento acaba na primeira metade, ḡ/h̄ é o viés relativo do WIP médio do turno contra o de uma linha cheia. Quando o enchimento passa da metade, ḡ subestima o viés: o erro é para o lado calado.
- As replicações são independentes e identicamente distribuídas, então o IC t sobre uma diferença por replicação é o de Law ([WSC 2023](https://www.informs-sim.org/wsc23papers/124.pdf)), sem estimar a variância de uma série autocorrelacionada.
- **[Fato, repositório]** O produto já usa o IC da diferença pareada para dizer se o gargalo se distingue da segunda estação (RN-SIM-020, [simulation.md](../product/simulation.md), "Gargalo").

**A base da razão.** As formas de P (h̄ > 1,1 · ā) e de S (h̄ > 1,111 · ā) discordaram em 95 de 5.600 casos (1,7%), sempre na fronteira **[Estimativa, S]**. A base escolhida é a segunda metade, porque é a do viés relativo ao regime que calibrou os 10%. Nisso, os três concordam.

**Os números do debate** (taxa de aviso no turno / no controle sem enchimento; 100 sementes no motor, réplica de S) **[Estimativa, medição no motor]**:

| Planta | Viés real | Regra convergida, N = 5 | Regra convergida, N = 30 | Sem a trava (forma de S), N = 5 | Sem a trava, N = 30 |
| --- | --- | --- | --- | --- | --- |
| `base` | −14% | 0,97 / 0,00 | 1,00 / 0,00 | 0,97 / 0,00 | 1,00 / 0,00 |
| `m3_faster` | −32% | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| `with_failures` | −13% | 0,92 / 0,00 | 1,00 / 0,00 | 0,92 / 0,00 | 1,00 / 0,00 |
| `base`, turno de 2 h | −51% | 0,97 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| fonte de 60 s, estações fixas | −12% | 0,05 / 0,04 | 0,26 / 0,00 | 0,47 / **0,24** | 0,28 / 0,02 |
| fonte de 60 s, estações exponenciais | −17% | 0,20 / 0,02 | 0,83 / 0,01 | 0,63 / 0,14 | 0,83 / 0,01 |
| fonte de 75 s, exponenciais, 2 h | −13% | 0,11 / 0,02 | 0,63 / 0,03 | 0,59 / 0,10 | 0,63 / 0,03 |
| fonte de 75 s, exponenciais | −3% | 0,05 / 0,01 | 0,01 / 0,00 | 0,17 / 0,03 | 0,01 / 0,00 |
| buffers de 2 (duas variantes) | −1% a −2% | 0,00 / ≤ 0,01 | 0,00 / ≤ 0,01 | ≤ 0,01 / ≤ 0,01 | ≤ 0,01 / ≤ 0,01 |
| M/M/1, ρ = 0,8 | −4,7% | 0,02 / 0,03 | 0,09 / 0,02 | 0,39 / **0,25** | 0,18 / 0,10 |
| M/M/1, ρ = 0,9 | −18% | 0,01 / 0,00 | 0,41 / 0,04 | 0,59 / **0,29** | 0,65 / 0,09 |
| M/M/1, ρ = 0,95 | −39% | 0,04 / 0,01 | 0,85 / 0,01 | 0,74 / **0,29** | 0,92 / 0,04 |

O que os números dizem **[Estimativa]**:
- **Alarme falso:** com a trava, no máximo 4% em todas as plantas, com N = 5 e com N = 30. Sem a trava, chega a 29% (forma de S) e 31% (forma de P) com N = 5, e a 10% e 14% com N = 30.
- **Poder nos transientes fortes** (os três cenários da planta de exemplo e o turno de 2 h): de 92% a 100%, mesmo com N = 5. A trava não cala o aviso onde ele importa.
- **Com N = 5, a trava cala os casos moderados.** Ali, sem a trava, o aviso discriminava pouco: 0,59 com viés contra 0,29 sem viés na M/M/1 com ρ = 0,9. A frase da rodada 1 de M, "com N = 5, o aviso quase nunca aparece", vem só da M/M/1. O certo, como S corrigiu: com N = 5, o aviso aparece nos transientes fortes, e só neles.
- **Custo da trava com N = 30:**
  - na família da planta de exemplo, quase nenhum (0,83 e 0,83; 0,63 e 0,63);
  - na M/M/1 pura, o poder cai de 0,65 para 0,41 em ρ = 0,9.
- **Fronteira:** na fonte de 60 s com estações fixas (12% a 13% de viés), a regra avisa só de 26% a 30% das vezes com N = 30. O erro é para o lado calado.
- **Linhas de tempos fixos:** 0 avisos em 126 + 124 linhas, em turnos de 480 e de 120 min. A maior razão h̄/ā foi de 1,006 a 1,032. A planta de exemplo com fonte fixa sobrecarregada (45, 50 e 55 s) avisa; com fonte de 57 a 90 s, não.
- **Planta de exemplo, semente 42, N = 30 [Estimativa, S]:**
  - `base`: 36,4 → 42,5 (déficit de 14,2%), ḡ = 6,0 ± 0,8;
  - `m3_faster`: 34,8 → 45,0 (22,6%), ḡ = 10,2 ± 1,1;
  - `with_failures`: 37,2 → 42,5 (12,4%), ḡ = 5,3 ± 0,9.
- **Uma divergência explicada:** o poder do critério D em ρ = 0,9 com N = 30 saiu 0,40 (P), 0,57 (M, unilateral) e 0,50 (M, as duas sobre as mesmas replicações). **[Estimativa, M]** Com 200 a 500 macrorreplicações, o erro padrão de cada número fica entre 0,02 e 0,035. A diferença vem das sementes e da forma do teste, não do método.

**O t unilateral foi descartado.** **[Estimativa, S]** Ele ganha poder (0,53 contra 0,41 em ρ = 0,9, N = 30), mas quase dobra o alarme falso (0,06 contra 0,04) e exige uma tabela t₀,₉₅ nova no motor.

**Limites da medição [Estimativa]:**
- A família de plantas é a da planta de exemplo, mais a M/M/1. Ninguém testou roteamento, retrabalho, esteira nem turnos de 1 h.
- O controle depois de 24 h pode ainda subir um pouco na M/M/1 com ρ = 0,95 e na fonte de 60 s com estações fixas, onde o controle ainda tem déficit médio de 2,1%. Isso infla o alarme falso **contra** as regras.
- Com 100 sementes, o erro padrão de uma taxa perto de 0,15 é de cerca de 3,5 pontos.

**O limite de 10% não tem fonte publicada.**
- **[Fato]** A origem dele é a mesma do 0,85: o viés relativo de 10% da [pesquisa da saída das replicações](saida-das-replicacoes.md), seção 5, que já era estimativa.
- **[Fato, só resumo]** A regra exata também não tem fonte. Ela é da família dos testes que comparam partes da corrida: [Schruben 1982](https://pubsonline.informs.org/doi/fpi/10.1287/opre.30.3.569) e [Goldsman, Schruben & Swain 1994](https://ideas.repec.org/a/wly/navres/v41y1994i2p171-187.html).
- **[Fato]** A ajuda do Simul8 dá a mesma intuição: "separate off the results you get during the early part of the day from the results under peak conditions".
- **[Estimativa, S]** A medição só mostra que o limite separa bem os casos desta família de plantas. Não mostra que ele é o limite certo.

**Sugerir o modo continuar no texto.** **[Fato]** Law: "the initial conditions for a terminating simulation [...] should be representative of those for the actual system" ([WSC 2023](https://www.informs-sim.org/wsc23papers/124.pdf)). Standridge: no terminante, "the initial conditions should be the same as conditions that occur in the actual system" ([*Beyond Lean*, 4.05](https://eng.libretexts.org/Bookshelves/Industrial_and_Systems_Engineering/Beyond_Lean_-_Simulation_in_Practice_(Standridge)/04%3A_Conducting_Simulation_Experiments/4.05%3A_Design_Elements_Specific_to_Terminating_Simulation_Experiments)). **[Palpite]** No Takt, essa resposta é o modo continuar. O texto do PDR-0023 sugere só o regime estável.

**Didática.**
- **[Fato]** Não há estudo publicado que compare tipos de aviso. [Court, Pittman & Pham 2005](https://www.informs-sim.org/wsc05papers/287.pdf) registram que a análise de sistemas não terminantes é "one of the most difficult topics" para alunos de graduação.
- **[Fato]** Mullen relata alunos que "simply deny evidence that contradicts their preconceptions" ([ASEE 2013](https://peer.asee.org/22640.pdf)).
- **[Palpite]** Um aviso que mostra dois números de WIP visíveis no gráfico não contradiz o gráfico. O silêncio com N = 5 nos casos moderados também não. A RN-SIM-012 já faz todo resultado do turno dizer que ele começa vazio.

---

## Mudanças recomendadas

Recomendações, não decisões. O plano está "Aprovado", então qualquer mudança nele passa pelo usuário. O PDR-0023 está "Aceito", então não se edita.

### (a) No plano

| # | Mudança | Classificação | Quem apoia |
| --- | --- | --- | --- |
| 1 | Pausar a tarefa 4, os passos 2 e 3 da tarefa 1, a parte "Aviso" do passo 4 e a pendência do aviso no passo 7 até o PDR novo | **Defeito real:** o plano implementaria um critério que as medições contrariam | M, P, S |
| 2 | Depois do PDR, reescrever a tarefa 4 com a regra convergida:<br>• `transientWarningsOf` recebe as séries por replicação, não a série média;<br>• saem do `run` o `toBatchMeans`, o `mserTruncation`, o mínimo de 100 fatias e `SHIFT_TRANSIENT_WARNING_FRACTION`;<br>• entra uma constante de 0,1, com o nome a escolher;<br>• `RunWarning` com os dois WIPs.<br>Testes: degrau que avisa; série constante que não avisa; ruído com ḡ > 10% e IC cruzando 0, que não avisa; déficit de exatamente 10%, que não avisa; h̄ = 0; n < 2 fatias inteiras; linha determinística com déficit exato acima de 10%; continuar e regime estável sem aviso. O teste do continuar com a linha sobrecarregada continua valendo. O passo 4 mede a planta de exemplo, com várias sementes, N = 5 e 30 e o controle no modo continuar, e mostra o resultado ao usuário antes de fixar o esperado | **Defeito real** | M, P, S |
| 3 | Teste do prefixo na tarefa 3: as n₀ primeiras fatias da piloto estendida iguais às da piloto de n₀ (`fullPlant`) | **Defeito real:** premissa sem teste. Barato | M, P, S |
| 4 | Teste da linha de tempos fixos na tarefa 3: fonte de 76 s, estação de 50 s, regime de 100 min → vazão e WIP `{ status: 'valid', cutMin: 35 }` na 1ª tentativa; o valor do motor vai ao usuário no vermelho | **Defeito real:** comportamento não fixado. Barato | M, P, S |
| 5 | A ordem das tarefas e o lugar da subida para 0.4.0 e do golden com `suggestWarmup`, se a tarefa 4 esperar (ver "Ordem das tarefas") | **Defeito real** de interface entre tarefas, pequeno | S |
| 6 | Corrigir "a linha de tempos fixos dá uma série exatamente constante" (decisão técnica "Série média"): só vale quando o período divide 300 s | Cosmético | M, P, S |
| 7 | `isValidTruncation` = `2d ≤ b − 5`, com os testes (8, 21) → válido e (9, 21) → inválido; o lead time inválido quando `2 × j₀ > b − 5`; o texto da restrição global e o foco de revisão 7 | Cosmético (alinha à fonte) | M, P, S |
| 8 | Extensão de ⌊b₀/10⌋ lotes, com a fonte, ou manter o teto como desvio declarado. **[Estimativa]** Os testes do plano usam n₀ = 100, em que piso e teto dão 2, e não mudam de esperado | Cosmético | M, P, S |
| 9 | Empate no menor d (White, Cobb & Spratt 2000) e d até b − 6 (AutoSimOA; KSL; kim-convergence) deixam de ser palpite, na tabela "Decisões tomadas com o usuário" | Cosmético (documentação) | M, P, S |
| 10 | `IndicatorCut` inválido sem `cutMin` (`{ status: 'invalid' }`), também no lead time. Mudariam os testes da linha sobrecarregada e do degrau de 40 fatias | Disputado (ver "Divergências"). S: "cosmético, mas de contrato: fazer agora" | M, S; P contra na rodada 2 |
| 11 | No foco de revisão 16, conferir também uma linha de tempos fixos de aula com ciclo "quebrado" | Cosmético | P (palpite) |

### (b) Um PDR novo que substitui o PDR-0023

O PDR-0023 está aceito, então não se edita. Um registro novo, escrito com a skill `writing-decision-records`, começa como "Proposto", e só o usuário o aceita. Quando aceito, o PDR-0023 recebe só a nota "Substituído por PDR-NNNN" no status. O que os revisores recomendam que ele contenha:
- **Substitui:** o PDR-0023 inteiro.
- **Decisão:** a regra convergida da seção 5. O limite de 10% fica rotulado como estimativa, com a mesma origem do 0,85.
- **Contexto corrigido:**
  - **[Estimativa]** O MSER T/4 avisa quase igual com e sem viés, avisa sempre ~10% das linhas de tempos fixos, e muda com a semente e com N.
  - **[Estimativa]** Avisar nos três cenários da planta de exemplo estava certo (viés de −13% a −32%).
  - **[Estimativa]** O defeito real do 0,85 é que a utilização não vê a variabilidade nem o teto dos buffers: ele avisa com buffers pequenos e em linhas balanceadas de tempos fixos.
- **Alternativas consideradas:**
  - manter o PDR-0023;
  - só o corte válido;
  - voltar ao 0,85;
  - critério pelo modelo (Whitt);
  - a regra sem trava;
  - t unilateral;
  - nenhum aviso.
- **Consequências:**
  - com N = 5, só os transientes fortes avisam;
  - na fronteira, o aviso pode mudar com a semente;
  - quando o enchimento passa da metade, a regra subestima o viés, mas ainda avisa (`m3_faster`, turno de 2 h);
  - o turno curto passa a avisar;
  - o `run` deixa de depender do MSER-5;
  - a versão do motor sobe.
- **Em aberto:** a tarefa 4 confere a planta de exemplo nos três cenários, um turno curto (100 a 120 min) e uma planta com retrabalho ou esteira, contra o controle no modo continuar. O resultado vai ao usuário antes de virar teste.
- **Regras derivadas:** a RN-SIM-011 com o enunciado novo; em `rules/README.md`, os detalhes do `LONG_TRANSIENT`.

### (c) Documentação

- **RN-SIM-009** (na tarefa 1, passo 1):
  - os valores do AutoSimOA com `≤` e o piso, se adotados;
  - o empate e o fim da busca com fonte;
  - Law 2015, §9.5.2, nas pilotos separadas;
  - os limites conhecidos, uma linha cada:
    - linhas de tempos fixos com ciclo que não divide 5 min: corte espúrio de 20 a 130 min, ou sem sugestão;
    - o lead time `noData` em linhas lentas, com a sugestão que pode não cobrir o lead time das primeiras peças;
    - a sugestão que varia com a semente quando o enchimento é longo;
    - o resíduo de viés com N = 30 contra 5 pilotos;
    - ao comparar cenários, usar o maior aquecimento sugerido (RN-SIM-010).
- **UC-SIM-003** (na tarefa 1, passo 5), o que o aluno lê:
  - o que significa "sem sugestão" na extensão 4b, incluindo a `m3_faster` e a linha sobrecarregada;
  - o corte inválido não é desenhado como corte;
  - "Lead time: sem corte", com o motivo;
  - a sugestão maior que a duração troca "Aceitar" por "aumente a duração";
  - o corte 0 vem explicado;
  - na planta sem variabilidade, o gráfico manda.

  O nível de detalhe é disputado: frases prontas agora (P) ou uma linha por caso (S).
- **RN-SIM-011, `rules/README.md` e o parágrafo "Aviso" de [simulation.md](../product/simulation.md):** pelo PDR novo, não antes.
- **[Pesquisa da literatura do motor](literatura-do-motor.md)**, três correções:
  - "MSER-GM [...] nunca detecta o caso inválido" vira "detecta só quando o mínimo cai na fronteira ⌊n/2⌋";
  - a citação "will increasingly underestimate the truncate point..." fica marcada como não encontrada e é trocada pela frase verificada da Parte 2;
  - o palpite de que a dependência entre pilotos e execução "nenhuma fonte discute" fica superado por Law 2015, §9.5.2.
- **[`references.md`](../product/references.md):** as fontes novas desta pesquisa, na seção "Assistente de aquecimento e aviso do turno (sub-plano 7)". Welford (1962) entra ali, com o DOI conferido pelo Crossref na frente 1. O passo da tarefa 2 que o inclui pode passar a só conferir a entrada.

### (d) Descartado

- **Manter o critério do PDR-0023** (MSER-5, T/4): contrariado pelas medições.
- **Avisar só com corte válido:** erra a `m3_faster`, o pior caso.
- **Critério pelo modelo** (Whitt, Kingman): exige c_a² e c_s², e não cobre falhas, bloqueio nem buffers finitos.
- **A regra da "metade" ou do "déficit" sem trava:** P e S a abandonaram na rodada 2, pelo alarme falso de até 31% com N = 5.
- **O t unilateral:** quase dobra o alarme falso e exige uma tabela nova.
- **No MSER-5 do assistente:**
  - o detector de cauda periódica e qualquer tratamento especial das séries que se repetem;
  - o lote maior;
  - a tolerância numérica.
- **O teste da cauda de exatamente 6 lotes iguais:** testa o óbvio do argmin, e os testes de degrau já cobrem.
- **Para o lead time:** os lotes maiores só no lead time e o remédio do AutoSimOA (idade das peças em andamento), sem evidência comparativa.
- **Fora do marco 1:**
  - um detector de "planta sem variabilidade" na interface (S: exagero; P o queria);
  - a dica de duração de 4× a 10× o aquecimento.

### Ordem das tarefas proposta

**[Estimativa, a partir da réplica de S]**
1. **Seguem agora**, depois de o usuário aprovar as mudanças do item (a) que lhe couberem:
   - da tarefa 1:
     - os passos 1 (RN-SIM-009), 5 (UC-SIM-003), 6 (glossário), 8 (índice) e 9;
     - a linha "MSER-5 no M/M/1" do passo 4;
     - as pendências do passo 7 que não são do aviso;
   - a tarefa 2;
   - a tarefa 3.
2. **Esperam o PDR novo:**
   - os passos 2 (RN-SIM-011) e 3 (códigos) da tarefa 1;
   - o parágrafo "Aviso" do passo 4;
   - a pendência do aviso no passo 7;
   - a tarefa 4 inteira, reescrita.
3. **A versão 0.4.0 e o golden** estão hoje na tarefa 4. Se ela esperar, há duas saídas:
   - **Manter a subida e o golden na tarefa 4.** Uma só subida de versão para a sugestão e o aviso novo. O sub-plano só fecha depois do PDR. **[Palpite]** Faz sentido se o usuário decidir o PDR logo, com as medições do debate, como P propõe.
   - **Levar a subida para 0.4.0 e o golden com `suggestWarmup` para o fim da tarefa 3.** O aviso novo, depois, sobe para 0.5.0. Custa duas subidas, mas a sugestão não fica publicada sem impressão no golden. **[Estimativa]** Sem o golden, uma mudança na sugestão não exigiria versão nova, contra a RN-SIM-001. **[Palpite]** Faz sentido se o PDR demorar.
4. **Até o PDR,** o motor continua no 0,85 da versão 0.3.0 (posição de S, sem trabalho). Retirar o aviso também exigiria um PDR (ver "Divergências").
5. **A tarefa 5** (documentação viva, mutação completa, fechamento) fica depois da tarefa 4, como no plano.

## Divergências que ficaram

1. **`IndicatorCut` inválido sem `cutMin`.**
   - **P** o propôs na rodada 1 e recuou na rodada 2: o campo fica no motor, útil para testes e tentativas, e o UC-SIM-003 proíbe desenhá-lo.
   - **M** passou a apoiar a retirada: pelo AutoSimOA, o inválido pede mais dados e não é um resultado.
   - **S** também: **[Estimativa]** tirar um campo de um contrato publicado é quebra, e acrescentar depois não é, então é mais barato tirar agora.
2. **O que fazer até o PDR novo, ou se ele não vier.**
   - **M:** retirar o aviso, como reserva.
   - **S:** deixar o 0,85 da versão 0.3.0, que não exige trabalho, e não trocar duas vezes.
   - **P:** se o usuário não quiser decidir agora, um PDR que retira o aviso. Ordem de preferência: regra convergida > nenhum aviso > 0,85 > MSER T/4.

   **[Fato, repositório]** O PDR-0023 já substitui o item 4 do PDR-0020. Voltar ao 0,85 ou retirar o aviso, de forma definitiva, também exige registro.
3. **Aceitar o PDR novo agora ou depois da medição no código.**
   - **P:** aceitar com as medições do debate e deixar a conferência no "Em aberto", como o PDR-0023 fazia.
   - **S, na rodada 1:** medir na tarefa 4 antes de aceitar. Na rodada 2, S não repetiu a exigência e só pede a medição antes de fixar o esperado.
4. **O nível de detalhe do UC-SIM-003 agora.**
   - **P:** textos prontos para cada caso da interface.
   - **S:** uma linha por caso; os textos ficam para o marco 2, que tem a interface para testá-los.
   - **M:** registrar os casos agora, porque o caso de uso do marco 1 fixa o contrato.
5. **O que é "a segunda metade".**
   - **M:** as fatias de ⌊n/2⌋ a n − 1, ou seja, ⌈n/2⌉ fatias.
   - **P e S:** "as últimas ⌊n/2⌋".

   **[Estimativa]** As duas só diferem com n ímpar, em uma fatia. O PDR ou o plano precisa fixar uma. Ninguém discutiu o ponto.
6. **O limite de 10%.** Todos concordam que ele não tem fonte. A medição mostra que separa bem os casos desta família de plantas, não que é o limite certo.
7. **A frase da Parte 2 sobre a subestimação** (seção 1, "Modos de falha"). A frente 3 a cita com a seção, e a frente 1 não a achou no texto completo. Não foi resolvido.

## Fontes não abertas

- **Hoad, Robinson e Davies 2010**, *JORS* 61(9):1389–1403: as cópias de Loughborough e do CORE deram 403.
- **Hoad, Robinson e Davies 2011**, *Journal of Simulation* 5(1):9–24 ("AutoSimOA: a framework..."): não tentado de novo; o WRAP não tem o arquivo.
- **White e Robinson 2010**, *Journal of Simulation* 4(4): paywall da Springer.
- **White 1997**, *Simulation* 69(6): paywall.
- **Spratt 1998**, dissertação de mestrado (University of Virginia): 403. Também não se confirmou que o registro é a dissertação.
- **Catálogo de métodos do AutoSimOA** (PDF): baixou, mas o texto não saiu.
- **Só pelo resumo:**
  - Whitt 1989 (*Management Science*), porque o site de Whitt em Columbia deu 403;
  - Schruben 1982;
  - Schruben, Singh e Tierney 1983;
  - Goldsman, Schruben e Swain 1994;
  - Glynn e Heidelberger 1992;
  - Dieker e Warren 2010 (relido só o resumo).
- **Só por trecho de busca:**
  - Cash et al. 1992 (autoria não confirmada);
  - Meerkov e Zhang 2008;
  - o fórum do FlexSim sobre o aquecimento;
  - os slides de Bilkent sobre reaproveitar as corridas de aquecimento.
- **Não abertos ou fora de alcance:**
  - Pham, Pittman e Court 2006;
  - Whitt 1991 e Whitt 2006 (403);
  - Franklin e White 2008, na frente 3 (a frente 1 o leu);
  - Vassilacopoulos (1989) e a regra de Glynn e Iglehart, sem referência completa conferida.
- **Livros:**
  - Banks et al. (a regra de 10× veio via Rossetti);
  - Robinson (2014);
  - *Factory Physics*.

  Law (2015) foi lido numa cópia em servidor universitário, nas páginas citadas.
- **Leitura parcial:**
  - o artigo do pyMSER (*J. Chem. Theory Comput.*, 2024): só o código foi lido;
  - Chan, Golub e LeVeque 1983 e Welford 1962: só os metadados do Crossref;
  - Clark et al. 2025: só os primeiros 100 mil caracteres da página.
- **Ajudas do Arena, do AnyLogic, do Plant Simulation e do ProModel:** não lidas. A busca do AnyLogic só devolveu a página de *snapshots*.

## Conclusão

**O assistente de aquecimento está bem montado.** Cada escolha do MSER-5 tem fonte, e o AutoSimOA, que o plano cita, sustenta quase todas literalmente:
- a variante;
- o divisor;
- o fim da busca;
- o empate;
- a sobra;
- os valores do laço;
- as pilotos separadas;
- a série média.

Os dois desvios (`<` e o teto) são cosméticos. O que falta é proteção, não método:
- um teste para a premissa de que a piloto estendida repete a curta;
- um teste e uma frase para as linhas de tempos fixos, em que o MSER-5 confunde a periodicidade com transiente;
- frases que digam ao aluno o que fazer com "sem sugestão" e com o lead time sem corte.

**O aviso do turno é outra história.** O critério do PDR-0023 usa o MSER-5 num papel que nenhuma fonte lhe dá. Ele lê o corte inválido, que a fonte trata como "dados insuficientes", como prova de transiente. Por isso, mede ruído e periodicidade, e não o enchimento. A premissa que motivou a troca também caiu: na planta de exemplo, o 0,85 acertava.

A regra que os três revisores mediram e convergiram tem outros méritos:
- é mais simples (sem MSER-5 no `run`);
- é verificável no gráfico (dois números de WIP);
- se cala onde o sinal é ruído;
- avisa os casos fortes mesmo com 5 replicações.

O limite de 10% continua sem fonte, como o 0,85 e o T/4 estavam. Ela exige um PDR novo, que só o usuário aceita. Até lá, as tarefas 2 e 3 podem seguir, e o lugar da versão 0.4.0 e do golden precisa de decisão.

## Quadro-resumo

| Escolha | Veredito | Evidência principal | Decisão em aberto |
| --- | --- | --- | --- |
| Variante do MSER-5: busca até restarem 5 lotes e rejeita fora da 1ª metade | Sustentada | AutoSimOA, analisador final; Hoad e Robinson 2011 [Fato] | Nenhuma |
| Divisor (b − d)² e lotes de 5 | Sustentada | White, Cobb e Spratt 2000, eq. 2; AutoSimOA, eq. 7; KSL e pyMSER [Fato] | Nenhuma |
| Fim da busca em d = b − 6 | Sustentada (de palpite a estimativa com fonte) | Duas de três frases do AutoSimOA; KSL e kim-convergence [Fato] | Trocar o rótulo no plano |
| Empate no menor d | Sustentada (de palpite a fato) | "any ties are resolved by selecting the earliest truncation point" (White, Cobb e Spratt 2000) [Fato] | Trocar o rótulo no plano |
| Sobra descartada no fim | Sustentada | White, Cobb e Spratt 2000; Mokashi et al. 2010; AutoSimOA [Fato] | Nenhuma |
| Validade `2d < b − 5` | Diverge da fonte, efeito cosmético | Lsol ≤ ⌊m(b₀ − c)/2⌋, decodificada [Fato]; muda 1,7% das sugestões com sorteio [Estimativa] | Adotar `≤` |
| Extensão de ⌈b₀/10⌉ lotes | Diverge da fonte, efeito cosmético | ⌊z·b₀⌋, decodificada [Fato]; muda 8,3% das sugestões, nenhuma "mais certa" [Estimativa] | Adotar o piso ou declarar o desvio |
| n ≥ 100, 5 pilotos, 10 tentativas, maior corte | Sustentada | AutoSimOA, analisador final [Fato] | Nenhuma |
| Welford de trás para frente e `meanOf` | Sem fonte para o MSER; com precedente | JMT [Fato]; Welford 1962 [Fato]; ponto flutuante muda a sugestão [Estimativa] | Nenhuma |
| Linhas de tempos fixos | Limite do método; literatura silenciosa | 10% a 15% dos ciclos com 20 min ou mais, 1% a 2% sem sugestão [Estimativa] | Aceitar, documentar e testar (76 s/50 s) |
| Lead time ponderado pelas saídas e `noData` | Melhor apoio entre as alternativas; lacuna sem fonte | Hoad e Robinson 2011, §3.3; fatias de tempo no AutoSimOA [Fato] | Documentar o limite em linhas lentas |
| Série média de 5 pilotos | Sustentada | AutoSimOA; Hoad e Robinson 2011; Law 2015 [Fato] | Documentar 5 pilotos contra N = 30 |
| Pilotos nas replicações 100 a 104 | Sustentada | "more correct statistically" (Law 2015, §9.5.2) [Fato] | Citar Law na RN-SIM-009 |
| Simular de novo desde 0 | Literatura silenciosa; vale pelo determinismo | 480 fatias idênticas em 8 h e 10 h [Estimativa, motor] | Teste do prefixo |
| Aviso pelo corte do MSER-5 acima de T/4 (PDR-0023) | Não se sustenta | Sem fonte [Fato]; avisa de 12% a 82% sem enchimento e ~10% das linhas fixas [Estimativa, motor] | PDR novo que substitui o PDR-0023 |
| Premissa do PDR-0023 sobre o 0,85 na planta de exemplo | Leitura errada; o defeito real é outro | Viés de −13% a −32% ali; o 0,85 erra com buffers de 2 [Estimativa, motor] | Corrigir no contexto do PDR novo |
| Regra convergida: déficit de WIP com trava pelo IC de 95% | Sem fonte para a regra nem para os 10%; a melhor medida no debate | Falso de no máximo 4%; poder de 92% a 100% nos transientes fortes, mesmo com N = 5 [Estimativa, motor] | Aceitar o PDR; aceitar antes ou depois da medição; definição da segunda metade |
| `IndicatorCut` inválido com `cutMin` | Disputado | Inválido = dados insuficientes (AutoSimOA) [Fato] | Tirar o campo ou só proibir o desenho |
| Lugar da versão 0.4.0 e do golden | Lacuna de interface entre tarefas | A tarefa 4 espera o PDR [Fato, repositório] | Tarefa 4 com uma subida, ou fim da tarefa 3 com duas |
