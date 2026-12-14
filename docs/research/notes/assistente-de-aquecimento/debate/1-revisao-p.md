# Debate, rodada 1: revisão P (engenharia de produção, ensino e produto)

> **Resumo.**
> - **Assistente (sub-plano 7):** a mecânica está boa para o produto. Os dois buracos são de apresentação, não de método:
>   - linhas de tempos fixos com ciclo "quebrado" recebem cortes estranhos, às vezes sem sugestão;
>   - a interface não tem regra para explicar o corte inválido, o `null`, o lead time sem corte e a sugestão maior que a duração.
>
>   Recomendo documentar esses casos e fixar um deles em teste, sem algoritmo novo no motor.
> - **Aviso do turno (PDR-0023):** é o ponto fraco.
>   - Nas minhas contas, ele avisa em cerca de 10% das linhas de tempos fixos sem fila, com `cutMin` de 370 a 450 min, para uma linha que enche em 1 a 4 min.
>   - Nas filas exponenciais, avisa quase na mesma taxa com e sem viés inicial.
>
>   Para o aluno, um aviso que contradiz o gráfico é pior que nenhum. Recomendo um **PDR novo** que troque o critério por uma comparação medida e verificável no gráfico: o WIP médio da segunda metade do turno contra o do turno inteiro, com aviso acima de 10%. O texto do aviso deve sugerir o modo continuar e o regime estável.
> - **Planta de exemplo:** o fato do PDR-0023 "com o 0,85, a planta de exemplo avisa nos três cenários" não é defeito. A planta é sobrecarregada de propósito, e o enchimento real leva de cerca de 140 a 350 min num turno de 480.

Revisor P, rodada 1, 10/12/2026. Escrito sem ver as revisões M e S.

**Rótulos:**
- **[Fato]:** vem de fonte lida, citada.
- **[Fato, repositório]:** vem de doc ou código do Takt.
- **[Estimativa]:** cálculo meu, com o método descrito.
- **[Palpite]:** opinião de produto sem apoio direto.

## Como calculei

**[Estimativa]** Os scripts estão no scratchpad desta sessão, que é temporário: `mser.py`, `det.py`, `round.py`, `mm1.py`, `mm1d.py` e `demo.py`. Rodei tudo com Python puro e `-I`, e o método vai aqui para ser refeito no motor.

- **MSER-5 como no plano:**
  - lotes de 5, resto descartado no fim;
  - d de 0 a b − 6, minimizando Σ(Yⱼ − Ȳd)²/(b − d)², com empate no menor d;
  - válido se 2d < b − 5;
  - tentativas: n₀ = máx(T, 100) fatias, mais 5·⌈b₀/10⌉ fatias por tentativa, até 10;
  - tentativa válida: vazão e WIP válidos, e lead time válido ou `noData`;
  - sugestão: o maior corte válido.
- **Aviso do PDR-0023:** com n = T fatias, avisa se 5d > T/4, com o corte válido ou não.
- **Linhas de tempos fixos:**
  - chegada fixa a cada a segundos, com a primeira em a (RN-SIM-018);
  - estações em série com soma S dos ciclos e a ≥ maior ciclo, então nenhuma peça espera;
  - séries por fatia de 60 s em **frações exatas**, que imitam a regra do `meanOf`.
- **M/M/1:**
  - ciclo médio de 60 s, T = 480 min, N = 5 e N = 30 pilotos;
  - 200 macrorreplicações por célula;
  - início vazio e início estacionário (número inicial geométrico) como controle sem viés.
- **Planta de exemplo:**
  - `demo-line.json`: chegadas exponenciais de 45 s, fila da fonte de 20, estações fixas 40-44-56-50-42 s, buffers de 10 e bloqueio depois do serviço;
  - 30 replicações de 480 min;
  - cenários `base` e `m3_faster`; não modelei as falhas do `with_failures`.
- **Critérios alternativos do aviso:**
  - **"metade":** WIP médio da segunda metade na série média contra o WIP médio do turno, com aviso se passar de 10%;
  - **"D":** o mesmo, exigindo também que o IC de 95% da diferença por replicação fique acima de 0. É o critério D da frente 3 de pesquisa.

---

## 1. Linhas de tempos fixos com ciclo que não divide 300 s

### O que medi

**[Estimativa, cálculo próprio]** Regime estável de 8 h (n₀ = 480), chegadas fixas de 55 a 180 s:

| Linha | Sugestão de 0 a 5 min | 10 a 15 min | 20 a 130 min | `null` (10 inválidas) |
| --- | --- | --- | --- | --- |
| 1 estação de 50 s, 126 ciclos | 80 (63%) | 27 (21%) | 16 (13%) | 3 (77, 151 e 154 s) |
| 5 estações, 40-44-56-50-42 s (S = 232 s), 125 ciclos | 97 (78%) | 16 (13%) | 11 (9%) | 1 (149 s) |

- O transiente real é de 50 s ou 232 s: a primeira peça atravessa a linha, e daí em diante tudo se repete.
- Exemplos: 76 s dá 35 min na 2ª tentativa; 148 s, 65 min; 149 s, 130 min na 9ª tentativa.
- Com n₀ = 100, os números batem com os da frente 2 de pesquisa: 76 s → 35 min e 148 s → 65 min.
- **Valores redondos de sala de aula** (60, 75, 80, 90, 100, 120, 150 e 180 s): todos dão de 0 a 10 min, nas duas linhas e nas duas durações. O problema aparece nos ciclos "quebrados", como 76, 77, 98, 101 e 145 a 157 s.
- **A regra do `meanOf` não é exagero.** Na primeira versão do meu script, a média em ponto flutuante transformou 75 s e 150 s em `warmupMin: null`. Com frações exatas, os dois dão 5 min. Isso apoia a decisão do plano (média de valores iguais devolve o valor, e Welford).

### Quanto isso pesa para o produto

- **[Estimativa] O dano numérico é quase nulo.** Numa linha determinística, depois do enchimento, a série é periódica. Cortar em 5 ou em 65 min muda os indicadores só pelo efeito de borda: no máximo uma peça na janela, ou seja, menos de 1% numa janela de várias horas.
- **[Palpite] O dano didático é real, mas limitado.** O professor que mostra o assistente numa linha de tempos fixos (o caso "melhor caso" de Hopp e Spearman, que o próprio `simulation.md` usa na validação) pode cair num corte de 35 a 130 min sobre um gráfico plano. Pior, pode ficar sem sugestão nenhuma. O aluno aprende que "o aquecimento é um número mágico", o contrário do que o PDR-0020 quer ensinar.
- **[Fato, repositório]** A literatura não cobre o caso. A frente 2 de pesquisa não achou fonte sobre o MSER-5 em saídas determinísticas periódicas. O AutoSimOA só diz que "cyclic data cannot be input directly" ([analisador final](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc)).

### Posição

**Documentar e fixar em teste, sem guarda no motor agora.**

- **Documentação:** a RN-SIM-009 e o UC-SIM-003 ganham uma limitação, "planta sem variabilidade". O MSER-5 foi feito para séries com ruído. Numa planta em que tudo é fixo, o corte pode cair em qualquer ponto do ritmo da linha, e a sugestão pode faltar.
- **Interface:** detecta a planta sem variabilidade pela própria planta, sem campo novo no motor: todas as distribuições fixas, sem falha, `defectRate` 0 e sem roteamento por percentual. Exemplo de texto: "Esta linha não tem variabilidade: as pilotos são idênticas e a série se repete. Olhe o gráfico: o regime começa quando a primeira peça sai."
- **Teste no plano:** um teste fixa o comportamento (fonte de 76 s e estação de 50 s), como sugeriu a frente 1. Assim, uma mudança futura nesse caso aparece no vermelho.
- **Detector de cauda periódica:** fica fora. Ele exige igualdade exata do WIP em ponto flutuante, que se perde com ciclos fracionários. É complexidade para um caso cujo dano numérico é nulo **[Palpite]**. Reabrir se professores reclamarem.

**O dano maior das linhas de tempos fixos não está no assistente, e sim no aviso do turno** (seção 3): ali ele aparece no modo **padrão**.

## 2. Lead time sem corte (`noData`) em linhas lentas

**[Estimativa]** Numa linha de tempos fixos com chegada acima de 300 s (menos de 12 peças/h), algum lote de 5 min fica sem saída nas 5 pilotos, que são idênticas, e o lead time fica **sempre** `noData`. Com saídas Poisson, a frente 2 estimou 80% de `noData` a 6 peças/h.

**Posição: aceitável, se aparecer bem.**
- **[Palpite]** A sugestão continua vindo do WIP e da vazão. Pela Lei de Little, o WIP já carrega o enchimento. O lead time indexado pela saída atrasa cerca de um lead time em relação ao WIP, então o aquecimento do WIP pode deixar um viés pequeno e transitório no lead time de linhas lentas. Para um produto didático, é efeito de segunda ordem.
- **[Palpite]** Remédios como lotes maiores só no lead time, ou a idade das peças em andamento do AutoSimOA, não têm evidência comparativa (frente 2). Seriam complexidade sem ganho demonstrado.

**Como mostrar:**
- Na tabela dos cortes, escrever "Lead time: sem corte", com o motivo. Exemplo: "Lead time: sem corte. Nas pilotos, houve janelas de 5 min sem nenhuma peça saindo (linha de cerca de 8 peças/h). O aquecimento sugerido vem da vazão e do WIP."
- Os dois motivos (nenhuma saída, ou janela vazia) saem da série que o resultado já traz: soma das saídas igual a 0, ou não. Não precisa campo novo.
- Escrever isso no UC-SIM-003, na garantia de sucesso, para a interface do marco 2 não inventar o texto.

## 3. O aviso do turno

### O que medi

**[Estimativa, cálculo próprio]** P(aviso) na M/M/1 com ciclo de 60 s e T = 480 min. Na coluna "sem viés", a fila começa na distribuição estacionária. Um bom aviso deveria ficar perto de 0 nessa coluna em qualquer ρ.

| ρ | Viés real do turno | 0,85 | MSER T/4, vazio, N=30 | MSER T/4, **sem viés**, N=30 | Metade, vazio, N=30 | Metade, **sem viés**, N=30 | Metade, sem viés, N=5 | D, vazio, N=30 | D, sem viés, N=30 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0,5 | 0,7% | 0 | 0,04 | 0,07 | 0,01 | 0,01 | 0,16 | 0,01 | 0,01 |
| 0,7 | 2% | 0 | 0,22 | 0,17 | 0,09 | 0,07 | 0,18 | 0,06 | 0,04 |
| 0,8 | 5% | 0 | 0,43 | 0,37 | 0,20 | 0,09 | 0,24 | 0,10 | 0,03 |
| 0,85 | 8,5% | 0 | 0,66 | 0,56 | 0,44 | 0,09 | 0,33 | 0,19 | 0,04 |
| 0,9 | 19% | 1 | 0,81 | 0,72 | 0,67 | 0,10 | 0,33 | 0,40 | 0,01 |
| 0,95 | 43% | 1 | 0,93 | 0,75 | 0,94 | 0,04 | 0,27 | 0,86 | 0,03 |

- **MSER T/4:**
  - confirma a frente 3: com N = 30, avisa de 17% a 75% sem viés nenhum;
  - de 2% a 79% dos turnos dão corte inválido, conforme ρ;
  - com N = 5, a taxa com e sem viés fica parecida em toda a tabela (0,12 contra 0,15 em ρ = 0,5; 0,79 contra 0,73 em ρ = 0,95).
- **Linhas de tempos fixos sem fila** (seção 1, T = 480):
  - o MSER T/4 avisa em 13 de 126 e em 12 de 125 ciclos, com `cutMin` de 370 a 450 min, sempre corte inválido no fim da série;
  - com T = 100, avisa nos mesmos números de ciclos, com 30 a 70 min;
  - o 0,85 avisa nos ciclos de alta utilização: 4 de 126 e 10 de 125;
  - a "metade" avisa em 0;
  - o viés real é de cerca de (S/2)/T, menos de 0,5% **[Estimativa]**.
- **Planta de exemplo**, 30 replicações:

| Cenário | Corte do MSER | WIP do turno → 2ª metade | 95% do WIP final atingido em | Avisos |
| --- | --- | --- | --- | --- |
| `base` | 160 min, válido | 37,4 → 42,5 (+14%) | 138 min | Os três critérios avisam |
| `m3_faster` | 380 min, inválido | 36,6 → 47,0 (+28%) | 348 min | Os três critérios avisam |

  **[Fato, repositório]** A planta é "sobrecarregada de propósito (PDR-0022)" ([roteiro](../../../../plans/2026-11-04-roteiro-motor.md), linha do 6a): chegadas de 45 s contra um gargalo de 56 s (ou 50 s). Avisar nos três cenários está **certo**, e o contexto do PDR-0023 trata isso como problema. Aqui o MSER funciona bem: o corte de 160 min cai onde o aluno vê a curva achatar. É o caso de viés forte em que a literatura diz que o MSER-5 acerta.

### Os critérios vistos pelo aluno

| Critério | Estável entre sementes | Certo nas linhas de tempos fixos (comuns em aula) | Certo na planta de exemplo | Número que o aluno confere no gráfico | Custo |
| --- | --- | --- | --- | --- | --- |
| MSER T/4 (atual) | Não: de 0,2 a 0,8 numa faixa larga de ρ | Não: cerca de 10% de avisos falsos, com corte de 450 min | Sim | Só quando o corte é válido | Já planejado |
| Só corte válido | Não | Sim (os falsos são inválidos) | **Não** no `m3_faster`, o caso de transiente mais longo | Sim | Pequeno |
| 0,85 (PDR-0020) | Sim | Não: avisa toda linha balanceada acima de 85%, que não tem fila | Sim | "Gargalo a 99%", que não mostra o enchimento | Zero (já existe) |
| Pelo modelo (Kingman/VUT) | Sim | Sim (V = 0) | Sim (ρ ≥ 1) | Uma porcentagem prevista, não vista | Alto: variabilidade no gargalo, propagação, falhas; bloqueio e retrabalho sem fórmula (PDR-0023) |
| Metade > 10% | Razoável com N = 30 (falso ≤ 10%); ruim com N = 5 (falso de 16% a 33%) | Sim (0 falsos) | Sim | **Sim:** dois números de WIP e a curva subindo | ~10 linhas, sem MSER no `run` |
| Nenhum aviso | Sim | Sim | Não avisa um caso real | Não | Zero |

**[Fato]** O 0,85 tem um problema didático específico. A equação de Kingman, também chamada de VUT, aproxima a espera numa G/G/1 por (ρ/(1 − ρ)) · ((c_a² + c_s²)/2) · τ ([Wikipedia, Kingman's formula](https://en.wikipedia.org/wiki/Kingman%27s_formula)). **[Estimativa]** Com c_a = c_s = 0, o termo de variabilidade zera. A lição central de *Factory Physics*, como a leio pela fórmula, é que a fila vem da variabilidade **combinada** com a utilização. Um aviso que dispara só pela utilização numa linha de tempos fixos ensina o contrário. Não conferi o livro de Hopp e Spearman.

### Posição: um PDR novo com o critério da "metade"

**Recomendação única:** um PDR novo, que substitui o PDR-0023, com este critério:

> No modo turno, o resultado avisa quando o WIP médio da segunda metade do turno, na série média entre replicações, passa de 1,1 vez o WIP médio do turno inteiro.

Por quê, do ponto de vista do aluno:
1. **Mede o que o aviso afirma.** **[Estimativa]** Se o enchimento acaba na primeira metade, a diferença entre a segunda metade e o turno inteiro é aproximadamente o viés relativo da média do turno. O limite de 10% é o mesmo da conta que calibrou o 0,85 (pesquisa da saída das replicações, seção 5). Continua estimativa, mas com o mesmo fundamento, em vez do T/4, que não tem fonte nenhuma.
2. **É verificável.** **[Palpite]** O aluno vê a curva subir e vê os dois números. O aviso nunca contradiz o gráfico, e isso conta mais que a precisão estatística numa ferramenta de ensino.
3. **Acerta os casos de aula.**
   - Linha de tempos fixos: não avisa.
   - Linha sobrecarregada da planta de exemplo: avisa.
   - Fila exponencial: a taxa de aviso cresce com o viés real (1%, 9%, 20%, 44%, 67% e 94%), em vez de ficar igual com e sem viés.
4. **É mais simples que o plano.**
   - O `run` não precisa do MSER-5.
   - Some o mínimo de 100 min: turnos curtos, que mal enchem, também avisam.
   - Some o `cutMin` sem sentido dos cortes inválidos.
   - O assistente continua com o MSER-5, que é onde a literatura o apoia.

**Custos honestos:**
- **Sem fonte publicada.** É uma variante sem teste t do critério D da frente 3, parente dos testes que comparam partes da corrida (Goldsman, Schruben e Swain, vistos só pelo resumo nessa frente). A ajuda do Simul8 dá a mesma intuição: "separate off the results you get during the early part of the day from the results under peak conditions" ([Simul8 Help](https://support.minitab.com/en-us/simul8/help-and-how-to/getting-started/warm-up-time/)) **[Fato]**.
- **Com N = 5, alarme falso de 16% a 33%** nas filas exponenciais. **[Palpite]** É aceitável e deve ficar documentado: com 5 replicações, todos os indicadores já vêm ruidosos, e o padrão é 30.
- **Por que não o critério D:** ele corta esse alarme falso para ≤ 4%, mas perde poder (40% contra 67% em ρ = 0,9 com N = 30). Ele também exige explicar um intervalo de confiança dentro de um aviso. Fica como segunda opção, se o usuário preferir menos alarmes a mais acertos.
- **Ordem de preferência,** se o usuário não quiser critério novo: nenhum aviso (com o texto fixo do modo, RN-SIM-012) > 0,85 > só corte válido > MSER T/4. O MSER T/4 fica por último porque é o único que avisa linhas sem viés **e** muda com a semente.

**Texto e dados do aviso:**
- O aviso carrega `{ code: 'LONG_TRANSIENT', shiftWipAverage, secondHalfWipAverage }`, ou a razão entre os dois. A interface monta a frase com eles.
- O texto sugere **os dois modos** (Law e Standridge pedem condições iniciais representativas no terminante, frente 3, **[Fato]**). Exemplo: "WIP médio do turno: 37,4 peças; na segunda metade: 42,5 (+14%). O turno começou vazio e a linha passou parte dele enchendo, então os números ficam abaixo do ritmo de uma linha cheia. Para um turno típico, que já começa com peças, use 'continuar do turno anterior'; para a capacidade de longo prazo, use o regime estável."

## 4. Corte inválido e `warmupMin: null`: o que o aluno entende

**Posição: o corte inválido não deve aparecer como um corte, e o `null` precisa de um texto que diga o que fazer.**

- **[Fato]** No AutoSimOA, o corte inválido significa "dados insuficientes", não uma medida: "The estimate is only valid if it falls into the first (b0 - c)/2 batches" ([analisador final](https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc)). **[Palpite]** Uma linha vertical em "160 min, inválido" num gráfico de 190 min parece medida e ensina a coisa errada. Recomendo tirar `cutMin` do `invalid` (`{ status: 'invalid' }`). É mais simples, e a interface não tem como desenhar o que não recebe. Os testes conferem o `status`.
  - O plano diz hoje que "a interface mostra o corte inválido no gráfico". Isso deve mudar para "a interface diz que o indicador não estabilizou nas pilotos".
  - Mesmo que o usuário mantenha o campo para depuração, o UC-SIM-003 deve proibir desenhá-lo como corte.
- **Com `warmupMin: null`, o resultado já traz o necessário:** `attemptCount`, `pilotDurationSec`, o status de cada indicador e a série média. Não falta campo. Falta o texto no UC-SIM-003, extensão 4b. Exemplo: "Em 10 tentativas (pilotos de até 190 min), o WIP não parou de mudar. Isso acontece quando a linha recebe mais peças do que produz, e aí ela nunca chega a um regime, ou quando a variabilidade é alta para essa duração. Veja o gráfico e escolha o aquecimento você mesmo, ou aumente a duração do cenário."
  - **[Palpite]** Em aula, o caso mais provável de `null` é a linha sobrecarregada com fila da fonte grande. É um bom momento para ensinar "com ρ ≥ 1 não existe regime".
- **Sugestão maior que a duração:** o plano a devolve como está, e aplicá-la dá `INVALID_WARMUP`. **[Palpite]** Para o aluno, "Aceitar" que termina em erro é o pior fluxo possível.
  - A interface conhece a duração. O UC-SIM-003 deve mandar que ela, nesse caso, troque "Aceitar" por "aumente a duração".
  - Uma regra de duração mínima que já está na pesquisa didática ajuda: pós-corte de pelo menos 4× o aquecimento (Robinson 2002, que a frente 3 mostra ser regra da corrida piloto do método SPC) e, idealmente, 10× (Banks et al., visto via slides) ([pesquisa sobre aquecimento](../../../aquecimento-em-simulacao-didatica.md), passo 8).
  - Fica como dica na interface, não como regra do motor.
- **Corte válido de 0:** o texto diz "esta linha não precisa de aquecimento pelos dados das pilotos", em vez de mostrar "0 min" sozinho.

## 5. Exagero e falta, para o produto

**O que não é exagero:**
- `meanOf` e Welford: a seção 1 mostra que a média em ponto flutuante muda a sugestão.
- Pilotos separadas das replicações (Law 2015, frente 2).
- Simular de novo desde 0, que é mais simples que guardar estado.
- Versão e semente na sugestão.

**O que é exagero:** o aviso do turno pelo MSER-5. Ele traz o MSER para o `run`, o mínimo de 100 fatias, a constante `SHIFT_TRANSIENT_WARNING_FRACTION` e o teste do continuar reescrito para a linha sobrecarregada. É a parte cara do plano e a única que piora o produto (seção 3).

**O que falta:**
1. **Os casos de interface no UC-SIM-003:** corte inválido sem linha, `null` com texto, `noData` com motivo, sugestão maior que a duração e planta sem variabilidade. Hoje o plano diz o que o motor devolve, mas não o que o aluno lê. Isso fica para o marco 2, mas o caso de uso é do marco 1 e é quem fixa o contrato.
2. **O limite das linhas de tempos fixos** na RN-SIM-009 e um teste que o fixe (seção 1).
3. **O modo continuar no texto do aviso** (seção 3).
4. **[Estimativa]** O teste de que a piloto mais longa repete as fatias da mais curta (frente 2). Sem ele, "a parte já simulada sai igual" não tem prova, e a extensão por nova simulação depende disso. É mais assunto do revisor M; registro só porque afeta a explicação ao aluno: o corte mudaria entre tentativas por outro motivo.
5. **[Palpite]** No foco 16 do plano (planta de exemplo), conferir também uma linha de tempos fixos de aula com ciclo quebrado: a sugestão e, se o aviso pelo MSER continuar, o aviso.

## Mudanças que recomendo

| # | Mudança | Onde |
| --- | --- | --- |
| 1 | Trocar o critério da RN-SIM-011 pelo da "metade": WIP médio da segunda metade acima de 1,1 vez o do turno, na série média, sem mínimo de 100 min. O aviso carrega os dois WIPs, e o texto sugere continuar e regime estável. Rótulo: estimativa, com o mesmo fundamento de 10% de viés da seção 5 da pesquisa da saída das replicações | **PDR novo**, que substitui o PDR-0023 |
| 2 | No contexto desse PDR, corrigir a leitura da planta de exemplo: avisar nos três cenários está certo, porque a planta é sobrecarregada de propósito | **PDR novo** (o mesmo) |
| 3 | Tirar da tarefa 4 o `transientWarningsOf` pelo MSER, a constante `SHIFT_TRANSIENT_WARNING_FRACTION` e o teste de "menos de 100 fatias", e pôr o critério novo (~10 linhas, sem MSER no `run`) | **plano** (depois do PDR) |
| 4 | `IndicatorCut` inválido sem `cutMin`: `{ status: 'invalid' }` | **plano** |
| 5 | Teste que fixa a linha de tempos fixos de ciclo quebrado (fonte de 76 s e estação de 50 s), com o valor que o motor der no vermelho, mostrado ao usuário | **plano** |
| 6 | Limitação "planta sem variabilidade" (corte em qualquer ponto do ritmo, sugestão que pode faltar), detectável pela planta | **documentação** (RN-SIM-009, UC-SIM-003) |
| 7 | Lead time `noData` em linhas lentas (abaixo de cerca de 12 peças/h; sempre, numa linha de tempos fixos com chegada acima de 300 s), com os dois motivos tirados da série | **documentação** (UC-SIM-003, garantia de sucesso; RN-SIM-009) |
| 8 | Textos da interface: corte inválido não é desenhado; `null` explica e manda decidir; sugestão maior que a duração troca "Aceitar" por "aumente a duração", com a dica de 4× a 10× o aquecimento; corte 0 explicado | **documentação** (UC-SIM-003, extensões 4a e 4b e uma extensão nova) |
| 9 | Se o usuário mantiver o PDR-0023: ao menos sugerir o modo continuar no texto e registrar nas consequências que o aviso depende da semente e de N e que avisa linhas de tempos fixos sem fila | **PDR novo** (substituição parcial) ou **documentação** na RN-SIM-011 |

## Fontes

**Lidas nesta sessão:**
- Kingman's formula. *Wikipedia* (fórmula e "also known as the VUT equation"). https://en.wikipedia.org/wiki/Kingman%27s_formula

**Citadas pelas notas da pesquisa do sub-plano 7, que li nesta sessão** (não reli a fonte primária):
- AutoSimOA (Hoad, K.; Robinson, S.; Davies, R.). Relatório do analisador final (.doc). https://warwick.ac.uk/fac/soc/wbs/projects/autosimoa/overall_framework/overallframework_websitewriteup_5.doc
- Hoad, K.; Robinson, S. 2011. "Implementing MSER-5 in commercial simulation software and its wider implications". *Proceedings of the 2011 WSC*. https://www.informs-sim.org/wsc11papers/044.pdf
- Law, A. M. 2015. *Simulation Modeling and Analysis*, 5ª ed., §9.5.2 (via [séries e pilotos](../series-e-pilotos.md)).
- Robinson, S. 2002. "A statistical process control approach for estimating the warm-up period". *Proceedings of the 2002 WSC*. https://www.informs-sim.org/wsc02papers/055.pdf
- Simul8 Help, "Warm Up Time". https://support.minitab.com/en-us/simul8/help-and-how-to/getting-started/warm-up-time/
- Standridge, C. R. *Beyond Lean: Simulation in Practice*, 4.05. https://eng.libretexts.org/Bookshelves/Industrial_and_Systems_Engineering/Beyond_Lean_-_Simulation_in_Practice_(Standridge)/04%3A_Conducting_Simulation_Experiments/4.05%3A_Design_Elements_Specific_to_Terminating_Simulation_Experiments
- Law, A. M. 2023. "Design and analysis of simulation experiments using three simple statistical formulas". *Proceedings of the 2023 WSC*. https://www.informs-sim.org/wsc23papers/124.pdf
- Goldsman, D.; Schruben, L. W.; Swain, J. J. 1994. "Tests for transient means in simulated time series". *Naval Research Logistics* 41(2) (só o resumo, na frente 3).
- Banks, J. et al. *Discrete-Event System Simulation*, regra de 10× (via slides, na [pesquisa sobre aquecimento](../../../aquecimento-em-simulacao-didatica.md)).

**Do repositório:**
- [Plano do sub-plano 7](../../../../plans/2026-12-09-motor-assistente-de-aquecimento.md).
- [PDR-0020](../../../../pdr/0020-modos-de-simulacao-e-aquecimento.md) e [PDR-0023](../../../../pdr/0023-aviso-de-transiente-longo-no-turno.md).
- [Roteiro do motor](../../../../plans/2026-11-04-roteiro-motor.md), linha do 6a, sobre a planta de exemplo sobrecarregada.
- `libs/plant-schema/examples/demo-line.json`.
- [Mecânica do MSER](../mecanica-do-mser.md), [séries e pilotos](../series-e-pilotos.md), [aviso do turno](../aviso-do-turno.md) e [saída das replicações](../../../saida-das-replicacoes.md).

**Procurei e não achei:**
- a ajuda do AnyLogic sobre o aquecimento: a busca só devolveu a página de *snapshots* (https://anylogic.help/anylogic/running/snapshots.html), que trata de salvar o estado depois do aquecimento;
- o texto do capítulo de aquecimento do livro de Robinson (2014).

Não li *Factory Physics* nem a ajuda do Plant Simulation. Não afirmo nada sobre eles além do que está acima.
