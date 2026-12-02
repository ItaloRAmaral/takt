# Prática das ferramentas e da literatura para quatro decisões do sub-plano 6 (estado em 30/11/2026)

> Convenção de rótulos:
> - **[Fato]**: sustentado pela fonte citada, cuja página eu li nesta sessão (URL completa ao lado).
> - **[Estimativa]**: dedução minha a partir de fatos citados, ou conteúdo que só vi no **trecho do buscador** porque a página não abriu (403, 307 ou 404). Nesses casos o rótulo diz "trecho do buscador".
> - **[Palpite]**: opinião de projeto sem fonte direta.
>
> Contexto: Takt é um simulador didático de fábrica, com motor de eventos discretos em TypeScript num Web Worker. É determinístico com semente fixa, usa replicações independentes e reporta média e IC de 95%.
>
> Limites desta pesquisa: a ajuda oficial da Siemens (Plant Simulation) exige login. As páginas de ajuda da AnyLogic (anylogic.help) responderam 403 e os fóruns da Simio e da FlexSim responderam 307/403. A ajuda do Arena não está publicada na web, então usei o livro de Rossetti, que acompanha o Arena. Onde só havia trecho do buscador, o rótulo é **[Estimativa]**.

---

## 1. Indicadores sem valor em algumas replicações

Decisão em revisão: a média e o IC entre replicações usam só as replicações que têm valor (ex.: tempo médio no sistema quando nenhuma entidade saiu), e o resultado informa "k de N".

### O que as ferramentas fazem

**Arena**
- [Fato] O relatório Category Overview mostra **médias entre replicações**, e o Arena registra o valor de cada medida "at the end of every replication". Ele só reporta a meia-largura de 95%. Rossetti, *Simulation Modeling and Arena*, cap. 3, §3.2.1–3.3.3: https://rossetti.github.io/RossettiArenaBook/03-Chapter3.html
- [Fato] "At least two completed replications are needed to form a confidence interval". Rossetti, cap. 3, §3.5 (mesma URL).
- [Fato] Numa execução única, a meia-largura vem de *batch means*. O algoritmo só forma lotes com pelo menos 320 observações de *tally*. Abaixo disso o relatório mostra **"Insufficient"** no lugar da meia-largura. Se os lotes não passam no teste de independência, mostra **"Correlated"**. Rossetti, cap. 5: https://rossetti.github.io/RossettiArenaBook/05-Chapter5.html
- [Estimativa] Logo, "Insufficient" é um aviso sobre dados **dentro** de uma replicação, não entre replicações. Não achei fonte sobre o que o Arena mostra, entre replicações, para um *tally* sem nenhuma observação numa replicação (zero, vazio ou exclusão). Não há fonte confiável publicada sobre isso.

**Simio**
- [Fato] A meia-largura no Pivot Grid é "one-half of a confidence interval with the 'Confidence Level' as specified in the Experiment Properties", com padrão de 95%. O livro-texto não trata NaN nem valores ausentes. *Simulation Modeling with Simio*, 6ª ed., §3.4.4: https://textbook.simio.com/Workbook6/simulation-output-analysis.html
- [Estimativa, trecho do buscador] No fórum da Simio (tópico 3769, "Responses not showing in few experiments"), uma resposta diz que a *response* aparece **vazia** quando "there are no observations or when one or more of the observations generates an error or a NaN result". O usuário perguntou se devia descartar as replicações com problema, e o trecho não traz resposta oficial. https://forum.simio.com/topic/3769-responses-not-showing-in-few-experiments/ (307, não abriu)
- [Estimativa] Se o trecho estiver certo, uma replicação com NaN "contamina" a célula agregada e o usuário vê um vazio, sem "k de N".

**AnyLogic**
- [Estimativa, trecho do buscador] Na API, `StatisticsDiscrete.mean()` e `meanConfidence()` retornam **0** quando nenhuma amostra foi adicionada. Isso não se distingue de um zero real. https://anylogic.help/api/com/anylogic/engine/analysis/StatisticsDiscrete.html (403)

**Simul8**
- [Fato] Uma *Trial* tem 5 *runs* por padrão e limites de confiança de 95% (80% a 99,9% disponíveis). A coluna central é a média do *trial* e as laterais mostram a confiabilidade da média. A página não diz o que acontece com *runs* com erro ou KPI ausente. https://support.minitab.com/en-us/simul8/help-and-how-to/simulation-key-concepts/trials/
- [Fato] O *KPI Summary* mostra o intervalo ao fim do *trial*. Também não trata KPI indisponível em alguns *runs*. https://support.minitab.com/en-us/simul8/help-and-how-to/results-and-validation/kpi-summary/

**Plant Simulation**
- [Fato] No ExperimentManager, "Observations per experiment" é o número de replicações, e a aba *Evaluation* pode mostrar intervalos de confiança. Ele coleta médias, desvios-padrão e p-valores, e guarda os resultados por replicação. Mes, *A Plant Simulation Tutorial*, versão 2404 (2025), §5.8–5.9: https://www.utwente.nl/en/bms/iebis/staff/mes/plantsimulation/tutorialplantsimulation2404-v20250502.pdf
- Não encontrei, em fonte acessível, como ele trata uma saída indefinida numa observação.

**FlexSim**
- [Estimativa, trecho do buscador] O Experimenter mostra o IC da média (90/95/99%) por cenário e *box plots*. Para replicações que dão resultado inválido, a equipe da FlexSim sugere salvar os dados do *dashboard* por replicação e rodar de novo, interativamente, a replicação que falhou. https://forums.autodesk.com/t5/flexsim-forum/replications-experimenter/m-p/13591058 (não aberto)

### Leitura estatística
- [Estimativa] Média e IC só sobre as k replicações com valor estimam uma média **condicional**: "tempo no sistema, dado que ao menos uma entidade saiu". Essas replicações tendem a ser as mais "favoráveis", então há viés de seleção quando k < N. A literatura de análise de saída lida não trata esse caso.
- [Palpite] Duas alternativas que as fontes não discutem:
  - Estimador de razão sobre todas as replicações: tempo total somado dividido pelas saídas somadas. Ele exige IC por método delta ou bootstrap, o que é mais complexo para ensino.
  - Tornar o indicador bem definido por construção. Exemplo: o tempo de quem saiu mais o tempo parcial de quem está no sistema, que é outro indicador.

### Conclusão para o Takt
A prática **não contradiz** a decisão. Ela a **refina**: nenhuma ferramenta pesquisada tem um tratamento melhor documentado.
- Arena exige ≥ 2 replicações e marca "Insufficient" dentro da replicação.
- Simio parece mostrar vazio.
- AnyLogic devolve 0, o que é enganoso.
- "k de N" é **mais transparente** que todas elas.

Recomendações:
- (a) Manter a média e o IC sobre as k replicações com valor e mostrar "k de N" junto ao número.
- (b) Sem IC quando k < 2, coerente com Arena e Rossetti. Mostrar "insuficiente" em vez de meia-largura.
- (c) Quando k < N, um aviso didático de que o valor é condicional ("só nas replicações em que houve saída") **[Palpite]**.
- (d) Nunca usar 0 como valor ausente.

Confiança: média-alta para (a), (b) e (d). (c) é opinião.

---

## 2. Gargalo entre replicações

Decisão em revisão: gargalo = estação com a maior fração ativa média (ocupada + reparo), mais a contagem de replicações em que cada estação foi o gargalo.

### Ferramentas
- **Plant Simulation**
  - [Fato] Tem o objeto **BottleneckAnalyzer** na pasta *Tools* da biblioteca. Tutorial Mes 2404, §2.4.6 (figura da Class Library), URL acima.
  - [Estimativa, trecho do buscador] Ele mostra, por estação, as frações de tempo em *working / waiting / blocked / failed / paused*, em barras sobre cada objeto. A análise é estática, feita sobre as estatísticas de **uma** execução. Fontes secundárias (guias de aluno, artigos no ResearchGate) citam ranking por utilização entre 90 e 100% como "capacity bottleneck".
  - Não achei documentação oficial acessível de que o BottleneckAnalyzer agregue replicações ou mostre incerteza.
- **FlexSim**: [Estimativa, trecho do buscador] há gráficos de estado e utilização em *dashboards* e IC por *performance measure* no Experimenter. Não achei recurso documentado de "detecção de gargalo".
- **Simul8**: [Estimativa, trecho do buscador] o material do fabricante promete "pinpoint bottlenecks", mas via visualização (cores de fila, *Label Block*), não um detector documentado. https://www.simul8.com/applications/find-and-remove-bottlenecks (não aberto)
- **Simio, Arena, AnyLogic**: não achei detector de gargalo embutido documentado.
- [Estimativa] Conclusão: nenhuma ferramenta pesquisada documenta "gargalo entre replicações com incerteza". O usuário compara utilizações (com IC) ou estados por estação.

### Literatura
- [Fato] Roser, Nakano e Tanaka (WSC 2003) definem o **método da utilização** como "percentage of time a machine/AGV is active". "As both working times and repair times can constrain the system, the utilization method uses the combined working and repair time percentages". Isso é **exatamente** a fração ativa do Takt. Eles mostram a utilização **com IC de 95%** e só concluem que M2 "has truly the largest utilization" porque os ICs não se sobrepõem. Mesmo assim, num sistema com bloqueio (AGVs, *buffers* de 1), o método **errou o gargalo**. O verdadeiro, confirmado experimentalmente pela sensibilidade do *throughput*, eram os AGVs (66% de utilização contra 80% de M2). Tabela 6: utilização "Accuracy: Medium". "Comparison of bottleneck detection methods for AGV systems": https://www.informs-sim.org/wsc03papers/147.pdf
- [Fato] Roser, Nakano e Tanaka (WSC 2002), "Shifting bottleneck detection": na utilização, "the utilizations of different machines are often very similar, and it cannot be said for sure which machine is the bottleneck", e o método não detecta gargalos momentâneos. O método do **período ativo** classifica como ativos "Working, in repair, changing tools, serviced" e como inativos "Starving, blocked". Ele reporta o **percentual do tempo** em que cada máquina é gargalo único ou em transição, **com IC de 95%** sobre o total. No exemplo complexo, os ICs de M2, M3 e M7 eram "too wide to make an exact distinction". https://www.informs-sim.org/wsc02papers/145.pdf
- [Fato] Mesmo artigo: num *flow shop* com M1, M2 e M4 de utilização idêntica (80%), as probabilidades de gargalo diferem (33%, 23%, 22%). "Utilization is not always a suitable measurement to detect the bottleneck". URL acima.
- [Fato] O mesmo artigo apresenta a medida de "shiftiness" β = 1 − c_v/√n de Lawrence e Buss (1994), em que c_v é o coeficiente de variação das probabilidades de gargalo. β vai de 0 (gargalo único) a 1 (todos igualmente prováveis). URL acima.

### Leitura para a decisão
- [Estimativa] Contar "em quantas replicações cada estação foi o gargalo" é uma estimativa por replicação da probabilidade de a estação ter a maior fração ativa. É análogo, em escala de replicação, à "bottleneck probability" de Roser, que é em escala de tempo. A contagem k/N **já é** uma medida de incerteza, e é intuitiva para ensino.
- [Estimativa] A contagem sozinha não diz se a diferença é significativa. Roser usa a sobreposição de ICs das frações ativas para isso.
- [Estimativa] Como as replicações compartilham a configuração, comparar duas estações dentro da mesma replicação é natural. A diferença pareada das frações ativas (estação 1ª menos 2ª) com IC é a análise mais direta. É o raciocínio de pareamento/CRN de Law; não vi fonte específica para gargalo.

### Conclusão para o Takt
A prática **apoia com ressalvas** e a literatura **refina**.
- A fração ativa (ocupada + reparo) é o "método da utilização" canônico (Roser 2003). É fácil e explicável, mas tem precisão "média". Erra em linhas com bloqueio, justamente o caso de *buffers* finitos.
- A contagem por replicação é uma boa ideia didática e não tem equivalente nas ferramentas.

Mais recomendado:
- (a) Manter a definição, mas rotular como "maior fração ativa" ("candidato a gargalo") e mostrar as frações ativas de todas as estações com IC.
- (b) Mostrar a contagem k/N de replicações em que cada estação liderou.
- (c) Sinalizar "gargalo indefinido" quando os ICs das duas maiores se sobrepõem ou quando nenhuma estação lidera na maioria das replicações. O limiar exato é **[Palpite]**.
- (d) Registrar como evolução futura o método do período ativo ("shifting bottleneck"), que trata bloqueio e gargalos que mudam.

Confiança: alta quanto ao que a literatura diz. Média quanto ao limiar de "indefinido".

---

## 3. Execução que passa de um limite de segurança, falha ou entra em *deadlock*

Decisão em revisão: a execução lança só o erro (limite e replicação), sem resultados parciais. Para *deadlock*, roda todas as replicações e lança uma vez, com o número de replicações travadas e o primeiro *deadlock* (instante e elementos no ciclo).

### Ferramentas
- **Plant Simulation**
  - [Estimativa, trecho do buscador] O ExperimentManager tem um parâmetro para **cancelar observações longas demais**, definido em tempo real (relógio de parede), não em tempo simulado. Uma resposta numa Q&A da Siemens diz que, sem tempo de fim, a observação nunca termina e é cancelada. O trecho cita a ajuda 15.2: o ExperimentManager encerra execuções que abrem o *Debugger* ou entram em laço infinito. https://community.sw.siemens.com/s/question/0D54O00006HjNZySAN/error-experiment-manager (a página não renderizou)
  - [Fato] No modo interativo, um *Method* com erro **para a simulação** e mostra a linha com erro no *Method Debugger*. Um *Method* que roda mais de 10 s abre um aviso para abrir o *debugger* e terminar a execução. Tutorial Mes 2404, §3.9 passo 15 e §7.6, URL acima.
- **FlexSim**: [Estimativa, trecho do buscador] o Experimenter **termina** mesmo com exceções em algumas replicações. Um funcionário da FlexSim diz: "if some replications have exceptions and others don't, I wouldn't trust the results from the replications that had exceptions". Ele recomenda rodar de novo, interativamente, a replicação que falhou. https://forums.autodesk.com/t5/flexsim-forum/experimenter-scenario-replication-error/m-p/13502493 (403)
- **Simio**: [Estimativa, trecho do buscador] erros aparecem no experimento e podem não aparecer no modo interativo. Já houve um *bug* (corrigido na 6.96) que escondia esses erros. Para reproduzir, usa-se o **mesmo número de replicação** nas opções avançadas do modo interativo. https://forum.simio.com/topic/1368-debugging-experiments/ (307)
- **AnyLogic**: [Estimativa, trecho do buscador] experimentos têm estado `ERROR`. Só o *Custom experiment* (edições Professional e Researcher) oferece um gancho `onError(Throwable)`. O *Parameter Variation* padrão não documenta continuar após erro. https://anylogic.help/anylogic/experiments/custom-experiment.html (403)
- **Ciw (Python, acadêmico)**
  - [Fato] Tem **detecção de *deadlock*** embutida (`ciw.deadlock.StateDigraph`) e o método `simulate_until_deadlock`. O atributo `times_to_deadlock` guarda o tempo até o *deadlock* a partir de cada estado registrado. Para ser útil, exige um *state tracker*. https://ciw.readthedocs.io/en/latest/Guides/System/deadlock.html
  - [Estimativa] No Ciw o *deadlock* é um **resultado** a medir, não um erro.

### Leitura para a decisão
- [Estimativa] Nenhuma ferramenta pesquisada documenta "abortar o experimento inteiro e descartar tudo".
  - As comerciais tendem a **continuar** e marcar/registrar a replicação problemática (FlexSim, provavelmente Simio).
  - Para laço infinito, o Plant Simulation cancela a **observação** pelo relógio de parede.
  - O especialista da FlexSim desaconselha confiar nas replicações com exceção, o que apoia excluí-las.
- [Estimativa] O ponto comum é **reproduzir a replicação que falhou pelo seu número/semente**. O determinismo do Takt permite isso sem custo.
- [Palpite] Para um público de ensino, "sem resultados parciais" é defensável:
  - Passar de um limite (eventos, tempo, elementos) quase sempre indica modelo mal especificado (instável, sem fim, explosão de WIP).
  - Mostrar médias de um subconjunto sobrevivente seria viés de seleção, o mesmo problema do item 1 em escala maior.
  - Um erro claro e acionável ensina mais.

  O custo é perder informação diagnóstica, por exemplo saber se as outras 29 replicações estavam normais.
- [Palpite] Para *deadlock*, rodar todas e informar "m de N travaram + primeiro *deadlock* (instante, ciclo)" se alinha ao Ciw, que mede o *deadlock*, e à prática de identificar a replicação para reproduzir.

### Conclusão para o Takt
A prática **não apoia nem contradiz** diretamente. Não há ferramenta que aborte tudo, mas também não há uma que trate replicações com erro como resultado válido.

A decisão é **defensável e coerente** para ensino, com refinamentos:
- (a) A mensagem do limite deve trazer o índice da replicação, a semente e o modo, para o aluno reproduzi-la isoladamente. É o padrão Simio/FlexSim de "rodar a replicação k".
- (b) No *deadlock*, manter a contagem "m de N" e os dados do primeiro *deadlock*. Considerar listar os índices das replicações travadas **[Palpite]**.
- (c) Documentar, no texto do erro, que resultados parciais não são mostrados porque seriam enviesados **[Palpite]**.
- (d) Opcional futuro: limite também em tempo de parede, como o Plant Simulation **[Estimativa]**.

Confiança: média. A prática das ferramentas veio sobretudo de trechos de fórum.

---

## 4. Versão do motor e reprodutibilidade (golden result)

Decisão em revisão:
- O resultado registra `ENGINE_VERSION`, uma constante igual à versão do pacote e checada por teste, mais a semente e o modo.
- Um teste de regressão guarda a impressão digital do resultado de uma planta fixa junto com a versão. Mudar o resultado sem subir a versão faz o teste falhar.

### Diretrizes
- [Fato] **STRESS-DES** (Monks et al. 2018/2019, *Journal of Simulation* 13(1):55–67, DOI 10.1080/17477778.2018.1442155):
  - 5.1: "State the operating system and version and build number", mais nome, versão e *build* do software de DES e das bibliotecas.
  - 5.2: "State the algorithm used to generate random samples" e como sementes/*streams* são distribuídas com CRN.
  - 4.3: método de estimação e número de replicações.
  - 6.1: como obter o modelo.

  Resumo do checklist em https://pythonhealthdatascience.github.io/stars/pages/research/stress.html. A página não menciona revisão posterior (STRESS 2.0).
- [Fato] Heather, Monks, Harper, Mustafee e Mayne (2025), "On the reproducibility of discrete-event simulation studies in health research", *Journal of Simulation* (DOI 10.1080/17477778.2025.2552177). Em 8 modelos publicados, 50% reproduziram totalmente, com até 28 h de trabalho por modelo.
  - "Including a random seed is crucial for ensuring consistent results from stochastic models like DES" (§4.1.2).
  - Só 2 estudos listavam todos os pacotes e "none gave all versions". Recomendação de registrar "the specific versions used, as code may break with package updates" (§4.1.1).
  - Os autores escreveram testes que "run the model to confirm it produces consistent results" (§2.4).

  https://arxiv.org/abs/2501.13137 e https://arxiv.org/html/2501.13137
- [Fato] Villamar et al. (2025), "Metadata practices for simulation workflows", *Scientific Data* 12:942: reproduzir resultados de simulação "relies on tracking and organizing the metadata describing the numerical experiments". https://arxiv.org/abs/2408.17309
- [Estimativa, trecho do buscador] O mesmo artigo diz que versões diferentes de software "can lead to discrepancies in experiment results" e recomenda guardar a versão do modelo, do simulador e das dependências por experimento. Não li o corpo.

### Versionamento semântico
- [Fato] SemVer 2.0.0:
  - MAJOR para "incompatible API changes", MINOR para funcionalidade compatível, PATCH para "backward compatible bug fixes". "A bug fix is defined as an internal change that fixes incorrect behavior".
  - "Software using Semantic Versioning MUST declare a public API."
  - Não se altera uma versão publicada.

  https://semver.org/
- [Estimativa] O SemVer não diz se **mudar números de saída** de uma simulação é quebra de API. Cabe ao Takt **declarar** na sua API pública que "mesma versão + mesma semente + mesmo modo ⇒ mesmo resultado". Com isso, mudar resultado exige no mínimo subir a versão, e a decisão de qual dígito subir fica documentada.

### Ferramentas e versão no resultado
- [Fato] O Plant Simulation expõe no próprio modelo o *RandomNumbersVariant*, "Increment Variant on Reset" e "Antithetic Random Numbers", e o ExperimentManager expõe `currExpNo` e `currRunNo`. É proveniência de aleatoriedade, não de versão. Tutorial Mes 2404, §3.10 e §5.9, URL acima.
- **Não encontrei fonte confiável** de que Arena, Simio, AnyLogic, FlexSim, Simul8 ou Plant Simulation gravem a versão do motor junto aos resultados exportados.
- [Estimativa, trecho do buscador] Em outras áreas, o padrão é registrar a versão no log ou no próprio arquivo de saída. Exemplos: o Flash-X grava a versão do repositório e da pilha de software em cada log (https://arxiv.org/pdf/2308.15637) e o LHCb grava proveniência no arquivo (https://arxiv.org/pdf/1910.02863). Nenhum dos dois foi aberto.

### Testes "golden master" e armadilhas
- [Estimativa, trecho do buscador] Projetos de simulação numérica usam testes *golden* com arquivos de referência. Floats são comparados com tolerância relativa, por exemplo 1e-12 no solver MFC, por causa de arredondamento e otimizações não IEEE. Regerar a referência é um passo deliberado (bdsim PR #156). https://github.com/petercorke/bdsim/pull/156 e https://arxiv.org/pdf/2509.13575 (não abertos)
- [Fato] Para estocásticos, a reprodutibilidade **independente** (outra implementação ou outras sementes) é tratada como igualdade em distribuição, não bit a bit (EFECT, Sego et al. 2024). https://arxiv.org/abs/2406.16820
- [Fato] O ECMAScript só exige arredondamento correto em `Math.sqrt` e nas quatro operações. `exp`, `log`, `pow` e as trigonométricas são "implementation-approximated". Já registrado em `docs/research/precisao-de-log-e-exp.md` e motivo de ADR-0011/0014, que fazem o motor usar `log`/`exp` próprios.
- [Estimativa] Com isso, se o motor só usa `+ − × ÷`, `sqrt` e funções próprias (sem `Math.*` aproximado e sem `**`), e não depende de ordem de iteração não especificada, a impressão digital exata (bit a bit) é **viável** entre motores JS. O caveat é que toda iteração sobre `Map`/`Set`/objetos precisa ter ordem definida. Essa ordem é a de inserção pela especificação, mas vale verificar no código.
- [Palpite] Armadilhas do teste *golden*:
  - (1) A impressão digital deve ser sobre uma serialização canônica (ordem de chaves fixa e números serializados de forma estável), não sobre um objeto.
  - (2) "Regerar a referência" vira reflexo e esvazia o teste. Mitigação: o teste exige que versão nova e referência nova venham juntas, que é o que a decisão propõe.
  - (3) Uma planta única cobre pouco. Uma ou duas plantas com falhas, defeitos e esteira dão mais sinal.
  - (4) O teste não prova correção, só estabilidade. Os testes estatísticos (Little, conservação) continuam necessários.

### Conclusão para o Takt
A prática **apoia** a decisão. STRESS-DES 5.1/5.2 e Heather et al. 2025 pedem exatamente versão, semente e algoritmo de aleatoriedade. Gravar `ENGINE_VERSION` + semente + modo no resultado vai **além** do que as ferramentas comerciais documentam.

O teste *golden* é uma prática usada em software científico. Nas fontes de DES lidas, só o vi como "testes que confirmam resultados consistentes" (Heather et al.).

Mais recomendado:
- (a) Manter a decisão.
- (b) Declarar na documentação da API que mudar o resultado para a mesma entrada exige subir a versão, e qual dígito (PATCH para correção, MINOR/MAJOR conforme a política do Takt; a escolha é **[Palpite]**).
- (c) Gravar também o identificador do algoritmo de PRNG no resultado (STRESS 5.2).
- (d) Usar impressão digital exata (sem tolerância), justificada pelas ADR-0011/0014, sobre serialização canônica.
- (e) Rodar o *golden* em mais de um motor JS no CI, se o custo for baixo **[Palpite]**.

Confiança: alta para registrar versão e semente. Média para o *golden* exato. Viável pelo desenho do motor, mas as fontes externas usam tolerância.

---

## Resumo das conclusões

| # | Recomendação | Confiança |
| --- | --- | --- |
| 1 | Manter média/IC só nas k replicações com valor, mostrando "k de N". Sem IC se k < 2 (como Arena). Nunca 0 como ausente (AnyLogic faz isso). Opcionalmente avisar que o valor é condicional. Nenhuma ferramenta tem tratamento melhor documentado. | Média-alta |
| 2 | A fração ativa (ocupada + reparo) é o "método da utilização" de Roser (2003), que tem precisão média e erra com bloqueio. Manter, rotulando como "maior fração ativa", com as frações de todas as estações com IC, a contagem k/N de liderança e o estado "indefinido" quando os ICs se sobrepõem. Nenhuma ferramenta documenta gargalo entre replicações. | Alta (literatura) / média (limiares) |
| 3 | "Sem resultados parciais" é defensável para ensino. Médias de sobreviventes seriam enviesadas, e a FlexSim desaconselha confiar em replicações com exceção. As ferramentas, porém, tendem a continuar e marcar. Incluir índice, semente e modo da replicação no erro para reproduzi-la. No *deadlock*, manter "m de N" e o primeiro ciclo (o Ciw trata o *deadlock* como medida). | Média |
| 4 | Gravar `ENGINE_VERSION` + semente + modo (e o id do PRNG) segue STRESS-DES 5.1/5.2 e Heather et al. 2025. Não achei ferramenta comercial que grave a versão no resultado. O *golden* com versão acoplada é boa prática. Usar serialização canônica e impressão digital exata, viável pelas ADR-0011/0014. Declarar na API que mudar resultado exige subir versão (SemVer exige API pública declarada). | Alta (versão/semente) / média (*golden* exato) |

## Referências usadas (para `docs/product/references.md`, se aprovadas)
- Rossetti, M. D. *Simulation Modeling and Arena* (online), caps. 3 e 5. https://rossetti.github.io/RossettiArenaBook/
- Simio. *Simulation Modeling with Simio*, 6ª ed., cap. 3. https://textbook.simio.com/Workbook6/simulation-output-analysis.html
- Minitab/Simul8 Help: Trials; KPI Summary. https://support.minitab.com/en-us/simul8/help-and-how-to/simulation-key-concepts/trials/ ; https://support.minitab.com/en-us/simul8/help-and-how-to/results-and-validation/kpi-summary/
- Mes, M. R. K. *Simulation Modelling using Practical Examples: A Plant Simulation Tutorial*, v2404 (2025). https://www.utwente.nl/en/bms/iebis/staff/mes/plantsimulation/tutorialplantsimulation2404-v20250502.pdf
- Roser, C.; Nakano, M.; Tanaka, M. Shifting Bottleneck Detection. WSC 2002, 1079–1086. https://www.informs-sim.org/wsc02papers/145.pdf
- Roser, C.; Nakano, M.; Tanaka, M. Comparison of Bottleneck Detection Methods for AGV Systems. WSC 2003, 1192–1198. https://www.informs-sim.org/wsc03papers/147.pdf
- Ciw docs, How to Detect Deadlock. https://ciw.readthedocs.io/en/latest/Guides/System/deadlock.html
- Monks, T. et al. Strengthening the reporting of empirical simulation studies: Introducing the STRESS guidelines. *Journal of Simulation* 13(1):55–67. DOI 10.1080/17477778.2018.1442155 (checklist via https://pythonhealthdatascience.github.io/stars/pages/research/stress.html)
- Heather, A. et al. On the reproducibility of discrete-event simulation studies in health research. *Journal of Simulation* (2025). DOI 10.1080/17477778.2025.2552177. https://arxiv.org/html/2501.13137
- Villamar, J. et al. Metadata practices for simulation workflows. *Scientific Data* 12:942 (2025). https://arxiv.org/abs/2408.17309
- Sego, T. J. et al. EFECT: A Method to Quantify the Reproducibility of Stochastic Simulations (2024). https://arxiv.org/abs/2406.16820
- Semantic Versioning 2.0.0. https://semver.org/
