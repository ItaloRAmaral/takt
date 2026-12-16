# Regras de negócio

> **Resumo.** Regras exatas e testáveis do Takt, com ID estável (`RN-<DOMÍNIO>-NNN`). Cada regra nasce de um PDR e aparece no nome dos testes que a verificam. Os casos de uso citam as regras; não as reescrevem.

Atualizado em 16/12/2026.

## Formato

```markdown
### RN-XXX-000: Título curto

- **Enunciado:** a regra, exata e testável.
- **Origem:** PDR que a gerou.
- **Exemplo:** um caso concreto.
- **Quando violada:** o que o sistema faz e o código de erro.
- **Em aberto:** (opcional) detalhe ainda não decidido.
```

## Convenções

- **ID estável.** Um ID nunca é reutilizado. Uma regra removida fica marcada como *revogada*, com o motivo.
- **Rastreabilidade.** PDR → regra → caso de uso → teste. O nome do teste começa pelo ID: `RN-JSN-003: learner cannot export another user's plant`.
- **Uma regra muda, o PDR não.** Uma mudança de intenção pede um PDR novo; um ajuste de detalhe atualiza só a regra e a data do arquivo.

## Códigos de erro

A API devolve códigos, nunca frases ([RN-I18-004](i18n.md)). Os nomes ficam em inglês porque são código.

| Código | Quando | HTTP |
| --- | --- | --- |
| `NOT_FOUND` | O recurso não existe **ou** o usuário não tem associação com a organização | 404 |
| `FORBIDDEN` | O papel não permite a ação | 403 |
| `PLAN_LIMIT` | A ação ultrapassaria um limite do plano | 403 |
| `PLAN_FEATURE_UNAVAILABLE` | A área ou o módulo não está no plano | 403 |
| `AGE_REQUIREMENT_NOT_MET` | Cadastro sem a declaração de maioridade | 422 |
| `CONFIRMATION_REQUIRED` | Ação sensível enviada sem confirmação explícita | 422 |
| `INVALID_PLANT_FILE` | JSON importado fora do formato; acompanha a lista de erros | 422 |
| `UNSUPPORTED_SCHEMA_VERSION` | JSON de uma versão mais nova que a do sistema | 422 |
| `FILE_TOO_LARGE` | Arquivo importado acima do limite | 413 |
| `INVALID_PLANT` | A planta não pode rodar; acompanha os erros por elemento | 422 |
| `VALIDATION_ERROR` | Corpo, parâmetros ou *query* fora do formato; acompanha a lista `{ path, code }` | 422 |
| `INVALID_GROUP_CODE` | Código de grupo inexistente ou desativado | 404 |
| `SIMULATION_LIMIT_EXCEEDED` | A execução passou de um teto de segurança (elementos, duração, eventos ou fatias); acompanha `{ limit, replication }`, em que `replication` é o número da replicação que passou da parte dela no teto de eventos, para reproduzi-la, ou vazio nos tetos verificados antes de rodar (elementos, duração, fatias). A execução para na hora e não devolve resultado parcial; o teto vence uma linha travada numa replicação anterior | 422 |
| `PLANT_DEADLOCK` | A linha travou numa replicação: peças bloqueadas esperam umas pelas outras em ciclo ([RN-SIM-017](simulation.md)); todas as replicações rodam, e o erro acompanha `{ deadlockedCount, replicationCount, first: { replication, tSec, elementIds } }`: quantas travaram, de quantas, e o ciclo e o instante da primeira que travou (a de menor número). Não traz indicadores nem log | 422 |

## Avisos do resultado

Um aviso não impede o resultado: acompanha-o, com um código que a interface traduz ([RN-I18-004](i18n.md)).

| Código | Quando | Acompanha |
| --- | --- | --- |
| `LONG_TRANSIENT` | Modo turno em que o WIP médio do turno fica mais de 10% abaixo do da segunda metade, com o intervalo de confiança da diferença acima de 0 ([RN-SIM-011](simulation.md)) | `{ wipAverage, secondHalfWipAverage }`: o WIP médio do turno e o da segunda metade, médios entre as replicações |

## Códigos de problema da planta

Cada problema de uma planta inválida é `{ elementId?, path, code }` ([ADR-0008](../../adr/0008-validacao-de-dados.md), item 12), devolvido dentro de `INVALID_PLANT` ou `INVALID_PLANT_FILE`. A semântica só é verificada quando a forma passa ([UC-SIM-001](../use-cases/uc-sim-001-validar-planta.md)).

| Código | Quando | Nível |
| --- | --- | --- |
| `REQUIRED` | Campo obrigatório ausente | Forma |
| `INVALID_TYPE` | Tipo errado (texto onde se espera número, número não finito) | Forma |
| `INVALID_VALUE` | Valor fora dos aceitos (tipo de elemento, distribuição, rotação, modo, versão) | Forma |
| `INVALID_FORMAT` | ID fora do padrão (1 a 64 letras ASCII, dígitos, `_` ou `-`) | Forma |
| `OUT_OF_RANGE` | Número abaixo do piso ou acima do teto, ou fracionário onde se espera inteiro | Forma |
| `TOO_MANY_ITEMS` | Lista acima do limite ou texto acima do comprimento | Forma |
| `TOO_FEW_ITEMS` | Lista abaixo do mínimo ou texto vazio | Forma |
| `UNKNOWN_FIELD` | Campo desconhecido | Forma |
| `UNSUPPORTED_SCHEMA_VERSION` | Versão mais nova que a do sistema | Versão |
| `DUPLICATE_ID` | ID repetido no documento | Planta |
| `UNKNOWN_REFERENCE` | Referência a ID que não existe | Planta |
| `INVALID_RANGE` | Distribuição incoerente (mínimo, moda e máximo) | Planta |
| `NO_SOURCE`, `NO_EXIT` | Sem fonte, ou sem expedição nem refugo ([RN-EDT-004](editor.md)) | Planta |
| `INVALID_CONNECTION` | Conexão para o próprio elemento, repetida, chegando a uma fonte ou saindo de uma saída | Planta |
| `UNREACHABLE_ELEMENT` | Elemento solto ([RN-EDT-004](editor.md)) | Planta |
| `OUT_OF_GRID`, `OVERLAP` | Fora da grade ou sobreposto ([RN-EDT-001](editor.md)) | Planta |
| `ROUTING_REQUIRED` | Vários destinos sem regra ([RN-SIM-004](simulation.md)) | Planta |
| `ROUTING_MISMATCH` | Regra que não cobre exatamente as conexões de saída | Planta |
| `PERCENTAGES_NOT_100` | Percentuais que não somam 100 ([RN-SIM-005](simulation.md)) | Planta |
| `QUALITY_ROUTING_REQUIRED` | Estação com defeitos sem regra por qualidade ([RN-SIM-004](simulation.md)) | Planta |
| `INVALID_ROUTING_RULE` | Regra que o elemento não pode ter, ou destino de tipo errado ([RN-SIM-006](simulation.md)) | Planta |
| `OVERRIDE_NOT_APPLICABLE`, `DUPLICATE_OVERRIDE` | Sobreposição para elemento ou parâmetro que não existe, ou repetida | Cenário |
| `INVALID_WARMUP` | Aquecimento fora do regime estável, ou maior ou igual à duração; o motor também o detecta ao executar, quando o aquecimento em segundos inteiros chega à duração ([RN-SIM-007](simulation.md)) | Cenário |
| `MISSING_WARMUP` | Regime estável sem aquecimento informado; só o motor detecta, ao executar ([RN-SIM-007](simulation.md)) | Execução |
| `EMPTY_TRUNCATION` | Normal truncada sem probabilidade em dupla precisão (intervalo longe demais da média); só o motor detecta, ao preparar a execução | Execução |
| `STREAM_COLLISION` | Duas sequências de números aleatórios da execução com o mesmo número; só o motor detecta, ao preparar a execução | Execução |
| `MISSING_SAVED_STATE` | Modo continuar sem estado salvo nas opções da execução; só o motor detecta, ao executar ([RN-SIM-007](simulation.md)) | Execução |
| `SAVED_STATE_ENGINE_CHANGED` | Estado salvo por outra versão do motor; com ele, nenhum outro problema do estado salvo é listado; só o motor detecta, ao executar ([RN-SIM-007](simulation.md)) | Execução |
| `SAVED_STATE_PLANT_CHANGED` | Estado salvo de outra estrutura de planta (elementos, tipos, conexões ou a ordem delas); com ele, nenhum outro problema do estado salvo é listado; só o motor detecta, ao executar ([RN-SIM-007](simulation.md)) | Execução |
| `SAVED_STATE_SEED_CHANGED` | Semente do cenário diferente da semente da execução salva; só o motor detecta, ao executar ([RN-SIM-007](simulation.md)) | Execução |
| `SAVED_STATE_TOO_FEW_REPLICATIONS` | Cenário com mais replicações que as do estado salvo; só o motor detecta, ao executar ([RN-SIM-007](simulation.md)) | Execução |
| `SAVED_STATE_OVER_CAPACITY` | Fila da fonte ou buffer com capacidade abaixo das peças que guardava no estado salvo; só o motor detecta, ao executar ([RN-SIM-007](simulation.md)) | Execução |
| `SAVED_STATE_CONVEYOR_CHANGED` | Esteira com peças no estado salvo cujo comprimento, velocidade ou capacidade mudou; só o motor detecta, ao executar ([RN-SIM-007](simulation.md)) | Execução |
| `SAVED_STATE_REPAIR_REMOVED` | Estação em reparo no estado salvo cujo cenário tira a falha; só o motor detecta, ao executar ([RN-SIM-007](simulation.md)) | Execução |

## Índice

| Arquivo | Domínio | Regras |
| --- | --- | --- |
| [access.md](access.md) | Acesso | `RN-ACE-001` a `006` |
| [plans.md](plans.md) | Planos | `RN-PLA-001` a `006` |
| [groups.md](groups.md) | Grupos | `RN-GRP-001` a `004` |
| [plants.md](plants.md) | Plantas | `RN-PLT-001` a `004` |
| [json.md](json.md) | Importar e exportar JSON | `RN-JSN-001` a `007` |
| [simulation.md](simulation.md) | Simulação | `RN-SIM-001` a `020` |
| [editor.md](editor.md) | Editor 3D | `RN-EDT-001` a `004` |
| [i18n.md](i18n.md) | Idiomas | `RN-I18-001` a `004` |
| [help.md](help.md) | Explicação e ajuda | `RN-HLP-001` a `010` |
