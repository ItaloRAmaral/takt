# Planos

> **Resumo.** Planos de implementação: o que vai ser construído, em quais arquivos, com quais testes, quais ameaças são tratadas e quais princípios de estilo são quebrados e por quê. Toda mudança de código ou configuração começa por um plano aprovado: curto, na conversa, para mudanças pequenas e locais; completo, nesta pasta, para o resto. Só texto de documentação, comentários e formatação dispensam plano. Os planos são escritos com a skill `planning-code-changes` (`.claude/skills/planning-code-changes/`).

Atualizado em 16/12/2026.

## Como funciona

- **Para pedir um plano:** envie o pedido **e** os documentos que o definem (caso de uso, regras, seção de `docs/product/`, ADR). Sem eles, o Claude procura os candidatos e pergunta antes de planejar.
- **Testes:** todo plano planeja os testes tanto quanto o código (seção "Plano de testes": nível, nome, dados e metas do ADR-0009).
- **Nome do arquivo:** `AAAA-MM-DD-<nome>.md`. Um pedido grande gera primeiro um **roteiro**, que divide o trabalho em sub-planos; cada sub-plano vira um plano próprio.
- **Status:** **Proposto** (rascunho, editável) → **Aprovado** (pelo fundador; só então o código começa) → **Concluído** (marcado na última tarefa do próprio plano, no mesmo pull request que entrega o código; passa a valer quando ele é mesclado).
- **Guia:** todo plano segue o [guia de estilo](../architecture/code-style.md). Desvio de um princípio de estilo é registrado no plano com as cinco informações da seção 3 do guia. `CLAUDE.md`, ADRs e PDRs aceitos e regras `RN-...` nunca são quebrados por um plano.
- **Revisão:** a autorrevisão roda sempre. O agente `plan-reviewer` (o que falta, inclusive segurança e testes, e como será construído) roda nos planos importantes, com olhar de quem não viu a conversa: roteiros, domínio e regras, segurança, banco e determinismo do motor.

## Planos

| Plano | Status | Data |
| --- | --- | --- |
| [Workspace Nx do marco 1](2026-11-03-workspace-nx.md) | Concluído (PR #1, 04/11/2026) | 03/11/2026 |
| [Roteiro: esquema da planta e motor (marco 1)](2026-11-04-roteiro-motor.md) | Concluído (16/12/2026); todos os sub-planos concluídos | 04/11/2026 |
| [Fundamentos do motor (sub-plano 1)](2026-11-04-motor-fundamentos.md) | Concluído (05/11/2026) | 04/11/2026 |
| [Medição da D4 e `log`/`exp` do motor (sub-plano 2)](2026-11-18-motor-d4-log-exp.md) | Concluído (18/11/2026) | 18/11/2026 |
| [Esquema da planta v1 (sub-plano 3)](2026-11-25-esquema-da-planta-v1.md) | Concluído (25/11/2026) | 25/11/2026 |
| [Núcleo de eventos e linha simples (sub-plano 4)](2026-11-26-motor-nucleo-e-linha-simples.md) | Concluído (26/11/2026) | 26/11/2026 |
| [Falhas, defeitos, esteira, roteamento e retrabalho (sub-plano 5)](2026-11-26-motor-falhas-defeitos-esteira-roteamento.md) | Concluído (30/11/2026) | 26/11/2026 |
| [`run` no modo turno (sub-plano 6a)](2026-12-01-motor-run-no-turno.md) | Concluído (01/12/2026) | 01/12/2026 |
| [`run` no regime estável (sub-plano 6b)](2026-12-02-motor-regime-estavel.md) | Concluído (04/12/2026) | 02/12/2026 |
| [`run` no modo continuar (sub-plano 6c)](2026-12-04-motor-continuar.md) | Concluído (09/12/2026) | 04/12/2026 |
| [Assistente de aquecimento (sub-plano 7)](2026-12-09-motor-assistente-de-aquecimento.md) | Concluído (14/12/2026) | 09/12/2026 |
| [Execução passo a passo (sub-plano 8)](2026-12-14-motor-passo-a-passo.md) | Concluído (15/12/2026) | 14/12/2026 |
| [Tetos medidos e fechamento (sub-plano 9)](2026-12-15-motor-tetos-e-fechamento.md) | Concluído (16/12/2026) | 15/12/2026 |
| [Roteiro: cena 3D reproduzindo a fábrica de exemplo (marco 2)](2026-12-16-roteiro-marco-2.md) | Aprovado | 16/12/2026 |
| [A fatia vertical da `takt-web-app` (sub-plano 1b do marco 2)](2026-12-16-marco-2-fatia-vertical.md) | Concluído (18/12/2026) | 16/12/2026 |

## Medição do revisor

O revisor fica só se achar o que a autorrevisão não acha. Depois de cinco planos revisados, a tabela é resumida para o fundador, que decide se ele continua.

| Plano | Data | Critério | Autorrevisão | Só o revisor (erros / sugestões) | Rejeitados |
| --- | --- | --- | --- | --- | --- |
| [Workspace Nx do marco 1](2026-11-03-workspace-nx.md) | 03/11/2026 | 3 (segurança: segredos, dependências, token do CI) | 4 | 6 / 17 | 1 |
| [Roteiro: esquema da planta e motor](2026-11-04-roteiro-motor.md) | 04/11/2026 | 1 e 5 (roteiro; determinismo do motor) | 5 | 9 / 11 | 0 |
| [Fundamentos do motor](2026-11-04-motor-fundamentos.md) | 04/11/2026 | 5 (determinismo do motor) | 5 | 3 / 8 | 1 |
| [Medição da D4 e `log`/`exp`](2026-11-18-motor-d4-log-exp.md) | 18/11/2026 | 5 (determinismo do motor) | 6 | 5 / 10 | 1 |
| [Esquema da planta v1](2026-11-25-esquema-da-planta-v1.md) | 25/11/2026 | 2 e 3 (regras RN; validação da entrada) | 11 | 5 / 13 | 0 |
| [Núcleo de eventos e linha simples](2026-11-26-motor-nucleo-e-linha-simples.md) | 26/11/2026 | 2 e 5 (regras RN; determinismo do motor) | 7 | 9 / 10 | 0 |
| [Falhas, defeitos, esteira, roteamento e retrabalho](2026-11-26-motor-falhas-defeitos-esteira-roteamento.md) | 26/11/2026 | 2 e 5 (regras RN; determinismo do motor) | 10 | 4 / 7 | 0 |
| [`run` no modo turno](2026-12-01-motor-run-no-turno.md) | 01/12/2026 | 2 e 5 (regras RN; determinismo do motor) | 4 | 2 / 9 | 0 |
| [`run` no regime estável](2026-12-02-motor-regime-estavel.md) | 02/12/2026 | 2 e 5 (regras RN; determinismo do motor) | 7 | 2 / 9 | 1 |
| [`run` no modo continuar](2026-12-04-motor-continuar.md) | 04/12/2026 | 2 e 5 (regras RN; determinismo do motor) | 9 | 4 / 6 | 0 |
| [Assistente de aquecimento](2026-12-09-motor-assistente-de-aquecimento.md) | 09/12/2026 | 2 e 5 (regras RN; determinismo do motor) | 4 | 5 / 6 | 0 |
| [Execução passo a passo](2026-12-14-motor-passo-a-passo.md) | 14/12/2026 | 2 e 5 (regras RN; determinismo do motor) | 3 | 4 / 6 | 0 |
| [Tetos medidos e fechamento](2026-12-15-motor-tetos-e-fechamento.md) | 15/12/2026 | 2 (casos de uso e o erro `SIMULATION_LIMIT_EXCEEDED`) | 5 | 6 / 8 | 0 |
| [Roteiro: cena 3D reproduzindo a fábrica de exemplo (marco 2)](2026-12-16-roteiro-marco-2.md) | 16/12/2026 | 1 e 5 (roteiro; determinismo do motor no navegador) | 4 | 7 / 12 | 0 |
| [A fatia vertical da `takt-web-app` (sub-plano 1b)](2026-12-16-marco-2-fatia-vertical.md) | 16/12/2026 | 2, 3 e 5 (RN-I18-001 e RN-SIM-001, 003, 012; mensagens do Worker e armazenamento; determinismo do motor no navegador) | 4 | 7 / 7 | 0 |
