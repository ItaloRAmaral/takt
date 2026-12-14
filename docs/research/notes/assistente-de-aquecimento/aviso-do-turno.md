# Aviso do turno pelo corte do MSER-5: o que a literatura diz (PDR-0023, RN-SIM-011)

Notas de pesquisa (10/12/2026). Escopo: conferir contra a literatura publicada o critério do [PDR-0023](../../../pdr/0023-aviso-de-transiente-longo-no-turno.md). No modo turno, o resultado avisa quando o corte do MSER-5 na série média de WIP entre replicações (fatias de 60 s) passa de T/4. Turnos com menos de 100 min inteiros não avisam. O plano é o do [sub-plano 7](../../../plans/2026-12-09-motor-assistente-de-aquecimento.md) (decisão técnica "Aviso do turno" e Tarefa 4).

**Rótulos:**
- **[Fato]**: vem de fonte lida nesta sessão, com link.
- **[Fato secundário]**: vem só de resumo, trecho de buscador ou citação feita por outra fonte.
- **[Estimativa]**: cálculo ou simulação minha, com o método descrito.
- **[Palpite]**: inferência ou opinião de projeto sem apoio direto.

Os PDFs foram lidos com um extrator de texto próprio, só com a biblioteca padrão do Python. As citações vêm desse texto extraído, que perde alguns acentos e hifens.

## Resumo dos vereditos

| # | Pergunta | Veredito |
| --- | --- | --- |
| 1 | Corte do MSER-5 como fração de T, para medir o transiente ou diagnosticar uma simulação terminante | **Silenciosa.** Nenhuma fonte usa o MSER assim. Há limiares parecidos em outros papéis: T/2 (validade do MSER-5), T/4 (Robinson 2002, comprimento da corrida piloto) e T/10 (Banks et al., via Rossetti) |
| 2 | Testes de viés de inicialização como alternativa | **Contradizem em parte o uso direto.** Eles respondem "há viés?", não "o viés domina?". Exigem estimar a variância de regime, e o AutoSimOA os descartou ou suspendeu. Com N ≥ 5 replicações independentes, uma comparação entre replicações faz o mesmo papel sem estimar variância por lotes (estimativa) |
| 3 | Whitt e Dieker e Warren como critério pelo modelo | **Só filas simples.** Valem para GI/G/1 por movimento browniano refletido e para a rede de Jackson em série. Não acompanham falhas, bloqueio nem retrabalho. Na M/M/1, a fórmula de Whitt acerta o viés do turno (estimativa) |
| 4 | A subestimação do MSER-5 faz o T/4 perder casos que o 0,85 pegava? | **Sim, em parte. E há um problema maior:** na minha simulação, o critério avisa quase na mesma taxa numa série **sem viés inicial**. O aviso vem sobretudo dos cortes inválidos, que dependem do ruído, da semente e de N (estimativa) |
| 5 | O que ferramentas e livros fazem | **Nenhuma ferramenta encontrada avisa.** Simul8, FlexSim e Arena (via Rossetti) deixam o aquecimento ao julgamento do usuário. Law e Standridge pedem condições iniciais representativas no terminante |
| 6 | Didática: corte medido × "gargalo acima de 85%" | **Sem estudo comparativo.** Há evidência de que alunos têm dificuldade com transiente e variabilidade. Um corte que contradiz o gráfico seria pior que os dois critérios (palpite) |

## 1. O corte do MSER-5 como fração da duração

**Veredito: silenciosa.** Nenhuma fonte publicada usa o corte do MSER-5 como fração da corrida para dizer quanto dela é transiente, nem como diagnóstico de simulação terminante. Os limiares publicados mais próximos têm outros papéis.

- **[Fato]** O MSER foi feito para regime estável. O AutoSimOA o descreve para "estimating the length of warm-up and hence removing initialisation bias" ([Hoad, Robinson & Davies 2008](https://www.informs-sim.org/wsc08papers/063.pdf)). Wang e Glynn enquadram o problema como "the planning of steady-state simulations" ([Wang & Glynn 2016](https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf)).
- **[Fato] T/2.** O único limiar ligado ao próprio MSER-5 é o de validade: o corte só vale se cai na primeira metade. No AutoSimOA, a parte 2 diz que, nas séries que nunca saem do transiente, "Ideally we would like to see a 100% rejection rate (i.e. Lsol > n/2)". O resultado foi 53% de rejeições ([AutoSimOA, parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc), seção 3.6).
- **[Fato] T/4 (Robinson 2002).** Para o método SPC de aquecimento: "It is recommended that the run length is at least four times longer than the estimated length of the initial transient and that at least 60 data points are collected in each replication". O motivo é estatístico: "so the mean and standard deviation are calculated on steady-state data", porque o método estima a média e o desvio de regime na segunda metade da série ([Robinson 2002](https://www.informs-sim.org/wsc02papers/055.pdf)). É o único "um quarto" publicado que encontrei. Ele dimensiona a corrida **piloto** de um método de aquecimento e não diz quando um turno é dominado pelo enchimento.
- **[Fato secundário] T/10 (Banks et al.).** Rossetti atribui a Banks et al. (2005) "the rule of thumb that the run length should be at least 10 times the amount of data deleted", ou seja, T_e ≥ 10·T_w ([Rossetti, cap. 5](https://rossetti.github.io/RossettiArenaBook/05-Chapter5.html)). Não li o livro de Banks.
- **[Fato]** O AutoSimOA mede o comprimento do viés como fração da série: "The length of the initial bias (L) is described in terms of the percentage of the total data length. Values of L = 0% (i.e. no bias), 10%, 40% and 100%". A fração é um parâmetro do teste, não um diagnóstico ([Hoad, Robinson & Davies 2008](https://www.informs-sim.org/wsc08papers/063.pdf)).
- **[Fato]** O corte do MSER-5 depende da quantidade de dados: "the estimated truncation point is dependent in some part upon the amount of data provided". Empiricamente, porém, 75% das séries mantiveram o corte de 100 a 1.100 pontos ([Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf), seção 3.4). Logo, a razão corte/T não é uma grandeza fixa do sistema.

**[Estimativa]** O T/4 do PDR-0023 tem um parente publicado, Robinson 2002, mas num papel diferente. Continua sem fonte como limiar de aviso, e o rótulo "estimativa" do PDR está correto.

## 2. Testes de viés de inicialização como critério alternativo

**Veredito:** eles não são mais adequados que o MSER-5 na forma publicada, mas a ideia central serve.

- **[Fato secundário]** Schruben (1982) e Schruben, Singh e Tierney (1983) propõem testes de hipótese. A nula é "média estacionária", e a alternativa admite "a general transient mean function". O teste usa somas cumulativas dos desvios em torno da média amostral e foi relatado como "cheap to compute" e "robust and powerful" ([resumo, Operations Research 31(6)](https://pubsonline.informs.org/doi/10.1287/opre.31.6.1167); [resumo 1982](https://pubsonline.informs.org/doi/fpi/10.1287/opre.30.3.569)). Não li o texto completo.
- **[Fato secundário]** Goldsman, Schruben e Swain (1994) comparam estimadores de variância de partes diferentes da corrida, por médias de lotes e por séries temporais padronizadas ([resumo, NRL 41(2)](https://ideas.repec.org/a/wly/navres/v41y1994i2p171-187.html)).
- **[Fato]** O AutoSimOA classifica esses testes à parte e diz que eles "not strictly methods for obtaining the truncation point", embora "can be adapted to do so in an iterative manner". Também registra:
  - "Schruben's max test (Schruben, 1982) was rejected for robustness reasons";
  - o teste de postos de Vassilacopoulos não foi implementado: "We are not satisfied that there is sufficient information in the original paper to reproduce this test correctly";
  - "Testing of the other initialisation bias tests and hybrid methods were suspended due to time constraints".

  Nenhum teste de viés entrou na lista curta ([AutoSimOA, parte 1](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part1_review_of_methods_and_shortlisting.doc)).
- **[Fato secundário]** Um trecho de buscador atribui a Cash et al. (1992) que alguns testes "are much more powerful at detecting bias than others, but they also tend to have an increased false alarm rate", e que "It is not clear which test should be applied". Não abri o artigo nem identifiquei com certeza a fonte do trecho.
- **[Fato]** Mahajan e Ingalls deixaram os testes de fora ("Initialization Bias tests are not considered") e propõem como pesquisa futura "developing deletion strategies for the Initialization Bias Tests" ([Mahajan & Ingalls 2004](https://www.informs-sim.org/wsc04papers/080.pdf)).
- **[Fato]** Wang e Glynn registram que um teste de aleatoriedade de von Neumann sobre médias de lotes "often leads to good computational results" (Lada et al. 2006; Tafazzoli et al. 2011; Mokashi et al. 2010). Também dizem que a deleção em replicação única é "primarily a protective measure to deal with potentially large transients (rather than as a means of reducing MSE in the presence of small transients)" ([Wang & Glynn 2016](https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf)).
- **[Estimativa] Custos e armadilhas para uma ferramenta automática e didática:**
  1. **Pergunta errada.** O teste responde "há viés?". Num turno que começa vazio, há sempre viés, e com dados suficientes o teste sempre rejeita. Para "o enchimento domina o turno?", ele precisa de um tamanho de efeito (por exemplo, viés relativo acima de 10%), não só de um p-valor.
  2. **Variância de regime.** Todos estimam a variância de regime a partir do fim da corrida, que num turno curto pode não estar em regime. O próprio Robinson exige T ≥ 4× o transiente para isso.
  3. **Parâmetros.** Número de lotes, nível de significância e escolha da estatística: Cash et al. indicam que a escolha muda o equilíbrio entre poder e alarme falso.
  4. **Explicação.** "O teste de Schruben rejeitou a estacionariedade" é difícil de explicar a um aluno.
- **[Estimativa] Alternativa mais simples.** O Takt tem N ≥ 5 replicações **independentes**. A média da segunda metade menos a média do turno inteiro, calculada por replicação, é uma amostra i.i.d., que dispensa estimar variância de série autocorrelacionada. Testei: avisar quando essa diferença relativa passa de 10% **e** o teste t unilateral a 5% rejeita zero (critério D, seção 4). O alarme falso ficou em até 5% nas séries sem viés, mas o poder com N = 5 é baixo: avisou 11% dos turnos com ρ = 0,9, que têm 20% de viés. Com N = 30, avisou 62% em ρ = 0,9 e 92% em ρ = 0,95. Nenhuma fonte publicada propõe esse critério exato. Ele lembra os testes que comparam partes da corrida (Goldsman, Schruben e Swain), mas entre replicações.

## 3. Critério pelo modelo: Whitt, Dieker e Warren

**Veredito:** dá critério só para filas simples, como GI/G/1 e redes de Jackson em série. Nenhuma fonte cobre falhas, bloqueio e retrabalho juntos.

- **[Fato secundário]** As fórmulas de Whitt (1989) "apply to stochastic processes that can be approximated by reflected Brownian motion", como "the queue-length process in the standard GI/G/1 model". O trabalho foi motivado por redes de pacotes, mas o resumo não diz que as fórmulas cobrem redes ([resumo, Management Science 35(11)](https://ideas.repec.org/a/inm/ormnsc/v35y1989i11p1341-1366.html)). Não abri o texto completo: o site de Whitt em Columbia devolveu 403.
- **[Fato]** Dieker e Warren mostram que o tempo de relaxação de uma rede de Jackson em série "equals the relaxation time of an M/M/1 queue with the same arrival and service rates as the network's bottleneck station". Só o resumo foi relido nesta sessão; a pesquisa anterior já o citava ([Dieker & Warren 2010](https://arxiv.org/abs/0808.0513)).
- **[Fato]** Wang e Glynn derivam para o movimento browniano refletido que parte de 0 o viés da média no tempo, −σ⁴/(4r³t) (seção 3, exemplo 3.1). Concluem que "one should not worry excessively about the initial transient", salvo com um estado inicial muito ruim, e que o estado 0 está entre os "good states" ([Wang & Glynn 2014](https://arxiv.org/abs/1407.2267), via ar5iv). Dividindo pela média estacionária σ²/(2r), o viés relativo é σ²/(2r²t). Com σ² = a e r = 1 − ρ, em tempos de serviço, isso dá a/(2(1 − ρ)²T), a mesma fórmula da seção 5 da [pesquisa da saída das replicações](../../saida-das-replicacoes.md) (**[Estimativa]**, conta minha).
- **[Fato]** A heurística do tempo de relaxação de Roth "is, however, dependent on the model being an M/M/k queueing system, which won't be characteristic of most physical systems being simulated" ([Linton & Harmonosky 2002](https://informs-sim.org/wsc02papers/270.pdf), seção 2.3).
- **[Fato]** Para linhas com falhas, há análise do transiente por cadeias de Markov, mas "Due to large dimensionality of the transition matrices, only two-machine systems are addressed" ([Meerkov, Shimkin & Zhang, rascunho de 2009](https://webee.technion.ac.il/shimkin/PAPERS/2010Meerkov.pdf)). **[Fato secundário]** Para máquinas Bernoulli, Meerkov e Zhang (IIE Transactions 40(3), 2008) relatam que o tempo de acomodação da produção é muitas vezes bem mais curto que o do WIP. Só vi trechos de buscador.
- **[Estimativa, simulação própria]** Na M/M/1 com ciclo de 60 s e turno de 480 min, partindo vazia, o viés relativo do WIP médio do turno foi:

  | ρ | Simulado | Fórmula 1/((1 − ρ)²T) |
  | --- | --- | --- |
  | 0,80 | 4–5% | 5,2% |
  | 0,85 | 9% | 9,3% |
  | 0,90 | 19–21% | 20,8% |
  | 0,95 | 43% | 83% |

  Em ρ = 0,95, o turno é curto demais para a assíntota. Numa linha de 3 estações com CV 0,25 (a = 0,125), a fórmula a/(2(1 − ρ)²T) exagera de 2 a 5 vezes: em ρ = 0,98 dá 33% contra 10–15% simulados. Ela erra para o lado conservador.
- **[Palpite]** Para as falhas, o caminho seria entrar com a variabilidade do tempo efetivo de processo do gargalo (*Factory Physics*, não conferido). Para bloqueio e retrabalho, não encontrei forma fechada. Um critério pelo modelo no Takt seria sempre uma aproximação rotulada.

## 4. A subestimação do MSER-5 e o que o T/4 perde

**Veredito:** sim, o T/4 perde parte dos casos que o 0,85 pegava. Mas o achado mais forte é outro: o aviso dispara quase na mesma taxa quando **não há** viés inicial.

### Literatura

- **[Fato]** "MSER-5 will increasingly underestimate the truncate point for decreasing severity of bias" (seção 3.3.2). "The more highly correlated the data the more likely MSER-5 is to underestimate the true truncation point. This effect was greatly reduced by using averaged data rather than single runs" (seção 3.3.2, tabela 4) ([AutoSimOA, parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc)).
- **[Fato]** A severidade M é medida em relação à dispersão de regime: "Max |a_t| = M × Q", em que Q é a distância entre a média de regime e o percentil 1 ou 99. Com M < 1, "the bias [is] absorbed into the steady state data and therefore be far harder to detect" ([Hoad, Robinson & Davies 2008](https://www.informs-sim.org/wsc08papers/063.pdf), seção 4.1.1).
- **[Fato]** Nas séries que nunca saem do transiente (100% de viés), o MSER-5 rejeitou só 53%. No viés de deslocamento da média, "it was impossible to tell that this data was biased and therefore MSER-5 returned mainly zero Lsol values" ([AutoSimOA, parte 2](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc), seção 3.6).
- **[Fato]** Com horizonte curto, as falhas típicas são "(1) MSER-5 fails to delete a significant amount of biased data; (2) the minimizer of the usual MSER statistic exceeds n/2" ([Wang & Glynn 2016](https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf), seção 3).
- **[Fato, pesquisa anterior]** Na M/M/1 com ρ = 0,8 partindo do vazio, a mediana do corte foi de 10 a 15 unidades de tempo, contra um tempo de relaxação de cerca de 90 ([literatura do motor](../../literatura-do-motor.md)).

### Simulação própria

**[Estimativa, simulação própria]** O script está no scratchpad desta sessão, que é temporário, e o método vai descrito aqui para poder ser refeito no motor.

**Método:**
- **Planta:** linha FIFO com chegadas Poisson, processo exponencial e buffers infinitos. Opcionalmente, falhas por tempo (exponenciais, com retomada) numa estação.
- **Série:** WIP médio no tempo por fatia de 60 s, média de N replicações, T = 480 min.
- **MSER-5:** como no plano. Lotes de 5 e resto descartado no fim; d de 0 a b − 6, minimizando Σ(Yⱼ − Ȳd)²/(b − d)², com empate no menor d; inválido se 2d ≥ b − 5; avisa se 5d > T/4.
- **Controle sem viés:** a M/M/1 parte da distribuição estacionária, com número inicial geométrico. Na linha de baixa variabilidade, o controle é pré-aquecido por 2.000 min.
- **Repetições:** 300 a 500 macrorreplicações por célula, gerador `random` do Python.
- **Conferência do MSER:** degrau sem ruído em 150 de 480 → d = 30; série constante → 0; rampa → 90 (inválido).

**M/M/1, ciclo de 60 s:** P(aviso) do critério do PDR-0023 (critério A) e viés relativo do WIP médio do turno contra L = ρ/(1 − ρ).

| ρ | Regra 0,85 | A, vazio, N=5 | A, vazio, N=30 | A, **sem viés**, N=5 | A, **sem viés**, N=30 | Viés real do turno |
| --- | --- | --- | --- | --- | --- | --- |
| 0,5 | não avisa | 0,15 | 0,07 | 0,17 | 0,09 | 0% |
| 0,7 | não avisa | 0,24 | 0,29 | 0,22 | 0,20 | 2% |
| 0,8 | não avisa | 0,37 | 0,42 | 0,39 | 0,47 | 4–5% |
| 0,85 | não avisa | 0,49 | 0,62 | 0,48 | 0,47 | 9% |
| 0,9 | avisa | 0,66 | 0,80 | 0,65 | 0,64 | 19–21% |
| 0,95 | avisa | 0,80 | 0,97 | 0,75 | 0,77 | 43% |

Na mesma rodada:
- **Avisos de corte inválido:** a maior parte dos avisos vem de cortes inválidos. Em ρ = 0,9 com N = 5, 56% das execuções deram corte inválido, contra 66% de avisos.
- **Corte válido acima de T/4** (critério B): só 3% a 19% das execuções, em qualquer ρ, com ou sem viés.
- **Ciclo de 120 s, ρ = 0,8:** A avisa 57–63%, e a regra antiga não avisaria.
- **Ciclo de 30 s, ρ = 0,9:** A avisa 56–67%, e a regra antiga avisaria.
- **Linha de 3 estações com gargalo que falha** (fração ativa 0,7 a 0,95): A avisa de 40–48% (fração ativa 0,7) a 83–97% (fração ativa 0,95).

**Linha de 3 estações com baixa variabilidade** (CV 0,25), contra o controle pré-aquecido:

| ρ | Regra 0,85 | A, vazio, N=5 | A, pré-aquecido, N=5 | Viés real |
| --- | --- | --- | --- | --- |
| 0,8 | não avisa | 0,03 | 0,01 | 0% |
| 0,9 | avisa | 0,11 | 0,12 | 1% |
| 0,95 | avisa | 0,36 | 0,36 | 1–3% |
| 0,98 | avisa | 0,72 | 0,68 | 10–15% |

**O que os números dizem (estimativa):**
1. **Mesma taxa sem viés.** Em todas as cargas, o critério A avisa quase na mesma taxa com e sem viés inicial. Ele não mede o enchimento: mede quão autocorrelacionado é o WIP em relação a 8 h. O MSER-5 confunde uma flutuação lenta com transiente e devolve corte inválido, e o inválido avisa. É a falha (2) de Wang e Glynn e o caso ARMA(5,5) do AutoSimOA.
2. **Moeda ao ar.** Para a mesma planta, o aviso aparece ou não conforme a semente, com probabilidade entre 0,2 e 0,8 numa faixa larga de carga. O resultado é determinístico por semente (RN-SIM-001), mas o aluno que troca a semente ou o N vê o aviso ir e vir.
3. **Casos que o 0,85 pegava.** Em ρ ≥ 0,9 com variabilidade exponencial, o T/4 deixa sem aviso de 3% a 34% dos turnos, que têm de 19% a 43% de viés. A regra antiga pegava todos. Em compensação, na linha de baixa variabilidade, o 0,85 avisava em ρ = 0,9 e 0,95 com só 1–3% de viés, que é o defeito que motivou o PDR-0023.
4. **Corte que não corresponde a nada.** O corte de um resultado inválido ("cutMin" perto de 450 min) não corresponde a nada visível no gráfico.

**Limites da simulação:** buffers infinitos e tempos exponenciais ou gama. A planta do Takt tem buffers finitos, bloqueio e ciclos que podem ser determinísticos. Com WIP limitado pelos buffers, a autocorrelação e o ruído caem, e o MSER-5 pode se comportar melhor (**[Palpite]**). Só rodando no motor, na planta de exemplo, isso se resolve.

## 5. O que ferramentas e livros fazem

**Veredito:** nenhuma ferramenta encontrada avisa que um turno terminante é dominado pelo aquecimento. Os livros tratam o caso pela escolha das condições iniciais e do tipo de estudo.

- **[Fato]** Simul8: não calcula nem avisa: "You will have to make a judgment when you look at the figures (and a graph)". Recomenda somar cerca de 20% e "use the longest warm-up time indicated". Para processos que começam vazios, como "a shop, or a car park, or an airport", não exige aquecimento, mas sugere "separate off the results you get during the early part of the day from the results under peak conditions" ([Simul8 Help, Warm Up Time](https://support.minitab.com/en-us/simul8/help-and-how-to/getting-started/warm-up-time/)).
- **[Fato]** O analisador do AutoSimOA, ligado ao Simul8, recomenda aquecimento, replicações e comprimento de corrida para o regime estável. As recomendações de Hoad e Robinson aos fornecedores não incluem avisos para corridas terminantes ([Hoad & Robinson 2011](https://www.informs-sim.org/wsc11papers/044.pdf), conclusão).
- **[Fato secundário]** FlexSim: o "Warmup Time" do Experimenter é só um campo que zera as estatísticas, sem detecção (fórum da Autodesk, visto só pelo buscador).
- **[Fato]** Law: "the initial conditions for a terminating simulation generally affect the desired measures of performance, these conditions should be representative of those for the actual system". A escolha entre terminante e não terminante "depends on whether there is an obvious way for determining the simulation run length" ([Law 2023](https://www.informs-sim.org/wsc23papers/124.pdf), seção 3).
- **[Fato]** Standridge diz que, no terminante, "the initial conditions should be the same as conditions that occur in the actual system". Começar com buffers vazios gera "statistical bias", e o exemplo do livro começa cada buffer com duas peças ([Standridge, *Beyond Lean*, 4.05](https://eng.libretexts.org/Bookshelves/Industrial_and_Systems_Engineering/Beyond_Lean_-_Simulation_in_Practice_(Standridge)/04%3A_Conducting_Simulation_Experiments/4.05%3A_Design_Elements_Specific_to_Terminating_Simulation_Experiments)).
- **[Fato]** Rossetti: "replication-deletion may simply compound the bias problem if the warm up period is insufficient relative to the length of the simulation", e aconselha "try different run lengths and check for the sensitivity of your results" ([Rossetti, cap. 5](https://rossetti.github.io/RossettiArenaBook/05-Chapter5.html)).
- **Não li:** os livros de Law (2015), Banks et al. e Robinson, nem a ajuda do Arena, do AnyLogic e do Plant Simulation.

**[Estimativa]** O aviso do Takt não tem paralelo nas ferramentas comerciais, e isso não é problema: é uma diferença didática do produto. A literatura sugere duas saídas para o aluno: (a) condições iniciais representativas, que no Takt são o modo continuar; (b) regime estável, se a pergunta for de longo prazo.

## 6. Ângulo didático

**Veredito:** não há estudo publicado que compare os dois tipos de aviso. A evidência indireta é escassa.

- **[Fato]** "One of the most difficult topics for undergraduate students taking their first stochastic operations research or simulation course is non-terminating systems analysis" (Court 2001, citado em [Court, Pittman & Pham 2005](https://www.informs-sim.org/wsc05papers/287.pdf)). O experimento deles, feito para mostrar o perigo de não deletar o transiente, deu o contrário: "regardless of run length, ignoring transient analysis often leads to the same level of coverage at greater precision". Os autores mantêm o ensino, mas com "strong emphasis ... on the run length".
- **[Fato]** Mullen relata alunos que aceitam a fórmula da M/M/1 mas insistem que, com λ < μ, "it is not possible for a waiting line to form". Outros "simply deny evidence that contradicts their preconceptions" ([Mullen 2013, ASEE](https://peer.asee.org/22640.pdf)).
- **[Palpite] Corte medido.** O aviso por corte tem vantagens didáticas: é um número em minutos que se marca no gráfico de WIP, e é o mesmo conceito do assistente de aquecimento (RN-SIM-009), como o PDR-0023 argumenta. Essas vantagens só valem se o corte bater com o que o aluno vê. Pela seção 4, os avisos vêm sobretudo de cortes inválidos, e o número mostrado (perto de 450 min) não marca nenhuma mudança visível. Um aviso que contradiz o gráfico, ou que some ao trocar a semente, ensina desconfiança da ferramenta. O caso de Mullen sugere que o aluno já tende a rejeitar evidência contraintuitiva.
- **[Palpite] Utilização.** "A máquina mais carregada passa de 85%" se liga ao conteúdo de filas que o aluno já estuda, é estável entre sementes e aponta uma ação, mas erra para os dois lados (seção 3 e PDR-0023). Um critério pelo modelo que mostre o viés estimado em porcentagem ("o enchimento puxa o WIP médio do turno cerca de 20% para baixo") seria concreto e estável, mas aproximado.

## O que o PDR-0023 e o plano deveriam mudar

O PDR-0023 está "Aceito" e não pode ser editado (CLAUDE.md). As mudanças abaixo exigiriam um registro novo que o substitua, ou uma decisão do usuário antes da Tarefa 4.

1. **Antes de fixar o critério, medir o alarme falso na planta de exemplo** (**[Estimativa]**, seção 4). A Tarefa 4, passo 4, já roda os três cenários. Ela deveria também:
   - rodar cada cenário com várias sementes e com N = 5 e N = 30;
   - rodar um controle sem enchimento: um turno no modo continuar depois de um turno longo, que já existe no motor;
   - comparar as taxas de aviso.

   Se o controle avisar tanto quanto o turno vazio, o critério não mede o enchimento.
2. **Registrar nas consequências do PDR** (**[Estimativa]**):
   - o aviso depende da semente e do número de replicações, não só da planta;
   - a maior parte dos avisos vem de cortes inválidos;
   - o "quarto da duração" quase nunca é atingido por um corte válido.
3. **Não mostrar `cutMin` quando o corte é inválido.** O AutoSimOA trata o inválido como "dados insuficientes", não como medida. O aviso deveria dizer "o turno não mostra onde o enchimento termina" (**[Fato]** sobre o significado do inválido; **[Palpite]** sobre o texto).
4. **Reabrir a alternativa do critério pelo modelo**, que o PDR-0023 rejeitou porque a fórmula não cobre falhas e bloqueio. Na M/M/1, a fórmula de Whitt acertou o viés do turno de 0,8 a 0,9, e na linha de baixa variabilidade errou para o lado conservador. O critério pelo MSER-5 também não acompanha falhas e bloqueio de forma confiável: ele mede ruído (**[Estimativa]**).
5. **Considerar o critério entre replicações** (seção 2, critério D): diferença relativa entre a segunda metade e o turno inteiro acima de 10%, com teste t sobre as N replicações independentes. O alarme falso ficou em até 5%, mas o poder com N = 5 é baixo. Não há fonte publicada para ele, só para a família de testes que compara partes da corrida (**[Estimativa]**).
6. **Sugerir também o modo continuar no texto do aviso,** e não só o regime estável. Law e Standridge pedem condições iniciais representativas no terminante, e o continuar é essa resposta no Takt (**[Fato]** sobre as fontes; **[Palpite]** sobre o texto).
7. **Manter o rótulo "estimativa" do T/4,** acrescentando que o único T/4 publicado (Robinson 2002) dimensiona a corrida piloto de um método de aquecimento (**[Fato]**).

## Fontes

Lidas nesta sessão (texto completo, ou o trecho indicado):
- AutoSimOA (Hoad, K.; Robinson, S.; Davies, R.). "Automating warm-up length estimation. Part 1: Review of methods and shortlisting" (.doc), 2008. Warwick Business School. https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part1_review_of_methods_and_shortlisting.doc
- AutoSimOA. "Automating warm-up length estimation. Part 2: MSER-5 – a full analysis" (.doc), 2008. https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc
- Court, M. C.; Pittman, J. L.; Pham, H. T. L. 2005. "Should transient analysis be taught?". *Proceedings of the 2005 Winter Simulation Conference*. https://www.informs-sim.org/wsc05papers/287.pdf
- Dieker, A. B.; Warren, J. 2010. "Series Jackson networks and non-crossing probabilities". *Mathematics of Operations Research* 35:257–266 (só o resumo). https://arxiv.org/abs/0808.0513
- Hoad, K.; Robinson, S. 2011. "Implementing MSER-5 in commercial simulation software and its wider implications". *Proceedings of the 2011 WSC*. https://www.informs-sim.org/wsc11papers/044.pdf
- Hoad, K.; Robinson, S.; Davies, R. 2008. "Automating warm-up length estimation". *Proceedings of the 2008 WSC*. https://www.informs-sim.org/wsc08papers/063.pdf
- Law, A. M. 2023. "Design and analysis of simulation experiments using three simple statistical formulas". *Proceedings of the 2023 WSC*. https://www.informs-sim.org/wsc23papers/124.pdf
- Linton, J. R.; Harmonosky, C. M. 2002. "A comparison of selective initialization bias elimination methods". *Proceedings of the 2002 WSC*. https://informs-sim.org/wsc02papers/270.pdf
- Mahajan, P. S.; Ingalls, R. G. 2004. Comparação de métodos de detecção do aquecimento num job shop. *Proceedings of the 2004 WSC*. O título não saiu na extração do texto; a pesquisa anterior cita o artigo pela mesma URL. https://www.informs-sim.org/wsc04papers/080.pdf
- Meerkov, S. M.; Shimkin, N.; Zhang, L. "Transient behavior of two-machine geometric production lines" (rascunho de 10/09/2009; a versão publicada não foi conferida). https://webee.technion.ac.il/shimkin/PAPERS/2010Meerkov.pdf
- Mullen, J. P. 2013. "Towards improving stochastic awareness". *ASEE Annual Conference*, paper #7421. https://peer.asee.org/22640.pdf
- Robinson, S. 2002. "A statistical process control approach for estimating the warm-up period". *Proceedings of the 2002 WSC*. https://www.informs-sim.org/wsc02papers/055.pdf
- Rossetti, M. D. *Simulation Modeling and Arena*, cap. 5 (online). https://rossetti.github.io/RossettiArenaBook/05-Chapter5.html (só os primeiros 100 mil caracteres)
- Simul8 Help. "Warm Up Time". https://support.minitab.com/en-us/simul8/help-and-how-to/getting-started/warm-up-time/
- Standridge, C. R. *Beyond Lean: Simulation in Practice*, seção 4.05 (LibreTexts). https://eng.libretexts.org/Bookshelves/Industrial_and_Systems_Engineering/Beyond_Lean_-_Simulation_in_Practice_(Standridge)/04%3A_Conducting_Simulation_Experiments/4.05%3A_Design_Elements_Specific_to_Terminating_Simulation_Experiments
- Wang, R. J.; Glynn, P. W. 2014. "Measuring the initial transient: reflected Brownian motion". arXiv:1407.2267 (lido via ar5iv). https://arxiv.org/abs/1407.2267
- Wang, R. J.; Glynn, P. W. 2016. "On the marginal standard error rule and the testing of initial transient deletion methods". *ACM TOMACS* 27(1), art. 1. https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf

Vistas só pelo resumo, pela página de catálogo ou pelo buscador:
- Banks, J.; Carson, J. S.; Nelson, B. L.; Nicol, D. M. 2005. *Discrete-Event System Simulation*, 4ª ed. Prentice Hall. A regra de 10× veio via Rossetti.
- Cash, C. R.; Dippold, D. G.; Long, J. M.; Pollard, W. P. (Nelson, B. L., em algumas listas) 1992. "Evaluation of tests for initial-condition bias". *Proceedings of the 1992 WSC*, 577–585. Visto só pelo trecho de buscador.
- Goldsman, D.; Schruben, L. W.; Swain, J. J. 1994. "Tests for transient means in simulated time series". *Naval Research Logistics* 41(2):171–187. https://ideas.repec.org/a/wly/navres/v41y1994i2p171-187.html
- Meerkov, S. M.; Zhang, L. 2008. "Transient behavior of serial production lines with Bernoulli machines". *IIE Transactions* 40(3):297–312. Visto só por trechos de buscador.
- Pham, H. T. L.; Pittman, J. L.; Court, M. C. 2006. "Why transient analysis can be de-emphasized in undergraduate simulation courses". *Proceedings of the 2006 WSC*. https://www.informs-sim.org/wsc06papers/292.pdf (não aberto)
- Schruben, L. 1982. "Detecting initialization bias in simulation output". *Operations Research* 30(3):569–590. https://pubsonline.informs.org/doi/fpi/10.1287/opre.30.3.569
- Schruben, L.; Singh, H.; Tierney, L. 1983. "Optimal tests for initialization bias in simulation output". *Operations Research* 31(6):1167–1178. https://pubsonline.informs.org/doi/10.1287/opre.31.6.1167
- Whitt, W. 1989. "Planning queueing simulations". *Management Science* 35(11):1341–1366. https://ideas.repec.org/a/inm/ormnsc/v35y1989i11p1341-1366.html
- White, K. P.; Robinson, S. 2010. "The problem of the initial transient (again), or why MSER works". *Journal of Simulation* 4(4):268–272. https://ideas.repec.org/a/taf/tjsmxx/v4y2010i4p268-272.html
- Fórum FlexSim (Autodesk). "How do I set a warmup period for my run?". https://forums.autodesk.com/t5/flexsim-forum/how-do-i-set-a-warmup-period-for-my-run/m-p/13489336

Não abertas:
- **Hoad, Robinson e Davies 2010,** *JORS* 61(9):1389–1403: o repositório de Loughborough deu 403. https://dspace.lboro.ac.uk/dspace-jspui/bitstream/2134/14601/3/Warm-up%20methods%20paper%20JORS%20version.pdf
- **Catálogo de métodos do AutoSimOA** (PDF): baixou, mas não deu para extrair o texto. https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/current_work/website_warmup_methods_total_doc.pdf
- **White e Robinson 2010:** paywall da Springer.
- **Artigos e livros não procurados ou fora de alcance:**
  - Franklin e White 2008;
  - Vassilacopoulos (1989), teste de postos, e a regra de Glynn e Iglehart: referências completas não conferidas;
  - Whitt 1991 ("The efficiency of one long run versus independent replications in steady-state simulation", *Management Science* 37(6)) e Whitt 2006 ("Analysis for design", *Handbooks in OR & MS* 13, cap. 13): o site de Whitt em Columbia deu 403;
  - os livros de Law, Banks et al. e Robinson.
- **Ajudas do Arena, do AnyLogic, do Plant Simulation e do ProModel:** a página antiga do ProModel redireciona para a página inicial da documentação nova.
