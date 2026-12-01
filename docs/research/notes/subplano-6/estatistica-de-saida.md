# Estatística de saída do sub-plano 6: indicadores indefinidos, IC t, quantil t exato, incerteza do gargalo e aviso do turno

> **Resumo.** Estas notas conferem cinco decisões de análise de saída do motor contra a literatura: média condicional com "k de N", IC t com n pequeno e S = 0, tabela exata de t₀,₉₇₅,ν, gargalo pela maior média com a contagem por replicação, e o aviso de ρ > 0,85 no modo turno. A literatura sustenta as cinco no essencial e refina três delas: (1) estimador de razão agregado para lead time, P e Q; (4) IC de Wilson na contagem e IC pareado entre as duas primeiras estações; (5) limiar que depende da duração do turno e da variabilidade, no lugar de um 0,85 fixo.

Pesquisa feita em 30/11/2026.

**Rótulos.**
- **[Fato]**: sustentado pela fonte citada, que eu li (texto completo, salvo quando indicado).
- **[Fato secundário]**: a fonte primária não foi lida, e a afirmação vem de quem a cita.
- **[Estimativa]**: cálculo ou dedução minha, com o método descrito.
- **[Palpite]**: inferência de projeto sem apoio direto.

**Limitação geral.** Não li o texto dos livros de Law (5ª/6ª ed.), Banks et al., Nelson e Robinson. Uso Law pelo tutorial da WSC 2023, que declara ser baseado nos caps. 4 e 9 de Law (2015). Os PDFs foram lidos por extração de texto. As fórmulas em notação matemática às vezes saem truncadas e foram conferidas por cálculo quando possível.

---

## 1. Indicadores indefinidos em algumas replicações

**Decisão em revisão.** A média e o IC t são calculados só sobre as k replicações com valor, e o resultado informa "k de N". Com k < 2, não há IC.

### O que a literatura diz

- **[Fato]** Saídas comparáveis de replicações independentes são IID, e por isso valem as fórmulas clássicas. Law dá como exemplo de saída de replicação a **média dentro da replicação** com número aleatório de clientes: "X_j might be the average delay over a day from the j th replication, where N (a random variable) is the number of customers served in a day". O texto não trata o caso N = 0. Fonte: Law, A. M. "Design and Analysis of Simulation Experiments Using Three Simple Statistical Formulas". *Proc. 2023 Winter Simulation Conference*, https://www.informs-sim.org/wsc23papers/124.pdf.
- **[Fato]** Probabilidades são estimadas com o mesmo IC, usando como saída uma indicadora: "P{Z ≥ 50} = E[I(Z ≥ 50)]", com X = I(Z ≥ 50). Fonte: Nakayama, M. K. "Statistical Analysis of Simulation Output". *Proc. 2008 WSC*, pp. 62–72, https://www.informs-sim.org/wsc08papers/009.pdf.
- **[Fato]** A "média por cliente" de longo prazo é um **estimador de razão** sobre pares (X_i, Y_i) IID. No exemplo, X_i é a receita e Y_i o número de clientes do dia i: α = lim (X₁+…+Xₙ)/(Y₁+…+Yₙ) = μ_X/μ_Y. O estimador g(X̄ₙ, Ȳₙ) "is biased", com viés O(1/n), assintoticamente não viesado. O IC vem do método delta: σ² = (Var[X] − 2α Cov[X,Y] + α² Var[Y]) / μ_Y², IC α̂ₙ ± z·sₙ/√n. O jackknife reduz o viés a O(n⁻²) sem derivadas. Fonte: Haas, P. J. "Estimating Nonlinear Functions of Means", slides do curso CS 590M: Simulation, UMass Amherst, 2020, https://people.cs.umass.edu/~phaas/CS590M/slides/slecture08h.pdf.
- **[Fato]** Na expansão do estimador de razão, o denominador "might have a positive density near 0", e então a razão pode ter variância ou até média infinitas. O viés assintótico é estimado pelas variâncias e covariâncias amostrais. Fonte: Freedman, D. A. "Notes on ratio estimators and the delta-method", Statistics 215, UC Berkeley, 2008, https://www.stat.berkeley.edu/~census/ratest.pdf.
- **[Fato]** O método delta para razões de esperanças falha em amostra pequena ou quando a esperança do denominador se aproxima de zero. Os autores propõem um índice de confiabilidade para o IC delta. Fonte: Derumigny, A.; Girard, L.; Guyonvarch, Y. "On the construction of confidence intervals for ratios of expectations", arXiv:1904.07111, 2019 (só o resumo), https://arxiv.org/abs/1904.07111.
- **[Fato]** O método regenerativo "estimates a ratio of means by a ratio of sample averages, and a nonlinear function of sample averages is in general a biased estimator" (Nakayama 2008, acima).
- **[Fato]** Medições de Little em intervalo finito têm viés de borda quando o sistema não começa e termina vazio. Os autores mostram "how to estimate and remove bias due to interval edge effects" e defendem estimar ICs. Fonte: Kim, S.-H.; Whitt, W. "Statistical Analysis with Little's Law". *Operations Research* 61(4):1030–1045, 2013 (só o resumo), https://ideas.repec.org/a/inm/oropre/v61y2013i4p1030-1045.html.
- **[Fato, fonte de fornecedor]** O OEE de vários turnos não é a média dos OEE: "overall performance = ((2000 + 2000 + 10) / (2000 + 2000 + 20)) * 100 = 99.8%", contra 83,3% pela média simples dos turnos. Fonte: innius, "Why does the average OEE over all my shifts not equal the total OEE", https://innius.zohodesk.eu/portal/en/kb/articles/why-does-the-average-oee-over-all-my-shifts-not-equal-the-total-oee.
- **Lacuna.** Não encontrei, em livro ou artigo de simulação, recomendação explícita para saídas de replicação **indefinidas** (zero peças, denominador zero). Os textos lidos assumem a saída sempre definida.

### Análise

- **[Estimativa] Os k valores continuam IID.** Os pares (Yⱼ, Dⱼ) são IID entre replicações, com Dⱼ = 1 quando o indicador existe. Condicionado ao vetor D, os Yⱼ com Dⱼ = 1 são independentes e têm a lei de Y | D = 1. Logo, dado k ≥ 2, a média e o IC t são válidos **para E[Y | D = 1]**, com a mesma ressalva de normalidade da seção 2. Não há viés **para esse estimando**.
- **[Estimativa] O problema é o estimando.** E[Y | D = 1] não é "o lead time de uma peça". A seleção é informativa: no turno, só entram as replicações em que alguma peça saiu, e dentro delas só as peças que saíram. Isso favorece os turnos "sortudos" e as peças rápidas, um viés de sobrevivência que se soma ao corte do turno já documentado em `simulation.md`.
- **[Estimativa] Há três estimandos diferentes para um indicador de razão A/B** (lead time = tempo total das saídas / saídas; P = ciclo ideal × terminadas / tempo operando; Q = boas / terminadas):
  1. **média condicional** E[A/B | B > 0], a decisão atual;
  2. **razão agregada** E[A]/E[B], estimada por ΣAⱼ/ΣBⱼ sobre as N replicações (as com B = 0 entram com zero nas duas somas);
  3. E[A/B] incondicional, que não existe quando P(B = 0) > 0.
- **[Estimativa] Exemplo.** Replicação 1 com 1 saída de lead time 100 e replicação 2 com 50 saídas de média 20. A média das médias dá 60. A razão agregada dá (100 + 1000)/51 ≈ 21,6. A segunda é o lead time médio **por peça**, e a primeira pesa igual um turno com 1 peça e um com 50.
- **[Estimativa] Coerência com Little e com o OEE.** A razão agregada é a que fecha WIP = vazão × lead time com as somas do experimento, e é a forma de agregação de OEE da indústria (innius). Com T igual em todas as replicações, a razão agregada de P equivale à média de Pⱼ ponderada pelo tempo operando. Ela fica definida sempre que **alguma** replicação operou.
- **[Estimativa] Inconsistência a evitar no OEE.** Numa replicação em que a estação passou o turno em reparo, D = 0 e OEE = 0 estão definidos e só P fica indefinido. Se D, P e Q forem médias sobre conjuntos diferentes de replicações (D sobre N, P sobre k), o produto D̄·P̄·Q̄ não é o OEE médio. O OEE médio deve ser a média dos OEEⱼ, todos definidos.
- **[Estimativa] O IC da razão agregada** sai do método delta de Haas, com o estimador de variância calculado sobre as N replicações. Usar t_{N−1} no lugar de z é prática comum, mas não tem fonte lida. Com Σ Bⱼ pequeno, por exemplo poucas peças no total, o IC delta é pouco confiável (Derumigny et al.), e então vale mostrar o valor sem IC.

### Conclusão para o Takt

A literatura **sustenta** a decisão como estatisticamente válida para o estimando condicional, desde que o "k de N" apareça sempre (ele é a estimativa de P(D = 1), e pode levar IC de Wilson; ver seção 4). Ela **refina** a decisão para indicadores de razão (lead time, P, Q). O mais recomendado é o estimador de razão agregado ΣA/ΣB sobre todas as N replicações, com IC pelo método delta (ou jackknife). Ele mede "por peça" ou "por hora operando", fecha Little e segue a agregação usual de OEE. A média condicional com "k de N" fica como leitura secundária ("num turno típico em que saiu alguma peça"). O OEE da estação deve ser a média dos OEEⱼ, que nunca é indefinido. Confiança: **média**, porque nenhuma fonte trata exatamente o caso indefinido e a recomendação é dedução a partir das fontes sobre razões.

---

## 2. IC t com n pequeno e S = 0

### O que a literatura diz

- **[Fato]** O IC é X̄(n) ± t_{n−1,1−α/2}·√(S²(n)/n). Ele é exato se os Xᵢ forem normais. Com n grande, a cobertura fica arbitrariamente próxima de 1 − α. "In practice, if the distribution of the X_i is reasonably symmetric, then the coverage probability will be close to 1−α (see pages 233–237 in Law 2015)." Fonte: Law (2023), acima.
- **[Fato]** Se a densidade de X "is highly asymmetric (as is typical of queueing simulations)", a cobertura pode ficar bem abaixo da nominal: "it is not unusual for confidence intervals that are supposed to have approximate 95% coverage to actually only have, say, 80% coverage". O t é usado "because the number r of replications is often small". Fonte: Nakayama (2008), acima.
- **[Fato]** Law & McComas pedem "at least three to five independent runs". Fonte: Law, A. M.; McComas, M. G. "Simulation of Manufacturing Systems". *Proc. 1997 WSC*, https://www.informs-sim.org/wsc97papers/0086.PDF (citado em `aquecimento-em-simulacao-didatica.md`). Robinson recomenda 5 a 10 replicações (Robinson, WSC 2002, idem).
- **[Fato secundário]** Com 0 eventos em n ensaios, o limite superior de 95% para a taxa é ≈ 3/n ("regra de três"). Fonte: Hanley, J. A.; Lippman-Hand, A. "If nothing goes wrong, is everything all right? Interpreting zero numerators". *JAMA* 249(13):1743–1745, 1983 (via citações, não lido).
- **Lacuna.** Nenhuma fonte lida trata do caso S = 0 nem recomenda o que fazer com n = 2 ou 3 além do mínimo de 3 a 5.

### Estimativas (cálculo próprio)

**[Estimativa]** Semiamplitude esperada em unidades de σ, igual a t_{n−1}·c₄(n)/√n, com c₄ o fator de viés de S:

| n | 2 | 3 | 5 | 10 | 30 |
|---|---|---|---|---|---|
| E[semiamplitude]/σ | 7,17 | 2,20 | 1,17 | 0,70 | 0,37 |

**[Estimativa]** Cobertura real do IC t de 95%, por Monte Carlo com 10⁵ repetições por célula (script Python descartável, semente fixa; erro padrão ≈ 0,001):

| Saída por replicação | n = 2 | 3 | 5 | 10 | 30 |
|---|---|---|---|---|---|
| Normal | 0,951 | 0,951 | 0,951 | 0,949 | 0,951 |
| Exponencial | 0,911 | 0,886 | 0,883 | 0,901 | 0,928 |
| Lognormal(0,1) | 0,894 | 0,838 | 0,820 | 0,840 | 0,882 |
| Bernoulli(0,1) | 0,180 | 0,270 | 0,407 | 0,651 | 0,955 |
| Bernoulli: fração com S = 0 | 0,82 | 0,73 | 0,59 | 0,35 | 0,04 |

- **[Estimativa]** S = 0 tem dois sentidos. Se a saída é determinística (nenhuma entrada aleatória a afeta), Var = 0 e o IC [x̄, x̄] é exato. Se a saída é discreta e rara (refugo, um gargalo que sempre vence, P de poucas peças), S = 0 aparece por acaso, e o IC de largura zero é falso. Na tabela, com p = 0,1 e n = 5, isso acontece em 59% das vezes, e a cobertura cai para 41%.
- **[Palpite]** As saídas contínuas do Takt são médias de muitos eventos dentro do turno (vazão, WIP médio, lead time médio), então tendem à normal pelo TLC e devem cobrir perto de 95% já com N = 5. O risco fica nas saídas de contagem baixa e nos indicadores com k pequeno.

### Conclusão para o Takt

A literatura **sustenta** o IC t de Law com N ≥ 5 (o mínimo do produto já atende Law & McComas e Robinson). Ela **refina** dois pontos:
1. **S = 0** deve ser rotulado: "sem variação entre replicações" quando o modelo não tem aleatoriedade que afete o indicador. Para contagens e proporções, o IC deve ser de proporção (Wilson; seção 4), nunca X̄ ± 0.
2. **k = 2 ou 3** (só ocorre nos indicadores "k de N"): calcular o IC é legítimo, porque é exato sob normalidade, mas ele é muito largo (7σ com k = 2) e cobre mal com saídas assimétricas. O mais recomendado é mostrá-lo com o selo "poucas replicações" quando k < 5, alinhado ao mínimo de 5 do produto.

Confiança: **alta** para o IC e o rótulo de S = 0. **Média** para o corte em 5, que é uma escolha de produto apoiada nas regras de bolso.

---

## 3. Quantil t exato para ν = 1 a 99

### Fórmulas (lidas no fac-símile)

- **[Fato]** Abramowitz, M.; Stegun, I. A. *Handbook of Mathematical Functions*. NBS Applied Mathematics Series 55, 10ª tiragem (1972), seção 26.7, **p. 948**. Fac-símile: https://personal.math.ubc.ca/~cbm/aands/page_948.htm (imagem `page_948.jpg`).
  - **26.7.1:** A(t|ν) = P{|X/√(χ²/ν)| ≤ t} = [√ν·B(½, ν/2)]⁻¹ ∫₋ₜᵗ (1 + x²/ν)^{−(ν+1)/2} dx = 1 − I_x(ν/2, ½), com x = ν/(ν + t²), para 0 ≤ t < ∞.
  - **Série**, com θ = arctan(t/√ν):
  - **26.7.3** (ν > 1 e ímpar): A(t|ν) = (2/π){θ + sin θ [cos θ + (2/3) cos³θ + … + (2·4···(ν−3))/(1·3···(ν−2)) cos^{ν−2}θ]}.
  - **26.7.3** (ν = 1): A(t|1) = 2θ/π.
  - **26.7.4** (ν par): A(t|ν) = sin θ {1 + (1/2) cos²θ + (1·3)/(2·4) cos⁴θ + … + (1·3·5···(ν−3))/(2·4·6···(ν−2)) cos^{ν−2}θ}.
  - 26.7.1, 26.7.3 e 26.7.4 levam asterisco, que remete à p. II. Lá, o "Errata Notice" diz que os erros da tiragem original (jun. 1964) "have been corrected in the reprinted editions. These corrections are marked with an asterisk". A cópia lida já traz as fórmulas corrigidas. Fonte: https://personal.math.ubc.ca/~cbm/aands/page_II.jpg.
  - **26.7.5** (p. 949): expansão assintótica do inverso, tₚ ~ xₚ + g₁/ν + g₂/ν² + …, com g₁(x) = (x³ + x)/4, g₂(x) = (5x⁵ + 16x³ + 3x)/96, g₃(x) = (3x⁷ + 19x⁵ + 17x³ − 15x)/384, para A(tₚ|ν) = 1 − 2p e Q(xₚ) = p. Serve como conferência grosseira para ν grande.
- **[Fato]** Hill, G. W. "Algorithm 395: Student's t-distribution". *Communications of the ACM* 13(10):617–619, 1970. E "Algorithm 396: Student's t-quantiles", idem, 619–620. Comentários em El Lozy, *ACM TOMS* 5:238–239, 1979 (referências conferidas em listagens; artigos não lidos). Na tradução de A. Miller do Algoritmo 396 (https://jblevins.org/mirror/amiller/cacm396.f90), com p **bicaudal**, os ramos exatos são:
  - ν = 2: t = √(2/(p(2 − p)) − 2);
  - ν = 1: t = cos(pπ/2)/sin(pπ/2).
- **[Estimativa]** As formas que o pedido propõe conferem. Com p unicaudal = 0,975 (bicaudal 0,05):
  - ν = 1: t = tan(π(p − ½)) = cot(0,025π) = 12,7062047361747…;
  - ν = 2: t = (2p − 1)/√(2p(1 − p)) = 0,95/√0,04875 = 4,30265272974946…
  - Ambas coincidem com os ramos de Hill.
- **Lacuna.** Não consultei a DLMF nesta sessão. A ligação com a beta incompleta vem de A&S 26.7.1.

### Como implementar com `decimal` (verificado)

- **[Estimativa]** Não é preciso calcular sin e cos. Com θ = arctan(t/√ν):
  - cos²θ = ν/(ν + t²);
  - sin θ = t/√(ν + t²);
  - cos θ = √(cos²θ).
- Para ν par, A(t|ν) é **algébrica** em t: só raiz quadrada, sem π nem arctan.
- Para ν ímpar, é preciso arctan(t/√ν) e π. O arctan sai por série de Taylor após redução x ← x/(1 + √(1 + x²)), repetida até |x| < 0,01, multiplicando por 2 a cada passo. O π sai por Machin: 16·arctan(1/5) − 4·arctan(1/239).
- Os coeficientes são gerados por recorrência:
  - par: c₀ = 1, c_k = c_{k−1}·(2k−1)/(2k)·cos²θ, para k = 1…ν/2 − 1;
  - ímpar: c₀ = cos θ, c_k = c_{k−1}·(2k)/(2k+1)·cos²θ, para k = 1…(ν−3)/2.
- O quantil t₀,₉₇₅,ν é a raiz de A(t|ν) = 0,95, achada por bisseção em [0, 100] (220 iterações com 60 dígitos). Depois, arredondar ao double mais próximo (17 algarismos significativos).
- **[Estimativa] Conferência independente.** Calculei 1 − I_x(ν/2, ½) em ponto flutuante, por fração contínua de Lentz, em cada quantil obtido. O desvio máximo de 0,95 em ν = 1…99 foi 2,0×10⁻¹⁵.

| ν | t₀,₉₇₅,ν (cálculo próprio, 20 dígitos) | NIST/SEMATECH (3 casas) |
|---|---|---|
| 1 | 12,706204736174704646 | 12,706 |
| 2 | 4,3026527297494638523 | 4,303 |
| 3 | 3,1824463052837095927 | 3,182 |
| 4 | 2,7764451051977943578 | 2,776 |
| 5 | 2,5705818356363155147 | 2,571 |
| 9 | 2,2621571627982055426 | 2,262 |
| 10 | 2,2281388519862747484 | 2,228 |
| 19 | 2,0930240544083097692 | 2,093 |
| 20 | 2,0859634472658648427 | 2,086 |
| 29 | 2,0452296421327042982 | 2,045 |
| 30 | 2,0422724563012383100 | 2,042 |
| 49 | 2,0095752371292396723 | 2,010 |
| 50 | 2,0085591121007611055 | 2,009 |
| 99 | 1,9842169515864174951 | 1,984 |

- **[Fato]** Valores da coluna 0,975 ("probability less than the critical value") da tabela do NIST/SEMATECH e-Handbook of Statistical Methods, seção 1.3.6.7.2, "Critical Values of the Student's t Distribution", com 3 casas: https://www.itl.nist.gov/div898/handbook/eda/section3/eda3672.htm. Todos batem com o cálculo após o arredondamento.

### Conclusão para o Takt

A literatura **sustenta** o plano. A&S 26.7.3/26.7.4 (p. 948, já corrigidas) dão a CDF exata para ν inteiro, e os casos ν = 1 e 2 têm forma fechada confirmada por Hill (1970). O mais recomendado é gerar a tabela de 99 constantes uma vez, com `decimal` e as fórmulas acima, e testá-la contra três referências:
1. as formas fechadas de ν = 1 e 2, com igualdade de double;
2. a tabela NIST, com 3 casas;
3. a beta incompleta (26.7.1) como verificação cruzada.

Confiança: **alta**.

---

## 4. Incerteza do gargalo entre replicações

**Decisão em revisão.** O gargalo é a maior média de fração ativa (ocupada + em reparo) entre replicações, com empate para a primeira estação. O resultado informa em quantas replicações cada estação foi gargalo.

### O que a literatura diz

- **[Fato]** Roser, Nakano & Tanaka criticam o método da porcentagem ativa (workload): como várias máquinas podem ter porcentagens parecidas, "it often cannot be said with confidence which entity is the bottleneck". No exemplo, mostram a porcentagem ativa com IC de 95% ("calculated using a delta method"). M2 e M4 têm ICs que se sobrepõem, e "a more detailed hypothesis test reveals that while M4 is probably the bottleneck, there is a not negligible 13.4% chance that M2 might be the bottleneck". O critério que propõem é a maior **duração média do período ativo**. Fonte: Roser, C.; Nakano, M.; Tanaka, M. "A Practical Bottleneck Detection Method". *Proc. 2001 WSC*, pp. 949–953, preprint em https://www.allaboutlean.com/wp-content/uploads/2014/05/2001_Roser_WSC-A-Practical-Bottleneck-Detection-Method_Preprint.pdf.
- **[Fato]** O artigo de 2002 define "bottleneck probabilities": a porcentagem do tempo em que cada máquina é gargalo único ou parte de um gargalo que muda, ambas **dentro da corrida**. Ele mostra essas probabilidades "including 95% Confidence Interval on Total". No flow shop, máquinas de mesma utilização (80%) têm probabilidades de gargalo diferentes, o que "implies that the utilization is not always a suitable measurement to detect the bottleneck". O artigo cita a medida de "shiftiness" de Lawrence & Buss, que vai de 0 (gargalo único) a 1 (todas igualmente prováveis). Fonte: Roser, C.; Nakano, M.; Tanaka, M. "Shifting Bottleneck Detection". *Proc. 2002 WSC*, pp. 1079–1086, https://www.informs-sim.org/wsc02papers/145.pdf.
- **[Fato]** Lawrence & Buss definem "the bottleneck probability for each work center as the long-run proportion of time a given work center has more jobs in its queue than any other". Calculam essas probabilidades de forma exata numa rede de Jackson e propõem uma medida escalar de "shiftiness". Fonte: Lawrence, S. R.; Buss, A. H. "Shifting Production Bottlenecks: Causes, Cures, and Conundrums". *Production and Operations Management* 3(1):21–37, 1994 (só a p. 21), https://leeds-faculty.colorado.edu/lawrencs/Research/PubPapers/Shifting%20Bottlenecks.pdf.
- **[Fato]** A literatura de seleção distingue dois objetivos:
  - "find the normal population with the largest mean", por exemplo o leiaute que maximiza a receita **esperada**;
  - "select the system that is most likely to have the largest actual profit (instead of the largest expected profit)". Esse é o problema da célula multinomial mais provável, resolvido pelo procedimento BEM (Bechhofer, Elmaghraby & Morse, *Ann. Math. Stat.* 30:102–119, 1959), que dá o número de replicações para uma probabilidade de seleção correta.
  
  Fonte: Goldsman, D.; Kim, S.-H.; Nelson, B. L. "Statistical Selection of the Best System". *Proc. 2005 WSC*, pp. 178–187, https://www.informs-sim.org/wsc05papers/018.pdf.
- **[Fato]** Para comparar duas configurações, Law usa as diferenças pareadas Zⱼ = X₁ⱼ − X₂ⱼ por replicação e o mesmo IC t sobre os Zⱼ (Law 2023, seção 6).
- **[Fato]** Para uma proporção binomial, "we recommend the Wilson interval or the equal-tailed Jeffreys prior interval for small n and the interval suggested in Agresti and Coull for larger n" (o corte do artigo é n ≤ 40). Fonte: Brown, L. D.; Cai, T. T.; DasGupta, A. "Interval Estimation for a Binomial Proportion". *Statistical Science* 16(2):101–133, 2001 (resumo, via https://asaip.psu.edu/?p=677).
- **[Fato]** Trabalho recente da mesma linha: Roser, C.; Subramaniyan, M.; Skoogh, A.; Johansson, B. "An Enhanced Data-Driven Algorithm for Shifting Bottleneck Detection". APMS 2021, Springer (preprint: https://research.chalmers.se/publication/526180/file/526180_Fulltext.pdf). O artigo melhora o algoritmo do período ativo, que é "difficult to program", com uma versão matricial.
- **Não lido.** Roser & Nakano (APMS 2015, comparação quantitativa de métodos) e a revisão sistemática de Skoogh, Thürer, Subramaniyan, Matta e Roser (2023): o PDF não pôde ser extraído e o HAL bloqueou o acesso automático. Li, Chang & Ni (2009, *IJPR*, detecção de gargalo por dados) também não foi lido. Não encontrei trabalho que proponha IC sobre a **identificação** do gargalo entre replicações, além do IC sobre a métrica e do teste de hipótese de Roser (2001).

### Análise

- **[Estimativa]** "Maior média" e "mais frequente" respondem a perguntas diferentes, e as duas têm respaldo (Goldsman et al. 2005). A maior média de fração ativa estima argmax E[fração ativa], ou seja, onde a capacidade falta **em média**. A mais frequente estima a estação com maior chance de ser o gargalo **num turno**. As duas costumam coincidir, mas podem divergir: uma estação com falhas raras e longas pode ter a maior média sem vencer a maioria dos turnos. Para a decisão "onde investir capacidade", a média é o critério mais alinhado ao uso de Roser (que compara médias com IC) e ao objetivo "largest mean".
- **[Estimativa]** A contagem "m3 em 27 de 30" é uma estimativa de proporção. Com Wilson de 95%:

| Contagem | IC de Wilson de 95% |
|---|---|
| 27/30 | [0,744; 0,965] |
| 15/30 | [0,332; 0,668] |
| 30/30 | [0,886; 1] |
| 5/5 | [0,566; 1] |
| 3/5 | [0,231; 0,882] |

  Os ICs por estação são marginais: a contagem é multinomial, e os ICs não têm cobertura conjunta. O IC t sobre a indicadora (Nakayama) falha aqui pelo mesmo motivo da seção 2: com 30/30, S = 0.
- **[Estimativa]** Como todas as estações vêm da mesma replicação, a diferença de fração ativa entre a 1ª e a 2ª estação forma pares naturais. Um IC t pareado sobre essas diferenças (Law 2023, seção 6) diz se a liderança é estatisticamente clara. Esse é o análogo direto do teste de Roser (2001), e é mais informativo que a contagem quando as médias estão próximas.
- **[Palpite]** A contagem por replicação ainda esconde o gargalo que muda **dentro** do turno (Roser 2002). O período ativo é a evolução natural, e os mesmos contadores de estado servem.

### Conclusão para o Takt

A literatura **sustenta** a maior média como critério principal ("largest mean") e a contagem como medida complementar ("most probable"). Ela **refina** a exibição:
1. a contagem deve vir com IC de Wilson (recomendado por Brown et al. para n ≤ 40; para N até 100, Wilson e Agresti–Coull dão quase o mesmo);
2. o resultado deve trazer o IC pareado da diferença entre as duas primeiras estações;
3. quando esse IC contém 0, o resultado deve dizer "gargalo não distinguível entre m2 e m3", em vez de impor o desempate silencioso pela primeira estação. O desempate só se justifica com médias exatamente iguais.

Confiança: **média-alta** no critério e no Wilson. **Média** no IC pareado como aviso, que é dedução minha a partir de Law e de Roser.

---

## 5. Limiar de aviso no modo turno

**Decisão em revisão.** No modo turno, se a utilização média do gargalo passar de 0,85, o resultado avisa que o turno mede sobretudo o enchimento da linha e sugere o regime estável.

### O que a literatura diz

- **[Fato]** "Since the initial conditions for a terminating simulation generally affect the desired measures of performance, these conditions should be representative of those for the actual system." No exemplo da fábrica que abre 8 h por dia, analisada em regime estável, Law usa aquecimento de 15 dias e replicações de 115 dias (números lidos em extração truncada). Fonte: Law (2023).
- **[Fato]** Whitt diz que "simulation efficiency increases ... as the relaxation time (the time required to reach steady state; see Keilson (1979)) decreases". Para M/M/1 começando vazia, com μ = 1, o viés assintótico da média é ρ/(1−ρ)³ (Abate & Whitt 1987), e "for large t, the relative bias ... is approximately 1/((1 − ρ)² t)". Fonte: Whitt, W. "Simulation Run Length Planning". *Proc. 1989 WSC*, https://www.columbia.edu/~ww2040/planning.pdf.
- **[Fato]** Para ρ = 0,9, o viés relativo partindo do vazio é "about 100/t". No limite de tráfego pesado, o tempo é dividido por (1 − ρ)², o que fixa a escala do transiente. Para GI/GI/s, o limite vale com drift a = −s e variância b = s(c_a² + c_s²), em que c_a² e c_s² são os quadrados dos coeficientes de variação da chegada e do serviço. As aproximações são E[Q] ≈ b/(2|a|(1−ρ)) e viés assintótico β̄ ≈ b²/(4|a|³(1−ρ)³). Essas fórmulas "agree with the limits of the M/M/1 formulas as ρ ↑ 1". Fonte: Whitt, W. "Analysis for the Design of Simulation Experiments", cap. 13 de Henderson, S. G.; Nelson, B. L. (eds.), *Handbooks in OR & MS*, v. 13: *Simulation*, Elsevier, 2006 (versão de 2005), https://www.columbia.edu/~ww2040/designPaper.pdf.
- **[Fato]** Whitt, W. "Planning Queueing Simulations". *Management Science* 35(11):1341–1366, 1989, é a versão longa. Não a li. O conteúdo acima vem dos dois textos lidos, que a citam.
- **[Fato secundário]** Cohen (1982), para M/M/1, dá o tempo de relaxação τ = 1/(μ(1 − √ρ)²). Odoni & Roth (1983), para G/G/1, propõem uma aproximação que na M/M/1 vale τ = 2/(2,8μ(1 − √ρ)²). Fonte: Chong, L.; Osorio, C. "A Simulation-Based Optimization Algorithm for Dynamic Large-Scale Urban Transportation Problems". *Transportation Science* 52(3):637–656, 2018, https://web.mit.edu/osorioc/www/papers/choOso15dynSO.pdf. Os originais são Cohen, J. W., *The Single Server Queue*, North-Holland, 1982, e Odoni, A. R.; Roth, E., *Operations Research* 31(3):432–455, 1983, ambos não lidos. A forma geral "(c_a² + c_s²)/(2,8μ(1 − √ρ)²)" é a que eu lembrava, mas não confirmei no original.
- **[Estimativa]** A forma (1 + √ρ)²/(μ(1 − √ρ)²) citada no pedido **não** aparece nas fontes. A identidade correta é 1/(μ(1 − √ρ)²) = (1 + √ρ)²/(μ(1 − ρ)²). A versão do pedido parece trocar (1 − ρ)² por (1 − √ρ)² no denominador.
- **[Fato]** Regras de duração já levantadas no projeto: corrida de pelo menos 4× o aquecimento (Robinson 2002) e o critério do MSER-5 de truncamento na primeira metade (Hoad & Robinson 2011). Ver `notes/aquecimento/metodos_de_aquecimento.md`.

### Estimativas (cálculo próprio)

- **[Estimativa] Viés relativo do WIP médio no turno.** Para uma estação GI/G/1 com fator de variabilidade a = c_a² + c_s², combinando as fórmulas de tráfego pesado de Whitt com s = 1, o viés relativo da média temporal num turno de T tempos médios de serviço, partindo do vazio, é:

  **viés relativo ≈ a / (2(1 − ρ)² T)**

  Na M/M/1 (a = 2), isso reduz a 1/((1 − ρ)² T), a fórmula de Whitt. Com ρ = 0,8 e T = 480, dá 5,2%, igual ao valor exato calculado antes no projeto (3,79 contra 4).
- **[Estimativa] Limiar implícito.** Exigindo viés relativo ≤ ε, o aviso deveria disparar quando ρ > ρ* = 1 − √(a/(2εT)). Com T = 28.800 s / ciclo do gargalo:

| Ciclo (s) | T | ρ*, a = 2, ε = 10% | ρ*, a = 1, ε = 10% | ρ*, a = 2, ε = 5% |
|---|---|---|---|---|
| 300 | 96 | 0,677 | 0,772 | 0,544 |
| 120 | 240 | 0,796 | 0,856 | 0,711 |
| 60 | 480 | **0,856** | 0,898 | 0,796 |
| 30 | 960 | 0,898 | 0,928 | 0,856 |

- **[Estimativa]** O 0,85 atual é o limiar de 10% de viés para um único caso: variabilidade exponencial (a = 2) e ciclo de 60 s num turno de 8 h. Com ciclo de 2 min, o mesmo viés aparece já em ρ ≈ 0,80. Com ciclo de 30 s, ele só aparece em ρ ≈ 0,90.
- **[Estimativa]** Em termos de relaxação (Cohen), com T = 480: em ρ = 0,85, τ ≈ 164 e T/τ ≈ 2,9; em ρ = 0,9, τ ≈ 380 e T/τ ≈ 1,3; em ρ = 0,8, T/τ ≈ 5,4. Pela regra de 4× de Robinson, o turno sai do transiente quando T ≳ 4τ, o que dá ρ ≈ 0,8 para ciclo de 60 s. É um critério um pouco mais severo que o de 10% de viés.
- **[Palpite]** Com falhas, a carga que governa a fila é a do tempo efetivo de processo, de média t₀/A em Hopp & Spearman (*Factory Physics*, cap. 8, não conferido nesta sessão). Ela corresponde à fração **ativa** (ocupada + em reparo), não só à ocupada. Usar só a ocupada subestima ρ justamente nas estações com falha, que são as que a seção 4 aponta como gargalo. As falhas também elevam c_s² efetivo e, com ele, a.
- **[Palpite]** As fórmulas valem para uma estação com fila ilimitada e tráfego pesado. Numa linha com buffers finitos, o bloqueio limita a fila e o viés. Já linhas com tempos quase determinísticos (a < 1) têm transiente menor. A fórmula serve para ordem de grandeza, não como valor exato.

### Conclusão para o Takt

A literatura **sustenta** a ideia do aviso e a direção do efeito: o transiente cresce como (1 − ρ)⁻², e um turno começando vazio subestima filas, WIP e lead time. Ela **refina** o limiar. Um 0,85 fixo só é calibrado para ciclo de 60 s e variabilidade exponencial.

O mais recomendado, em ordem:
1. **Medir o próprio transiente.** O motor já devolve a série de WIP por minuto (ADR-0015). Aplicar o MSER-5 à média entre replicações dessa série e avisar quando o corte sugerido passar de T/4 (Robinson) ou cair na segunda metade (falha do MSER-5). Isso dispensa hipóteses de fila.
2. **Se o aviso tiver de ser por fórmula,** disparar quando a/(2(1 − ρ)²T) > 0,10, com:
   - ρ = fração ativa média do gargalo;
   - T = duração do turno / ciclo médio efetivo do gargalo;
   - a = c_a² + c_s² estimado das distribuições da planta, ou 2 por padrão, que é conservador.
3. **Manter 0,85** apenas como padrão rotulado como estimativa para ciclo de cerca de 1 min.

Confiança: **alta** na escala (1 − ρ)⁻² e na fórmula da M/M/1. **Média** na extensão para GI/G/1 e para linhas, que é aproximação de tráfego pesado. **Média** na regra MSER-5 aplicada ao turno, que é uma adaptação minha de regras publicadas para regime estável.

---

## Resumo das conclusões

| # | Recomendação | Confiança |
|---|---|---|
| 1 | Média condicional com "k de N" é válida para E[Y \| definido]: os k valores são IID. Para lead time, P e Q, preferir a razão agregada ΣA/ΣB sobre as N replicações, com IC delta ou jackknife (Haas), que é "por peça" e fecha Little. O OEE da estação deve ser a média dos OEEⱼ, sempre definidos. | Média |
| 2 | IC t de Law com N ≥ 5 está correto. Rotular S = 0 ("sem variação") e usar IC de proporção para contagens. Com k < 5, mostrar o IC com o selo "poucas replicações". | Alta (média no corte 5) |
| 3 | A&S 26.7.3/26.7.4 (p. 948, corrigidas) com cos²θ = ν/(ν+t²) e sin θ = t/√(ν+t²). Formas fechadas de ν = 1 e 2 confirmadas por Hill (1970). Tabela gerada com `decimal` batendo com NIST e com a beta incompleta (erro ≤ 2×10⁻¹⁵). | Alta |
| 4 | Gargalo pela maior média é o critério certo ("largest mean"), e a contagem é o complemento ("most probable"). Acrescentar IC de Wilson na contagem e IC pareado da diferença entre as duas primeiras estações, dizendo "não distinguível" quando esse IC contém 0. | Média-alta |
| 5 | O aviso tem respaldo, mas o 0,85 fixo só vale para ciclo de cerca de 60 s com variabilidade exponencial. Preferir MSER-5 na série de WIP do turno (corte > T/4) ou a fórmula a/(2(1−ρ)²T) > 0,10, com ρ = fração ativa. | Alta na escala, média no critério |
