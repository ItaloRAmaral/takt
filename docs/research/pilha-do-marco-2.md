# A pilha do ADR-0012 continua de pé para o marco 2

> **Resumo.** Pesquisa de 16/12/2026, sub-plano 1a do [roteiro do marco 2](../plans/2026-12-16-roteiro-marco-2.md). Perguntas: as versões da pilha do [ADR-0012](../adr/0012-front-end.md) ainda são compatíveis e seguras? Como criar, encerrar e testar o Worker do motor no Vite 8 e no Nx 24? Que convenções de React entram na seção 9 do [guia de estilo](../architecture/code-style.md)? Método: três pesquisadores, um por pergunta, com as versões lidas direto do registro do npm. Resultado:
>
> - **Nenhum ADR novo é necessário.** Nenhum pacote mudou de versão maior desde outubro, e a trava do R3F 9 (`react <19.4`) não pesa porque o React 19.4 não existe. Os ajustes cabem no plano do 1b.
> - **Quatro versões estão novas demais para a regra dos 7 dias** e ficam na mais nova elegível: Vite 8.4.2, React Router 8.5.3, Playwright 1.65.2, use-intl 4.16.1. O React Router tem piso de segurança 8.5.1.
> - **Vite, Playwright e Nx já estão no repositório** e só sobem num PR próprio (ADR-0010), antes do 1b; o 1b usa as versões atuais, que não têm alerta.
> - **O `echarts-for-react` foi comprometido em maio de 2026.** A recomendação é um componente próprio pequeno sobre o `echarts` ≥ 6.1.0.
> - **O gerador do Nx cria React Router 7 com SSR.** O plugin inferido funciona com o 8; o 1b gera e ajusta à mão (`ssr: false`, sem `@react-router/serve`).
> - **O Worker:** `new Worker(new URL(...), { type: 'module' })` com `worker.format: 'es'`; a lógica num módulo puro testado em Node, porque a cobertura v8 não conta código dentro do Worker.
> - **Convenções de React:** 18 propostas (P1 a P18) e quatro decisões do fundador (D-a a D-d), com recomendação.

> **Como ler.** **[Fato]** tem fonte primária, consultada em 16/12/2026. **[Estimativa]** é dedução a partir de fatos citados. **[Palpite]** é julgamento sem evidência direta. As notas brutas, com todas as fontes, estão em [`notes/pilha-do-marco-2/`](notes/pilha-do-marco-2/): [versões e compatibilidade](notes/pilha-do-marco-2/versoes-e-compatibilidade.md), [Worker, Vite, Nx e testes](notes/pilha-do-marco-2/worker-vite-nx-e-testes.md) e [convenções de React](notes/pilha-do-marco-2/convencoes-de-react.md).

## 1. Versões a fixar

**[Fato]** Versões `latest` e datas no registro do npm em 16/12/2026; o repositório exige 7 dias de idade (`minimumReleaseAge`), versões exatas (`saveExact`) e, pelo ADR-0010, atualização de dependência num pull request próprio.

**Dependências novas, que entram no 1b:**

| Pacote | `latest` | Fixar | Por quê |
| --- | --- | --- | --- |
| `react`, `react-dom` | 19.3.1 | 19.3.1 | — |
| `@react-three/fiber` | 9.8.2 | 9.8.2 | O R3F 10 está em beta (05/12/2026) e não aceita a drei 10 |
| `@react-three/drei` | 10.7.9 | 10.7.9 | — |
| `three`, `@types/three` | 0.187.0 | 0.186.1 (recomendado) | A drei 10.7.9 aceita o 0.187 pelo *peer*, mas só foi testada com ele no ramo da v11 |
| `react-router`, `@react-router/*` | 8.5.4 (6,9 dias) | 8.5.3 | Regra dos 7 dias; piso de segurança 8.5.1 |
| `use-intl` | 4.16.2 (6,3 dias) | 4.16.1 | Regra dos 7 dias |
| `zustand` | 5.1.0 | 5.1.0 | — |
| `@base-ui/react` | 1.9.0 | 1.9.0 | O nome antigo `@base-ui-components/react` está deprecado |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | 4.3.5 | — |
| `echarts` | 6.1.0 | 6.1.0 | XSS corrigido nessa versão |
| `@testing-library/react` | 16.3.3 | 16.3.3 | — |
| `@react-three/test-renderer` | 9.1.1 | 9.1.1 | Existe uma 11.0.0 de 2022 publicada por engano; versão exata evita pegá-la |
| `@nx/react`, `@nx/vite`, `@nx/playwright` | 24.1.1 | a mesma do `nx` do repositório | Os pacotes `@nx/*` andam juntos |
| `@playwright/test` | 1.66.0 (5,8 dias) | a mesma do `playwright` do repositório | O `@nx/playwright` exige o `@playwright/test`, que o repositório não tem |

**Dependências que já existem, a atualizar num PR à parte, antes do 1b:**

| Pacote | No repositório | `latest` | Atualizar para | Por quê |
| --- | --- | --- | --- | --- |
| `nx`, `@nx/*` | 24.0.3 | 24.1.1 | 24.1.1 | Corrige os tipos do React Router gerados em dobro e erros de tipo no e2e gerado; o 24.1.0 muda o diretório de onde rodam os alvos do Vitest e do ESLint, o que pede um teste no `sim-engine` |
| `vite` | 8.3.5 | 8.4.4 (1 dia) | 8.4.2 | Mais nova elegível pela regra dos 7 dias |
| `playwright` | 1.65.0 | 1.66.0 (5,8 dias) | 1.65.2 | Mais nova elegível pela regra dos 7 dias |

- **[Fato]** Nenhum alerta do npm afeta as versões que já estão no repositório (vite 8.3.5, `nx` e `@nx/*` 24.0.3, vitest 5.0.5, playwright 1.65.0). O 1b funciona sem a atualização; ela só evita os dois defeitos do gerador do Nx 24.0.3.
- **[Fato]** O TypeScript 7 é o `latest`, mas o `@nx/*` 24.1.1 declara `typescript ^5.8 || ^6`. O 6.0.3 do repositório fica.
- **[Estimativa]** Datas da regra dos 7 dias: as quatro versões `latest` recentes ficam elegíveis entre 16/12 e 22/12/2026. Se o 1b ou o PR de atualização começarem depois, vale reconferir.
- **[Palpite]** O Recharts 3 (decisão 10 do ADR-0012) não entra no marco 2, que só tem o gráfico de aquecimento; adiar a dependência até o primeiro gráfico de indicadores.

## 2. Segurança da cadeia de dependências

- **[Fato]** Em 01/12/2026, o React Router recebeu 6 alertas que afetam a linha 8 abaixo de 8.3.1, 8.4.0 ou 8.5.1. A maioria exige SSR ou RSC; o ReDoS em `matchPath` e `matchRoutes` ([GHSA-x8j4-g9rr-8j87](https://github.com/advisories/GHSA-x8j4-g9rr-8j87)) roda também no navegador.
- **[Fato]** O `echarts-for-react` teve as versões 3.0.7, 3.1.7 e 3.2.7 publicadas com código malicioso em 19/05/2026, na campanha *Mini Shai-Hulud*; foram removidas do registro ([StepSecurity](https://www.stepsecurity.io/blog/compromised-atool-npm-account-delivers-ci-cd-credential-stealer-across-24-packages-echarts-for-react-package-timeago-js); [Microsoft](https://microsoft.com/en-us/security/blog/2026/05/20/mini-shai-hulud-compromised-antv-npm-packages-enable-ci-cd-credential-theft)).
- **[Estimativa]** As políticas que o repositório já tem (7 dias de idade, `strictDepBuilds`, `trustPolicy: no-downgrade`) teriam barrado esse incidente. Mesmo assim, um componente próprio pequeno (`init` num `ref`, `setOption`, `ResizeObserver`, `dispose`) segue o ADR-0010 e tira do caminho uma conta de mantenedor que já foi comprometida.
- **[Fato]** O endpoint de alertas do npm respondeu vazio para todas as versões recomendadas na tabela da seção 1.

## 3. Nx, Vite e React Router

- **[Fato]** O `nx g @nx/react:app --use-react-router` instala React Router `^7.14.2` com `ssr: true`, `@react-router/serve` e `isbot`, no 24.0.3 e no 24.1.1. O plugin inferido `@nx/react/router-plugin` só chama `react-router build` e `react-router dev`, e omite o alvo `start` quando `ssr: false`.
- **[Estimativa]** Isso responde o item "Confirmar o suporte do plugin do Nx ao React Router 8" do "Em aberto" do ADR-0012: o plugin serve, o gerador não. O 1b gera e depois troca para 8.5.x, põe `ssr: false` e remove `@react-router/serve` e `isbot`, ou escreve o projeto à mão. É detalhe de implementação, não decisão nova.
- **[Estimativa]** Com `ssr: false`, a rota raiz ainda é renderizada no build. O `<Canvas>` e o Worker não podem ser avaliados no nível de módulo da rota raiz; ficam em rotas filhas ou atrás do carregamento no cliente. Não foi testado.
- **[Estimativa]** No `vitest`, o modelo do Nx desliga o `reactRouter()` e não acrescenta o `react()`. O 1b confere como o JSX é transformado nos testes da app.

## 4. O Worker do motor

- **[Fato]** O Vite recomenda `new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' })`, com o `new URL` escrito dentro do `new Worker` ([Vite: Web Workers](https://vite.dev/guide/features#web-workers)). O formato padrão do Worker no build é `iife`, e no dev ele roda como módulo ES nativo ([Vite: Worker Options](https://vite.dev/config/worker-options)).
- **[Estimativa]** Fixar `worker: { format: 'es' }` deixa dev e build com o mesmo formato. Todos os navegadores do alvo do Vite 8 (Firefox ≥ 114, Safari ≥ 16.4) aceitam Worker módulo. O ponta a ponta no build de produção, previsto no 1b, é a prova de que o empacotamento e a minificação não mudam o resultado do motor.
- **[Fato]** Nem a especificação nem o MDN garantem que nenhuma mensagem já enfileirada chegue depois de `terminate()` ([HTML Standard: Workers](https://html.spec.whatwg.org/multipage/workers.html); [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate)). Atribuir `null` a um *event handler* remove o ouvinte ([DOM Standard](https://dom.spec.whatwg.org/#concept-event-listener-inner-invoke)).
- **[Estimativa]** Encerrar = `onmessage = null`, `onerror = null`, `terminate()`. A conferência "este Worker é o atual", feita por *closure* sobre a instância capturada, é a segunda barreira e a que o teste unitário exercita. Tratar também `messageerror` como erro inesperado é **[palpite]**.
- **[Fato]** Só o `ArrayBuffer` é transferível: transfere-se `coluna.buffer`, sem repetir *buffers*; depois, o *buffer* de quem enviou fica com `byteLength` 0 ([MDN: Transferable objects](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects)).
- **[Estimativa]** O resto do resultado (séries, `finalState`) é clonado. Se for grande, a página trava ao receber; medir o tamanho no sub-plano 2.
- **[Estimativa]** Segurança: o Worker como *chunk* separado só precisa de `worker-src 'self'` na CSP (ou de `script-src 'self'`, quando `worker-src` não está definido). O `?worker&inline` exigiria `blob:` ou `data:` na CSP e fica proibido.
- **[Estimativa]** Tipos: o Vite só transpila, sem conferir tipos. O `typecheck` precisa cobrir o arquivo do Worker com `lib: ["WebWorker"]` num `tsconfig` próprio (por exemplo `tsconfig.worker.json`), sem levar `DOM` ao motor. A forma recomendada pelo Nx não foi conferida.

## 5. Testes da app

- **[Fato]** A cobertura v8 do Vitest não conta o código que roda dentro de um Worker do navegador ([vitest #4899](https://github.com/vitest-dev/vitest/issues/4899), aberta).
- **[Estimativa]** Daí o desenho em três partes, sem dependência nova: um *handler* puro (`handle(message, post)`) testado em Node; o cliente da página, que recebe a fábrica de Worker injetada e é testado com um Worker falso; e a entrada do Worker, de uma linha, excluída da cobertura com o motivo ao lado. O `@vitest/web-worker` não é necessário e não simula o destaque do *buffer*.
- **[Fato]** O Playwright 1.65 já passa `--enable-unsafe-swiftshader` ao Chromium por padrão. Firefox headless no Linux não tem WebGL2, e o WebKit no Linux tem atraso de quadro (relatos, ver a nota).
- **[Estimativa]** No CI de cada PR, só o Chromium, com um teste de diagnóstico que falha se não houver contexto WebGL2, para o aviso "sem WebGL2" não passar por acaso. O ponta a ponta sobe `vite preview` sobre o build, que é o alvo `preview` do `@nx/vite`.
- **[Fato]** O `@react-three/test-renderer` 9.1.1 roda em Node, sem WebGL, e monta o grafo real do three.js ([README](https://github.com/pmndrs/react-three-fiber/blob/master/packages/test-renderer/README.md)).
- **[Estimativa]** Na cena, a conferência é pelo `InstancedMesh`: `count`, `getMatrixAt` e `getColorAt`. Melhor ainda: o cálculo das matrizes e cores é uma função pura, e o componente que só copia o *buffer* entra na exclusão "componentes que apenas desenham a cena 3D".
- **[Estimativa]** Isso responde o item "Exclusões de cobertura para o código que só inicializa o renderizador 3D" do "Em aberto" do ADR-0012: saem da cobertura só a entrada do Worker, de uma linha, e os componentes que só copiam para a cena o que uma função pura calculou, cada exclusão com o motivo ao lado.

## 6. Convenções de React

A seção 9 do guia diz que as convenções de React "serão pesquisadas quando o front-end começar". As fontes oficiais (react.dev, Zustand, R3F, Testing Library, WCAG) e os autores mais citados convergem; a lista completa, com fonte e verificação de cada item, está na seção 14 da [nota de convenções](notes/pilha-do-marco-2/convencoes-de-react.md). Em resumo, todas **[estimativa]** a partir de fontes citadas:

| # | Convenção | Verificação |
| --- | --- | --- |
| P1 | Componentes e Hooks puros, Regras dos Hooks, `<StrictMode>` | `eslint-plugin-react-hooks` 7 (aceita ESLint 10) |
| P2 | Sem Effect para estado derivado ou evento do usuário; Effect só sincroniza com o de fora (Worker, armazenamento), num Hook com nome de caso de uso | lint `set-state-in-effect` e revisão |
| P3 | Estado mínimo; local antes de global | revisão |
| P4 | Sem `useMemo`, `useCallback` ou `memo` por padrão; só com medição ou razão escrita | revisão |
| P5 | `use...` só para lógica com estado e nome de caso de uso | lint e revisão |
| P6 | Pastas por funcionalidade, sem `components/`, `hooks/` e `utils/` globais, sem *barrel files*, três ou quatro níveis | revisão |
| P7 | Arquivo de componente exporta só componentes; `PascalCase` no componente, *kebab-case* no arquivo; *named exports* salvo nos *route modules* | lint ajustado |
| P8 | Props antes de contexto; contexto só para dependências da árvore | revisão |
| P9 | Store lido só por Hook com seletor; `useShallow` em seletor que monta objeto | revisão |
| P10 | Ações com nome de evento (`speedChanged`), regra da transição em função pura | revisão |
| P11 | Store por fábrica, entregue por contexto; um store novo por teste, sem *mock* do Zustand | revisão |
| P12 | Na cena, mutação só por `ref` no `useFrame`, com `delta`; nada de `setState` por quadro | lint `refs` e revisão |
| P13 | `frameloop="demand"` com `invalidate()`; a cena só anima na reprodução | revisão |
| P14 | Lógica da cena e da reprodução em funções puras, testadas sem React | cobertura |
| P15 | Testes por papel e nome acessível; sem `data-testid`; `user-event` criado no teste, não em `beforeEach` | revisão |
| P16 | AAA por camada: o Act é uma chamada, uma ação do store, uma interação ou um `advanceFrames` | revisão |
| P17 | Nome acessível em todo controle, foco visível, atalho de uma tecla só com foco na área, cor nunca sozinha | testes por `getByRole` e revisão |
| P18 | Chaves de mensagem estáveis em inglês por funcionalidade, tipadas; todo número visível passa pelo `useFormatter` ou pelo ICU | tipos e teste de chaves |

Três regras atuais do repositório conflitam com o React e viram ajustes de lint no 1b, com o guia mudado no mesmo PR: o `no-restricted-exports` proíbe o `export default` que os *route modules* do React Router exigem; o `naming-convention` não aceita componentes em `PascalCase`; e faltam o `eslint-plugin-react-hooks` e o `only-export-components` do `eslint-plugin-react-refresh`.

## 7. Decisões para o fundador

| # | Decisão | Fatos | Recomendação |
| --- | --- | --- | --- |
| D-a | Ligar o React Compiler? | Estável desde 07/10/2025 ([react.dev](https://react.dev/blog/2025/10/07/react-compiler-1)); no Vite 8 entra por plugin Babel, com três dependências de build (uma em 0.x); acusa a mutação no `useFrame` de objeto guardado em `useMemo` ([R3F #3904](https://github.com/pmndrs/react-three-fiber/issues/3904), aberta) | **Não no marco 2.** O que muda a cada quadro não passa pelo React, então o ganho é pequeno; o custo em dependências vai contra o ADR-0010; ligar depois é reversível. As regras de lint do Compiler (P1) entram de qualquer jeito |
| D-b | Componentes no modo navegador do Vitest ou no jsdom? | O modo navegador é estável desde o Vitest 4 ([Vitest 4.0](https://vitest.dev/blog/vitest-4)); o repositório já tem `@vitest/browser-playwright` e `playwright`, e não tem `jsdom` | **Modo navegador para componentes,** Node para funções puras, store e cena. Os controles do marco 2 são de foco e teclado, onde o navegador real dá mais confiança, e o `jsdom` não entra (o `@testing-library/react` entra nos dois casos). Custo: partida mais lenta; falta conferir se a cobertura dos dois projetos é somada (seção 8) |
| D-c | "Um Act por teste" (ADR-0009) na história do demo, ponta a ponta | O ADR-0009 diz "duas ações são dois testes"; a história do sub-plano 6 encadeia abrir, rodar "Atual", ver a fila, rodar "M3 mais rápida". Os testes do modo continuar do motor já rodam um turno no Arrange e o continuar no Act ([`continue.spec.ts`](../../libs/sim-engine/src/modes/continue.spec.ts), [`step-run.spec.ts`](../../libs/sim-engine/src/modes/step-run.spec.ts)) | **Manter o ADR-0009, sem registro novo.** A história vira vários testes; os passos anteriores ficam no Arrange de cada um, como no motor, e o Act é o passo que o teste prova. Custo: o ponta a ponta repete corridas, o que a planta pequena do demo aguenta. Se "ação" no ADR-0009 for lida como qualquer clique do usuário, inclusive no Arrange, a história pede um registro que substitua o ADR-0009 |
| D-d | Lint de acessibilidade | O `eslint-plugin-jsx-a11y` não tem versão desde 2024 nem *peer* do ESLint 10; o *fork* está em 0.x | **Nenhum.** Os testes por `getByRole` (P15) já conferem o nome acessível, e a conferência com leitor de tela do sub-plano 4 continua |

## 8. Lacunas

- Nenhuma combinação foi rodada, nem em projeto descartável: Nx 24 + React Router 8.5 com `ssr: false` + Vite 8.4 + Vitest 5, `worker.format: 'es'` com `type: 'module'`, e o SwiftShader no headless shell do Chromium. O 1b é a prova.
- Não há data oficial para o R3F 10 estável nem para a drei 11. **[Palpite]** primeiro semestre de 2027.
- Não foi conferido se o `Slider` da Base UI já traz `aria-valuetext` e as teclas Page Up e Page Down, nem se a barra de espaço conta como "printable character" no critério 2.1.4.
- Não foi conferido se o `minimumReleaseAge` do pnpm vale para dependências transitivas.
- Não foi conferido se o Vitest soma num número só a cobertura de dois projetos (Node e modo navegador); o piso de 90% do ADR-0009 depende disso.
- O alerta do npm não foi consultado para o `@types/three` 0.186.x.
- Não há medição neutra recente do custo de transferir contra clonar; os números citados em 2026 repetem um benchmark do Chrome de 2011.

## Fontes

As principais estão em [`../product/references.md`](../product/references.md), seção "Pilha do marco 2". A lista completa, com data de acesso e trecho citado, está nas três notas.
