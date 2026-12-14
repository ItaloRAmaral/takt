# Debate, rodada 2: réplica P (engenharia de produção, ensino e produto)

> **Resumo.**
> - **Os três critérios propostos são a mesma estatística.** A "metade" (P), o "déficit de WIP" (S) e o critério D (M) medem ḡ, a diferença entre o WIP médio da segunda metade e o do turno inteiro. Como a média é linear, ḡ na série média é a média dos gᵢ por replicação. O D só acrescenta uma trava: o IC de 95% de ḡ precisa ficar acima de 0. Resta decidir se a trava entra.
> - **Medi isso no motor 0.3.0 e na M/M/1. A trava entra.** Com N = 5, ela leva o alarme falso de até 30% para no máximo 5%. Com N = 30, ela quase não custa poder na família da planta de exemplo (100% → 100%, 80% → 80% e 30% → 25%). Recuo da minha posição da rodada 1 e fico com o **D, na forma de S**: a razão é sobre a segunda metade, o texto mostra o déficit e sugere continuar e regime estável.
> - **Conferi números dos dois:**
>   - o D bilateral de M deu 45% e 87% de poder em ρ = 0,9 e 0,95, contra 44% e 87% de M;
>   - as taxas do déficit de S se repetem no motor, nas sementes 1 a 20.
> - **O WIP é a série certa.** A vazão quase não sente o enchimento: o viés dela na M/M/1 é de no máximo 2% em ρ = 0,9, contra 19% no WIP. Por isso o texto do aviso fala de WIP e lead time, não de vazão.
> - **Ainda em disputa, todas pequenas:**
>   - o que o aviso carrega: os dois WIPs ou uma razão;
>   - se o PDR novo pode ser aceito com as medições do debate, ou se espera a tarefa 4;
>   - o corte inválido na interface.

Revisor P, rodada 2, 10/12/2026. Rótulos como na rodada 1: **[Fato]** (fonte, repositório ou cálculo reprodutível), **[Estimativa]**, **[Palpite]**.

## Como conferi

Todos os scripts estão no scratchpad desta sessão, fora do repositório. O Python roda com `-I`.

- **Motor:** `/tmp/claude-1000/s/200229111343/scratchpad/p2/warnd.measure.ts` é uma cópia reduzida do `warn.measure.ts` de S. Ela chama o `run` direto do código-fonte, como S fez, e grava para cada replicação o WIP médio do turno e o da segunda metade.
  - **Variantes:** `base`, fonte exponencial de 60 s com estações fixas, e fonte exponencial de 60 s e de 75 s com estações exponenciais.
  - **Sementes e N:** sementes 1 a 20, com N = 5 (replicações 0 a 4) e N = 30.
  - **Controle:** o modo continuar depois de 24 h, como em S.
  - **Análise:** `/tmp/claude-1000/s/200229111343/scratchpad/p2/analyze_d.py`.
- **M/M/1:** `/tmp/claude-1000/s/200229111343/scratchpad/p2/mm1x.py`, com o mesmo gerador da minha rodada 1. Ciclo de 60 s, T = 480 min, **500 macrorreplicações**, partida vazia ou estacionária, IC bilateral de 95% com t₀,₉₇₅ (2,776 com N = 5 e 2,045 com N = 30), como no `estimateMean`.
- **As regras:**
  - **pontual (S):** ḡ / s̄ > 10%, em que s̄ é o WIP médio da segunda metade;
  - **D (M):** a regra pontual **e** ḡ − meia-largura > 0.

## Respostas a M

1. **Validade `2d ≤ b − 5` e extensão de ⌊b₀/10⌋:** concordo. São mudanças cosméticas que alinham o plano à fonte, como M e S mostraram.
2. **Linhas de tempos fixos:** concordo com aceitar, documentar e fixar num teste. Adoto a especificação de M para o teste: fonte de 76 s e estação de 50 s, regime de 100 min, vazão e WIP `{ status: 'valid', cutMin: 35 }` na 1ª tentativa.
   - Na rodada 1, eu escrevi "35 min na 2ª tentativa", mas era com n₀ = 480. Com n₀ = 100, b = 20 é par e a primeira tentativa já vale, então o teste não depende da escolha entre `<` e `≤`, nem entre piso e teto **[Fato, cálculo de M e S, conferido na rodada 1]**.
3. **Lead time `noData`:** concordo. A frase de M ("a sugestão pode não cobrir o lead time das primeiras peças") é melhor que o meu palpite da rodada 1 e vai para a RN-SIM-009.
4. **Teste do prefixo, Law 2015 sobre as pilotos e o maior aquecimento ao comparar cenários (AutoSimOA):** concordo com os três. O último é bom para o aluno: a RN-SIM-010 exige o mesmo aquecimento, mas hoje ninguém diz qual.
5. **Resíduo de viés com N = 30 contra 5 pilotos:** concordo com a frase na RN-SIM-009 e na interface.
6. **O critério D: concordo, e recuo da minha objeção.**
   - Na rodada 1, eu disse que o D "exige explicar um intervalo de confiança dentro do aviso". Isso está errado: o IC é só uma trava interna, e o texto mostra apenas os dois WIPs e o déficit. O aluno não precisa ver o IC.
   - **[Fato, cálculo reprodutível]** Confirmo os números de M na M/M/1. Com o D bilateral e N = 30, o poder foi de 45% em ρ = 0,9 e 87% em ρ = 0,95 (M: 44% e 87%), e o alarme falso ficou entre 0% e 2% (M: até 3%). A coluna "D, vazio, N=30" da tabela de M (0,57 e 0,91) é a variante unilateral, como o texto dele diz.
   - O argumento decisivo veio do motor (seção "Respostas a S").
7. **"Com N = 5, o aviso quase nunca aparece":** confirmo, e acho aceitável para o produto.
   - **[Fato, cálculo]** Na M/M/1 vazia com N = 5, o D avisa de 2% a 10% das vezes, mesmo com 44% de viés.
   - **[Fato, motor]** Na `base` com N = 5, ele avisa em 95% das sementes, porque a linha sobrecarregada tem pouca variância entre replicações.
   - **[Fato, repositório]** O que cobre o silêncio é a RN-SIM-012: todo resultado diz o modo e a pergunta que responde, então o turno sempre diz que começa vazio. Um aviso ausente custa menos ao aluno do que um aviso falso **[Palpite]**.

## Respostas a S

1. **"O defeito real do 0,85 é com buffers pequenos":** concordo, e junto com o meu achado da rodada 1.
   - S mostrou que, com buffers de 2, o 0,85 avisa em 100% dos casos um turno com 1% de viés.
   - Eu mostrei que ele avisa linhas balanceadas de tempos fixos sem fila (4 de 126 e 10 de 125 ciclos).
   - A causa é a mesma **[Estimativa]**: a utilização sozinha não diz o tamanho da fila. Ela depende da variabilidade (Kingman, VUT) e do teto que os buffers põem no WIP. O contexto do PDR novo deve dizer isso e corrigir a leitura da planta de exemplo: avisar nos três cenários estava certo. Nesse ponto, S, M e eu concordamos.
2. **O déficit sem trava, e o teste t "se N = 5 incomodar":** a medição mostra que N = 5 incomoda. **[Fato, motor, sementes 1 a 20]** Taxa de aviso (turno / controle sem enchimento):

| Variante | Viés real | Pontual, N=5 | **D, N=5** | Pontual, N=30 | **D, N=30** |
| --- | --- | --- | --- | --- | --- |
| `base` | −14% | 0,95 / 0,00 | **0,95 / 0,00** | 1,00 / 0,00 | **1,00 / 0,00** |
| fonte 60 s, fixas | −10% | 0,45 / **0,30** | **0,10 / 0,05** | 0,30 / 0,05 | **0,25 / 0,00** |
| fonte 60 s, exponenciais | −16% | 0,55 / 0,10 | **0,25 / 0,00** | 0,80 / 0,00 | **0,80 / 0,00** |
| fonte 75 s, exponenciais | −2% | 0,05 / 0,00 | **0,00 / 0,00** | 0,00 / 0,00 | **0,00 / 0,00** |

   - **Conferência dos números de S [Fato]:** a coluna pontual repete a de S nas mesmas sementes. A fonte de 60 s fixa deu 0,45/0,30 com N = 5 e 0,30/0,05 com N = 30, contra 0,50/0,30 e 0,33/0,03 em S, com 40 sementes. A `base` deu 0,95/0,00 e 1,00/0,00, como em S.
   - Na M/M/1 sem viés **[Fato, cálculo]**, o pontual com N = 5 dá alarme falso de 13% a 27%, e o D, de 1% a 2%. Com N = 30, o pontual fica entre 0% e 8%, e o D entre 0% e 2%.
   - **Leitura [Estimativa]:** com N = 30, a trava quase não custa nada no motor, e na M/M/1 custa poder só no caso limítrofe (70% → 45% em ρ = 0,9). Com N = 5, ela elimina o alarme falso, e o aviso pontual vira ruído: avisa 30% das vezes num turno sem enchimento. O custo de código é quase zero, porque o `estimateMean` já existe e devolve meia-largura 0 quando todas as replicações são iguais. Fico com o D.
3. **Linhas de tempos fixos com o D [Estimativa]:** as N replicações são idênticas, então a meia-largura dá 0 e o D vira o pontual. Pela medição de S, isso dá 0 avisos em 250 linhas (déficit máximo de 0,8%), e a planta de exemplo fixa sobrecarregada avisa (15% a 27%). É o comportamento certo nos dois lados.
4. **O denominador:** adoto o de S, a segunda metade. "O WIP do turno ficou 12% abaixo do da segunda metade" se lê como viés relativo a uma linha cheia, que é o que o aviso afirma. A minha forma (segunda metade > 1,1 × turno) difere dela em menos de 1 ponto no limite. Não vale disputa.
5. **"Medir na tarefa 4 antes de aceitar" e pausar a tarefa 4:** concordo em pausar a tarefa 4 e os passos 2 e 3 da tarefa 1 até o PDR novo. Discordo, de leve, em exigir a medição no código antes de aceitar.
   - As medições do debate já cobrem o necessário para decidir: a M/M/1 de M e a minha, as 7 variantes de S, as minhas 4 com o D, a linha de 3 estações de M e as 250 linhas fixas de S.
   - O que falta (turno curto, retrabalho, esteira, a planta de exemplo nos três cenários) vai para o "Em aberto" do PDR e para a tarefa 4, com o resultado mostrado ao usuário antes de virar teste. O PDR-0023 já fazia isso.
6. **Sugerir o modo continuar no texto:** concordo; nós três pedimos o mesmo.
7. **A sugestão do assistente varia com a semente na planta de exemplo (7 de 20 sem sugestão no `m3_faster`):** concordo que isso pede texto, não código. É o mesmo que pedi para a extensão 4b do UC-SIM-003.

## A série: WIP, e o que isso muda no texto

- **[Fato, cálculo]** Na M/M/1 que começa vazia, as saídas do turno são as chegadas menos o que ficou na fila no fim. O viés relativo da vazão fica limitado por L/(λT), com L = ρ/(1 − ρ):
  - 1,0% em ρ = 0,8;
  - 2,1% em ρ = 0,9;
  - 4,2% em ρ = 0,95.

  O viés do WIP médio é de 5%, 19% e 44% (tabela de M e a minha). O WIP é o indicador mais sensível ao enchimento, então é a série certa para o aviso. Avisar pelo WIP é conservador para a vazão.
- **[Estimativa]** O lead time acompanha o WIP pela lei de Little, e as primeiras peças atravessam a linha ainda vazia. Por isso o texto deve dizer "WIP e lead time" e **não** "os números do turno". O texto da minha rodada 1 ("os números ficam abaixo do ritmo de uma linha cheia") sugeria que a vazão também estava errada, o que é falso na linha sobrecarregada.

## Posição final

### Recomendação única para o aviso do turno (PDR novo, "Proposto", que substitui o PDR-0023 inteiro)

| Item | Proposta |
| --- | --- |
| Regra | No modo turno, em cada replicação i, gᵢ = WIP médio da segunda metade − WIP médio do turno. O resultado avisa quando **ḡ > 10% do WIP médio da segunda metade** (média entre as replicações) **e** o IC de 95% de ḡ (`estimateMean`, t bilateral) fica inteiro acima de 0 (ḡ − meia-largura > 0). Exatamente 10% não avisa |
| Série | WIP médio por fatia de 1 min de cada replicação completa. Usa só as fatias inteiras; a segunda metade são as últimas ⌊n/2⌋. Com menos de 2 fatias inteiras, não avisa. Não há mínimo de 100 min, nem MSER-5 no `run` |
| N | Não há mínimo novo: o esquema já exige N ≥ 5. Com N = 5, o aviso só aparece em casos fortes, e isso fica escrito na regra (RN-SIM-012 cobre o resto) |
| Limite | 10%, rotulado como **estimativa**, com a mesma origem do 0,85 (pesquisa da saída das replicações, seção 5). Sem fonte publicada para a regra exata, que é da família de Schruben (1982) e de Goldsman, Schruben e Swain (1994), vistos só pelo resumo. Para ficar exato em binário, o plano pode escrever 10 · ḡ > s̄ **[Estimativa]** |
| Modos | Só no turno; continuar e regime estável nunca avisam |
| Resultado | `LONG_TRANSIENT` com os dois WIPs médios (do turno e da segunda metade), que o aluno confere no gráfico. Os nomes ficam para o plano, pelas regras de nomes |
| Texto (ideia) | "O WIP médio do turno (37,4 peças) ficou 12% abaixo do da segunda metade (42,5). O turno começou vazio e passou parte do tempo enchendo a linha, então o WIP e o lead time do turno ficam abaixo dos de uma linha que já começa cheia. Para um turno típico, que começa com peças na linha, use 'continuar do turno anterior'; para a capacidade de longo prazo, use o regime estável." |
| Contexto do PDR | O MSER T/4 avisa quase igual com e sem viés (M, S e P). A planta de exemplo avisar nos três cenários estava certo (viés de −13% a −32%). O 0,85 erra com buffers pequenos (S) e com linhas fixas balanceadas (P), porque a utilização sozinha não diz o tamanho da fila |
| Em aberto | A tarefa 4 confere a planta de exemplo nos três cenários, um turno curto (100 a 120 min) e uma planta com retrabalho ou esteira, com o controle no modo continuar. O resultado vai ao usuário antes de virar teste |
| Reserva | Se o usuário não quiser decidir agora: um PDR que retira o aviso (o PDR-0023 já não pode ficar, e voltar ao 0,85 também exige registro). A ordem de preferência é D > nenhum aviso > 0,85 > MSER T/4 |

### Mudanças no plano

1. `isValidTruncation` com `2d ≤ b − 5`, e os testes (8, 21) → válido e (9, 21) → inválido.
2. Extensão de ⌊b₀/10⌋ lotes, citando a fonte.
3. O empate no menor d e d até b − 6 deixam de ser palpite (White, Cobb e Spratt 2000; AutoSimOA).
4. Teste na tarefa 3: linha fixa com fonte de 76 s e estação de 50 s, regime de 100 min, vazão e WIP com 35 min na 1ª tentativa. Se o motor der outro número, o caso vai ao usuário.
5. Corrigir a frase "a linha de tempos fixos dá série exatamente constante": isso só vale quando o período divide 300 s.
6. Teste do prefixo: as n₀ primeiras fatias da piloto estendida iguais às da piloto curta (`fullPlant`).
7. Pausar a tarefa 4 e os passos 2 e 3 da tarefa 1 até o PDR novo. Depois, reescrevê-los:
   - sai o `transientWarningsOf` pelo MSER, o `SHIFT_TRANSIENT_WARNING_FRACTION` e o teste de "menos de 100 fatias";
   - entra o critério acima;
   - testes: déficit exatamente em 10% (não avisa), acima (avisa), déficit acima de 10% com IC cruzando 0 (não avisa), menos de 2 fatias inteiras, e continuar e regime estável sem aviso;
   - a conferência do "Em aberto" do PDR novo.

### Mudanças na documentação

8. **RN-SIM-009:**
   - linhas de tempos fixos com ciclo que não divide 5 min: corte espúrio de 20 a 130 min, ou sem sugestão;
   - lead time `noData`: a sugestão pode não cobrir o lead time das primeiras peças;
   - resíduo de viés com N = 30 contra 5 pilotos;
   - ao comparar cenários, usar o maior aquecimento sugerido;
   - citar Law 2015, §9.5.2.
9. **UC-SIM-003, o que o aluno lê:**
   - extensão 4b: o que significa "sem sugestão" e o que fazer, incluindo a planta de exemplo `m3_faster` e a linha sobrecarregada;
   - o corte inválido não é desenhado como corte;
   - "Lead time: sem corte", com o motivo;
   - a sugestão maior que a duração troca "Aceitar" por "aumente a duração";
   - o corte 0 vem explicado;
   - a planta sem variabilidade traz a nota de que o gráfico manda.
10. **RN-SIM-011 e `rules/README.md`:** reescritos pelo PDR novo. O PDR-0023 recebe só a nota "Substituído por PDR-NNNN".

### O que ainda disputo

- **O que o aviso carrega:** os dois WIPs (P) contra `gapRatio` (M) ou `deficitRatio` (S). Prefiro os dois WIPs: o aluno confere os dois no gráfico, e a razão sai deles. É detalhe de plano.
- **Aceitar o PDR novo agora ou só depois da medição no código (S):** prefiro aceitar com as medições do debate e deixar a conferência como "Em aberto", como o PDR-0023 fazia.
- **O corte inválido:** recuo da mudança de tipo da rodada 1. O `cutMin` do inválido fica no motor, útil para os testes e as tentativas. Mantenho que o UC-SIM-003 proíba desenhá-lo como corte. Nem M nem S trataram disso.

## Fontes

- **Debate:** [revisão M](1-revisao-m.md), [revisão S](1-revisao-s.md) e [revisão P](1-revisao-p.md). As fontes externas citadas aqui vêm dessas revisões e das notas da pesquisa. Não as reli nesta rodada.
- **Repositório:**
  - `libs/sim-engine/src/stats/estimate.ts`: `estimateMean`, com meia-largura 0 para valores iguais;
  - `libs/sim-engine/src/stats/series.ts`: fatias e a última mais curta;
  - `libs/plant-schema/src/limits.ts`: `minReplicationCount: 5`, `minDurationH: 1/60`;
  - `docs/product/rules/simulation.md`: RN-SIM-010 a 012;
  - [PDR-0023](../../../../pdr/0023-aviso-de-transiente-longo-no-turno.md) e [plano do sub-plano 7](../../../../plans/2026-12-09-motor-assistente-de-aquecimento.md).
- **Cálculos próprios** (scratchpad temporário, fora do repositório):
  - `/tmp/claude-1000/s/200229111343/scratchpad/p2/warnd.measure.ts` e `/tmp/claude-1000/s/200229111343/scratchpad/p2/analyze_d.py`: o motor 0.3.0;
  - `/tmp/claude-1000/s/200229111343/scratchpad/p2/mm1x.py`: a M/M/1, que usa o `/tmp/claude-1000/s/200229111343/scratchpad/mm1.py` da rodada 1.
