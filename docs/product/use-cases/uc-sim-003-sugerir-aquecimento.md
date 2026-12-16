# UC-SIM-003: Sugerir o aquecimento

> **Resumo.** No modo regime estável, a aplicação pede ao motor uma sugestão de aquecimento. O motor roda replicações piloto, aplica o MSER-5 a cada indicador e sugere o maior corte, com os dados para o gráfico. O usuário aceita ou edita o valor antes de executar.

Atualizado em 16/12/2026 · Marco 1 · Decisões: [PDR-0020](../../pdr/0020-modos-de-simulacao-e-aquecimento.md), [ADR-0011](../../adr/0011-motor-de-simulacao-e-esquema.md) · Base: [pesquisa sobre aquecimento](../../research/aquecimento-em-simulacao-didatica.md), [pesquisa do assistente de aquecimento e do aviso do turno](../../research/assistente-de-aquecimento-e-aviso-do-turno.md).

| Campo | Valor |
| --- | --- |
| Ator principal | Aplicação que chama o motor (casca do Worker no `takt-web-app`; nos testes, a suíte) |
| Escopo | `@takt/sim-engine`, caixa-preta |
| Nível | Objetivo do usuário |
| Interessados | **Professor e aluno:** um aquecimento com base, em vez de um número chutado, e ver no gráfico onde o corte cai. **Portfólio:** um diferencial que nenhuma ferramenta comercial pesquisada oferece (PDR-0020). |
| Pré-condições | Planta aceita pelo [UC-SIM-001](uc-sim-001-validar-planta.md). Um cenário no modo regime estável. |
| Garantia mínima | Nenhum aquecimento é aplicado sem o usuário aceitar ou editar o valor (RN-SIM-009). Uma sugestão inválida nunca é devolvida como válida. |
| Garantia de sucesso | O motor devolve o aquecimento sugerido (o maior entre os cortes válidos), o corte de cada indicador (vazão, WIP, lead time) e as séries médias usadas, para o gráfico, com o número de tentativas e a duração das pilotos da última. O lead time pode ficar sem corte (sem saídas, ou com um lote sem saída depois da primeira); a sugestão então vem da vazão e do WIP (RN-SIM-009). |
| Gatilho | A aplicação, no modo regime estável, pede a sugestão antes de executar o [UC-SIM-002](uc-sim-002-executar-simulacao.md). |
| Regras e decisões | [RN-SIM-009](../rules/simulation.md), [RN-SIM-008](../rules/simulation.md), [RN-SIM-001](../rules/simulation.md); ADR-0011, item 7 (MSER-5 como função pura sobre as séries); verificação no M/M/1 em [simulation.md](../simulation.md#validação-contra-a-literatura) |

## Cenário principal

1. A aplicação entrega a planta e o cenário.
2. O motor roda as replicações piloto 100 a 104 a partir do sistema vazio, pela duração do cenário em minutos inteiros e no mínimo 100 min, e registra as séries por intervalo de vazão, WIP e lead time (RN-SIM-009).
3. O motor calcula, para cada indicador, a série média entre as replicações piloto.
4. O motor aplica o MSER-5 a cada série média e obtém um corte por indicador.
5. O motor sugere o **maior** dos cortes (RN-SIM-009).
6. O motor devolve a sugestão, o corte de cada indicador e as séries médias.
7. O usuário aceita ou edita o valor na interface (marco 2 em diante), e o valor segue para o UC-SIM-002.

## Extensões

- **1a.** A planta ou o cenário não pode rodar (por exemplo, uma normal truncada sem massa): o motor lança `INVALID_PLANT` com os problemas, como no [UC-SIM-002](uc-sim-002-executar-simulacao.md).
- **2a.** As replicações piloto passam de um teto de segurança: o motor para e lança `SIMULATION_LIMIT_EXCEEDED` (ADR-0011, ADR-0013). O teto de eventos é da sugestão inteira: as pilotos de cada tentativa dividem por igual o que as tentativas anteriores deixaram, e uma piloto que passa da parte dela leva o número dela no erro. O teto de fatias vale para cada tentativa, as 5 pilotos vezes as fatias delas, conferido antes de rodá-las, sem número de replicação.
- **2b.** Uma replicação piloto trava: o motor lança `PLANT_DEADLOCK`, como no UC-SIM-002 (RN-SIM-017).
- **4a.** O corte de algum indicador cai na segunda metade da série: o corte é inválido. O motor acrescenta 10% dos lotes iniciais e simula as pilotos de novo desde 0 (RN-SIM-009).
- **4b.** Depois de 10 tentativas, algum corte ainda é inválido: o motor devolve o resultado sem sugestão, para o usuário decidir (RN-SIM-009).

## O que o aluno lê

Uma linha por caso; os textos ficam para a interface (marco 2).

- **Sem sugestão (4b):** o motor não achou onde a série se estabiliza; aumentar a duração ou escolher o aquecimento olhando o gráfico.
- **Corte inválido:** não é desenhado como corte no gráfico.
- **Lead time sem corte:** diz o motivo (nenhuma peça saiu, ou um trecho sem saídas).
- **Sugestão maior que a duração do cenário:** em vez de aceitar, pede para aumentar a duração.
- **Corte 0:** a linha já começa estável nesse indicador.
- **Planta sem variabilidade:** o corte pode ser maior que o transiente visível; o gráfico manda (RN-SIM-009, limites conhecidos).

## Em aberto

Nenhuma decisão de produto.
