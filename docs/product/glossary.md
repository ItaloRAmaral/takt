# Glossário

> **Resumo.** Termos do Takt em português, o equivalente em inglês (interface) e o nome usado no código. O código é sempre em inglês; esta tabela é a ponte e a fonte para a internacionalização.

Atualizado em 16/12/2026.

## Produto e acesso

| Português | Inglês (interface) | Código |
| --- | --- | --- |
| Organização | Organization | `organization` |
| Organização pessoal | Personal workspace | `personalOrganization` |
| Associação | Membership | `membership` |
| Papel | Role | `role` |
| Administrador | Admin | `admin` |
| Instrutor | Instructor | `instructor` |
| Aprendiz | Learner | `learner` |
| Analista | Analyst | `analyst` |
| Permissão | Permission | `permission` (`resource:action`) |
| Plano | Plan | `plan` |
| Assinatura | Subscription | `subscription` |
| Grupo | Group | `group` |
| Código do grupo | Join code | `joinCode` |
| Auditoria | Audit log | `auditLog` |
| Capacitar | Train | `training` |
| Analisar | Analyze | `analysis` |
| Missão | Mission | `mission` |

## Planta e simulação

| Português | Inglês (interface) | Código |
| --- | --- | --- |
| Planta | Plant | `plant` |
| Planta didática | Training plant | `kind: "didactic"` |
| Planta real | Real plant | `kind: "real"` |
| Zona (linha) | Zone (line) | `zone` |
| Elemento | Element | `element` |
| Fonte | Source | `production.source` |
| Estação | Station | `production.station` |
| Esteira | Conveyor | `production.conveyor` |
| Buffer (estoque intermediário) | Buffer | `production.buffer` |
| Expedição | Sink | `production.sink` |
| Refugo | Scrap | `production.scrap` |
| Conexão | Connection | `connection` |
| Regra de roteamento | Routing rule | `routing` |
| Por qualidade · por percentual · fila mais curta | By quality · by percentage · shortest queue | `byQuality` · `byPercentage` · `shortestQueue` |
| Retrabalho | Rework | `rework` |
| Peça retrabalhada (contador de retrabalho acima de 0) | Reworked part | `reworkCount` |
| Ocupada · bloqueada · faminta · em reparo (estado da estação) | Busy · blocked · starved · down | `busy` · `blocked` · `starved` · `down` (`StationStatus`) |
| Linha travada | Deadlock | `PLANT_DEADLOCK` (código) |
| Fila da fonte | Source queue | `queueCapacity` (capacidade) |
| Cenário | Scenario | `scenario` |
| Replicação | Replication | `replication` |
| Semente | Seed | `seed` |
| Sequência de números aleatórios | Random stream | `RandomStream` (estado); número da sequência: `streamIndex` |
| Início da sequência | Stream start | `StreamStart` |
| Subsequência (uma por replicação) | Substream | *substream* (só em comentários e docs; no código é a replicação) |
| Chave da sequência | Stream key | `key`, no formato `<id do elemento>:<propósito>` |
| Variabilidade (tempo fixo ou distribuição) | Variability | `Variability` (tipo interno do motor; `kind`) |
| Log de eventos | Event log | `eventLog`; no motor, `log` do resultado da replicação (`LogEvent`) |
| Série por intervalo (fatia de 1 minuto) | Time series (slice) | `series` (`SeriesSlice`) |
| Teto de segurança | Safety limit | `SimulationLimits` (os padrões medidos: `DEFAULT_SIMULATION_LIMITS`); `SIMULATION_LIMIT_EXCEEDED` ao passar |
| Teto de eventos (eventos mais movimentos de peças, da execução inteira) | Event limit | `eventCount` |
| Teto de fatias (replicações vezes fatias de 1 minuto) | Slice limit | `sliceCount` |
| Estado final | Final state | `finalState` |
| Estado salvo (de onde o modo continuar retoma) | Saved state | `savedState` (`SavedState`) |
| Início da execução (T0) | Run start | `startSec` |
| Aquecimento | Warm-up | `warmup` (`warmupMin`) |
| Replicação piloto | Pilot replication | `pilotReplications` |
| Corte (do aquecimento) | Cut | `cut` (`cutMin`) |
| Sugestão de aquecimento | Warm-up suggestion | `WarmupSuggestion` |
| Execução passo a passo | Step run | `StepRun` (`startStepRun`, `step`, `advanceUntil`) |
| Trecho (do passo a passo) | Segment | `StepSegment` |
| Fábrica de exemplo | Example plant | `libs/plant-schema/examples/demo-line.json` |
| Replicação animada (a primeira, com o log completo) | Animated replication | replicação 0 do `run` |
| Cena 3D | 3D scene | `scene` (pasta `app/scene/` da `takt-web-app`; componente `PlantScene`) |
| Reprodução (play, pause, velocidade de 1x a 100x) | Playback | a definir no plano do marco 2 |
| Alerta de estado (sobre o elemento, na cena e no painel) | State alert | a definir no plano do marco 2 |
| Módulo | Module | `module` (`production`, `inventory`, `planning`, `maintenance`, `quality`) |

## Indicadores

| Português | Inglês | Código |
| --- | --- | --- |
| Vazão | Throughput | `throughput` |
| Estoque em processo | WIP | `wip` |
| Lead time | Lead time | `leadTime` |
| Utilização | Utilization | `utilization` |
| OEE (disponibilidade, desempenho, qualidade) | OEE (availability, performance, quality) | `oee` (`availability`, `performance`, `quality`) |
| Fração ativa (processando ou em reparo) | Active fraction | `busyRatio + downRatio` |
| Gargalo | Bottleneck | `bottleneckId` |
| Tempo até a falha (média: MTBF, tempo de funcionamento) | Time to failure (MTBF) | `timeToFailure` |
| Tempo de reparo (média: MTTR) | Repair time (MTTR) | `repairTime` |
| Pedidos não atendidos | Lost arrivals | `lostArrivalCount` |
| Ritmo ideal (tempo de ciclo ideal) | Ideal cycle time | `idealCycleSec` |
| Taxa de defeitos | Defect rate | `defectRate` |
| Intervalo de confiança | Confidence interval | `confidenceInterval` |
