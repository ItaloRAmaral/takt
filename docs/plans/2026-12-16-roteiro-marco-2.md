# Roteiro: cena 3D reproduzindo a fábrica de exemplo (marco 2)

| Campo | Valor |
| --- | --- |
| Status | Aprovado (16/12/2026) |
| Data | 16/12/2026 |
| Pedido | "commitado, pode fazer o roteiro do marco 2" (16/12/2026), depois dos casos de uso do marco 2; às perguntas do planejamento e das revisões o usuário respondeu "concordo com as três recomendações" e "aplique todos" |
| Contexto | [Escopo do marco 2](../product/milestones.md#escopo-do-marco-2); [UC-SIM-005](../product/use-cases/uc-sim-005-rodar-planta-e-ver-resultado.md), [UC-SIM-006](../product/use-cases/uc-sim-006-reproduzir-na-cena.md), [UC-I18-001](../product/use-cases/uc-i18-001-escolher-idioma.md); [regras de ajuda](../product/rules/help.md) (RN-HLP-003, 008, 010), [de idioma](../product/rules/i18n.md) e [de simulação](../product/rules/simulation.md); [ADR-0001](../adr/0001-monorepo-nx-e-nomes.md), [ADR-0009](../adr/0009-estrategia-de-testes.md), [ADR-0011](../adr/0011-motor-de-simulacao-e-esquema.md), [ADR-0012](../adr/0012-front-end.md), [ADR-0013](../adr/0013-erros-esperados.md); [pesquisa do front-end](../research/escolhas-tecnicas-do-front-end.md); [`workspace.md`](../architecture/workspace.md), [`sim-engine.md`](../architecture/sim-engine.md), [`code-style.md`](../architecture/code-style.md), seção 9 |

**Objetivo:** o `takt-web-app` abre a fábrica de exemplo em 3D, em português ou inglês, roda as replicações num Web Worker, mostra o resultado com intervalo de confiança e o gargalo destacado, e reproduz a replicação animada com play, pause e velocidade de 1x a 100x: é o mostrável do marco ("a fábrica viva e o gargalo destacado").

**Regras e registros:** UC-SIM-005, UC-SIM-006, UC-I18-001; RN-SIM-001, 002, 003, 007, 008, 009, 011, 012, 017, 020; RN-HLP-003, 008, 010; RN-I18-001 a 004; RN-EDT-001 (posição e rotação na grade); PDR-0007, 0008, 0016, 0018, 0020, 0021, 0024; ADR-0001, 0009, 0010, 0011, 0012, 0013, 0015, 0016.

## Decisões tomadas com o usuário

| Pergunta | Resposta | Data |
| --- | --- | --- |
| Escopo da tela do marco 2 | Rodar, painel de resultados, alertas e reprodução; português e inglês desde a primeira tela; dicas e "Saiba mais" depois ([escopo do marco 2](../product/milestones.md#escopo-do-marco-2)) | 16/12/2026 |
| Assistente de aquecimento | Entra no marco 2, porque o regime estável não roda sem aquecimento | 16/12/2026 |
| Estado salvo do modo continuar | Só na memória da sessão no marco 2 | 16/12/2026 |
| Preferência de idioma antes do login | No navegador; com login (marco 4), a do perfil | 16/12/2026 |
| Achados da revisão dos casos de uso (15) | Todos aplicados, com as recomendações ([escopo do marco 2](../product/milestones.md#escopo-do-marco-2)) | 16/12/2026 |
| Pesquisar as versões da pilha e as convenções de React | Sim, antes do código, com relatório em `docs/research/`; uma troca de pilha vira um ADR que substitui o 0012 | 16/12/2026 |
| De onde vêm os eventos da reprodução | Do log da replicação 0 que o `run` devolve, não do passo a passo. O passo a passo fica para as missões e para reproduzir uma linha travada (marco 3) | 16/12/2026 |
| Publicar a app no marco 2 | Não; o mostrável é o vídeo. Hospedagem, CSP e cabeçalhos são decididos com a API, no marco 4 | 16/12/2026 |
| Quantos Workers | Um só no marco 2, como o valor do "Em aberto" do ADR-0011 ("quantos Workers usar"), sem ADR novo. O motor não tem chamada que rode parte das replicações, e a fábrica de exemplo roda as 30 em cerca de 1 s (estimativa, pelas taxas medidas). O conjunto de Workers volta quando as plantas do usuário (marco 3) deixarem a execução lenta | 16/12/2026 |
| Profundidade da conferência das mensagens do Worker | O tipo e os campos de topo, sem esquema completo do resultado, que vem do motor da própria app e pode chegar a cerca de 100 MB. Sem número de pedido: cada Worker tem no máximo um pedido em curso, e a página ignora mensagens de um Worker que não é o atual | 16/12/2026 |
| Semente e replicações no modo continuar | Mantém o continuar no marco 2 (o aviso de transiente o sugere); nele, a tela fixa a semente da execução anterior e limita as replicações às dela, explicando o motivo. As recusas `SAVED_STATE_SEED_CHANGED` e `SAVED_STATE_TOO_FEW_REPLICATIONS` ficam como reserva, traduzidas | 16/12/2026 |
| Tamanho do marco (estimativa do revisor: 6 a 8,5 semanas, contra o alvo de 4 a 5) | O sub-plano 1 se divide em 1a (pesquisa) e 1b (uma fatia vertical fina); o prazo é reavaliado ao fim do 1b. O gráfico do aquecimento fica (RN-SIM-009) | 16/12/2026 |
| Log em colunas (ADR-0012, item 7) | Fica, por ser decisão aceita e custar cerca de um dia; a nota vai para "Cerimônia observada" | 16/12/2026 |
| Base UI ou React Aria (ADR-0012, "Em aberto") | Base UI, como o item 8 indica, com uma conferência por leitor de tela nos controles reais no sub-plano 4, no lugar do protótipo comparativo; o "Em aberto" fecha pela verificação do `writing-decision-records` | 16/12/2026 |

## Sub-planos

Cada sub-plano entrega código testado e mesclável sozinho e é detalhado no modelo completo só quando os de que depende estiverem aprovados. Em cada um, no mesmo pull request:
- o documento vivo `docs/architecture/takt-web-app.md` (criado no 1b);
- as regras e os casos de uso que ele toca;
- as fontes novas em `references.md`;
- as linhas do glossário cujo código "a definir no plano do marco 2" ele decide;
- para cada "Em aberto" de um registro aceito que ele fecha (ADR-0009: navegadores do Playwright; ADR-0011: quantos Workers; ADR-0012: plugin do Nx, Base UI ou React Aria, exclusões de cobertura da cena), a verificação do `writing-decision-records`: um registro novo quando valem os critérios, ou a decisão no próprio plano, citada no documento vivo.

**Ordem:** 1a, 1b; depois 2 e 3, que podem andar em paralelo; depois 4, 5 e 6.

| # | Sub-plano | Entrega testável | Testes que provam a entrega | Depende de | Regras e registros | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1a | Pesquisa da pilha | Relatório em `docs/research/` com as versões atuais da pilha do ADR-0012 (Vite, React, React Router, R3F e drei, three, Zustand, use-intl, Base UI, Tailwind, ECharts, plugins do Nx) e a compatibilidade entre elas, incluindo o suporte do plugin do Nx ao React Router 8 e o R3F 9 contra o 10; as convenções de React que o marco 2 usa, para a seção 9 do `code-style.md` e o `.claude/rules/web.md`. Um ADR que substitui o 0012 só se a pilha mudar | Não é código: o relatório cita a fonte de cada versão (registro do npm, notas de versão), com a data da consulta | — | ADR-0012 ("Em aberto"); `code-style.md`, seção 9 | Concluído (16/12/2026): [pesquisa](../research/pilha-do-marco-2.md) |
| 1b | A fatia vertical | `apps/takt-web-app` com Vite, React, React Router (`ssr: false`, sem páginas pré-renderizadas), Tailwind e use-intl; o seletor de idioma com a preferência no navegador (UC-I18-001); a planta de exemplo exportada pelo `@takt/plant-schema` e validada ao carregar; um Worker que roda o cenário "Atual" com o motor; um indicador no painel; caixas simples no lugar dos elementos; a reprodução das contagens de peças. Alvos `lint`, `typecheck`, `test` (com os limites de 90% desde já), `build` e `e2e`; regras de fronteira do Nx exercitadas pela app; Playwright no CI | Unitário (TDD, RN-I18-001): idioma inicial pela ordem de `navigator.languages`, com as variantes regionais (`pt-PT` abre em português, `en-GB` em inglês) e português para os outros; preferência guardada e lida; valor guardado inválido ou mexido à mão volta ao idioma do navegador; armazenamento bloqueado também (UC-I18-001, 4a); as mensagens dos dois idiomas têm as mesmas chaves e os plurais têm `=0`. Lint: a app não importa a `takt-core-api`, e o motor não importa React. Ponta a ponta no build de produção (Chromium): abre no idioma do navegador e troca sem recarregar; roda "Atual" e mostra o indicador com o valor que um teste no Node calcula para a mesma entrada (RN-SIM-001: o Vite empacotar o motor no Worker não muda o resultado) | 1a | UC-I18-001; RN-I18-001, RN-SIM-001; ADR-0001, 0009, 0010, 0012 | Concluído (18/12/2026), [plano](2026-12-16-marco-2-fatia-vertical.md). Diferenças decididas com o usuário em 16/12/2026: a reprodução das contagens de peças passou para o 5 (o 1b mostra as peças no fim da primeira replicação, lidas do `finalState`); o painel mostra dois indicadores, a vazão e o WIP médio; o teste de lint "a app não importa a `takt-core-api`" espera a segunda app (marco 4), e o 1b testa "biblioteca compartilhada não importa a app" |
| 2 | A casca do Worker | Engrossa o Worker do 1b: mensagens tipadas como união discriminada, com o tipo e os campos de topo conferidos na fronteira, nos dois sentidos; `run` e `suggestWarmup`; o log da replicação 0 transferido em colunas (*typed arrays*); erros esperados chegam à página como `{ code, details }` e os inesperados como um tipo próprio, sem `code`; cancelar encerra o Worker e cria outro, e a página ignora mensagens de um Worker que não é o atual; a tradução de todo código do motor nos dois idiomas | Unitário: mensagens fora do formato recusadas; mensagem de um Worker antigo ignorada; colunas do log ida e volta iguais ao `LogEvent[]`, para todos os tipos de evento; tradução de `SimulationError` em `{ code, details }` para os três códigos (`INVALID_PLANT`, `SIMULATION_LIMIT_EXCEEDED`, `PLANT_DEADLOCK`) e de um erro sem `code` em erro inesperado; um mapa exaustivo (`satisfies Record<…>`) dá texto nos dois idiomas a cada `SimulationErrorCode`, `RunIssueCode` e teto (`elementCount`, `durationSec`, `eventCount`, `sliceCount`) (RN-I18-004). Ponta a ponta: cancelar no meio deixa a app pronta para rodar de novo | 1b | RN-SIM-001, RN-I18-004; ADR-0011 (itens 1 e 10, riscos), ADR-0012 (item 7, riscos), ADR-0013 | A planejar |
| 3 | A cena parada | A fábrica de exemplo em 3D, parada, no lugar das caixas do 1b: um `InstancedMesh` por tipo de elemento, na posição e rotação da grade; câmera orbital e vista de cima; os nomes em inglês da fábrica de exemplo (planta, zona e cenários) num mapa por `id`, sem copiar a planta; o aviso de navegador sem WebGL2, com o resto da app funcionando; as entradas da cena: projeção do estado, gargalo (com empate e rótulo), ciclo da trava e alertas | Unitário (TDD, RN-EDT-001): posição e rotação de cada elemento a partir da grade; o mapa de nomes em inglês cobre todo nome traduzível da fábrica de exemplo, e a planta com os nomes trocados continua válida e com os mesmos `id`. Cena, pelo estado que desenha (`@react-three/test-renderer`): uma instância por elemento, no lugar certo; o gargalo, o empate, o rótulo "em k de N", o ciclo e os alertas marcados nos elementos certos. Componente: o botão da vista de cima alterna a câmera (UC-SIM-006, passo 6). Ponta a ponta: a fábrica aparece ao abrir; sem WebGL2, o aviso aparece | 1b | UC-SIM-005 (passo 1, \*a), UC-SIM-006 (passos 3 e 6, \*b), UC-I18-001 (passo 3); RN-EDT-001, RN-HLP-010; PDR-0007, 0016, 0018 | A planejar |
| 4 | Rodar e ver o resultado | UC-SIM-005: seletores de cenário e modo, com a explicação de cada modo; ajustes de duração, replicações e semente dentro das faixas do `PLANT_LIMITS` (ADR-0016), com unidade e faixa junto do campo e números no formato do idioma; no continuar, a semente fixa e as replicações limitadas às da execução anterior; a indicação de que o motor está rodando e o botão de cancelar, pelo mouse e pelo teclado; a tela do assistente de aquecimento com o gráfico do corte e a tabela de dados; o painel com o cenário, o modo, a semente, a versão do motor, a pergunta, os indicadores com média, intervalo e "k de N", a nota do lead time, o gargalo e o aviso de transiente; o gargalo destacado na cena, com o rótulo; o continuar da última execução terminada, na memória da sessão; a tradução dos problemas do esquema e do aviso `LONG_TRANSIENT`; a conferência por leitor de tela dos controles da Base UI | Unitário (TDD, RN-SIM-003, 007, 020): montar o cenário da execução a partir dos ajustes, sem mudar a planta, recusando valores fora da faixa e zerando o aquecimento fora do regime estável; "0,5" na interface em português vira 0,5 (RN-I18-003); o continuar usa a última execução terminada, fixa a semente e limita as replicações, e recusa rodar sem execução anterior (2c); o resultado anterior fica até a execução nova terminar, depois de cancelar (4c) e depois de um erro esperado ou inesperado (garantia mínima); rodar de novo com uma execução em curso não começa outra; o gargalo do resultado vira a entrada da cena, com empate e "em k de N"; mapas exaustivos dão texto nos dois idiomas a cada problema do esquema que o cenário ajustado pode ter e ao `LONG_TRANSIENT` (RN-I18-004). Componentes, com resultados e erros montados à mão (TDD, RN-HLP-003 e 008): a explicação de cada modo aparece antes da escolha (passo 2); unidade e faixa junto de cada campo; o painel mostra o cenário, o modo, a semente, a versão, a pergunta, cada indicador e a nota do lead time (RN-SIM-001, 012); o indicador sem valor ou sem intervalo quando k é menor que 2 (RN-SIM-003); o aviso `LONG_TRANSIENT` e o empate do gargalo aparecem sempre; rodar fica bloqueado no regime estável até haver aquecimento (2a); o assistente sem sugestão depois das 10 tentativas, ou parado por um teto, deixa informar o aquecimento (2a, 2b); o gráfico do aquecimento tem a tabela de dados com os números no formato do idioma (ADR-0012, item 10); a linha travada mostra quantas travaram, a primeira e o instante, sem indicadores, e a cena destaca o ciclo (5b, que a fábrica de exemplo não alcança); o erro inesperado mostra a mensagem genérica (\*b); rodar e cancelar pelo teclado. Ponta a ponta: rodar "Atual" no turno e ver o painel, girando a câmera enquanto roda (garantia mínima); regime estável com o assistente; o aquecimento que chega à duração, recusado pelo esquema antes do Worker (4b; o caminho do motor, só por arredondamento, num teste unitário com resultado montado); teto passado (5a, com um ajuste que o passa); sem WebGL2, rodar e ver o painel (\*a) | 2, 3 | UC-SIM-005; RN-SIM-001, 003, 007, 008, 009, 011, 012, 017, 020; RN-HLP-003, 008, 010; RN-I18-003, 004; ADR-0012 (itens 4, 8 a 10), ADR-0015, ADR-0016 | A planejar |
| 5 | A reprodução | UC-SIM-006: o relógio da reprodução sobre as colunas do log; play, pause, velocidade de 1x a 100x e reiniciar, pelo mouse e pelo teclado; a projeção do estado em cada instante e os alertas (fila acima de 80% da capacidade, buffer cheio, bloqueada, sem material, em falha) na cena e no painel; o aviso de que a cena mostra a primeira replicação; o começo no continuar, a partir do `finalState` da replicação 0 da execução anterior; o corte marcado no regime estável | Unitário (funções puras; TDD, RN-SIM-002 e os limiares da RN-HLP-010): a projeção do estado no instante t, montada com os eventos antes de t, é igual à mesma projeção do estado que o `advanceUntil(t)` devolve (UC-SIM-004), nos três cenários da fábrica de exemplo, no continuar (com o estado salvo) e numa planta com esteira só se a cobertura pedir; no fim, a projeção é igual à do `finalState` da replicação 0 (passo 7); cada alerta liga e desliga no instante certo; a velocidade não muda nenhum indicador; com quadros perdidos, o estado desenhado é o do relógio (5a). Componentes: os controles respondem ao teclado; o painel lista os alertas do instante, os mesmos da cena (passo 3); o painel diz que a cena mostra a primeira replicação (passo 4); o relógio marca o corte do aquecimento (2a); trocar o idioma não para nem reinicia a reprodução (UC-I18-001, passo 3). Ponta a ponta, com duração curta (cerca de 600 s, pelo ajuste do passo 3 do UC-SIM-005): play, pausa, 100x até o fim, reiniciar; a fila cresce na estação mais lenta; uma execução nova que termina troca a reprodução, e uma cancelada mantém a anterior (\*a) | 2, 3, 4 | UC-SIM-006; RN-SIM-002, 007, 008; RN-HLP-010; PDR-0008 | A planejar |
| 6 | Fechamento do marco 2 | A história do demo do marco 2 de ponta a ponta; os documentos vivos; o vídeo; a revisão do marco | Ponta a ponta, com duração curta: abrir, rodar "Atual", ver a fila crescer e o gargalo, rodar "M3 mais rápida", rodar "Com falhas" e ver o OEE cair, tudo pelo teclado; trocar o idioma no meio da reprodução e ver que o resultado e a reprodução continuam, e que os números e o relógio mudam de formato. Acessibilidade: os controles têm nome acessível; cor nunca sozinha nos alertas. Revisão da lista de exclusões da cobertura | 1a a 5 | Escopo do marco 2; ADR-0009, ADR-0012 (conformidade) | A planejar |

## Fora deste roteiro

- **Conjunto de Workers e contagem de replicações:** quando as plantas do usuário deixarem a execução lenta (marco 3 em diante); pede uma chamada do motor que rode parte das replicações.
- **Reproduzir uma linha travada:** marco 3, pelo passo a passo, com as plantas do usuário.
- **Medição do tempo de quadro:** a 100x, a fábrica de exemplo dá cerca de 0,3 passo por segundo simulado, ou cerca de 0,5 por quadro a 60 quadros por segundo (estimativa: 8.454 passos em 28.800 s, do `sim-engine.md`); volta no marco 3, com as plantas grandes.
- **Dicas, "Saiba mais", barra de tempo, edição da planta, comparação de cenários, login e publicação:** [escopo do marco 2](../product/milestones.md#escopo-do-marco-2).

## Estratégia de testes do conjunto

- **Níveis** (ADR-0009): unitário para a lógica do estado, da reprodução, do protocolo do Worker e dos idiomas; componente para o painel e os controles; a cena testada pelo estado que desenha, nunca por pixel; Playwright no build de produção para a história do demo, com uma simulação real no Worker.
- **TDD** em toda regra `RN-...` que o roteiro toca (CLAUDE.md), no sub-plano dono do código: RN-I18-001 (1b), RN-I18-003 e 004 (2 e 4), RN-EDT-001 (3), RN-SIM-001, 003, 007, 009, 011, 012, 017 e 020 e RN-HLP-003 e 008 (4), RN-SIM-002 e 008 e RN-HLP-010 (5).
- **Determinismo de ponta a ponta:** o resultado do `run` no Worker do build de produção é igual ao do Node (1b), e a projeção do estado da reprodução no instante t é igual à do passo a passo no mesmo t (5). Assim, a cena não pode mostrar um estado que o motor não produziu (RN-SIM-002, garantia mínima do UC-SIM-006). A igualdade entre motores de navegador já está medida (tetos, no `sim-engine.md`; ADR-0014).
- **Cobertura:** 90% de linhas e de ramos na app desde o 1b, com o CI falhando abaixo disso (ADR-0009). Exclusões só por lista explícita, com o motivo ao lado: os componentes que apenas desenham a cena 3D, a entrada da app e a entrada do Worker, que só liga o `onmessage` a um módulo testado. A mutação não é exigida na app (ADR-0009: motor e domínio da API).
- **Navegadores do Playwright no CI:** o ADR-0009 deixa em aberto quais rodam em cada pull request; o 1b decide e registra no `workspace.md`.

## Interfaces entre sub-planos

Decididas aqui para que cada sub-plano possa ser detalhado sozinho; os nomes exatos e os arquivos ficam no sub-plano dono.

- **Planta de exemplo (dono: 1b):** o `@takt/plant-schema` exporta a planta de exemplo (hoje só lida por caminho relativo); a app a valida uma vez ao carregar e a guarda na fatia do documento. O 3 acrescenta o mapa de nomes em inglês.
- **Protocolo do Worker (dono: 2, a partir do 1b):** pedidos `run` (planta, cenário, estado salvo opcional) e `suggestWarmup` (planta, cenário); respostas `result` (o resultado do `run` sem o log, mais o log em colunas), `warmupSuggestion`, `expectedError` (`{ code, details }`) e `unexpectedError`. A fronteira confere o tipo e os campos de topo. Cancelar não é mensagem: é encerrar o Worker; a página ignora mensagens de um Worker que não é o atual. Os sub-planos 4 e 5 consomem.
- **Onde cada entrada é validada (CLAUDE.md: uma vez, na borda):** a planta e o cenário da execução são validados uma vez, na página, pelo `@takt/plant-schema`. A fronteira do Worker só confere o formato das mensagens. O estado salvo é um valor que o próprio motor produziu na sessão e não tem esquema Zod até o marco 3 (pendência do roteiro do motor).
- **Log em colunas (dono: 2):** uma coluna por campo do `LogEvent`, com a mesma ordem do log: instante; tipo (`arrive`, `lose`, `move`, `start`, `finish`, `fail`, `repair`, `conveyorStop`, `conveyorStart`); peça; elemento do evento (a fonte, a estação ou a esteira, por índice na lista de elementos da planta) ou, no `move`, a origem; destino do `move`; defeito do `finish`. O 5 consome.
- **Projeção do estado (dono: 3; produtor: 5):** o que a cena desenha e o que o teste do 5 compara com o motor: as peças em cada elemento (por `elementId`), o estado de cada estação (`busy`, `blocked`, `starved`, `down`, o `StationStatus` do motor), se cada esteira anda e quantas peças leva, e o instante. Os tempos restantes e os sorteios futuros do `FinalState` (`remainingSec`, `repairRemainingSec`, `nextFailureSec`, `nextArrivalSec`, `partRemainingSec`, `nextEntryInSec`) ficam fora: o log não os tem. A posição de cada peça na esteira também fica fora, para não copiar a cinemática da RN-SIM-016 na app.
- **Entradas da cena (dono: 3; produtores: 4 e 5):** a projeção do estado, o gargalo (`id`, empate com a segunda, rótulo "em k de N", a partir do `BottleneckSummary`), o ciclo da trava e os alertas de cada elemento. O 3 desenha uma projeção vazia; o 4 produz o gargalo e o ciclo; o 5, a projeção e os alertas de cada instante, a partir do log e do estado inicial (vazio, ou o `finalState` da replicação 0 da execução anterior, no continuar).
- **Instante da reprodução (dono: 5):** a projeção mostrada no relógio t é a dos eventos antes de t, como o `advanceUntil(t)`; no fim, a do estado final.
- **Cenário da execução (dono: 4):** a planta com o cenário escolhido ajustado (modo, duração, replicações, semente, aquecimento) numa cópia, validada pelo `@takt/plant-schema` antes de ir ao Worker; a planta original não muda.
- **Fatias do estado** (ADR-0012, item 4: documento, interface, reprodução): documento (a planta de exemplo, só leitura no marco 2; dono 1b); interface (idioma, dono 1b; ajustes da execução, situação, resultado atual e anterior e execução anterior para o continuar, dono 4); reprodução (relógio, velocidade, tocando ou não; dono 5).

## Segurança

| Ameaça (ADR de origem) | Como o roteiro trata | Sub-plano |
| --- | --- | --- |
| XSS (ADR-0012) | Nenhum HTML vindo de dado: nomes da planta e mensagens como texto, pelo React; sem `dangerouslySetInnerHTML`. A CSP vai para o proxy, decidido com a hospedagem no marco 4 (sem publicação no marco 2) | 1b, 4 |
| Segredo no pacote estático (ADR-0012) | Nenhuma variável de ambiente no front no marco 2; o `gitleaks` do pre-commit e o CI continuam valendo | 1b |
| Pré-renderização vazando dado privado (ADR-0012) | Não se aplica no marco 2: nenhuma página é pré-renderizada | — |
| Mensagem malformada vinda do Worker (ADR-0012) | Conferência do tipo e dos campos de topo de toda mensagem na fronteira, nos dois sentidos, com teste das malformadas; mensagem de Worker antigo ignorada | 2 |
| Motor acessando o DOM ou a rede (ADR-0011) | O motor roda no Worker; a regra de fronteira do Nx já proíbe DOM e React no motor, e o 1b testa a regra com a app | 1b, 2 |
| Log de eventos muito grande (ADR-0011) | Só a replicação 0 grava o log, dentro dos tetos padrão; ele vai em colunas transferidas, sem cópia | 2 |
| Dependências pequenas abandonadas (ADR-0012, ADR-0010) | Versões fixadas e conferidas na pesquisa do 1a; código próprio onde as bibliotecas estão paradas (protocolo do Worker, relógio da reprodução); `pnpm audit` no CI | 1a, 1b |
| Rascunho local em computador compartilhado (ADR-0012) | Não se aplica no marco 2: não há rascunho; só a preferência de idioma fica no navegador, sem dado pessoal | 1b |
| Execução que trava a página | O motor no Worker com os tetos padrão; cancelar encerra o Worker | 1b, 2 |

## Riscos e decisões pendentes

| Risco ou pendência | Sub-plano afetado | Como fica |
| --- | --- | --- |
| O marco pode passar do alvo de 4 a 5 semanas (estimativa do revisor: 6 a 8,5) | todos | Prazo reavaliado com o usuário ao fim do 1b, com o tempo real do 1a e do 1b |
| A pilha de 20/10/2026 mudou (R3F 10, React acima de 19.3, suporte do plugin do Nx ao React Router 8, ADR-0012 "Em aberto") | 1a | A pesquisa decide; uma troca vira um ADR que substitui o 0012, antes do código |
| Convenções de React no `code-style.md`, seção 9 ("serão pesquisadas quando o front-end começar") | 1a, 1b | A pesquisa do 1a; a seção 9 e o `.claude/rules/web.md` mudam no pull request do 1b |
| O motor não tem build próprio (`workspace.md`: bibliotecas sem *bundler*) | 1b | O Vite empacota o motor a partir do código-fonte no Worker; o teste de ponta a ponta do 1b prova que o resultado não muda |
| Duas bibliotecas de gráfico (ADR-0012, item 10) | 4 | O marco 2 só precisa do gráfico do aquecimento (ECharts); o Recharts entra quando houver gráfico de indicador |
| Pendência do roteiro do motor "acúmulo dos trechos do passo a passo na cena" | — | Fechada sem código: a reprodução usa o log do `run` (decisão de 16/12/2026); o roteiro do motor registra isso |

## Cerimônia observada

- **Conferência campo a campo do resultado do Worker:** a mitigação do ADR-0012 ("mensagens tipadas e validadas na fronteira") não pede essa profundidade para um resultado do motor da própria app; decidido conferir só o tipo e os campos de topo. Nota para a revisão do fim do marco 4.
- **Log em colunas** (ADR-0012, item 7): o log da fábrica de exemplo tem menos de cerca de 0,75 MB (8.454 passos de 87 B), e as colunas pedem traduzir `id` em índice dos dois lados. Ficam por serem decisão aceita; nota para a revisão do marco 2, com a proposta de um ADR se elas não pagarem o custo.

## Revisão

| # | Achado | Fonte | Aceito? | Motivo |
| --- | --- | --- | --- | --- |
| 1 | O `fingerprintJson` é auxiliar de teste do motor, e o resultado fixo da 0.4.0 é de outra planta | autorrevisão | Sim | Conferido em `src/tests/helpers/` e em `golden-run.spec.ts` |
| 2 | Os três códigos do erro do motor não estavam nomeados | autorrevisão | Sim | Conferido em `simulation-error.ts` |
| 3 | Extensões 2b, 5b e \*b do UC-SIM-005 sem teste | autorrevisão | Sim | Testes de componente no 4 |
| 4 | Extensão \*a do UC-SIM-006 sem teste | autorrevisão | Sim | Teste ponta a ponta no 5 |
| 5 | Quantos Workers, deixado ao marco 2, não decidido | plan-reviewer | Sim | Decidido com o usuário: um |
| 6 | Sem lugar único de validação da planta e das mensagens | plan-reviewer | Sim | "Interfaces"; profundidade decidida com o usuário |
| 7 | Recusas do continuar alcançáveis pela semente e pelas replicações ajustáveis | plan-reviewer | Sim | Decidido com o usuário: semente fixa e replicações limitadas no continuar |
| 8 | Sem teste de que todo código do motor e do esquema tem tradução | plan-reviewer | Sim | Mapas exaustivos no 2 e no 4 |
| 9 | O teste do 5 usava plantas de teste do motor, que a app não importa | plan-reviewer | Sim | Conferido no `package.json` e no lint do motor |
| 10 | Passos e extensões dos casos de uso sem dono ou teste | plan-reviewer | Sim | Testes acrescentados |
| 11 | O estado `idle` não existe no motor, e faltava a esteira | plan-reviewer | Sim | Projeção nos tipos do motor |
| 12 | Pedidos concorrentes e respostas atrasadas | plan-reviewer (sugestão) | Sim | Depois trocado: mensagem de Worker antigo ignorada (achado 26) |
| 13 | Como o teste do 2 roda antes de haver tela | plan-reviewer (sugestão) | Sim | Depois trocado pelo teste de ponta a ponta do 1b (achado 25) |
| 14 | Entradas da cena além do estado dos elementos | plan-reviewer (sugestão) | Sim | "Interfaces" |
| 15 | A verificação dos "Em aberto" fechados só citava Base UI | plan-reviewer (sugestão) | Sim | Parágrafo dos sub-planos |
| 16 | TDD das regras `RN-...` não dito | plan-reviewer (sugestão) | Sim | Estratégia de testes |
| 17 | Faixas pelo `PLANT_LIMITS`; ADR-0010, 0015, 0016 e RN-SIM-017 faltando | plan-reviewer (sugestão) | Sim | Cabeçalho e sub-plano 4 |
| 18 | Qual instante a reprodução mostra | plan-reviewer (sugestão) | Sim | Os eventos antes de t |
| 19 | Meta da medição do tempo de quadro | plan-reviewer (sugestão) | Sim | Depois trocado: medição fora do marco (achado 27) |
| 20 | Entradas de idioma (valor inválido, variantes regionais, ordem) | plan-reviewer (sugestão) | Sim | Testes no 1b |
| 21 | A cópia em inglês duplicava todos os parâmetros por cinco nomes | plan-reviewer (sugestão) | Sim | Mapa de nomes por `id` |
| 22 | Determinismo nos três motores de navegador | plan-reviewer (sugestão) | Sim | Depois trocado (achado 25) |
| 23 | Entrada do Worker na cobertura; log grande na segurança | plan-reviewer (sugestão) | Sim | Estratégia de testes e "Segurança" |
| 24 | O teste da reprodução comparava o estado inteiro, com campos que o log não tem | revisão de viabilidade e de rastreabilidade (pedida pelo usuário) | Sim | Conferido em `replication-result.ts`; projeção nas "Interfaces" |
| 25 | O modo navegador do Vitest não testa o pacote de produção | revisão de viabilidade | Sim | Teste de ponta a ponta no build de produção, no 1b |
| 26 | O número de pedido é cerimônia | revisão de viabilidade | Sim | Um pedido por Worker; mensagem de Worker antigo ignorada |
| 27 | Ponta a ponta a 100x leva cerca de 5 min; medição do tempo de quadro sem objeto | revisão de viabilidade | Sim | Duração curta nos testes; medição fora do marco |
| 28 | Plantas de teste próprias da app | revisão de viabilidade | Sim | Os três cenários da fábrica de exemplo, mais uma esteira se a cobertura pedir |
| 29 | Estado inicial do continuar pelo estado salvo, sem tipo | revisão de viabilidade | Sim | `finalState` da replicação 0 da execução anterior |
| 30 | Sub-plano 1 grande demais; ordem por camadas | revisão de viabilidade | Sim | 1a e 1b, com a fatia vertical |
| 31 | Adiar o continuar para o marco 3 | revisão de viabilidade | Não | O aviso de transiente sugere o continuar, o mesmo motivo que trouxe o assistente ao marco 2 |
| 32 | Trocar o gráfico do aquecimento por tabela | revisão de viabilidade | Não | A RN-SIM-009 exige o gráfico |
| 33 | Origem da planta de exemplo | revisão de rastreabilidade | Sim | Conferido: o esquema exporta só `.`, `./apply-scenario` e `./limits`; o 1b exporta a planta |
| 34 | `INVALID_WARMUP` vem do esquema e do motor | revisão de rastreabilidade | Sim | Conferido em `semantics/scenarios.ts`; testes dos dois caminhos e do aquecimento zerado fora do regime estável |
| 35 | TDD só em três regras | revisão de rastreabilidade | Sim | Todas as regras tocadas, por sub-plano |
| 36 | RN-I18-004 e RN-SIM-001 no sub-plano errado | revisão de rastreabilidade | Sim | Colunas de regras do 2 e do 4 |
| 37 | Tabela de dados do gráfico sem teste | revisão de rastreabilidade | Sim | Teste de componente no 4 |
| 38 | Cobertura de 90% só no 6 | revisão de rastreabilidade | Sim | Desde o 1b |
| 39 | Fatias do estado diferentes do ADR-0012 e sem dono da planta | revisão de rastreabilidade | Sim | Fatias com os nomes do ADR e donos |
| 40 | Colunas do log sem o elemento único e o `lose` | revisão de rastreabilidade | Sim | Conferido no `LogEvent` |
| 41 | Treze passos, garantias e regras sem teste | revisão de rastreabilidade | Sim | Testes acrescentados nos sub-planos donos; o `Estimate` vazio conferido em `estimate.ts` |
| 42 | Formato: sem "Fora deste roteiro" nem "Ordem"; critério da medição; link no `milestones.md` | revisão de rastreabilidade | Sim | Seções acrescentadas; critério "1 e 5"; link |
