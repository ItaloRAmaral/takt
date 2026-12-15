# Fórum: a fronteira do passo a passo na propriedade

> **Resumo.** Notas do fórum de 15/12/2026 que embasa o relatório [A fronteira do passo a passo](../../fronteira-do-passo-a-passo.md): o contexto entregue aos três debatedores, a posição de cada um na primeira rodada e a réplica na segunda. Texto condensado das respostas, com os rótulos e as fontes que cada debatedor deu.

## Contexto entregue aos debatedores

- `advanceUntil(t)` processa os instantes antes de t; os eventos exatamente em t ficam para a próxima chamada (decisão do usuário, 14/12/2026). `step()` processa o próximo instante com eventos, inteiro.
- A propriedade `UC-SIM-004: advancing any plant in segments gives the events and the indicators of the run` (`properties.spec.ts`) usa `arbitraryPlant()` e até 5 paradas inteiras ou quebradas em [0, 3600), e afirma que a concatenação dos eventos dos trechos é o log da replicação 0 e que o último trecho é `completed` com os mesmos indicadores.
- As duas sondas do relatório (2 de 100 casos com parada num instante com eventos; o mutante `advanceThrough` passa na propriedade nos 76 casos em que muda a divisão).
- Opções: A (como está), B (`chain`), C (afirmação de fronteira por trecho), D (B + C).

## Primeira rodada

### Defensor de testes por propriedade: D

- A concatenação é invariante a qualquer partição; a regra de fronteira é o que distingue `advanceUntil` de "rodar tudo e fatiar" (fato, sonda 2).
- Um valor de fronteira que depende dos dados não sai do viés genérico de `fc.integer` e `fc.double`; a documentação do fast-check oferece `chain` para arbitrários dependentes e `fc.statistics` para conferir a distribuição (fato).
- Hughes, "How to Specify It!": nas medições com bugs injetados, as propriedades de invariante deixaram passar 5 bugs, e as de pós-condição, metamórficas e baseadas em modelo, nenhum (fato, pelo resumo da InfoQ).
- Esboço: `expect(segments.map(({ events }) => events)).toEqual(splitLogBefore(replication.log, untilSecs))`, com `splitLogBefore` num auxiliar de teste com spec, e paradas do log misturadas com livres.
- Busca dirigida (Löscher e Sagonas, ISSTA 2017) seria desproporcional aqui (palpite).
- Ponto fraco admitido: o ganho não aparece na mutação; `chain` encolhe pior; o oráculo reescreve a regra.

### Engenheiro pragmático: A

- O unitário `advancing to an event instant leaves its events for the next call` afirma `events: []` em `advanceUntil(60)` e mata o `<` trocado por `<=` (mutador padrão da Stryker) e a troca por `advanceThrough`; o teste do passo até o fim cobre o fim (fato).
- A propriedade tem outro papel: não perder, duplicar nem reordenar eventos em qualquer planta; misturar dois oráculos num teste é pior (fato, sobre o papel).
- A opção C precisa de um esperado por trecho: ou reimplementa `advanceBefore` no teste, ou percorre os trechos com laço, contra a seção 10 do guia de estilo (estimativa).
- Mutação é critério de adequação reconhecido (Jia e Harman, 2011), e o `step-run.ts` tem 94,74% com só mensagens sobrevivendo (fato).
- Ponto fraco admitido: a fronteira é verificada numa planta só; se o teste dos 60 s for afrouxado, a regra fica sem guarda, e a troca por `advanceThrough` não é um mutante que a Stryker gere.

### Especialista em simulação: D, com E opcional

- SimPy: `run(until=n)` agenda um evento urgente em `until`, antes dos eventos comuns, e não processa os eventos em n; laço `while env.peek() < until: env.step()` (fato, documentação e `core.py`).
- Sargent (WSC 2004): a verificação deve mostrar que o mecanismo de avanço do tempo está correto, com rastros e checagens de consistência interna (fato).
- Na cena, com tempos inteiros e quadros de 1/60 s, t cairá em instantes com eventos a cada segundo (estimativa, a cena não existe).
- E opcional: o `state` em t igual chegando em uma chamada ou em várias, para pegar estado que dependa do histórico de chamadas (palpite).
- Não confirmou a regra do Salabim, do simmer e do DESMO-J; Law não estava disponível online.

## Segunda rodada (réplicas)

### Engenheiro pragmático: A + E

- A fronteira é uma comparação só, que não sabe que elemento agendou o evento; "só a propriedade generaliza" protege código que não existe. Um bug por tipo exigiria um desvio por tipo no laço, e quem o escrever escreve o teste junto.
- O argumento de Hughes vale quando o modelo é mais simples que a implementação; `splitLogBefore` copia o mesmo `<`.
- A E é o único ponto novo que vale o custo: compara o motor com ele mesmo, sem oráculo reescrito.

### Defensor de testes por propriedade: A + E

- A crítica do oráculo duplicado acerta em parte: filtrar o log por [a, b) é mais simples que `advanceBefore`, mas a regra seria compartilhada. Aceita que o mutante já morre no unitário e que o ganho da D é estimativa.
- Muda para E: o `state` só é conferido em plantas fixas, e é o que a cena desenha ao pausar. Esboço: o `state` do último trecho de `advanceToEach(…, [...paradas, t])` igual ao de `advanceUntil(t)` numa execução nova, com t antes do fim.

### Especialista em simulação: A

- Não há bug concreto que parta um instante entre dois trechos: `advanceBefore` processa instantes inteiros, e os mutantes reais levam o instante inteiro para um lado ou para o outro.
- Retira a E: `describeStateAt` só depende do estado da replicação e de t, e a concatenação já garante os mesmos eventos; a E seria quase tautologia. O que a cena desenha precisa de oráculo, dado pelos unitários aos 120 s e aos 143 s.
- Gatilho proposto: adotar a D se a fronteira passar a depender do elemento.

## Desempate no código

`describeStateAt` (`summarize-replication.ts`) e `describeConveyor` (`conveyors.ts`) só leem o `Run`; nenhum dos dois escreve nele, agenda ou cancela eventos (lido em 15/12/2026). Isso confirma a leitura do especialista sobre a E.
