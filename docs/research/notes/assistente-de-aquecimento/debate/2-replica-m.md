# Debate do sub-plano 7, rodada 2: réplica M (metodologia de análise de saída)

> **Resumo.**
> - **As três regras do aviso são quase a mesma.** A "metade" de P (H̄₂ > 1,1·W̄) e o "déficit" de S (H̄₂ − W̄ > 0,1·H̄₂) diferem só no limite: 1,10 contra 1,111 vez o WIP do turno. O meu critério D é o déficit de S com uma trava de ruído a mais. A trava fica calada na interface: o IC de 95% da diferença por replicação tem de ficar acima de 0.
> - **Conferi números dos dois.** A tabela do déficit de S sai idêntica quando recalculo sobre os dados que ele gravou do motor. Os alarmes falsos da "metade" que P mediu na M/M/1 se confirmam na minha simulação, que é independente da dele: de 23% a 33% com N = 5 e até 12% com N = 30.
> - **Medição nova no motor 0.3.0,** com as mesmas variantes de S e a média de cada metade gravada por replicação:
>   - com N = 30, a trava quase não custa poder na família da planta de exemplo (0,30 contra 0,33 no pior caso) e zera o alarme falso de 3% de `src60_fixed`;
>   - com N = 5, ela corta os alarmes falsos de 30% para 5%, mas também corta os avisos dos casos de viés moderado;
>   - a vazão do turno quase não tem viés (de −0,4% a −4,3%), então a série certa é o WIP.
> - **Recomendação única** (seção 5): o déficit de S como regra, com a trava do IC e sem N mínimo, sem MSER-5 e sem os 100 min. O aviso carrega os dois WIPs. O texto sugere os modos continuar e regime estável.
> - **O que ainda disputo:** a trava do IC. P e S a deixam como opção. Eu a quero na regra, pelos dados de N = 5. Se o usuário preferir a regra mais curta, aceito o déficit sem trava, desde que o PDR registre o alarme falso com N = 5.

Revisor M, rodada 2, 10/12/2026. Rótulos: **[Fato]** (com fonte ou cálculo reprodutível), **[Estimativa]** (cálculo meu, com método, ou valor sem fonte publicada), **[Palpite]**.

Notação: em cada replicação i, Wᵢ é o WIP médio do turno inteiro e Hᵢ o da segunda metade (as fatias inteiras de ⌊n/2⌋ em diante). W̄ e H̄₂ são as médias entre as N replicações, e gᵢ = Hᵢ − Wᵢ. Como as fatias têm o mesmo tamanho, a média da série média sobre a segunda metade é exatamente H̄₂, e ḡ = H̄₂ − W̄. As três propostas olham, portanto, o mesmo número.

## 1. O que conferi

### 1.1 A tabela do déficit de S

**[Fato, cálculo próprio]** Recalculei o déficit e a "metade" com um script meu (`m2/check_s.py`) sobre o `eng/warn.json` e o `eng/warn_small.json` que S gravou do motor. Os nove valores de viés e as taxas de aviso do déficit, com N = 5 e com N = 30, saem **idênticos** aos da seção 2 de S. Exemplos: `base` −14,2% e 0,95/0,00 com N = 5; `src60_fixed` 0,50/0,30 com N = 5 e 0,33/0,03 com N = 30.

### 1.2 Os alarmes falsos da "metade" de P na M/M/1

**[Fato, cálculo próprio]** Rodei a M/M/1 (ciclo de 60 s, T = 480 min, 400 macrorreplicações; `m2/mm1_cmp.py`, com o simulador da minha rodada 1) com as quatro regras sobre as mesmas replicações. "Vazio" é o turno que começa vazio; "estac." começa na distribuição estacionária, sem viés.

| ρ | Início | N | Déficit (S) | Metade (P) | D, trava sobre o déficit | D, trava sobre a metade |
| --- | --- | --- | --- | --- | --- | --- |
| 0,8 | vazio | 5 / 30 | 0,31 / 0,20 | 0,34 / 0,23 | 0,02 / 0,11 | 0,02 / 0,12 |
| 0,8 | estac. | 5 / 30 | 0,29 / 0,05 | 0,33 / 0,07 | 0,03 / 0,02 | 0,03 / 0,03 |
| 0,9 | vazio | 5 / 30 | 0,59 / 0,70 | 0,61 / 0,76 | 0,04 / 0,50 | 0,04 / 0,50 |
| 0,9 | estac. | 5 / 30 | 0,31 / 0,08 | 0,32 / 0,12 | 0,02 / 0,01 | 0,02 / 0,02 |
| 0,95 | vazio | 5 / 30 | 0,74 / 0,95 | 0,78 / 0,96 | 0,08 / 0,89 | 0,08 / 0,89 |
| 0,95 | estac. | 5 / 30 | 0,23 / 0,03 | 0,26 / 0,04 | 0,03 / 0,01 | 0,03 / 0,01 |

- Confirma P: com N = 5, a "metade" avisa de 26% a 33% dos turnos **sem viés**; com N = 30, de 4% a 12%.
- **[Estimativa]** Com N = 5 na M/M/1, as regras sem trava quase não separam o caso com viés do caso sem viés. Em ρ = 0,9, elas avisam 59% dos turnos com viés e 31% dos turnos sem viés. É o defeito do PDR-0023, numa dose menor.
- **Uma divergência entre nós que não explico por inteiro.** P mediu o poder do D em ρ = 0,9 com N = 30 em 0,40, e eu medi 0,57 na rodada 1. Rodados juntos aqui, sobre as mesmas replicações, dão 0,50. **[Estimativa]** Com 200 a 500 macrorreplicações, o erro padrão de cada número fica entre 0,02 e 0,035. Os dois números antigos estão a 2 ou 3 erros padrão do 0,50. Atribuo a diferença às sementes e ao número de macrorreplicações, não ao método: o limite sobre W̄ ou sobre H̄₂ não muda nada nesta tabela.

## 2. Resposta a P

**Concordo, sem ressalva:**
- **Linhas de tempos fixos:** documentar e fixar num teste, sem guarda no motor. O detector de cauda periódica fica fora.
- **Planta de exemplo:** avisar nos três cenários está certo. S mediu de −13% a −32% de viés, e eu reproduzi. O contexto do PDR novo deve corrigir o do PDR-0023.
- **Texto do aviso:** sugerir também o modo continuar, além do regime estável.
- **Carga do aviso:** os dois WIPs, e não a razão. É o número que o aluno confere no gráfico.
- **`IndicatorCut` inválido sem `cutMin`.** **[Fato]** No AutoSimOA, a estimativa inválida pede mais dados e não é um resultado ("this estimate is considered invalid, and more data are produced", Hoad & Robinson 2011, §2, relido na rodada 1). Tirar o campo segue a fonte e simplifica o tipo. Os testes passam a conferir o `status`. Não tinha proposto isso e passo a apoiar.
- **Casos de interface no UC-SIM-003:** o `null` com texto, o lead time `noData` com motivo, a sugestão maior que a duração e o corte 0. É documentação do marco 1 que fixa o contrato, e concordo.

**Discordo em um ponto: a "metade" sem trava de ruído.**
- P aceita alarme falso de 16% a 33% com N = 5 porque "todos os indicadores já vêm ruidosos". **[Palpite, de produto]** O ruído dos indicadores aparece com IC ao lado, e o aviso aparece como afirmação. Um aviso que aparece e some ao trocar a semente é a crítica que P e S fizeram ao PDR-0023, com a mesma força.
- **"Exige explicar um intervalo de confiança dentro de um aviso":** não exige. A trava só decide **se** avisa. O texto mostra os mesmos dois WIPs da regra de P. O aluno nunca lê o IC no aviso.
- **O custo do poder** (seção 4): com N = 30, quase nenhum na família da planta de exemplo (0,30 contra 0,33 no pior caso), e de 70% para 50% na M/M/1 com ρ = 0,9. Com N = 5, o poder cai nos casos de viés moderado. Leio isso como a regra dizendo "5 replicações não bastam para afirmar", o que é verdade.
- **A forma do limite:** prefiro a de S, H̄₂ − W̄ > 0,1·H̄₂. Ela não divide (com H̄₂ = 0, não avisa), lê-se como "o turno ficou X% abaixo da segunda metade" e casa com a calibração de 10% de viés relativo ao valor de regime. A diferença numérica para a de P é de 1,10 contra 1,111 e não pesa.

## 3. Resposta a S

**Concordo, sem ressalva:**
- O déficit como regra, sem MSER-5 no `run`, sem os 100 min e sem a constante 0,25.
- Pausar a tarefa 4 e os passos 2 e 3 da tarefa 1 até o PDR novo. As tarefas 1 (outros passos), 2 e 3 seguem.
- A tarefa 4 mede o critério no motor contra o controle no modo continuar antes de fixar o esperado.
- ≤ e piso são cosméticos e alinham à fonte. Adotar.
- O teste do prefixo. S confirmou no motor que 480 fatias de 8 h e de 10 h saem idênticas. O teste protege uma equivalência que hoje vale.
- Descartar o teste da cauda de 6 lotes, o tratamento especial das séries periódicas e o critério de Whitt.
- Documentar que a sugestão varia com a semente quando o enchimento é longo (`m3_faster`: 7 de 20 sem sugestão).

**O gatilho que S propôs já disparou nos próprios dados dele.** S escreveu: "se o alarme com N = 5 passar de cerca de 10%, avaliar o teste t entre replicações". Nos dados de S, o déficit com N = 5 dá 30% de alarme falso em `src60_fixed` e 10% em `src60_exp` (seção 1.1). A medição da seção 4 avalia o teste t, e ele resolve: 5% e 0%. Proponho entrar com a trava agora, em vez de deixá-la para depois da tarefa 4.

**Os buffers pequenos e o defeito real do 0,85.** **[Estimativa]** O achado de S muda o contexto do PDR novo, não a regra. Ele mostra que a utilização do gargalo não vê a capacidade de WIP da linha: com buffers de 2, a linha enche em minutos, qualquer que seja ρ. Isso reforça a escolha de uma medida sobre a própria série de WIP, em vez de uma previsão pela carga. A ordem de reserva de P e S fica: nenhum aviso, depois 0,85, depois só o corte válido, e por último o MSER T/4.

## 4. Medição nova no motor: a trava, a série e os turnos curtos

**Método.** Usei o mesmo `run` 0.3.0, as mesmas variantes de S e as mesmas sementes 1 a 40 (`m2/d.measure.ts`, `m2/analyze_d.py`). Para cada replicação, gravei a média do WIP e das saídas no turno inteiro e na segunda metade. O controle é o modo continuar depois de um turno de 24 h. Acrescentei turnos de 2 h (`*_2h`, n = 120 fatias), que S não testou.

Taxa de aviso no turno / no controle sem enchimento:

| Variante | Viés real do WIP (N = 30) | Viés real da vazão | Déficit, N = 5 | D, N = 5 | Déficit, N = 30 | D, N = 30 |
| --- | --- | --- | --- | --- | --- | --- |
| `base` | −14,2% | −1,1% | 0,95 / 0,00 | 0,95 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| `m3_faster` | −32,0% | −1,5% | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| `with_failures` | −12,8% | −0,4% | 0,93 / 0,00 | 0,93 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| fonte 60 s, fixas | −13,3% | −2,1% | 0,50 / **0,30** | 0,10 / 0,05 | 0,33 / 0,03 | 0,30 / 0,00 |
| fonte 75 s, fixas | −0,8% | −1,0% | 0,03 / 0,03 | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 |
| fonte 60 s, exponenciais | −17,3% | −4,3% | 0,60 / 0,10 | 0,23 / 0,00 | 0,85 / 0,00 | 0,85 / 0,00 |
| fonte 75 s, exponenciais | −3,6% | −2,3% | 0,12 / 0,05 | 0,03 / 0,03 | 0,00 / 0,00 | 0,00 / 0,00 |
| `base`, buffers de 2 | −1,7% | −1,1% | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 |
| fonte 60 s, buffers de 2 | −1,2% | −1,2% | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 |
| `base`, turno de 2 h | −50,7% | −4,5% | 1,00 / 0,00 | 0,95 / 0,00 | 1,00 / 0,00 | 1,00 / 0,00 |
| fonte 60 s, exp., 2 h | −41,5% | −14,1% | 0,95 / 0,07 | 0,45 / 0,05 | 1,00 / 0,00 | 1,00 / 0,00 |
| fonte 75 s, exp., 2 h | −14,6% | −9,7% | 0,57 / **0,10** | 0,07 / 0,05 | 0,60 / 0,03 | 0,60 / 0,03 |

As 7 primeiras linhas repetem as variantes de S. O viés e as taxas do déficit batem com os dele (seção 1.1), o que confirma que é a mesma medição. Nas duas de buffers de 2, usei 40 sementes, e S usou 20: o viés sai −1,7% e −1,2%, contra os −1,4% e −0,7% dele.

**O que os números dizem:**

- **[Fato, cálculo próprio] Com N = 30, a trava não custa poder nesta família.** O D avisa nas mesmas proporções que o déficit (1,00; 0,85; 0,60), exceto em `src60_fixed`, com 0,30 contra 0,33. Ele também zera o alarme falso de 3% do controle em `src60_fixed`. Em `src75_exp_2h`, sobram 3% (1 de 40) nas duas regras.
- **[Fato, cálculo próprio] Com N = 5, a trava troca alarme falso por silêncio.**
  - Alarme falso do déficit: até 30% (`src60_fixed`) e 10% (`src60_exp`, `src75_exp_2h`). Com a trava: no máximo 5%.
  - Poder nos casos fortes, de 13% a 51% de viés na planta sobrecarregada: o mesmo (0,93 a 1,00).
  - Poder nos casos moderados: cai. Com 13% a 17% de viés em 8 h, de 0,50–0,60 para 0,10–0,23. Com 41,5% em 2 h, de 0,95 para 0,45.
  - **[Estimativa]** Nos casos moderados com N = 5, o déficit sem trava avisa 0,50 com viés e 0,30 sem viés: quase moeda. A trava não perde um aviso confiável, perde um aviso que o aluno veria sumir com outra semente.
- **[Fato, cálculo próprio] A série certa é o WIP.** A vazão do turno quase não tem viés em 8 h (de −0,4% a −4,3%). A mesma regra aplicada às saídas **nunca** avisa em 8 h, nem na `m3_faster`, com 32% de viés no WIP. Em 2 h, avisa menos que o WIP (0,57 e 0,15 contra 1,00 e 0,60). **[Estimativa]** Faz sentido: numa linha sobrecarregada, a saída é ditada pelo gargalo desde que a primeira peça chega a ele. O enchimento aparece nas filas, ou seja, no WIP e no lead time. Pela lei de Little, o lead time carrega o mesmo sinal que o WIP, mas é indexado pela saída e atrasado em cerca de um lead time. O WIP é o sinal mais direto, e é também a quantidade da calibração de 10% (o viés relativo do número no sistema, Whitt).
- **[Fato, cálculo próprio] Turnos curtos avisam,** o que o PDR-0023 não fazia abaixo de 100 min. Um turno de 2 h da planta de exemplo tem 51% de viés no WIP, e a regra avisa em 100% com N = 30, sem alarme falso no controle.
- **[Fato, cálculo próprio] Buffers de 2 não avisam** (viés de 1% a 2%), onde o 0,85 avisava em 100% (S). É o defeito do 0,85 que S achou, corrigido.
- **[Estimativa] Limite desta medição:** a família é a da planta de exemplo. Não testei retrabalho, roteamento, esteiras nem turnos de 1 h. O controle depois de 24 h ainda tem um déficit médio de 2,1% em `src60_fixed` (ρ ≈ 0,93, fila da fonte de 20), sinal de que a linha mistura devagar. Isso conta contra a regra, não a favor, e ela ficou calada mesmo assim.

## 5. Posição final

### A regra do aviso do turno (recomendação única)

**RN-SIM-011 (nova forma, num PDR "Proposto" que substitui o PDR-0023).** No modo turno, sejam n as fatias de 1 min inteiras e h = ⌊n/2⌋. Em cada replicação completa i, Wᵢ é o WIP médio das n fatias, Hᵢ o das fatias de h a n − 1, e gᵢ = Hᵢ − Wᵢ. O resultado avisa `LONG_TRANSIENT` quando as duas condições valem:
1. **déficit:** ḡ > 0,10 · H̄₂, ou seja, o WIP médio do turno fica mais de 10% abaixo do WIP médio da segunda metade;
2. **trava de ruído:** o IC de 95% de ḡ fica inteiro acima de 0, isto é, ḡ − meia-largura > 0. É a `estimateMean` que o motor já tem, com a t₀,₉₇₅ de N − 1 graus de liberdade.

Os detalhes:
- **Série:** o WIP, que inclui a fila da fonte, como o indicador do resultado. Não a vazão (seção 4).
- **N mínimo:** nenhum. O esquema já exige N ≥ 5, e a trava se ajusta a N sozinha. Com N = 5, o aviso só aparece quando o enchimento é forte.
- **Duração mínima:** nenhuma, além de n ≥ 2 fatias inteiras. Some o mínimo de 100 min.
- **Linha determinística:** a meia-largura é 0, e a regra se reduz ao déficit, que é o valor exato.
- **Carga do aviso:** `{ code: 'LONG_TRANSIENT', shiftWipAverage, secondHalfWipAverage }`, com W̄ e H̄₂ (os nomes ficam com o usuário). A interface monta "WIP médio do turno: 37,4; na segunda metade: 42,5 (+14%)" e sugere o modo continuar, para um turno típico, e o regime estável, para a capacidade.
- **Constante exportada:** `SHIFT_TRANSIENT_WIP_DEFICIT_RATIO = 0.1`, no lugar de `SHIFT_LOAD_WARNING_RATIO` (o nome fica com o usuário).
- **Rótulos:** os 10% são **estimativa**, com a mesma origem do 0,85 (viés relativo de 10%, pesquisa da saída das replicações, seção 5). Nenhuma fonte publica a regra exata. Ela é da família dos testes que comparam partes da corrida (Schruben 1982; Goldsman, Schruben e Swain 1994, só pelos resumos). O IC t entre replicações independentes é o de Law (WSC 2023).
- **Limite conhecido, para o PDR:** quando o enchimento passa da metade do turno, ḡ subestima o viés, e o aviso pode faltar na fronteira. Em `src60_fixed`, com 13% de viés, a regra avisa só cerca de 30% das vezes com N = 30. O erro é para o lado calado, nunca para o aviso à toa.

### Mudanças no plano e nos docs (lista convergida)

| # | Mudança | Onde | Quem apoia |
| --- | --- | --- | --- |
| 1 | PDR novo, "Proposto", que substitui o PDR-0023 pela regra acima. No contexto, corrigir a planta de exemplo (o 0,85 acertava ali) e citar o defeito real do 0,85 (buffers pequenos) | `docs/pdr/` | M, P, S (P e S sem a trava) |
| 2 | Pausar a tarefa 4 e os passos 2 e 3 da tarefa 1 até o PDR. Refazê-los: `transientWarningsOf` passa a receber as séries por replicação; saem `toBatchMeans`, `mserTruncation`, o mínimo de 100 fatias e `SHIFT_TRANSIENT_WARNING_FRACTION` | plano | M, P, S |
| 3 | Testes da tarefa 4: um degrau que avisa; uma série sem degrau que não avisa; ruído que dá ḡ > 10% sem passar na trava (N = 5), que não avisa; uma linha determinística com déficit exato acima de 10%; H̄₂ = 0 que não avisa; o continuar que não avisa; e o passo 4 medindo no motor, com várias sementes, N = 5 e 30 e o controle no continuar, antes de fixar o esperado | plano | M, S |
| 4 | `isValidTruncation` = `2d ≤ b − 5`, com os testes (8, 21) → válido e (9, 21) → inválido; extensão de ⌊b₀/10⌋ | plano, RN-SIM-009 | M, P, S |
| 5 | `IndicatorCut` inválido sem `cutMin`: `{ status: 'invalid' }`; a interface não desenha o corte inválido | plano, UC-SIM-003 | M, P |
| 6 | Teste da linha fixa de 76 s/50 s → vazão e WIP `{ status: 'valid', cutMin: 35 }` na 1ª tentativa, com o valor do motor mostrado ao usuário no vermelho | plano (tarefa 3) | M, P, S |
| 7 | Teste do prefixo: as n₀ primeiras fatias da piloto estendida iguais às da piloto curta (`fullPlant`) | plano (tarefa 3) | M, P, S |
| 8 | Corrigir "a linha de tempos fixos dá uma série exatamente constante": só vale quando o período divide 300 s | plano | M, P, S |
| 9 | Documentar na RN-SIM-009 e no UC-SIM-003: os cortes espúrios ou a falta de sugestão nas linhas fixas; o lead time `noData` em linhas lentas, com o motivo; a sugestão que varia com a semente; a sugestão maior que a duração; o corte 0; os 5 pilotos contra N = 30; comparar cenários com o maior aquecimento | RN-SIM-009, UC-SIM-003 | M, P, S |
| 10 | Empate no menor d e d até b − 6 com fonte (White, Cobb e Spratt 2000; AutoSimOA); Law 2015, §9.5.2, nas pilotos separadas | plano, `references.md` | M, P, S |

### O que ainda disputo

1. **A trava do IC.** P e S preferem o déficit sozinho e deixam a trava como opção. Eu a quero na regra pelos dados de N = 5 (seções 1.2 e 4). Ela custa cerca de cinco linhas sobre a `estimateMean` que já existe e um teste. **Se o usuário escolher a regra sem trava,** aceito, com duas condições: o PDR registra o alarme falso medido com N = 5 (até 30% no motor, até 33% na M/M/1), e o texto da interface diz que, com poucas replicações, o aviso é instável.
2. **Retirar o aviso no sub-plano 7:** não disputo, mas não recomendo. Retirar o aviso também exige um PDR que substitua o PDR-0023. Com o PDR inevitável, a regra nova custa pouco mais que a retirada. Retirar fica como reserva, se a medição da tarefa 4 decepcionar.

## Fontes

**Relida na rodada 1 (texto do PDF):** Hoad, K.; Robinson, S. 2011. "Implementing MSER-5 in commercial simulation software and its wider implications". *Proceedings of the 2011 WSC*, 495–503. https://www.informs-sim.org/wsc11papers/044.pdf

**Citadas via notas e revisões, que não reli nesta rodada:** Law, A. M. 2023, *Proceedings of the 2023 WSC* (https://www.informs-sim.org/wsc23papers/124.pdf); Law 2015, *Simulation Modeling and Analysis*, 5ª ed., §9.5.2; White, Cobb e Spratt 2000 (https://www.informs-sim.org/wsc00papers/099.PDF); Whitt 1989; Schruben 1982 e Goldsman, Schruben e Swain 1994 (só os resumos); AutoSimOA (relatório do analisador final e Parte 2).

**Do debate:** [revisão M](1-revisao-m.md), [revisão P](1-revisao-p.md), [revisão S](1-revisao-s.md); [pesquisa da saída das replicações](../../../saida-das-replicacoes.md), seção 5; [plano do sub-plano 7](../../../../plans/2026-12-09-motor-assistente-de-aquecimento.md); [PDR-0023](../../../../pdr/0023-aviso-de-transiente-longo-no-turno.md).

**Cálculos próprios** (scratchpad temporário, fora do repositório, Python com `-I`):
- `/tmp/claude-1000/s/200229111343/scratchpad/m2/check_s.py`: refaz a tabela do déficit de S sobre os dados dele;
- `/tmp/claude-1000/s/200229111343/scratchpad/m2/mm1_cmp.py` e `mm1_cmp.txt`: as quatro regras na mesma M/M/1;
- `/tmp/claude-1000/s/200229111343/scratchpad/m2/d.measure.ts`, `d.json`, `analyze_d.py` e `d_analysis.txt`: o motor 0.3.0 com as médias por metade e por replicação.
