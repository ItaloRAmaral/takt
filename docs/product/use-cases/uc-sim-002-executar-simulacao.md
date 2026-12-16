# UC-SIM-002: Executar uma simulação

> **Resumo.** A aplicação entrega uma planta válida e um cenário e recebe os indicadores com intervalo de confiança, as séries por intervalo, o log de eventos da replicação animada e o estado final. Com a mesma entrada, o resultado é sempre o mesmo. Este é o caso que os testes contra a literatura verificam.

Atualizado em 16/12/2026 · Marco 1 · Decisões: [PDR-0008](../../pdr/0008-simulacao-com-reproducao.md), [PDR-0014](../../pdr/0014-roteamento-definido-pelo-usuario.md), [PDR-0020](../../pdr/0020-modos-de-simulacao-e-aquecimento.md), [ADR-0011](../../adr/0011-motor-de-simulacao-e-esquema.md), [ADR-0013](../../adr/0013-erros-esperados.md), [ADR-0016](../../adr/0016-limites-do-esquema-no-motor.md).

| Campo | Valor |
| --- | --- |
| Ator principal | Aplicação que chama o motor (casca do Worker no `takt-web-app`; nos testes, a suíte) |
| Escopo | `@takt/sim-engine`, caixa-preta |
| Nível | Objetivo do usuário |
| Interessados | **Professor:** números confiáveis, que batem com a literatura e que o aluno reproduz. **Aluno:** os mesmos números do professor com a mesma semente (RN-SIM-001), e saber a que pergunta o número responde (RN-SIM-012). **Portfólio:** o post "o motor reproduz Factory Physics e M/M/1". |
| Pré-condições | Planta aceita pelo [UC-SIM-001](uc-sim-001-validar-planta.md). Um cenário com modo, duração, número de replicações e semente (padrões: modo turno, 30 replicações, semente 42; RN-SIM-003, RN-SIM-007). No modo regime estável, um aquecimento informado (sugerido pelo [UC-SIM-003](uc-sim-003-sugerir-aquecimento.md) ou editado). No modo continuar, o estado salvo de uma execução anterior da mesma planta, passado nas opções da execução. |
| Garantia mínima | O motor nunca trava: ao passar de um teto de segurança, a execução para com `SIMULATION_LIMIT_EXCEEDED` (ADR-0011) e não devolve resultado parcial. |
| Garantia de sucesso | O resultado traz os indicadores, as séries, o log da replicação animada, o estado final de cada replicação, a versão do motor, o gerador, a semente, o modo, o instante de início (0 no turno e no regime estável; o instante em que a execução salva parou, no continuar), o instante do corte do aquecimento (0 no turno e no continuar) e o estado salvo de cada replicação, que um modo continuar pode retomar. A mesma planta, cenário, semente e versão do motor produzem exatamente o mesmo resultado (RN-SIM-001). |
| Gatilho | A aplicação pede a execução de um cenário. |
| Regras e decisões | RN-SIM-001, 003 a 008 e 010 a 020 ([rules/simulation.md](../rules/simulation.md)); [RN-EDT-004](../rules/editor.md); ADR-0011, itens 2 a 10; ADR-0013 (erros); testes contra a literatura em [simulation.md](../simulation.md#validação-contra-a-literatura), com os resultados no [relatório de validação](../validacao-do-motor.md); valores padrão dos tetos, medidos, no [sim-engine.md](../../architecture/sim-engine.md#tetos-medidos-sub-plano-9) |

## Cenário principal

1. A aplicação entrega a planta e o cenário.
2. O motor compila a planta: aplica as sobreposições do cenário, converte as unidades para segundos, monta o grafo de elementos e atribui uma sequência de números aleatórios a cada elemento aleatório, com uma subsequência por replicação (ADR-0011; números aleatórios comuns, RN-SIM-010).
3. Para cada replicação, o motor parte do estado inicial do modo: vazio no turno e no regime estável, com o relógio em 0; no continuar, o estado salvo da replicação de mesmo número, com o relógio seguindo do instante em que ela parou e cada sequência de números aleatórios continuando de onde parou (RN-SIM-007).
4. O motor consome os eventos em ordem de tempo, com desempate determinístico (ADR-0011, item 3): chegadas, processamento, falhas, reparos, roteamento pelas regras da planta e retrabalho até o limite, depois do qual a peça vai para o refugo (RN-SIM-006).
5. No regime estável, ao fim do aquecimento, o motor zera todas as estatísticas e mantém o estado da fábrica (RN-SIM-008), e registra o instante do corte no resultado. Daí em diante os indicadores medem só a janela [corte, T); as séries continuam desde 0, sem zerar.
6. Na duração do cenário, a replicação termina. O motor guarda seus indicadores (vazão, WIP, lead time, utilização por estação, OEE e gargalo; [simulation.md](../simulation.md#indicadores-do-mvp)), as séries por intervalo (padrão: 1 minuto simulado) e o estado final. Só a replicação animada, a **primeira**, guarda o log completo de eventos.
7. Depois da última replicação, o motor calcula a média e o intervalo de confiança de 95% de cada indicador, pela distribuição t, sobre as replicações em que o indicador tem valor, com o número delas ("k de N"; RN-SIM-003). Calcula também a série média por fatia e o gargalo entre replicações, com o número de replicações em que cada estação foi o gargalo e se ele é distinguível da segunda estação (RN-SIM-020).
8. O motor devolve o resultado, com a versão do motor, o gerador de números aleatórios, a semente, o modo, o instante de início, o instante do corte do aquecimento e o estado salvo de cada replicação (RN-SIM-001, RN-SIM-007, RN-SIM-008, RN-SIM-012).

## Extensões

- **1a.** A planta não foi aceita pelo UC-SIM-001: a execução não começa (RN-EDT-004), e quem chama mostra os problemas.
- **1b.** Modo regime estável sem aquecimento informado: a execução não começa, com `INVALID_PLANT` e o problema `MISSING_WARMUP` (RN-SIM-007). Um aquecimento que, em segundos inteiros, chega à duração também não começa, com `INVALID_WARMUP`. A validação do UC-SIM-001 aceita essa planta, para o assistente poder sugerir o aquecimento; a interface roda o [UC-SIM-003](uc-sim-003-sugerir-aquecimento.md) antes.
- **2a.** A planta passa do teto de número de elementos, o cenário do teto de duração simulada, ou as replicações vezes as fatias de 60 s de cada uma, com a última fatia mais curta contando inteira, passam do teto de fatias: a execução não começa, com `SIMULATION_LIMIT_EXCEEDED` sem número de replicação (ADR-0011, ADR-0013). Sem tetos nas opções, valem os padrões medidos; os de elementos e de duração são os limites do esquema (ADR-0016).
- **3a.** Modo continuar sem estado salvo compatível com a planta: a execução não começa, com `INVALID_PLANT` e o problema que explica a recusa (RN-SIM-007): `MISSING_SAVED_STATE`, `SAVED_STATE_ENGINE_CHANGED`, `SAVED_STATE_PLANT_CHANGED`, `SAVED_STATE_SEED_CHANGED`, `SAVED_STATE_TOO_FEW_REPLICATIONS`, `SAVED_STATE_OVER_CAPACITY`, `SAVED_STATE_CONVEYOR_CHANGED` ou `SAVED_STATE_REPAIR_REMOVED`.
- **4a.** Uma replicação passa da parte dela no teto de número de eventos, que é da execução inteira e se divide por igual entre as replicações (cada uma recebe o piso do teto dividido pelo número delas): o motor para na hora e lança `SIMULATION_LIMIT_EXCEEDED` com o número da replicação, para reproduzi-la, sem resultado parcial (ADR-0011, ADR-0013). O teto vence uma linha travada numa replicação anterior.
- **4b.** Peças bloqueadas passam a esperar umas pelas outras em ciclo ([RN-SIM-017](../rules/simulation.md)): a replicação para e guarda o instante e os elementos do ciclo. As demais replicações rodam, e a execução termina com `PLANT_DEADLOCK`, com quantas das N travaram e o ciclo e o instante da primeira que travou, sem indicadores.
- **7a.** Modo turno em que o WIP médio do turno fica mais de 10% abaixo do da segunda metade, com o intervalo de confiança da diferença acima de 0: o resultado leva o aviso `LONG_TRANSIENT`, mostra os dois WIPs e sugere o modo continuar ou o regime estável (RN-SIM-011).
- **\*a.** Um defeito (bug) em qualquer passo: o motor lança um erro sem `code`, e quem chama o trata como erro inesperado (ADR-0013).

## Em aberto

Nenhuma decisão de produto.
