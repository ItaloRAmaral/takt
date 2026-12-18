# Referências

> **Resumo.** Bibliografia que embasa o Takt e o que cada obra sustenta. A literatura valida a engenharia do motor e a didática; ela não valida a demanda.

Atualizado em 16/12/2026.

**Regra:** toda referência usada no produto, nos PDRs ou nos ADRs entra neste arquivo, com o que ela embasa. Pesquisas completas ficam em [`../research/`](../research/README.md).

**Atenção:** edições, anos e páginas devem ser conferidos na obra antes de serem citados em material público.

## Engenharia e simulação

| Obra | O que embasa |
| --- | --- |
| Hopp, W. J.; Spearman, M. L. *Factory Physics*. 3. ed. | Vazão e gargalo em linhas em série, capacidade de estações paralelas, variabilidade e filas |
| Law, A. M. *Simulation Modeling and Analysis*. 5. ed. | Distribuições de entrada, número de replicações, intervalos de confiança, validação de modelos |
| Little, J. D. C. "A proof for the queuing formula L = λW". *Operations Research*, 1961 | Lei de Little (WIP = vazão × lead time) |
| Kleinrock, L. *Queueing Systems*, v. 1 | Fila M/M/1 (utilização, itens no sistema, tempo no sistema) e M/M/1/K (fração de chegadas perdidas p_K) |
| Nakajima, S. *Introduction to TPM* | Definição de OEE e de suas três perdas |

## Ensino com simulação

| Obra | O que embasa |
| --- | --- |
| Dessouky, M. et al. "Virtual Factory Teaching System". *IIE Transactions*, 2001 | Precedente de simulador web de fábrica para ensino; separação entre modelo e interface |
| Simulador web de fábrica virtual, *Winter Simulation Conference*, 2004 ([PDF](https://www.informs-sim.org/wsc04papers/282.pdf)) | Precedente de arquitetura web para simulação de fábrica |

## Análise de saída e aquecimento da simulação

Fonte: pesquisa [Aquecimento em simulação didática](../research/aquecimento-em-simulacao-didatica.md) (20/10/2026). A coluna "Lido" indica se o texto foi lido na íntegra, só pelo resumo ou de forma indireta.

| Obra | O que embasa | Lido |
| --- | --- | --- |
| Law, A. M. *Simulation Modeling and Analysis*. 5. ed. McGraw-Hill, 2015 (cap. 9) | Simulação terminante × regime estável, replicação/deleção | Indireto, pelos tutoriais da WSC |
| Law, A. M. "Design and Analysis of Simulation Experiments Using Three Simple Statistical Formulas". WSC 2023 ([PDF](https://www.informs-sim.org/wsc23papers/124.pdf)) | Exemplo da fábrica de 8 h/dia analisada em regime estável; intervalo de confiança por replicações | Sim |
| Law, A. M. "Statistical Analysis of Simulation Output Data: The Practical State of the Art". WSC 2004 ([PDF](https://www.informs-sim.org/wsc04papers/009.pdf)) | Análise de saída, viés de inicialização | Sim |
| Law, A. M.; McComas, M. G. "Simulation of Manufacturing Systems". WSC 1997 ([PDF](https://www.informs-sim.org/wsc97papers/0086.PDF)) | Manufatura costuma ser estudada em regime estável | Sim |
| Banks, J.; Carson, J. S.; Nelson, B. L.; Nicol, D. M. *Discrete-Event System Simulation*. 5. ed. Prentice-Hall, 2010 (cap. 11) | Classificação pelo objetivo do estudo; número de replicações; inicialização inteligente | Indireto, por slides do capítulo |
| Robinson, S. *Simulation: The Practice of Model Development and Use*. 2. ed. Palgrave Macmillan, 2014 (cap. 9) | Condições iniciais, aquecimento, replicações × corrida longa | Só o sumário |
| Robinson, S. "A Statistical Process Control Approach for Estimating the Warm-up Period". WSC 2002 ([PDF](https://www.informs-sim.org/wsc02papers/055.pdf)) | Duração da corrida ≥ 4× o aquecimento | Sim |
| Alexopoulos, C.; Goldsman, D. "To Batch or Not to Batch". WSC 2003 ([PDF](https://www.informs-sim.org/wsc03papers/059.pdf)) | Replicações × batch means | Sim |
| Alexopoulos, C.; Kim, S.-H. "Output Data Analysis for Simulations". WSC 2002 ([PDF](https://www.informs-sim.org/wsc02papers/012.pdf)) | Mais replicações não reduzem o viés inicial | Sim |
| Welch, P. D. "The Statistical Analysis of Simulation Results". In: *The Computer Performance Modeling Handbook*. Academic Press, 1983 | Procedimento gráfico de Welch | Não |
| White, K. P. "An Effective Truncation Heuristic for Bias Reduction in Simulation Output". *Simulation* 69(6), 1997 | Origem do MSER | Indireto |
| White, K. P.; Cobb, M. J.; Spratt, S. C. "A Comparison of Five Steady-State Truncation Heuristics for Simulation". WSC 2000 | MSER-5 | Indireto |
| Hoad, K.; Robinson, S.; Davies, R. "Automating Warm-up Length Estimation". *JORS* 61(9), 2010 (DOI 10.1057/jors.2009.87) e WSC 2008 ([PDF](https://www.informs-sim.org/wsc08papers/063.pdf)) | MSER-5 como único método robusto para automação (projeto AutoSimOA) | WSC na íntegra; JORS pelo resumo |
| Hoad, K.; Robinson, S.; Davies, R. "Automated Selection of the Number of Replications for a Discrete-Event Simulation". *JORS* 61(11), 2010 | Número automático de replicações | Resumo |
| Hoad, K.; Robinson, S. "Implementing MSER-5 in Commercial Simulation Software and Its Wider Implications". WSC 2011 ([PDF](https://www.informs-sim.org/wsc11papers/044.pdf)) | Requisitos práticos: séries desagregadas, média entre replicações | Sim |
| Franklin, W. W.; White, K. P. "Stationarity Tests and MSER-5". WSC 2008 ([PDF](https://www.informs-sim.org/wsc08papers/064.pdf)) | Intuição e limites do MSER-5 | Sim |
| Mahajan, P. S.; Ingalls, R. G. "Evaluation of Methods Used to Detect Warm-up Period in Steady State Simulation". WSC 2004 ([PDF](https://www.informs-sim.org/wsc04papers/080.pdf)) | Nenhum método funciona em alta utilização com corridas curtas | Sim |
| Pasupathy, R.; Schmeiser, B. "The Initial Transient in Steady-State Point Estimation". WSC 2010 ([PDF](https://www.informs-sim.org/wsc10papers/017.pdf)) | Fundamento do critério MSER | Sim |
| Sánchez, P. J.; White, K. P. "Interval Estimation Using Replication/Deletion and MSER Truncation". WSC 2011 ([PDF](https://www.informs-sim.org/wsc11papers/043.pdf)) | MSER com replicações | Sim |
| White, K. P.; Robinson, S. "The Problem of the Initial Transient (Again), or Why MSER Works". *Journal of Simulation* 4(4), 2010 | Defesa do MSER | Resumo |
| Wang, R. J.; Glynn, P. W. "On the Marginal Standard Error Rule...". *ACM TOMACS* 27(1), 2016 | Contraexemplos ao MSER | Resumo |
| Ni, E. C.; Henderson, S. G. "How Hard Are Steady-State Queueing Simulations?". *ACM TOMACS*, 2015 ([PDF](https://people.orie.cornell.edu/shane/pubs/howhard.pdf)) | Escala do viés e da variância com a utilização | Sim |
| Whitt, W. "Planning Queueing Simulations". *Management Science* 35(11), 1989 | Duração de corridas para validar filas | Não |
| Madansky, A. "Optimal Conditions for a Simulation of the M/M/1 Queue". *Operations Research* 24(3), 1976 | Começar vazio minimiza o erro quadrático para corridas longas | Resumo |
| Little, J. D. C. "Little's Law as Viewed on Its 50th Anniversary". *Operations Research* 59(3), 2011 (DOI 10.1287/opre.1110.0940) | Lei de Little exata em janelas finitas (LL.1 e LL.2): teste unitário exato do motor | Sim |
| Glasserman, P.; Yao, D. D. "Some Guidelines and Guarantees for Common Random Numbers". *Management Science* 38(6), 1992 | Números aleatórios comuns entre cenários | Sim |

Documentação de ferramentas consultada (aquecimento em produtos comerciais): ajuda do Simul8, fórum do Simio, fórum do FlexSim, ajuda do Siemens Plant Simulation v15 e do ProModel. Os links estão no relatório da pesquisa.

## Geração de números aleatórios

Pesquisa rápida de 20/10/2026, para a escolha do gerador do motor.

| Obra | O que embasa | Lido |
| --- | --- | --- |
| L'Ecuyer, P. "Good Parameters and Implementations for Combined Multiple Recursive Random Number Generators". *Operations Research* 47(1), 1999 | Definição do MRG32k3a | Não (citado pelas fontes abaixo) |
| L'Ecuyer, P.; Simard, R.; Chen, E. J.; Kelton, W. D. "An Object-Oriented Random-Number Package with Many Long Streams and Substreams". *Operations Research* 50(6):1073–1075, 2002 (DOI [10.1287/opre.50.6.1073.358](https://pubsonline.informs.org/doi/suppl/10.1287/opre.50.6.1073.358)) | Pacote RngStreams: sequências e subsequências independentes; implementações de referência em C, C++ e Java | Resumo |
| L'Ecuyer, P. et al. Artigo da *Winter Simulation Conference* 2001 ([PDF](https://informs-sim.org/wsc01papers/012.PDF)) | O pacote de sequências foi implementado no Arena e no AutoMod | Trecho |
| MathWorks. "Creating and Controlling a Random Number Stream" ([documentação](https://www.mathworks.com/help/matlab/math/creating-and-controlling-a-random-number-stream.html)) | MRG32k3a no MATLAB: período 2^191, sequências e subsequências | Trecho |
| ns-3 / ns-2. Documentação de geração de números aleatórios ([ns-2](https://www.isi.edu/websites/nsnam/ns/doc/node267.html); [ns-3 RngStream](https://www.nsnam.org/docs/release/3.9/doxygen/classns3_1_1_rng_stream.html)) | MRG32k3a como gerador padrão de simuladores de rede | Trecho |
| Intel oneMKL, "mrg32k3a" ([documentação](https://www.intel.com/content/www/us/en/docs/onemkl/developer-reference-dpcpp/2025-2/mrg32k3a-001.html)); NVIDIA cuRAND, "Testing" ([documentação](https://docs.nvidia.com/cuda/archive/13.4.1/curand/testing.html)) | MRG32k3a em bibliotecas numéricas; resultados no BigCrush | Trecho |
| "Assessing the Stochastic Properties of Modern Pseudo-Random Generators for Parallel Computing". arXiv:2605.18227, 2026 ([PDF](https://arxiv.org/pdf/2605.18227)) | Qualidade do MRG32k3a com muitos estados iniciais (pré-publicação, sem revisão por pares) | Trecho |
| Vigna, S. Implementação de MRG32k3a sem testes condicionais ([repositório](https://awesome.ecosyste.ms/projects/github.com%2Fvigna%2Fmrg32k3a)) | Implementação alternativa de referência, com saída idêntica à original | Trecho |
| Schmeiser, B. W.; Kachitvichyanukul, V. "Correlation Induction without the Inverse Transformation". WSC 1986 | Métodos de rejeição dessincronizam os fluxos; inversão os mantém | Trecho |
| Glasserman, P.; Yao, D. D. "Some Guidelines and Guarantees for Common Random Numbers". *Management Science* 38(6):884–908, 1992 ([PDF](https://business.columbia.edu/sites/default/files-efs/pubfiles/4261/glasserman_yao_guidelines.pdf)) | Ganho dos números aleatórios comuns depende de monotonicidade | Sim (pesquisa anterior) |
| Haas, P. Notas de aula CS 590M, UMass ([slides](https://people.cs.umass.edu/~phaas/CS590M/slides/slecture11h.pdf)) | Sincronização e fluxos dedicados por variável aleatória | Trecho |
| Runuran (pacote R), "use.aux.urng" ([documentação](https://rdrr.io/cran/Runuran/man/use.aux.urng-method.html)) | Inversão cria fluxos correlacionados a partir dos mesmos uniformes | Trecho |
| Wichura, M. J. "Algorithm AS 241: The Percentage Points of the Normal Distribution". *Applied Statistics* 37(3):477–484, 1988 ([PDF](https://csg.sph.umich.edu/abecasis/gas_power_calculator/algorithm-as-241-the-percentage-points-of-the-normal-distribution.pdf)) | Inversa da normal com cerca de 16 dígitos de precisão | Trecho |
| R Core. `qnorm.c` ([código](https://svn.r-project.org/browse/R/trunk/src/nmath/qnorm.c?peg=11368)) | O R usa o AS 241, com melhorias nas caudas | Trecho |
| SAS. "The Inverse CDF Method" ([blog](https://blogs.sas.com/content/iml/2013/07/22/the-inverse-cdf-method.html)) | Normal truncada pela inversão em [F(a), F(b)] | Trecho |
| GNU Octave, `triinv` ([documentação](https://octave.sourceforge.io/statistics/function/triinv.html)) | Referência para conferir a inversa da triangular | Trecho |
| pure-rand (npm) ([README](https://cdn.jsdelivr.net/npm/pure-rand@8.4.0/README.md)) | Alternativa em JavaScript: xoroshiro128+, com saltos | Trecho |
| stdlib (npm), `@stdlib/random-base-mt19937` ([README](https://github.com/stdlib-js/random-base-mt19937/blob/umd/README.md)) | Alternativa em JavaScript: Mersenne Twister | Trecho |

## Literatura do motor (conferência do roteiro)

Fonte: pesquisa [Literatura do motor](../research/literatura-do-motor.md) (04/11/2026), com a lista completa (cerca de 50 itens) e os rótulos de fato, estimativa e palpite. Abaixo, as fontes primárias que mudam o [roteiro do motor](../plans/2026-11-04-roteiro-motor.md).

| Fonte | O que embasa |
| --- | --- |
| L'Ecuyer, P. RngStreams: [`RngStream.c`](https://www-labs.iro.umontreal.ca/~lecuyer/myftp/streams00/c/RngStream.c) e [`test2RngStream.res`](https://www-labs.iro.umontreal.ca/~lecuyer/myftp/streams00/c/test2RngStream.res) (uso não comercial); [versão no GitHub](https://github.com/umontreal-simul/RngStreams) (Apache 2.0), com o [`tests/test2RngStream.res`](https://github.com/umontreal-simul/RngStreams/blob/b47f576/tests/test2RngStream.res) no commit `b47f576` (lido em 04/11/2026) | Saída oficial para conferir o gerador; licença do código de partida; dados de teste do gerador do motor (`libs/sim-engine/src/rng/mrg32k3a.spec.ts`) |
| Noll, L.; Vo, K.; Eastlake 3rd, D.; Hansen, T. [RFC 9923: The FNV Non-Cryptographic Hash Algorithm](https://www.rfc-editor.org/rfc/rfc9923). Independent Submission, fev. 2026 (o *draft* `draft-eastlake-fnv` publicado como RFC) | Constantes do FNV-1a de 64 bits (seção 2) e vetores de teste (`FNV64svalues` e `FNV64bvalues`, seção 8.3), usados só como dado no índice da sequência do motor (`libs/sim-engine/src/rng/stream-index.spec.ts`) |
| L'Ecuyer, P.; Munger, D.; Oreshkin, B.; Simard, R. "Random numbers for parallel computers". *Math. Comput. Simul.* 135, 2017 ([preprint](https://www.gerad.ca/papers/G-2015-35.pdf)); ns-3, [Random Variables](https://www.nsnam.org/docs/manual/html/random-variables.html) | Sequência por fonte de aleatoriedade; número fixo de sequência por variável |
| West, G. "Better approximations to cumulative normal functions". *Wilmott Magazine*, 2005 ([PDF](https://s2.smu.edu/~aleskovs/emis/sqc2/accuratecumnorm.pdf)), Figura 2: o algoritmo de Hart, J. F. et al. *Computer Approximations*, Wiley, 1968 | Φ e Q do motor (`libs/sim-engine/src/distributions/normal.ts`); precisão relativa medida em [Precisão da normal](../research/precisao-da-normal.md) |
| Marsaglia, G. "Evaluating the Normal Distribution". *J. Stat. Software* 11(4), 2004 ([artigo](https://www.jstatsoft.org/article/view/v011i04)), CC-BY 3.0 | Alternativa estudada para Φ na cauda; confirma a perda de precisão relativa de Hart |
| Abramowitz, M.; Stegun, I. A. *Handbook of Mathematical Functions*, 26.2.14 ([p. 932](https://personal.math.ubc.ca/~cbm/aands/page_932.htm)) | Fração contínua de Laplace para Q: referência de alta precisão dos testes e alternativa estudada |
| Python 3.10.12, [`statistics.NormalDist`](https://docs.python.org/3.10/library/statistics.html#statistics.NormalDist) e [`decimal`](https://docs.python.org/3.10/library/decimal.html) | Gerador das referências da normal: `inv_cdf` (o mesmo AS 241) e Φ, Q e a normal truncada com 100 algarismos |
| StatLib, [AS 241](https://lib.stat.cmu.edu/apstat/241); R, `qnorm.c`, `pnorm.c` e `qt.c` ([código](https://github.com/wch/r-source/tree/trunk/src/nmath)) | Inversa da normal; função de distribuição da normal (Cody); quantil da t |
| Botev, Z. 2017, *JRSS-B* 79(1) ([arXiv](https://arxiv.org/abs/1603.04166)) e o pacote R TruncatedNormal | Normal truncada com o intervalo numa cauda |
| NIST/SEMATECH. [Valores críticos da t](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3672.htm) | Conferência da tabela do quantil da t |
| ECMA-262, [funções do objeto Math](https://tc39.es/ecma262/multipage/numbers-and-dates.html); V8, commits [08be4445f6](https://github.com/v8/v8/commit/08be4445f60b3470b2b3130c97d41f09472bd076) (`log`) e [e5bb55463b](https://github.com/v8/v8/commit/e5bb55463b592ea0cb9480736146941c10e6bb62) (`exp`); SpiderMonkey, `jsmath.cpp`; JavaScriptCore, `MathCommon.h` | D4: só `sqrt` e as quatro operações são exatos; cada motor usa outra biblioteca matemática |
| fdlibm 5.3, [netlib](https://www.netlib.org/fdlibm/): `e_log.c` (1.3) e `e_exp.c` (1.6), licença da Sun Microsystems (uso, cópia e modificação livres, preservando o aviso) | Oráculo do port de `log` e `exp` (D4); erro "less than 1 ulp" |
| Playwright, [notas de versão](https://playwright.dev/docs/release-notes) (1.65); Vitest, [modo navegador](https://vitest.dev/guide/browser/) e [comandos](https://vitest.dev/guide/browser/commands); V8, [`ieee754.cc`](https://raw.githubusercontent.com/nodejs/node/main/deps/v8/src/base/ieee754.cc); WebKit, [`MathCommon.h`](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/JavaScriptCore/runtime/MathCommon.h) | Medição de `log` e `exp` entre motores ([pesquisa](../research/precisao-de-log-e-exp.md)) |
| Lefèvre, V. [testlibm](https://www.vinc17.net/research/testlibm/index.en.html) | Casos difíceis de arredondamento; sem licença declarada, não usados (casos "quase difíceis" próprios no lugar) |
| GitHub. [Cobrança do Actions](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions) | Executores padrão gratuitos em repositório público (medição em macOS e Windows) |
| GitHub. [Executores hospedados pelo GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) (lido em 30/11/2026) | O executor Linux padrão (`ubuntu-latest`) tem 4 CPUs e 16 GB em repositório público, e 2 CPUs e 8 GB em privado: o `concurrency: 4` da Stryker já ocupa o executor do CI noturno |
| GitHub. [Sintaxe de workflow, `shell`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepsshell) | Sem `shell`, o passo roda com `bash -e`; com `shell: bash`, com `-eo pipefail` (o `compare` atrás do `tee`) |
| Little, J. D. C. 2011, *Operations Research* 59(3) ([DOI](https://pubsonline.informs.org/doi/10.1287/opre.1110.0940)) | LL.2 (janela com peças no início e no fim) no teste do turno |
| Dieker, A. B.; Warren, J. 2010, *Math. Oper. Res.* 35 ([arXiv](https://arxiv.org/abs/0808.0513)) | Tempo de relaxação do M/M/1, τ = 1/(μ(1 − √ρ)²) |
| AutoSimOA (Hoad, Robinson e Davies), relatórios do [projeto](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/); Hoad e Robinson, [WSC 2011](https://www.informs-sim.org/wsc11papers/044.pdf); Pasupathy e Schmeiser, [WSC 2010](https://www.informs-sim.org/wsc10papers/017.pdf) | Valores do MSER-5 (5 piloto, lotes de 5, +10%, 10 tentativas); maior corte entre indicadores; corte pequeno quando o viés é menor que o ruído |
| Law, A. M. [WSC 2004](https://www.informs-sim.org/wsc04papers/009.pdf) | Replicação/deleção e IC pela t |
| Roser, C.; Nakano, M.; Tanaka, M. "A practical bottleneck detection method", WSC 2001 ([preprint](https://www.allaboutlean.com/wp-content/uploads/2014/05/2001_Roser_WSC-A-Practical-Bottleneck-Detection-Method_Preprint.pdf)) | Limites do gargalo pela maior utilização e pela fila; período ativo |
| Universidade de Twente, [tutorial do Plant Simulation](https://www.utwente.nl/en/bms/iebis/staff/mes/plantsimulation/tutorialplantsimulation2404-v20250502.pdf) (2025); Simio, ["Anatomy of objects: Server"](https://textbook.simio.com/Workbook6/the-anatomy-of-objects-server.html); [ajuda do Simul8](https://support.minitab.com/en-us/simul8/help-and-how-to/build-a-simulation/conveyors/) | Fila na estação, bloqueio, esteira e relógio das falhas nas ferramentas |

## Saída das replicações (sub-plano 6)

Fonte: pesquisa [Saída das replicações](../research/saida-das-replicacoes.md) (30/11/2026), com as notas completas em `docs/research/notes/subplano-6/`.

| Fonte | O que embasa |
| --- | --- |
| Law, A. M. "Design and Analysis of Simulation Experiments Using Three Simple Statistical Formulas", [WSC 2023](https://www.informs-sim.org/wsc23papers/124.pdf) | IC pela t sobre replicações; diferença pareada por replicação (seção 6), usada no gargalo não distinguível |
| Nakayama, M. K. "Statistical Analysis of Simulation Output", [WSC 2008](https://www.informs-sim.org/wsc08papers/009.pdf) | Cobertura do IC t com saídas assimétricas; probabilidades como média de indicadoras |
| Abramowitz, M.; Stegun, I. A. *Handbook of Mathematical Functions*, NBS AMS 55, 10ª tiragem (1972), 26.7.3 e 26.7.4, [p. 948](https://personal.math.ubc.ca/~cbm/aands/page_948.htm) e [errata, p. II](https://personal.math.ubc.ca/~cbm/aands/page_II.jpg) | Função de distribuição exata da t com ν inteiro, para gerar a tabela de t₀,₉₇₅ |
| Hill, G. W. "Algorithm 396: Student's t-quantiles", *CACM* 13(10), 1970 ([tradução de A. Miller](https://jblevins.org/mirror/amiller/cacm396.f90)) | Formas fechadas para ν = 1 e 2, que conferem a tabela |
| NIST/SEMATECH e-Handbook, [tabela da t](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3672.htm) | Conferência da tabela de t₀,₉₇₅ |
| Goldsman, D.; Kim, S.-H.; Nelson, B. L. "Statistical Selection of the Best System", [WSC 2005](https://www.informs-sim.org/wsc05papers/018.pdf) | "Maior média" e "mais provável" como perguntas diferentes: gargalo pela maior fração ativa média, contagem como complemento |
| Roser, C.; Nakano, M.; Tanaka, M. "Shifting Bottleneck Detection", [WSC 2002](https://www.informs-sim.org/wsc02papers/145.pdf); "Comparison of Bottleneck Detection Methods for AGV Systems", [WSC 2003](https://www.informs-sim.org/wsc03papers/147.pdf) | Fração ativa como "método da utilização", seus limites com bloqueio; período ativo como evolução |
| Whitt, W. "Simulation Run Length Planning", [WSC 1989](https://www.columbia.edu/~ww2040/planning.pdf); "Analysis for the Design of Simulation Experiments", [Handbooks in OR & MS 13, 2006](https://www.columbia.edu/~ww2040/designPaper.pdf) | Transiente da fila na escala (1 − ρ)⁻²: o aviso do turno se justifica, mas um limite fixo só vale para um ciclo e uma variabilidade |
| Haas, P. J. "Estimating Nonlinear Functions of Means", [slides CS 590M, UMass](https://people.cs.umass.edu/~phaas/CS590M/slides/slecture08h.pdf); innius, ["average OEE over all my shifts"](https://innius.zohodesk.eu/portal/en/kb/articles/why-does-the-average-oee-over-all-my-shifts-not-equal-the-total-oee) | Razão agregada como alternativa à média condicional; o OEE médio não é o produto das médias de D, P e Q |
| Rossetti, M. D. [*Simulation Modeling and Arena*](https://rossetti.github.io/RossettiArenaBook/), caps. 3 e 5 | Pelo menos duas replicações para um IC; o "Insufficient" do Arena é de *batch means* |
| Monks, T. et al. STRESS-DES, *Journal of Simulation* 13(1), 2019 (DOI 10.1080/17477778.2018.1442155; [checklist](https://pythonhealthdatascience.github.io/stars/pages/research/stress.html)); Heather, A. et al., *Journal of Simulation*, 2025 ([arXiv](https://arxiv.org/html/2501.13137)) | Versão do motor, gerador e semente no resultado |
| [Semantic Versioning 2.0.0](https://semver.org/) | Versão ligada a uma API pública declarada: o resultado diferente para a mesma entrada fica declarado como mudança de versão |
| Ciw, ["How to Detect Deadlock"](https://ciw.readthedocs.io/en/latest/Guides/System/deadlock.html) | Linha travada tratada como medida da execução |

## Corte do aquecimento e testes em regime (sub-plano 6b)

Fonte: pesquisa [Corte do aquecimento e testes em regime](../research/corte-do-aquecimento-e-testes-em-regime.md) (02/12/2026), com as notas completas em `docs/research/notes/regime-estavel/`. Dieker e Warren, Sargent (2010) e Robinson (2002), também usados nela, estão nas seções acima.

| Fonte | O que embasa |
| --- | --- |
| Kim, S.-H.; Whitt, W. "Statistical Analysis with Little's Law". *Operations Research* 61(4):1030–1045, 2013 ([PDF](https://www.columbia.edu/~ww2040/LL_OR.pdf)) | Média direta de W por chegada; diferença exata entre L̄/λ̄ e W̄ (Teorema 2); estimador refinado; recomendação de não forçar a igualdade com a visão interna |
| Little, J. D. C. 2011, *Operations Research* 59(3), cópias lidas: [PDF na UMass](https://people.cs.umass.edu/~emery/classes/cmpsci691st/readings/OS/Littles-Law-50-Years-Later.pdf) e [reimpressão do PPI](https://projectproduction.org/journal/reprint-littles-law-as-viewed-on-its-50th-anniversary/) | LL.2 na janela depois do corte; W como "idade incremental" |
| Whitt, W. "Simulation Run Length Planning". WSC 1989, p. 106–112 ([digitalização](https://informs-sim.org/wsc89papers/1989_0014.pdf)), lido nas p. 106–109 | σ̄² da M/M/1, comprimento de corrida (ε é a largura total), módulo do viés ρ/(1−ρ)³ citado de Abate e Whitt (1987), aproximação de tráfego pesado |
| Kelton, W. D.; Sadowski, R. P.; Zupick, N. B. *Simulation with Arena*. 6. ed., 2014, §7.2.1–7.2.2 e cap. 4 ([cópia em servidor de curso](https://eclass.aegean.gr/modules/document/file.php/211226/%CE%94%CE%B9%CE%B4%CE%B1%CE%BA%CF%84%CE%B9%CE%BA%CF%8C%20%CE%A5%CE%BB%CE%B9%CE%BA%CF%8C%20%CE%A7%CE%B5%CE%B9%CE%BC%CE%B5%CF%81%CE%B9%CE%BD%CF%8C%202021-22/Simulation%20with%20Arena-Kelton%206th%202014.pdf)) | Aquecimento zera acumuladores e mantém o estado; tempo no sistema pelo atributo de chegada; um só aquecimento para todas as saídas; duração inclui o aquecimento; séries sem corte para escolher o aquecimento |
| Joines, J. A.; Roberts, S. D. *Simulation Modeling with Simio: A Workbook*. 6. ed., [cap. 11](https://textbook.simio.com/Workbook6/simulation-output-analysis.html) | Zerar as estatísticas, não o sistema; aquecimento até 10–20% da replicação |
| Simul8 Help, ["Warm Up Period"](https://support.minitab.com/en-us/simul8/help-and-how-to/build-a-simulation/clock/warm-up-period/) | Aquecimento antes de coletar resultados; reinício do relógio exibido |
| AutoSimOA (Warwick), ["Warm-up methods"](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/current_work/website_warmup_methods_total_doc.pdf) | Definição do MSER e do MSER-5 sobre a série desde a primeira observação |
| AnyLogic Help, [`TimeMeasureEnd`](https://www.anylogic.help/library-reference-guides/process-modeling-library/timemeasureend.html) (só trecho de busca; a página deu 403) | `resetStats()` sem regra documentada para quem atravessa o reset |
| Fóruns FlexSim/Autodesk (usuários, não documentação oficial): [tracked variables](https://forums.autodesk.com/t5/flexsim-forum/tracked-variables/m-p/13484942), [statistics collector](https://forums.autodesk.com/t5/flexsim-forum/how-can-i-generate-a-statistic-report-only-from-certain-times/m-p/13544008), [experimenter](https://forums.autodesk.com/t5/flexsim-forum/flexsim-experimenter/m-p/13526174) | Duração inclui o aquecimento; acumuladores que o reset não zera como classe de defeito |
| Modiano, E. "Burke's Theorem and Networks of Queues", MIT 6.263J, 2002 ([aula 7](https://ocw.mit.edu/courses/6-263j-data-communication-networks-fall-2002/42cb7759de031ae20aae04632773fef4_Lecture7.pdf)) | Teorema de Burke e redes de Jackson: alvo M/M/1 por estação na linha em série exponencial |
| Dutta, S.; Arunachalam, A.; Misailovic, S. "To Seed or Not to Seed?". ICST 2022 ([PDF](https://cs.cornell.edu/~saikatd/papers/seeds-icst22.pdf)) | Semente fixa e registrada; testes intermitentes |
| Morse, P. M. "Stochastic Properties of Waiting Lines". *Operations Research* 3(3):255–261, 1955 ([IDEAS](https://ideas.repec.org/a/inm/oropre/v3y1955i3p255-261.html), trecho); revisão do CWI ([PDF](https://ir.cwi.nl/pub/6514/6514D.pdf), trecho) | O termo "tempo de relaxação" é de Morse, com outra definição; a fórmula 1/(1−√ρ)² não é dele |
| Angus, J. E. *Naval Research Logistics Quarterly* 33(3):385–390, 1986 ([IDEAS](https://ideas.repec.org/a/wly/navlog/v33y1986i3p385-390.html), trecho) | Teorema central do limite para o tempo em cada estado de uma renovação alternada (disponibilidade) |
| Georgia Tech ISyE 6201, [Hw-4](https://www2.isye.gatech.edu/~spyros/courses/IE6201/Spring-07/Hw-4.pdf) (trecho de busca) | Lei do melhor caso de Hopp e Spearman, TH = min(w/T₀, r_b) |

## Continuar do turno anterior (sub-plano 6c)

Fonte: pesquisa [Continuar do turno anterior](../research/continuar-do-turno-anterior.md) (04/12/2026), com as notas completas em `docs/research/notes/continuar/`. Kim e Whitt (2013), Little (2011), Kelton et al. (2014), Hoad e Robinson (WSC 2011) e Rossetti, também usados nela, estão nas seções anteriores.

| Fonte | O que embasa |
| --- | --- |
| Law, A. M. *Simulation Modeling and Analysis*. 5. ed. McGraw-Hill, 2015 ([cópia em servidor de universidade](https://staff.universitaspahlawan.ac.id/web/upload/materials/958-materials.pdf)), Exemplos 9.7 e 9.9, §9.4.3, §9.5.1, §9.6, §3.4.1, §7.3.2 e p. 596 | Fábrica com WIP entre turnos não é terminante; parâmetro de ciclo em regime estável; estados iniciais sorteados mantêm as saídas IID; continuar os fluxos de onde pararam tira a sincronia entre cenários |
| Robinson, S. *Simulation: The Practice of Model Development and Use*. 1. ed. Wiley, 2004, §9.3.1 e §9.5.2–9.5.4 ([cópia em servidor de curso](https://lmsspada.kemdiktisaintek.go.id/pluginfile.php/123916/mod_label/intro/simulation-the-practice-of-model-development-and-use.9780470847725.21800.pdf)) | Condições iniciais tiradas do estado gravado de uma corrida anterior; paradas no início da corrida |
| Glynn, P. W. "A Non-Rectangular Sampling Plan for Estimating Steady-State Means". *Transactions of the 6th Army Conference on Applied Mathematics and Computing*, 1988, p. 965–978 ([digitalização](https://web.stanford.edu/~glynn/papers/1988/G88b.pdf)) | Réplicas que partem de um estado só: a variância entre estados não cai com o número de réplicas (eq. 3.6) |
| Currie, C. S. M.; Cheng, R. C. H. "A Practical Introduction to Analysis of Simulation Output Data". WSC 2013 ([PDF](https://informs-sim.org/wsc13papers/includes/files/028.pdf)) | Guardar o estado final de muitas corridas de aquecimento e sortear um por replicação |
| Law, A. M. "Statistical Analysis of Simulation Output Data: The Practical State of the Art". WSC 2010 ([PDF](https://www.informs-sim.org/wsc10papers/008.pdf)) | Definição de replicações independentes |
| Robinson, S. "Automated Analysis of Simulation Output Data". WSC 2005 ([PDF](https://www.informs-sim.org/wsc05papers/088.pdf)) | O protótipo anterior ao AutoSimOA estendia a execução rodando de novo |
| L'Ecuyer, P. et al. "Multiple Streams with Recurrence-Based, Counter-Based, and Splittable Random Number Generators". WSC 2021 ([PDF](https://www.informs-sim.org/wsc21papers/110.pdf)) | Uma subsequência por corrida para números aleatórios comuns |
| SSJ, interface [`RandomStream`](https://raw.githubusercontent.com/umontreal-simul/ssj/master/src/main/java/umontreal/ssj/rng/RandomStream.java) | Operações de subsequência do gerador |
| Banks, J. et al. *Discrete-Event System Simulation*, [slides do cap. 11](https://ala.cs.wmich.edu/Spring10/cs6910/lectures/Chapter11.pdf) (Western Michigan University, 2010) | Condições iniciais escolhidas de forma independente por replicação; inicialização inteligente |
| Brabazon, P. G. "Using Slithers of Simulation in a New Approach for Intelligent Initialization of Non-Terminating Systems". WSC 2008 ([PDF](https://www.informs-sim.org/wsc08papers/065.pdf)), só a introdução | Pouca atenção à inicialização inteligente desde Kelton (1989) |
| Borshchev, A. "Saving and Restoring AnyLogic 6 Model Snapshot", 2008 ([PDF](https://www.anylogic.com/upload/iblock/4e8/4e8afb3d869bc7e7989de0ab8dce09a5.pdf)) | *Snapshot* único para todas as execuções de um experimento; versão de serialização no cabeçalho |
| MathWorks: ["Specify Initial State for Simulation"](https://www.mathworks.com/help/simulink/ug/initial-state-operating-point-resume-simulation.html), ["Operating point contents checksum mismatch"](https://www.mathworks.com/help/simulink/gui/operatingpointcontentschecksummismatch.html) e ["Save SimEvents Simulation Operating Point"](https://www.mathworks.com/help/simevents/ug/save-simevents-simulation-operating-point.html) | Retomada igual à corrida ininterrupta; estado final sozinho não basta; erro por padrão quando a estrutura do modelo muda |
| SUMO, ["Saving and Loading Simulation State"](https://sumo.dlr.de/docs/Simulation/SaveAndLoad.html) | Gerador não restaurado por padrão; opção para restaurá-lo |
| Pacote R `individual`, vinheta ["Checkpoint"](https://raw.githubusercontent.com/mrc-ide/individual/master/vignettes/Checkpoint.Rmd) | Estado salvo com o gerador; proibido mudar a estrutura; formato preso à versão |
| Simul8 Help: ["start up"](https://support.minitab.com/en-us/simul8/help-and-how-to/build-a-simulation/start-up/) e ["Simulation Will Not Load"](https://support.minitab.com/en-us/simul8/help-and-how-to/troubleshooting/simulation-will-not-load/) | Peças colocadas nas filas no início; nenhum recurso de retomar um estado salvo |
| Parthasarathy, P. R. "A Transient Solution to an M/M/1 Queue: A Simple Approach". *Advances in Applied Probability* 19:997–998, 1987 ([PDF](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/36AE580FA8FC26055274E8597D712A20/S0001867800017547a.pdf/a-transient-solution-to-an-mm1-queue-a-simple-approach.pdf)) | Equações de Kolmogorov da M/M/1 com k clientes iniciais |
| Kaczynski, W. H.; Leemis, L. M.; Drew, J. H. "Transient Queueing Analysis". *INFORMS Journal on Computing* 24(1):10–28, 2012 ([PDF](https://www.math.wm.edu/~leemis/2012informsjocb.pdf)), §1 | Métodos numéricos para a fila transiente (uniformização) |

## Assistente de aquecimento e aviso do turno (sub-plano 7)

Fonte: pesquisa [Assistente de aquecimento e aviso do turno](../research/assistente-de-aquecimento-e-aviso-do-turno.md) (10/12/2026), com as notas completas e o debate de revisores em `docs/research/notes/assistente-de-aquecimento/`. Também usados nela e listados nas seções acima: Hoad e Robinson (WSC 2011); Hoad, Robinson e Davies (WSC 2008 e *JORS* 2010); White (1997); White, Cobb e Spratt (2000), agora lido na íntegra ([PDF](https://www.informs-sim.org/wsc00papers/099.PDF)); Franklin e White (2008); Mahajan e Ingalls (2004); Pasupathy e Schmeiser (2010); Sánchez e White (2011); White e Robinson (2010); Wang e Glynn (2016), agora lido na íntegra ([PDF](https://web.stanford.edu/~glynn/papers/2016/WangG16.pdf)); Whitt (1989 e 2006); Robinson (2002); Law (2015, WSC 2004 e WSC 2023); Dieker e Warren (2010); Mullen (2013); Rossetti (cap. 5); Banks et al.; o catálogo de métodos do AutoSimOA.

| Fonte | O que embasa |
| --- | --- |
| AutoSimOA (Hoad, K.; Robinson, S.; Davies, R.). "Automating discrete event simulation output analysis: automatic estimation of number of replications, warm-up period and run length", relatório do analisador final ([.doc](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc)), com as fórmulas lidas por decodificação dos objetos Equation.3 | Variante do MSER-5 (busca até restarem 5 lotes e rejeita fora da 1ª metade); validade Lsol ≤ ⌊m(b₀ − c)/2⌋; extensão de ⌊z·b₀⌋ lotes; n ≥ 100, 5 pilotos, 10 tentativas e maior corte; fatias de tempo em vez de dados por entidade; dados cíclicos fora do escopo |
| AutoSimOA. "Automating warm-up length estimation. Part 2: MSER-5 – a full analysis", 2008 ([.doc](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part2_mser5_a_full_analysis.doc)) | Corte subestimado com viés fraco ou que cai depressa; média das pilotos melhora o corte e aumenta o falso mínimo no fim; extensão em passos fixos; rejeições concentradas em séries muito autocorrelacionadas |
| AutoSimOA. "Automating warm-up length estimation. Part 1: Review of methods and shortlisting", 2008 ([.doc](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/warmup/warm-up_writeup_part1_review_of_methods_and_shortlisting.doc)) | Testes de viés de inicialização rejeitados ou suspensos na escolha de métodos |
| Mokashi, A. C. et al. "Performance comparison of MSER-5 and N-Skart on the simulation start-up problem". WSC 2010 ([PDF](https://www.informs-sim.org/wsc10papers/088.pdf)) | Variante do MSER-5 que busca só na primeira metade; falhas do MSER-5 na M/M/1 com ρ = 0,9 |
| White, K. P.; Franklin, W. W. "Parametric expression for MSER with geometrically decaying bias". WSC 2010 ([PDF](https://www.informs-sim.org/wsc10papers/086.pdf)) | Estatística do MSER com divisor (n − d)²; rejeição do corte na segunda metade como prática geral; limiar sinal/ruído abaixo do qual o viés não se detecta |
| Wang, R. J.; Glynn, P. W. "Measuring the initial transient: reflected Brownian motion". arXiv:1407.2267, 2014 ([arXiv](https://arxiv.org/abs/1407.2267)) | Viés da média no tempo do movimento browniano refletido que parte de 0, a mesma escala da fórmula do aviso de 0,85 |
| Welford, B. P. "Note on a method for calculating corrected sums of squares and products". *Technometrics* 4(3):419–420, 1962 ([DOI](https://doi.org/10.1080/00401706.1962.10490022)), só os metadados | Recorrência da soma dos quadrados de cada cauda do MSER-5, do fim para o começo |
| Chan, T. F.; Golub, G. H.; LeVeque, R. J. "Algorithms for computing the sample variance: analysis and recommendations". *The American Statistician* 37(3):242–247, 1983 ([DOI](https://doi.org/10.1080/00031305.1983.10483115)), só os metadados | Análise de erro que desaconselha a fórmula de uma passada Σx² − (Σx)²/n |
| Código do MSER publicado: OpenKIM [kim-convergence](https://github.com/openkim/kim-convergence/blob/7cc777aef1fbc8fb8dc69bff8ba4112f25368a4f/kim_convergence/ucl/mser_m.py) (commit `7cc777a`); Rossetti, [KSL](https://github.com/rossetti/KSL/blob/35779a087d879828850a11d35a5e9931a5f0e351/KSLCore/src/main/kotlin/ksl/observers/welch/WelchDataFileAnalyzer.kt) (commit `35779a0`); IBM, [pyMSER](https://github.com/IBM/pymser/blob/797a8ed33450ed9c97e4b981a0549743e3cf66f4/src/pymser/pymser.py) (commit `797a8ed`; artigo em *J. Chem. Theory Comput.*, 2024, DOI 10.1021/acs.jctc.4c00417, não lido); [Java Modelling Tools](https://github.com/Java-Modelling-Tools/jmt/blob/f45246fd8c84be3d85d85ce55c2cb55987a591be/jmt-engine/src/main/java/dataAnalysis/NewDynamicDataAnalyzer.java) (commit `f45246f`) | Faixa de busca até b − 6; divisor (b − d)²; empate no menor d; sobra descartada no fim; recorrência de Welford do fim para o começo (JMT) |
| NumPy, [`numpy.argmin`](https://numpy.org/doc/stable/reference/generated/numpy.argmin.html); PyTorch, [`torch.argmin`](https://docs.pytorch.org/docs/2.15/generated/torch.argmin.html) (2.15) | O `argmin` devolve a primeira ocorrência: empate no menor d nas implementações publicadas |
| Clark, F.; Cole, D. J.; Michel, J. "Robust Automated Truncation Point Selection for Molecular Simulations". *J. Chem. Theory Comput.* 21(1):88–101, 2025 (DOI 10.1021/acs.jctc.4c01359; [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11736681/)), lidos os primeiros 100 mil caracteres | Viés de seleção ao escolher o corte e estimar com os mesmos dados: argumento para as pilotos separadas |
| Law, A. M. "Statistical Analysis of Simulation Output Data: The Practical State of the Art". WSC 2007 ([PDF](https://www.informs-sim.org/wsc07papers/009.pdf)) e WSC 2015 ([PDF](https://www.informs-sim.org/wsc15papers/188.pdf)) | Estudo piloto separado das replicações de produção |
| Glynn, P. W.; Heidelberger, P. "Analysis of initial transient deletion for parallel steady-state simulations". *SIAM J. Sci. Stat. Comput.* 13:904–922, 1992 ([resumo](https://web.stanford.edu/~glynn/papers/1992/GH92c.html)), só o resumo | Deleção do transiente com replicações paralelas; não trata de corte escolhido pelos dados |
| Hoad, K.; Robinson, S.; Davies, R. "AutoSimOA: a framework for automated analysis of simulation output". *Journal of Simulation* 5(1):9–24, 2011 (DOI 10.1057/jos.2010.22), não aberto | Quadro do AutoSimOA, citado pelos relatórios lidos |
| Spratt, S. C. "Heuristics for the startup problem". Dissertação de mestrado, University of Virginia, 1998, não aberta (403) | Origem do MSER-5, citada por White, Cobb e Spratt (2000) |
| Schruben, L. "Detecting initialization bias in simulation output". *Operations Research* 30(3):569–590, 1982 ([resumo](https://pubsonline.informs.org/doi/fpi/10.1287/opre.30.3.569)); Schruben, L.; Singh, H.; Tierney, L. "Optimal tests for initialization bias in simulation output". *Operations Research* 31(6):1167–1178, 1983 ([resumo](https://pubsonline.informs.org/doi/10.1287/opre.31.6.1167)), só os resumos | Testes de viés de inicialização: família da regra do aviso do turno, que compara partes da corrida |
| Goldsman, D.; Schruben, L. W.; Swain, J. J. "Tests for transient means in simulated time series". *Naval Research Logistics* 41(2):171–187, 1994 ([resumo](https://ideas.repec.org/a/wly/navres/v41y1994i2p171-187.html)), só o resumo | Comparação de partes da corrida, família da regra do aviso do turno |
| Cash, C. R. et al. "Evaluation of tests for initial-condition bias". WSC 1992, 577–585, só trecho de busca (autoria não confirmada) | Testes de viés mais poderosos tendem a ter mais alarme falso |
| Linton, J. R.; Harmonosky, C. M. "A comparison of selective initialization bias elimination methods". WSC 2002 ([PDF](https://informs-sim.org/wsc02papers/270.pdf)) | A heurística do tempo de relaxação depende de o modelo ser uma fila M/M/k |
| Meerkov, S. M.; Shimkin, N.; Zhang, L. "Transient behavior of two-machine geometric production lines", rascunho de 2009 ([PDF](https://webee.technion.ac.il/shimkin/PAPERS/2010Meerkov.pdf)); Meerkov, S. M.; Zhang, L. "Transient behavior of serial production lines with Bernoulli machines". *IIE Transactions* 40(3):297–312, 2008, só trecho de busca | Transiente de linhas com falhas só tem análise para duas máquinas; a produção se acomoda antes do WIP |
| Whitt, W. "The efficiency of one long run versus independent replications in steady-state simulation". *Management Science* 37(6), 1991, não aberto (403) | Citado como fonte não lida sobre o planejamento das corridas |
| Standridge, C. R. *Beyond Lean: Simulation in Practice*, [seção 4.05](https://eng.libretexts.org/Bookshelves/Industrial_and_Systems_Engineering/Beyond_Lean_-_Simulation_in_Practice_(Standridge)/04%3A_Conducting_Simulation_Experiments/4.05%3A_Design_Elements_Specific_to_Terminating_Simulation_Experiments) (LibreTexts) | Condições iniciais representativas na simulação terminante: o aviso sugere também o modo continuar |
| Simul8 Help, ["Warm Up Time"](https://support.minitab.com/en-us/simul8/help-and-how-to/getting-started/warm-up-time/) | O Simul8 deixa o aquecimento ao julgamento do usuário e sugere separar o começo do dia; nenhuma ferramenta avisa o turno |
| Court, M. C.; Pittman, J. L.; Pham, H. T. L. "Should transient analysis be taught?". WSC 2005 ([PDF](https://www.informs-sim.org/wsc05papers/287.pdf)); Pham, H. T. L.; Pittman, J. L.; Court, M. C. "Why transient analysis can be de-emphasized in undergraduate simulation courses". WSC 2006 ([PDF](https://www.informs-sim.org/wsc06papers/292.pdf)), não aberto | Dificuldade dos alunos com sistemas não terminantes; ensino do transiente |
| Kingman's formula. *Wikipedia* ([página](https://en.wikipedia.org/wiki/Kingman%27s_formula)) | Equação de Kingman (VUT): a fila depende da variabilidade combinada com a utilização, e o 0,85 sozinho não a vê |
| Fórum FlexSim (Autodesk), ["How do I set a warmup period for my run?"](https://forums.autodesk.com/t5/flexsim-forum/how-do-i-set-a-warmup-period-for-my-run/m-p/13489336), só trecho de busca; slides de Bilkent, ["Output Data Analysis"](http://www.cs.bilkent.edu.tr/~cagatay/cs503/_M&S_05_Output_Data_Analysis.pdf), só trecho de busca | O aquecimento do FlexSim é só um campo que zera as estatísticas; reaproveitar as corridas do aquecimento quando possível |

## Fronteira do passo a passo (sub-plano 8)

Fonte: pesquisa [Fronteira do passo a passo](../research/fronteira-do-passo-a-passo.md) (15/12/2026), com o fórum em `docs/research/notes/passo-a-passo/`. Também usados nela e listados nas seções acima: fast-check e Stryker (versões em "Workspace e cadeia de suprimentos"). Lidas pelos debatedores do fórum (agentes), salvo o `chainUntil`, visto só num resultado de busca.

| Fonte | O que embasa |
| --- | --- |
| SimPy. [Environments](https://simpy.readthedocs.io/en/latest/topical_guides/environments.html) e [`core.py`](https://gitlab.com/team-simpy/simpy/-/raw/master/src/simpy/core.py) (lidos em 15/12/2026) | `run(until=n)` não processa os eventos em n; o laço passo a passo é `while env.peek() < until: env.step()`; a mesma regra do `advanceUntil` |
| Sargent, R. G. [Validation and Verification of Simulation Models](https://www.informs-sim.org/wsc04papers/004.pdf). WSC 2004 | Verificar o mecanismo de avanço do tempo, com rastros e checagens de consistência interna |
| Hughes, J. [How to Specify It!](https://research.chalmers.se/publication/517894) TFP 2019 (DOI 10.1007/978-3-030-47147-7_4); números pelo resumo da [InfoQ](https://www.infoq.com/news/2020/02/property-based-testing-guide) | Propriedades de invariante deixam passar bugs que as baseadas em modelo pegam; argumento a favor do oráculo de partição, rejeitado no fórum |
| fast-check. [Combinadores](https://fast-check.dev/docs/core-blocks/arbitraries/combiners/any/) (`chain`, aviso de encolhimento limitado), [`chainUntil`](https://fast-check.dev/docs/api/functions/chainUntil/) e [`statistics`](https://fast-check.dev/docs/api/functions/statistics/) | Arbitrários dependentes encolhem pior; conferir a distribuição gerada |
| Stryker. [Mutadores suportados](https://stryker-mutator.io/docs/mutation-testing-elements/supported-mutators/) | O `<` trocado por `<=` é gerado; trocar `advanceBefore` por `advanceThrough` não é |
| Jia, Y.; Harman, M. An Analysis and Survey of the Development of Mutation Testing. *IEEE TSE* 37(5):649–678, 2011 ([DOI](https://doi.org/10.1109/TSE.2010.62)), só a referência | Mutação como critério de adequação dos testes |
| Löscher, A.; Sagonas, K. [Targeted property-based testing](https://researchr.org/publication/LoscherS17). ISSTA 2017 (DOI 10.1145/3092703.3092711), só a referência | Geração dirigida por busca, julgada desproporcional para o caso |

## Modelo de fluxo da planta (esquema v1)

Fonte: pesquisa [Modelo de fluxo da planta](../research/modelo-de-fluxo-da-planta.md) (25/11/2026), com a lista completa (cerca de 55 itens, inclusive fóruns e trechos de busca, marcados assim no relatório) e os dois debates de revisores. Abaixo, as fontes primárias que embasam o [plano do esquema v1](../plans/2026-11-25-esquema-da-planta-v1.md) e o PDR-0022.

| Fonte | O que embasa |
| --- | --- |
| Simul8 Help: [Start Points](https://support.minitab.com/en-us/simul8/help-and-how-to/simulation-key-concepts/simulation-objects/start-points/), [Hold Work Here](https://support.minitab.com/en-us/simul8/help-and-how-to/build-a-simulation/hold-work-here/), [Efficiency](https://support.minitab.com/en-us/simul8/help-and-how-to/build-a-simulation/efficiency/), [Conveyors](https://www.simul8.com/support/help/doku.php?id=features:conveyors), [Routing Out](https://support.minitab.com/en-us/simul8/help-and-how-to/build-a-simulation/routing/routing-out/), [Experiment Builder](https://support.minitab.com/en-us/simul8/help-and-how-to/build-a-simulation/experiment-builder/), [Trials](https://support.minitab.com/en-us/simul8/help-and-how-to/simulation-key-concepts/trials/) | Chegada perdida com o destino cheio; estado "Blocked"; falhas no calendário desde o fim do reparo, exponencial e Erlang-2; esteira não acumuladora que para inteira; percentual sorteado por peça; cenários que variam entradas |
| U. Twente. [Tutorial Plant Simulation 2404](https://www.utwente.nl/en/bms/iems/staff/mes/plantsimulation/tutorialplantsimulation2404-v20250502.pdf) (2025) | Station de capacidade 1 com bloqueio; fonte bloqueada como risco de "modelo inválido"; base das falhas e MTBF como intervalo desde o fim da falha; esteira com capacidade explícita e falhas |
| Rossetti, M. [livro online do Arena](https://rossetti.github.io/RossettiArenaBook/), caps. [2](https://rossetti.github.io/RossettiArenaBook/ch2-howArenaWorks.html), [6](https://rossetti.github.io/RossettiArenaBook/06-Chapter6.html) e [7](https://rossetti.github.io/RossettiArenaBook/07-Chapter7.html) | Fila embutida no Arena; falha no relógio da simulação e reparo exponencial em exercício; esteira não acumuladora e velocidades típicas |
| Livro do Simio: Simio and Simulation, [7ª ed.](https://textbook.simio.com/SASMAA7/ch-intermediate-modeling.html) e [Workbook 6ª ed.](https://textbook.simio.com/Workbook6/working-with-flow-and-capacity-the-dmv.html) | Falhas "Calendar Time Based"; bloqueio como padrão com buffer cheio; regra no nó e peso no link |
| Law, A. M. Simulation Modeling and Analysis, [cap. 14](https://highered.mheducation.com/sites/dl/free/0073401323/1041673/Chapter_14.pdf) (amostra grátis da McGraw-Hill) | Tempo ocupado "mais natural"; exponencial ruim para dados reais de falha; reparo com moda positiva (gama 1,3); peça termina o restante depois do reparo |
| Roser, C.; Nakano, M.; Tanaka, M. [A practical bottleneck detection method](https://www.allaboutlean.com/wp-content/uploads/2014/05/2001_Roser_WSC-A-Practical-Bottleneck-Detection-Method_Preprint.pdf). WSC 2001 (preprint) | "Bloqueado" distinto de "esperando"; estado ativo inclui reparo; critério do gargalo |
| Sargent, R. G. [Verification and validation of simulation models](https://www.informs-sim.org/wsc10papers/016.pdf). WSC 2010 | Comparar com modelos analíticos é verificação, não validação das regras próprias |
| Palmer, G.; Harper, P.; Knight, V. Modelling deadlock in open restricted queueing networks. *EJOR*, 2018 ([resumo do autor](https://vknight.org/posts/modelling-deadlock-in-open-restricted-queueing-networks/)) | Definição de linha travada com bloqueio e capacidades finitas |
| OEE.com: [glossário](https://oee.com/oee-glossary), [Practical OEE](https://www.oee.com/practical-oee/), [FAQ](https://www.oee.com/faq/) (fornecedor, Vorne) | Qualidade como *first pass yield*, retrabalho como perda; OEE medido no gargalo; faminto e bloqueado como perdas externas |
| Mullen. [ASEE 2013](https://peer.asee.org/22640.pdf); Torres Júnior et al. [Production, 2022](https://scielo.br/j/prod/a/4h9JD83GZtyFkTCtmFptvsN/abstract/?lang=en) (só o resumo) | Concepções erradas de alunos sobre filas e variabilidade (fila com λ < μ) |
| Siemens. [Plant Simulation Student](https://resources.sw.siemens.com/en-US/download-tecnomatix-plant-simulation-student-software) | Limite de 80 objetos na edição estudante, parâmetro do limite de 500 elementos |
| JSON Schema. [Annotations](https://json-schema.org/understanding-json-schema/reference/annotations); Zod. [API](https://zod.dev/api) e [JSON Schema](https://zod.dev/json-schema) | `default` não preenche valor ausente no JSON Schema e preenche no Zod (valores explícitos no documento); `z.strictObject`, `z.toJSONSchema` (Draft 2020-12) |

## Explicações na interface e aprendizagem

Fonte: pesquisa [Explicação em camadas na interface](../research/explicacao-em-camadas-na-interface.md) (20/10/2026), onde está a lista completa (68 itens). Abaixo, as obras que embasam decisões. "Prévio" = citado de conhecimento prévio do pesquisador, sem reabrir a fonte; conferir antes de uso público.

| Obra | O que embasa | Lido |
| --- | --- | --- |
| Nielsen, J. "Progressive Disclosure". NN/g, 2006 | No máximo dois níveis de revelação (dica → painel) | Sim |
| Kendrick, A. "Tooltip Guidelines". NN/g, 2019 | Dica curta, nunca com informação essencial; abrir por foco e toque | Sim |
| Laubheimer, P. "Onboarding Tutorials vs. Contextual Help". NN/g, 2023 | Ajuda que o usuário puxa, em vez de tours obrigatórios | Sim |
| Fessenden, T. "Modal & Nonmodal Dialogs". NN/g, 2017 | Painel lateral não modal, que mantém o contexto | Sim |
| Nielsen, J. "Paradox of the Active User". NN/g, 1998 (sobre Carroll e Rosson, 1987) | Usuários agem antes de ler; ajuda curta e ligada à tarefa | Sim |
| Carroll, J. M. *The Nurnberg Funnel*. MIT Press, 1990 | Instrução minimalista, ligada ao sistema real | Secundário |
| Novick, D. G.; Ward, K. "Why Don't People Read the Manual?". SIGDOC 2006 | Pessoas evitam manuais e ajuda online | Sim |
| W3C. WCAG 2.2, critério 1.4.13 "Content on Hover or Focus" | Dica dispensável com Esc, que aceita o ponteiro por cima e persiste | Sim |
| W3C WAI. ARIA Authoring Practices, "Tooltip Pattern" | Nada focável dentro da dica; `aria-describedby` | Sim |
| Pickering, H. "Tooltips & Toggletips". *Inclusive Components*, 2017 | "Saiba mais" como botão próprio (*toggletip*), que funciona no toque | Sim |
| IBM. Carbon Design System, "Tooltip" | Dica de definição para termos; regras de campo sempre visíveis | Sim |
| Chandler, P.; Sweller, J. "The Split-Attention Effect...". *Br. J. Educ. Psychol.*, 1992; Ginns, P. *Learning and Instruction*, 2006 | Explicação perto do que explica | Secundário |
| Mayer, R. E. *Multimedia Learning*. 3. ed. Cambridge, 2020 | Sinalização, segmentação, contiguidade, pré-treino | Secundário (tamanhos de efeito divergem entre edições) |
| de Jong, T.; van Joolingen, W. R. "Scientific Discovery Learning with Computer Simulations...". *RER* 68(2), 1998 | Dificuldades do aluno em simulações: hipóteses, experimentos, interpretação, regulação | Secundário |
| Alfieri, L. et al. "Does Discovery-Based Instruction Enhance Learning?". *J. Educ. Psychol.* 103(1), 2011 | Descoberta sem apoio perde; descoberta orientada ganha | Sim |
| Lazonder, A. W.; Harmsen, R. "Meta-Analysis of Inquiry-Based Learning: Effects of Guidance". *RER* 86(3), 2016 | Orientação melhora a aprendizagem em simulações | Sim |
| Podolefsky, N. S.; Moore, E. B.; Perkins, K. K. "Implicit Scaffolding in Interactive Simulations". 2013 (PhET) | Guiar pelo próprio desenho da simulação, não só por texto | Sim |
| Wieman, C. E.; Adams, W. K.; Perkins, K. K. "PhET: Simulations That Enhance Learning". *Science* 322, 2008 | Simulações interativas no ensino | Secundário |
| Barbieri, C. A. et al. "A Meta-Analysis of the Worked Examples Effect...". *Educ. Psychol. Rev.* 35, 2023 | Exemplos resolvidos | Sim |
| Fyfe, E. R. et al. "Concreteness Fading...". *Educ. Psychol. Rev.* 26, 2014 | Do concreto (a planta aberta) ao abstrato (a regra geral) | Sim |
| Walkington, C. A. "Using Adaptive Learning Technologies to Personalize Instruction...". *J. Educ. Psychol.* 105(4), 2013 | Personalização de contexto | Prévio |
| Sterman, J. D. "Modeling Managerial Behavior: Misperceptions of Feedback...". *Management Science* 35(3), 1989 | Intuição falha em sistemas com fluxo e atraso; justifica explicar resultados | Sim |
| Dobson, G.; Shumsky, R. A. "Web-Based Simulations for Teaching Queueing, Little's Law...". *INFORMS Trans. Educ.* 7(1), 2006 | Precedente de simulações web no ensino de operações | Sim |
| Hattie, J.; Timperley, H. "The Power of Feedback". *RER* 77(1), 2007 | Meta, situação atual e próximo passo no feedback | Prévio |
| Wisniewski, B.; Zierer, K.; Hattie, J. "The Power of Feedback Revisited". *Front. Psychol.* 10, 2020 | Feedback rico em informação tem o maior efeito | Sim |
| Shute, V. J. "Focus on Formative Feedback". *RER* 78(1), 2008 | Feedback específico e elaborado; evitar dicas que sempre terminam na resposta | Prévio |
| Van der Kleij, F. M. et al. "Effects of Feedback in a Computer-Based Learning Environment...". *RER* 85(4), 2015 | Feedback elaborado em ambientes digitais | Sim |
| Kluger, A. N.; DeNisi, A. "The Effects of Feedback Interventions on Performance". *Psychol. Bull.* 119(2), 1996 | Feedback mal desenhado pode piorar o desempenho | Prévio |
| Kalyuga, S. et al. "The Expertise Reversal Effect". *Educ. Psychologist* 38(1), 2003 | Explicação que ajuda o iniciante atrapalha o experiente | Resumo |
| Salden, R. J. C. M. et al. "The Expertise Reversal Effect and Worked Examples in Tutored Problem Solving". *Instr. Sci.* 38, 2010 | Retirar a explicação conforme o domínio | Prévio |
| Karich, A. C.; Burns, M. K.; Maki, K. E. "Updated Meta-Analysis of Learner Control...". *RER* 84(3), 2014 | Deixar o aluno escolher o nível de ajuda tem efeito quase nulo | Resumo |
| Aleven, V. et al. "Help Seeking and Help Design in Interactive Learning Environments". *RER* 73(3), 2003 | Alunos usam mal a ajuda sob demanda | Prévio |
| Koedinger, K. R.; Aleven, V. "Exploring the Assistance Dilemma...". *Educ. Psychol. Rev.* 19(3), 2007 | Dar ou reter informação: dilema sem solução única | Sim |
| Sinha, T.; Kapur, M. "When Problem Solving Followed by Instruction Works...". *RER* 91(5), 2021 | Tentar antes de receber a explicação (*productive failure*) | Secundário |
| Bansal, G. et al. "Does the Whole Exceed its Parts?". CHI 2021; Buçinca, Z. et al. "To Trust or to Think". CSCW 2021 | Explicações aumentam a aceitação cega; decidir antes de ver reduz | Sim |
| Belia, S. et al. "Researchers Misunderstand Confidence Intervals...". *Psychol. Methods* 10(4), 2005 | Intervalos de confiança são mal lidos | Sim |
| Hullman, J.; Resnick, P.; Adar, E. "Hypothetical Outcome Plots...". *PLOS ONE*, 2015; Padilla, L.; Kay, M.; Hullman, J. "Uncertainty Visualization", 2022 | Como mostrar incerteza a leigos | Sim |
| van der Bles, A. M. et al. "The Effects of Communicating Uncertainty on Public Trust...". *PNAS* 117(14), 2020 | Mostrar incerteza não reduz a confiança na fonte | Sim |

## Front-end

Fonte: pesquisa [Escolhas técnicas do front-end](../research/escolhas-tecnicas-do-front-end.md) (20/10/2026), com a lista completa (cerca de 180 itens, entre documentação oficial, avisos de segurança, registros do npm e pesquisas de mercado). Abaixo, as fontes primárias que embasam as recomendações.

| Fonte | O que embasa |
| --- | --- |
| Next.js. "Next.js Security Update: October 14, 2026" ([blog](https://nextjs.org/blog/nextjs-security-update-october-14-2026)); NVD, CVE-2025-29927 ([nvd](https://nvd.nist.gov/vuln/detail/cve-2025-29927)); Datadog, CVE-2025-55182 ([artigo](https://securitylabs.datadoghq.com/articles/cve-2025-55182-react2shell-remote-code-execution-react-server-components/)) | Vulnerabilidades graves no servidor do framework |
| Next.js Docs. "Static Exports" e "rewrites" ([static](https://nextjs.org/docs/app/guides/static-exports); [rewrites](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites)) | Exportação estática não tem rewrites nem proxy |
| TanStack. "Security update: CVE-2026-102989" ([blog](https://tanstack.com/blog/tanstack-start-security-update-cve-2026-102989)); GitHub Advisory GHSA-2w69-qvjg-hvjx (React Router) | Vulnerabilidades nos servidores de outros frameworks |
| Vite. "Announcing Vite 8" ([blog](https://vite.dev/blog/announcing-vite8)); Vite Docs, "Server Options" e "Web Workers" | Vite 8, proxy de desenvolvimento, Workers |
| Remix. "React Router v8" ([blog](https://remix.run/blog/react-router-v8)); React Router Docs, "SPA Mode" | React Router 8 |
| Nx Docs. "React Router guide" ([docs](https://nx.dev/docs/technologies/react/guides/react-router)) | Suporte do Nx |
| Devographics. State of JS 2025 e State of React 2024–2025 ([JS](https://2025.stateofjs.com/en-US/libraries/); [React](https://2025.stateofreact.com/en-US/libraries/state-management/)) | Adoção e satisfação de frameworks e bibliotecas de estado |
| pmndrs. R3F "Scaling performance", "Performance pitfalls", "Testing" ([docs](https://r3f.docs.pmnd.rs/advanced/scaling-performance)) | Limite de chamadas de desenho, atualizações fora do React, testes |
| three.js Docs. BatchedMesh, Raycaster, TransformControls ([docs](https://threejs.org/docs/pages/TransformControls.html)) | Instâncias, seleção, encaixe e rotação |
| gpuweb. "Implementation Status" ([wiki](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status)); caniuse, WebGPU | Suporte a WebGPU por navegador; necessidade de WebGL2 |
| Microsoft. "Announcing Babylon.js 9.0" ([blog](https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0)) | Alternativa 3D |
| MDN. "Storage quotas and eviction criteria" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)); WebKit, "Full Third-Party Cookie Blocking and More" (2020) e "Updates to Storage Policy" (2023) | Safari apaga dados do site após 7 dias sem interação |
| Surma. "Is postMessage slow?" ([artigo](https://surma.dev/things/is-postmessage-slow/), 2019) | Custo de cópia entre Worker e página |
| Immer Docs. Patches; TanStack Query Docs. Comparison | Desfazer e dados do servidor |
| shadcn/ui. "Base UI as the Default" e "React Aria" ([changelog](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)) | Base de componentes |
| Base UI, React Aria e Radix. Documentação de Tooltip | Comportamento da dica no toque e no foco |
| next-intl Docs. "Core library (use-intl)" ([docs](https://next-intl.dev/docs/environments/core-library)); MDN, `Intl.NumberFormat` e `Intl.PluralRules` | i18n com mensagens ICU; plural do pt-BR |
| React. "Static React DOM APIs" ([docs](https://react.dev/reference/react-dom/static)) | Geração de HTML no build (`prerender`), sem servidor em execução |
| React Router Docs. "Pre-Rendering" ([docs](https://reactrouter.com/how-to/pre-rendering)) | `ssr: false` com `prerender` de páginas escolhidas e HTML de *fallback* |
| npm registry: react 19.3.1 (14/10/2026), @react-three/fiber 9.8.2 (aceita React ≥19 e <19.4), react-router 8.5.0 | Versões e compatibilidade, consultadas em 20/10/2026 |
| ECharts Handbook, "Aria" ([docs](https://echarts.apache.org/handbook/en/best-practices/aria/)); Recharts Docs, "Performance guide" | Gráficos acessíveis e com muitos pontos |

## Pilha do marco 2

Fonte: pesquisa [Pilha do marco 2](../research/pilha-do-marco-2.md) (16/12/2026), sub-plano 1a do [roteiro do marco 2](../plans/2026-12-16-roteiro-marco-2.md). A lista completa está nas [notas](../research/notes/pilha-do-marco-2/). Abaixo, as fontes que embasam as recomendações.

| Fonte | O que embasa |
| --- | --- |
| npm registry: versões, datas e *peers* dos pacotes da pilha ([registry](https://registry.npmjs.org/)), consultados em 16/12/2026 | Versões a fixar e a regra dos 7 dias |
| pmndrs. [R3F v10.0.0-beta.1](https://github.com/pmndrs/react-three-fiber/releases/tag/v10.0.0-beta.1); [issue #3904](https://github.com/pmndrs/react-three-fiber/issues/3904) | R3F 10 ainda em beta; atrito do React Compiler com a mutação no `useFrame` |
| GitHub Advisory Database. React Router: [GHSA-x8j4-g9rr-8j87](https://github.com/advisories/GHSA-x8j4-g9rr-8j87), [GHSA-2rq8-3rm6-2w8f](https://github.com/advisories/GHSA-2rq8-3rm6-2w8f), [GHSA-7m2v-44vx-v55w](https://github.com/advisories/GHSA-7m2v-44vx-v55w), [GHSA-8wpx-2pj4-ggvx](https://github.com/advisories/GHSA-8wpx-2pj4-ggvx), [GHSA-mjj8-rxh9-q8f5](https://github.com/advisories/GHSA-mjj8-rxh9-q8f5), [GHSA-qhgm-jj2j-75wj](https://github.com/advisories/GHSA-qhgm-jj2j-75wj) | Piso de segurança 8.5.1 do React Router |
| StepSecurity. "Compromised atool npm account..." ([blog](https://www.stepsecurity.io/blog/compromised-atool-npm-account-delivers-ci-cd-credential-stealer-across-24-packages-echarts-for-react-package-timeago-js)); Microsoft Security Blog, 20/05/2026 ([blog](https://microsoft.com/en-us/security/blog/2026/05/20/mini-shai-hulud-compromised-antv-npm-packages-enable-ci-cd-credential-theft)); GitHub Advisory Database, ECharts: [GHSA-fgmj-fm8m-jvvx](https://github.com/advisories/GHSA-fgmj-fm8m-jvvx) | Incidente do `echarts-for-react`; componente próprio sobre o `echarts` 6.1.0 ou mais novo (XSS corrigido) |
| Nx. [React Router](https://nx.dev/docs/kb/react-router); [Nx 24.1.0](https://github.com/nrwl/nx/releases/tag/24.1.0); código do gerador `@nx/react` 24.0.3 e 24.1.1 | O gerador cria React Router 7 com SSR; o plugin inferido aceita o 8 |
| React Router. [SPA mode](https://reactrouter.com/how-to/spa); [Route Module](https://reactrouter.com/start/framework/route-module) | `ssr: false`; `export default` nos *route modules* |
| Vite. [Web Workers](https://vite.dev/guide/features#web-workers); [Worker Options](https://vite.dev/config/worker-options) | Criação do Worker; `worker.format: 'es'` |
| WHATWG. [HTML Standard: Workers](https://html.spec.whatwg.org/multipage/workers.html); [DOM Standard: inner invoke](https://dom.spec.whatwg.org/#concept-event-listener-inner-invoke); MDN, [`Worker.terminate()`](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate) e [Transferable objects](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects) | Mensagens depois de `terminate()`; transferência das colunas do log |
| Vitest. [issue #4899](https://github.com/vitest-dev/vitest/issues/4899); [Coverage](https://vitest.dev/guide/coverage); [Browser Mode](https://vitest.dev/guide/browser/); [Vitest 4.0](https://vitest.dev/blog/vitest-4) | Cobertura não conta o código no Worker; modo navegador para componentes, com `vitest-browser-react` e o `userEvent` de `vitest/browser` (P15) |
| Playwright. [Browsers](https://playwright.dev/docs/browsers); [Web server](https://playwright.dev/docs/test-webserver); Chromium, [SwiftShader](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md) | WebGL por software no CI; ponta a ponta sobre `vite preview` |
| pmndrs. [`@react-three/test-renderer`](https://github.com/pmndrs/react-three-fiber/blob/master/packages/test-renderer/README.md); R3F [Pitfalls](https://r3f.docs.pmnd.rs/advanced/pitfalls) e [Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance) | Testes da cena sem WebGL; convenções da cena (P12, P13) |
| React. [Rules of React](https://react.dev/reference/rules); [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect); [Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure); [React Compiler v1.0](https://react.dev/blog/2025/10/07/react-compiler-1) | Convenções P1 a P5; decisão D-a |
| Zustand. [Slices pattern](https://zustand.docs.pmnd.rs/learn/guides/slices-pattern); [useShallow](https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow); [Initialize state with props](https://zustand.docs.pmnd.rs/learn/guides/initialize-state-with-props); TkDodo, [Working with Zustand](https://tkdodo.eu/blog/working-with-zustand) | Convenções P9 a P11 |
| Testing Library. [About Queries](https://testing-library.com/docs/queries/about); [user-event](https://testing-library.com/docs/user-event/intro) | Convenções P15 e P16 |
| Base UI. [Accessibility](https://base-ui.com/react/overview/accessibility); W3C, [Understanding 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html) e [1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html); [APG Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) | Convenção P17; atalhos de uma tecla |
| next-intl. [Translations](https://next-intl.dev/docs/usage/translations); [TypeScript](https://next-intl.dev/docs/workflows/typescript) | Convenção P18; tipos das chaves sem o *plugin* do Next |
| npm registry: [`eslint-plugin-jsx-a11y`](https://registry.npmjs.org/eslint-plugin-jsx-a11y), [`eslint-plugin-react-hooks`](https://registry.npmjs.org/eslint-plugin-react-hooks) | Decisão D-d; lint das Regras dos Hooks com ESLint 10 |
| React. [`eslint-plugin-react-hooks`](https://react.dev/reference/eslint-plugin-react-hooks); Arnaud Barre, [`eslint-plugin-react-refresh`](https://github.com/ArnaudBarre/eslint-plugin-react-refresh) | Lint da app: Regras dos Hooks e as regras do Compiler (P1, P2, P12); `only-export-components` (P7) |

## Agentes, skills e hooks do Claude Code

Fonte: pesquisa [Agentes e skills da comunidade](../research/agentes-e-skills-da-comunidade.md) (20/10/2026), com estrelas e datas conferidas na API do GitHub e a lista completa de links.

| Fonte | O que embasa |
| --- | --- |
| Anthropic. Claude Code Docs: [memory](https://docs.claude.com/en/docs/claude-code/memory), [sub-agents](https://code.claude.com/docs/en/sub-agents), [skills](https://code.claude.com/docs/en/skills), [hooks guide](https://code.claude.com/docs/en/hooks-guide), [permissions](https://code.claude.com/docs/en/permissions), [plugin security](https://code.claude.com/docs/en/plugins/security) | Estrutura do `CLAUDE.md`, subagentes, skills, hooks e permissões; hook que bloqueia `git commit` |
| Anthropic. "Skill authoring best practices" ([docs](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)) | Como escrever skills: descrição, tamanho, referências, avaliação |
| Anthropic. Plugins oficiais [`code-review`](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/code-review/commands/code-review.md) e [`feature-dev`](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/feature-dev) | Revisão com corte por confiança; agentes só de leitura |
| obra. [superpowers](https://github.com/obra/superpowers/tree/main/skills) (MIT) | Revisor com contexto novo, "Declined to judge", TDD estrito, testes de pressão de skills; skills `planning-code-changes` e `writing-tests` (ciclo vermelho-verde, "nomear a quebra", valores esperados independentes) |
| Sentry. [`security-review`](https://github.com/getsentry/skills/blob/main/skills/security-review/SKILL.md) | Revisão de segurança só com alta confiança |
| Sentry. [`skill-writer`](https://github.com/getsentry/skills/tree/main/skills/skill-writer) (Apache-2.0, lido em 21/10/2026) | Skill `writing-skills-and-agents`: substituir antes de acrescentar, formato mais simples primeiro, `SOURCES.md` e `SPEC.md`, validador de estrutura |
| Anthropic. [`skill-creator`](https://github.com/anthropics/skills) (Apache-2.0, lido em 21/10/2026) | Skill `writing-skills-and-agents`: perguntas de intenção, explicar o porquê, listas de pedidos que acionam ou não, teste com e sem a skill |
| Anthropic. [Issue #556 de `anthropics/skills`](https://github.com/anthropics/skills/issues/556) | Não usar o teste automático de acionamento via `claude -p` |
| Trail of Bits. [skills](https://github.com/trailofbits/skills) | Revisão diferencial, verificação de falsos positivos, cadeia de suprimentos |
| Matt Pocock. [`tdd`](https://github.com/mattpocock/skills/blob/main/skills/engineering/tdd/SKILL.md) e [`improve-codebase-architecture`](https://github.com/mattpocock/skills/blob/main/skills/engineering/improve-codebase-architecture/SKILL.md) | Valor esperado vindo da especificação; não rediscutir decisões aceitas; skill `writing-tests` (testar na fronteira pública, dublês só nas bordas do sistema) |
| wshobson. [`architecture-decision-records`](https://github.com/wshobson/agents/blob/main/plugins/documentation-generation/skills/architecture-decision-records/SKILL.md) (MIT, lido em 03/11/2026) | Skill de ADR com modelos carregados sob demanda; skill `writing-decision-records` (checklist de revisão, contexto do registro que substitui outro) |
| Matt Pocock. [`domain-modeling`](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/ADR-FORMAT.md) (MIT, lido em 03/11/2026) | Skill `writing-decision-records`: registrar só quando a decisão é difícil de reverter, surpreendente sem contexto e fruto de troca real |
| Michael Nygard. ["Documenting Architecture Decisions"](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions) (2011) | Origem dos ADRs: decisões "arquiteturalmente significativas", contexto neutro, todas as consequências, registros substituídos mantidos |
| ADR org. [Template MADR](https://github.com/adr/madr/blob/main/template/adr-template.md) (MIT ou CC0) | Seção de confirmação (verificação automática da decisão), base da orientação para "Conformidade" |
| Test Double. "Keep your coding agent on task with mutation testing" ([artigo](https://testdouble.com/insights/keep-your-coding-agent-on-task-with-mutation-testing)) | Ciclo de mutação com agente |
| Playwright. "Test Agents" ([docs](https://playwright.dev/docs/test-agents)) | Agentes de planejamento, geração e correção de testes ponta a ponta |
| Anthropic. [`claude-code-action`](https://github.com/anthropics/claude-code-action) e [`claude-code-security-review`](https://github.com/anthropics/claude-code-security-review) | Revisão em pull request; a segunda está parada desde 02/2026 |
| Snyk ToxicSkills, NVIDIA SkillSpector e `snyk/agent-scan` (links no relatório) | Incidentes com skills de terceiros e ferramentas para verificá-las |

## Estilo de código

Fonte: pesquisa [Guia de estilo de código](../research/guia-de-estilo-de-codigo.md) (21/10/2026), com a lista completa de links, inclusive os estudos empíricos. Usada em [`code-style.md`](../architecture/code-style.md) e em `.claude/rules/`.

| Fonte | O que embasa |
| --- | --- |
| Ousterhout e Martin. ["aposd-vs-clean-code"](https://github.com/johnousterhout/aposd-vs-clean-code) (2024–2025); Ousterhout, *A Philosophy of Software Design* | Tamanho de função sem limite fixo, módulos profundos, comentários do porquê |
| Fowler. [BeckDesignRules](https://martinfowler.com/bliki/BeckDesignRules.html), [Yagni](https://martinfowler.com/bliki/Yagni.html), [FunctionLength](https://martinfowler.com/bliki/FunctionLength.html) | Ordem de prioridade do design, YAGNI e sua exceção, extrair por intenção |
| Metz. ["The Wrong Abstraction"](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction); Dodds, ["AHA Programming"](https://kentcdodds.com/blog/aha-programming); Abramov, ["Goodbye, Clean Code"](https://overreacted.io/goodbye-clean-code/) | Duplicação em vez da abstração errada; regra de três |
| Hofmeister, Siegmund e Holt. SANER 2017 ([PDF](https://www.se.cs.uni-saarland.de/publications/docs/HoSeHo17.pdf)) | Nomes por extenso lidos mais rápido |
| Google. [TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html); [AIP-140](https://google.aip.dev/140) e [AIP-141](https://google.aip.dev/141) | Convenções de TypeScript; unidade como sufixo do nome |
| typescript-eslint. [Configs](https://typescript-eslint.io/users/configs) e [regras](https://typescript-eslint.io/rules/); TypeScript, [TSConfig Reference](https://www.typescriptlang.org/tsconfig/) e [Enums](https://www.typescriptlang.org/docs/handbook/enums.html) | O que a ferramenta impõe; proibição de `enum` |
| Microsoft. Anúncios do [TypeScript 6.0](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/) e do [7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) | Versão do TypeScript (antiga D5): o 7.0 não tem API; uso lado a lado com `@typescript/typescript6` |
| typescript-eslint. Issues [#10940](https://github.com/typescript-eslint/typescript-eslint/issues/10940) e [#12518](https://github.com/typescript-eslint/typescript-eslint/issues/12518); registro do npm (`typescript-eslint` 8.72.1, TypeScript aceito `>=4.8.4 <6.1.0`, lido em 03/11/2026) | TypeScript 6.0.3 fixado; gatilho de migração para o 7 |
| Visual Studio Magazine. ["TypeScript 6.0 Ships as Final JavaScript-Based Release"](https://visualstudiomagazine.com/articles/2026/03/23/typescript-6-0-ships-as-final-javascript-based-release-clears-path-for-go-native-7-0.aspx) (23/03/2026) | Sem TS 6.1; patches do 6 possíveis, sem prazo publicado |
| NestJS. [Custom providers](https://docs.nestjs.com/fundamentals/custom-providers), [Exception filters](https://docs.nestjs.com/exception-filters); Prisma, ["Prisma ORM 8 in NestJS"](https://www.prisma.io/blog/prisma-orm-8-nestjs) | Portas como token, `@Inject` explícito, filtro global; filtro único que traduz `code` em status (ADR-0013) |
| Prisma. [Client extensions](https://www.prisma.io/docs/orm/prisma-client/client-extensions), [Transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions), [exemplo de RLS](https://github.com/prisma/prisma-client-extensions/tree/main/row-level-security) | Decisão pendente D1; "lançar desfaz a transação" (ADR-0013) |
| Cockburn. ["Hexagonal Architecture"](https://alistair.cockburn.us/hexagonal-architecture/); Fowler, [Repository](https://martinfowler.com/eaaCatalog/repository.html) e [DDD_Aggregate](https://martinfowler.com/bliki/DDD_Aggregate.html); Microsoft, [persistence layer design](https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/infrastructure-persistence-layer-design) | Uma porta por conversa, um repositório por raiz de agregado |
| Seemann. ["Interfaces are not abstractions"](https://blog.ploeh.dk/2010/12/02/Interfacesarenotabstractions/) e ["Functional architecture is Ports and Adapters"](https://blog.ploeh.dk/2016/03/18/functional-architecture-is-ports-and-adapters/); Bernhardt, ["Functional Core, Imperative Shell"](https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell) | Critério contra porta 1:1; motor como núcleo funcional |
| MDN. [Math](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math) e [Map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map); V8, ["Fast properties"](https://v8.dev/blog/fast-properties) | Ordem de iteração, forma estável no laço quente; decisão pendente D4 |
| TypeScript. [Issue #13219](https://github.com/microsoft/TypeScript/issues/13219), cláusula `throws` (recusada em 19/04/2023) | Exceção não aparece na assinatura (ADR-0013) |
| Vitest. [`toThrow` e `rejects`](https://vitest.dev/api/expect.html#tothrow) | Erro síncrono exige embrulhar a chamada; assíncrono não; helper `catchError` (ADR-0013) |
| MDN. [Structured clone algorithm](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm) | `Error` atravessa o Worker só com `name` e `message` garantidos; a casca do Worker envia o `code` como dado (ADR-0013) |
| Effect. [Two Types of Errors](https://effect.website/docs/error-management/two-error-types/) | Mesma divisão entre erro esperado e defeito |
| Anthropic. Claude Code Docs, [path-specific rules](https://code.claude.com/docs/en/memory#path-specific-rules) | Arquivos de `.claude/rules/` com `paths` |
| Vitest. API, [`test.each`](https://vitest.dev/api/#test-each) (lido em 03/11/2026) | Tabela de casos permitida nos testes, com quatro condições |
| `cliniccontrol` (projeto anterior do fundador, referência, não padrão) | Problemas a não repetir e itens de segurança da checklist de revisão |

## Workspace e cadeia de suprimentos

Usadas no plano [Workspace Nx do marco 1](../plans/2026-11-03-workspace-nx.md) e em [`workspace.md`](../architecture/workspace.md). Versões e datas conferidas no registro do npm, no GitHub e no Docker Hub entre 03/11 e 04/11/2026.

| Fonte | O que embasa |
| --- | --- |
| pnpm. [Settings](https://pnpm.io/settings#allowbuilds) (`allowBuilds`, `strictDepBuilds`, `minimumReleaseAge`, `minimumReleaseAgeExclude`) e [Supply chain security](https://pnpm.io/supply-chain-security) (`trustPolicy`, `blockExoticSubdeps`) | Segurança da instalação; `allowBuilds` no lugar do `onlyBuiltDependencies` dos ADRs 0001 e 0010; idade mínima de 7 dias |
| Nx. Código do pacote `nx` 24.0.2 (`create-nx-workspace`, daemon em `dist/src/daemon/server/latest-nx.js`); [notas do 24.0.3](https://github.com/nrwl/nx/releases/tag/24.0.3) | Geração fora do repositório; daemon desligado; Nx 24.0.3 pela correção do `undici` |
| GitHub Advisory Database. `undici` 7.29.0: [GHSA-rfgv-xxqx-mfg5](https://github.com/advisories/GHSA-rfgv-xxqx-mfg5), [GHSA-w293-vg96-wgc3](https://github.com/advisories/GHSA-w293-vg96-wgc3), [GHSA-xjj6-f33q-929c](https://github.com/advisories/GHSA-xjj6-f33q-929c), [GHSA-4w7w-5xrc-9h26](https://github.com/advisories/GHSA-4w7w-5xrc-9h26), [GHSA-2m5v-pch6-74hx](https://github.com/advisories/GHSA-2m5v-pch6-74hx), [GHSA-qrxm-fqhp-jwvm](https://github.com/advisories/GHSA-qrxm-fqhp-jwvm) | As 6 vulnerabilidades altas que levaram à exceção do Nx 24.0.3 |
| ESLint. Regras [`no-restricted-globals`](https://eslint.org/docs/latest/rules/no-restricted-globals), [`no-restricted-properties`](https://eslint.org/docs/latest/rules/no-restricted-properties), [`no-restricted-syntax`](https://eslint.org/docs/latest/rules/no-restricted-syntax), [`no-restricted-exports`](https://eslint.org/docs/latest/rules/no-restricted-exports) (opções conferidas no código do ESLint 10.13.0) | Proibições do motor e do esquema; sem `export default` |
| dukeluo. [`eslint-plugin-check-file`](https://github.com/dukeluo/eslint-plugin-check-file) 3.3.2 (Apache-2.0) | Nomes de arquivo e pasta em *kebab-case* (guia, seção 4) |
| Stryker. [stryker-js](https://github.com/stryker-mutator/stryker-js) 10.1.1: esquema de configuração de `@stryker-mutator/api` e carregador de plugins (`dist/src/di/plugin-loader.js`); [troubleshooting](https://stryker-mutator.io/docs/stryker-js/troubleshooting/) | Configuração da mutação; plugins pelo nome com pnpm; execução a partir da raiz |
| Zod. [API, `.exactOptional()`](https://github.com/colinhacks/zod/blob/main/packages/docs/content/api.mdx) | `exactOptionalPropertyTypes` ligado |
| [husky](https://github.com/typicode/husky) 9.1.7; [lint-staged](https://github.com/lint-staged/lint-staged) 17.6.0; [commitlint](https://commitlint.js.org/) 21.2.4 com `config-conventional` | Hooks locais; mensagens de commit, inclusive o limite de 100 caracteres por linha do corpo |
| gitleaks. [Release 8.30.1](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) e [gitleaks-action](https://github.com/gitleaks/gitleaks-action) v3.0.0 (README e `src/gitleaks.js`) | Busca de segredos no pre-commit e no CI; sem licença em conta pessoal; `pull-requests: read` num repositório privado |
| Semgrep. [Semgrep CE](https://docs.semgrep.dev/deployment/oss-deployment); imagem `semgrep/semgrep` 1.182.1 no Docker Hub | Análise estática no CI sem conta, no lugar do CodeQL (ADR-0010) |
| [fast-check](https://github.com/dubzzz/fast-check) 4.10.3 (MIT), com [`pure-rand`](https://github.com/dubzzz/pure-rand) 8.4.2 (MIT): datas de publicação e scripts conferidos com `pnpm view` em 26/11/2026; parâmetros `seed` e `numRuns` conferidos em `lib/fast-check.d.ts` | Testes por propriedade do motor (ADR-0009), a partir do sub-plano 4; 7 dias de idade e sem script de instalação |
| GitHub. Releases de [`actions/checkout`](https://github.com/actions/checkout/releases) v7.0.1, [`actions/setup-node`](https://github.com/actions/setup-node/releases) v7.1.0 e [`pnpm/action-setup`](https://github.com/pnpm/action-setup/releases) v6.1.0 (suporte ao pnpm 12) | Actions fixadas pelo hash do commit |

## Mercado

As fontes do levantamento de concorrência estão no [relatório inicial](../archive/2026-10-19-relatorio-inicial.md#fontes).

**Atenção:** algumas são de sites secundários (agregadores e espelhos) e devem ser trocadas pelas páginas oficiais dos fornecedores antes de qualquer uso público.

## A ler

- Os dois trabalhos de ensino com simulação, antes do marco 5, para aproveitar o que já foi aprendido.
