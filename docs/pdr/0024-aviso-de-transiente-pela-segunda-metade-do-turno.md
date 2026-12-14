# PDR-0024: Aviso de transiente pela segunda metade do turno

| Campo | Valor |
| --- | --- |
| Status | Aceito |
| Data | 10/12/2026 |
| Relator | Claude, a partir da [pesquisa do assistente de aquecimento e do aviso do turno](../research/assistente-de-aquecimento-e-aviso-do-turno.md) |
| Aprovadores | Italo |
| Substitui | [PDR-0023](0023-aviso-de-transiente-longo-no-turno.md), inteiro |

## Contexto

O [PDR-0023](0023-aviso-de-transiente-longo-no-turno.md) trocou o aviso de 0,85 sobre o gargalo (PDR-0020, item 4) pelo corte do MSER-5 na série média de WIP do turno: avisar quando o corte passa de um quarto da duração. Antes de qualquer código, a [pesquisa do assistente de aquecimento e do aviso do turno](../research/assistente-de-aquecimento-e-aviso-do-turno.md) conferiu o critério na literatura e no motor (versão 0.3.0). Ela usou três frentes de pesquisa e um debate de três revisores, com o modo continuar como controle de um turno sem enchimento.

O que a pesquisa encontrou (seção 5 do relatório):
- **Fato:** o critério do quarto da duração não tem fonte publicada. Nenhuma ferramenta nem livro-texto consultado avisa o transiente sozinho.
- **Estimativa, medida no motor:** o critério do PDR-0023 avisa quase igual com e sem viés:
  - avisa de 12% a 82% dos turnos que já começam com a linha cheia;
  - cerca de 10% das linhas de tempos fixos avisam com qualquer semente, por uma oscilação de ±2% no WIP;
  - a maioria dos avisos vem de cortes inválidos, e por isso o aviso muda com a semente e com N;
  - exigir um corte válido não resolve: o pior caso da planta de exemplo, com 32% de viés, deixa de avisar.
- **Estimativa, medida no motor:** a premissa do PDR-0023 contra o 0,85 estava errada para a planta de exemplo. Os três cenários dela têm viés real de −13% a −32% no WIP médio do turno, e avisar estava certo. O defeito real do 0,85 é outro: a utilização não vê a variabilidade nem o tamanho dos buffers, e por isso avisa com buffers pequenos e 1% de viés.
- **Estimativa, medida no motor:** a vazão quase não carrega o viés do começo vazio (de −0,4% a −4,3% num turno de 8 h). O WIP, e com ele o lead time, carrega.

Os três revisores convergiram numa regra que compara a segunda metade do turno com o turno inteiro, replicação por replicação, com o intervalo de confiança que o motor já calcula.

## Decisão

1. **No modo turno, e só nele,** o resultado compara, em cada replicação, o WIP médio do turno inteiro (a) com o WIP médio da segunda metade (h). A diferença é g = h − a.
   - Contam só as fatias inteiras de 1 min. Com n fatias, a segunda metade são as últimas ⌊n/2⌋. Com menos de 2 fatias, não avisa.
2. **Avisa quando valem as duas condições:**
   - **o déficit passa de 10%:** a média de g passa de 10% da média de h. Exatamente 10% não avisa, nem h médio igual a 0;
   - **o déficit não é ruído:** o intervalo de confiança de 95% da média de g, o mesmo das outras médias do resultado (RN-SIM-003), fica inteiro acima de 0.
3. **O aviso mostra os dois WIPs,** o do turno e o da segunda metade, médios entre as replicações. São números que o aluno confere no gráfico de WIP. O código continua `LONG_TRANSIENT`, agora com esses dois valores no lugar do corte.
4. **O texto do aviso** diz que o WIP e o lead time do turno medem sobretudo o enchimento da linha. Ele sugere o modo continuar, para um turno típico que já começa com peças, e o regime estável, para a capacidade de longo prazo.
5. **Os 10% são estimativa,** a mesma origem do 0,85: o viés relativo de 10% da [pesquisa da saída das replicações](../research/saida-das-replicacoes.md), seção 5. Ficam rotulados assim na regra.

## Alternativas consideradas

- **Manter o PDR-0023:** as medições no motor o contrariam, como descrito no Contexto.
- **O MSER-5 só com corte válido:** deixa sem aviso o pior caso da planta de exemplo (32% de viés).
- **Voltar ao 0,85 do gargalo:** acerta a planta de exemplo, mas avisa com buffers pequenos e não vê a variabilidade.
- **Critério pelo modelo (Whitt, Kingman):** exige estimar a variabilidade de chegada e de serviço, e não cobre falhas, bloqueio nem buffers finitos.
- **A mesma comparação sem o intervalo de confiança:** com N = 5, chega a 29% a 31% de alarme falso nas filas; com N = 30, a 14%.
- **Teste t unilateral:** ganha poder, mas quase dobra o alarme falso e exige uma tabela nova no motor.
- **Nenhum aviso:** o turno que começa vazio é o caso mais comum da plataforma, e o aluno não teria como saber que o resultado mede o enchimento. A RN-SIM-012 já diz que o turno começa vazio, mas não diz quando isso pesa.

## Consequências

- **Ganhamos:**
  - **Alarme falso de no máximo 4%** em todas as plantas medidas, com N = 5 e com N = 30. Nos transientes fortes, que são os três cenários da planta de exemplo e um turno de 2 h, avisa de 92% a 100% das vezes, mesmo com N = 5. Nenhuma linha de tempos fixos avisa à toa (**estimativa**, medição no motor).
  - **O aluno confere o aviso no gráfico:** os dois WIPs aparecem na série de WIP que o resultado já traz.
  - **O `run` deixa de depender do MSER-5.** A regra usa a média e o intervalo de confiança que o motor já calcula, e o produto já usa um intervalo de diferença pareada no gargalo (RN-SIM-020).
  - **Turnos curtos passam a avisar,** sem o mínimo de 100 min do PDR-0023.
- **Custa:**
  - **Os 10% não têm fonte publicada.** A medição mostra que eles separam bem as plantas da família da planta de exemplo e a M/M/1, não que são o limite certo.
  - **Com N = 5, só os transientes fortes avisam.** Os moderados, como a M/M/1 com ρ = 0,9, ficam calados.
  - **Quando o enchimento passa da metade do turno,** a regra subestima o viés, mas ainda avisa.
  - **Na fronteira,** o aviso pode mudar com a semente.
- **Muda no motor:** o resultado do turno muda, então a versão do motor sobe (RN-SIM-001). O plano do sub-plano 7 cuida disso.
- **Em aberto:** a família medida não tem roteamento, retrabalho, esteira nem turnos de 1 h. A tarefa 4 do sub-plano 7 confere no motor os três cenários da planta de exemplo, um turno curto e uma planta com retrabalho ou esteira, contra o controle no modo continuar. O resultado vai ao usuário antes de virar teste.

## Regras derivadas

- `RN-SIM-011` ("Aviso de transiente longo no turno"): no modo turno, avisa quando o WIP médio do turno fica mais de 10% abaixo do da segunda metade e o intervalo de confiança da diferença fica acima de 0.

## Reflete em

- [product/simulation.md](../product/simulation.md) (parágrafo "Aviso").
- [product/rules/simulation.md](../product/rules/simulation.md) (RN-SIM-011) e [product/rules/README.md](../product/rules/README.md) (código do aviso).
- [Plano do sub-plano 7](../plans/2026-12-09-motor-assistente-de-aquecimento.md).
