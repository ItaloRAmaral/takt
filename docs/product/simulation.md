# Motor de simulação

> **Resumo.** O motor é o principal ativo técnico: simulação de eventos discretos, determinística com semente fixa, com replicações e intervalo de confiança. A cena 3D só reproduz o log de eventos. Antes de aparecer em aula, o motor precisa reproduzir resultados conhecidos da literatura.

Atualizado em 16/12/2026 · Decisões: [PDR-0008](../pdr/0008-simulacao-com-reproducao.md), [PDR-0014](../pdr/0014-roteamento-definido-pelo-usuario.md), [PDR-0022](../pdr/0022-modelo-de-fluxo-da-planta.md), [PDR-0024](../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md) · Regras: [rules/simulation.md](rules/simulation.md).

## Como funciona

Uma fila de eventos ordenada pelo tempo (chegada, início e fim de processo, falha, reparo) que o motor consome, avançando o relógio de evento em evento. O motor:
- é uma biblioteca pura, sem dependência de interface nem de 3D, testável sozinha;
- roda fora da linha principal da interface, para não travar a tela;
- sabe **avançar até um instante t**, o que permite a reprodução controlável agora e a interação em tempo real depois.

## Decisões que protegem a credibilidade

- **Determinismo:** mesma planta, cenário, semente e versão do motor = mesmos resultados. O resultado registra a versão do motor, o gerador (`MRG32k3a`), a semente e o modo (RN-SIM-001).
- **Replicações:** falhas e defeitos são aleatórios, então uma rodada só engana. Padrão: 30 replicações (ajustáveis de 5 a 100), semente 42.
- **Log de eventos como saída:** a cena 3D só reproduz; nunca calcula.

## Modos de execução

O usuário escolhe; cada modo é explicado na interface ([PDR-0020](../pdr/0020-modos-de-simulacao-e-aquecimento.md), [regras](rules/simulation.md#modos-de-execução-e-aquecimento)).

| Modo | Começa | Responde a | Comparável com a literatura? |
| --- | --- | --- | --- |
| **Turno** (padrão) | Vazio, sem aquecimento | Como foi este turno, incluindo o enchimento | Só com a média transiente |
| **Continuar do turno anterior** | Estado final salvo de uma execução anterior | Como é um turno típico, já com peças na linha | Não diretamente |
| **Regime estável** | Vazio, com aquecimento descartado (sugerido por MSER-5) | Capacidade de longo prazo | Sim (M/M/1, Little, Hopp e Spearman) |

**Por que importa (fato, Law; Banks et al.):** começar vazio subestima filas e WIP, e mais replicações não corrigem esse viés. No M/M/1 com ρ = 0,8, a média de L num turno de 480 unidades de tempo é 3,79, não 4.

**Aviso:** no modo turno, o resultado compara, em cada replicação, o WIP médio da segunda metade do turno com o do turno inteiro. Quando o do turno fica mais de 10% abaixo e o intervalo de confiança da diferença fica acima de 0, avisa que o WIP e o lead time do turno medem sobretudo o enchimento da linha, mostra os dois WIPs e sugere o modo continuar ou o regime estável ([RN-SIM-011](rules/simulation.md), [PDR-0024](../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md)). Os 10% são uma estimativa; o critério anterior, a fração ativa do gargalo acima de 0,85, avisava com buffers pequenos mesmo sem viés ([pesquisa do assistente de aquecimento e do aviso do turno](../research/assistente-de-aquecimento-e-aviso-do-turno.md), seção 5).

## Indicadores do MVP

Os indicadores medem a **janela** de comprimento T: o turno inteiro, ou, no regime estável, o trecho depois do corte do aquecimento, [corte, T) ([RN-SIM-008](rules/simulation.md)).

- **Vazão:** peças boas por hora da janela.
- **WIP:** peças no sistema, em média.
- **Lead time:** tempo médio de uma peça da chegada à fonte até a expedição, contando a espera na fila da fonte (RN-SIM-013). Conta só as peças que saíram na janela medida: as que ainda estão na linha no fim ficam de fora (o fim corta o tempo delas), e o indicador é vazio quando nenhuma saiu. No regime estável, a peça que chegou antes do corte e saiu depois conta com o tempo inteiro desde a chegada. A interface diz isso no marco 2.
- **Utilização:** fração do tempo em que cada estação está processando.
- **OEE** de cada estação = D × P × Q ([RN-SIM-020](rules/simulation.md)): disponibilidade D = (T − tempo em reparo) / T, com T o comprimento da janela; desempenho P = ciclo ideal × peças terminadas / (T − tempo em reparo), com faminto e bloqueado como perda de desempenho; qualidade Q = peças sem defeito / peças terminadas, contando o retrabalho como perda (primeira passagem). O OEE da linha é o do gargalo. Só esta definição de D reproduz MTBF/(MTBF + MTTR) no caso de validação; a leitura da ISO 22400-2 pelos fornecedores (tempo processando / tempo planejado) pune o faminto ([pesquisa da literatura do motor](../research/literatura-do-motor.md)).
- **Gargalo:** a estação de maior fração ativa (processando ou em reparo), com empate para a primeira na planta ([RN-SIM-020](rules/simulation.md)). Entre replicações, é a de maior fração ativa média, com o número de replicações em que cada estação foi o gargalo, e o resultado diz se ele é distinguível da segunda estação pelo intervalo de confiança da diferença pareada; só a utilização (processando) aponta a estação errada quando há falhas (ver a [pesquisa do modelo de fluxo](../research/modelo-de-fluxo-da-planta.md)).
- **Pedidos não atendidos:** chegadas perdidas com a fila da fonte cheia (RN-SIM-013).
- **Refugo e retrabalho:** peças que foram ao refugo e envios ao retrabalho (RN-SIM-006).

Todos com média e intervalo de confiança de 95%, sobre as replicações em que o indicador tem valor, com o número delas ("k de N"); com menos de 2, só a média ([RN-SIM-003](rules/simulation.md)). O OEE médio de uma estação é a média dos OEE de cada replicação. As séries médias trazem, em cada fatia, a média e o intervalo de cada campo, também com "k de N".

**Séries por intervalo:** cada replicação devolve também os indicadores em fatias de 1 minuto simulado, a partir do instante 0, também no regime estável, em que o resultado traz o instante do corte e as séries não são zeradas; a última fatia é menor quando a duração não é múltipla de 1 minuto. Em cada fatia: saídas, WIP médio da fatia e lead time médio das peças que **saíram nela**, vazio quando nenhuma saiu ([ADR-0015](../adr/0015-cenario-aplicado-e-series-do-motor.md)).

## Validação contra a literatura

Testes automáticos escritos **antes** do motor. O motor está pronto para a sala de aula quando passa em todos, dentro de um intervalo de cerca de 4 erros-padrão em torno do valor analítico.

| Caso | Resultado esperado | Fonte |
| --- | --- | --- |
| Linha em série, tempos fixos, sem falhas, bloqueio depois do serviço | Vazão = 1 / maior tempo de ciclo; gargalo = estação mais lenta | Hopp e Spearman |
| Fila M/M/1, chegada 0,8 e atendimento 1,0, fila da fonte de 1000 (a chance de encher é da ordem de 10⁻⁹⁸) | Utilização 0,8; 4 itens no sistema, contando a fila da fonte; 5 unidades de tempo por item | Teoria de filas |
| Fila M/M/1/K (fonte com fila K − 1) | Fração de chegadas perdidas = p_K = ρ^K(1 − ρ)/(1 − ρ^(K+1)); com ρ = 0,8 e K = 5, 1024/11529 ≈ 0,0888. O erro-padrão vem da variância assintótica da fração perdida, por cálculo próprio (estimativa, sem fonte publicada para o estimador) | Teoria de filas |
| Qualquer rodada estável | WIP = vazão × lead time | Lei de Little |
| Falhas com MTBF 240 min e MTTR 15 min, em regime estável | Disponibilidade ≈ 94,1% (240 / 255); no turno de 480 min começando com a máquina ligada, ≈ 94,29% | Definição de disponibilidade |
| Estação saturada com ciclo fixo c e disponibilidade A | Vazão = A / c | Definição de disponibilidade |
| Retrabalho com probabilidade p e limite n | Passagens esperadas por peça = (1 − pⁿ⁺¹) / (1 − p); refugo com probabilidade pⁿ⁺¹ | Distribuição geométrica truncada |
| Esteira determinística entre duas estações | Soma o trânsito ao lead time sem mudar a vazão | RN-SIM-016 |
| Turno vazio, M/M/1 com ρ = 0,8, T = 480 | Média de L ≈ 3,79 (viés de começar vazio); separar de 4 exige cerca de 1.000 replicações | [Pesquisa sobre aquecimento](../research/aquecimento-em-simulacao-didatica.md) |
| Lei de Little em janela finita, contando o WIP inicial | Igualdade exata, sem estatística (teste unitário) | Little (2011), LL.1 e LL.2 |
| MSER-5 no M/M/1 com ρ = 0,8 | Corte válido nos três indicadores, e, com o aquecimento sugerido, o WIP médio na faixa [3,4; 4,6], a mesma do teste do regime estável. O corte típico é pequeno (mediana de 10 a 15 unidades de tempo, em simulação própria da pesquisa), não "algumas centenas" | [Literatura do motor](../research/literatura-do-motor.md) |
| k estações paralelas idênticas, tempo c | Capacidade = k / c | Hopp e Spearman |

Os casos de regime estável (M/M/1, M/M/1/K, Little em regime, Hopp e Spearman, disponibilidade) rodam no modo regime estável. Comparar com modelos analíticos verifica o código; não valida as regras próprias do Takt ([Sargent, 2010](https://www.informs-sim.org/wsc10papers/016.pdf)). Cada caso só fecha com condições do modelo (fila ilimitada e fonte nunca bloqueada no M/M/1; bloqueio depois do serviço na linha em série; falhas no relógio de calendário e MTBF contado do fim do reparo na disponibilidade; LL.2, não LL.1, num turno que termina com peças), listadas na [pesquisa da literatura do motor](../research/literatura-do-motor.md). **Estimativa:** ±5% em L com ρ = 0,8 exige cerca de 1,7×10⁵ unidades de tempo somadas entre replicações, pela regra de duração de Whitt ([WSC 1989](https://informs-sim.org/wsc89papers/1989_0014.pdf)); testes rápidos de regressão podem usar ρ = 0,5.

**Critério dos testes:** cada caso estatístico passa quando a média cai numa faixa fixa de cerca de 4 erros-padrão em torno do valor analítico, com o erro-padrão calculado pela variância teórica, e não quando o valor analítico cai no intervalo de 95% da amostra. Com semente fixa o teste é determinístico, mas toda mudança no consumo de números aleatórios sorteia outra amostra, e a 95% cada asserção teria 5% de chance de falhar por acaso. Os casos baratos rodam a cada pull request; o M/M/1 com ±5% e a checagem de cobertura do intervalo rodam no CI noturno ([pesquisa do corte do aquecimento e dos testes em regime](../research/corte-do-aquecimento-e-testes-em-regime.md), seção 7).

**Resultados:** o [relatório de validação](validacao-do-motor.md) dá, para cada caso, o teste, a faixa, o desenho e o valor medido no motor 0.4.0.

## O que o Takt simplifica

O modelo de fluxo ([PDR-0022](../pdr/0022-modelo-de-fluxo-da-planta.md)) troca detalhe por clareza, e a interface diz isso:

- **Fila só nos buffers e na fonte:** a estação guarda uma peça e bloqueia; não há fila embutida na máquina.
- **Falhas no relógio de calendário:** a máquina pode falhar parada; o desgaste ligado ao uso (tempo ocupado) fica de fora.
- **Reparo exponencial por padrão:** sorteia mais reparos curtos do que costuma acontecer; o usuário pode escolher uma triangular.
- **Esteira sem falha e sem tamanho de peça:** o espaçamento vem da capacidade.
- **Sem turnos, paradas planejadas nem operadores.**

Referências completas: [references.md](references.md).
