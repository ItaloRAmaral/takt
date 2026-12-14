# Debate do sub-plano 7, rodada 2: réplica S (cético sênior)

> **Resumo.**
> - Rodei no motor 0.3.0 as três regras candidatas a substituir o aviso do PDR-0023, lado a lado, nas mesmas séries: 14 plantas, 100 sementes cada, N = 5 e N = 30. Cada turno tem um controle sem enchimento.
> - **Mudo de posição: fico com a regra de M** (IC de 95% da diferença por replicação acima de 0 **e** diferença acima de 10% da segunda metade), e não com a minha nem com a de P.
>   - **Com N = 5:** a regra sem IC (a minha e a de P) dá de 14% a 31% de alarme falso em quatro plantas com fila. O IC derruba isso para 0% a 4%.
>   - **O IC não cala o aviso onde ele importa:** nos três cenários da planta de exemplo e no turno de 2 h, o aviso continua de 92% a 100% mesmo com N = 5. Ele só fica quieto onde o sinal é ruído.
> - **1,1× (P) e 0,9× (S) quase não diferem:** discordam em 1,7% dos 5.600 casos, sempre na fronteira. A base certa é a segunda metade (S e M), porque é a do viés relativo que calibrou os 10%.
> - **Tarefa 4:** espera um PDR novo; as tarefas 1 a 3 seguem.

Revisor S, rodada 2, 10/12/2026. Rótulos: **[Fato]** (fonte ou cálculo reproduzível), **[Estimativa]** (cálculo meu com método, ou inferência rotulada), **[Palpite]**.

## Como conferi

- **Motor:** `run` da versão 0.3.0, importado do código-fonte (árvore do commit `bdc3aaf`, que só tem mudanças em docs), por um `vitest` com configuração própria no scratchpad:
  - script: `/tmp/claude-1000/s/200229111343/scratchpad/eng2/cmp.measure.ts`;
  - saída: `/tmp/claude-1000/s/200229111343/scratchpad/eng2/cmp_<planta>.json`.
  
  Nada foi gravado no repositório.
- **Desenho:** para cada planta e cada semente de 1 a 100, o script roda três cenários com 30 replicações:
  - o turno, que começa vazio;
  - um turno de 24 h com a mesma semente;
  - o **controle sem enchimento:** o mesmo turno no modo continuar, a partir do estado salvo das 24 h.
  
  Para cada replicação i, o script guarda aᵢ, a média do WIP nas fatias inteiras do turno, e hᵢ, a média nas últimas ⌊n/2⌋. "N = 5" usa as replicações 0 a 4, e "N = 30" usa todas. A média da série média entre replicações é a média dos aᵢ, porque as séries têm o mesmo comprimento.
- **Viés real:** WIP médio do turno contra o do controle, com N = 30.
- **Regras** (`/tmp/claude-1000/s/200229111343/scratchpad/py/rules3.py`; análise em `analyze_cmp.py` e `fixed_rules.py`, com Python `-I`). Sejam ā e h̄ as médias entre as N replicações:
  - **P:** h̄ > 1,1 · ā.
  - **S:** (h̄ − ā)/h̄ > 0,10, o que equivale a h̄ > 1,111 · ā.
  - **M:** gᵢ = hᵢ − aᵢ. Avisa quando ḡ − t₀,₉₇₅;N−1 · s/√N > 0 e ḡ > 0,10 · h̄. O t de 4 e 29 graus é a tabela do `tQuantile975` do motor (2,776 e 2,045).
  - **M1:** igual a M, com t₀,₉₅ unilateral (2,132 e 1,699).
- **Plantas:**
  - a planta de exemplo (`demo-line.json`) nos três cenários: `base`, `m3_faster` e `with_failures`;
  - variantes com fonte exponencial de 60 s ou 75 s, com estações fixas ou exponenciais;
  - buffers e fila da fonte de 2;
  - turnos de 2 h;
  - M/M/1 no motor: fonte exponencial e estação exponencial de 60 s, fila de 10.000, com ρ de 0,8, 0,9 e 0,95.
- **Linhas de tempos fixos:**
  - linha de uma estação de 50 s, com ciclo da fonte de 55 a 180 s, pelo modelo exato que já conferi contra o motor na rodada 1;
  - planta de exemplo com fonte fixa de 57 a 180 s, varrida no motor na rodada 1 (`scan.json`);
  - planta de exemplo com fonte fixa e defeito de 2% (5 replicações, `fixed.json`).

## Resultado lado a lado

Taxa de aviso em 100 sementes, no formato **turno / controle**. Num aviso útil, o turno vem alto quando o viés passa de cerca de 10%, e o controle fica perto de 0.

| Planta | Viés real | 0,85 (motor atual) | N | P (1,1×) | S (0,9×) | M (IC 95%) | M1 (unilateral) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `base` | −14% | 1,00 | 5 | 0,99 / 0,00 | 0,97 / 0,00 | 0,97 / 0,00 | 0,97 / 0,00 |
| | | | 30 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| `m3_faster` | −32% | 1,00 | 5 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| | | | 30 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| `with_failures` | −13% | 1,00 | 5 | 0,95 / 0,00 | 0,92 / 0,00 | 0,92 / 0,00 | 0,92 / 0,00 |
| | | | 30 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| `base`, turno de 2 h | −51% | 1,00 | 5 | 1,00 / 0,00 | 1,00 / 0,00 | 0,97 / 0,00 | 1,00 / 0,00 |
| | | | 30 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| fonte 60 s, estações fixas | −12% | 1,00 | 5 | 0,49 / **0,27** | 0,47 / **0,24** | 0,05 / 0,04 | 0,11 / 0,07 |
| | | | 30 | 0,41 / 0,04 | 0,28 / 0,02 | 0,26 / 0,00 | 0,28 / 0,02 |
| fonte 60 s, estações exponenciais | −17% | 1,00 | 5 | 0,68 / **0,20** | 0,63 / 0,14 | 0,20 / 0,02 | 0,35 / 0,06 |
| | | | 30 | 0,91 / 0,01 | 0,83 / 0,01 | 0,83 / 0,01 | 0,83 / 0,01 |
| fonte 75 s, estações exponenciais, turno de 2 h | −13% | **0,00** | 5 | 0,65 / 0,13 | 0,59 / 0,10 | 0,11 / 0,02 | 0,20 / 0,04 |
| | | | 30 | 0,71 / 0,03 | 0,63 / 0,03 | 0,63 / 0,03 | 0,63 / 0,03 |
| fonte 75 s, estações exponenciais | −3% | 0,00 | 5 | 0,19 / 0,07 | 0,17 / 0,03 | 0,05 / 0,01 | 0,09 / 0,01 |
| | | | 30 | 0,03 / 0,00 | 0,01 / 0,00 | 0,01 / 0,00 | 0,01 / 0,00 |
| fonte 75 s, estações fixas | −0,8% | 0,00 | 5 | 0,03 / 0,03 | 0,02 / 0,02 | 0,00 / 0,00 | 0,02 / 0,00 |
| | | | 30 | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 |
| `base` com buffers de 2 | −1,7% | **1,00** | 5 e 30 | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 |
| fonte 60 s com buffers de 2 | −1,1% | **0,99** | 5 e 30 | ≤ 0,01 / ≤ 0,01 | ≤ 0,01 / ≤ 0,01 | 0,00 / ≤ 0,01 | 0,00 / ≤ 0,01 |
| M/M/1, ρ = 0,8 | −4,7% | 0,00 | 5 | 0,39 / **0,27** | 0,39 / **0,25** | 0,02 / 0,03 | 0,09 / 0,05 |
| | | | 30 | 0,20 / **0,14** | 0,18 / 0,10 | 0,09 / 0,02 | 0,12 / 0,04 |
| M/M/1, ρ = 0,9 | −18% | 1,00 | 5 | 0,60 / **0,31** | 0,59 / **0,29** | 0,01 / 0,00 | 0,09 / 0,00 |
| | | | 30 | 0,70 / **0,13** | 0,65 / 0,09 | 0,41 / 0,04 | 0,53 / 0,06 |
| M/M/1, ρ = 0,95 | −39% | 1,00 | 5 | 0,75 / **0,29** | 0,74 / **0,29** | 0,04 / 0,01 | 0,17 / 0,03 |
| | | | 30 | 0,94 / 0,05 | 0,92 / 0,04 | 0,85 / 0,01 | 0,88 / 0,04 |

**Linhas de tempos fixos** **[Fato, cálculo próprio]:**
- Na linha de uma estação (126 ciclos) e na planta de exemplo com fonte fixa sem fila (124 períodos), as três regras dão **0 avisos**, em turnos de 480 e de 120 min. A maior razão h̄/ā foi de 1,006 a 1,032.
- Na planta de exemplo com fonte fixa e defeito de 2% (N = 5):
  - fonte de 45, 50 e 55 s (sobrecarregada, enche de verdade): as três regras avisam;
  - fonte de 57 a 90 s: nenhuma avisa.
- Numa linha determinística, s = 0 e a regra de M se reduz a "ḡ > 10% de h̄", exatamente como M previu.

**Planta de exemplo com a semente 42 e N = 30, os valores que o aviso carregaria** **[Fato, cálculo próprio]:**

| Cenário | Média do turno → segunda metade | Déficit | ḡ ± meia-largura |
| --- | --- | --- | --- |
| `base` | 36,4 → 42,5 | 14,2% | 6,0 ± 0,8 |
| `m3_faster` | 34,8 → 45,0 | 22,6% | 10,2 ± 1,1 |
| `with_failures` | 37,2 → 42,5 | 12,4% | 5,3 ± 0,9 |

As três regras avisam nos três cenários.

**Limites desta medição:**
- **[Estimativa]** O controle parte de 24 h simuladas desde o vazio. Na M/M/1 com ρ = 0,95, o tempo de relaxação é longo, então o controle pode ainda subir um pouco. Isso infla o alarme falso **contra** as regras, para todas igualmente.
- Com 100 sementes, o erro-padrão de uma taxa perto de 0,15 é de cerca de 3,5 pontos.
- Não testei roteamento, retrabalho nem esteiras.

## Réplica a M

1. **O IC se paga. Admito, e mudo de posição.**
   - Na rodada 1, eu disse "avaliar o teste t se o alarme com N = 5 passar de cerca de 10%". Passou: de 14% a 31% no controle, para P e para S, em quatro plantas com fila (tabela acima). Pelo meu próprio critério, o IC entra.
   - **[Estimativa]** Nessas células, com N = 5, a regra sem IC avisa o turno viesado de 1,5 a 2,5 vezes mais que o controle sem viés (por exemplo, 0,60 contra 0,31 na M/M/1 com ρ = 0,9). Um aviso que discrimina tão pouco ensina o aluno a ignorá-lo.
2. **"Quase silencioso com N = 5" é verdade só onde o sinal é ruído.**
   - **[Fato, cálculo próprio]** Nos três cenários da planta de exemplo e no turno de 2 h, a regra de M avisa de 92% a 100% com N = 5, igual às regras sem IC.
   - Ela cala a M/M/1 e as variantes de estação exponencial com N = 5 (de 1% a 20%), justamente onde as regras sem IC tiram quase cara ou coroa. A frase da rodada 1 de M ("com N = 5, o poder é baixo e o aviso quase nunca aparece") vem só da M/M/1, e deve ser corrigida no PDR: com N = 5, o aviso aparece nos transientes fortes, e só neles.
3. **O custo do IC é baixo, e há precedente no produto.**
   - **[Fato, repositório]** O motor já tem `estimateMean` com `tQuantile975` (`stats/estimate.ts`, `stats/t-quantile.ts`).
   - **[Fato, repositório]** O produto já usa o "intervalo de confiança da diferença pareada" para dizer se o gargalo se distingue da segunda estação ([simulation.md](../../../../product/simulation.md), "Gargalo"; RN-SIM-020). O aluno não encontra um conceito novo.
   - A regra vira `estimateMean(g)` mais uma comparação. São poucas linhas a mais que a da "metade".
4. **Unilateral (M1): não.** Ganha poder na M/M/1 (0,53 contra 0,41 com ρ = 0,9 e N = 30), mas exige uma tabela t₀,₉₅ nova no motor e quase dobra o falso (0,06 contra 0,04). **[Palpite]** Não vale uma tabela nova. Fico com a bilateral, que reusa o que existe.
5. **Onde M perde:** na M/M/1 pura, com N = 30, o poder cai de 0,65 (S) para 0,41 em ρ = 0,9. Aceito.
   - **[Estimativa]** Nas plantas da família da planta de exemplo, que são as de aula, M e S empatam com N = 30 (0,83 e 0,83; 0,63 e 0,63; 1,00 e 1,00).
   - A perda fica nas filas exponenciais puras, onde o aviso perdido aparece na própria largura do IC do WIP do turno.
6. **"Se não houver PDR agora, retirar o aviso":** discordo do "retirar" como ação. Se a tarefa 4 espera, o motor continua no 0,85 da versão 0.3.0 sem trabalho nenhum. O 0,85 acerta a planta de exemplo e erra os buffers pequenos (tabela). Ele é ruim, mas é o que já está publicado, e trocar duas vezes custa mais.

## Réplica a P

1. **1,1× contra 0,9×: diferença irrelevante na prática, mas a base certa não é a de P.**
   - **[Fato, cálculo próprio]** As duas discordam em 95 de 5.600 casos (1,7%), todos com h̄/ā entre 1,100 e 1,111. Só pesa nas células de fronteira, como a fonte de 60 s com estações fixas (0,41 contra 0,28 com N = 30). Nos casos fortes e nos nulos, empatam.
   - **[Estimativa]** O limite de 10% veio do viés relativo à média de **regime** (pesquisa da saída das replicações, seção 5). A segunda metade é o substituto do regime, então (h̄ − ā)/h̄ é a grandeza calibrada, e é a mesma base que M usa (ḡ > 0,10 · h̄). Pela forma de P, o "10%" passa a ser relativo à média enviesada.
   - **[Fato]** Em código, os dois limites dispensam divisão: `10 × (h − a) > h` ou `h > 1.1 × a`.
2. **"Falso ≤ 10% com N = 30 nas filas sem viés":** no motor, deu 13% a 14% na M/M/1 com ρ de 0,8 e 0,9 (forma de P). É compatível no limite, a cerca de 1 erro-padrão. Com N = 5, P mesmo mediu de 16% a 33%, e eu medi de 20% a 31%.
   - **[Palpite]** "Aceitável, porque com 5 replicações tudo já vem ruidoso" não convence. O resto do resultado com N = 5 vem **com** IC largo, que mostra o ruído. O aviso sem IC afirma uma causa ("o enchimento puxou o turno para baixo") sem mostrar incerteza nenhuma.
3. **"O aviso nunca contradiz o gráfico":** com o IC, continua valendo. A regra de M só avisa quando o déficit passa de 10%, que é visível na série média. Ela apenas se cala em parte dos casos em que o gráfico sobe pelo ruído. Silêncio não contradiz o gráfico. O texto do aviso continua com os dois WIPs, como P quer.
4. **"Explicar um IC dentro do aviso":** desnecessário. O aviso só aparece quando a diferença já é distinguível. O texto não precisa citar o IC, assim como o gargalo só diz "distinguível".
5. **Concordo com P em:**
   - avisar nos três cenários da planta de exemplo é o certo, e o contexto do PDR-0023 deve ser corrigido no PDR novo;
   - o texto do aviso sugere o modo continuar **e** o regime estável;
   - sem mínimo de 100 min: o turno de 2 h avisa corretamente (−13% e −51%), onde o 0,85 se calou (0,00 na fonte de 75 s com estações exponenciais);
   - `IndicatorCut` inválido sem `cutMin`. Mudo minha posição da rodada 1 ("perde o objeto"). O campo também existe no assistente, onde o número de um corte inválido não tem significado (AutoSimOA: inválido = dados insuficientes). **[Estimativa]** Tirar um campo de um contrato publicado é quebra, e acrescentar depois não é. Então é mais barato tirar agora.
6. **Discordo de P em:**
   - **Detector de "planta sem variabilidade" na interface:** é exagero para o marco 1. A documentação basta.
   - **Os textos exatos da interface no UC-SIM-003 agora:** registrar os casos (inválido não é desenhado; `null`; `noData`; sugestão maior que a duração) em uma linha cada basta. Os textos ficam para o marco 2, que tem a interface para testá-los.
   - **A dica de 4× a 10× o aquecimento:** é do marco 2.

## As três perguntas

1. **Falso e poder, lado a lado:** tabela acima.
   - Com N = 30, M tem falso de no máximo 4% (todas as plantas), contra até 14% de P e 10% de S.
   - Com N = 5, M tem falso de no máximo 4%, contra até 31% de P e 29% de S.
   - O poder é igual nos transientes fortes: planta de exemplo, turno de 2 h e buffers de 10 sobrecarregados.
   - M perde poder nas filas exponenciais na fronteira.
   - As três dão zero nas linhas de tempos fixos.
2. **1,1× contra 0,9×:** na prática, iguais (1,7% de discordância). Escolho a base da segunda metade pelo significado, não pelo número.
3. **O IC se justifica?** Sim. Ele não cala o aviso nos casos de aula com transiente forte, mesmo com N = 5. Ele cala o ruído, que era o defeito do PDR-0023 que nós três apontamos. Custa uma chamada a uma função existente.

## Posição final

### O aviso do turno: uma recomendação

**PDR novo, "Proposto", que substitui o PDR-0023** (aceito, então não se edita):
- **Modo:** só no turno.
- **Série:** o WIP médio por fatia de 1 min de **cada replicação completa**, só nas fatias inteiras. Sendo n o número delas, a segunda metade são as últimas ⌊n/2⌋. Com n < 2, não avisa. N ≥ 5 já vem do esquema.
- **Por replicação:** aᵢ = média das n fatias; hᵢ = média da segunda metade; gᵢ = hᵢ − aᵢ.
- **Regra:** `estimateMean(g)` dá ḡ e a meia-largura de 95% (t de Student, N − 1 graus). Avisa quando **ḡ − meia-largura > 0 e 10 · ḡ > h̄**, sem divisão.
- **Limite:** 10%, rotulado como **estimativa**, com a mesma origem do 0,85 (pesquisa da saída das replicações, seção 5). Nenhuma fonte publica essa regra exata. A família é a dos testes que comparam partes da corrida (Goldsman, Schruben e Swain 1994, visto só pelo resumo).
- **O que o resultado carrega:** `{ code: 'LONG_TRANSIENT', shiftWipAverage, secondHalfWipAverage }`, ou seja, ā e h̄, os dois números que o aluno confere no gráfico. Sem o IC e sem `cutMin`. Os nomes ficam com o usuário.
- **Texto:** mostra os dois WIPs e o déficit, e sugere continuar (turno típico) e regime estável (capacidade de longo prazo).
- **Consequências escritas:**
  - com N = 5, só transientes fortes avisam;
  - o aviso pode mudar com a semente na fronteira;
  - quando o enchimento passa da metade, a regra subestima o viés, mas ainda avisa (`m3_faster`, turno de 2 h).
- **Sai:** o MSER-5 do `run`, o mínimo de 100 min, `SHIFT_TRANSIENT_WARNING_FRACTION` e `cutMin` no aviso.
- **Contexto corrigido:** avisar nos três cenários da planta de exemplo estava certo.

### Sequência

- As tarefas 2 e 3 seguem. Da tarefa 1, seguem os passos 1, 5 e 6.
- **Esperam o PDR novo:**
  - os passos 2 e 3 da tarefa 1 (RN-SIM-011 e o código do aviso);
  - o parágrafo "Aviso" do passo 4;
  - a tarefa 4 inteira.
- **[Estimativa] Lacuna de interface:** a tarefa 4 hoje carrega a subida para 0.4.0 e o golden com `suggestWarmup`. Se ela esperar, essas duas coisas vão para o fim da tarefa 3, ou o sub-plano só fecha depois do PDR. O plano precisa dizer qual.

### Mudanças no plano

| # | Mudança | Classificação |
| --- | --- | --- |
| 1 | PDR novo com a regra acima; a tarefa 4 reescrita com uma função pura sobre as séries por replicação. Testes: degrau → avisa; constante → não; ruído com IC cruzando 0 → não; exatamente 10% → não; n < 2 → não; continuar e regime → não. Antes de fixar o esperado da planta de exemplo, medição com N = 5 e 30 contra o controle no modo continuar | **Defeito real** |
| 2 | Teste do prefixo: as n₀ primeiras fatias da piloto estendida iguais às da piloto curta (`fullPlant`) | **Defeito real** (premissa sem teste), barato |
| 3 | Teste da linha fixa de 76 s e 50 s (35 min na vazão e no WIP, na 1ª tentativa, pelo modelo; o valor do motor vai ao usuário no vermelho) | **Defeito real** (comportamento não fixado), barato |
| 4 | Corrigir "a linha de tempos fixos dá uma série exatamente constante" (só vale se o período divide 300 s) | Cosmético |
| 5 | `IndicatorCut` inválido sem `cutMin`, também no lead time | Cosmético, mas de contrato: fazer agora |
| 6 | `2d ≤ b − 5`, com (8, 21) → válido e (9, 21) → inválido; extensão de ⌊b₀/10⌋ | Cosmético (alinha à fonte) |
| 7 | Empate no menor d e d até b − 6 com fonte (White, Cobb e Spratt 2000; AutoSimOA); Law 2015 nas pilotos separadas | Cosmético (documentação) |
| 8 | RN-SIM-009 e UC-SIM-003, uma linha cada: periodicidade nas linhas fixas (cortes espúrios ou sem sugestão); lead time `noData` e sugestão possivelmente curta; variação com a semente; 5 pilotos contra N = 30; o maior aquecimento ao comparar cenários; inválido não é desenhado; sugestão maior que a duração | Cosmético (documentação) |
| 9 | Ordem das tarefas e lugar da versão 0.4.0 e do golden, se a tarefa 4 esperar | Defeito real de interface entre tarefas, pequeno |
| — | Descartar: t unilateral; detector de planta sem variabilidade; textos exatos da interface e dica de 4× a 10× agora; teste da cauda de 6 lotes; remendo do MSER para séries periódicas; critério pelo modelo (Whitt); "só corte válido" | **Exagero** |

### O que ainda disputo

- **Com P:**
  - regra sem IC: os dados do motor a reprovam com N = 5, e ela tem o falso mais alto também com N = 30;
  - base de 1,1 · ā: prefiro a da segunda metade;
  - textos e detector da interface já no marco 1.
- **Com M:**
  - "retirar o aviso" como plano B: prefiro deixar o 0,85 até o PDR, sem trabalho;
  - a descrição do comportamento com N = 5 (ver a réplica a M, item 2).
  
  Fora isso, convergi com M.
- **Com todos:** o 10% continua sem fonte. A medição só mostra que o limite separa bem os casos desta família de plantas. Não mostra que é o limite certo.

## Fontes

- **Repositório:**
  - [PDR-0023](../../../../pdr/0023-aviso-de-transiente-longo-no-turno.md) e [plano do sub-plano 7](../../../../plans/2026-12-09-motor-assistente-de-aquecimento.md), tarefas 1 e 4;
  - [simulation.md](../../../../product/simulation.md), "Gargalo" e "Replicações";
  - `libs/sim-engine/src/stats/estimate.ts`, `stats/t-quantile.ts` e `modes/run.ts`;
  - `libs/plant-schema/src/limits.ts` e `structure/scenario.ts`;
  - `libs/plant-schema/examples/demo-line.json`.
- **Debate:** [revisão M](1-revisao-m.md), [revisão P](1-revisao-p.md), [revisão S](1-revisao-s.md).
- **Externas:** só pelas notas ([aviso do turno](../aviso-do-turno.md); [saída das replicações](../../../saida-das-replicacoes.md)). Não reli nenhuma nesta rodada.
- **Cálculos (scratchpad temporário, fora do repositório):**
  - `/tmp/claude-1000/s/200229111343/scratchpad/eng2/cmp.measure.ts`;
  - `/tmp/claude-1000/s/200229111343/scratchpad/py/rules3.py`;
  - `/tmp/claude-1000/s/200229111343/scratchpad/py/analyze_cmp.py`;
  - `/tmp/claude-1000/s/200229111343/scratchpad/py/fixed_rules.py`.
