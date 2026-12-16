# Marcos

> **Resumo.** Sem prazo final e sem cortes: o MVP é construído em seis marcos, e cada um termina em algo mostrável, com revisão e um post no LinkedIn. Os casos de uso de cada marco são escritos no início dele, antes do código.

Atualizado em 16/12/2026 · Decisões: [PDR-0015](../pdr/0015-marcos-mostraveis.md).

## Como cada marco funciona

1. **Início:** escrever os casos de uso do marco e ajustar as regras que ele toca.
2. **Construção:** com testes em todas as etapas.
3. **Fim:** revisão (o que saiu, o que mudou, recalibrar o próximo tempo-alvo) e um post.

## Sequência

| # | Entrega | Mostrável | Status |
| --- | --- | --- | --- |
| 1 | Esquema da planta + motor + testes contra a literatura | Post técnico: "o motor reproduz Factory Physics e M/M/1" | Concluído (16/12/2026); [revisão](#revisão-do-marco-1) |
| 2 | Cena 3D reproduzindo uma planta pronta (play, pause, velocidade) | Vídeo: a fábrica viva e o gargalo destacado | Não iniciado; tempo-alvo de 4 a 5 semanas |
| 3 | Editor 3D em grade, salvar local, importar e exportar JSON | Vídeo: montar uma linha do zero | Não iniciado |
| 4 | API: login, organizações, papéis, planos, RLS, contas demo | Post de arquitetura e segurança, com os ADRs | Não iniciado |
| 5 | Grupos, publicar planta, cenário guiado, "em breve" | Produto usável de ponta a ponta | Não iniciado |
| 6 | Comparação de cenários, polimento visual, vídeo do MVP | Lançamento do MVP | Não iniciado |

**Por que o 3D vem antes do backend:** gera conteúdo visual cedo. O RLS nasce na primeira migração do banco, no marco 4; até lá, nada sai do navegador.

**Estimativa:** de 14 a 18 semanas para uma pessoa, de 2 a 3 semanas por marco. Não medido. O marco 1 levou cerca de 6 semanas.

**Em aberto:** o tempo-alvo dos marcos 3 a 6; o teste de uso com alguém de fora, antes do marco 5.

## Revisão do marco 1

Em 16/12/2026.

- **O que saiu:**
  - o esquema da planta v1 (`@takt/plant-schema`);
  - o motor 0.4.0 (`@takt/sim-engine`), com os modos turno e regime estável, o continuar, o assistente de aquecimento e o passo a passo;
  - os 12 casos da validação contra a literatura, todos com teste ([relatório](validacao-do-motor.md));
  - os tetos de segurança medidos.

  O [roteiro do motor](../plans/2026-11-04-roteiro-motor.md) fechou os 9 sub-planos.
- **O que mudou** em relação ao plano inicial:
  - o motor usa `log` e `exp` próprios, porque as funções do JavaScript diferem entre navegadores ([ADR-0014](../adr/0014-log-e-exp-proprios-no-motor.md));
  - o modelo de fluxo da planta ([PDR-0022](../pdr/0022-modelo-de-fluxo-da-planta.md));
  - o aviso de utilização do gargalo no turno virou o aviso de transiente longo, pelo MSER-5 ([PDR-0023](../pdr/0023-aviso-de-transiente-longo-no-turno.md), [PDR-0024](../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md));
  - os tetos por chamada, com os limites do esquema no motor ([ADR-0016](../adr/0016-limites-do-esquema-no-motor.md));
  - a pendência das plantas grandes, que estouram o teto de eventos antes do tempo-limite.
- **Tempo:** de 03/11 a 16/12/2026, cerca de 6 semanas, contra 2 a 3 estimadas.
- **Próximo tempo-alvo:** de 4 a 5 semanas para o marco 2 (decisão do usuário, 16/12/2026).
- **Post:** o rascunho saiu da [validação do motor](validacao-do-motor.md); a publicação é do usuário.
