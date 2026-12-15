# A fronteira do passo a passo já está guardada pelos testes unitários

> **Resumo.** Pesquisa de 15/12/2026. Pergunta: "A propriedade `UC-SIM-004: advancing any plant in segments gives the events and the indicators of the run` precisa de paradas tiradas do log (`chain` do fast-check) para testar a regra de que os eventos exatamente em t ficam para a próxima chamada?" Método: duas sondas no motor e um fórum de três debatedores em duas rodadas. Resultado:
>
> - **O `chain` sozinho não muda nada.** A propriedade compara a concatenação dos eventos, e a concatenação sai igual para qualquer divisão dos trechos: um mutante que põe os eventos de t no trecho atual passou nos 76 casos em que mudou a divisão.
> - **A fronteira já está guardada** pelo teste unitário que exige `events: []` em `advanceUntil(60)` com eventos aos 60 s; pelo código, ele mataria o `<` trocado por `<=` no laço e a troca por `advanceThrough`. A regra é uma comparação só, que não depende do tipo de elemento.
> - **A propriedade fica como está,** como o usuário já tinha decidido em 15/12/2026, antes do fórum; o fórum não mudou a recomendação. Os gatilhos para reabrir estão em "Conclusão".
> - O SimPy usa a mesma regra do Takt: `run(until=n)` não processa os eventos em n.

Data: 15/12/2026. Pedido do usuário, na revisão de código da tarefa 3 do [plano do sub-plano 8](../plans/2026-12-14-motor-passo-a-passo.md): "o que isso mudaria? Pesquisa e veja se é necessário", com "agentes para pesquisar e discutir". As posições e as réplicas do fórum estão em [notes/passo-a-passo/forum.md](notes/passo-a-passo/forum.md).

**Rótulos:** **[Fato]** vem de fonte lida por um debatedor; **[Fato, código]** foi lido ou medido no repositório em 15/12/2026; **[Estimativa]** é dedução sem medida; **[Palpite]** é inferência sem apoio direto.

## 1. As sondas

Duas sondas temporárias, em specs apagados depois de rodar, sem mudar o código de produção:

- **Sonda 1** [Fato, código]: com as paradas inteiras ou quebradas em [0, 3600) da propriedade, só 2 dos 100 casos (`seed: 42`) têm uma parada exatamente num instante com eventos. O `arbitraryPlant` gera tempos fixos inteiros, mas a maior parte dos tempos é exponencial ou triangular, que não cai em segundos inteiros.
- **Sonda 2** [Fato, código]: com paradas tiradas do próprio log por `chain`, 76 dos 100 casos têm paradas em instantes com eventos. Um mutante simulado, que avança com `advanceThrough` (os eventos de t entram no trecho atual) em vez de `advanceBefore`, mudou a divisão dos trechos nos 76, e as afirmações da propriedade (concatenação igual ao log e indicadores iguais) passaram em todos.

## 2. O fórum

Três debatedores, cada um com uma visão: defensor de testes por propriedade, engenheiro pragmático e especialista em simulação de eventos discretos. Opções: **A**, deixar como está; **B**, só tirar as paradas do log com `chain`; **C**, afirmar que os eventos de cada trecho caem em [parada anterior, parada); **D**, B e C; **E** (proposta no fórum), uma propriedade nova em que o `state` em t sai igual chegando em uma chamada ou em várias.

| Debatedor | 1ª rodada | Voto final |
| --- | --- | --- |
| Defensor de testes por propriedade | D | A + E |
| Engenheiro pragmático | A | A + E |
| Especialista em simulação | D, com E opcional | A |

### Pontos aceitos pelos três

- [Fato, código] O teste `UC-SIM-004: advancing to an event instant leaves its events for the next call` exige `events: []` em `advanceUntil(60)` com eventos aos 60 s. [Estimativa, dedução pelo código, não medida] Ele mata os dois mutantes da fronteira, porque com qualquer um deles `advanceUntil(60)` devolveria os eventos aos 60 s. [Fato, código] O `<=` também cai pelos testes do `run` com evento exatamente no fim: na mutação da tarefa 1, antes de existir o teste dos 60 s, ele não sobreviveu. O teste `UC-SIM-004: a step to an event at the end completes the replication without it` cobre o fim.
- [Fato, código] A fronteira é `nextEventTimeSec(run.queue) < stopSec` em `advanceBefore`, e não sabe que elemento agendou o evento. Falhas, esteiras e retrabalho mudam o que está na fila, não a regra.
- [Fato, código] A opção B sozinha não muda nada (sonda 2). [Fato] E o `chain` encolhe pior: a documentação do fast-check avisa que ele "might not be able to shrink as much as possible".
- [Fato] No SimPy, `run(until=n)` agenda um evento interno em `until` com prioridade urgente, antes dos eventos comuns, e a documentação diz que a simulação "will not process any events scheduled for time 10" no exemplo; o laço passo a passo é `while env.peek() < until: env.step()`.

### Onde houve divergência

- **D, o oráculo de partição.** O defensor propôs comparar os trechos com `splitLogBefore(log, paradas)`, um auxiliar de teste, com o argumento de Hughes ("How to Specify It!"): propriedades de invariante deixaram passar bugs injetados que as baseadas em modelo pegaram, e a concatenação é um invariante fraco. O pragmático respondeu que o auxiliar copia a mesma comparação `<`, e não é um modelo independente; o defensor aceitou que o ganho é estimativa, sem número na mutação.
- **"Só a propriedade generaliza."** O especialista argumentou que o unitário cobre uma linha só, e que Sargent (WSC 2004) pede verificar o mecanismo de avanço do tempo. O pragmático respondeu que generalizar protege código que ainda não existe: um bug de fronteira por tipo de elemento exigiria um desvio por tipo no laço, e quem o escrever escreve o teste junto. O especialista recuou: não existe bug concreto que parta um instante entre dois trechos, porque `advanceBefore` processa instantes inteiros.
- **E, o estado por caminhos diferentes.** O pragmático e o defensor votaram por ela, como o único ponto que nenhuma afirmação atual cobre. O especialista a retirou como quase tautologia. [Fato, código] O desempate foi no código: `describeStateAt` e `describeConveyor` só leem o `Run`, e parar num instante não muda o estado; o estado em t depende só dos eventos processados, que a propriedade atual já garante iguais. O que a cena desenha precisa de valores calculados à mão, que estão nos testes unitários aos 120 s e aos 143 s.

## 3. Estimativa sem fonte

- [Estimativa] Na cena (marco 2), com tempos inteiros e quadros de 1/60 s, t cairá num instante com eventos a cada segundo exato, então a fronteira será comum no uso. Não verificado: a cena ainda não existe.

## Conclusão

A propriedade fica como está (opção A). Reabrir quando:

- a fronteira passar a depender do tipo de elemento (um desvio por tipo no laço): adotar a D, com o auxiliar de partição;
- descrever o estado ou parar num instante passar a mudar o `Run`: adotar a E.

Risco apontado pelo pragmático: se o teste dos 60 s for afrouxado e perder o `events: []`, a regra fica sem guarda, e a troca por `advanceThrough` não é um mutante que a Stryker gere.

## Fontes

Listadas também em [`references.md`](../product/references.md), seção "Fronteira do passo a passo (sub-plano 8)".

- SimPy, [Environments](https://simpy.readthedocs.io/en/latest/topical_guides/environments.html) e [`core.py`](https://gitlab.com/team-simpy/simpy/-/raw/master/src/simpy/core.py).
- Sargent, R. G. [Validation and Verification of Simulation Models](https://www.informs-sim.org/wsc04papers/004.pdf). WSC 2004.
- Hughes, J. [How to Specify It!](https://research.chalmers.se/publication/517894). TFP 2019; resumo em [InfoQ](https://www.infoq.com/news/2020/02/property-based-testing-guide).
- fast-check, [combinadores](https://fast-check.dev/docs/core-blocks/arbitraries/combiners/any/) (`chain`), [`chainUntil`](https://fast-check.dev/docs/api/functions/chainUntil/) e [`statistics`](https://fast-check.dev/docs/api/functions/statistics/).
- Stryker, [mutadores suportados](https://stryker-mutator.io/docs/mutation-testing-elements/supported-mutators/).
- Jia, Y.; Harman, M. An Analysis and Survey of the Development of Mutation Testing. *IEEE TSE* 37(5), 2011 ([DOI](https://doi.org/10.1109/TSE.2010.62)).
- Löscher, A.; Sagonas, K. [Targeted property-based testing](https://researchr.org/publication/LoscherS17). ISSTA 2017.

Não confirmadas pelo especialista: a regra de fronteira do Salabim, do simmer e do DESMO-J; Law (*Simulation Modeling and Analysis*) não estava disponível online.
