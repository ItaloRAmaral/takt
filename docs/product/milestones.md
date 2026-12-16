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
| 2 | Cena 3D reproduzindo uma planta pronta (play, pause, velocidade) | Vídeo: a fábrica viva e o gargalo destacado | Em andamento: casos de uso escritos, [roteiro](../plans/2026-12-16-roteiro-marco-2.md); tempo-alvo de 4 a 5 semanas |
| 3 | Editor 3D em grade, salvar local, importar e exportar JSON | Vídeo: montar uma linha do zero | Não iniciado |
| 4 | API: login, organizações, papéis, planos, RLS, contas demo | Post de arquitetura e segurança, com os ADRs | Não iniciado |
| 5 | Grupos, publicar planta, cenário guiado, "em breve" | Produto usável de ponta a ponta | Não iniciado |
| 6 | Comparação de cenários, polimento visual, vídeo do MVP | Lançamento do MVP | Não iniciado |

**Por que o 3D vem antes do backend:** gera conteúdo visual cedo. O RLS nasce na primeira migração do banco, no marco 4; até lá, nada sai do navegador.

**Estimativa:** de 14 a 18 semanas para uma pessoa, de 2 a 3 semanas por marco. Não medido. O marco 1 levou cerca de 6 semanas.

**Em aberto:** o tempo-alvo dos marcos 3 a 6; o teste de uso com alguém de fora, antes do marco 5.

## Escopo do marco 2

Decisões do usuário em 16/12/2026, nos casos de uso [UC-SIM-005](use-cases/uc-sim-005-rodar-planta-e-ver-resultado.md), [UC-SIM-006](use-cases/uc-sim-006-reproduzir-na-cena.md) e [UC-I18-001](use-cases/uc-i18-001-escolher-idioma.md).

- **Entra:**
  - abrir a fábrica de exemplo, escolher o cenário e o modo (os três) e ajustar a duração, as replicações e a semente da execução, sem mudar a planta;
  - o assistente de aquecimento, porque o regime estável não roda sem aquecimento;
  - rodar, com a indicação de que o motor está rodando, e cancelar;
  - o painel de resultados, o gargalo destacado e os alertas de estado, na cena e no painel;
  - a reprodução da replicação animada: play, pause, velocidade de 1x a 100x, reiniciar, câmera e teclado;
  - português e inglês desde a primeira tela, com a preferência no navegador até o login;
  - o aviso de navegador sem WebGL2, com o painel funcionando.
- **Fica de fora:**
  - as dicas, o painel "Saiba mais", a explicação em degraus e o botão que desliga a ajuda ([RN-HLP-001 a 007](rules/help.md)); enquanto o botão não existe, o que as RN-HLP-008 e 010 pedem aparece sempre;
  - a barra de tempo para pular a um instante;
  - editar a planta e rodar plantas do usuário, e com elas a linha travada e as plantas grandes (marco 3);
  - a contagem de replicações concluídas, que chega com os Workers em paralelo;
  - a comparação de cenários (marco 6) e o login (marco 4).
- **História do demo** ([mvp-scope.md](mvp-scope.md#história-do-demo-cerca-de-2-minutos)): os passos 1, 2 e 5 ficam cobertos, o 5 pelo cenário "Com falhas"; o 3, só pelo cenário pronto "M3 mais rápida"; o 4 fica para o marco 6, e no marco 2 um resultado substitui o anterior.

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
  - o aviso de utilização do gargalo no turno virou o aviso de transiente longo, pelo WIP da segunda metade do turno ([PDR-0023](../pdr/0023-aviso-de-transiente-longo-no-turno.md), [PDR-0024](../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md));
  - os tetos por chamada, com os limites do esquema no motor ([ADR-0016](../adr/0016-limites-do-esquema-no-motor.md));
  - a pendência das plantas grandes, que estouram o teto de eventos antes do tempo-limite.
- **Tempo:** de 03/11 a 16/12/2026, cerca de 6 semanas, contra 2 a 3 estimadas.
- **Próximo tempo-alvo:** de 4 a 5 semanas para o marco 2 (decisão do usuário, 16/12/2026).
- **Post:** o rascunho saiu da [validação do motor](validacao-do-motor.md); a publicação é do usuário.
