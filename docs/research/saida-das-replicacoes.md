# Saída das replicações: estatística e prática das ferramentas (sub-plano 6)

> **Resumo.** Antes de planejar o `run` do motor (sub-plano 6a), seis decisões foram conferidas contra a literatura de análise de saída e contra a prática das ferramentas comerciais. Nenhuma foi derrubada. Quatro foram refinadas:
> - o OEE médio é a média dos OEE de cada replicação;
> - o gargalo diz quando não é distinguível do segundo;
> - o aviso do turno usa a fração ativa, e o MSER-5 do sub-plano 7 o substitui;
> - o erro de teto e o resultado ganham o que falta para reproduzir a execução.
>
> O quantil da t sai das fórmulas exatas de Abramowitz e Stegun, conferidas contra a tabela do NIST.

Pesquisa de 30/11/2026, feita por dois pesquisadores em paralelo. As notas completas, com cada afirmação rotulada e citada, estão em:
- [estatística de saída](notes/subplano-6/estatistica-de-saida.md);
- [prática das ferramentas](notes/subplano-6/pratica-das-ferramentas.md).

As decisões finais estão no [plano do sub-plano 6a](../plans/2026-12-01-motor-run-no-turno.md).

**Rótulos:** **[Fato]** vem de fonte lida; **[Estimativa]** é cálculo ou dedução, com o método nas notas; **[Palpite]** é inferência sem apoio direto.

## 1. Indicador sem valor numa replicação

**Decisão do usuário:** a média e o IC usam só as k replicações que têm valor, e o resultado informa "k de N"; com k < 2, não há IC.

- **[Estimativa]** A decisão é válida para o estimando condicional E[Y | definido]: os k valores continuam independentes e identicamente distribuídos, então a média não tem viés para esse estimando. O que muda é a pergunta respondida: "um turno típico em que saiu alguma peça". Há viés de seleção em relação a "por peça".
- **[Fato]** Nenhum livro ou artigo de simulação lido trata saídas indefinidas. Law (WSC 2023) usa como saída a média dentro da replicação com número aleatório de clientes, mas não discute o caso de zero clientes.
- **[Estimativa]** Para indicadores de razão (lead time, P, Q), a razão agregada ΣA/ΣB sobre as N replicações, com IC pelo método delta (Haas; Freedman), mede "por peça" e fecha a Lei de Little. Confiança média.
- **[Fato, fonte de fornecedor]** O OEE de vários turnos não é a média simples dos OEE (innius).
- **[Estimativa]** O produto D̄·P̄·Q̄, com cada média tirada sobre outro conjunto de replicações, não é o OEE médio.
- **[Fato]** Ferramentas: Rossetti (livro do Arena) pede pelo menos duas replicações para um IC. O "Insufficient" do Arena é um aviso de *batch means* dentro de uma replicação, outra coisa. O AnyLogic usaria 0 para valor ausente, segundo um trecho do buscador, sem página aberta. Nenhuma ferramenta documenta tratamento melhor que "k de N".

**Conclusão:** o usuário manteve a média com "k de N" (01/12/2026). O OEE médio da estação passa a ser a média dos OEE de cada replicação, que nunca é vazio. A razão agregada fica como refinamento futuro.

## 2. IC pela t com poucas replicações e S = 0

- **[Fato]** O IC de Law é X̄ ± t₍ₙ₋₁; ₀,₉₇₅₎·S/√n, válido para n ≥ 5 com saídas aproximadamente normais. Com saídas assimétricas, a cobertura pode cair perto de 80% (Nakayama, WSC 2008).
- **[Estimativa, Monte Carlo]** Em contagens raras, S = 0 aparece por acaso: com Bernoulli(0,1) e n = 5, em 59% das rodadas, e a cobertura cai para 41%. Com n = 2 e n = 3, a meia-largura esperada é 7,2σ e 2,2σ.

**Conclusão:** o motor devolve a média, a meia-largura e o número de replicações usadas. Os rótulos "poucas replicações" (k < 5) e "sem variação observada" (S = 0) ficam para a interface, no marco 2.

## 3. Quantil exato da t

- **[Fato]** A função de distribuição da t com ν inteiro tem forma exata em Abramowitz e Stegun, 26.7.3 (ν ímpar) e 26.7.4 (ν par), p. 948, com θ = arctan(t/√ν). A cópia lida traz as correções marcadas com asterisco.
- **[Fato]** As formas fechadas para ν = 1, t = tan(π(p − ½)), e para ν = 2 coincidem com os ramos exatos do Algoritmo 396 de Hill (CACM, 1970).
- **[Estimativa]** Uma tabela gerada com o módulo `decimal` do Python bate com a do NIST/SEMATECH para ν = 4, 9, 19, 29, 49 e 99 (2,776; 2,262; 2,093; 2,045; 2,010; 1,984). Ela difere no máximo 2,0×10⁻¹⁵ da forma pela beta incompleta (26.7.1).

**Conclusão:** uma tabela de 99 constantes t₀,₉₇₅ (ν de 1 a 99), gerada por um script versionado, sem chamar `Math` em tempo de execução. Com "k de N", o ν pode ser menor que 4.

## 4. Gargalo entre replicações

**Decisão do usuário:** o gargalo é a estação de maior fração ativa média, e o resultado traz a contagem de replicações em que cada estação foi gargalo.

- **[Fato]** "Maior média" e "mais frequente" respondem a perguntas diferentes, e as duas têm respaldo: "largest mean" e "most likely to be the best" (Goldsman, Kim e Nelson, WSC 2005). A maior média é o critério para decidir onde falta capacidade.
- **[Fato]** A fração ativa é o "método da utilização" de Roser, Nakano e Tanaka. Em 2001, eles mostram as frações com IC e alertam que, com frações próximas, "it often cannot be said with confidence which entity is the bottleneck". Em 2003, o método errou o gargalo num sistema com bloqueio.
- **[Fato]** Law (WSC 2023, seção 6) compara duas alternativas pelo IC t das diferenças pareadas por replicação.
- **[Fato]** Para uma proporção binomial com n pequeno, Brown, Cai e DasGupta (2001) recomendam o intervalo de Wilson.
- **[Fato]** Nenhuma ferramenta pesquisada documenta o gargalo entre replicações com incerteza. O BottleneckAnalyzer do Plant Simulation trabalha sobre uma única execução.

**Conclusão:** o usuário escolheu o IC pareado da diferença de fração ativa entre as duas primeiras estações (01/12/2026). Quando esse IC contém 0, o resultado diz que o gargalo não é distinguível, em vez de desempatar em silêncio. A contagem fica descritiva, sem IC de Wilson. O período ativo de Roser, que capta o gargalo que muda dentro do turno, fica como evolução futura.

## 5. Aviso do turno (RN-SIM-011)

- **[Fato]** O transiente de uma fila cresce como (1 − ρ)⁻². Na M/M/1 que começa vazia, o viés relativo da média é cerca de 1/((1 − ρ)²T), com T em tempos de serviço (Whitt, WSC 1989; Whitt, capítulo do Handbook de 2006).
- **[Estimativa]** Pela aproximação de tráfego pesado, o limiar de 10% de viés é ρ* = 1 − √(a/(2·0,1·T)), com a = c_a² + c_s². Um 0,85 fixo corresponde a 10% de viés só com variabilidade exponencial e ciclo de cerca de 60 s num turno de 8 h. Com ciclo de 120 s, o mesmo viés aparece em ρ ≈ 0,80; com 30 s, em ρ ≈ 0,90.
- **[Palpite]** Com falhas, a carga que governa a fila é a do tempo efetivo de processo (*Factory Physics*, não conferido), ou seja, a fração ativa, e não só a fração processando.
- **[Estimativa]** O mais indicado é medir o próprio transiente: aplicar o MSER-5 à série média de WIP do turno e avisar quando o corte passar de T/4.

**Conclusão:** o usuário escolheu (01/12/2026) que o sub-plano 6a avisa com 0,85 sobre a fração ativa média da estação gargalo, valor rotulado como estimativa. O sub-plano 7, que traz o MSER-5, troca esse limite pelo critério do corte.

## 6. Teto de segurança, linha travada e versão do motor

- **[Fato, trecho de fórum]** As ferramentas tendem a continuar a execução e marcar a replicação que falhou. Um funcionário da FlexSim diz que não confiaria nas replicações que lançaram exceção. O padrão comum é rodar de novo a replicação pelo número dela.
- **[Fato]** O Ciw trata a linha travada como medida (`simulate_until_deadlock`).
- **[Fato]** O STRESS-DES (Monks et al., 2019) pede a versão do software e das bibliotecas (item 5.1) e o algoritmo do gerador com as sementes (5.2). Heather et al. (Journal of Simulation, 2025) chamam a semente de "crucial" e pedem as versões, porque o código quebra com atualizações.
- **[Fato]** O SemVer 2.0.0 exige uma API pública declarada, mas não diz qual dígito sobe quando o resultado muda para a mesma entrada.
- **[Estimativa]** Não há fonte de que as ferramentas comerciais gravem a versão do motor no resultado.
- **[Estimativa]** Um teste de resultado fixo prova estabilidade, não correção. A comparação exata, sem tolerância, só é viável porque o motor é determinístico em todo motor JavaScript (ADR-0011 e ADR-0014).

**Conclusão:**
- **Teto:** o `run` devolve só o erro, sem resultado parcial (decisão do usuário), com o índice da replicação para reproduzi-la.
- **Linha travada:** roda todas as replicações e lança `PLANT_DEADLOCK` uma vez, com "m de N" e o primeiro ciclo.
- **Resultado:** registra a versão do motor, o gerador (`MRG32k3a`), a semente e o modo.
- **Teste de resultado fixo:** a impressão digital é tirada de uma serialização canônica, e a regra "resultado diferente para a mesma entrada exige subir a versão" fica escrita na API pública.

## Lacunas

- Não li o texto dos livros de Law, Banks et al., Nelson e Robinson; Law entrou pelo tutorial da WSC 2023.
- Também ficaram sem leitura direta:
  - Whitt, Management Science 1989;
  - os originais de Cohen (1982) e de Odoni e Roth (1983);
  - Roser e Nakano (2015) e a revisão de 2023 sobre gargalos;
  - a DLMF.
- Não abriram: a ajuda da Siemens, que exige login; o anylogic.help; os fóruns da Simio e da FlexSim. Essas partes estão rotuladas como trecho do buscador.
