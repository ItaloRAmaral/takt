# Corte do aquecimento e testes em regime estável (sub-plano 6b)

> **Resumo.** Esta pesquisa responde duas perguntas do sub-plano 6b: o que acontece com cada estatística no fim do aquecimento, e como testar o regime estável na CI sem testes intermitentes.
>
> - Nenhuma ferramenta comercial documenta o que faz com a peça que atravessa o corte. Pelo mecanismo do Arena, ela entra com o tempo inteiro, na saída. É também o que o motor do Takt já calcula hoje.
> - A Lei de Little só fecha exatamente na janela com a "visão interna" (LL.2), em que W deixa de ser o lead time da peça. Kim e Whitt desaconselham mudar as definições. Com o lead time inteiro por saída, a diferença é um efeito de borda que cai com 1/(T − c).
> - Médias no tempo contam só o trecho depois do corte. O estado continua: uma máquina em reparo no corte contribui só com o resto do reparo.
> - O fluxo documentado escolhe o aquecimento olhando séries de corridas **sem** corte. O MSER-5 precisa da série desde t = 0.
> - "Alvo dentro do IC de 95%" é uma loteria de 5% por asserção a cada mudança no consumo de aleatórios. Uma faixa fixa, calculada da variância analítica para ≈ 4 erros-padrão, quase nunca falha por acaso. A M/M/1 com ±15% em L custa ≈ 1,8 s com cobertura.
> - O teste da literatura em regime **não** detecta um corte quebrado: sem eliminação, o viés de L é só −0,31%. O corte precisa de teste unitário próprio.
>
> Entre as correções às pesquisas anteriores (seção 8) estão o sinal do viés de Abate e Whitt, o "≈ 10⁵ clientes" para W, a atribuição a Morse da fórmula do tempo de relaxação e o critério "alvo dentro do IC de 95%".

Pesquisa de 02/12/2026, feita por dois pesquisadores em paralelo. As notas completas, com cada afirmação rotulada e citada, estão em:

- [corte do aquecimento](notes/regime-estavel/corte-do-aquecimento.md);
- [testes em regime](notes/regime-estavel/testes-em-regime.md).

Ela parte de três pesquisas anteriores: [aquecimento em simulação didática](aquecimento-em-simulacao-didatica.md), [literatura do motor](literatura-do-motor.md) e [saída das replicações](saida-das-replicacoes.md). O que elas já disseram não se repete aqui. A seção 8 lista o que muda nelas.

**Rótulos:** **[Fato]** vem de fonte lida; **[Fato secundário]** vem de trecho de busca, de resumo ou de quem cita a primária; **[Fato, código]**, **[Fato, plano 6a]** e **[Fato, repositório]** foram lidos no repositório em 02/12/2026; **[Estimativa]** é cálculo ou dedução, com o método nas notas; **[Palpite]** é inferência sem apoio direto.

## 1. O que o motor e o esquema já fazem

O ponto de partida das decisões do 6b está no código, não na literatura.

- **[Fato, código]** O lead time é calculado na saída pelo sumidouro, como "instante da saída − instante de criação da peça" (`leaveLine` em `replication/move-parts.ts`). É o tempo inteiro, por saída.
- **[Fato, código]** A peça refugada sai do WIP, mas não entra na soma de lead time. Só `scrapCount` aumenta.
- **[Fato, código]** O WIP conta as filas da fonte. A chegada é registrada na criação da peça (`simulate-replication.ts`).
- **[Fato, código]** As médias no tempo guardam `{ value, sinceSec, area }` (`stats/time-weighted.ts`). As séries têm fatias de 60 s a partir de 0, semiabertas [início, fim) (`stats/series.ts`). O lead time da fatia é a média das peças que saíram nela, ou `null`.
- **[Fato, código]** O esquema aceita `warmupMin` ≥ 0 ou `null`. Ele devolve `INVALID_WARMUP` quando o modo não é regime estável ou quando `warmupMin / 60 ≥ durationH` (`semantics/scenarios.ts`). A duração, portanto, já inclui o aquecimento. `warmupMin` não precisa ser inteiro.
- **[Fato, código]** `estimateMean` devolve meia-largura exatamente 0 quando todos os valores são iguais ao primeiro (`stats/estimate.ts`). Isso fecha uma lacuna das notas: nos casos determinísticos, S = 0 sai exato, sem erro de ponto flutuante.
- **[Fato, código]** A falha interrompe o processamento e guarda o tempo que falta, e a peça retoma depois do reparo (`failStation`, RN-SIM-015). É a semântica de **retomada**, a que o alvo A/c exige (seção 7).

## 2. Lead time da peça que atravessa o corte

### O que as fontes dizem

- **[Fato]** No Arena, ao fim do aquecimento, "all statistical accumulators are cleared", e os relatórios refletem "only what happened after the warm-up period ends". A recomendação é zerar os acumuladores "but not the system state" ([Kelton, Sadowski e Zupick 2014, §7.2.1, cópia de curso](https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf)).
- **[Fato]** O módulo Record do Arena registra o tempo no sistema como o intervalo entre o atributo de chegada da peça e o instante em que ela passa pelo módulo (mesma fonte, cap. 4).
- **[Fato]** O workbook do Simio diz para zerar "the statistics, not the system", mas não trata a peça que atravessa o corte ([Joines e Roberts, cap. 11](https://textbook.simio.com/Workbook6/simulation-output-analysis.html)). A ajuda do Simul8 também não ([Simul8, Warm Up Period](https://support.minitab.com/en-us/simul8/help-and-how-to/build-a-simulation/clock/warm-up-period/)).
- **[Fato secundário]** O AnyLogic zera as estatísticas do `TimeMeasureEnd` com `resetStats()`. O trecho de busca não diz o que acontece com quem passou pelo início antes do reset ([AnyLogic Help](https://www.anylogic.help/library-reference-guides/process-modeling-library/timemeasureend.html), página com 403).
- **[Fato]** Kim e Whitt definem o tempo médio direto de [0, t] sobre os clientes **que chegaram** no intervalo, com o tempo inteiro de cada um. Os R(0) clientes presentes no início ficam de fora ([Kim e Whitt 2013, §2.1, eq. 1](https://www.columbia.edu/~ww2040/LL_OR.pdf)).
- **[Estimativa]** O Arena registra o tempo inteiro desde a criação. Método: o Record calcula "agora − atributo de chegada", e o atributo é estado, que o aquecimento não apaga. Nenhuma frase do manual diz isso diretamente.

### As três opções

| Opção | O que a média da janela [c, T] mede | Custo e borda | Little na janela |
| --- | --- | --- | --- |
| 1. Inteiro, por saída | Peças que **saem** em [c, T], com o tempo desde a criação | É o que o motor já faz e o que o Arena faz pelo mecanismo. Inclui tempo vivido antes de c e exclui as peças presentes em T | Aproximada; borda O(1/(T − c)) |
| 2. Inteiro, por chegada | Peças que **chegam** em [c, T] (o W̄ de Kim e Whitt) | Não usa nada anterior a c. Exige seguir as peças depois de T: o motor para em T, então seria preciso estender a corrida ou censurar | Aproximada; correção exata de Kim e Whitt |
| 3. Só a parte na janela | Soma dos tempos dentro de [c, T] ÷ (peças em c + chegadas) | Muda o significado: é a "idade incremental" de Little, não o lead time da peça | Exata (LL.2) |

- **[Estimativa]** Descartar as peças que atravessam o corte não resolve. Seleciona peças pela hora de chegada ou de saída e cria outro viés de borda do mesmo tipo.
- **[Palpite]** A opção 1 é a que o aluno espera ("o tempo da peça desde que entrou"). O ponto didático é dizer que L ≈ λW só vale aproximadamente na janela.

## 3. Lei de Little na janela depois do corte

- **[Fato]** O LL.2 vale em qualquer [0, T], "even if the queuing system is never empty". S(T) conta as chegadas e "any items that were in the system at t = 0", e W = A/S(T), com A a área sob n(t) na janela. Little ressalva que esse W mede a "average incremental age" e que o praticante deve conferir se o modelo responde à pergunta ([Little 2011, §2.2.2–2.2.3](https://people.cs.umass.edu/~emery/classes/cmpsci691st/readings/OS/Littles-Law-50-Years-Later.pdf)).
- **[Fato]** Com as definições naturais, L̄ = λ̄W̄ só vale se o sistema começa e termina vazio. O Teorema 2 dá a diferença exata: Δ_W = (T_W^r(0) − T_W^r(t))/A(t), com os tempos residuais dos clientes presentes em cada ponta. O estimador refinado (eq. 28) é ≈ (L̄/λ̄)·(1 − (R(0) − L(t))/A(t)) ([Kim e Whitt 2013, §2.2 e §5.2.2](https://www.columbia.edu/~ww2040/LL_OR.pdf)).
- **[Fato]** Kim e Whitt mostram que é possível forçar a igualdade com a visão interna, "but we advocate not doing so". O motivo: a definição especial "seriously distorts the batch-means estimators" (mesma fonte, §1, §2.3 e §7).
- **[Fato]** O tamanho da borda num call center com espera média de ≈ 3,4 min: erro relativo de **20,3%** com janela de 3 min, **5,6%** com 30 min e **0,5%** com 300 min (mesma fonte, Tabela 3).
- **[Estimativa]** Para a opção 1, a identidade exata é: área em [c, T] = Σ W_k das saídas na janela − Σ (c − A_k) das que chegaram antes de c + Σ (T − max(A_k, c)) das presentes em T. Método: decompor a área peça a peça.
- **[Estimativa]** Em regime, os dois termos de borda têm quase a mesma esperança: são a soma das idades das peças presentes num instante, em c e em T. Por isso eles se cancelam em média, e sobra uma flutuação de ordem 1/(T − c). Isso explica o Monte Carlo das notas: na M/M/1 com N = 10 e T = 8.000, o resíduo relativo das médias teve mediana 0,056% e máximo 0,26%.
- **[Estimativa]** As três grandezas precisam usar a mesma convenção. Com refugo, λ é a taxa de entrada (ou a de saída total) e W é o tempo de **todas** as peças. Hoje o motor não soma o tempo das refugadas (seção 1). Então L̄ ≈ λ̄W̄ com λ̄ das boas e W̄ das boas erra por um fator; se o refugo é decidido no fim do processo, o fator é exatamente (1 − p).

O teste exato e o indicador reportado são coisas diferentes:

- **[Estimativa]** O teste unitário pode afirmar o LL.2 na janela pela soma, peça a peça, de [min(saída, T) − max(chegada, c)], incluindo refugadas e peças ainda no sistema. Ela deve igualar a área do WIP com tolerância relativa de 10⁻⁹. A pesquisa da literatura do motor já propunha isso para o turno.
- **[Palpite]** O indicador reportado pode continuar na opção 1, com um "Little fecha?" que mostre L̄, λ̄W̄ e o termo de borda. Isso segue Kim e Whitt.

## 4. Médias no tempo, estação em reparo ou bloqueada, contadores

- **[Fato]** Nenhuma fonte lida descreve a máquina em reparo, bloqueada ou em setup no instante do corte. O Arena só diz que todos os acumuladores são zerados ([Kelton et al. 2014, §7.2.1](https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf)).
- **[Fato]** O corte tem preço em precisão. No modelo 7-3 do Arena, o IC do WIP médio com 10 replicações foi 16,39 ± 6,51 com aquecimento de 2 dias, contra 15,35 ± 4,42 sem. Com 100 replicações, 15,45 ± 1,21 contra 14,42 ± 0,88. O IC com corte é mais largo porque usa "only the last 3 days" (mesma fonte, §7.2.2).
- **[Fato secundário]** No FlexSim, segundo fóruns de usuários, há variáveis rastreadas por tempo que o aquecimento não zera, e um coletor de estatísticas cujo valor em cache "stays the same after the reset, so differences can go negative" ([fórum, tracked variables](https://forums.autodesk.com/t5/flexsim-forum/tracked-variables/m-p/13484942); [fórum, statistics collector](https://forums.autodesk.com/t5/flexsim-forum/how-can-i-generate-a-statistic-report-only-from-certain-times/m-p/13544008)). É a classe de defeito que o teste do corte precisa pegar.
- **[Estimativa]** A média no tempo na janela é (1/(T − c))∫ x(s) ds sobre [c, T]. Uma máquina em reparo desde antes de c conta só (fim do reparo − c). O reparo continua: o estado não é reiniciado. No motor, zerar é fazer `area = 0` e `sinceSec = c`, mantendo `value`.
- **[Estimativa]** Os contadores zerados em c contam só eventos da janela. Uma peça refugada depois de c conta como refugo da janela, mesmo que tenha entrado antes. Nenhuma fonte trata o evento exatamente em c. As fatias da série são [início, fim), o que sugere [c, T) por coerência.
- **[Estimativa]** No OEE, a qualidade conta as peças concluídas na janela, e a disponibilidade e a performance usam só tempo da janela. Uma peça que começou antes de c e terminou depois entra inteira na contagem, mas só com o tempo de máquina depois do corte. O desalinhamento é de no máximo uma peça por estação.
- **[Palpite]** O gargalo herda a regra das médias no tempo. Não há nada específico na literatura lida.

## 5. Séries por intervalo: desde t = 0, com o corte marcado

- **[Fato]** O Arena escolhe o aquecimento olhando séries de corridas **sem** corte. O modelo 7-2 grava a história do WIP em arquivo e sobrepõe 10 replicações. Depois de escolhido o aquecimento, o arquivo é desligado ([Kelton et al. 2014, §7.2.1–7.2.2](https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf)).
- **[Fato]** O Simio faz o mesmo: 5 replicações de 100 h sem aquecimento, transiente de ≈ 20 h, escolha de 15 h ([Joines e Roberts, §11.3 e §11.5](https://textbook.simio.com/Workbook6/simulation-output-analysis.html)).
- **[Fato]** O MSER, por definição, recebe a sequência finita desde a primeira observação e escolhe o ponto de corte nela ([AutoSimOA, warm-up methods, métodos 14 e 15](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/current_work/website_warmup_methods_total_doc.pdf)).
- **[Fato]** O Simul8 pode reiniciar o relógio exibido no fim do aquecimento. A página não fala de gráficos ([Simul8, Warm Up Period](https://support.minitab.com/en-us/simul8/help-and-how-to/build-a-simulation/clock/warm-up-period/)).
- **[Fato]** Nenhuma documentação lida diz se o gráfico de série mostra ou oculta o aquecimento, nem se desenha marcador. A RN-SIM-008 do Takt já pede que "os gráficos marcam o instante do corte e dizem o que foi zerado", o que pressupõe a série desde 0.
- **[Estimativa]** Gravar desde t = 0 serve ao aluno, que vê o transiente, e ao MSER-5 do sub-plano 7. As piloto do assistente podem rodar com aquecimento 0, então o sub-plano 7 não depende dessa escolha. O que depende dela é o gráfico do corte da RN-SIM-008.
- **[Estimativa]** Como `warmupMin` não precisa ser inteiro, c pode cair no meio de uma fatia de 60 s. Há três saídas: exigir minutos inteiros, partir a fatia em c, ou manter as fatias e só marcar o corte.
- **[Estimativa]** O lead time da fatia logo depois do corte inclui peças que chegaram antes. Isso é coerente com a opção 1.

## 6. Validação do aquecimento

- **[Fato]** A duração da corrida inclui o aquecimento no Arena ("total length 5 days each (including the 2-day Warm-up Period)"), e a abordagem só é simples "if this period is reasonably short relative to the run lengths" ([Kelton et al. 2014, §7.2.2](https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf)). No FlexSim também, segundo o fórum: "(Run Time - Warmup Time)" ([fórum, experimenter](https://forums.autodesk.com/t5/flexsim-forum/flexsim-experimenter/m-p/13526174)).
- **[Fato]** O workbook do Simio dá a regra de bolso: aquecimento até 10–20% da replicação, 5% como meta, e duração = 10× o aquecimento (20× se o modelo for rápido) ([Joines e Roberts, §11.3.11–11.4](https://textbook.simio.com/Workbook6/simulation-output-analysis.html)). Robinson pede corrida ≥ 4× o aquecimento ([WSC 2002](https://www.informs-sim.org/wsc02papers/055.pdf), lido na pesquisa sobre aquecimento).
- **[Fato]** O Arena aceita um só aquecimento para todas as saídas e manda usar o maior ([Kelton et al. 2014, §7.2.1](https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf)).
- **[Fato]** Nenhuma ferramenta lida documenta o que faz com aquecimento ≥ duração, negativo ou zero no regime estável. O Arena usa aquecimento zero na corrida piloto, como prática normal (mesma fonte, §7.2.2).
- **[Estimativa]** Aquecimento ≥ duração deixa a janela com comprimento ≤ 0: as médias no tempo viram 0/0. O esquema já rejeita esse caso (seção 1).
- **[Estimativa]** Regime estável com aquecimento 0 é, estatisticamente, o modo turno com outro rótulo. Ele tem uso: é a corrida piloto que mostra o transiente.
- **[Fato, repositório]** Há uma ambiguidade a resolver. O roteiro diz "regime estável sem aquecimento → `INVALID_PLANT` (RN-SIM-007)". A RN-SIM-007 fala em aquecimento não "informado", isto é, `null`. O esquema aceita 0.

## 7. Testes em regime na CI

### Critério: faixa fixa a ≈ 4 erros-padrão, não "alvo no IC de 95%"

- **[Fato]** Sargent formaliza a validação contra modelos analíticos com uma "acceptable range of accuracy", com risco do construtor (tipo I) e do usuário (tipo II), e diz que o risco do usuário "must be kept small" ([Sargent 2010, §8.2](https://www.informs-sim.org/wsc10papers/016.pdf)).
- **[Fato]** Dutta et al. definem teste intermitente como o que passa e falha "for same version of code". Eles recomendam semente fixa para reprodutibilidade exata e sugerem, nos demais testes, "randomize and log the seed". Num projeto, a semente fixa "was hiding a truncation issue" ([Dutta, Arunachalam e Misailovic 2022](https://cs.cornell.edu/~saikatd/papers/seeds-icst22.pdf)).
- **[Estimativa]** Com semente fixa o teste é determinístico. Mas toda mudança que altera o consumo de aleatórios sorteia um caminho novo. A 95%, cada asserção tem 5% de chance de falhar; com 10 asserções, 1 − 0,95¹⁰ = 40%. A z = 4, a chance é 6,3×10⁻⁵ por asserção e ≈ 6×10⁻⁴ com 10.
- **[Estimativa]** Usar a meia-largura do próprio IC com folga 2× também dá falso alarme baixo (0,14% com N = 10). Mas a meia-largura medida varia muito: de 0,13 a 0,78 na M/M/1 com N = 10. A faixa fixa é mais estável.
- **[Fato, plano 6a]** O teste do turno do 6a usa z = 1,96: 1,96 × 1,65/√1000 = 0,1023 em torno de 3,7918. **[Estimativa]** Ele está nessa loteria de 5%. Com N = 1.000 e desvio medido de 1,75, a maior faixa que ainda deixa o 4 de fora corresponde a z ≈ 3,7.

### Variâncias e comprimentos

- **[Fato]** Whitt dá, para a M/M/1 com taxa de serviço 1, σ̄² = 2ρ(1+ρ)/(1−ρ)⁴ e o comprimento t_r = 4σ̄²z²/(ε²f̄²), em que ε é a largura **total** relativa ([Whitt 1989, WSC, p. 107–108](https://informs-sim.org/wsc89papers/1989_0014.pdf)). **[Estimativa]** Com ρ = 0,8, meia-largura de ±5% a 95%: **1,73×10⁵** unidades. Confere com as pesquisas anteriores.
- **[Fato]** Na aproximação de tráfego pesado, a razão de comprimento é ≈ 2a/(1−ρ)², com a = c²_A + c²_S (mesma fonte, p. 108–109). **[Estimativa]** Serviço fixo com chegadas Poisson (a = 1) pede cerca de metade do tempo.
- **[Estimativa]** Utilização da M/M/1 com ρ = 0,8: σ̄²_U = 1,6 (equação de Poisson, conferida por Monte Carlo). ±1 p.p. a 95% pede 6,1×10⁴ unidades. A utilização é muito mais barata que L.
- **[Estimativa]** W por cliente: variância assintótica ≈ 1,9–2,0×10³ por Monte Carlo. ±5% a 95% pede **≈ 1,2×10⁵ clientes**. W não se planeja como L/λ: W̄ é um estimador de razão, e a contagem de saídas é positivamente correlacionada com a área.
- **[Estimativa]** Disponibilidade 240/255 = 0,941176: σ² = 2A(1−A)/(1/MTBF + 1/MTTR) = **1,5632 min**, por dois métodos (cadeia de dois estados e renovação com recompensa) e Monte Carlo. ±1 p.p. pede 6,0×10⁴ min a 95% e 2,5×10⁵ a z = 4. Não achei fonte publicada com a fórmula. Angus (1986) prova o teorema central do limite para renovações alternadas ([IDEAS](https://ideas.repec.org/a/wly/navlog/v33y1986i3p385-390.html), trecho).
- **[Estimativa]** A vazão A/c da estação saturada só vale com retomada do ciclo, que é o que o motor faz. Com perda e reinício do ciclo, TH·c cairia para 0,9392 (c = 1 min) e 0,9217 (c = 10 min).

### Linhas em série e estações paralelas

- **[Fato]** A saída de uma M/M/1 é Poisson com a mesma taxa (Burke). Numa rede de Jackson, cada estação é, em regime, uma M/M/1 independente das outras num instante ([Modiano, MIT 6.263J, aula 7](https://ocw.mit.edu/courses/6-263j-data-communication-networks-fall-2002/42cb7759de031ae20aae04632773fef4_Lecture7.pdf)).
- **[Fato]** O tempo de relaxação de uma série de Jackson é o da M/M/1 do gargalo: 1/(ν₍₁₎(1 − √ρ₍₁₎)²) ([Dieker e Warren, eq. 10](https://arxiv.org/pdf/0808.0513)).
- **[Estimativa]** Com tempos exponenciais e buffers finitos, "vazão = 1/maior tempo" **não** vale. Com fonte saturada e estações de 60 s e 75 s, a vazão é 73,8% de 1/75 s com buffer 0, 87,8% com 2 e 98,5% com 10 (cadeia de Markov exata). É bloqueio e falta, não erro do motor. "Vazão = 1/maior tempo" é a lei do melhor caso de Hopp e Spearman, TH = min(w/T₀, r_b) ([GT ISyE 6201, Hw-4](https://www2.isye.gatech.edu/~spyros/courses/IE6201/Spring-07/Hw-4.pdf), trecho).
- **[Estimativa]** Com tempos fixos, fonte saturada e bloqueio depois do serviço, a n-ésima peça sai em T₀ + (n − 1)·c_max, conferido em 6 configurações. Numa janela [W, W + T) com W ≥ T₀ e T múltiplo de c_max saem exatamente T/c_max peças. A fração processando da estação i é cᵢ/c_max. Com k máquinas paralelas e fila única, saem exatamente k·T/c. Com tempos inteiros em segundos, os intervalos são exatos em ponto flutuante.
- **[Fato]** Sargent chama esses casos de "Degenerate Tests" e "Extreme Condition Tests" ([Sargent 2010](https://www.informs-sim.org/wsc10papers/016.pdf)).

### Aquecimento dos casos

- **[Estimativa]** Com ρ = 0,8, τ = 89,7 unidades. Um aquecimento de 500 (≈ 5,6τ) deixa o viés de L abaixo de 10⁻⁵ na janela [500, 8.500].
- **[Estimativa]** Sem eliminação, com T = 8.000, o viés seria −0,0125 (−0,31%), muito menor que a faixa de ±15%. **Consequência:** o teste da literatura passa com o corte quebrado. O que verifica o corte é o teste unitário da RN-SIM-008.
- **[Estimativa]** Um teste da literatura que dependa do corte teria de usar janela curta. Exemplo: aquecimento de 500 e janela de 480 dão ≈ 4, contra 3,79 sem corte. Para a faixa de z = 4 deixar 3,79 de fora, seriam ≈ 1,4×10³ replicações (desvio assintótico √(1.800/480) ≈ 1,94; o desvio real para T = 480 não foi calculado).
- **[Estimativa]** Disponibilidade: τ = 14,1 min e viés total de 0,83 min partindo de "operando". 100 min de aquecimento sobram. Linhas determinísticas: o aquecimento é o enchimento T₀.

### Desenho por caso

Custos pela medição do 6a: 4,8×10⁵ unidades de M/M/1 levaram 2,6 s sem cobertura e 10,1 s com `--coverage` (**[Fato, plano 6a]**). Os custos abaixo são proporcionais (**[Estimativa]**); o custo real segue o número de eventos.

| Caso | Alvo e condições | Desenho para PR | Faixa | Custo (sem / com cobertura) |
| --- | --- | --- | --- | --- |
| M/M/1, ρ = 0,8 | L = 4 (fila da fonte + estação), W = 5, U = 0,8; fila da fonte de 10.000 | N = 10, aquecimento 500, janela 8.000 (8,5×10⁴ unidades) | L ± 0,6 (z = 4,0); W ± 0,75 (z ≈ 4,2); U ± 0,02 (z ≈ 4,5) | ≈ 0,5 s / 1,8 s |
| M/M/1 precisa (noturno) | idem | N = 20, aquecimento 500, janela 36.000 (7,3×10⁵) | ±5% em L a z = 4 | ≈ 4 s / 15 s |
| Little | L = λW com λ de entrada e W de todas as peças | mesma corrida; com refugo, M/M/1 com refugo p | resíduo das médias ≤ 1%; LL.2 peça a peça com 10⁻⁹ | sem custo extra |
| Disponibilidade | A = 0,941176; TH·c = A com c = 1 ou 2 min | N = 10, aquecimento 100 min, janela 25.000 min | ±0,01 (z = 4) | não medido |
| Série determinística | TH = 1/c_max; primeira saída T₀; gargalo = argmax cᵢ | 1 corrida, ou N = 2–3 pelo modo regime; W ≥ T₀; T múltiplo de c_max | contagem exata; meia-largura 0 | desprezível |
| k paralelas | TH = k/c; fila única; sem falhas | idem, W e T múltiplos de c | contagem = kT/c | desprezível |

- **[Estimativa]** Em 400 experimentos Monte Carlo do desenho da M/M/1, 100% ficaram dentro das três faixas. Na disponibilidade, 300 de 300 ficaram dentro de ±1 p.p.
- **[Estimativa]** A cobertura real do IC t de 95% na M/M/1 com ρ = 0,8 foi de 0,92 a 0,94 para L, W e U. Na disponibilidade, 0,953. Um meta-teste de cobertura com 200 sementes e limiar 179 falha 8% das vezes por acaso se a cobertura real for 0,92. **[Palpite]** O meta-teste, se existir, deve usar a disponibilidade e rodar no noturno (≈ 1,7×10⁷ unidades, ≈ 6 min com cobertura).
- **[Palpite]** Política possível: semente fixa e registrada; faixa fixa a z ≈ 4; nunca trocar de semente para passar; depois de uma mudança no consumo de aleatórios, rodar 20 a 50 sementes localmente antes de concluir que foi azar.
- **[Palpite]** O caso de Little com refugo tem uma asserção negativa didática: λ das boas × W das boas dá (1 − p)·L.

## 8. O que muda nas pesquisas anteriores

| Afirmação anterior | O que muda | Base |
| --- | --- | --- |
| g(0) = −ρ/(1−ρ)³ "sem fonte primária lida" ([literatura do motor](literatura-do-motor.md)) | **Ganha fonte para o módulo, com sinal trocado.** Whitt imprime β̄ = ρ/(1−ρ)³, **positivo**, citando Abate e Whitt (1987). Partindo do vazio, a média cresce de 0 até L, e o viés é **−100** (integração própria: −100,07). Quem copiar a fórmula de Whitt precisa trocar o sinal | [Whitt 1989, WSC, p. 108](https://informs-sim.org/wsc89papers/1989_0014.pdf) |
| σ̄² = 1.800 "atribuída a Whitt (1989), não lido" | **Confirmada na primária** (eq. 5). O ε da eq. 3 é a largura total; 1,73×10⁵ vale para ±5% de meia-largura | [Whitt 1989, WSC](https://informs-sim.org/wsc89papers/1989_0014.pdf) |
| W: variância por cliente ≈ 1,6×10³ (±20%), "~10⁵ clientes" para ±5% ([aquecimento](aquecimento-em-simulacao-didatica.md)) | **Refinada para ≈ 1,9–2,0×10³ e ≈ 1,2×10⁵ clientes** (≈ 1,5×10⁵ unidades). Fica dentro da faixa antiga, perto do topo | Monte Carlo próprio, três desenhos |
| τ ≈ 1/(1−√ρ)², "de Morse" ([aquecimento](aquecimento-em-simulacao-didatica.md)) | **Atribuição errada.** Morse cunhou o termo, mas definiu outra coisa: o tempo médio para um desvio voltar 1/e do caminho até L, com escala (1−ρ)⁻². A fórmula está em Dieker e Warren. Perto de ρ = 1 ela vale ≈ 4/(1−ρ)², a mesma escala com outra constante | [Morse 1955, IDEAS](https://ideas.repec.org/a/inm/oropre/v3y1955i3p255-261.html) e [revisão do CWI](https://ir.cwi.nl/pub/6514/6514D.pdf) (trechos); [Dieker e Warren](https://arxiv.org/pdf/0808.0513) |
| Critério "L = 4 e W = 5 dentro do IC de 95%", repetido com várias sementes e cobertura ≈ 95% ([aquecimento](aquecimento-em-simulacao-didatica.md); linha 6b do roteiro) | **Trocado por faixa fixa a z ≈ 4.** A cobertura medida na M/M/1 é 0,92–0,94, então um meta-teste que espera 95% falha por acaso | Seção 7 |
| Desenho de n·T ≈ 2×10⁵ para o regime ([aquecimento](aquecimento-em-simulacao-didatica.md)) | **Mais barato para PR:** 8,5×10⁴ unidades com ±15% em L; a versão de ±5% fica para o noturno | Seção 7 |
| Burke e Jackson "teoremas não verificados" ([aquecimento](aquecimento-em-simulacao-didatica.md)) | **Verificados** em notas de aula do MIT; o tempo de relaxação da série é o do gargalo | [Modiano](https://ocw.mit.edu/courses/6-263j-data-communication-networks-fall-2002/42cb7759de031ae20aae04632773fef4_Lecture7.pdf); [Dieker e Warren](https://arxiv.org/pdf/0808.0513) |

## 9. Decisões abertas do sub-plano 6b

As opções abaixo saem das seções anteriores. A escolha é do usuário, no plano.

| Decisão | Opções | O que a evidência diz |
| --- | --- | --- |
| Lead time das peças que atravessam o corte | (1) inteiro, por saída; (2) inteiro, por chegada; (3) só a parte na janela | (1) é o que o motor faz e o que o Arena faz pelo mecanismo; (2) exige seguir peças além de T; (3) fecha Little, mas muda o significado e Kim e Whitt a desaconselham |
| Little no teste unitário do corte | LL.2 peça a peça (exato, 10⁻⁹); L̄ ≈ λ̄W̄ natural com tolerância; os dois | LL.2 é identidade; o natural tem borda O(1/(T − c)), que em regime se cancela em média |
| Tempo das peças refugadas | somar num acumulador próprio; deixar Little com refugo só no LL.2 | Sem isso, Little com λ e W das boas erra por (1 − p) |
| Médias no tempo no corte | zerar a área e manter valor e instante; outra regra | Só a primeira bate com a definição da média na janela; o FlexSim mostra o defeito da alternativa |
| Evento exatamente em c | janela [c, T); (c, T] | Nenhuma fonte; as fatias já são [início, fim) |
| Séries por intervalo | desde t = 0 com o corte marcado; só a janela | A RN-SIM-008 já pede o marcador; o MSER-5 e o fluxo das ferramentas usam a série sem corte |
| Fatia que contém c | minutos inteiros; partir a fatia; só marcar | `warmupMin` aceita fração hoje |
| Aquecimento 0 no regime | aceitar (corrida piloto); rejeitar (igual ao turno); aceitar com aviso | A RN-SIM-007 e o esquema aceitam 0; o roteiro diz `INVALID_PLANT` "sem aquecimento" |
| Aquecimento longo | só o erro de ≥ duração; aviso acima de 20% | 10–20% (Simio) e 4× (Robinson) são regras de bolso, não teoria |
| Critério dos testes da literatura | faixa fixa a z ≈ 4; alvo no IC de 95%; IC próprio com folga | A faixa fixa quase nunca falha por acaso e mede o tamanho do erro |
| PR ou noturno | M/M/1 de ±15%, Little, disponibilidade e determinísticos no PR; M/M/1 de ±5% e meta-teste de cobertura no noturno | A M/M/1 de PR custa ≈ 1,8 s com cobertura, e a precisa ≈ 15 s; a disponibilidade não foi medida |
| Teste que dependa do corte | só unitário; literatura com janela curta (≈ 1,4×10³ replicações) | O teste longo passa mesmo com o corte quebrado |
| Linha em série | determinística (igualdades); exponencial com buffers grandes (Jackson) | "1/maior tempo" só vale com tempos fixos |

## Lacunas

- Nenhuma documentação oficial de Arena, Simio, AnyLogic, FlexSim, Simul8, Plant Simulation ou ProModel diz o que acontece com a peça que atravessa o corte, com a máquina em reparo ou bloqueada no corte, com o evento exatamente em c ou com aquecimento ≥ duração. O comportamento do Arena é inferido do mecanismo.
- A ajuda do AnyLogic devolveu 403. As páginas antigas do FlexSim, do Plant Simulation e do ProModel redirecionam. Do FlexSim, só há fóruns de usuários.
- Não foram lidos: Law, Banks et al. e Robinson (livros); o suplemento técnico de Kim e Whitt; Glynn e Whitt (1986, 1989); Whitt, *Management Science* 1989; Abate e Whitt (1987); Burke (1956) e Jackson (1957) no original; Morse (1955), só por trecho; o texto de *Factory Physics*.
- Kim e Whitt tratam a média por **chegada**. A identidade e o cancelamento em média para a média por **saída** são derivações próprias.
- A variância da disponibilidade e a fórmula do reinício do ciclo não têm fonte publicada encontrada. A variância do L total de uma série de Jackson e o viés de W com eliminação não foram calculados.
- Os custos em segundos são proporcionais a uma única medição do 6a. O custo da disponibilidade não foi medido.
- Não há diretriz publicada para testes estatísticos de simuladores em CI. Dutta et al. estudam projetos de aprendizado de máquina.
