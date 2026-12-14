# Estatística e testes do modo "continuar do turno anterior"

Notas de pesquisa (2026-12-04). Escopo: de que estado parte cada replicação de uma execução que continua de outra; o que cada desenho estima e se o IC t de 95% entre replicações continua válido; encadear turnos (gerador continuado ou subfluxo novo) e números aleatórios comuns (NAC); como contar o lead time das peças herdadas e a lei de Little com WIP inicial; casos de teste com resposta conhecida. Não refaz a pesquisa de terminante × regime estável (`notes/aquecimento/terminante_vs_regime_estavel.md`) nem a do corte do aquecimento (`notes/regime-estavel/`).

Legenda: **[Fato]** fonte lida nesta sessão (URL ao lado); **[Fato secundário]** só trecho de busca, resumo ou alguém citando a primária (inclui notas anteriores do projeto); **[Estimativa]** inferência ou cálculo meu, com o método; **[Palpite]** opinião de projeto ou extrapolação fraca.

Fontes primárias lidas nesta sessão (texto extraído do PDF, salvo indicação):
- Law, A. M. (2015). *Simulation Modeling and Analysis*, 5ª ed., McGraw-Hill. Cap. 9 (§9.1–9.6), §3.4.1, §7.3, §11.2. Cópia hospedada em servidor universitário: https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf (páginas citadas são as do livro).
- Kelton, W. D.; Sadowski, R. P.; Zupick, N. B. (2014). *Simulation with Arena*, 6ª ed. Cap. 4, 5, 6, 7, 12. Cópia de curso: https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf
- Glynn, P. W. (1988). "A Non-Rectangular Sampling Plan for Estimating Steady-State Means". *Transactions of the 6th Army Conference on Applied Mathematics and Computing*, p. 965–978 — https://web.stanford.edu/~glynn/papers/1988/G88b.pdf (digitalização sem camada de texto; extraí as imagens CCITT com pdf.js e li as p. 965–976 como imagem).
- Little, J. D. C. (2011). "Little's Law as Viewed on Its 50th Anniversary". *Operations Research* 59(3):536–549 — https://people.cs.umass.edu/~emery/classes/cmpsci691st/readings/OS/Littles-Law-50-Years-Later.pdf
- Kim, S.-H.; Whitt, W. (2013). "Statistical Analysis with Little's Law". *Operations Research* 61(4):1030–1045 — https://www.columbia.edu/~ww2040/LL_OR.pdf
- Parthasarathy, P. R. (1987). "A transient solution to an M/M/1 queue: a simple approach". *Adv. Appl. Prob.* 19:997–998 — https://www.cambridge.org/core/services/aop-cambridge-core/content/view/36AE580FA8FC26055274E8597D712A20/S0001867800017547a.pdf/a-transient-solution-to-an-mm1-queue-a-simple-approach.pdf
- Kaczynski, W. H.; Leemis, L. M.; Drew, J. H. (2012). "Transient Queueing Analysis". *INFORMS J. Computing* 24(1):10–28 — https://www.math.wm.edu/~leemis/2012informsjocb.pdf (lidos §1 e a revisão de literatura).
- MathWorks, Simulink, "Specify Initial State for Simulation" (operating point) — https://www.mathworks.com/help/simulink/ug/initial-state-operating-point-resume-simulation.html
- MathWorks, SimEvents, "Save SimEvents Simulation Operating Point" — https://www.mathworks.com/help/simevents/ug/save-simevents-simulation-operating-point.html

Não consegui ler: a ajuda do AnyLogic (Cloudflare devolve 403/desafio); L'Ecuyer, Simard, Chen & Kelton (2002), "An Object-Oriented Random-Number Package with Many Long Streams and Substreams" (servidor da Univ. de Montréal bloqueia robôs); Kelton (1989), "Random Initialization Methods in Simulation" (*IIE Transactions*, paywall); Abate & Whitt (1988, 1989) sobre a M/M/1 transiente; Kelton & Law (1985).

Cálculos próprios (todos **[Estimativa]**), em Python com `python3 -I`, numa pasta temporária fora do repositório:
- **C1** M/M/1 transiente por uniformização (taxa Λ = λ + μ = 1,8; cadeia truncada em 400 estados; termos de Poisson até n = 2.400 para Λt = 864). Distribuição p(t) = Σₙ Poisson(n; Λt)·p₀Pⁿ; integrais ∫₀ᵗ p(s) ds = (1/Λ) Σₙ P(N(Λt) > n)·p₀Pⁿ; condicionais em L(0) = k pela forma regressiva (Pⁿ f). Conferência: E[L̄] do turno que parte vazio = 3,7918, contra 4 − 100/480 = 3,7917 pelo viés assintótico ρ/(1−ρ)³ = 100 de Abate & Whitt citado por Whitt (1989) (nota `notes/regime-estavel/testes-em-regime.md`).
- **C2** Monte Carlo da M/M/1 FIFO (λ = 0,8; μ = 1), com fluxos separados para chegadas e serviços: cobertura do IC t em 400 experimentos de N = 30; 40.000 replicações para gerador continuado × subfluxo reaproveitado; 20.000 para lead time e Little; 20.000 por estado inicial k; 8.000 pares para NAC. As médias do Monte Carlo batem com C1 dentro de 1 erro-padrão.
- **C3** Linha determinística (fonte 70 s, estação A 50 s, estação B 55 s) calculada exatamente com frações, turno a turno.

Convenção de unidades no caso M/M/1: **1 unidade = 60 s** (serviço médio 60 s, chegada média 75 s ⇒ λ = 0,8, μ = 1, ρ = 0,8). Turno de 8 h = 480 unidades.

## 1. Que pergunta cada desenho responde

### Takeaway
Law classifica explicitamente a fábrica que carrega WIP de um dia para o outro como **não terminante**; o que se estima turno a turno é um "parâmetro de ciclo em regime estável" (steady-state cycle parameter), tratado com as mesmas técnicas do regime estável aplicadas à série de turnos. Dos três desenhos: **(a)** replicação i continua da replicação i, que dá N saídas IID e IC válido para "o turno seguinte a uma execução anterior desse tipo" (e, encadeando, converge para o parâmetro de ciclo); **(b)** todas as replicações partem de um único estado salvo, que dá IC válido **só condicional a esse estado**; para o "turno típico" o IC subestima a variância (falta o termo Var(E[X | estado])) e o centro é enviesado. É o plano "não retangular" de Glynn (1988). **(c)** sortear estados entre os N salvos dá IID condicional ao conjunto sorteável, ignorando a incerteza de ter só N estados. Na M/M/1 com ρ = 0,8, (a) cobriu o alvo em 92,2% dos experimentos e (b) em 81,5% (C2).

### Cited Findings
- **[Fato]** Law, Example 9.7: "Consider a manufacturing company that operates 16 hours a day (two shifts) with work in process carrying over from one day to the next. Would this qualify as a terminating simulation with E = {16 hours of simulated time have elapsed}? No, since this manufacturing operation is essentially a continuous process, with the ending conditions for one day being the initial conditions for the next day." — [Law 2015, p. 495](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** Definição de parâmetro de ciclo: "Suppose that we divide the time axis into equal-length, contiguous time intervals called cycles. (For example, in a manufacturing system a cycle might be an 8-hour shift.) Let Y_i^C be a random variable defined on the ith cycle [...]. Suppose that the process Y_1^C, Y_2^C, . . . has a steady-state distribution F^C and that Y^C ~ F^C. Then a measure of performance is said to be a steady-state cycle parameter if it is a characteristic of Y^C such as the mean ν_C = E(Y^C). Thus, a steady-state cycle parameter is just a steady-state parameter of the appropriate cycle process" — [Law 2015, p. 496](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** §9.6: "estimating a steady-state cycle parameter is just a special case of estimating a steady-state parameter, so all of the techniques of Sec. 9.5 apply, except to the cycle random variables Y_i^C's rather than to the original Y_i's. For example, we could use Welch's method to identify a warmup period and then apply the replication/deletion approach". No Example 9.33 (fábrica com almoço de meia hora em cada turno de 8 h), 10 replicações de 20 turnos e aquecimento de l = 5 turnos — [Law 2015, p. 542–545](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** Example 9.9: com produção 16 h/dia e perda desprezível na troca de turno, "This system could be simulated by 'pasting together' 16-hour days, thus ignoring the system idle time at the end of each day and on the weekend" — [Law 2015, p. 495](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** Base do IID em simulação terminante: "Since different runs use independent random numbers and the same initialization rule, this implies that comparable random variables from the different runs are IID" (p. 494); §9.4: replicações "begun with the 'same' initial conditions", "independence of replications is accomplished by using different random numbers for each replication" (p. 497) — [Law 2015](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** Estado inicial sorteado: no exemplo do banco ao meio-dia, sorteia-se o número de clientes de uma distribuição empírica {p̂ᵢ}; "If more than one simulation run from noon to 1 p.m. is desired, then a different sample from {p̂ᵢ} is drawn for each run. The X_j's that result from these runs are still IID, since the initial conditions for each run are chosen independently from the same distribution." Os clientes em serviço ao meio-dia são tratados como começando o serviço do zero, "an approximation to the actual situation" — [Law 2015, §9.4.3, p. 510–511](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** O estado inicial muda a velocidade de convergência: na M/M/1 com ρ = 0,9, "the convergence of E(D_i) to d is, surprisingly, much faster for s = 15 than for s = 0" (Example 9.2). E iniciar com a distribuição estacionária elimina o transiente (Example 9.23) — [Law 2015, p. 492–493, 511](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** Law relata Kelton (1989): estimar a distribuição estacionária numa corrida piloto e "independently sampling from this estimated distribution in order to determine the initial conditions for each production run" reduziu a severidade e a duração do transiente; é mais difícil "where the state of the system has a multivariate distribution". E: "Glynn (1988) discusses a related method where a one-time pass through the 'transient period' is used to specify the starting conditions for subsequent replications" — [Law 2015, p. 523](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** Glynn (1988), plano não retangular: "employs one simulation of length s to generate an initial condition which is reasonably typical of the steady-state. This initial condition is then used to generate m conditionally independent replicates". A variância do estimador é (3.6) var Ỹ = (1/m)·E_μ v(X(s), t) + var_μ b(X(s), t), em que b(x, t) é a média condicional ao estado inicial x e v(x, t) a variância condicional. O segundo termo **não cai com m**. O plano tem MSE menor que o retangular "when the 'initial transient' decays slowly" — [Glynn 1988, p. 973–976](https://web.stanford.edu/~glynn/papers/1988/G88b.pdf)
- **[Fato]** Arena: com "Initialize System" desmarcado entre replicações, "the second [run starts] at the time the first completed [...] any technical support calls that were not returned will be carried over to the next day"; os autores dizem que "Ideally we would like to select either Option 3 or 4 since we'd like to carry all non-returned technical calls into the next day". Para IID terminante, "you need to make sure that both boxes are checked" — [Kelton et al. 2014, p. 255–256 e 280–281](https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf)
- **[Fato secundário]** AnyLogic: snapshots salvam o estado do modelo para restaurá-lo depois, e a documentação cita como uso rodar o aquecimento uma vez, salvar e recarregar o estado em todo cenário; o experimento "will be started from the time when the model state was saved"; o gerador "is not reinitialized between model replications" — trechos de busca de [Snapshots](https://anylogic.help/anylogic/running/snapshots.html), [Simulation experiment](https://anylogic.help/anylogic/experiments/simulation-experiment.html) e [Reproducible experiments](https://anylogic.help/anylogic/stochastic/reproducible.html) (páginas com 403)

### Inferences
- **[Estimativa]** O que cada desenho estima, com X = indicador do turno de continuação e S = estado de partida:
  - **(a) i ← i.** Os N estados salvos são IID (as replicações anteriores eram IID), e cada continuação usa números independentes, então os X_i são IID com média E[X] = E_S[E(X | S)], com S distribuído como "estado final de uma execução anterior desse tipo". O IC t é válido. Se a anterior foi um turno que partiu vazio, o alvo é "o 2º turno de uma linha que abriu vazia". Encadeando k vezes, o alvo tende ao parâmetro de ciclo de Law. Não é o "turno típico" de longo prazo enquanto o transiente não acabou.
  - **(b) um estado só (o da replicação 0 ou um escolhido).** Os X_i são IID **dado S = s**: o IC é válido para E(X | S = s). Para o alvo incondicional, Var(X) = E[Var(X | S)] + Var(E[X | S]) (decomposição de Glynn, 3.3/3.6). A variância amostral entre replicações estima só o primeiro termo, e o centro fica em E(X | s), não em E[X]. Com N grande, o IC encolhe em torno do valor errado.
  - **(c) sorteio entre os N salvos.** Com reposição, IID condicional ao conjunto {s₁..s_N} (como o {p̂ᵢ} de Law), mas o alvo passa a ser a média sobre a distribuição empírica dos N estados. A variância de ter só N estados fica de fora. Sem reposição e com N igual, é uma permutação de (a) e dá o mesmo resultado em distribuição.
- **[Estimativa]** M/M/1 com ρ = 0,8, continuação de 8 h a partir de turnos de 8 h que partiram vazios (C1, C2). Alvo de (a) para o WIP médio: 3,9999. Var total por replicação 1,83² ≈ 3,41 = E[Var(X | S)] 3,20 (Monte Carlo) + Var(E[X | S]) 0,218 (exato, C1). Cobertura do IC t de 95% com N = 30, em 400 experimentos (erro-padrão da cobertura ≈ 0,011): (a) 0,922; (b) 0,815 para o alvo incondicional e 0,922 para o condicional E(X | s). Os 0,922, e não 0,95, vêm da assimetria do WIP médio com N = 30, e não do desenho.
- **[Estimativa]** Perguntas que um usuário faria e o desenho que responde:
  1. "Como é o turno seguinte a este que acabei de rodar?" → (a).
  2. "E se a linha começar com *este* WIP específico?" → (b), declarado como condicional.
  3. "Como é um turno típico?" → (a) encadeado até a série por turno estabilizar (Law §9.6), ou o modo regime estável com ciclo de 1 turno.
- **[Palpite]** Para um produto didático, (a) é o padrão defensável. (b) só com o rótulo "a partir do estado da replicação r", porque o IC estreito passa falsa precisão sobre o "turno típico".

## 2. Encadear turnos: gerador continuado, subfluxo novo e NAC

### Takeaway
Se a replicação i do turno 2 parte do estado salvo **completo** (relógio, eventos agendados com os tempos já sorteados, atributos das peças, estado de cada gerador por elemento) e o gerador continua de onde parou, então turno 1 + turno 2 é a mesma trajetória de uma corrida de 2T. Isso é teste de igualdade exata. Um subfluxo novo no turno 2 mantém a distribuição correta, mas não a trajetória. **Reaproveitar o subfluxo r desde o início** (o erro natural de "replicação r usa o subfluxo r") faz o turno 2 repetir os números do turno 1. Na M/M/1, a correlação entre o WIP médio dos turnos 1 e 2 sobe de 0,07 para 0,92. Para NAC entre cenários, continuar o próprio gerador e trocar por um subfluxo comum novo deram redução de variância parecida no exemplo medido. Partir ambos os cenários dos estados de A responde outra pergunta (condicional a A).

### Cited Findings
- **[Fato]** Simulink: "the final states alone do not provide enough information to continue the simulation"; o operating point "contains complete information about the state of the model and simulation", "including the simulation time for the snapshot and the state of the solver and execution engine"; "The results from the interrupted simulation that was resumed using the operating point match" os da simulação ininterrupta — [MathWorks, Specify Initial State for Simulation](https://www.mathworks.com/help/simulink/ug/initial-state-operating-point-resume-simulation.html)
- **[Fato]** SimEvents salva "the simulation state" e o exemplo continua "from the queue length 6, which is the final state of the previous simulation"; a página não diz o que entra no estado (geradores, calendário de eventos) — [MathWorks, SimEvents operating point](https://www.mathworks.com/help/simevents/ug/save-simevents-simulation-operating-point.html)
- **[Fato]** Law lista como recurso desejável de software "the state of a simulation can be saved at the end of a run and used to restart easily the simulation at a later time" e alerta que reiniciar no meio "can be statistically dangerous if the state of the system and the statistical counters are not reset" — [Law 2015, §3.4.1, p. 188–189](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** Subfluxos: em Arena, AutoMod e WITNESS (que usam o MRG32k3a), "these packages will automatically move to the beginning of the next substream for each stream at the beginning of replications 2, 3, . . . . This can help synchronize the random numbers across the different system configurations" — [Law 2015, p. 404–405](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)
- **[Fato]** Arena: a cada replicação, avançar para o próximo subfluxo garante que "the matchup of random numbers across alternatives will stay synchronized beyond just the first replication, even if the alternatives disagree about how many random numbers from a stream are used for a given replication" (p. 534–535; também p. 524). Na Option 1, "The random-number generator [...] just keeps on going between replications" (p. 255) — [Kelton et al. 2014](https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf)
- **[Fato]** NAC: "To implement CRN properly, we must match up, or synchronize, the random numbers across the different system configurations on a particular replication [...] it is generally not enough just to start off the simulations of all configurations with the same seed" (§11.2.3). A variância da diferença é [Var(X₁ⱼ) + Var(X₂ⱼ) − 2Cov(X₁ⱼ, X₂ⱼ)]/n, e o NAC "does not change the probability distributions of X₁ⱼ and X₂ⱼ" — [Law 2015, p. 589–593](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)

### Inferences
- **[Estimativa]** Igualdade T + T = 2T. Vale bit a bit só se o estado salvo tiver tudo o que a trajetória usa: eventos pendentes com instantes já sorteados (próxima chegada de cada fonte, fim de processamento, próxima falha, fim de reparo), atributos das peças (instante de chegada, contador de retrabalho), estado de cada estação (bloqueada, em reparo) e a posição de cada fluxo do MRG32k3a (6 inteiros por fluxo). Além disso, o relógio não pode ser deslocado: (x − T) + Δ ≠ (x + Δ) − T em ponto flutuante em geral (Sterbenz só garante exatidão de x − T para x ∈ [T/2, 2T]). Daí, ou se guarda o tempo absoluto com deslocamento só na apresentação, ou se aceita tolerância. Reamostrar os tempos residuais na continuação (como os serviços "fresh" de Law, §9.4.3) só preserva a distribuição se esses tempos forem exponenciais.
- **[Estimativa]** Três políticas de números no turno 2 (replicação r):
  1. **Continuar o gerador** (salvo no estado): trajetória = corrida de 2T; turnos encadeados ficam estatisticamente idênticos a "colar turnos" (Law, Ex. 9.9).
  2. **Subfluxo novo**, por exemplo um bloco por turno: distribuição correta (os números são independentes do passado), trajetória diferente da de 2T, e precisa de um mapeamento turno → subfluxo sem colisão com outros turnos e replicações.
  3. **Reaproveitar o subfluxo r desde o início:** errado. Na M/M/1 (C2, 40.000 replicações), a correlação WIP turno 1 × turno 2 foi 0,074 com o gerador continuado e 0,924 reaproveitando, com DP por replicação 1,83 × 2,01. As médias ficaram pouco afetadas (4,0019 × 4,0112; erro-padrão 0,01), mas uma cadeia de turnos vira cópias do primeiro e a variabilidade entre turnos some.
- **[Estimativa]** NAC entre cenários (C2, 8.000 pares; A com μ = 1 e B com μ = 1,1; diferença do WIP médio no turno 2), DP da diferença por par:
  - cenários independentes: 2,02;
  - cada um continua do próprio estado e do próprio gerador: 1,00;
  - cada um do próprio estado com subfluxo comum novo: 1,04;
  - ambos partem do estado **e** do gerador salvos por A: 0,92, mas com média −1,26 contra −1,34 dos outros desenhos, porque mede "trocar para B agora, com o WIP deixado por A".

  No exemplo, a sincronização sobreviveu ao gerador continuado porque cada cliente recebe o k-ésimo serviço do fluxo nos dois cenários. Em linhas com falhas, retrabalho ou roteamento, o consumo por elemento diverge mais, e não medi esse caso.
- **[Estimativa]** "Estados salvos só de um cenário" é desenho (b) ou (a) aplicado aos estados de A: a comparação vale como condicional ao WIP de A. Para "A encadeado × B encadeado", cada cenário precisa continuar dos próprios estados, gerados com NAC na execução anterior.
- **[Palpite]** Há conflito entre exatidão e NAC: a política 1 permite o teste de igualdade com 2T e com o modo regime estável (§4). A política 2 ressincroniza fluxos que divergiram no turno 1. Dá para ter as duas se a corrida de referência de 2T também trocar de subfluxo em T, mas isso fica longe de "uma corrida de 2T".

## 3. Peças herdadas: lead time e lei de Little

### Takeaway
As duas fontes de Little definem coisas diferentes. O **LL.2** de Little (2011) conta as peças presentes em 0 como "chegadas" do intervalo e mede só o tempo **dentro** da janela; assim L = λW vale **exatamente** em qualquer intervalo. Kim & Whitt (2013) usam o tempo **inteiro** de cada cliente (inclusive antes de 0) e mostram que então L̄ ≠ λ̄W̄ por efeitos de borda, que somem com t. Eles desaconselham a visão interna para interpretação. As ferramentas registram o lead time como "agora − atributo de chegada", e o atributo sobrevive à continuação (Arena), ou seja, contam desde a chegada original. A regra do produto para o corte do aquecimento já é essa (RN-SIM-008). Usar o mesmo critério no "continuar" é o que permite o teste "continuar = regime estável com aquecimento T".

### Cited Findings
- **[Fato]** LL.2: "S(t) = cumulative number of items in the system over [0, t]. This includes not only the cumulative arrivals up to t, but also any items that were in the system at t = 0"; com A = área sob n(t), L = A/T, λ = S(T)/T, W = A/S(T), "whence L = λW". E: "In LL.2 the items in queue seem possibly connected to events prior to 0 and after T, e.g., the items may have a history of waiting prior to 0 [...] a practitioner should always check his or her model assumptions for relevance"; "(1) LL.2 holds exactly even if the queuing system is never empty" — [Little 2011, §2.2, p. 539](https://people.cs.umass.edu/~emery/classes/cmpsci691st/readings/OS/Littles-Law-50-Years-Later.pdf)
- **[Fato]** Kim & Whitt: R(0) conta "the customers that arrived before time 0 that remain in the system at time 0"; W̄(t) é a média do tempo inteiro W_k = D_k − A_k "over all arrivals during the interval [0, t]" (eq. 1); Theorem 1: só se R(0) = L(t) = 0 vale L̄(t) = λ̄(t)W̄(t); Theorem 2: L̄^{W,λ}(t) − L̄(t) = (|F| − |B|)/t = (T_W^(r)(t) − T_W^(r)(0))/t, com T_W^(r) o tempo residual total dos clientes presentes — [Kim & Whitt 2013, §2.1–2.2](https://www.columbia.edu/~ww2040/LL_OR.pdf)
- **[Fato]** Sobre a visão interna (W_k^(i) = (D_k ∧ t) − (A_k ∨ 0) e A^(i)(t) = R(0) + A(t)): "we advocate not using this modification because it causes problems in interpretation. We think it is usually better to account for the fact that an important part of the story takes place outside the interval [0, t]"; também atrapalha os lotes de batch means (§3.4) — [Kim & Whitt 2013, §2.3](https://www.columbia.edu/~ww2040/LL_OR.pdf)
- **[Fato]** Arena registra o tempo no sistema com um Record "Time Interval" entre "the attribute carrying the arrival time (Arrive Time) of the part to the system and the time that it arrived at this Record module" (p. 130). No aquecimento, "clear the statistical accumulators (but not the system state)" (p. 331). Na continuação entre dias (Options 3/4), "the time continues to advance" (p. 256) — [Kelton et al. 2014](https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf)
- **[Fato secundário]** Regra atual do produto no regime estável: "a peça que chega antes do corte e sai depois conta com o tempo inteiro desde a chegada, registrado na saída"; janela [corte, T) — `docs/product/rules/simulation.md` (RN-SIM-008), decidida a partir de `notes/regime-estavel/corte-do-aquecimento.md`

### Inferences
- **[Estimativa]** No Arena encadeado, o lead time de uma peça herdada conta desde a chegada original. Método: o atributo de chegada é estado da entidade e não é zerado, e o relógio continua. Nenhuma frase do livro diz isso diretamente.
- **[Estimativa]** Três convenções para o lead time na continuação, por peça que sai em [0, T):
  1. desde a chegada original (Arena; RN-SIM-008);
  2. desde o início da nova execução (max(A_k, 0));
  3. visão interna de LL.2 (inclui as que não saíram, com o tempo cortado em T).

  Na M/M/1 (C2, 20.000 replicações do desenho (a)): 1 → 4,924 unidades e 2 → 4,873, contra W = 5 em regime. A diferença é pequena porque ~4 peças herdadas se diluem em ~384 saídas. Os dois ficam abaixo de 5 pelo corte no fim: quem ainda está na linha em T fica de fora. Na linha determinística de C3, o turno 2 dá 105 s exatos (1) contra 104,6845 s (2).
- **[Estimativa]** Little na continuação. Com a convenção 1, L̄ ≈ X̄·W̄ só aproximadamente: média da razão L̄/(X̄·W̄) = 1,0007, DP 0,028 por replicação (C2). O que vale **exatamente** em toda replicação é a identidade LL.2: área sob o WIP = Σ (tempo dentro de [0, T) de cada peça presente na janela, herdadas incluídas). Erro máximo medido 7×10⁻¹⁴ em 20.000 replicações. Para conferir isso, a continuação precisa conhecer o instante de chegada (ou a idade) de cada peça herdada e o instante de entrada na janela, max(A_k, 0).
- **[Palpite]** Guardar no estado salvo a idade de cada peça (A_k − T ≤ 0) em vez do instante absoluto evita misturar relógios entre execuções, mas reabre o problema de ponto flutuante do §2 para o teste de igualdade bit a bit.

## 4. Casos de teste com resposta conhecida

### Takeaway
Do mais barato ao mais caro:
1. **Igualdade exata** "T, salvar, continuar T" = corrida de 2T = modo regime estável com aquecimento T e duração 2T, indicador a indicador, se o lead time contar desde a chegada original e as janelas forem iguais.
2. **Linha determinística** com valores exatos turno a turno.
3. **Identidades por replicação:** LL.2 e conservação de peças.
4. **M/M/1 transiente com k clientes iniciais**, pelas equações de Kolmogorov (uniformização), com alvos calculados aqui.
5. **Cobertura** dos desenhos (a) e (b) no CI noturno.

O critério de tolerância segue o do produto: faixa de ~4 erros-padrão com a variância conhecida (`docs/product/simulation.md`).

### Cited Findings
- **[Fato]** Equações de Kolmogorov da M/M/1: dpₙ/dt = μp_{n+1}(t) − (λ + μ)pₙ(t) + λp_{n−1}(t) e dp₀/dt = μp₁(t) − λp₀(t), com "initially there are a customers"; a solução fechada usa funções de Bessel modificadas Iₙ — [Parthasarathy 1987, p. 997–998](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/36AE580FA8FC26055274E8597D712A20/S0001867800017547a.pdf/a-transient-solution-to-an-mm1-queue-a-simple-approach.pdf)
- **[Fato]** Métodos numéricos: "Grassmann (1977) compares three methods for finding transient solutions in Markovian queueing systems — Runge–Kutta, Liou's method, and randomization — where randomization is shown as superior for large sparse transition matrices"; Odoni & Roth (1983) notam que, "for small values of t, the expected queue length is strongly influenced by initial conditions"; Kelton & Law (1985) dão probabilidades com k clientes em t = 0 — [Kaczynski et al. 2012, §1](https://www.math.wm.edu/~leemis/2012informsjocb.pdf)
- **[Fato secundário]** Para a M/M/1 partindo vazia, o viés assintótico da média temporal é ρ/(1−ρ)³ (Abate & Whitt 1987, citado por Whitt 1989); a variância assintótica é σ̄² = 2ρ(1+ρ)/(1−ρ)⁴ = 1.800 para ρ = 0,8 — `notes/regime-estavel/testes-em-regime.md`, que leu [Whitt 1989](https://informs-sim.org/wsc89papers/1989_0014.pdf)

### Inferences (alvos e tolerâncias)
- **[Estimativa] T1. Igualdade exata (determinística, por PR).** Mesma semente:
  - (i) corrida de 2T;
  - (ii) corrida de T, estado salvo, continuação de T com o gerador continuado;
  - (iii) modo regime estável com aquecimento T e duração 2T.

  Esperado: eventos de [T, 2T) idênticos em (i) e (ii), e indicadores de (ii) iguais aos de (iii), com tolerância 0 (ou ~1e-12 relativo, se o relógio for deslocado). Isso exige que a continuação conte o lead time desde a chegada original e use a mesma regra de borda: o motor não executa evento exatamente em T (RN-SIM-018), então esse evento tem de acontecer no instante 0 da continuação. Teste negativo: salvar só as contagens de WIP (sem eventos pendentes) deve quebrar a igualdade (Simulink: "final states alone do not provide enough information").
- **[Estimativa] T2. Linha determinística (C3, exata).** Fonte com intervalo fixo 70 s (primeira chegada em 70 s, RN-SIM-018), estação A 50 s, estação B 55 s, sem falhas, buffers que nunca enchem; T = 28.800 s; peça j chega em 70j e sai em 70j + 105.

  | Turno | Chegadas | Saídas | WIP médio | Lead time desde a chegada | Desde o início da execução |
  | --- | --- | --- | --- | --- | --- |
  | 1 (parte vazio) | 411 | 409 | 1723/1152 = 1,495660 | 105 | 105 |
  | 2 (continua) | 411 | 412 | 4319/2880 = 1,499653 | 105 | 21565/206 = 104,6845 |
  | 3 | 412 | 411 | 8641/5760 = 1,500174 | 105 | 104,8540 |

  - Estado salvo em T: peça 410 na B, com 5 s restantes; peça 411 na A, com 20 s restantes; próxima chegada em 40 s.
  - Corrida de 2T: 821 saídas = 409 + 412.
  - As saídas por turno seguem um ciclo de 7 turnos, porque 7T/70 = 2880 é inteiro. A média por turno no ciclo é 2880/7 ≈ 411,43 e o WIP em regime é 105/70 = 1,5. É um exemplo determinístico de "parâmetro de ciclo" de Law, em que turnos consecutivos diferem por 1 peça.
  - No turno 7, a chegada 2880 cai exatamente em 7T e deve acontecer em 0 do turno 8.
  - Tolerância: igualdade (frações exatas; ~1e-9 em ponto flutuante).
- **[Estimativa] T3. Identidades por replicação (qualquer modelo, por PR).**
  - (i) LL.2: área do WIP = Σ tempo dentro da janela de todas as peças presentes, inclusive as herdadas (erro ~1e-13 em C2).
  - (ii) Conservação: WIP final = WIP herdado + chegadas aceitas − saídas − refugos (generalização minha; na M/M/1, L(T) = k + A(T) − D(T)).
- **[Estimativa] T4. M/M/1, ρ = 0,8, continuação de turnos de 8 h que partiram vazios (C1 exato; DP de C2).**

  Estado salvo, L(480) | L(0) = 0:
  - média 3,9994; P(0) = 0,2000; variância 19,987; mediana 3; quantil de 95% = 13;
  - em regime: 4; 0,2; ρ/(1−ρ)² = 20. Após 8 h, o estado já está praticamente em regime.

  | Alvo (desenho (a), turno 2) | Valor exato | DP por replicação | Faixa ±4 EP com N = 30 |
  | --- | --- | --- | --- |
  | WIP médio (L̄) | 3,9999 | 1,83 | ±1,34 |
  | Saídas no turno | 383,999 | 19,6 | ±14,3 |
  | Utilização | 0,8000 | — | — |
  | Turno 1 (parte vazio), para comparação | L̄ 3,7918; saídas 380,001; utilização 0,7917 | 1,67 (L̄), 19,1 (saídas) | — |

  - A diferença de 0,208 entre os turnos 1 e 2 é o viés de partir vazio (100/480). Para separá-la com 4 EP, seriam ~1.240 replicações, então isso fica no CI noturno.
  - Por PR, com N = 30, o teste pega só erros grosseiros (por exemplo, a continuação partir vazia: 3,79 cai dentro da faixa de 4,00 ± 1,34, logo **não** é detectado). Para pegar esse erro barato, use T5 com k grande ou o T1 exato.
  - Lead time desde a chegada original: média por replicação 4,924 unidades (DP 2,08; o alvo de regime W = 5 tem viés de borda de −1,5%). Não use W como alvo exato, e sim a razão de Little ≈ 1 (DP 0,028).
- **[Estimativa] T5. M/M/1 com k clientes iniciais fixos (desenho (b), condicional; C1 exato, DP de C2 com 20.000 replicações).**

  | k | E[L̄ em 8 h \| k] | DP de L̄ | E[saídas \| k] | DP de saídas |
  | --- | --- | --- | --- | --- |
  | 0 | 3,7918 | 1,67 | 380,001 | 19,1 |
  | 4 | 3,8959 | 1,68 | 384,001 | 19,0 |
  | 12 | 4,6040 | 1,98 | 391,999 | 19,0 |
  | 20 | 5,9778 | 2,70 | 399,991 | 18,9 |

  - Com N = 30 e k = 20, a faixa ±4 EP é ±1,97: [4,00; 7,95] exclui 3,79, então detecta "continuação que esquece o WIP".
  - Os clientes herdados recebem serviço exponencial novo; pela falta de memória, isso equivale a manter o residual.
  - Para outros k ou t: uniformização sobre as equações de Parthasarathy (método de C1), ou Runge-Kutta (Grassmann 1977, via Kaczynski et al.).
- **[Estimativa] T6. Testes de desenho (CI noturno).**
  - (i) Cobertura do IC de 95% com N = 30 em ~400 experimentos: (a) ≈ 0,92 para 3,9999; (b) ≈ 0,92 para E(X | s) e ≈ 0,82 para 3,9999. Faixa sugerida para (a): 0,92 ± 4·0,014.
  - (ii) Detector barato de subfluxo reaproveitado: correlação do WIP médio turno 1 × turno 2 sobre 1.000 replicações, esperada ≈ 0,07 (EP ≈ 0,03) com o gerador continuado e ≈ 0,92 com reaproveitamento. Limite de 0,3, por exemplo.
- **[Palpite]** Prioridade: T1 e T3 por PR (custo baixo, poder alto contra erros de estado e de contabilidade); T2 por PR; T5 com k = 20 por PR; T4 e T6 no CI noturno.

## Lacunas
- Não li o L'Ecuyer et al. (2002) (bloqueio de robô): a afirmação de que a posição de cada fluxo do MRG32k3a é um estado de 6 inteiros que pode ser salvo e restaurado vem de conhecimento geral do gerador, não de fonte lida nesta sessão.
- Não li a documentação do AnyLogic (403): o uso de snapshot para aquecimento único e o tratamento do gerador no snapshot são só trechos de busca.
- Não encontrei fonte que analise explicitamente o desenho "replicação i continua da replicação i" nem a cobertura do IC no desenho (b). As conclusões vêm da regra de IID de Law (§9.3–9.4.3), da decomposição de Glynn (1988, 3.3–3.6) e do meu Monte Carlo.
- Não encontrei, em ferramenta comercial, documentação que diga com que subfluxo o dia seguinte roda quando o sistema não é reinicializado (Arena Option 3). Que Arena avança o subfluxo a cada replicação é fato. Que isso vale também para a replicação encadeada é inferência.
- Kelton (1989) e Kelton & Law (1985) só por Law e por Kaczynski et al.; Abate & Whitt (viés assintótico) só pela nota anterior do projeto.
- O efeito do gerador continuado × subfluxo novo sobre NAC foi medido só na M/M/1 com fluxos por elemento. Linhas com falhas, retrabalho e roteamento podem dessincronizar mais. Não medido.
- Paradas entre turnos (noite, fim de semana): Law (Ex. 9.9) supõe perda desprezível na troca de turno. Não pesquisei como tratar relógios de falha (tempo de calendário × tempo de operação) num intervalo parado entre execuções.
- Os 0,92 de cobertura com N = 30 refletem a assimetria do WIP médio na M/M/1 com ρ = 0,8. Não verifiquei em literatura a cobertura esperada do IC t para essa saída.
