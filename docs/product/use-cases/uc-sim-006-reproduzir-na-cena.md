# UC-SIM-006: Reproduzir a simulação na cena 3D

> **Resumo.** Depois de rodar, o usuário assiste à replicação animada na cena 3D: as peças chegam, esperam nas filas, são processadas e saem; as máquinas quebram; os alertas de estado aparecem sobre os elementos e no painel. Ele dá play, pausa, muda a velocidade de 1x a 100x e move a câmera. A cena só reproduz o que o motor calculou, e nenhum controle muda um número do resultado.

Atualizado em 16/12/2026 · Marco 2 · Decisões: [PDR-0007](../../pdr/0007-montagem-3d-em-grade.md), [PDR-0008](../../pdr/0008-simulacao-com-reproducao.md), [PDR-0018](../../pdr/0018-identidade-visual-e-ux.md), [PDR-0021](../../pdr/0021-explicacao-em-camadas.md), [ADR-0012](../../adr/0012-front-end.md).

| Campo | Valor |
| --- | --- |
| Ator principal | Usuário (aluno ou professor), sem login até o marco 4 |
| Escopo | `takt-web-app`, caixa-preta |
| Nível | Objetivo do usuário |
| Interessados | **Aluno:** ver a fila crescer na estação mais lenta e ligar a cena aos números do painel. **Professor:** pausar num instante e explicar o que acontece, pelo teclado, em projetor e em computador de laboratório. **Portfólio:** o vídeo do marco 2. |
| Pré-condições | Uma execução terminada com resultado pelo [UC-SIM-005](uc-sim-005-rodar-planta-e-ver-resultado.md), com a replicação animada, a primeira (UC-SIM-002, passo 6). |
| Garantia mínima | Cada quadro desenhado mostra o estado que o motor registrou no instante do relógio exibido: as contagens de peças e o estado de cada elemento. A animação entre dois instantes, como a peça indo de um elemento ao seguinte, é só visual e não muda contagem nem estado. Os indicadores do painel não mudam durante a reprodução (RN-SIM-002). |
| Garantia de sucesso | O usuário viu a replicação animada do começo ao fim, ou até onde quis, na velocidade que escolheu, com os alertas de estado de cada instante. |
| Gatilho | O usuário dá play. |
| Regras e decisões | [RN-SIM-002](../rules/simulation.md) (a cena só reproduz), [RN-SIM-007](../rules/simulation.md) (início no continuar), [RN-SIM-008](../rules/simulation.md) (corte do aquecimento), [RN-HLP-010](../rules/help.md) (alertas de estado); [RN-EDT-001](../rules/editor.md) (grade e rotação, na posição dos elementos); a cena recebe os eventos pelo [UC-SIM-002](uc-sim-002-executar-simulacao.md) ou pelo [UC-SIM-004](uc-sim-004-avancar-ate-instante.md) |

## Cenário principal

1. O usuário dá play, com o mouse ou o teclado. O relógio simulado começa no início da replicação animada, na velocidade 1x: em 0 no turno e no regime estável.
2. A cena mostra, a cada instante, o que o motor registrou: peças chegando à fonte, passando de um elemento ao seguinte, esperando nas filas e nos buffers, sendo processadas e saindo pela expedição ou pelo refugo.
3. Sobre cada elemento, a cena mostra os alertas de estado do instante com cor **e** ícone, sempre visíveis (RN-HLP-010): fila crescendo (acima de 80% da capacidade, o padrão da regra), buffer cheio, estação bloqueada ou sem material, máquina parada por falha. O painel lista os mesmos alertas do instante. No início de um turno, que começa vazio, as estações aparecem sem material até a primeira peça chegar: é o enchimento da linha.
4. O gargalo do resultado continua destacado, e o painel diz que a cena mostra a primeira replicação, cujo gargalo pode ser outro (UC-SIM-005, passo 6).
5. O usuário pausa, retoma e muda a velocidade, de 1x a 100x, com o mouse ou o teclado. A cena acompanha sem perder estados, e o relógio simulado fica visível.
6. A qualquer momento, o usuário gira e aproxima a câmera ou alterna para a vista de cima ([ux-visual.md](../ux-visual.md), "Editor").
7. No fim da replicação, a reprodução para no último instante, com o estado final na cena.

## Extensões

- **1a.** A execução foi no modo continuar: o relógio começa no instante em que a execução anterior parou, e a cena já começa com as peças, filas e reparos do estado final da primeira replicação da execução anterior (RN-SIM-007).
- **2a.** A execução foi no regime estável: a reprodução mostra também o aquecimento, e o relógio marca o instante do corte, a partir do qual os indicadores do painel contam (RN-SIM-008).
- **5a.** A velocidade pedida é mais rápida do que o computador consegue desenhar: a cena desenha menos quadros, e cada quadro desenhado continua mostrando o estado do instante do relógio.
- **7a.** O usuário reinicia a reprodução: o relógio volta ao início, e a cena reproduz de novo os mesmos eventos, sem rodar o motor outra vez (UC-SIM-004, 2a).
- **\*a.** Uma execução nova termina pelo UC-SIM-005: a reprodução em curso para, e a cena passa à replicação animada do novo resultado. Enquanto a execução nova roda, ou se ela for cancelada, a reprodução anterior continua disponível.
- **\*b.** O navegador não tem WebGL2: não há cena para reproduzir, e só o painel de resultados aparece (UC-SIM-005, \*a).

## Em aberto

- **Barra de tempo para pular a um instante.** O PDR-0008 pede play, pause e velocidade; a proposta é deixar a barra de tempo fora do marco 2 ([escopo do marco 2](../milestones.md#escopo-do-marco-2)).
