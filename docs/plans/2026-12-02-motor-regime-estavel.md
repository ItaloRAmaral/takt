# Plano: `run` no regime estável (sub-plano 6b)

| Campo | Valor |
| --- | --- |
| Status | Concluído (04/12/2026) |
| Data | 02/12/2026 |
| Pedido | "mergeado, pode prosseguir" (02/12/2026), para a linha 6b do roteiro: "Modos continuar e regime estável no `run` (UC-SIM-002 completo), com o aviso da RN-SIM-011 só no modo turno". O usuário dividiu o 6b em 6b (este plano, regime estável) e 6c (continuar), autorizou a pesquisa ("concordo, divide em 6b e 6c e pode pesquisar") e aceitou as três recomendações dela ("concordo com as 3 recomendações, pode escrever o plano") |
| Contexto | [Roteiro](2026-11-04-roteiro-motor.md) (linha 6b e pendências do 6b); [UC-SIM-002](../product/use-cases/uc-sim-002-executar-simulacao.md) passos 3, 5 e 7 e extensões 1b e 7a; [RN-SIM-007, 008 e 011](../product/rules/simulation.md); [códigos](../product/rules/README.md); [PDR-0020](../pdr/0020-modos-de-simulacao-e-aquecimento.md); [ADR-0011](../adr/0011-motor-de-simulacao-e-esquema.md) itens 7 a 10; [ADR-0013](../adr/0013-erros-esperados.md); [ADR-0009](../adr/0009-estrategia-de-testes.md); [ADR-0014](../adr/0014-log-e-exp-proprios-no-motor.md); [pesquisa do corte do aquecimento e dos testes em regime](../research/corte-do-aquecimento-e-testes-em-regime.md); [pesquisa sobre aquecimento](../research/aquecimento-em-simulacao-didatica.md); [pesquisa da literatura do motor](../research/literatura-do-motor.md); [`simulation.md`](../product/simulation.md); [`sim-engine.md`](../architecture/sim-engine.md); [`workspace.md`](../architecture/workspace.md); [`code-style.md`](../architecture/code-style.md) seções 3, 5, 7 e 10 |
| Roteiro | [Esquema da planta e motor (marco 1)](2026-11-04-roteiro-motor.md), sub-plano 6b |

**Objetivo:** o `run` executa um cenário no regime estável. A replicação começa vazia, roda o aquecimento e, no instante do corte, passa a medir os indicadores só na janela [corte, T), com o estado da fábrica mantido. O resultado traz o instante do corte, e o aviso da RN-SIM-011 só sai no turno. Os casos de regime da literatura passam no CI de PR, e os longos rodam no CI noturno.

**Arquitetura:** o corte não é um evento. A replicação tira uma **fotografia** dos acumuladores (contadores e áreas) no instante do corte, e os indicadores são o total em T menos a fotografia, divididos pela janela T − corte. Os acumuladores, a série, o log e o estado final não mudam. Por isso o regime estável dá o mesmo log, a mesma série e o mesmo estado final do turno com a mesma semente, e o turno é o caso de corte em 0. O código fica em `libs/sim-engine/src`:
- a compilação aceita o regime estável e calcula o corte (`model/`);
- a fotografia e o resumo na janela ficam em `replication/`;
- o `run` acrescenta o corte ao resultado e o modo ao aviso (`modes/`).

O modo continuar segue como defeito até o 6c.

**Regras e registros:** UC-SIM-002 (passos 3, 5 e 7; extensões 1b e 7a); RN-SIM-001, 007, 008 e 011, com os ajustes da tarefa 1; PDR-0020; ADR-0011, itens 7 a 10; ADR-0013; ADR-0009; ADR-0014.

## Restrições globais

- **Só turno e regime estável.** `continue` continua defeito na compilação, com a mensagem apontando para o sub-plano 6c.
- **Entrada já validada** pelo `validatePlant` (ADR-0008). O esquema já garante que `warmupMin` é `null` fora do regime estável, que é ≥ 0 e que `warmupMin / 60 < durationH` (`INVALID_WARMUP`, `libs/plant-schema/src/semantics/scenarios.ts`).
- **Nada de `Math` aproximado** nem `**` (ADR-0014). A conta do corte só usa `Math.round` e as quatro operações.
- **Determinismo** (RN-SIM-001): o corte não consome números aleatórios, não agenda evento e não grava no log.
- **Erros** (ADR-0013):
  - `INVALID_PLANT` com `issues` no formato `RunIssue`;
  - um defeito é um `Error` sem `code`;
  - as mensagens levam só IDs e números (ADR-0007).
- **Teto de eventos:** conta a replicação inteira, aquecimento incluído (ADR-0011). Zerar a contagem no corte deixaria uma planta rodar até o dobro do teto.
- **Nenhuma dependência nova.**

## Decisões tomadas com o usuário

Todas conferidas na [pesquisa do corte do aquecimento e dos testes em regime](../research/corte-do-aquecimento-e-testes-em-regime.md) (02/12/2026), feita a pedido do usuário.

| Pergunta | Resposta | Data |
| --- | --- | --- |
| Um plano para o 6b inteiro? | Não. O 6b fica só com o regime estável (este plano). O 6c traz o modo continuar, com pesquisa própria sobre o estado salvo, a compatibilidade com a planta e o gerador | 02/12/2026 |
| Lead time das peças que entram antes do corte e saem depois | O tempo inteiro desde a chegada, registrado na saída (opção 1 da pesquisa, seção 2). É o que o motor já faz e o que o Arena faz pelo mecanismo. Contar só o tempo na janela fecharia a Lei de Little exata, mas mudaria o significado do número, e Kim e Whitt (2013) desaconselham | 02/12/2026 |
| Séries por intervalo no regime estável | Desde t = 0, sem zerar, com o instante do corte no resultado. A RN-SIM-008 já pede o corte marcado no gráfico, e o MSER-5 do sub-plano 7 usa a série inteira. Um corte no meio de uma fatia só fica marcado: a fatia não se parte | 02/12/2026 |
| Critério dos testes da literatura em regime | Faixa fixa de cerca de 4 erros-padrão, calculada pela variância teórica, no lugar de "o alvo cai no IC de 95%". No CI de PR: M/M/1 em ±15%, Little, disponibilidade e os casos determinísticos. No CI noturno: M/M/1 em ±5% e a checagem de cobertura do IC (pesquisa, seção 7) | 02/12/2026 |
| Pontos que o usuário aceitou sem objeção (mensagem de 02/12/2026) | Médias no tempo contam só a janela [corte, T), e o estado continua (uma estação em reparo ou bloqueada no corte conta só o tempo depois dele). Little com refugo é testada pela soma peça a peça (LL.2), com o helper que já existe, sem acumulador novo. Linha em série e estações paralelas com tempos fixos, comparadas por valores exatos. Aquecimento longo: só o erro que já existe (≥ duração), sem aviso novo | 02/12/2026 |

## Decisões técnicas deste plano

| Pendência ou lacuna | Decisão | Motivo |
| --- | --- | --- |
| Como zerar no corte | Fotografia dos acumuladores no corte; indicador = total em T − fotografia. Nada é zerado de fato. A fotografia leva: as quatro áreas de estado de cada estação, a área do WIP, as contagens de `counts` (menos `stepCount`), e as de chegada, perda, conclusão e defeito por elemento | Zerar a área do WIP no meio de uma fatia somaria a área da fatia em duas parcelas, e o arredondamento mudaria a série no último bit. Com a fotografia, a série e o log do regime são bit a bit os do turno, o que vira teste. O turno tira a fotografia em 0, toda zerada, e x − 0 = x em ponto flutuante, então o turno não muda |
| Quando tirar a fotografia | No laço de eventos, antes do primeiro instante t ≥ corte; se nenhum evento chegar a esse instante antes de T, depois do laço. Um evento exatamente no corte entra na janela, [corte, T), como as fatias | Coerente com as fatias [início, fim) (pesquisa, seção 4) |
| Corte em segundos | `warmupSec = Math.round(warmupMin * 60)`, segundos inteiros como a duração. Se o arredondamento deixar `warmupSec >= durationSec`, a compilação lança `INVALID_PLANT` com `{ path: ['scenarios', i, 'warmupMin'], code: 'INVALID_WARMUP' }` | O esquema compara `warmupMin / 60 < durationH` sem arredondar: com `durationH` = 1 e `warmupMin` = 59,995, o esquema aceita, mas o corte arredonda para 3.600 s, a janela teria comprimento 0 e as médias seriam 0/0. É o mesmo código que o esquema usa, agora detectado ao executar |
| Regime estável sem aquecimento (RN-SIM-007) | `warmupMin: null` no regime estável → `INVALID_PLANT` com `{ path: ['scenarios', i, 'warmupMin'], code: 'MISSING_WARMUP' }`, código novo de `RunIssueCode`. `warmupMin: 0` é um aquecimento informado: roda, com corte em 0 | "Sem aquecimento informado" é `null`. O 0 é a corrida piloto que o Arena usa (pesquisa, seção 6). Um código próprio deixa a interface abrir o assistente do UC-SIM-003 em vez de mostrar "aquecimento inválido" |
| Corte no resultado | `RunResult.warmupSec: number`, o instante do corte, 0 no turno. `CompiledPlant.warmupSec: number` | UC-SIM-002, passo 5 ("registra o instante do corte"); RN-SIM-008 (o gráfico marca o corte) |
| Contadores na janela | Chegadas, perdas, saídas, refugos, retrabalhos, conclusões e defeitos contam só eventos em [corte, T). `arrivalCount` passa a ser a soma das chegadas das fontes, e não `arrivalSecByPart.length`. A peça refugada depois do corte conta na janela, mesmo que tenha chegado antes | Pesquisa, seção 4 |
| OEE na janela | `computeOee` troca o campo `durationSec` por `windowSec`, o comprimento da janela. A disponibilidade e a performance usam só tempo da janela, e a qualidade, as peças concluídas na janela | Pesquisa, seção 4. A peça que começou antes do corte entra inteira na contagem, com só o tempo de máquina depois dele: o desalinhamento é de no máximo uma peça por estação |
| `timeWeightedAverage` | Sai. O resumo divide a área da janela pelo comprimento da janela num lugar só | A função só tinha um chamador e supunha a janela [0, fim) |
| Aviso da RN-SIM-011 só no turno | `warningsOf` recebe o modo e devolve `[]` fora do turno | RN-SIM-011; UC-SIM-002, 7a |
| Versão do motor | `ENGINE_VERSION` e o `package.json` passam de `0.1.0` para `0.2.0` (regime estável é recurso novo da API), e o `GOLDEN_RUNS` ganha a entrada `0.2.0`. A entrada `0.1.0` fica | O resultado do turno ganha o campo `warmupSec`, então a impressão digital muda (RN-SIM-001). A tarefa 3 prova antes que os indicadores do turno não mudam: o teste de resultado fixo da `0.1.0` continua passando depois da fotografia, antes do campo novo |
| Testes longos no noturno (pendência do roteiro) | Specs com o sufixo `.long.spec.ts`, fora do `nx test` (o `vitest.config.mts` os exclui) e rodados pelo alvo novo `sim-engine:test-long` (`vitest.long.config.mts`). O `nightly.yml` ganha o passo `pnpm nx run sim-engine:test-long`. A mutação os exclui automaticamente, porque herda o `exclude` da configuração base | Usuário (02/12/2026). O noturno já existe e só roda quando a `main` mudou, então o custo extra é por mudança, não por dia (ADR-0010) |
| Faixas dos testes do turno do 6a | O teste do WIP médio passa de z = 1,96 para z = 3,5: 3,5 × 1,75/√1000 = 0,1937, faixa (3,5981; 3,9855), que ainda deixa o 4 de fora (a maior faixa que exclui o 4 corresponde a z ≈ 3,7, pesquisa, seção 7). O teste de 2,030 passa para z = 4: 4 × 2,143/√10000 = 0,0857, faixa (1,9443; 2,1157). Os desvios 1,75 e 2,143 são os medidos no 6a | Mesmo critério que o usuário aprovou para o regime. Com z = 1,96, cada mudança no consumo de aleatórios tem 5% de chance de quebrar cada teste por acaso. O usuário pode vetar este passo sem afetar o resto |
| Faixa fixa e o ADR-0009 | A faixa é um intervalo em torno do valor analítico, de cerca de 4 erros-padrão (≈ 99,99%), com o erro-padrão da variância teórica e não da amostra. Isso continua sendo "tolerância pelo intervalo de confiança" (ADR-0009): muda o nível e a origem da variância, não o critério, então não pede registro novo | Leitura do ADR-0009, que não fixa o nível nem a origem da variância. Se o usuário ler como mudança do ADR, a decisão vira um ADR que o substitui |
| Little com refugo | Não há teste de literatura com refugo. A soma peça a peça (LL.2) na janela, que inclui as refugadas, roda como propriedade na planta arbitrária, que tem refugo | Pesquisa, seção 3: com λ e W só das boas, a lei erra por (1 − p); com λ de entrada, falta o tempo das refugadas, que o motor não soma |

## Foco de revisão

1. Regime estável com `warmupMin: null`: `INVALID_PLANT` com `MISSING_WARMUP` no caminho `['scenarios', i, 'warmupMin']`, antes de rodar.
2. `warmupMin` que arredonda para `warmupSec >= durationSec`: `INVALID_PLANT` com `INVALID_WARMUP`.
3. `warmupMin: 0` no regime estável: roda, e os indicadores são os do turno com a mesma semente.
4. Peça que chega antes do corte e sai depois: entra na contagem de saídas da janela com o lead time inteiro.
5. Evento exatamente no corte: conta na janela.
6. Estação processando, em reparo ou bloqueada no instante do corte: só o tempo depois do corte entra nas frações.
7. Nenhum evento entre o corte e T: a fotografia sai depois do laço, e os indicadores ficam corretos (WIP constante, zero saídas).
8. O corte não muda o log, a série nem o estado final.
9. O teto de eventos conta os eventos do aquecimento.
10. Aviso de gargalo carregado no regime estável: nenhum, mesmo com fração ativa acima de 0,85.
11. Modo continuar: defeito, como antes.
12. Turno: indicadores idênticos aos do 6a (o teste de resultado fixo da `0.1.0` passa até a tarefa 4).
13. Planta com várias estações e fontes: fotografia por elemento, na ordem da planta.
14. Teste longo renomeado ou movido: a guarda de existência da mutação e o padrão `.long.spec.ts` não podem deixá-lo cair no CI de PR em silêncio.

## Segurança

| Ameaça (ADR de origem) | Como este plano trata | Tarefa e teste |
| --- | --- | --- |
| Planta desenhada para travar o motor (ADR-0011) | O teto de eventos conta a replicação inteira, aquecimento incluído. O teto de duração vale para T, que já inclui o aquecimento | 3: `RN-SIM-008: the event limit counts the events of the warm-up` |
| Log de eventos muito grande (ADR-0011) | Sem mudança: T já inclui o aquecimento, o log continua só da replicação 0 e sob o mesmo teto de eventos | Teste existente do 6a |
| Dado do usuário em erro, log ou aviso (ADR-0007) | Os erros novos levam só o caminho e o código | Revisão de código |
| Erro esperado que perde o `code` no `postMessage` (ADR-0013) | `MISSING_WARMUP` e `INVALID_WARMUP` entram em `issues`, dados simples, como os de hoje | 2: testes da compilação |
| Workflow do noturno com permissões a mais (ADR-0010) | O passo novo roda no job `full` existente, com `contents: read` e `actions: read`, sem segredo novo | 7: revisão do `nightly.yml` |
| Código do motor acessando o DOM ou a rede (ADR-0011) | Sem mudança: `tsc` sem `DOM` e lint | — |

## Plano de testes

| Requisito, regra ou linha do foco de revisão | Nível | Teste | Tarefa |
| --- | --- | --- | --- |
| RN-SIM-007 (focos 1 a 3, 11) | unitário | `RN-SIM-007: a steady state without a warm-up cannot run`; `RN-SIM-007: a warm-up that rounds to the duration cannot run`; `RN-SIM-007: a steady state compiles its warm-up in whole seconds`; `RN-SIM-007: a shift compiles a warm-up of 0`; o teste existente do modo continuar como defeito | 2 |
| RN-SIM-008 (focos 4 a 7, 9, 13) | unitário | `RN-SIM-008: after the warm-up, the indicators count only the window`; `RN-SIM-008: a part that crosses the cut counts with its whole lead time`; `RN-SIM-008: an event at the cut counts in the window`; `RN-SIM-008: a station down at the cut counts only its time after it`; `RN-SIM-008: with no event after the cut, the window keeps the state`; `RN-SIM-008: the event limit counts the events of the warm-up` | 3 |
| Turno sem mudança (foco 12) | unitário | o teste de resultado fixo existente, com a entrada `0.1.0` | 3 |
| UC-SIM-002 e RN-SIM-011 no `run` (focos 3 e 10) | unitário | `UC-SIM-002: a steady-state run returns its mode and its cut`; `RN-SIM-011: a steady state does not warn of a loaded bottleneck`; `RN-SIM-007: a warm-up of 0 gives the shift's indicators`; `RN-SIM-001: a run gives the fingerprint recorded for this engine version` (entrada `0.2.0`) | 4 |
| RN-SIM-008 em qualquer planta (foco 8) | propriedade | `RN-SIM-008: the warm-up changes no event, slice or final state`; `RN-SIM-008: in the window after the warm-up, the time of every part inside equals the WIP area` | 5 |
| Literatura em regime, CI de PR (UC-SIM-002; roteiro) | estatístico | `UC-SIM-002: M/M/1 with ρ = 0.8 in steady state has L = 4, W = 5 and utilization 0.8`; `UC-SIM-002: Little's law holds in the steady state of M/M/1`; `UC-SIM-002: a station with MTBF 240 min and MTTR 15 min is available 240/255 of the time`; `UC-SIM-002: a saturated station with availability A and a fixed cycle c makes A/c`; `UC-SIM-002: a fixed serial line makes 1/largest cycle, with the slowest station as bottleneck`; `UC-SIM-002: k identical parallel stations make k/c` | 6 |
| Literatura em regime, CI noturno | estatístico | `UC-SIM-002: M/M/1 with ρ = 0.8 in steady state is within 5% of L = 4 and W = 5`; `RN-SIM-003: the 95% interval of the availability covers 240/255 in at least 178 of 200 seeds` | 7 |

- **Níveis:** unitário (compilação, replicação e `run`, plantas pequenas com tempos fixos), propriedade (fast-check, ADR-0009) e estatístico com semente fixa e faixa fixa a z ≈ 4 (ADR-0009, critério do usuário). Não há integração, API nem ponta a ponta: o motor não tem banco, rota nem interface.
- **Dados de teste:** construtores do motor (`makeFixedSource`, `makeFixedStation`, `makeFailingStation`, `makeLinePlant`, `makeScenario`), validados por `requireValidPlant`; semente 42 nos testes de literatura do PR; sementes de 1 a 200 no meta-teste de cobertura.
- **Casos de borda e de segurança:** cada linha do foco de revisão e da segurança tem teste na tabela; o foco 14 é tratado na tarefa 7 pela configuração.
- **Metas:** 90% de linhas e ramificações; mutação de pelo menos 80% no motor (ADR-0009). Exclusão nova da mutação: `modes/literature-steady-state.spec.ts`, pelo mesmo motivo do `literature-shift.spec.ts`. Os `.long.spec.ts` ficam fora pela configuração base.
- **Tempo dos testes:** os do PR rodam em até 5 s sem cobertura (estimativa da pesquisa: M/M/1 ≈ 0,5 s sem e 1,8 s com cobertura; disponibilidade não medida). Se algum passar de 5 s sem cobertura, o passo para e o assunto vai ao usuário. O `describe` da literatura usa `timeout: 30_000`, como o do turno.
- **Como rodar:**
  - `pnpm nx test sim-engine --coverage`;
  - `pnpm nx run sim-engine:test-long` (tarefa 7);
  - `pnpm nx lint sim-engine` e `pnpm nx typecheck sim-engine`;
  - `pnpm nx run sim-engine:mutate`;
  - `pnpm exec prettier --check .`;
  - no fim, `pnpm nx run-many -t lint typecheck test`.

## Desvios do guia de estilo

Nenhum.

## Registros novos propostos

Nenhum. As decisões seguem a RN-SIM-007 e 008, o PDR-0020 e o ADR-0011, e vão para as regras na tarefa 1. Nenhuma é difícil de reverter: a fotografia e o lead time pela saída mudam só o resumo, e o código `MISSING_WARMUP` é novo, sem consumidor ainda.

## Cerimônia observada

Nenhuma.

---

## Tarefa 1: regras, códigos, caso de uso e roteiro

**Arquivos:**
- Modificar: `docs/product/rules/simulation.md`, `docs/product/rules/README.md`, `docs/product/simulation.md`, `docs/product/use-cases/uc-sim-002-executar-simulacao.md`, `docs/plans/2026-11-04-roteiro-motor.md`, `docs/plans/README.md`

- [x] **Passo 1: regras.**
  - **RN-SIM-007:** "sem aquecimento informado" é `warmupMin` nulo, e dá `INVALID_PLANT` com `MISSING_WARMUP`; um aquecimento de 0 é informado e roda. Um aquecimento que, em segundos inteiros, chega à duração dá `INVALID_PLANT` com `INVALID_WARMUP`.
  - **RN-SIM-008:**
    - a janela é [corte, T), e um evento no corte conta nela;
    - os contadores contam só eventos da janela, e as médias no tempo, só tempo da janela; o estado continua (uma estação em reparo no corte conta o resto do reparo);
    - o lead time de uma peça que cruza o corte é o tempo inteiro desde a chegada, contado na saída;
    - as séries vão desde 0, sem zerar, e o resultado traz o instante do corte;
    - o teto de eventos conta o aquecimento.
  - **RN-SIM-011:** sem mudança; o enunciado já diz "no modo turno". Só o código passa a conferir o modo (tarefa 4).
  - **RN-SIM-020:** "no turno de duração T" passa a "na janela medida, de comprimento T: o turno inteiro, ou [corte, T) no regime estável", e as fórmulas de D, P e OEE usam essa janela.
- [x] **Passo 2: códigos.** Em `rules/README.md`, `MISSING_WARMUP` ("regime estável sem aquecimento informado; só o motor detecta, ao executar", escopo Execução). Na linha de `INVALID_WARMUP`, acrescentar que o motor também o detecta quando o aquecimento, em segundos inteiros, chega à duração.
- [x] **Passo 3: `simulation.md`.**
  - "Indicadores do MVP": a vazão, o lead time ("saíram no turno" passa a "saíram na janela medida") e o OEE (D sobre a janela) dizem que, no regime estável, a janela é [corte, T);
  - no parágrafo dos casos de regime, o critério: faixa fixa de cerca de 4 erros-padrão pela variância teórica, com a pesquisa nova como fonte. A frase "passa em todos, dentro do intervalo de confiança" passa a "dentro de um intervalo de cerca de 4 erros-padrão em torno do valor analítico";
  - a estimativa de 1,7×10⁵ ganha a fonte primária (Whitt 1989, WSC);
  - a linha "Turno vazio, M/M/1" mantém o texto; nada mais muda na tabela.
- [x] **Passo 4: UC-SIM-002.**
  - passo 5: o motor registra o instante do corte no resultado, e as séries continuam desde 0;
  - extensão 1b: `INVALID_PLANT` com `MISSING_WARMUP`;
  - garantia de sucesso: o instante do corte;
  - extensão 3a e passo 3 (continuar) ficam como estão, para o 6c.
- [x] **Passo 5: roteiro.**
  - **Linha 6b:** vira "Regime estável" (este plano, "Em andamento"), com a entrega e os testes deste plano.
  - **Linha 6c nova:** "Continuar": modo continuar no `run`, estado salvo nas opções, compatibilidade com a planta e o gerador (pendência da linha 131), "A planejar", depende de 6b.
  - **Pendências:** a dos testes longos (linha 120) fica decidida (faixa fixa, PR e noturno, `test-long`); a do estado salvo (linha 131) passa para o 6c. Conferir nas linhas 7 e 8 se a entrega usa o modo continuar; se usar, a dependência ganha o 6c.
- [x] **Passo 6: README dos planos.** A linha deste plano, "Proposto" até a aprovação e "Aprovado" desde a data da aprovação.

**Diferenças na execução (02/12/2026):**
- **Roteiro:** além das linhas 6b, 6c e das duas pendências, as três linhas de "Interfaces entre sub-planos" que citavam o 6b passaram a dizer 6b (regime estável e corte) ou 6c (estado salvo, continuar). A pendência do MSER-5 do 7 ganhou a nota "se escolher guardar o estado, passa a depender do 6c", porque ela lista "guardar o estado ou re-simular na extensão". O 8 não usa o continuar.
- **UC-SIM-002, 1b:** também cita o `INVALID_WARMUP` do arredondamento.

**Commit sugerido:** `docs: write the steady-state rules of the engine run` · arquivos: os listados.

---

## Tarefa 2: compilar o regime estável

**Arquivos:**
- Modificar: `libs/sim-engine/src/model/compile-plant.ts`, `libs/sim-engine/src/model/compiled-plant.ts`, `libs/sim-engine/src/errors/simulation-error.ts`, `libs/sim-engine/src/model/compile-plant.spec.ts`

**Interfaces:**
- Produz:
  - `RunIssueCode` = `'EMPTY_TRUNCATION' | 'STREAM_COLLISION' | 'MISSING_WARMUP' | 'INVALID_WARMUP'`;
  - `CompiledPlant.warmupSec: number`, o instante do corte em segundos inteiros, 0 no turno e menor que `durationSec`.

- [x] **Passo 1: testes que falham.**
  - regime estável com `warmupMin: null` → `INVALID_PLANT` com `issues` igual a `[{ path: ['scenarios', 0, 'warmupMin'], code: 'MISSING_WARMUP' }]`;
  - `durationSec` 3600 e `warmupMin` 59,995 (59,995 / 60 < 1, mas `Math.round(3599,7)` = 3600) → `INVALID_PLANT` com `INVALID_WARMUP` no mesmo caminho;
  - `warmupMin` 2,5 → `warmupSec` 150; `warmupMin` 0,01 → 1 (0,6 s arredonda para 1);
  - turno → `warmupSec` 0;
  - o teste do modo continuar como defeito continua (a planta do teste troca `steadyState` por `continue`, se for o caso).
- [x] **Passo 2: rodar** `pnpm nx test sim-engine` · Esperado: FALHA, porque o regime estável ainda é defeito.
- [x] **Passo 3: implementar.** Ordem na `compilePlant`: teto de elementos; cenário; modo continuar como defeito ("The continue mode runs from sub-plan 6c on."); `MISSING_WARMUP`; teto de duração; `INVALID_WARMUP` pelo arredondamento; normais truncadas. Um comentário de uma linha no arredondamento diz por que o segundo erro existe.
- [x] **Passo 4: rodar** · Esperado: PASSA.

**Commit sugerido:** `feat(sim-engine): compile the steady-state mode with its warm-up in whole seconds`.

---

## Tarefa 3: indicadores na janela depois do corte

**Arquivos:**
- Criar: `libs/sim-engine/src/replication/statistics-snapshot.ts`, `libs/sim-engine/src/replication/warm-up.spec.ts`
- Modificar: `libs/sim-engine/src/replication/simulate-replication.ts`, `libs/sim-engine/src/replication/summarize-replication.ts`, `libs/sim-engine/src/stats/time-weighted.ts` (sai `timeWeightedAverage`), `libs/sim-engine/src/stats/time-weighted.spec.ts`, `libs/sim-engine/src/stats/oee.ts` (`windowSec`), `libs/sim-engine/src/stats/oee.spec.ts`, `libs/sim-engine/src/replication/replication-result.ts` (JSDoc: "over the window")

**Interfaces:**
- Consome: `CompiledPlant.warmupSec` (tarefa 2).
- Produz:
  - `interface StatisticsSnapshot` com `tSec`, `wipArea`, `statusAreas` por elemento (`busy`, `blocked`, `starved`, `down`), as contagens de `Counts` menos `stepCount` e as quatro contagens por elemento;
  - `takeStatisticsSnapshot(run: Run, tSec: number): StatisticsSnapshot`, com as áreas por `timeWeightedArea(x, tSec)`;
  - `summarizeIndicators(run: Run, snapshot: StatisticsSnapshot): ReplicationIndicators`, com a janela `durationSec − snapshot.tSec`;
  - `computeOee(fields: { windowSec; downSec; finishCount; defectCount; idealCycleSec })`.

- [x] **Passo 1: testes que falham**, em `warm-up.spec.ts`, com uma planta de fonte fixa de 60 s, estação fixa de 50 s (`idealCycleSec` 50) e saída, `durationSec` 600, regime estável:
  - **corte 2,5 min (150 s)**, janela 450 s. Chegadas em 60, 120, …, 540; saídas em 110, 170, …, 590:
    - `exitCount` 8, `throughputPerHour` 64, `arrivalCount` 7;
    - `leadTimeAverageSec` 50 (com só o tempo na janela daria 46,25);
    - `wipAverage` e `busyRatio` 370/450, `starvedRatio` 80/450;
    - `finishCount` 8, `oee.oee` 400/450.
  - **corte 2 min (120 s)**, um evento no corte: `arrivalCount` 8.
  - **reparo no corte:** fonte fixa de 10.000 s (nenhuma chegada), `makeFailingStation` com falha fixa de 100 s e reparo fixo de 100 s, corte 150 s: em reparo em [150, 200), [300, 400) e [500, 600), então `downRatio` 250/450, `starvedRatio` 200/450 e `oee.availability` 200/450.
  - **nenhum evento depois do corte:** fonte fixa de 10.000 s, corte de 5 min: `wipAverage` 0, `exitCount` 0, `starvedRatio` 1.
  - **bloqueio e perda dos dois lados do corte:** fonte fixa de 60 s com fila de capacidade 0, `m1` fixa de 50 s, `m2` fixa de 100 s, saída, ligadas direto; `durationSec` 600, corte 5 min (300 s), janela 300 s. Linha do tempo: perdas em 180, 300 e 480; `m1` bloqueada em [170, 210), [290, 310), [470, 510) e [590, 600); `m2` sempre ocupada a partir de 110; saídas em 210, 310, 410 e 510. Na janela:
    - `lostArrivalCount` 2 (a perda em 300 está no corte e conta) e `arrivalCount` 5;
    - `m1`: `blockedRatio` 60/300, `busyRatio` 150/300, `starvedRatio` 90/300;
    - `m2`: `busyRatio` 1;
    - `exitCount` 3.
  - **defeito, retrabalho e refugo:** `reworkLoopPlant({ replicationCount: 5 })` (tempos fixos, `defectRate` 1) em regime estável, com um corte que deixa uma peça chegada antes dele ser retrabalhada e refugada depois. `defectCount`, `reworkCount`, `scrapCount` e `finishCount` da janela saem do log do turno da mesma planta, contando os eventos com t ≥ corte, e vão para o teste como literais. Cada um é maior que 0 e menor que o valor da replicação inteira, para que esquecer a subtração de qualquer um falhe.
  - **duas linhas na mesma planta:** a linha do primeiro caso (fonte de 60 s, estação de 50 s) e uma segunda, com fonte fixa de 90 s, estação fixa de 40 s e saída próprias; corte 150 s. Na janela, as chegadas por fonte são 7 e 5, e o `busyRatio` das estações é 370/450 e 200/450 (na segunda, [180, 220), [270, 310), [360, 400), [450, 490) e [540, 580)). Prova que a fotografia é por elemento, na ordem da planta.
  - **teto:** a planta do primeiro caso com um teto de eventos maior que os passos do aquecimento e maior que os da janela, mas menor que a soma (os passos de cada parte são contados no log do turno ao escrever o teste) → `SIMULATION_LIMIT_EXCEEDED` com `limit: 'eventCount'`. Se a contagem zerasse no corte, a replicação terminaria sem erro.

  Os valores esperados são literais; as frações vêm de inteiros em segundos, então as divisões são exatas em ponto flutuante.
- [x] **Passo 2: rodar** · Esperado: FALHA, porque os indicadores ainda contam desde 0.
- [x] **Passo 3: implementar.**
  - no laço do `simulateReplication`, `snapshot ??= tSec >= plant.warmupSec ? takeStatisticsSnapshot(run, plant.warmupSec) : null` antes de tratar o instante; depois do laço, `snapshot ?? takeStatisticsSnapshot(run, plant.warmupSec)`;
  - o resumo subtrai a fotografia de cada contagem e área;
  - `arrivalCount` é a soma das chegadas das fontes na janela.
- [x] **Passo 4: rodar** · Esperado: PASSA, e **o teste de resultado fixo da `0.1.0` continua passando** (o turno não mudou).

**Diferenças na execução (02/12/2026):**
- **Planta do retrabalho:** a `reworkLoopPlant` com `defectRate` 1 trava em 35 s (é a planta dos testes de linha travada), então o caso usa uma planta própria: fonte fixa de 100 s, `m1` de qualidade de 10 s com `defectRate` 1, retrabalho `rw1` de 20 s de volta à `m1`, limite 2, corte de 4 min. Na janela [240, 600): `scrapCount` 4, `reworkCount` 7, `m1` com 11 conclusões e 11 defeitos, `rw1` com 7 conclusões (na replicação inteira: 5, 10, 15, 15 e 10). A peça 2 chega em 200, é mandada ao retrabalho em 210 e em 240 (no corte, conta) e é refugada em 270.
- **Testes que já passavam antes do código:** três dos nove passam no código antigo e ficam como guarda de regressão. O lead time de 50 s é o mesmo pela opção 1 e pela contagem desde 0, e só se distingue da opção 3 (46,25). O caso sem evento depois do corte dá WIP 0 nos dois. O teto já contava a replicação inteira. Os outros seis falharam pelo motivo esperado.
- **Teto:** corte de 5 min e teto de 25. Contagem à mão: 16 passos antes do corte (4 chegadas, 4 fins e 8 movimentos), 20 depois, 36 no total.
- **`time-weighted.spec.ts`:** os três testes de `timeWeightedAverage` viraram testes de área. O da média 1,2 saiu, porque o teste de área que já existia cobre os mesmos dados.
- **`summarize-replication.ts`:** a subtração por elemento ficou numa função `countInWindow`.
- **Fotografia no laço:** em vez de `snapshot ??= … ? … : null`, um `if (snapshot === null && tSec >= plant.warmupSec)`, com o mesmo efeito e mais fácil de ler.
- **Verificação:** 537 testes; cobertura de 99,67% em linhas e 99,08% em ramos; mutação dos trechos mudados (`simulate-replication.ts` 99 a 141, `summarize-replication.ts` 88 a 195, `statistics-snapshot.ts`, `oee.ts`, `time-weighted.ts`) com 100%. O teste de resultado fixo da `0.1.0` passa: o turno não mudou.
- **Revisão de código:** a `sim-engine.md` (tabela de indicadores, OEE, `downRatio`, fins, média ponderada) e o JSDoc de `modes/run-result.ts` ainda falavam do turno inteiro e passaram a falar da janela já nesta tarefa, e não na 4; a doc ganhou o item "Janela depois do aquecimento". Os auxiliares do `warm-up.spec.ts` passaram a se chamar `makeSteadyScenario`, `makeFixedLine` e `makeIdleLine`.

**Commit sugerido:** `feat(sim-engine): measure the indicators only in the window after the warm-up`.

---

## Tarefa 4: o `run` no regime estável

**Arquivos:**
- Modificar: `libs/sim-engine/src/modes/run.ts`, `libs/sim-engine/src/modes/run-result.ts`, `libs/sim-engine/src/modes/run.spec.ts`, `libs/sim-engine/src/version.ts`, `libs/sim-engine/package.json`, `libs/sim-engine/src/tests/fixtures/golden-runs.ts`, `docs/architecture/sim-engine.md`

**Interfaces:**
- Consome: `CompiledPlant.warmupSec` (tarefa 2); os indicadores da janela (tarefa 3).
- Produz: `RunResult.warmupSec: number`; `ENGINE_VERSION = '0.2.0'`.

- [x] **Passo 1: testes que falham.**
  - `UC-SIM-002: a steady-state run returns its mode and its cut`: `mode: 'steadyState'`, `warmupSec` 150;
  - `RN-SIM-011: a steady state does not warn of a loaded bottleneck`: uma das plantas da tabela do aviso do 6a que avisa no turno, em regime estável, dá `warnings` vazio;
  - `RN-SIM-007: a warm-up of 0 gives the shift's indicators`: `indicators` do regime com `warmupMin: 0` iguais (`toEqual`) aos do turno;
  - versão: `ENGINE_VERSION` igual ao `package.json`, já testado.
- [x] **Passo 2: rodar** · Esperado: FALHA.
- [x] **Passo 3: implementar.** Subir a versão. O `golden-run.spec.ts` passa a guardar a impressão digital do par [turno, regime estável]: a `fullPlant` como hoje e a mesma planta com o cenário em regime estável, aquecimento de 10 min. Sem o regime no resultado fixo, uma mudança só no resumo da janela passaria sem subir a versão (RN-SIM-001). Rodar o teste, que falha com a impressão digital nova, e acrescentar a entrada `'0.2.0'` com ela (como em `sim-engine.md`, "Versão do motor e resultado fixo").
- [x] **Passo 4: rodar** · Esperado: PASSA.
- [x] **Passo 5: `sim-engine.md`.**
  - seção nova "Regime estável": a fotografia no corte, a janela [corte, T), o lead time pela saída, as séries desde 0, os erros `MISSING_WARMUP` e `INVALID_WARMUP`, o aviso só no turno; a API pública com `warmupSec`; a versão `0.2.0`;
  - "Erros": os códigos de execução passam a incluir `MISSING_WARMUP` e `INVALID_WARMUP` (sai "o 6b acrescenta os do modo");
  - "Compilação da planta", item 2: o continuar é defeito até o 6c;
  - "`run` no modo turno", item 1: a compilação recusa só o `continue`, até o 6c;
  - parágrafo do aviso (RN-SIM-011): o `run` confere o modo;
  - "Versão do motor e resultado fixo": o par [turno, regime estável].

**Diferenças na execução (03/12/2026):**
- **Teste que já passava antes do código:** o da RN-SIM-007 (aquecimento 0 igual ao turno) passou de primeira, porque as tarefas 2 e 3 já davam a fotografia em 0; fica como guarda de regressão. Os outros falharam pelo motivo esperado: sem `warmupSec` no resultado e com o aviso no regime estável (fração ativa 1 na `m2`, a planta da tabela do aviso com aquecimento de 1 min).
- **Turno com `warmupSec` 0:** o teste dos metadados do turno passou a conferir também `warmupSec: 0`, e o nome dele diz isso.
- **UC-SIM-002, passo 8:** passou a citar o instante do corte, como a garantia de sucesso já fazia.
- **Impressão digital da 0.2.0:** `ae71d3bb019016fe`, do par [`base`, `steady`].
- **`sim-engine.md`:** os itens "Erros", "Compilação da planta", item 2, e "`run` no modo turno", item 1, já estavam certos desde a tarefa 2. A tabela "Estrutura" ganhou o `statistics-snapshot.ts`, que faltou na tarefa 3, e a frase da tarefa 3 sobre o resultado fixo da 0.1.0 passou ao passado.
- **Verificação:** 540 testes; cobertura de 99,67% em linhas e 99,08% em ramos; mutação de `run.ts` 100 a 125 com 100%.

**Commit sugerido:** `feat(sim-engine): run the steady-state mode and record its cut in the result`.

---

## Tarefa 5: propriedades do corte

**Arquivos:**
- Modificar: `libs/sim-engine/src/tests/helpers/time-in-window.ts`, `libs/sim-engine/src/tests/helpers/time-in-window.spec.ts`, `libs/sim-engine/src/replication/properties.spec.ts`, `libs/sim-engine/src/replication/simulate-replication.spec.ts` (chamador do helper)

**Interfaces:**
- Produz: `sumTimeInWindowSec(log, exitIds, fromSec, toSec)`: para cada peça aceita, max(0, min(saída, to) − max(chegada, from)), em que a saída é a passagem para um dos `exitIds`. Os chamadores atuais passam `fromSec` 0.

- [x] **Passo 1: testes que falham.**
  - no spec do helper, um log com uma peça que cruza `fromSec` e outra que sai antes dele;
  - `RN-SIM-008: the warm-up changes no event, slice or final state`: na `arbitraryPlant`, com corte sorteado de 0 a 59 min, o log, as séries e o estado final do regime são iguais (`toEqual`) aos do turno com a mesma semente;
  - `RN-SIM-008: in the window after the warm-up, the time of every part inside equals the WIP area`: na `arbitraryPlant`, `sumTimeInWindowSec(log, ARBITRARY_PLANT_EXIT_IDS, warmupSec, 3600)` igual a `wipAverage × (3600 − warmupSec)` (LL.2, refugadas incluídas), com tolerância mista: diferença absoluta de até 10⁻⁹ · max(1, área). O `relativeError` dividiria por 0 numa janela sem peças, que a `arbitraryPlant` permite.
- [x] **Passo 2: rodar** · Esperado: FALHA no helper (assinatura nova); as propriedades rodam sobre o código das tarefas 3 e 4 e já devem passar, o que fica dito no relatório (prova pela mutação, como na skill `writing-tests`).
- [x] **Passo 3: implementar** o helper e atualizar os chamadores.
- [x] **Passo 4: rodar** · Esperado: PASSA.

**Diferenças na execução (03/12/2026):**
- **Testes do helper:** dois novos sobre a mesma tabela de log: com início em 20 s, a peça 1 (chega em 10, sai em 30) conta só 10 s, total 70; com início em 35 s, ela já saiu e conta 0, total 60. Sem o `max(chegada, de)`, o primeiro daria 80; sem o `max(0, …)`, o segundo daria 55. O parâmetro `sinkIds` passou a se chamar `exitIds`, porque a `arbitraryPlant` passa também o refugo.
- **Propriedades:** passaram de primeira, como o passo 2 previa. O cenário em regime estável sai de `withWarmup(plant, warmupMin)`, que troca o cenário da `arbitraryPlant` por um `steadyState` de 1 h com a mesma semente padrão, validado pelo `requireValidPlant`. Na LL.2, o Act é a replicação, como nas LL.2 do turno, e a soma pelo log fica no Assert.
- **Prova pela mutação:** rodada temporária da Stryker com só o `properties.spec.ts` (configuração do Vitest e da Stryker temporárias, apagadas depois), sobre `statistics-snapshot.ts`, `simulate-replication.ts` 99 a 140 e `summarize-replication.ts` 160 a 170. As propriedades mataram os 4 mutantes do `statistics-snapshot.ts`, a fotografia no laço e o fallback depois dele, e os 2 da linha do `wipAverage`. Sobreviveram:
  - `tSec >= warmupSec` trocado por `>`: com um evento exatamente no corte, a fotografia sai no instante seguinte, mas lida em `warmupSec` a área do WIP é a mesma (a mudança no corte soma valor × 0); só as contagens mudam, e o teste `RN-SIM-008: an event at the cut counts in the window` (tarefa 3) o mata;
  - vazão, lead time e chegadas (162 a 170), que as propriedades não medem e os testes da tarefa 3 matam;
  - passos do laço fora do corte (`countStep`, `loseOverflows`, `settleConveyors`, linha travada, `addWipArea` do fim), mortos por outros specs.
- **`sim-engine.md`:** fora da lista de arquivos, a descrição do `sumTimeInWindowSec` passou para a assinatura nova, e a seção "Regime estável" ganhou as propriedades.

**Commit sugerido:** `test(sim-engine): check that the warm-up changes only the indicators and keeps Little's law` (a versão com "in the window" passava dos 100 caracteres do commitlint).

---

## Tarefa 6: literatura em regime no CI de PR

**Arquivos:**
- Criar: `libs/sim-engine/src/modes/literature-steady-state.spec.ts`
- Modificar: `libs/sim-engine/vitest.mutation.config.mts` (exclusão nova), `libs/sim-engine/stryker.config.mjs` (comentário), `libs/sim-engine/src/modes/literature-shift.spec.ts` (faixas)

Todos os casos usam `run` com semente 42 e as faixas da pesquisa (seção 7), a z ≈ 4. Unidade de tempo do M/M/1 = 60 s.

- [x] **Passo 1: testes.**
  - **M/M/1 com ρ = 0,8:** chegadas exponenciais de média 75 s, serviço exponencial de média 60 s, fila da fonte de 10.000; N = 10, aquecimento 500 min, duração 8.500 min (510.000 s):
    - `wipAverage.mean` em 4 ± 0,6;
    - `leadTimeAverageSec.mean` em 300 ± 45;
    - `busyRatio.mean` da estação em 0,8 ± 0,02.
  - **Little:** na mesma corrida, |L − λW| / L ≤ 0,01, com L = `wipAverage.mean`, λ = `throughputPerHour.mean` / 3600 e W = `leadTimeAverageSec.mean`.
  - **Disponibilidade e A/c:** fonte fixa de 55 s com fila de 1.000 (estação nunca faminta depois da primeira chegada), estação fixa de 60 s com falha exponencial de média 240 min e reparo exponencial de média 15 min; N = 10, aquecimento 100 min, duração 25.100 min:
    - `oee.availability.mean` em 240/255 ± 0,01;
    - `throughputPerHour.mean` em 60 × 240/255 ± 0,6.
  - **Linha em série com tempos fixos:** fonte fixa de 30 s com fila de 10, estações fixas de 40, 60 e 50 s ligadas direto, saída; N = 5, aquecimento 10 min, duração 70 min (janela de 3.600 s, múltiplo de 60):
    - `throughputPerHour` com média 60 e meia-largura 0;
    - gargalo na estação de 60 s;
    - `busyRatio.mean` de 40/60, 1 e 50/60, exatos.
  - **k paralelas:** fonte fixa de 20 s com fila de 10, buffer de 5 com `shortestQueue` para três estações fixas de 90 s, todas para a mesma saída; N = 5, aquecimento 10 min, duração 70 min (3.600 s, múltiplo de 90): `throughputPerHour` com média 120 e meia-largura 0.
  - **Faixas do turno:** o WIP médio passa para (3,5981; 3,9855) e o 2,030 para (1,9443; 2,1157).
- [x] **Passo 2: rodar** `pnpm nx test sim-engine` · Esperado: PASSA, porque o código já existe (tarefas 2 a 4). Um caso que falhe para o trabalho e vai ao usuário com o valor medido: pode ser defeito do motor ou condição do caso (por exemplo, a fila mais curta das k paralelas). As faixas não mudam para fazer passar.
- [x] **Passo 3: tempo.** Medir cada teste sem cobertura; acima de 5 s, parar e levar ao usuário.
- [x] **Passo 4: mutação.** `literature-steady-state.spec.ts` entra em `excludedSpecs`, e o comentário do `stryker.config.mjs` passa a nomear os quatro specs.

**Diferenças na execução (03/12/2026):**
- **Todos passaram de primeira**, como o passo 2 previa. Valores medidos com a semente 42:
  - M/M/1: L = 4,0738 (meia-largura 0,46), W = 306,3 s (32,1), U = 0,7988 (0,010); resíduo de Little 0,12%;
  - disponibilidade: 0,94162 (0,0049), contra 240/255 = 0,94118; vazão 56,496/h, contra 56,471; a estação nunca ficou faminta na janela (fração 0), e a fila de 1.000 perdeu em média 2.743 chegadas por replicação;
  - série: vazão 60 com meia-largura 0, `busyRatio` 2/3, 1 e 5/6 exatos, gargalo `m2`;
  - k paralelas: vazão 120 com meia-largura 0, as três estações ocupadas o tempo todo.
- **Tempo** (sem cobertura): M/M/1 0,65 s e 0,34 s (Little roda a mesma planta de novo), disponibilidade 1,9 s, linhas fixas desprezíveis; spec inteiro em 3,0 s. Nenhum passou de 5 s.
- **Tempo com cobertura:** a disponibilidade levou 6,0 s com `--coverage`, que é como o CI de PR roda (`ci.yml`, `run-many -t test --coverage`). Estimativa: no `ubuntu-latest` pode levar o dobro, ainda longe dos 30 s do `timeout`.
- **Premissa da disponibilidade:** o caso confere também que a estação nunca fica faminta (`starvedRatio.mean` 0), porque a vazão 60 × A só vale assim; sem isso, uma mudança na fonte ou na fila poderia manter a faixa da vazão por acaso.
- **Médias que podem ser `null`:** o `Estimate.mean` é `number | null`; o caso de Little usa a função `requireMean` do próprio spec, que lança erro quando a média falta, em vez de `?? 0`, que esconderia uma média ausente.
- **Nomes:** os casos usam `UC-SIM-002`, como o spec da literatura no turno.
- **`workspace.md`:** fora da lista de arquivos, a lista dos specs fora da mutação passou de três para quatro (doc viva).
- **`sim-engine.md`:** as faixas novas do turno, em "Testes do sub-plano 6a", vieram da tarefa 7 para esta, que muda as faixas no código, para a doc viva não ficar errada entre os dois commits.

**Commit sugerido:** `test(sim-engine): check the steady-state mode against M/M/1, Little, availability and fixed lines`.

---

## Tarefa 7: testes longos no CI noturno e fechamento

**Arquivos:**
- Criar: `libs/sim-engine/vitest.long.config.mts`, `libs/sim-engine/src/modes/literature-steady-state.long.spec.ts`
- Modificar: `libs/sim-engine/vitest.config.mts` (excluir `**/*.long.spec.ts`), `libs/sim-engine/package.json` (alvo `test-long`), `.github/workflows/nightly.yml`, `CLAUDE.md` (tabela "Commands"), `docs/architecture/workspace.md`, `docs/architecture/sim-engine.md`, `docs/plans/2026-11-04-roteiro-motor.md`, `docs/plans/README.md`, este plano

**Interfaces:**
- Produz: o alvo `sim-engine:test-long` (`vitest run --config libs/sim-engine/vitest.long.config.mts`), que roda só os `src/**/*.long.spec.ts`, sem limiar de cobertura.

- [x] **Passo 1: testes.**
  - **M/M/1 precisa:** a planta da tarefa 6, N = 20, aquecimento 500 min, duração 36.500 min (2.190.000 s, abaixo do teto de duração dos testes, 2.592.000 s): `wipAverage.mean` em 4 ± 0,2 e `leadTimeAverageSec.mean` em 300 ± 15.
  - **Cobertura do IC:** a planta da disponibilidade da tarefa 6, sementes de 1 a 200: em pelo menos 177 delas, `oee.availability` tem `mean − halfWidth ≤ 240/255 ≤ mean + halfWidth`. O 177 é estimativa: com a cobertura nominal (0,95), a binomial com 200 fica abaixo de 177 com chance de 7×10⁻⁵ (calculado no planejamento); com a medida na pesquisa (0,953), 3×10⁻⁵. A contagem fica num helper, `countCoveringSeeds(seeds: readonly number[], target: number, estimateOf: (seed: number) => Estimate): number`, em `src/tests/helpers/count-covering-seeds.ts`, com spec próprio (sem lógica no teste, ADR-0009). O tempo do teste é medido no passo 3; se passar de 10 min sem cobertura, o número de sementes vai ao usuário.
- [x] **Passo 2: configuração.**
  - `vitest.config.mts` exclui `**/*.long.spec.ts` (com o `configDefaults.exclude`);
  - `vitest.long.config.mts` define `testTimeout` em 2× o tempo medido do teste mais lento no passo 3, arredondado para cima ao minuto (o padrão de 5 s do Vitest derrubaria os dois);
  - `vitest.long.config.mts` monta o `test` a partir do da base, trocando `include` por `src/**/*.long.spec.ts` e `exclude` por `configDefaults.exclude`, sem `coverage`. Não usa `mergeConfig` para o `exclude`: **palpite a conferir no passo 3**, o `mergeConfig` concatena listas, e o `exclude` da base excluiria os próprios specs longos;
  - `package.json` ganha o alvo `test-long`;
  - `nightly.yml` ganha `- run: pnpm nx run sim-engine:test-long` depois do `test --coverage`.
- [x] **Passo 3: rodar.** `pnpm nx test sim-engine` não lista o spec longo; `pnpm nx run sim-engine:test-long` roda só ele e passa; o *dry run* da mutação (`pnpm exec stryker run libs/sim-engine/stryker.config.mjs --dryRunOnly`) não o lista. Medir o tempo e anotá-lo em `workspace.md`.
- [x] **Passo 4: verificação final.** `pnpm nx run-many -t lint typecheck test`, `pnpm nx test sim-engine --coverage` (90%), `pnpm nx run sim-engine:mutate` (80%, com os sobreviventes novos lidos um a um) e `pnpm exec prettier --check .`.
- [x] **Passo 5: docs.**
  - `CLAUDE.md`, "Commands": a linha `pnpm nx run sim-engine:test-long`;
  - `workspace.md`: o alvo, o padrão `.long.spec.ts` e o passo do noturno;
  - `sim-engine.md`: "Testes do sub-plano 6b" e a mutação (as faixas novas do turno, em "Testes do sub-plano 6a", já entraram na tarefa 6);
  - roteiro: 6b "Concluído";
  - README dos planos e este plano: "Concluído", com as diferenças na execução.

**Diferenças na execução (03/12/2026):**
- **Valores medidos** (sonda temporária, apagada depois): M/M/1 com L = 3,9796 (meia-largura 0,118) e W = 298,4 s (7,9); cobertura do IC da disponibilidade em 193 das 200 sementes (96,5%), com 2 intervalos abaixo de 240/255 e 5 acima.
- **Tempo:** o alvo `test-long` levou 4 min 31 s; o teste mais lento, a cobertura, 265 s, abaixo dos 10 min do passo 1. O `testTimeout` ficou em 9 min (2 × 265 s = 530 s, arredondado para cima ao minuto). Estimativa: o `ubuntu-latest` (4 vCPUs) pode ser mais lento que a máquina do fundador, e a margem acaba se ele for 2,04 vezes mais lento por núcleo. Como o noturno sempre faz checkout da `main`, a medida só sai depois do merge: **passo pós-merge:** disparar o noturno à mão (`workflow_dispatch`) e ler o tempo do teste da cobertura; acima de cerca de 70% dos 9 min, ajustar o `testTimeout` num PR pequeno.
- **Palpite do `mergeConfig` confirmado:** na tarefa 5, a config temporária com `mergeConfig` concatenou o `include` e rodou 544 testes; por isso o `vitest.long.config.mts` monta o `test` à mão.
- **Sem `coverage`:** o config copia o `test` da base inteiro, com o `coverage`, e troca `include`, `exclude` e `testTimeout`. O `coverage` herdado só vale com `--coverage`, que o alvo não passa. Tirá-lo exigiria uma desestruturação com variável sem uso, que o lint recusa, ou copiar campo a campo, que se afastaria da base sem aviso.
- **Ordem no noturno:** o `test-long` roda depois do `mutate`, e não logo depois do `test --coverage`: os passos param na primeira falha, e um estouro do tempo-limite tiraria o sinal da mutação a cada noite. O job continua falhando se o `test-long` falhar.
- **`tsconfig.spec.json`:** fora da lista de arquivos, ganhou o `vitest.long.config.mts` no `include`, como os outros configs, para o typecheck.
- **Plantas repetidas:** o spec longo tem as próprias funções da planta do M/M/1 e da disponibilidade, que recebem o cenário, em vez de compartilhá-las com o spec do PR; um helper compartilhado exigiria spec próprio para duas plantas de teste.
- **Helper `countCoveringSeeds`:** test-first (falhou pela falta do módulo, depois passou). A tabela do spec tem as duas pontas do intervalo exatamente no alvo, um intervalo acima, um abaixo, um sem meia-largura e um sem média.
- **Mutação:** o *dry run* rodou 537 testes (os 535 da tarefa 6 mais os 2 do helper), sem o spec longo. A rodada completa foi interrompida em 03/12/2026 a pedido do usuário (máquina ocupada) e refeita em 04/12/2026: 94,02% em 84 min (estimativa do planejamento: cerca de 10 min a mais que os 79 do 6a; foram 5), com 2 sobreviventes nas linhas do 6b, ambos mensagens de erro do `compile-plant.ts` (equivalentes; ver `sim-engine.md`, "Mutação (sub-plano 6b)"). Rodada pela Stryker direto, o mesmo comando do alvo `mutate`, para o progresso aparecer no terminal.

**Commit sugerido:** `test(sim-engine): run the long steady-state tests in the nightly CI` (e `docs: close sub-plan 6b` para as docs, se o usuário preferir separar).

---

## Revisão

| # | Achado | Fonte | Aceito? | Motivo |
| --- | --- | --- | --- | --- |
| 1 | A RN-SIM-011 já diz "no modo turno"; o plano pedia para conferir | autorrevisão | Sim | Lido em `rules/simulation.md` |
| 2 | Afirmação não verificada de que os sub-planos 7 e 8 não usam o modo continuar | autorrevisão | Sim | Virou passo de conferência no roteiro |
| 3 | Limiar do meta-teste de cobertura calculado só com a cobertura medida | autorrevisão | Sim | Conferido também com 0,95; tempo do teste passa a ser medido |
| 4 | Exemplo do arredondamento do corte com `durationH` = 1,0001 | autorrevisão | Sim | Trocado por `durationH` = 1 e `warmupMin` = 59,995, conferido no Node |
| 5 | O teste do teto não provava que o aquecimento conta (o erro sairia antes do corte) | autorrevisão | Sim | Teto entre os passos de cada parte e a soma |
| 6 | Erro relativo de 10⁻⁹ com área 0 divide por 0 | autorrevisão | Sim | Usa o `relativeError` e a tolerância da propriedade do turno |
| 7 | O `vitest.long.config.mts` com `mergeConfig` herdaria o `exclude` dos specs longos | autorrevisão | Sim | Configuração própria do `test`, conferida no passo 3; *dry run* da mutação |
| 8 | Bloqueio no corte, perdas, defeitos, retrabalho, refugo e várias fontes e estações sem teste na janela | plan-reviewer (erro) | Sim | Conferido em `summarize-replication.ts`: todos são lidos; quatro casos novos na tarefa 3, com a linha do tempo do bloqueio calculada à mão |
| 9 | RN-SIM-020 e os indicadores de `simulation.md` definem o OEE e o lead time sobre o turno T | plan-reviewer (erro) | Sim | Lido nas duas fontes; tarefa 1 passos 1 e 3 |
| 10 | A propriedade LL.2 na janela ainda divide por 0 | plan-reviewer | Sim | `relativeError` é \|a − e\|/\|e\|; tolerância mista |
| 11 | Specs longos sem `testTimeout` | plan-reviewer | Sim | Padrão de 5 s do Vitest; tarefa 7 |
| 12 | Meta-teste de cobertura com lógica no teste | plan-reviewer | Sim | Helper `countCoveringSeeds` com spec |
| 13 | Chance de falso alarme do limiar 178 errada na cobertura nominal | plan-reviewer | Sim | Recalculado: 1,9×10⁻⁴ com 178; limiar passa a 177 (7×10⁻⁵) |
| 14 | O resultado fixo só cobre o turno | plan-reviewer | Sim | Par [turno, regime estável] na entrada `0.2.0` |
| 15 | Frases do `sim-engine.md` que ficam falsas | plan-reviewer | Sim | Conferidas nas linhas 31, 358, 641, 647, 665 e 666; listadas nas tarefas 4 e 7 |
| 16 | Faixa fixa e o "tolerância pelo IC" do ADR-0009 | plan-reviewer | Sim | Decisão técnica nova com a leitura do ADR e a frase de `simulation.md` |
| 17 | Arquivos da pesquisa fora de qualquer commit | plan-reviewer | Não | Já têm um commit próprio de docs, entregue ao usuário antes do plano |
| 18 | Link do ADR-0014 quebrado | plan-reviewer | Sim | O arquivo é `0014-log-e-exp-proprios-no-motor.md` |
| 19 | Ameaça "log muito grande" do ADR-0011 fora da tabela | plan-reviewer | Sim | Linha nova, sem mudança no código |
