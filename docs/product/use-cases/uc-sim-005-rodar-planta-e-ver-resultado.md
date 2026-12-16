# UC-SIM-005: Rodar uma planta e ver o resultado

> **Resumo.** O usuário abre o Takt, encontra a fábrica de exemplo em 3D, escolhe um cenário e um modo, ajusta a execução se quiser, roda as replicações e vê o resultado: os indicadores com intervalo de confiança, o gargalo destacado na cena e os avisos. No marco 2, a planta é sempre a fábrica de exemplo; a partir do marco 3, também a que o usuário monta. O que entra no marco 2 está em [milestones.md](../milestones.md#escopo-do-marco-2).

Atualizado em 16/12/2026 · Marco 2 · Decisões: [PDR-0008](../../pdr/0008-simulacao-com-reproducao.md), [PDR-0018](../../pdr/0018-identidade-visual-e-ux.md), [PDR-0020](../../pdr/0020-modos-de-simulacao-e-aquecimento.md), [PDR-0021](../../pdr/0021-explicacao-em-camadas.md), [PDR-0024](../../pdr/0024-aviso-de-transiente-pela-segunda-metade-do-turno.md), [ADR-0012](../../adr/0012-front-end.md), [ADR-0015](../../adr/0015-cenario-aplicado-e-series-do-motor.md).

| Campo | Valor |
| --- | --- |
| Ator principal | Usuário (aluno ou professor), sem login até o marco 4 |
| Escopo | `takt-web-app`, caixa-preta |
| Nível | Objetivo do usuário |
| Interessados | **Aluno:** ver onde está o gargalo e quanto a linha produz, com números que o professor também obtém (RN-SIM-001). **Professor:** mostrar em aula a diferença entre os modos e a incerteza dos números, usando o teclado no projetor. **Portfólio:** o vídeo do marco 2, "a fábrica viva e o gargalo destacado". |
| Pré-condições | Nenhuma: o Takt abre com a fábrica de exemplo, no idioma do [UC-I18-001](uc-i18-001-escolher-idioma.md). |
| Garantia mínima | Enquanto o motor roda, o usuário consegue girar a câmera e cancelar. Um erro aparece como mensagem traduzida, nunca como tela quebrada, e o resultado anterior, se houver, continua na tela. |
| Garantia de sucesso | O painel de resultados mostra a que execução o resultado pertence (cenário, modo, semente e versão do motor) e a pergunta que ele responde, cada indicador com média, intervalo de confiança e "k de N", o gargalo e os avisos; o gargalo aparece destacado na cena; a replicação animada fica pronta para o [UC-SIM-006](uc-sim-006-reproduzir-na-cena.md). |
| Gatilho | O usuário abre o Takt. |
| Regras e decisões | [RN-SIM-001](../rules/simulation.md), 002, 003, 007, 008, 009, 011, 012, 017 e 020; [RN-HLP-003, 008 e 010](../rules/help.md); [RN-I18-002 e 004](../rules/i18n.md), esta também para os avisos do motor ([códigos](../rules/README.md#códigos-de-erro)); a interface roda o motor pelos [UC-SIM-002](uc-sim-002-executar-simulacao.md) e [UC-SIM-003](uc-sim-003-sugerir-aquecimento.md); o lead time conta só as peças que saíram ([simulation.md](../simulation.md#indicadores-do-mvp); ADR-0015) |

## Cenário principal

1. O usuário abre o Takt. A fábrica de exemplo aparece na cena 3D, parada, com o nome no idioma da interface ([ux-visual.md](../ux-visual.md), "Nunca tela vazia").
2. O usuário escolhe um dos cenários da planta (no exemplo: "Atual", "M3 mais rápida", "Com falhas") e o modo. A interface explica cada modo antes da escolha (RN-SIM-007). O modo escolhido vale para esta execução e não muda a planta.
3. Se quiser, o usuário ajusta a duração, o número de replicações e a semente desta execução, com a unidade e a faixa válida sempre junto do campo (RN-HLP-003). O ajuste não muda a planta.
4. O usuário manda rodar, com o mouse ou o teclado. A interface mostra que o motor está rodando e continua respondendo.
5. O motor termina (UC-SIM-002). O painel de resultados mostra:
   - o cenário, o modo, a semente e a versão do motor, e a pergunta que o resultado responde (RN-SIM-001, RN-SIM-012);
   - vazão, WIP, lead time, utilização e OEE, cada um com média, intervalo de confiança de 95% e "k de N" (RN-SIM-003);
   - que o lead time conta só as peças que saíram na janela medida: as que ficaram na linha no fim não entram, e por isso o número subestima o tempo delas;
   - o gargalo, com em quantas replicações cada estação foi o gargalo e se ele é distinguível da segunda estação (RN-SIM-020).
6. A cena destaca o gargalo do resultado com cor **e** ícone ou contorno, rotulado com em quantas replicações ele foi o gargalo ("gargalo em 21 de 30"). Quando ele não é distinguível da segunda estação, as duas aparecem como empatadas (RN-HLP-008, RN-HLP-010).
7. A replicação animada fica pronta para reproduzir (UC-SIM-006).

## Extensões

- **2a.** O usuário escolhe o modo regime estável: a interface roda o assistente de aquecimento (UC-SIM-003) e mostra a sugestão com o gráfico do corte e o valor de cada indicador (RN-SIM-009), com os textos de "O que o aluno lê" do UC-SIM-003. O usuário aceita ou edita o valor, com a unidade e a faixa junto do campo (RN-HLP-003), e só então pode rodar. Sem sugestão depois das 10 tentativas, o usuário informa o aquecimento. O assistente entra no marco 2 porque o regime estável não roda sem aquecimento e o aviso de transiente sugere esse modo (decisão do usuário, 16/12/2026).
- **2b.** O assistente passa de um teto de segurança (`SIMULATION_LIMIT_EXCEEDED`): a interface diz qual teto e o que reduzir, e o usuário pode informar o aquecimento sem a sugestão.
- **2c.** O usuário escolhe o modo continuar: a execução parte do estado final da última execução terminada desta planta na sessão. No marco 2, esse estado fica só na memória da sessão e se perde ao recarregar a página; o salvar local do marco 3 o torna persistente (decisão do usuário, 16/12/2026). No continuar, a semente é a da execução anterior e as replicações vão no máximo até as dela, porque a continuação é a mesma replicação seguindo em frente (RN-SIM-007); a interface explica isso junto dos campos (decisão do usuário, 16/12/2026). Sem nenhuma execução anterior na sessão, a interface não deixa rodar e explica que o modo continua uma execução anterior.
- **2d.** O usuário troca o cenário, o modo ou um ajuste com um resultado na tela: o resultado anterior continua visível, com o cenário, o modo e a semente a que pertence, até uma execução nova terminar.
- **4a.** O motor recusa o modo continuar (`INVALID_PLANT` com o problema do estado salvo, RN-SIM-007): a interface mostra o motivo traduzido. Na fábrica de exemplo, com a semente e as replicações presas à execução anterior (2c), a recusa possível é `SAVED_STATE_REPAIR_REMOVED`: continuar sob "Atual" uma execução de "Com falhas" que terminou com a M3 em reparo. As recusas da semente e do número de replicações ficam como reserva, também traduzidas.
- **4b.** O aquecimento informado, em segundos inteiros, chega à duração (`INVALID_PLANT` com `INVALID_WARMUP`, RN-SIM-007): a interface pede um aquecimento menor ou uma duração maior.
- **4c.** O usuário cancela a execução: o motor para, e o resultado anterior, se houver, continua na tela.
- **5a.** A execução passa de um teto de segurança (`SIMULATION_LIMIT_EXCEEDED`): o painel diz qual teto foi passado e o que reduzir (replicações ou duração), sem resultado parcial.
- **5b.** A linha trava em alguma replicação (`PLANT_DEADLOCK`, RN-SIM-017): o painel diz em quantas das N replicações ela travou, qual travou primeiro e em que instante, sem indicadores; a cena, parada, destaca os elementos do ciclo dessa replicação. Não há reprodução, porque a execução travada não devolve o log. A fábrica de exemplo, uma linha em série, nunca trava; o caso aparece com as plantas do usuário, no marco 3.
- **5c.** O resultado traz o aviso de transiente longo (RN-SIM-011): o painel mostra o aviso com os dois WIPs e a sugestão dos outros modos, sempre visível (RN-HLP-008).
- **\*a.** O navegador não tem WebGL2: a interface explica que a cena 3D não pode ser mostrada nesse navegador, e rodar e ver o painel de resultados continuam funcionando.
- **\*b.** Um erro inesperado: a interface mostra uma mensagem genérica traduzida, e o usuário pode tentar de novo.

## Em aberto

Nenhuma decisão de produto.
