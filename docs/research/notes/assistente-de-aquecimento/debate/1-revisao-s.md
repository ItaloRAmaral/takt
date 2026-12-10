# Revisão S (cético sênior), rodada 1: sub-plano 7 e PDR-0023

Revisão independente (10/12/2026) do [plano do sub-plano 7](../../../../plans/2026-12-09-motor-assistente-de-aquecimento.md), do [PDR-0023](../../../../pdr/0023-aviso-de-transiente-longo-no-turno.md) e das três notas de pesquisa ([mecânica do MSER](../mecanica-do-mser.md), [séries e pilotos](../series-e-pilotos.md), [aviso do turno](../aviso-do-turno.md)). Conferi as afirmações mais fortes com o **motor de verdade** (`run` da versão 0.3.0, chamado direto do código-fonte) e com um MSER-5 próprio em Python, escrito exatamente como o plano o descreve.

## Resumo

- **O aviso do turno pelo MSER-5 (PDR-0023) não funciona e deve ser substituído antes da tarefa 4.** No motor, com buffers finitos, a planta de exemplo e seis variantes dela:
  - ele avisa de 12% a 82% das vezes num turno **sem enchimento** (controle: continuar depois de 24 h);
  - numa linha com carga moderada e viés real de 3,6%, avisa em 35% a 42% das sementes;
  - em linhas de tempos fixos, avisa sempre (sem depender da semente) em cerca de 10% dos ciclos possíveis, por cortes inválidos que vêm de uma oscilação de ±2% do WIP. Essas linhas se acomodam em cerca de 4 min.
- **A premissa do PDR-0023 sobre a planta de exemplo é fraca.** Os três cenários avisavam pelo 0,85, e o PDR trata isso como erro. Medi o viés real do WIP médio desses turnos: de −13% a −32%. Os avisos estavam certos. O defeito real do 0,85 é outro, e o PDR não o cita: com buffers pequenos, ele avisa em 100% das sementes um turno com viés de apenas 1%.
- **Um critério mais simples se saiu melhor em todos os casos que testei (estimativa, sem fonte publicada para a regra exata):** o "déficit de WIP", em que o WIP médio do turno fica mais de 10% abaixo do WIP médio da segunda metade. Com N = 30, ele deu de 0% a 3% de alarme falso nos controles e 0 de 250 em linhas fixas, e avisou em 100% dos turnos com viés de 13% a 32%.
- **O efeito das linhas fixas no assistente é real, mas pequeno.** Reproduzi as afirmações das notas. Nas linhas fixas, de 10% a 15% dos ciclos recebem uma sugestão de 20 min ou mais, e de 1% a 2% ficam sem sugestão. Descartar dados que já estão em regime custa pouca precisão, então o dano é didático, não numérico. Basta documentar e fixar o comportamento num teste.
- **Validade com ≤ ou com <, e piso ou teto no +10%:** mudanças cosméticas. Alinhar à fonte custa um caractere.

**Recomendação para o aviso:** um PDR novo que substitui o PDR-0023 pelo déficit de WIP, depois de medi-lo na tarefa 4. As tarefas 1 a 3 seguem.

## Como conferi

- **Motor:** os scripts estão no scratchpad (`/tmp/claude-1000/s/200229111343/scratchpad/eng/*.measure.ts`). Um `vitest` com configuração própria importa `libs/sim-engine/src/modes/run.ts` direto, na árvore do commit `bdc3aaf`, que só tem mudanças em docs. Nada foi gravado no repositório.
- **MSER-5 em Python:** `/tmp/claude-1000/s/200229111343/scratchpad/py/mser.py`. Segue a regra do plano:
  - lotes de 5, com o resto descartado no fim, e média de valores iguais devolvendo o próprio valor;
  - recorrência de Welford do fim para o começo, com d de 0 a b − 6 e empate no menor d;
  - validade `2d < b − 5`, ou `2d ≤ b − 5` na variante da fonte;
  - extensão de ⌈b₀/10⌉ lotes, ou ⌊b₀/10⌋, até 10 tentativas;
  - aviso quando 5d·60 > 0,25·T, só com pelo menos 100 fatias.
  - Autoteste: a série constante dá 0, os degraus de 3 e 14 lotes dão 3 e 14, e o exemplo "6, 0, 1, 0, 1 …" do plano dá 1, como o plano espera.
- **Execução:** Python com `-I`, sempre no scratchpad.

## 1. Linhas de tempos fixos e cortes espúrios (pergunta a)

### A afirmação se sustenta

- **[Fato, cálculo próprio]** O modelo analítico da linha "fonte fixa de c s, primeira chegada em c, estação fixa de 50 s" dá séries **idênticas** às do motor. Conferi c = 76, 77 e 151 s em 480 fatias: as saídas são iguais e a diferença máxima do WIP é 0,0. Script: `fixed.measure.ts` e `check_fixed.py`.
- **[Fato, cálculo próprio]** Para c de 55 a 180 s (126 ciclos), com n₀ = 100, 19 ciclos recebem sugestão de 20 min ou mais:
  - c = 76 s dá 35 min na 1ª tentativa;
  - c = 86 s dá 50 min na 5ª;
  - c = 148 s dá 65 min na 7ª.

  São os mesmos números da nota de séries (`fixed_line.py`).
- **[Fato, cálculo próprio]** As notas não testaram n₀ = 480, que é um regime estável de 8 h. Nesse caso, 19 de 126 ciclos ficam com 20 min ou mais, e c = 149 s chega a 130 min. Três ciclos (77, 151 e 154 s) terminam **sem sugestão** depois das 10 tentativas, numa linha que se acomoda em 2 min.
- **[Fato, cálculo próprio]** "61 de 712 casos precisaram de mais tentativas e 1 nunca ficou válido": com takt de 1,1 a 9,9 min, n₀ ∈ {100, 120, 240, 480} e duas fases, obtive 62 ou 63 e 2 (takt 4,9 e 5,1 min, n₀ = 480), conforme a fase. A nota não diz quais fases usou, mas a ordem de grandeza confere (`takt712.py`).
- **[Fato, cálculo próprio] Na planta de exemplo com a fonte fixa** (cinco estações e quatro buffers, sem defeito), varri a fonte de 57 a 180 s no motor (`scan.measure.ts` e `scan.py`):
  - com n₀ = 100, 18 de 124 períodos dão sugestão de 20 min ou mais, e 2 ficam sem sugestão (147 e 153 s);
  - com n₀ = 480, são 12 de 124, com 1 sem sugestão.
  - Ou seja, o efeito não some numa linha com várias estações.

### As 5 pilotos não ajudam

**[Fato, repositório e cálculo próprio]** Sem sorteio, as 5 pilotos dão a mesma série, e o plano já registra isso em "Planta com sorteios". Com a taxa de defeito de 2% da `m5`, a média das 5 réplicas deu o mesmo WIP que a planta sem defeito. Nos dois casos, a média não suaviza nada.

### O tamanho real do efeito

- **[Fato, cálculo próprio]** A oscilação que engana o MSER-5 é minúscula: os lotes de WIP vão de 0,640 a 0,667 com c = 77 s, e de 0,327 a 0,333 com c = 151 s. O MSER-5 não depende da escala. Sem ruído, qualquer padrão periódico pesa como se fosse transiente.
- **[Estimativa]** Para o número final do regime estável, o dano é quase nulo. Cortar 35 ou 130 min de uma série que já está em regime só tira dados sem viés. O dano é didático:
  - o gráfico mostra uma linha plana com um corte em 35 ou 130 min;
  - em cerca de 1% a 2% dos casos, aparece "sem sugestão" (UC-SIM-003, 4b) para uma linha trivial.
- **[Fato, cálculo próprio] O dano maior está no aviso do turno, que nenhuma nota mediu nas linhas fixas.** Num turno de 8 h, o critério do PDR-0023 avisa `LONG_TRANSIENT`:
  - em 13 de 126 linhas de uma estação, com cortes de 375 a 450 min, todos inválidos;
  - em 12 de 124 períodos da planta de exemplo com a fonte fixa, com cortes de 370 a 450 min, todos inválidos.

  É um alarme falso **determinístico**: a mesma linha avisa em qualquer semente.
- **[Fato, repositório]** O plano diz que a regra `meanOf` "faz a linha de tempos fixos dar uma série exatamente constante" (decisão "Série média"). Isso só vale quando o período cabe nas fatias. Os casos de teste do plano (60/50 s e 30/50 s) escapam por acaso.

**Veredito:** a afirmação se sustenta. No assistente, é um defeito cosmético, com custo didático moderado. No aviso, é um defeito real.

## 2. O aviso do turno com buffers finitos e com a regra exata do plano (pergunta b)

### Que série o plano usa

**[Fato, repositório]** A decisão "Aviso do turno" e a tarefa 4, passo 3, usam `transientWarningsOf(meanSeriesOf(completed …), durationSec)`. É a série média do WIP entre **todas as N replicações do turno** (no esquema, N vai de 5 a 100, com padrão 30), não das 5 pilotos. O corte inválido também avisa.

**[Fato, repositório]** O WIP do motor inclui a fila da fonte. A peça entra no WIP ao chegar (`arrive` → `changeWip(+1)`) e sai na expedição, no refugo ou na perda da fila cheia (`simulate-replication.ts`, `move-parts.ts`). Com a fila da fonte finita, o WIP é limitado.

### Experimento no motor

`warn.measure.ts` e `analyze_warn.py`. Cada linha da tabela abaixo usa 40 sementes, turno de 480 min e N = 5 (replicações 0 a 4) ou N = 30:
- **Planta:** a de exemplo (`demo-line.json`, buffers de 10 e fila da fonte de 20) e as variantes da coluna "Variante": a fonte exponencial de 60 s (ρ do gargalo ≈ 0,93) ou de 75 s (≈ 0,75), com as estações fixas ou exponenciais de mesma média.
- **Controle sem enchimento:** o mesmo turno no modo continuar, depois de um turno de 24 h com a mesma semente.
- **Viés real:** o WIP médio do turno contra o do controle, com N = 30.

| Variante | Viés real | Regra 0,85 | PDR-0023, turno (N=5 / N=30) | PDR-0023, **controle sem enchimento** (N=5 / N=30) | Só corte válido > T/4, turno / controle (N=30) |
| --- | --- | --- | --- | --- | --- |
| `base` (sobrecarregada) | −14% | 100% | 97% / 100% | **30% / 20%** | 23% / 7% |
| `m3_faster` | −32% | 100% | 100% / 100% | **55% / 53%** | 0% / 10% |
| `with_failures` | −13% | 100% | 95% / 100% | **25% / 12%** | 28% / 5% |
| fonte 60 s, estações fixas | −13% | 100% | 68% / 75% | **80% / 82%** | 5% / 10% |
| fonte 75 s, estações fixas | −0,8% | 0% | 5% / 7% | 12% / 10% | 3% / 3% |
| fonte 60 s, estações exponenciais | −17% | 100% | 80% / 97% | **75% / 68%** | 12% / 10% |
| fonte 75 s, estações exponenciais | −3,6% | 0% | **42% / 35%** | **45% / 30%** | 10% / 7% |

Também rodei, com 20 sementes, a planta de exemplo com buffers e fila da fonte de 2 (`small.measure.ts`):

| Variante | Viés real | Regra 0,85 | PDR-0023, turno (N=30) | PDR-0023, controle (N=30) |
| --- | --- | --- | --- | --- |
| `base` com buffers de 2 | −1,4% | **100%** | 30% | 15% |
| fonte 60 s com buffers de 2 | −0,7% | **100%** | 5% | 15% |

**O que os números dizem:**
1. **[Fato, cálculo próprio]** O achado central da nota do aviso sobrevive aos buffers finitos. O critério do PDR-0023 avisa no controle sem enchimento quase tanto quanto no turno que começa vazio, exceto nas linhas muito sobrecarregadas. Na linha de carga moderada com viés de 3,6%, ele vira uma moeda: avisa de 35% a 45% das vezes, com ou sem enchimento.
2. **[Fato, cálculo próprio]** Avisar só nos cortes válidos não conserta o critério. Ele erraria o pior caso (`m3_faster`, 32% de viés, 0% de aviso), porque nele o corte do enchimento é **legitimamente** inválido: o transiente dura o turno inteiro. Um corte inválido pode significar "o transiente toma o turno todo" ou "ruído ou periodicidade", e o MSER-5 não separa os dois casos.
3. **[Fato, cálculo próprio]** Na família da planta de exemplo, o 0,85 acertou todos os casos com buffers de 10: avisou onde o viés passava de 12% e se calou onde ficava abaixo de 4%. Ele falha com buffers pequenos, avisando sempre com 1% de viés. O defeito do 0,85 existe, mas não é o que o PDR-0023 descreve.
4. **[Estimativa]** "Vira com a semente" se confirma: em várias células, a taxa de aviso fica entre 0,3 e 0,8. O resultado é determinístico por semente (RN-SIM-001), mas o aluno que troca a semente ou o N vê o aviso aparecer e sumir.

### Um critério mais simples, medido nas mesmas séries

**Déficit de WIP:** avisar quando (WIP médio da segunda metade − WIP médio do turno) / WIP médio da segunda metade > 10%, sobre a mesma série média entre as N replicações. Taxas de aviso, turno/controle (`analyze_warn.py`, `analyze_small.py`):

| Variante | Viés real | N = 5 | N = 30 |
| --- | --- | --- | --- |
| `base` | −14% | 95% / 0% | 100% / 0% |
| `m3_faster` | −32% | 100% / 0% | 100% / 0% |
| `with_failures` | −13% | 93% / 0% | 100% / 0% |
| fonte 60 s, fixas | −13% | 50% / **30%** | 33% / 3% |
| fonte 75 s, fixas | −0,8% | 3% / 3% | 0% / 0% |
| fonte 60 s, exponenciais | −17% | 60% / 10% | 85% / 0% |
| fonte 75 s, exponenciais | −3,6% | 12% / 5% | 0% / 0% |
| buffers de 2 (duas variantes) | −0,7% a −1,4% | 0% / 0% | 0% / 0% |
| linhas fixas (250 casos) | ≈ 0 | — | 0 avisos (déficit máximo de 0,8%) |
| planta de exemplo fixa e sobrecarregada (fonte de 45, 50 ou 55 s) | — | — | déficit de 15%, 27% e 21%: avisa |

- **[Estimativa]** Se a segunda metade já está em regime, o déficit **é** o viés relativo do WIP médio do turno. Por isso, o limite de 10% é o mesmo da calibração do 0,85 na [pesquisa da saída das replicações](../../../saida-das-replicacoes.md), seção 5. Quando o enchimento passa da metade do turno, o déficit subestima o viés, mas continua alto (`m3_faster`).
- **[Estimativa]** Pontos fracos:
  - com N = 5, o alarme falso chega a 30% numa célula;
  - na fronteira (viés de 13% com estações fixas), ele avisa só um terço das vezes.
- **[Fato]** Não encontrei fonte publicada para a regra exata. Ela pertence à família de testes que comparam partes da corrida (Goldsman, Schruben e Swain 1994, visto só pelo resumo na nota do aviso) e se parece com o critério D da nota do aviso, sem o teste t.

**Limites desta medição:**
- todas as variantes são da família da planta de exemplo, com ciclos de 40 a 56 s e turno de 8 h;
- não testei turnos curtos, roteamento, retrabalho nem esteiras.

## 3. Validade ≤ ou <, e piso ou teto (pergunta c)

- **[Fato, cálculo próprio]** Nas linhas fixas (124 períodos da planta de exemplo, n₀ = 100, 105, 120, 240 e 480), trocar `<` por `≤` não mudou nenhuma sugestão. Trocar o teto pelo piso mudou de 0 a 3 por n₀, sempre nos casos espúrios que já precisavam de extensão (`rules_fixed.py`).
- **[Fato, cálculo próprio]** Nas séries de WIP com sorteio do experimento da seção 2 (1.120 casos, usados como pilotos, só com o WIP), trocar `<` por `≤` mudou 19 sugestões (1,7%). Trocar o teto pelo piso mudou 93 (8,3%). Dessas 93, em 45 as duas variantes dão corte válido, com diferença mediana de 5 min. Nas outras 48, uma das duas fica sem sugestão (`rules_stoch.py`). Nenhuma variante é "mais certa": cada uma tenta comprimentos de piloto diferentes e pega outro sorteio do mesmo ruído.
- **[Fato, repositório e cálculo próprio]** Quando b sai ímpar:
  - com cenários em horas inteiras, b₀ = 12h é par;
  - o teto do plano gera b ímpar alternado com n₀ = 120 (passo 3);
  - o piso da fonte gera b ímpar com n₀ = 480 (passo 9).

  A diferença entre ≤ e < aparece nos dois casos.
- **[Estimativa]** A decodificação da fórmula ⌊m(b₀ − c)/2⌋ vem de um leitor próprio de MTEF, e a associação de cada objeto ao seu lugar no texto foi feita pelo conteúdo, como a própria nota avisa. É evidência boa, não certeza.

**Veredito:** as duas mudanças são cosméticas. Alinhar à fonte (`2d ≤ b − 5` e ⌊b₀/10⌋) não custa nada e tira dois "palpites" do plano. Sem fonte nenhuma, eu não mudaria nada.

## 4. Custo e valor de cada mudança proposta pelas notas

| Proposta (nota) | Classificação | Comentário |
| --- | --- | --- |
| Validade com ≤ (mecânica, 1) | Cosmética | Seção 3. Adotar pela fonte, com o teste (8, 21) → válido |
| ⌊b₀/10⌋ (mecânica, 2) | Cosmética | Seção 3. Adotar pela fonte, ou manter o teto como desvio declarado. Não vale discussão |
| Empate no menor d e d até b − 6 como fato ou estimativa (mecânica, 3 e 4) | Documentação | Barata e certa |
| Teste de série periódica (mecânica, 7) | Real e barato | Fixa o comportamento da seção 1. Sugiro a linha fixa de 76 s e 50 s (35 min na vazão e no WIP, na 1ª tentativa), que tem valor exato |
| Teste da cauda de 6 lotes iguais (mecânica, 7) | Descartar | Testa o óbvio do argmin, e os testes de degrau já cobrem |
| Correções na pesquisa da literatura (mecânica, 8) | Documentação | — |
| Citar Law sobre as pilotos separadas (séries, 1) | Documentação | — |
| Teste do prefixo da extensão (séries, 2) | Real e barato | **[Fato, cálculo próprio]** Na planta de exemplo com falhas, 5 replicações de 8 h e de 10 h têm as 480 primeiras fatias idênticas. A equivalência vale hoje, mas o plano depende dela sem teste. Um teste a protege |
| Tratar à parte as séries que se repetem (séries, 3) | Descartar no assistente | Seção 1: o dano numérico é nulo. Documentar na RN-SIM-009 e fixar num teste. No aviso, o déficit resolve sem caso especial |
| `noData` do lead time em linhas lentas (séries, 4) | Documentação | — |
| Medir o alarme falso na planta de exemplo (aviso, 1) | Feito aqui | Seção 2. Deve entrar na tarefa 4 como medição, antes de fixar o esperado |
| Não mostrar `cutMin` inválido (aviso, 3) | Perde o objeto | Com o critério substituído, deixa de existir |
| Critério pelo modelo, de Whitt (aviso, 4) | Descartar | Exige c_a² e c_s² e não cobre buffers finitos. Com buffers de 2, o viés real cai para 1%, e nenhuma fórmula de fila infinita vê isso |
| Critério entre replicações (aviso, 5) | Base da minha recomendação | Na forma mais simples, sem o teste t. O teste t fica como opção se a medição com N = 5 incomodar |
| Sugerir também o modo continuar (aviso, 6) | Real, de produto | Law e Standridge pedem condições iniciais representativas no terminante (nota do aviso, seção 5). O texto do PDR-0023 sugere só o regime estável, então isso entra no PDR novo |

**Outro achado, de produto:** na planta de exemplo em regime estável de 8 h, com 20 sementes e as pilotos simuladas no motor (`pilot.measure.ts`), a sugestão variou bastante:
- `base`: de 120 a 310 min, com 1 sem sugestão;
- `with_failures`: de 115 a 310 min, com 1 sem sugestão;
- `m3_faster`: 7 de 20 sem sugestão.

Isso é o método funcionando, num enchimento real de 150 a 400 min (**[Fato, cálculo próprio]**). Mas o aluno que abrir a planta de exemplo verá "sem sugestão" com frequência no cenário `m3_faster`, e a interface do UC-SIM-003 (4b) precisa explicar isso bem. É **[Palpite]** que isso pede texto, não código.

## 5. Contradições com decisões aceitas

- **PDR-0023, contexto:** a afirmação "com o 0,85, a planta de exemplo avisa nos três cenários" está correta, mas o PDR a apresenta como prova de que o 0,85 erra. Pela medição da seção 2, os três turnos têm viés real de −13% a −32%, então avisar estava certo. O próprio roteiro registra que a planta é sobrecarregada de propósito (PDR-0022, pendência do 6a). Esse ponto do contexto não sustenta a decisão.
- **PDR-0023, "Ganhamos":** "o aviso mede o transiente da planta que o aluno montou, com qualquer ciclo, variabilidade, falha ou roteamento". A seção 2 contradiz isso: o critério mede sobretudo o ruído e a periodicidade.
- **PDR-0020:** o PDR-0023 o substitui corretamente, só no item 4, e não há contradição de processo. Não achei contradição com os ADRs: o MSER-5 continua função pura (ADR-0011, item 7), sem `Math` aproximado (ADR-0014).
- **Plano:** a frase "a linha de tempos fixos dá uma série exatamente constante" generaliza demais (seção 1). Não é contradição de registro, mas o texto deve ser corrigido.

## 6. Recomendação sobre o aviso do turno

**Substituir o PDR-0023 por um PDR novo, "Proposto", com o déficit de WIP:**
1. **Regra:** no modo turno, avisar quando o WIP médio do turno, na média entre as N replicações, fica mais de 10% abaixo do WIP médio da segunda metade do turno. Os 10% são **estimativa**, com a mesma origem do 0,85 (pesquisa da saída das replicações, seção 5).
2. **Texto do aviso:** mostra o déficit em porcentagem ("o enchimento puxou o WIP médio do turno 14% para baixo"). Sugere o regime estável para a capacidade de longo prazo e o modo continuar para um turno típico que já começa com peças na linha.
3. **O MSER-5 fica só no assistente** (RN-SIM-009), onde a literatura o apoia.
4. **Antes de aceitar,** a tarefa 4 mede a regra no motor: a planta de exemplo e as variantes desta revisão com N = 5 e 30, um turno curto (100 a 120 min) e uma planta com retrabalho ou esteira. O alarme falso vem do controle no modo continuar. Se o alarme com N = 5 passar de cerca de 10%, avaliar o teste t entre replicações (critério D da nota do aviso).

**Por que não as outras saídas:**
- **Manter o PDR-0023:** os dados da seção 2 o contradizem.
- **Avisar só no corte válido:** erra o pior caso (seção 2, item 2).
- **Voltar ao 0,85:** é estável, mas avisa sempre com buffers pequenos e 1% de viés.
- **Tirar o aviso:** a interface já explica os modos (PDR-0020, item 2). É a saída de reserva se a medição do déficit decepcionar, mas o aviso é barato e ensina quando acerta.

**Efeito no plano:**
- as tarefas 1 (exceto os passos 2 e 3, da RN-SIM-011 e do código), 2 e 3 seguem sem mudança;
- a tarefa 4 espera o PDR novo;
- `LONG_TRANSIENT { cutMin }` passaria a ser algo como `{ deficitRatio }`, e a constante 0,25 passaria a 0,10.

## Mudanças que recomendo

1. **PDR novo:** substituir o PDR-0023 pelo déficit de WIP (seção 6), com o texto do aviso sugerindo também o modo continuar. Até a decisão, pausar a tarefa 4 e os passos 2 e 3 da tarefa 1.
2. **Plano:** a tarefa 4, passo 4, passa a medir o critério escolhido contra o controle no modo continuar (seção 2), com várias sementes, N = 5 e 30, antes de fixar o esperado.
3. **Plano:** um teste de linha fixa com período que não divide 300 s (fonte de 76 s e estação de 50 s → 35 min, na 1ª tentativa), que fixa o comportamento.
4. **Plano:** o teste do prefixo da extensão (série de n₀ + 10 fatias cortada em n₀ igual à de n₀), com a `fullPlant`.
5. **Plano:** validade `2 × d <= b − 5` com o teste (8, 21) → `true`, e ⌊b₀/10⌋. As duas são cosméticas e alinham à fonte.
6. **Documentação:** na RN-SIM-009 e no UC-SIM-003, registrar três comportamentos:
   - linhas de tempos fixos podem receber cortes de 20 a 130 min, ou ficar sem sugestão, por periodicidade;
   - o lead time fica sem corte em linhas lentas;
   - a sugestão varia com a semente quando o enchimento é longo.

   No plano, corrigir a frase "série exatamente constante".
7. **Documentação:** empate no menor d (White, Cobb e Spratt 2000) e d até b − 6 passam de palpite a fato ou estimativa. Citar Law (2015) sobre as pilotos separadas.
8. **Descartar:** o teste da cauda de 6 lotes, o tratamento especial das séries periódicas no assistente, o critério pelo modelo (Whitt) e a regra "aviso só com corte válido".

## Fontes

**Repositório:**
- [plano do sub-plano 7](../../../../plans/2026-12-09-motor-assistente-de-aquecimento.md);
- [PDR-0020](../../../../pdr/0020-modos-de-simulacao-e-aquecimento.md), [PDR-0023](../../../../pdr/0023-aviso-de-transiente-longo-no-turno.md);
- [roteiro do motor](../../../../plans/2026-11-04-roteiro-motor.md) (pendência do 6a, planta sobrecarregada de propósito);
- [pesquisa da saída das replicações](../../../saida-das-replicacoes.md), seção 5;
- `libs/sim-engine/src`: `modes/run.ts`, `stats/series.ts`, `replication/run-state.ts`, `replication/simulate-replication.ts`, `replication/move-parts.ts`;
- `libs/plant-schema/examples/demo-line.json`; `libs/plant-schema/src/limits.ts`.

**Notas revisadas:** [mecânica do MSER](../mecanica-do-mser.md), [séries e pilotos](../series-e-pilotos.md), [aviso do turno](../aviso-do-turno.md). As fontes externas citadas aqui (AutoSimOA; Hoad e Robinson 2011; White, Cobb e Spratt 2000; Law 2015; Standridge; Goldsman, Schruben e Swain 1994) vêm dessas notas. Não as reli nesta revisão.

**Cálculos próprios (scratchpad temporário, fora do repositório):**
- `/tmp/claude-1000/s/200229111343/scratchpad/py/mser.py`: o MSER-5 do plano;
- `/tmp/claude-1000/s/200229111343/scratchpad/py/fixed_line.py`, `check_fixed.py`, `check_demo_fixed.py`, `scan.py`, `takt712.py`: linhas fixas e os 712 casos;
- `/tmp/claude-1000/s/200229111343/scratchpad/py/analyze_warn.py`, `analyze_small.py`: o aviso e o déficit de WIP;
- `/tmp/claude-1000/s/200229111343/scratchpad/py/rules_fixed.py`, `rules_stoch.py`: ≤ ou < e piso ou teto;
- `/tmp/claude-1000/s/200229111343/scratchpad/eng/{smoke,warn,small,fixed,scan,pilot}.measure.ts` com `vitest.config.mts`: as execuções no motor 0.3.0.
