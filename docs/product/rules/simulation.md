# Regras de simulação

> **Resumo.** O motor é determinístico com semente fixa, e a cena 3D só reproduz o que ele calculou. Os indicadores vêm de replicações, com média e intervalo de confiança. O roteamento entre elementos segue regras definidas pelo usuário.

Atualizado em 15/12/2026 · Origem: [PDR-0008](../../pdr/0008-simulacao-com-reproducao.md), [PDR-0014](../../pdr/0014-roteamento-definido-pelo-usuario.md), [PDR-0020](../../pdr/0020-modos-de-simulacao-e-aquecimento.md), [PDR-0022](../../pdr/0022-modelo-de-fluxo-da-planta.md), [PDR-0024](../../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md).

### RN-SIM-001: Determinismo

- **Enunciado:** a mesma planta, com o mesmo cenário, a mesma semente e a mesma versão do motor, produz exatamente os mesmos resultados. O resultado registra a versão do motor, o gerador de números aleatórios (`MRG32k3a`), a semente e o modo. Um resultado diferente para a mesma entrada exige subir a versão do motor. No modo continuar, a entrada inclui o estado salvo, que registra a versão do motor e a semente da execução de origem (RN-SIM-007).
- **Origem:** PDR-0008; versão e gerador no resultado: STRESS-DES, itens 5.1 e 5.2 ([pesquisa da saída das replicações](../../research/saida-das-replicacoes.md), seção 6); decisão do fundador em 30/11/2026.
- **Exemplo:** o professor e o aluno rodam a mesma planta com a semente 42 e veem os mesmos números. Um resultado da versão 0.1.0 do motor diz "motor 0.1.0, MRG32k3a, semente 42, modo turno".
- **Quando violada:** é um invariante; um teste compara duas execuções, e um teste de resultado fixo por versão falha quando o resultado muda sem que a versão suba.

### RN-SIM-002: A cena 3D só reproduz

- **Enunciado:** a cena 3D reproduz o log de eventos do motor e nunca calcula resultado algum.
- **Origem:** PDR-0008.
- **Exemplo:** mudar a velocidade da reprodução não altera nenhum indicador.
- **Quando violada:** é um invariante de arquitetura.

### RN-SIM-003: Indicadores com intervalo de confiança

- **Enunciado:** os indicadores mostram a média das replicações e o intervalo de confiança de 95% pela t de Student, X̄ ± t₀,₉₇₅;ₖ₋₁ · S/√k. Um indicador que não tem valor numa replicação (lead time sem peça saída, desempenho sem tempo disponível, qualidade sem peça terminada) entra só nas replicações em que tem valor, e o resultado diz quantas foram ("k de N"). Com menos de 2 replicações com valor, não há intervalo. O OEE médio de uma estação é a média dos OEE de cada replicação, e não o produto das médias de D, P e Q, que podem vir de conjuntos diferentes de replicações.
- **Origem:** PDR-0008; método das replicações de Law (WSC 2004 e 2023); decisões do fundador em 30/11/2026 e 01/12/2026, conferidas na [pesquisa da saída das replicações](../../research/saida-das-replicacoes.md), seções 1 e 2.
- **Exemplo:** "Vazão: 118 peças/h (IC 95%: 114 a 122)". "Lead time: 412 s (IC 95%: 380 a 444; 28 de 30 replicações)".
- **Quando violada:** não se aplica (formato de apresentação).
- **Padrões:** 30 replicações, ajustáveis de 5 a 100; semente 42, editável. **Estimativa:** 30 é um ponto de partida comum; ajustar pela precisão desejada (Law) fica para depois.

### RN-SIM-004: Saída com vários destinos exige regra

- **Enunciado:** uma saída de elemento ligada a mais de um destino precisa de uma regra de roteamento: por qualidade, por percentual ou fila mais curta. A regra cobre exatamente as conexões de saída do elemento, cada destino uma vez. Uma estação com taxa de defeito acima de 0 precisa da regra por qualidade, também quando a taxa sobe só num cenário.
- **Origem:** PDR-0014; regra por qualidade obrigatória com defeitos: PDR-0022.
- **Exemplo:** uma estação ligada a "inspeção" e a "refugo" sem regra não deixa a planta rodar.
- **Quando violada:** `INVALID_PLANT` ([RN-EDT-004](editor.md)).

### RN-SIM-005: Percentuais somam 100%

- **Enunciado:** na regra por percentual, cada destino tem um percentual inteiro de 1 a 100, e os percentuais somam exatamente 100%. Cada peça sorteia o destino de forma independente.
- **Origem:** PDR-0014.
- **Exemplo:** 70% para a linha A e 30% para a B.
- **Quando violada:** `INVALID_PLANT`.

### RN-SIM-006: Limite de retrabalho

- **Enunciado:** cada peça tem um único contador de retrabalhos, somado em todas as estações por onde passa. O limite é o número de retrabalhos permitidos: uma peça que sai defeituosa depois de já ter usado todos eles vai para o refugo. A regra por qualidade tem três saídas: boa, retrabalho (opcional) e refugo, esta sempre um elemento de refugo. Enquanto o contador estiver abaixo do limite, a peça defeituosa vai para o retrabalho, e o contador sobe nesse envio, no fim do processamento em que a regra manda a peça ao retrabalho; sem saída de retrabalho, ela vai direto para o refugo. Em cada passagem vale a taxa de defeito da estação onde a peça é processada.
- **Origem:** PDR-0014; saídas da regra por qualidade e teto: PDR-0022.
- **Exemplo:** com limite 2, uma peça defeituosa pela terceira vez vira refugo, mesmo que os defeitos tenham sido em estações diferentes (1 na M1 e 2 na M2). Com probabilidade de defeito p, a chance de refugo é p³ e a peça é processada no máximo 3 vezes.
- **Quando violada:** é um invariante do motor.
- **Padrão:** 2 retrabalhos (até 3 passagens), definido por planta e editável de 0 a 10 (o teto é uma estimativa contra plantas que travam o motor, PDR-0022). Decisão do fundador em 04/11/2026: conta retrabalhos, não passagens, com contador por peça. **Fonte:** a literatura não traz convenção para o limite; as fórmulas estão na [pesquisa da literatura do motor](../../research/literatura-do-motor.md).

## Modos de execução e aquecimento

Origem: [PDR-0020](../../pdr/0020-modos-de-simulacao-e-aquecimento.md). Base: [pesquisa sobre aquecimento](../../research/aquecimento-em-simulacao-didatica.md).

### RN-SIM-007: Três modos de execução

- **Enunciado:** o usuário escolhe o modo de cada execução: **turno** (começa vazio, sem aquecimento; padrão), **continuar do turno anterior** (começa com o estado final salvo de uma execução anterior da mesma planta) ou **regime estável** (começa vazio e descarta o aquecimento). A interface explica cada modo antes da escolha.
- **Origem:** PDR-0020.
- **Exemplo:** o professor roda o turno e depois o regime estável para mostrar a diferença entre os dois números. Depois, roda o turno das 8 h às 16 h e o continua das 16 h às 24 h com o cenário "M3 mais rápida".
- **Quando violada:** `INVALID_PLANT` se "continuar do turno anterior" for escolhido sem estado salvo compatível (recusas em "Continuar do turno anterior", abaixo), ou se o regime estável for escolhido sem aquecimento informado (aceito do assistente ou editado, RN-SIM-009). As duas verificações acontecem ao executar, não na validação da planta, que aceita um regime estável ainda sem aquecimento (decisão do fundador em 04/11/2026).
  - "Sem aquecimento informado" é o aquecimento vazio (`warmupMin` nulo): `INVALID_PLANT` com `MISSING_WARMUP`. Um aquecimento de 0 é informado e roda, com o corte em 0, como a corrida piloto que mostra o transiente.
  - O motor converte o aquecimento para segundos inteiros. Se o valor arredondado chegar à duração, a janela ficaria vazia: `INVALID_PLANT` com `INVALID_WARMUP`.
  - Decisões de 02/12/2026, a partir da [pesquisa do corte do aquecimento](../../research/corte-do-aquecimento-e-testes-em-regime.md), seção 6.
- **Continuar do turno anterior:** a continuação é a mesma replicação seguindo em frente.
  - **De onde parte:** a replicação i continua do estado final da replicação i da execução salva. O cenário pode pedir N até o número de replicações salvas; as N primeiras continuam. O estado salvo pode vir de outro cenário da mesma planta, e a duração pode ser outra.
  - **Gerador:** cada sequência de números aleatórios continua de onde parou, pela chave (`m1:cycle`), sem nova subsequência. Uma sequência que não existia na origem (uma falha acrescentada, um roteamento que passa a ser por percentual) começa no início da subsequência da replicação, como num turno. Uma sequência que a continuação não usa (uma falha tirada, um roteamento que deixa de ser por percentual) segue no estado salvo como estava, e uma continuação seguinte que volte a usá-la continua de onde ela parou.
  - **Relógio:** absoluto e sem tempo entre os turnos. Uma continuação de duração D de um estado salvo no instante T0 cobre [T0, T0 + D). As séries começam em T0. O lead time de uma peça herdada conta desde a chegada original. O teto de eventos conta só a continuação.
  - **Troca de parâmetros:** os eventos já sorteados valem como foram sorteados (a próxima chegada, o fim do processamento em curso, a próxima falha, o reparo em curso); o parâmetro novo vale do próximo sorteio em diante. Se o cenário tira a falha de uma estação que está funcionando, a falha pendente some. Uma falha acrescentada pelo cenário falha pela primeira vez contando desde T0 (RN-SIM-015).
  - **Destino já decidido:** vale como foi decidido (RN-SIM-019), com uma exceção. Num elemento cuja primeira peça está pronta para sair com destino "fila mais curta", e cuja regra deixou de ser essa, a peça escolhe de novo, pela regra nova.
  - **Recusas,** todas com `INVALID_PLANT`:
    - `MISSING_SAVED_STATE`: continuar sem estado salvo;
    - `SAVED_STATE_ENGINE_CHANGED`: estado salvo por outra versão do motor;
    - `SAVED_STATE_PLANT_CHANGED`: outra estrutura de planta (um elemento a mais ou a menos, outro `id` ou tipo, uma conexão a mais ou a menos, ou as conexões em outra ordem);
    - `SAVED_STATE_SEED_CHANGED`: semente do cenário diferente da semente da execução salva;
    - `SAVED_STATE_TOO_FEW_REPLICATIONS`: mais replicações que as salvas;
    - `SAVED_STATE_OVER_CAPACITY`: fila da fonte ou buffer com capacidade abaixo das peças que guardava (igual ou acima é aceito);
    - `SAVED_STATE_CONVEYOR_CHANGED`: esteira com peças cujo comprimento, velocidade ou capacidade mudou (esteira vazia aceita qualquer troca);
    - `SAVED_STATE_REPAIR_REMOVED`: estação em reparo no estado salvo cujo cenário tira a falha.
  - Com outra versão do motor, só `SAVED_STATE_ENGINE_CHANGED` aparece; com outra estrutura, só `SAVED_STATE_PLANT_CHANGED`, porque o resto do estado não pode ser lido com segurança. Os demais aparecem todos de uma vez.
  - Decisões de 04/12 e 08/12/2026, a partir da [pesquisa do continuar](../../research/continuar-do-turno-anterior.md), seção 9.

### RN-SIM-008: Fim do aquecimento

- **Enunciado:** no modo regime estável, ao fim do aquecimento, todas as estatísticas são zeradas e o estado da fábrica (peças, filas, máquinas) é mantido. Os gráficos marcam o instante do corte e dizem o que foi zerado.
  - **Janela:** os indicadores medem [corte, T). Um evento exatamente no corte conta na janela, como nas fatias das séries.
  - **Contadores** (chegadas, perdas, saídas, refugos, retrabalhos, peças terminadas e defeitos) contam só eventos da janela. A peça refugada depois do corte conta na janela, mesmo que tenha chegado antes.
  - **Médias no tempo** (WIP, frações de estado, disponibilidade) contam só o tempo da janela, e o estado continua: uma estação em reparo, processando ou bloqueada no corte conta só o tempo depois dele.
  - **Lead time:** a peça que chega antes do corte e sai depois conta com o tempo inteiro desde a chegada, registrado na saída.
  - **Séries por intervalo:** vão desde o início da execução (0 no turno e no regime estável; o instante em que a execução salva parou, no continuar, RN-SIM-007), sem zerar, e o resultado traz o instante do corte. Um corte no meio de uma fatia só fica marcado; a fatia não se parte.
  - **Teto de eventos:** conta a replicação inteira, aquecimento incluído. No continuar, conta só a continuação (RN-SIM-007).
- **Origem:** PDR-0020; janela, lead time e séries: decisões do fundador em 02/12/2026, a partir da [pesquisa do corte do aquecimento](../../research/corte-do-aquecimento-e-testes-em-regime.md), seções 2, 4 e 5.
- **Exemplo:** o gráfico de WIP mostra uma linha vertical em t = 300 com o rótulo "fim do aquecimento".
- **Quando violada:** é um invariante do motor.

### RN-SIM-009: Assistente de aquecimento

- **Enunciado:** no modo regime estável, o assistente roda replicações piloto, calcula o aquecimento por MSER-5 para cada indicador (vazão, WIP, lead time) sobre a média entre replicações e sugere o **maior** deles. Mostra o gráfico com o corte e o valor de cada indicador. O usuário aceita ou edita.
  - **Pilotos:** as replicações 100 a 104, que nenhuma execução usa, separadas das replicações que medem. Partem do vazio, sem aquecimento (o do cenário é ignorado), e duram a duração do cenário arredondada para cima em minutos inteiros, no mínimo 100 min.
  - **Série:** a média das 5 pilotos, fatia de 1 min por fatia. A vazão é a contagem de saídas por fatia; o WIP, a média no tempo; o lead time, a média ponderada pelas saídas.
  - **MSER-5:** lotes de 5 fatias; as fatias que não fecham um lote ficam no fim e são descartadas. Com b lotes, o corte d, de 0 a b − 6, minimiza Σ(Yⱼ − Ȳ_d)² / (b − d)² sobre os lotes de d em diante; no empate, vence o menor d. O corte é válido só se 2d ≤ b − 5. Em minutos, é 5d, múltiplo de 5.
  - **Lead time:** os lotes são ponderados pelas saídas. Os lotes vazios do começo entram no corte; se o primeiro lote com saída já é inválido como corte, o lead time é inválido. Sem nenhuma saída, ou com um lote vazio depois do primeiro com saída, o lead time fica sem corte, e a sugestão usa só vazão e WIP.
  - **Tentativa válida:** a vazão e o WIP têm corte válido, e o lead time tem corte válido ou fica sem corte.
- **Origem:** PDR-0020; valores do AutoSimOA (Hoad, Robinson e Davies; analisador final), na [pesquisa da literatura do motor](../../research/literatura-do-motor.md) e na [pesquisa do assistente de aquecimento e do aviso do turno](../../research/assistente-de-aquecimento-e-aviso-do-turno.md); empate no menor d: White, Cobb e Spratt (2000); pilotos separadas: Law (2015), §9.5.2; decisões do fundador em 09 e 10/12/2026.
- **Exemplo:** "Sugestão: 320 min (maior entre vazão 210, WIP 320, lead time 280)."
- **Quando violada:** se um corte é inválido, o assistente acrescenta 10% dos lotes da primeira tentativa (⌊b₀/10⌋, arredondado para baixo) e simula as pilotos de novo desde 0. Depois de 10 tentativas inválidas seguidas, devolve o resultado sem sugestão, e o usuário decide.
- **Limites conhecidos:**
  - **Linha de tempos fixos** cujo período não divide 5 min: os lotes oscilam, e o MSER-5 pode sugerir de 20 a 130 min, ou nada, para um transiente real de poucos minutos (estimativa da pesquisa, conferida no motor). Cortar demais não cria viés; o gráfico mostra o que aconteceu.
  - **Linhas lentas** (abaixo de cerca de 12 peças por hora, estimativa): o lead time costuma ficar sem corte, e a sugestão pode não cobrir o lead time das primeiras peças.
  - **Enchimento longo:** a sugestão pode mudar com a semente.
  - **Ao comparar cenários,** use o maior aquecimento sugerido entre eles (RN-SIM-010).

### RN-SIM-010: Comparação justa de cenários

- **Enunciado:** dois cenários só são comparados se usarem o mesmo modo, a mesma semente, o mesmo aquecimento e a mesma duração; no continuar, também o mesmo estado salvo. Cada elemento tem uma sequência própria de números aleatórios por propósito (chegada, ciclo, falha, reparo, defeito, roteamento) (números aleatórios comuns), para que a diferença venha do que mudou e não do sorteio.
- **Origem:** PDR-0020; números aleatórios comuns aprovados na discussão do motor.
- **Exemplo:** ao reduzir o tempo de M3, as falhas de M1 acontecem nos mesmos instantes nos dois cenários.
- **Quando violada:** a comparação é bloqueada, com o motivo.

### RN-SIM-011: Aviso de transiente longo no turno

- **Enunciado:** no modo turno, em cada replicação, contam só as fatias de 1 min inteiras; com n delas, a segunda metade são as últimas ⌊n/2⌋. Seja aᵢ o WIP médio do turno, hᵢ o da segunda metade e gᵢ = hᵢ − aᵢ. O resultado avisa que o WIP e o lead time do turno medem sobretudo o enchimento da linha quando valem as duas condições:
  - a média de g passa de 10% da média de h. Exatamente 10% não avisa, nem h médio igual a 0;
  - o intervalo de confiança de 95% da média de g (RN-SIM-003) fica inteiro acima de 0.

  Com menos de 2 fatias inteiras, não avisa. Com uma replicação só, que não tem intervalo de confiança, também não avisa. O aviso mostra o WIP médio do turno e o da segunda metade, médios entre as replicações, e sugere o modo continuar, para um turno que já começa com peças, e o regime estável, para a capacidade de longo prazo.
- **Origem:** [PDR-0024](../../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md), a partir da [pesquisa do assistente de aquecimento e do aviso do turno](../../research/assistente-de-aquecimento-e-aviso-do-turno.md), seção 5.
- **Exemplo:** "WIP médio do turno: 36,4; da segunda metade: 42,5. Neste turno, o WIP e o lead time medem sobretudo o enchimento da linha; para um turno que já começa com peças, use o modo continuar; para a capacidade de longo prazo, o regime estável."
- **Quando violada:** não se aplica (aviso).
- **Padrão:** 0,1.
  - **Estimativa:** o mesmo viés relativo de 10% da [pesquisa da saída das replicações](../../research/saida-das-replicacoes.md), seção 5, que dava o 0,85 anterior. A regra exata não tem fonte publicada; medida no motor 0.3.0, deu no máximo 4% de alarme falso e de 92% a 100% de aviso nos transientes fortes da planta de exemplo.

### RN-SIM-012: Resultado diz a que pergunta responde

- **Enunciado:** todo resultado exibe o modo em que foi gerado e a pergunta que ele responde.
- **Origem:** PDR-0020.
- **Exemplo:** "Modo turno: desempenho deste turno, incluindo o enchimento da linha."
- **Quando violada:** não se aplica (apresentação).

## Modelo de fluxo

Origem: [PDR-0022](../../pdr/0022-modelo-de-fluxo-da-planta.md). Base: [pesquisa do modelo de fluxo](../../research/modelo-de-fluxo-da-planta.md). Uma revisão detalhada destas regras está prevista depois que o motor rodar as primeiras plantas (decisão do fundador em 25/11/2026).

### RN-SIM-013: Fila da fonte e pedidos não atendidos

- **Enunciado:** a fonte guarda as peças que chegam numa fila de capacidade definida pelo usuário, de 0 a 10 000. Uma chegada que encontra a fila cheia não entra na planta e é contada em "pedidos não atendidos". As chegadas seguem o sorteio da fonte, independentes do estado da linha. A fila da fonte conta no WIP, e o lead time de uma peça começa quando ela chega.
- **Origem:** PDR-0022.
- **Exemplo:** com fila de 20 e a estação mais lenta que as chegadas, a fila enche e, a partir daí, parte das chegadas vira pedido não atendido.
- **Quando violada:** é um invariante do motor.
- **Padrão:** fila de 20.

### RN-SIM-014: Bloqueio depois do serviço

- **Enunciado:** a estação processa uma peça por vez. Se o destino está cheio, a peça terminada fica na estação, que passa ao estado **bloqueado**, distinto de **faminto** (sem peça para processar). Com mais de uma entrada, a estação puxa a peça que espera há mais tempo; no empate, a peça retrabalhada vem primeiro.
- **Origem:** PDR-0022.
- **Exemplo:** M1 termina uma peça com o buffer B1 cheio e fica bloqueada até B1 abrir vaga.
- **Quando violada:** é um invariante do motor.

### RN-SIM-015: Falhas no relógio de calendário

- **Enunciado:** o tempo até a falha conta desde o fim do reparo anterior, com a máquina trabalhando ou parada. O MTBF é o tempo de funcionamento, e a disponibilidade esperada é MTBF/(MTBF + MTTR). Tempo até a falha e tempo de reparo são distribuições, como o ciclo. Numa execução que começa vazia, a primeira falha conta desde o instante 0, com a máquina recém-reparada. No continuar, a falha ou o reparo pendentes valem como foram sorteados, e uma falha acrescentada pelo cenário conta desde o início da continuação (RN-SIM-007). Se a falha acontece durante o processamento, a peça termina o tempo que faltava depois do reparo. Durante o reparo, nenhuma peça entra nem sai da máquina: uma peça terminada fica na máquina até o fim do reparo.
- **Origem:** PDR-0022.
- **Exemplo:** MTBF de 240 min e MTTR de 15 min dão disponibilidade de 94,1% em regime estável.
- **Quando violada:** é um invariante do motor.
- **Padrão ao ligar as falhas:** exponencial, com 240 min até a falha e 15 min de reparo.

### RN-SIM-016: Esteira

- **Enunciado:** a esteira leva cada peça da entrada à saída em comprimento ÷ velocidade, com no máximo `capacity` peças e espaçamento mínimo de comprimento ÷ capacidade, medido em deslocamento da correia. Se a saída está bloqueada, a esteira para inteira e retoma quando a saída libera, mantendo o espaçamento. A esteira não quebra (v1) e não cria defeitos.
- **Origem:** PDR-0022.
- **Exemplo:** 5 m a 10 m/min dão 30 s de trânsito; com capacidade 5, uma peça entra a cada 1 m de deslocamento (6 s com a correia andando).
- **Quando violada:** é um invariante do motor.
- **Padrão:** 5 m, 10 m/min, capacidade 5.

### RN-SIM-017: Linha travada

- **Enunciado:** se peças bloqueadas passam a esperar umas pelas outras em ciclo, sem saída possível, a execução para. Um elemento está preso quando não tem vaga e a peça da frente está pronta para sair, mas nenhum destino possível dela tem vaga: a estação bloqueada, o buffer cheio, a esteira parada sem vaga. Uma máquina em reparo não conta como presa, porque volta a andar: a trava é detectada quando o reparo acaba. Os elementos que só esperam pelo ciclo, sem fazer parte dele, não aparecem no resultado. Todas as replicações rodam, para contar quantas travaram. O resultado informa quantas das N travaram, mostra os elementos do ciclo e o instante da primeira replicação que travou (a de menor número) e não mostra indicadores; nunca se faz a média só das replicações que não travaram. No passo a passo ([UC-SIM-004](../use-cases/uc-sim-004-avancar-ate-instante.md)), que roda só a replicação animada, a trava volta no trecho, com o instante e os elementos do ciclo, sem `PLANT_DEADLOCK`.
- **Origem:** PDR-0022; contagem e primeira replicação: decisão do fundador em 30/11/2026; passo a passo: decisão do fundador em 14/12/2026.
- **Exemplo:** "A linha travou em 2h13 na replicação 4: M1 e RW esperam uma pela outra (7 de 30 replicações)."
- **Quando violada:** `PLANT_DEADLOCK`.

### RN-SIM-018: Ordem no mesmo instante e de onde se puxa

- **Enunciado:** num mesmo instante, um fim de processamento vem antes de uma chegada, e a vaga que ele libera serve à chegada daquele instante. A primeira chegada de uma fonte acontece depois do primeiro intervalo sorteado, não no instante 0. Uma replicação cobre do instante 0 até a duração, sem ela: um evento exatamente no fim não acontece. No continuar, ela cobre do instante T0 em que a execução salva parou até T0 mais a duração, e um evento que ficou exatamente em T0 acontece no começo da continuação (RN-SIM-007). Todo elemento com mais de uma entrada (estação, buffer ou expedição) puxa a peça que espera há mais tempo; no empate, a da conexão que vem primeiro na planta. O retrabalho na frente no empate (RN-SIM-014) vale antes da ordem das conexões; peça retrabalhada é a que tem o contador de retrabalho acima de 0 (RN-SIM-006).
- **Origem:** ADR-0011 (item 3) e PDR-0022 (item 3); decisões do fundador em 26/11/2026 (ordem das conexões; peça retrabalhada pelo contador).
- **Exemplo:** a estação termina às 60 s com a fila da fonte cheia, e a chegada das 60 s entra na fila. Duas fontes têm peças esperando desde 60 s: a estação puxa a da fonte cuja conexão vem primeiro.
- **Quando violada:** é um invariante do motor.

### RN-SIM-019: Roteamento na execução

- **Enunciado:** a peça escolhe o destino quando fica pronta para sair do elemento: no fim do processamento, na estação; ao chegar à frente da fila, na fonte e no buffer; ao chegar ao fim, na esteira. Escolhe uma vez em cada passagem pelo elemento; a única exceção é a peça pronta que escolhe de novo no continuar quando a regra do elemento muda (RN-SIM-007).
  - **Por qualidade:** a peça boa vai à saída boa; a defeituosa vai ao retrabalho enquanto o contador estiver abaixo do limite e houver saída de retrabalho, senão ao refugo (RN-SIM-006).
  - **Por percentual:** a peça sorteia o destino uma vez e espera por ele, mesmo que outro destino tenha vaga, para que os percentuais valham.
  - **Fila mais curta:** a peça escolhe na hora de andar, entre os destinos com vaga naquele instante, o que guarda menos peças: no buffer, as peças; na estação, 0 ou 1, contando a peça bloqueada; na esteira, as peças na correia; na expedição e no refugo, 0. No empate, vale a ordem das conexões de saída na planta.
- **Origem:** PDR-0014 e PDR-0022; decisões do fundador em 26/11/2026 (fila mais curta; espera pelo destino sorteado).
- **Exemplo:** uma fonte com fila mais curta para duas estações livres manda a primeira peça à estação da primeira conexão e a segunda à outra. Com 70/30, a peça que sorteou a linha A espera a linha A abrir vaga.
- **Quando violada:** é um invariante do motor.

### RN-SIM-020: OEE e gargalo

- **Enunciado:** o OEE de cada estação é D × P × Q, na janela medida, de comprimento T: o turno inteiro, ou [corte, T) no regime estável (RN-SIM-008):
  - **disponibilidade** D = (T − tempo em reparo) / T;
  - **desempenho** P = tempo de ciclo ideal × peças terminadas / (T − tempo em reparo), sem teto em 1: faminto e bloqueado viram perda de desempenho;
  - **qualidade** Q = peças terminadas sem defeito / peças terminadas na estação: a peça mandada ao retrabalho conta como perda onde o defeito ocorreu (qualidade de primeira passagem);
  - **OEE** = D × P × Q = tempo de ciclo ideal × peças terminadas sem defeito / T. Sem nenhuma peça terminada, Q fica vazio e o OEE é 0; sem tempo disponível, P fica vazio e o OEE é 0.
  - O **gargalo** é a estação de maior fração ativa (processando ou em reparo), com empate para a primeira na planta. O OEE da linha é o do gargalo. Sem estação, não há gargalo nem OEE da linha.
  - **Entre replicações**, o gargalo é a estação de maior fração ativa média, com empate para a primeira na planta, e o resultado diz em quantas replicações cada estação foi o gargalo. A segunda estação é a de segunda maior média. Quando o intervalo de confiança de 95% da diferença pareada de fração ativa entre o gargalo e a segunda contém 0, o resultado diz que o gargalo não é distinguível da segunda, em vez de desempatar em silêncio. Com uma só estação, o gargalo é distinguível. O OEE da linha é o OEE médio da estação gargalo (RN-SIM-003).
- **Origem:** PDR-0022, item 8; decisão do fundador em 26/11/2026; qualidade de primeira passagem da [OEE.com](https://oee.com/oee-glossary); fração ativa de [Roser, Nakano e Tanaka (2001)](https://www.allaboutlean.com/wp-content/uploads/2014/05/2001_Roser_WSC-A-Practical-Bottleneck-Detection-Method_Preprint.pdf); entre replicações: diferença pareada de Law (WSC 2023, seção 6) e decisão do fundador em 01/12/2026 ([pesquisa da saída das replicações](../../research/saida-das-replicacoes.md), seção 4).
- **Exemplo:** estação com 60 s em reparo num turno de 400 s, duas peças terminadas, ciclo ideal de 80 s e nenhum defeito: D = 0,85, P = 160/340 ≈ 0,47, Q = 1, OEE = 0,4. Entre replicações: "Gargalo: M3 (fração ativa 0,82; gargalo em 21 de 30 replicações). Não distinguível de M2 (0,80)."
- **Quando violada:** não se aplica (definição de indicador).
