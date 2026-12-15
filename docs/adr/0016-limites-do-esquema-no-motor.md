# ADR-0016: O motor importa os limites do esquema por um caminho próprio

| Campo | Valor |
| --- | --- |
| Status | Proposto |
| Data | 15/12/2026 |
| Relator | Italo |
| Aprovadores | pendente |
| Escopo | `@takt/sim-engine`, `@takt/plant-schema` |

## Contexto

O sub-plano 9 ([plano](../plans/2026-12-15-motor-tetos-e-fechamento.md)) dá valores padrão aos tetos de segurança do motor. Dois desses tetos já existem como limites do esquema, e o texto aceito não deixa o motor ler esses limites.

- **Fato:** o [ADR-0011](0011-motor-de-simulacao-e-esquema.md) põe na sua tabela de ameaças, como mitigação da planta que trava o motor, os "tetos de segurança: número máximo de elementos por planta, duração simulada máxima e número máximo de eventos por execução". O "Em aberto" do mesmo ADR deixa os valores para uma medição no marco 1.
- **Fato:** hoje o motor recebe os tetos em `RunOptions.limits`, um campo obrigatório e sem padrão (`SimulationLimits`, em `libs/sim-engine/src/replication/run-options.ts`). O plano do sub-plano 9 torna o campo opcional, com `DEFAULT_SIMULATION_LIMITS`.
- **Fato:** o esquema já limita as mesmas duas grandezas. Em `PLANT_LIMITS` (`libs/plant-schema/src/limits.ts`), `elementCount` vale 500 e `durationH` vale 720. O [plant-schema.md](../architecture/plant-schema.md) diz que esse arquivo é "a única fonte" desses números. Ele não importa nada.
- **Fato:** o ADR-0011, item 2, diz que "o motor depende só dos tipos do esquema". O [ADR-0015](0015-cenario-aplicado-e-series-do-motor.md), item 1, abriu uma exceção: o `applyScenario`, pelo caminho `@takt/plant-schema/apply-scenario`. A regra de lint `plantSchemaImportPattern` (`libs/sim-engine/eslint.config.mjs`) aceita só esse caminho. Importar `PLANT_LIMITS` pela raiz do pacote carregaria o Zod, pelo mesmo motivo que o ADR-0015 dá.
- **Fato:** o item "Duplicação" do [guia de estilo](../architecture/code-style.md) diz que o conhecimento de negócio fica num só lugar. A seção 3 do guia lista os critérios que permitem quebrar esse item, e nenhum se aplica à cópia dos dois números. O mais próximo, o 4, vale para cópias cujos chamadores podem divergir; aqui os limites do motor e do esquema precisam ser iguais.
- **Estimativa (do plano do sub-plano 9):** o tempo e o tamanho de uma execução são limitados pelos tetos de eventos e de fatias, medidos no sub-plano 9. Os tetos de elementos e de duração não fazem esse papel, e por isso valem o mesmo que os do esquema: dentro do motor, são uma segunda defesa para quem chama o motor sem validar a planta.

## Decisão

1. **O código do motor pode importar `PLANT_LIMITS` do esquema**, por um caminho próprio do pacote, `@takt/plant-schema/limits`, declarado em `exports` e apontando para `limits.ts`. O caminho segue o molde do item 1 do ADR-0015: do pacote principal, o motor continua importando só tipos.
2. **Os padrões do motor para elementos e duração vêm daí:** `elementCount` é `PLANT_LIMITS.elementCount`, e `durationSec` é `PLANT_LIMITS.durationH × 3600`. Os tetos de eventos e de fatias são do motor e vêm da medição.
3. **Os arquivos dos caminhos próprios do esquema só importam tipos.** Hoje são dois: `apply-scenario.ts` e `limits.ts`. O lint do esquema passa a impor isso.

Este ADR **complementa** o ADR-0011, item 2, e o ADR-0015, item 1; não substitui nenhum dos dois.

## Alternativas consideradas

- **Repetir os dois números no motor e conferir com um teste de igualdade:** cumpre o texto aceito sem registro novo, e o teste pegaria uma divergência. Perde porque mantém duas fontes do mesmo limite e quebra o item "Duplicação" sem um critério da seção 3. Além disso, quem mudasse o esquema teria de saber que a mudança quebra um teste do motor.
- **Importar `PLANT_LIMITS` pela raiz do pacote:** uma linha a menos no `package.json`. Perde porque carrega o Zod e todos os esquemas no motor e no Worker, contra o motivo do item 1 do ADR-0015.
- **Sem padrão no motor para elementos e duração:** quem chama passaria esses dois tetos, e o motor só daria padrão aos de eventos e de fatias. Perde porque cada casca (Worker, servidor, testes) repetiria os números, o que é a mesma duplicação em mais lugares.
- **Um pacote novo só com os limites:** separaria os limites do esquema. Perde porque cria um projeto Nx para uma constante, e os limites são do documento da planta, que é o esquema.

## Consequências

**Positivas:**
- Os limites de elementos e de duração ficam num lugar só. O esquema recusa na validação e o motor confere na compilação com os mesmos números.
- O motor continua sem Zod.
- O invariante "o caminho próprio só importa tipos", que o ADR-0015 deixou só para a revisão, passa a ter uma regra de lint.

**Negativas e custos:**
- O motor passa a depender de mais um arquivo do esquema em tempo de execução. Uma mudança em `PLANT_LIMITS.elementCount` ou `durationH` muda o padrão do motor sem mudar o código do motor. **Estimativa:** não muda o resultado de nenhuma planta que roda, porque esses dois tetos só decidem se a execução começa; o tempo e o tamanho continuam guardados pelos tetos de eventos e de fatias, e pelos testes longos do sub-plano 9.
- O `package.json` do esquema ganha mais uma entrada em `exports`, e a regra de lint do motor ganha mais um caminho aceito.
- Cada caminho próprio novo vai precisar de um registro como este. **Palpite:** se aparecer um terceiro, vale decidir uma regra geral para os caminhos próprios do esquema em vez de um registro por caminho.

## Riscos de segurança

A decisão não cria superfície de ataque: muda só de onde vêm dois valores que já existiam. A ameaça da planta desenhada para travar o motor continua tratada pelos tetos de segurança do [ADR-0011](0011-motor-de-simulacao-e-esquema.md), agora com padrão.

## Conformidade

- **Lint do motor**, com casos no teste de conformidade (`libs/sim-engine/src/lint-conformance.spec.ts`):
  - aceita `import { PLANT_LIMITS } from '@takt/plant-schema/limits'` no código do motor;
  - recusa `PLANT_LIMITS` importado da raiz `@takt/plant-schema` no código do motor.
- **Lint do esquema**, com casos no teste de conformidade (`libs/plant-schema/src/lint-conformance.spec.ts`): recusa uma importação de valor em `apply-scenario.ts` e em `limits.ts`, e aceita uma importação só de tipo.
- **Teste do esquema:** o caminho `@takt/plant-schema/limits` exporta `PLANT_LIMITS`, no molde de `apply-scenario-path.spec.ts`.
- **Testes do motor:** o padrão de elementos é igual a `PLANT_LIMITS.elementCount`, e o de duração é igual a `PLANT_LIMITS.durationH × 3600` (plano do sub-plano 9, tarefa 2).

## Relacionados

- [ADR-0011](0011-motor-de-simulacao-e-esquema.md), item 2 e tabela de ameaças; [ADR-0015](0015-cenario-aplicado-e-series-do-motor.md), item 1; [ADR-0008](0008-validacao-de-dados.md) (validação na borda); [ADR-0013](0013-erros-esperados.md) (`SIMULATION_LIMIT_EXCEEDED`).
- [UC-SIM-002](../product/use-cases/uc-sim-002-executar-simulacao.md); [plant-schema.md](../architecture/plant-schema.md); [sim-engine.md](../architecture/sim-engine.md).
- [Plano do sub-plano 9](../plans/2026-12-15-motor-tetos-e-fechamento.md).

## Em aberto

- Uma regra geral para os caminhos próprios do esquema, se aparecer um terceiro.
