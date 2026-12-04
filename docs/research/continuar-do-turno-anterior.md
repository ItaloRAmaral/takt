# Continuar do turno anterior (sub-plano 6c)

> **Resumo.** Esta pesquisa responde as perguntas abertas do modo "continuar do turno anterior" (RN-SIM-007, PDR-0020): de que estado parte cada replicação, o que acontece com o gerador, o que o estado salvo precisa guardar, como contar as peças herdadas, quando um estado salvo deixa de servir para a planta e como testar o modo.
>
> - Law classifica a fábrica cujo WIP passa de um turno para o outro como **não terminante**. O "turno típico" do PDR-0020 é o que ele chama de parâmetro de ciclo em regime estável.
> - **A replicação i continua da replicação i** da execução anterior: as N saídas continuam independentes, e o IC de 95% vale. Partir todas de um estado só dá um IC válido só para aquele estado. Para o "turno típico", ele é estreito demais (Glynn 1988): cobriu o alvo em 81,5% das vezes, contra 92,2%, numa simulação da M/M/1.
> - **Gerador:** nenhuma fonte trata o caso. Continuar o gerador de onde parou faz "turno + turno" igual a uma corrida de 2T, o critério de retomada do Simulink. Reusar a subsequência r desde o início faz o turno 2 repetir o turno 1 (correlação de 0,07 para 0,92).
> - O `FinalState` de hoje **não basta** para retomar: faltam o estado dos geradores, os destinos já decididos, a ordem de espera e as leituras das esteiras.
> - **Peças herdadas** contam o lead time desde a chegada original, como no corte do aquecimento (RN-SIM-008).
> - **Compatibilidade:** as ferramentas que documentam o ponto recusam o estado salvo quando a estrutura do modelo muda. Nenhuma fonte trata capacidade reduzida abaixo das peças guardadas nem distribuição trocada: isso é decisão de produto.
> - **Teste mais forte e barato:** "T, salvar, continuar T" igual ao regime estável com aquecimento T e duração 2T, indicador a indicador.

Pesquisa de 04/12/2026, feita por dois pesquisadores em paralelo. As notas completas, com cada afirmação rotulada e citada, estão em:

- [ferramentas e literatura](notes/continuar/ferramentas-e-literatura.md);
- [estatística e testes](notes/continuar/estatistica-e-testes.md).

Ela parte de [aquecimento em simulação didática](aquecimento-em-simulacao-didatica.md), [literatura do motor](literatura-do-motor.md) e [corte do aquecimento e testes em regime](corte-do-aquecimento-e-testes-em-regime.md). O que elas já disseram não se repete aqui.

**Rótulos:** **[Fato]** vem de fonte lida; **[Fato secundário]** vem de trecho de busca, de resumo ou de quem cita a primária; **[Fato, código]** foi lido no repositório em 04/12/2026; **[Estimativa]** é cálculo ou dedução, com o método nas notas; **[Palpite]** é inferência sem apoio direto.

## 1. O que o motor e o esquema já fazem

- **[Fato, código]** O esquema aceita `mode: 'continue'` (`libs/plant-schema/src/structure/scenario.ts`). A compilação do motor recusa o modo como defeito, sem `code`, com a mensagem que aponta para o 6c.
- **[Fato, código]** Cada replicação devolve um `FinalState`: as peças na linha (elemento, chegada, retrabalhos), cada estação (estado, processamento restante, reparo restante, próxima falha), cada esteira (posição das peças, se anda, espaço na entrada) e cada fonte (próxima chegada). Os instantes são absolutos, de 0 a T.
- **[Fato, código]** O estado da replicação (`run-state.ts`) tem mais do que isso. Para retomar exatamente, faltam no `FinalState`:
  - o estado de cada gerador: tempos, roteamento e defeitos, por elemento;
  - o destino já decidido de cada peça (`destinationByPart`) e a última peça decidida por elemento;
  - quando cada peça entrou no elemento e desde quando ela está pronta para seguir, que decidem quem é puxado primeiro (RN-SIM-018);
  - as leituras das esteiras (quanto a correia andou, quando cada peça e a última entraram);
  - o processamento que faltava quando a estação quebrou;
  - a ordem de inserção dos eventos do mesmo instante (`sequences` da lista de eventos).
- **[Fato, código]** As `RunOptions` só têm os tetos e o `recordLog`. O roteiro já reserva o estado salvo para as opções no 6c.
- **[Fato, código]** A replicação cobre [0, T): um evento exatamente em T não acontece (RN-SIM-018). Numa continuação, ele cai no instante 0.

## 2. Que pergunta o modo responde

- **[Fato]** Law (2015, Exemplo 9.7, p. 495): uma fábrica de dois turnos "with work in process carrying over from one day to the next" **não** é terminante, porque "the ending conditions for one day [are] the initial conditions for the next day".
- **[Fato]** Law (p. 496) define o **parâmetro de ciclo em regime estável**: dividir o tempo em ciclos ("a cycle might be an 8-hour shift") e estimar a média da distribuição de regime do indicador por ciclo. Ele se estima com as técnicas do regime estável aplicadas à série de turnos (§9.6, p. 542–545).
- **[Fato]** Robinson (2004, §9.5.2, p. 150) cita, como uma das duas formas de definir condições iniciais, "run the simulation model for a warm-up period and record the status of the model, using this to define the initial condition of the model for future runs".
- **[Estimativa]** Continuar uma vez de um turno que partiu vazio responde "como é o **segundo** turno de uma linha que abriu vazia". Encadeando continuações, o alvo tende ao parâmetro de ciclo de Law, o "turno típico" do PDR-0020. Na M/M/1 com ρ = 0,8, um turno de 8 h já deixa o estado praticamente em regime: o WIP no fim tem média 3,9994 e variância 19,99, contra 4 e 20 em regime.

## 3. De que estado parte cada replicação

Três desenhos, para uma execução que continua de outra com N replicações:

- **(a) A replicação i continua do estado final da replicação i.**
  - **[Fato]** Law (p. 494) fundamenta a independência: "different runs use independent random numbers and the same initialization rule". No exemplo do banco (§9.4.3, p. 510–511), estados iniciais sorteados independentemente da mesma distribuição mantêm as saídas IID.
  - **[Estimativa]** Os N estados salvos são IID, porque as replicações anteriores eram. As N continuações saem IID, e o IC t vale para "o turno seguinte a uma execução anterior desse tipo".
- **(b) Todas as replicações partem de um estado só** (o da replicação 0, ou um escolhido).
  - **[Fato]** É o plano "não retangular" de Glynn (1988): uma passada pelo transiente gera o estado, e m réplicas condicionalmente independentes partem dele. A variância do estimador é (1/m)·E[v] + Var[b], em que o segundo termo **não cai com m** (eq. 3.6).
  - **[Fato]** É o que o AnyLogic faz num experimento com várias execuções: um *snapshot* para todas, com os parâmetros aplicados por cima (Borshchev 2008).
  - **[Estimativa]** O IC vale só condicionado àquele estado. Para o "turno típico", ele fica centrado no valor do estado escolhido e estreito demais. Na M/M/1 (400 experimentos de N = 30), o IC de (b) cobriu o alvo incondicional em 81,5% das vezes, contra 92,2% de (a). Os 92,2%, e não 95%, vêm da assimetria do WIP médio com N = 30.
- **(c) Sortear, para cada replicação, um dos N estados salvos.**
  - **[Fato]** Currie e Cheng (WSC 2013, §4.1) descrevem a prática: guardar o estado final de muitas corridas de aquecimento e sortear um por replicação.
  - **[Estimativa]** Com reposição, o alvo vira a média sobre os N estados salvos, e a incerteza de ter só N estados fica fora do IC. Sem reposição, com o mesmo N, é uma permutação de (a).
- **[Fato]** Hoad e Robinson (WSC 2011, conclusão) recomendam às ferramentas "Enable saves of the current end point for each replication in a simulation experiment so the run may be continued for each replication whenever required", isto é, um estado por replicação. Nenhuma ferramenta lida documenta isso hoje.
- **[Palpite]** O desenho (a) é o padrão defensável. O (b) só faz sentido rotulado como "a partir do estado da replicação r", porque o IC estreito passa uma falsa precisão sobre o turno típico.

## 4. O gerador ao continuar

- **[Fato]** Nenhuma fonte de simulação de manufatura trata o caso. O que existe:
  - L'Ecuyer et al. (WSC 2021, §1) recomendam, para números aleatórios comuns, uma subsequência por corrida, com todos os fluxos levados à próxima subsequência antes de cada corrida;
  - Law (2015, p. 596) mostra que começar a replicação 2 "where streams 1, 2, and 3 left off" tira a sincronia entre cenários que consomem quantidades diferentes de números. O remédio é passar a outros fluxos;
  - o Simulink garante que a simulação retomada de um *operating point* "match[es]" a ininterrupta. O SUMO e o pacote R `individual` **não** restauram o gerador por padrão, e restaurá-lo serve para reproduzir a corrida contínua.
- **[Estimativa]** As três políticas para a replicação r do turno 2:
  1. **Continuar o gerador** (estado de cada fluxo salvo): turno 1 + turno 2 é a mesma trajetória de uma corrida de 2T. O custo é guardar 6 inteiros por fluxo por replicação.
  2. **Subsequência nova** (por exemplo, um bloco por turno): distribuição correta, trajetória diferente da de 2T. Exige um mapeamento de "turno e replicação" para a subsequência, sem colisão entre continuações encadeadas e com N diferentes.
  3. **Reusar a subsequência r desde o início:** errado. O turno 2 consome os mesmos uniformes do turno 1. Na M/M/1 (40.000 replicações), a correlação entre os WIP médios dos dois turnos foi de 0,074 com o gerador continuado e de 0,924 com a subsequência reusada.
- **[Estimativa]** Números aleatórios comuns entre cenários (M/M/1, 8.000 pares, cenário B com serviço 10% mais rápido): o desvio da diferença por par foi 2,02 com cenários independentes, 1,00 com cada cenário continuando o próprio gerador e 1,04 com uma subsequência comum nova. Não foi medido em linhas com falhas, retrabalho e roteamento, em que o consumo por elemento diverge mais.
- **[Estimativa]** O argumento de Law contra continuar os fluxos já vale **dentro** de qualquer replicação do motor: num turno longo ou no regime estável, os fluxos de dois cenários também saem de sincronia quando o consumo diverge. Continuar o gerador trata a continuação como o resto de uma replicação mais longa, coerente com o regime estável.

## 5. O que o estado salvo precisa guardar

- **[Fato]** Simulink: "the final states alone do not provide enough information to continue the simulation". O *operating point* traz "complete information about the state of the model and simulation", inclusive o instante e o estado do motor de execução.
- **[Fato secundário]** FlexSim: num fórum, o arquivo de estado `.fst` "does not include pending events", e a execução recarregada recomeça do início.
- **[Estimativa]** Para "turno + turno = 2T", o estado precisa de tudo o que a seção 1 lista: eventos pendentes com os instantes já sorteados, atributos das peças, estado de cada estação e de cada esteira, ordem de espera e o estado de cada fluxo do gerador.
- **[Estimativa]** **Relógio:** em ponto flutuante, (x − T) + Δ nem sempre é igual a (x + Δ) − T. Deslocar os instantes para começar a continuação em 0 pode quebrar a igualdade bit a bit com a corrida de 2T. As saídas são duas: guardar os instantes absolutos e deslocar só na apresentação, ou aceitar uma tolerância no teste.
- **[Estimativa]** Reamostrar os tempos restantes em vez de guardá-los só preserva a distribuição para tempos exponenciais. Robinson (§9.5.2) chama de "quite unrealistic" tratar todas as paradas como se tivessem acabado de terminar. O `FinalState` já guarda os restantes.

## 6. Peças herdadas: lead time e Little

- **[Fato]** O Arena registra o tempo no sistema como "agora − atributo de chegada" (Kelton et al. 2014, p. 130). No encadeamento entre dias, "the time continues to advance" (p. 256).
- **[Fato]** Kim e Whitt (2013, §2.3) usam o tempo inteiro de cada cliente, mesmo antes de 0, e desaconselham contar só o tempo dentro da janela, por problemas de interpretação.
- **[Fato]** LL.2 (Little 2011, §2.2): contando as peças presentes em 0 como entradas do intervalo e só o tempo dentro dele, L = λW vale **exatamente** em qualquer intervalo.
- **[Estimativa]** Lead time desde a chegada original é o que a RN-SIM-008 já faz no corte do aquecimento. Usar o mesmo critério permite o teste "continuar = regime estável com aquecimento T". Na M/M/1, a diferença entre contar desde a chegada original (4,924 unidades) e desde o início da continuação (4,873) é pequena, porque umas 4 peças herdadas se diluem em umas 384 saídas.
- **[Estimativa]** Com o lead time inteiro, Little fecha só aproximadamente: a razão média L̄/(X̄·W̄) foi 1,0007, com desvio de 0,028 por replicação. A identidade exata por replicação é a LL.2, que o motor já testa no regime estável pela soma peça a peça.

## 7. Quando o estado salvo deixa de servir

- **[Fato]** Simulink: um *checksum* do conteúdo do modelo, guardado no *operating point*, dá **erro por padrão** quando se acrescentam, removem ou renomeiam blocos, ou quando mudam parâmetros não ajustáveis (tipos, tempos de amostragem, dimensões).
- **[Fato]** AnyLogic: o arquivo do *snapshot* traz a versão de serialização no cabeçalho, e só se restaura no mesmo experimento (Borshchev 2008).
- **[Fato]** `individual`: variáveis e eventos não podem ser acrescentados nem removidos, os tamanhos não podem mudar, e o formato do estado não deve ser usado entre versões do pacote.
- **[Fato]** Nenhuma fonte trata capacidade reduzida abaixo das peças que o elemento guarda, nem distribuição trocada.
- **[Estimativa]** Para o Takt, o padrão das fontes sugere:
  - guardar com o estado uma identidade da estrutura da planta (elementos por `id` e tipo, conexões) e a versão do motor;
  - recusar com `INVALID_PLANT` quando a estrutura ou a versão mudar.
- **[Fato, código]** Os cenários de uma planta só trocam parâmetros, pelos `overrides` (`libs/plant-schema/src/structure/scenario.ts`). A lista inclui `capacity` do buffer, `queueCapacity` da fonte, `lengthM` e `speedMPerMin` da esteira e `routing`. Então capacidade abaixo das peças guardadas pode acontecer entre dois cenários da mesma planta, sem nenhuma edição.
- **[Palpite]** Parâmetros não podem invalidar o estado por completo, porque comparar cenários que continuam do mesmo estado é o uso natural. As decisões que ficam com o usuário:
  - capacidade abaixo das peças guardadas: recusar ou não;
  - tempos já sorteados com a distribuição antiga: manter ou não;
  - estado vindo de outro cenário da mesma planta: aceitar ou não;
  - N, semente e duração diferentes da execução de origem: o que fazer em cada caso.

## 8. Casos de teste

Do mais barato ao mais caro. As faixas seguem o critério do 6b: cerca de 4 erros-padrão pela variância conhecida.

1. **Igualdade exata (CI de PR).** Com a mesma semente: corrida de T, estado salvo, continuação de T com o gerador continuado. Os indicadores devem sair iguais aos do regime estável com aquecimento T e duração 2T, e os eventos de [T, 2T) iguais aos da corrida de 2T. Só vale com o lead time desde a chegada original e com a política 1 do gerador. Um estado sem os eventos pendentes deve quebrar a igualdade.
2. **Linha de tempos fixos (CI de PR), valores exatos** (fonte de 70 s, estações de 50 e 55 s, T = 28.800 s):

   | Turno | Chegadas | Saídas | WIP médio | Lead time desde a chegada |
   | --- | --- | --- | --- | --- |
   | 1 (vazio) | 411 | 409 | 1723/1152 ≈ 1,495660 | 105 s |
   | 2 (continua) | 411 | 412 | 4319/2880 ≈ 1,499653 | 105 s |

   O estado em T tem a peça 410 na segunda estação, com 5 s restantes, a 411 na primeira, com 20 s, e a próxima chegada em 40 s. As saídas por turno seguem um ciclo de 7 turnos, um parâmetro de ciclo determinístico.
3. **Identidades por replicação (propriedade):** LL.2 com as peças herdadas, e conservação (WIP final = WIP herdado + chegadas aceitas − saídas − refugos).
4. **M/M/1 com k peças iniciais (CI de PR), desenho (b):** WIP médio de 8 h dado k, pela uniformização das equações de Kolmogorov (Parthasarathy 1987; Kaczynski et al. 2012). Os valores foram calculados pelo pesquisador e refeitos à parte em 04/12/2026 (script fora do repositório), com o mesmo resultado:

   | k | WIP médio | Desvio por replicação |
   | --- | --- | --- |
   | 0 | 3,7918 | 1,67 |
   | 4 | 3,8959 | 1,68 |
   | 12 | 4,6040 | 1,98 |
   | 20 | 5,9778 | 2,70 |

   Com N = 30 e k = 20, a faixa de ±4 erros-padrão é [4,00; 7,95]: exclui 3,79 e pega uma continuação que esquece o WIP.
5. **M/M/1 continuando de turnos que partiram vazios (CI noturno), desenho (a):** WIP médio 3,9999 (desvio 1,83), saídas 383,999. Com N = 30 a faixa é ±1,34, que **não** separa uma continuação que parte vazia (3,79). Separar exigiria umas 1.240 replicações.
6. **Desenho (CI noturno):** cobertura do IC em uns 400 experimentos, e a correlação entre turnos (≈ 0,07 com o gerador continuado, contra ≈ 0,92 com a subsequência reusada), que detecta o erro da política 3.

## 9. Decisões que ficam para o plano

Cada uma com a recomendação desta pesquisa, a confirmar com o usuário:

| Pergunta | Recomendação | Base |
| --- | --- | --- |
| De que estado parte cada replicação | A replicação i continua da i | Law, IID; Glynn, eq. 3.6; cobertura medida |
| Gerador | Continuar de onde parou | Igualdade com 2T e com o regime estável; sem mapeamento de subsequências; números aleatórios comuns parecidos na M/M/1 |
| Lead time das peças herdadas | Desde a chegada original | RN-SIM-008; Kim e Whitt; Arena |
| O que o estado guarda | Tudo o que a replicação precisa para retomar, num tipo próprio, separado do `FinalState` de exibição | Simulink; seção 1 |
| Relógio | Instantes absolutos no estado, deslocamento só no resultado, ou tolerância no teste | Ponto flutuante |
| Tempo entre turnos | Nenhum: a continuação começa no instante em que a anterior parou | Law, Exemplo 9.9 ("pasting together" dias) |
| Compatibilidade | Recusar quando a estrutura ou a versão do motor mudarem; regras próprias para capacidade e parâmetros | Simulink, `individual`, AnyLogic; sem fonte para os casos de parâmetro |

## 10. Lacunas

- A ajuda atual do AnyLogic e a documentação do FlexSim bloquearam o acesso automático. O que se diz deles sobre o gerador e sobre os eventos pendentes é trecho de busca ou o documento do AnyLogic 6 (2008).
- Não há documentação encontrada sobre salvar e retomar no Simio, no Plant Simulation e no ExtendSim. Isso não prova que o recurso falta.
- O site de L'Ecuyer bloqueou o acesso: a regra "corrida j na subsequência j" vem da versão de 2021 e de nota anterior do repositório.
- Nenhuma fonte analisa diretamente o desenho (a) nem a cobertura do (b). As conclusões vêm de Law, de Glynn e do Monte Carlo do pesquisador.
- O efeito do gerador continuado sobre os números aleatórios comuns foi medido só na M/M/1.
- Paradas entre turnos (noite, fim de semana) e o relógio das falhas nesse intervalo não foram pesquisados.
- Do livro de Banks et al., só os slides do capítulo 11 foram lidos. Kelton (1989) e Kelton e Law (1985) entram só pelas citações de Law e de Kaczynski et al.
