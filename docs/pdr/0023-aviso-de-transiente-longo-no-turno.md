# PDR-0023: Aviso de transiente longo no turno

| Campo | Valor |
| --- | --- |
| Status | Substituído por [PDR-0024](0024-aviso-de-transiente-pela-segunda-metade-do-turno.md) |
| Data | 10/12/2026 |
| Relator | Italo |
| Aprovadores | Italo |
| Substitui | [PDR-0020](0020-modos-de-simulacao-e-aquecimento.md), só o item 4 da decisão ("Aviso de utilização do gargalo") e a regra derivada `RN-SIM-011` na forma que ele dava. Os outros itens continuam valendo |

## Contexto

O [PDR-0020](0020-modos-de-simulacao-e-aquecimento.md), item 4, decidiu que, no modo turno, o resultado avisa que o turno mede sobretudo o enchimento da linha quando a utilização do gargalo passa de um limite (proposta: 0,85). O motivo era uma **estimativa:** "acima de ρ ≈ 0,85 no gargalo, um turno de 8 h com variabilidade alta mede quase só o enchimento da linha".

O que mudou desde então:
- **Fato:** o transiente de uma fila cresce como (1 − ρ)⁻². Na M/M/1 que começa vazia, o viés relativo da média é cerca de 1/((1 − ρ)²T), com T em tempos de serviço (Whitt, WSC 1989; [pesquisa da saída das replicações](../research/saida-das-replicacoes.md), seção 5).
- **Estimativa** (mesma pesquisa): o limite que dá 10% de viés depende do ciclo, da variabilidade e da duração do turno. Um 0,85 fixo só vale para variabilidade exponencial com ciclo de cerca de 60 s num turno de 8 h. Com ciclo de 120 s, o mesmo viés aparece em ρ ≈ 0,80, e com 30 s, em ρ ≈ 0,90.
- **Fato:** o sub-plano 6a implementou o 0,85 sobre a fração ativa média do gargalo, processando ou em reparo (decisão do fundador em 01/12/2026), rotulado como estimativa. O roteiro do motor já previa trocar o critério no sub-plano 7 ([roteiro](../plans/2026-11-04-roteiro-motor.md), pendências).
- **Fato:** com o 0,85, a planta de exemplo avisa nos três cenários ([roteiro](../plans/2026-11-04-roteiro-motor.md), pendência do 6a).
- **Fato:** o sub-plano 7 traz o MSER-5 do assistente de aquecimento (PDR-0020, item 3; [plano](../plans/2026-12-09-motor-assistente-de-aquecimento.md)). Com ele, o motor pode medir o transiente da própria série de WIP do turno, em vez de prevê-lo pela carga do gargalo.

## Decisão

1. **No modo turno, o resultado avisa** que o turno mede sobretudo o enchimento da linha, e sugere o modo regime estável, quando o corte do MSER-5 na série média de WIP do turno passa de **um quarto da duração**. Exatamente um quarto não avisa.
2. **O MSER-5 é o mesmo do assistente** (RN-SIM-009): a série média de WIP entre as replicações, em fatias de 1 min inteiras. Um turno com menos de 100 min inteiros não avisa, porque o MSER-5 precisa de pelo menos 100 observações.
3. **O aviso mostra o corte,** e não mais a estação gargalo: código `LONG_TRANSIENT` com o corte em minutos, no lugar de `HIGH_BOTTLENECK_LOAD`.
4. **Um quarto é estimativa** (pesquisa da saída das replicações, seção 5) e fica rotulado assim na regra, como o 0,85 ficava.

## Alternativas consideradas

- **Manter o 0,85 sobre a fração ativa do gargalo:** é simples de explicar ao aluno ("a máquina mais carregada está acima de 85%"), mas só vale para um ciclo e uma variabilidade. Ele erra para os dois lados numa planta real: avisa a planta de exemplo nos três cenários e se cala numa linha lenta de alta variabilidade.
- **Limite calculado pela aproximação de tráfego pesado,** ρ* = 1 − √(a/(2 · 0,1 · T)), com a = c_a² + c_s²: corrige o 0,85 pelo ciclo e pela duração, mas exige estimar a variabilidade de chegada e de serviço do gargalo. A fórmula não cobre falhas, bloqueio, retrabalho nem roteamento, que a planta do Takt tem (**estimativa**, mesma pesquisa).
- **Os dois critérios juntos:** dois avisos para a mesma pergunta, com regras diferentes para o aluno entender. Quando discordassem, ninguém saberia em qual confiar.

## Consequências

- **Ganhamos:** o aviso mede o transiente da planta que o aluno montou, com qualquer ciclo, variabilidade, falha ou roteamento. Ele usa a mesma ferramenta do assistente de aquecimento, o que ensina o conceito uma vez só. O custo é um MSER-5 por execução, linear no número de fatias (**estimativa**).
- **Custa:**
  - **O quarto da duração não tem fonte publicada** (estimativa da pesquisa).
  - **Turnos com menos de 100 min nunca avisam,** mesmo que mal saiam do enchimento.
  - **O MSER-5 subestima o corte quando o viés inicial é pequeno** (AutoSimOA, parte 2, em [literatura do motor](../research/literatura-do-motor.md)), então os casos limítrofes podem ficar sem aviso.
  - **O aviso deixa de apontar a máquina gargalo.** A interface que quiser citá-la usa o gargalo que o resultado já traz (RN-SIM-020).
- **Muda no motor:** o resultado do turno muda, então a versão do motor sobe (RN-SIM-001); o sub-plano 7 cuida disso.
- **Em aberto:** conferir na planta de exemplo, quando o critério rodar, se o aviso ainda aparece e em quais cenários. O resultado vai para o usuário antes de virar teste (plano do sub-plano 7, tarefa 4).

## Regras derivadas

- `RN-SIM-011` (renomeada "Aviso de transiente longo no turno"): no modo turno, avisa quando o corte do MSER-5 na série média de WIP passa de um quarto da duração.

## Reflete em

- [product/simulation.md](../product/simulation.md) (parágrafo "Aviso").
- [product/rules/simulation.md](../product/rules/simulation.md) (RN-SIM-011) e [product/rules/README.md](../product/rules/README.md) (código do aviso).
- [Plano do sub-plano 7](../plans/2026-12-09-motor-assistente-de-aquecimento.md).
